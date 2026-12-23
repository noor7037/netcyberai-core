import { Pool, PoolClient } from 'pg';
import { databaseUrl } from './env';
import type { SessionClaims } from './types';
import { agentNoPreview, agentTx, assertNoAgentTx, inSavepoint, mcpDraft } from '@/lib/agent/ctx';

let pool: Pool | null = null;
function getPool(): Pool {
  if (!pool) {
    // connectionTimeoutMillis: pg's default is no timeout, so an
    // unreachable database left requests hanging for minutes (until the
    // OS gave up on TCP) and a public form spinning with no answer.
    // Ten seconds turns that into a prompt, visible error.
    // DB_POOL_MAX: how many connections this process may hold (10 unless set). The screen harness sets 1: its
    // in-memory database is a single session shared by every connection, so two requests at once would run
    // inside each other's transaction; one connection makes them take turns.
    const max = Number(process.env.DB_POOL_MAX);
    pool = new Pool({ connectionString: databaseUrl(), max: Number.isInteger(max) && max > 0 && max <= 50 ? max : 10, connectionTimeoutMillis: process.env.DB_POOL_MAX === '1' ? 60_000 : 10_000 });
  }
  return pool;
}

// Ends this process's pool: for a test that serves a throwaway database and stops it afterwards.
export async function endPool(): Promise<void> {
  const p = pool;
  pool = null;
  await p?.end();
}

// COMMIT in a transaction a statement already failed in is answered ROLLBACK by Postgres, with no error. So a caller
// that catches a failed statement (`.catch(() => {})`) and carries on used to "succeed" while every write it made was
// thrown away. A failed transaction now fails the call: nothing was saved, and the caller is told.
export class TransactionAbortedError extends Error {
  constructor() {
    super('transaction_aborted: a statement failed inside the transaction, so nothing in it was saved');
    this.name = 'TransactionAbortedError';
  }
}

export async function commitOrThrow(client: PoolClient): Promise<void> {
  const res = await client.query('commit');
  if (res.command === 'ROLLBACK') throw new TransactionAbortedError();
}

// Back to the pool only clean: the role reset (each helper's SET LOCAL ROLE has already ended with its transaction;
// this is the belt over it). If even that fails, the connection is in a state nobody can vouch for, so it is closed,
// not reused by the next request.
async function releaseClean(client: PoolClient): Promise<void> {
  try {
    await client.query('reset role');
  } catch (err) {
    client.release(err instanceof Error ? err : new Error('connection cleanup failed'));
    return;
  }
  client.release();
}

export class SessionRevokedError extends Error {
  constructor(reason: string) {
    super(`session revoked: ${reason}`);
    this.name = 'SessionRevokedError';
  }
}

// Reserved, never-generated (gen_random_uuid() cannot produce it) uuid
// used as app.current_tenant_id's value whenever there's no real tenant
// (super_admin's platform-scoped requests, and withSelfContext's pre-
// tenant lookups) -- see withSelfContext's own comment for why this is a
// real uuid sentinel and not an empty string or an attempt to unset the
// GUC. Every tenant_isolation policy's `school_id = current_setting(...)::
// uuid` cast stays valid, and the comparison correctly excludes every row,
// exactly as intended.
const NIL_UUID = '00000000-0000-0000-0000-000000000000';

// The literal statement sequence every DB-touching request runs, on one
// checked-out connection, inside one transaction -- exported as data so
// the verification suite can run the SAME sql (not a paraphrase of it)
// through Supabase's direct-SQL path when a real DATABASE_URL isn't
// available for app_backend yet. See the B2 report's "app_backend
// password handoff" section.
export function tenantContextStatements(schoolIdOrNull: string | null, role: string) {
  const pgRole = role === 'super_admin' ? 'nca_super' : 'app_user';
  return {
    setRole: `set local role ${pgRole}`,
    setTenant: `select set_config('app.current_tenant_id', $1, true)`,
    setTenantArg: schoolIdOrNull ?? NIL_UUID,
    setRoleGuc: `select set_config('app.current_role', $1, true)`,
    setRoleArg: role,
    setUser: `select set_config('app.current_user_id', $1, true)`,
    checkLive: `select token_version, is_active, role from users where user_id = $1`,
    resetRole: `reset role`,
  };
}

// db/rls_policies.sql's own commented "per-request setup" example assumes
// the connection already IS app_user/nca_super (a LOGIN role, set once
// per pooled connection). That's not how those two roles are defined in
// the locked file -- both are `nobypassrls`/`bypassrls` with no LOGIN
// grant, reachable only via SET ROLE from an already-authenticated
// session. app_backend is that session (see the migration's comment
// header for why: INHERIT FALSE means a missed SET ROLE fails closed,
// not open). So this helper does one more step than the doc's example:
// SET ROLE, THEN the three set_config calls, all inside the same
// transaction, on the same connection -- never once per connection,
// exactly the footgun the doc warns about under a pooler.
//
// SET ROLE must be SET LOCAL, never plain SET. Confirmed live: DATABASE_URL
// runs through Supavisor in transaction mode (pooler.supabase.com:6543),
// which can hand a request's statement to a different physical Postgres
// backend than the one before it, EXCEPT while a transaction is open, when
// the backend is pinned. A plain `SET ROLE` inside a transaction that
// COMMITS persists at the session level, not just for that transaction
// (this is standard Postgres behavior, not a bug in Postgres) -- so the
// `reset role` below, run as its own statement AFTER commit, is a separate
// autocommit unit Supavisor is free to route to a DIFFERENT backend,
// leaving the ORIGINAL backend stuck as nca_super/app_user (nca_super is
// BYPASSRLS) for whatever unrelated request the pool hands that backend to
// next. `SET LOCAL ROLE` is guaranteed by Postgres itself to unwind at the
// end of the transaction on the SAME backend that ran it, regardless of
// any pooler's routing of later statements -- closing that leak entirely.
// The change request a school person has open in Preview, from the cookie the review page sets (C546); null outside a
// request (jobs, tests) and for everyone else. The engine checks the id is this person's to see before replaying it.
export const AGENT_PREVIEW_COOKIE = 'nca_agent_preview';
async function previewRequestId(claims: SessionClaims): Promise<string | null> {
  if (!claims.schoolId || agentNoPreview.getStore()) return null;
  try {
    const { cookies } = await import('next/headers');
    const v = cookies().get(AGENT_PREVIEW_COOKIE)?.value ?? '';
    return /^[0-9a-f-]{36}$/.test(v) ? v : null;
  } catch {
    return null;
  }
}

export async function withTenantContext<T>(
  claims: SessionClaims,
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  // The school agent's transaction (C546): a route the agent calls joins it, as the same person, instead of opening
  // and committing its own, so the engine can roll a check back or commit a change request once.
  const joined = agentTx.getStore();
  if (joined) {
    if (joined.userId !== claims.sub || joined.schoolId !== claims.schoolId) throw new Error('agent_tx_other_person');
    if ((joined.channel === 'mcp') !== Boolean(claims.mcp)) throw new Error('agent_tx_other_channel');
    return inSavepoint(joined, fn);
  }
  const client = await getPool().connect();
  const stmts = tenantContextStatements(claims.schoolId, claims.role);
  try {
    await client.query('begin');
    await client.query(stmts.setRole);
    await client.query(stmts.setTenant, [stmts.setTenantArg]);
    await client.query(stmts.setRoleGuc, [stmts.setRoleArg]);
    await client.query(stmts.setUser, [claims.sub]);

    const { rows } = await client.query(stmts.checkLive, [claims.sub]);
    const live = rows[0];
    if (!live) {
      throw new SessionRevokedError('user row not found');
    }
    if (Number(live.token_version) !== claims.tokenVersion) {
      throw new SessionRevokedError('token_version mismatch');
    }
    if (live.is_active === false) {
      throw new SessionRevokedError('account deactivated');
    }
    // super_admin-specific tightening (Decision Log C35): every other
    // role's authority is a membership row, individually revocable, and
    // its is_active flip is deliberately only re-checked at refresh (see
    // refresh.ts) -- a bounded, accepted 15-minute worst case. super_admin
    // has no membership at all; its authority IS this one column, and it
    // is platform-scoped, cross-tenant. A demoted or revoked super_admin
    // must not keep nca_super (BYPASSRLS) reach for up to a full access
    // token lifetime, so this is checked live on every request that
    // reaches this function -- the same "immediate" guarantee
    // token_version already gets, not the looser refresh-only one.
    if (claims.role === 'super_admin' && live.role !== 'super_admin') {
      throw new SessionRevokedError('super_admin authority revoked');
    }

    // Impersonation (Prompt E Task 5, PRD §2.3): claims.sub/role/schoolId
    // above are already the TARGET user's real membership -- impersonation
    // carries no elevated logic of its own, it just resolves to a real
    // row and rides this same function. What's specific to it is this one
    // extra live check: the impersonation_sessions row backing the token
    // must still be active and unexpired, checked on every request, not
    // only at mint time -- the same "immediate, not refresh-cycle-bound"
    // guarantee token_version and the super_admin check above already get.
    if (claims.impersonation) {
      const { rows: impRows } = await client.query(
        `select 1 from impersonation_sessions
         where impersonation_id = $1 and ended_at is null and expires_at > now()`,
        [claims.impersonation.impersonationId]
      );
      if (!impRows[0]) {
        throw new SessionRevokedError('impersonation session expired or ended');
      }
      // Every audit row written in this transaction records who was really
      // acting (C165): audit_log.impersonated_by takes this by default.
      await client.query(`select set_config('app.impersonator_user_id', $1, true)`, [claims.impersonation.actorUserId]);
    }

    // An assistant connected over the staff MCP (docs/45 §3), like impersonation above, is checked live here on every
    // request: the grant, the person's membership and role, the school's account and both switches (mcp_grant_live).
    // Then the whole transaction is read only, so Postgres itself refuses every write whatever a route tries, with
    // short limits on how long a statement or a lock may wait. app.channel tells the change-request trigger who asks.
    if (claims.mcp) await lockForAssistant(client, claims);

    // "See it live" (C546): with a change request open in Preview, this request first replays it, as this person, then
    // runs as usual, and always rolls back: the screen shows the school as it would be, and nothing is kept or sent.
    // Only a request that is still ready and this person's to see is previewed; otherwise the request runs as usual.
    // An assistant never sees a Preview: it reads the live school.
    const preview = claims.mcp ? null : await previewRequestId(claims);
    if (preview) {
      const { previewSteps, replayForPreview } = await import('@/lib/agent/preview');
      const steps = await previewSteps(client, claims, preview);
      if (steps) {
        const result = await replayForPreview(client, claims, steps, () => fn(client));
        await client.query('rollback');
        return result;
      }
    }

    const result = await fn(client);
    await commitOrThrow(client);
    return result;
  } catch (err) {
    await client.query('rollback').catch(() => {});
    throw err;
  } finally {
    await releaseClean(client);
  }
}

async function lockForAssistant(client: PoolClient, claims: SessionClaims): Promise<void> {
  const { rows } = await client.query(
    `select user_id, school_id, membership_id, role, token_version from public.mcp_grant_live($1)`,
    [claims.mcp?.grantId]
  );
  const g = rows[0];
  if (
    !g ||
    g.user_id !== claims.sub ||
    g.school_id !== claims.schoolId ||
    g.membership_id !== claims.membershipId ||
    g.role !== claims.role ||
    Number(g.token_version) !== claims.tokenVersion
  ) {
    throw new SessionRevokedError('assistant grant ended');
  }
  // Read only, except while drafting (docs/46): the check that is always rolled back, and the one insert of the draft.
  if (!(claims.mcp?.scope === 'read draft' && mcpDraft.getStore())) await client.query(`set local transaction_read_only = on`);
  await client.query(`set local statement_timeout = '5s'`);
  await client.query(`set local lock_timeout = '1s'`);
  await client.query(`select set_config('app.channel', 'mcp', true)`);
  // The grant making this call: an assistant's draft must name this grant and no other (agent_requests_mcp_draft_only).
  await client.query(`select set_config('app.mcp_grant', $1, true)`, [claims.mcp?.grantId ?? '']);
}

// sessions is not tenant data and carries no RLS policy at all (see the
// migration's comment header) -- it's reachable only via the direct
// grants made to app_backend itself. Anything touching it must run
// WITHOUT a SET ROLE: switching to app_user/nca_super would drop
// app_backend's own grants and turn every sessions-table query here
// into a permission-denied error, since neither app_user nor nca_super
// was ever granted access to it.
export async function withBackendConnection<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  assertNoAgentTx('withBackendConnection');
  const client = await getPool().connect();
  try {
    return await fn(client);
  } catch (err) {
    // A caller that opened its own transaction (oauth.ts does) and threw before ending it must not hand the next
    // request an open or failed transaction. Outside a transaction this is a no-op warning.
    await client.query('rollback').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

// Escape hatch for trusted INTERNAL callers only (test harnesses, the
// Prompt E Task 0 diagnostic route) that need to create/tear down rows
// across schools without a real session's claims to derive tenant
// context from -- e.g. building throwaway cross-tenant fixtures before
// withTenantContext itself can be exercised. Unlike every other
// function in this file, this one takes NO claims and does NO live
// user check: callers must never let external/request-controlled input
// reach here, and must never use it to serve an actual user's request.
// It exists in this file, not inline at each call site, so the
// "every SET ROLE literal lives in db.ts" invariant check_choke_point.py
// enforces stays true even for this narrow exception.
export async function withSuperAdminBypass<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  assertNoAgentTx('withSuperAdminBypass');
  const client = await getPool().connect();
  try {
    await client.query('begin');
    await client.query('set local role nca_super'); // see withTenantContext's comment on why LOCAL, not plain SET
    const result = await fn(client);
    await commitOrThrow(client);
    return result;
  } catch (err) {
    await client.query('rollback').catch(() => {});
    throw err;
  } finally {
    await releaseClean(client);
  }
}

// Diagnostic-only, narrower sibling of withSuperAdminBypass: Prompt F's
// Task 0 C38-pattern route needs to prove a specific claim -- that
// SET LOCAL ROLE does not leak from one pooled request onto the next
// (Decision Log C40/C42) -- which means observing TWO DIFFERENT roles
// on what may be the same reused physical backend, back to back. That
// can't be done through withTenantContext (it demands a real, live
// users row and throws otherwise) or withSuperAdminBypass (hardcoded
// to nca_super). This is that same trusted-internal-caller exception,
// generalized to a caller-chosen role from a fixed allowlist -- never
// callable with anything but one of these two literal strings, so it
// stays exactly as narrow as the thing it's proving, and, like
// withSuperAdminBypass, lives here so check_choke_point.py's "every
// SET ROLE literal lives in db.ts" invariant holds even for it.
const ROLE_PROBE_ALLOWED = ['app_user', 'nca_super'] as const;
export async function withRoleProbe<T>(
  role: (typeof ROLE_PROBE_ALLOWED)[number],
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  assertNoAgentTx('withRoleProbe');
  if (!ROLE_PROBE_ALLOWED.includes(role)) {
    throw new Error(`withRoleProbe: role must be one of ${ROLE_PROBE_ALLOWED.join(', ')}`);
  }
  const client = await getPool().connect();
  try {
    await client.query('begin');
    await client.query(`set local role ${role}`); // see withTenantContext's comment on why LOCAL, not plain SET -- role is never request-controlled, checked against ROLE_PROBE_ALLOWED above
    const result = await fn(client);
    await commitOrThrow(client);
    return result;
  } catch (err) {
    await client.query('rollback').catch(() => {});
    throw err;
  } finally {
    await releaseClean(client);
  }
}

// Pre-tenant lookups only: resolving a just-authenticated user's own
// users/memberships rows before app.current_tenant_id (or, for
// super_admin, before any tenant will ever exist) can be known. Sets
// only app.current_user_id and runs as app_user, relying on the
// users_self / memberships_self policies -- never nca_super, so this
// path carries no more privilege than "see your own rows."
//
// Confirmed live, twice: (1) app.current_tenant_id read back as '' at the
// start of a transaction that never itself touched it -- some earlier,
// unrelated, already-committed transaction's value was still visible here,
// contrary to what set_config(..., true) ("local") is supposed to
// guarantee. (2) neither set_config(name, NULL, true) NOR a plain RESET
// actually restores it to NULL once contaminated this way -- both were
// tried live and neither worked; set_config with a NULL new_value is a
// documented no-op (it returns the current value unchanged, it does not
// clear it), and RESET here reverted to the same stuck '', not to NULL.
// "Unset" is therefore not a state this code can reliably get back to on
// this connection, from this function, by any means -- so it doesn't try.
// Instead, app.current_tenant_id is always pinned to the nil UUID: a
// syntactically valid uuid (so the tenant_isolation policies' ::uuid cast
// on it can never fail the way '' does) that gen_random_uuid() will not
// produce and no real school_id can equal (so it excludes every row via
// that policy exactly as an unset value was meant to) -- this function's
// actual visibility guarantee comes entirely from the *_self policies
// keyed on app.current_user_id below, never from tenant_isolation.
export async function withSelfContext<T>(userId: string, fn: (client: PoolClient) => Promise<T>): Promise<T> {
  assertNoAgentTx('withSelfContext');
  const client = await getPool().connect();
  try {
    await client.query('begin');
    await client.query('set local role app_user'); // see withTenantContext's comment on why LOCAL, not plain SET
    await client.query(`select set_config('app.current_tenant_id', $1, true)`, [NIL_UUID]);
    await client.query(`select set_config('app.current_role', '', true)`);
    await client.query(`select set_config('app.current_user_id', $1, true)`, [userId]);
    const result = await fn(client);
    await commitOrThrow(client);
    return result;
  } catch (err) {
    await client.query('rollback').catch(() => {});
    throw err;
  } finally {
    await releaseClean(client);
  }
}

// ---- a school's own scheduled checks (C210) ---------------------------------
// Early Warning each night and the School Health Auditor each week run AS THE
// SCHOOL'S OFFICE SEES IT, never as the platform: app_user, the school's own
// tenant, the role 'principal', NO person, and app.current_job naming the job.
// Row level security then decides every read exactly as for the principal, and
// the database admits a write with no person only while app.current_job is set
// (the c210_schedules migration). The school id comes only from a job row the
// database queued (src/lib/jobs/school-context.ts); this is never reachable
// from a request, and the job's name is checked against this fixed list.
//
// "No person" is the nil uuid in app.current_user_id, as the nil uuid stands in
// for "no tenant" elsewhere in this file: no account has it, so every "in one's
// own name" policy matches nothing, and the older policies that cast the
// setting straight to a uuid (without nullif) still read a valid uuid, where an
// empty string would make them fail.
export const SCHOOL_JOBS = ['early_warning.nightly', 'auditor.weekly', 'marking.pipeline', 'exams.report_cards', 'automation.nightly', 'staff_presence.close_day', 'summary.evening'] as const;
export type SchoolJob = (typeof SCHOOL_JOBS)[number];
export const NO_PERSON = NIL_UUID;
const SCHOOL_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The statements, as data, so a test runs the same SQL (as tenantContextStatements).
export function schoolJobContextStatements(schoolId: string, job: SchoolJob): { sql: string; params?: string[] }[] {
  if (!SCHOOL_ID.test(schoolId) || schoolId === NIL_UUID) throw new Error('school job: not a school id');
  if (!(SCHOOL_JOBS as readonly string[]).includes(job)) throw new Error('school job: not a school job');
  return [
    { sql: 'set local role app_user' }, // see withTenantContext's comment on why LOCAL, not plain SET
    { sql: `select set_config('app.current_tenant_id', $1, true)`, params: [schoolId] },
    { sql: `select set_config('app.current_role', 'principal', true)` },
    { sql: `select set_config('app.current_user_id', $1, true)`, params: [NO_PERSON] },
    { sql: `select set_config('app.current_job', $1, true)`, params: [job] },
  ];
}

export async function withSchoolJobContext<T>(schoolId: string, job: SchoolJob, fn: (client: PoolClient) => Promise<T>): Promise<T> {
  assertNoAgentTx('withSchoolJobContext');
  const stmts = schoolJobContextStatements(schoolId, job);
  const client = await getPool().connect();
  try {
    await client.query('begin');
    for (const s of stmts) await client.query(s.sql, s.params);
    const result = await fn(client);
    await commitOrThrow(client);
    return result;
  } catch (err) {
    await client.query('rollback').catch(() => {});
    throw err;
  } finally {
    await releaseClean(client);
  }
}

// ---- account security helpers (C90) ----------------------------------------
// Fixed statements, parameterized input, no request-chosen role. They run as
// nca_super because users.token_version and users.phone are otherwise only
// writable inside a tenant context, and these run before one exists (sign-in
// by mobile number) or on the signed-in user's own row.

async function asAccountService<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  return withPlatformService(fn);
}

// Platform work that belongs to no school session (C97): the job runner,
// public school applications before any tenant exists, and the founder's
// approvals. Runs as nca_super (BYPASSRLS) in one transaction with SET
// LOCAL ROLE, like asAccountService above. Callers pass fixed, parameterized
// statements only; request input is validated before it reaches them and is
// never used to choose a role, a table or a school context.
export async function withPlatformService<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  assertNoAgentTx('withPlatformService');
  const client = await getPool().connect();
  try {
    await client.query('begin');
    await client.query('set local role nca_super'); // see withTenantContext's comment on why LOCAL, not plain SET
    const result = await fn(client);
    await commitOrThrow(client);
    return result;
  } catch (err) {
    await client.query('rollback').catch(() => {});
    throw err;
  } finally {
    await releaseClean(client);
  }
}

// Every access token, refresh token and remembered device of the user stops
// working on its next use (all carry the old token_version).
// Every AI-assistant connection of this person ends (C642). A signed-in password change keeps its own session, so it
// does not bump token_version; a bump (sign out everywhere, a password reset) ends them in the database itself (the
// users trigger of the C642 migration). Returns how many ended.
export async function endAssistantConnections(userId: string): Promise<number> {
  return withBackendConnection(async (db) => {
    const res = await db.query(`update mcp_grants set revoked_at = now(), revoke_reason = 'password' where user_id = $1 and revoked_at is null`, [userId]);
    return res.rowCount ?? 0;
  });
}

export async function bumpTokenVersion(userId: string): Promise<number> {
  return asAccountService(async (client) => {
    const { rows } = await client.query(
      `update users set token_version = token_version + 1, updated_at = now() where user_id = $1 returning token_version`,
      [userId]
    );
    if (!rows[0]) throw new Error('bumpTokenVersion: no such user');
    return Number(rows[0].token_version);
  });
}

// Sign-in by mobile number: the account's email, only when exactly one active
// account has that number (compared on the last 10 digits).
export async function emailForPhone(tenDigits: string): Promise<string | null> {
  return asAccountService(async (client) => {
    const { rows } = await client.query(
      `select email from users
       where is_active and email is not null and phone is not null
         and right(regexp_replace(phone, '\\D', '', 'g'), 10) = $1
       limit 2`,
      [tenDigits]
    );
    return rows.length === 1 ? (rows[0].email as string) : null;
  });
}

export async function ownPhone(userId: string): Promise<string | null> {
  return asAccountService(async (client) => {
    const { rows } = await client.query(`select phone from users where user_id = $1`, [userId]);
    return (rows[0]?.phone as string | null) ?? null;
  });
}

// The language the signed-in user chose for the app (C134), or null when
// they have never chosen. Only 'en' and 'hi' can be stored (a check in the
// database), and the caller passes a value it has already checked.
export async function ownLanguage(userId: string): Promise<'en' | 'hi' | null> {
  return asAccountService(async (client) => {
    const { rows } = await client.query(`select ui_language from users where user_id = $1`, [userId]);
    const v = rows[0]?.ui_language;
    return v === 'en' || v === 'hi' ? v : null;
  });
}

export async function setOwnLanguage(userId: string, lang: 'en' | 'hi'): Promise<void> {
  await asAccountService(async (client) => {
    await client.query(`update users set ui_language = $2, updated_at = now() where user_id = $1`, [userId, lang]);
  });
}

// Whether the signed-in person gets the evening school summary by email (C626); on until they turn it off.
export async function ownEveningSummary(userId: string): Promise<boolean> {
  return asAccountService(async (client) => {
    const { rows } = await client.query(`select evening_summary_email from users where user_id = $1`, [userId]);
    return rows[0]?.evening_summary_email !== false;
  });
}

export async function setOwnEveningSummary(userId: string, on: boolean): Promise<void> {
  await asAccountService(async (client) => {
    await client.query(`update users set evening_summary_email = $2, updated_at = now() where user_id = $1`, [userId, on]);
  });
}

// The first-visit tours the signed-in user has finished or skipped (C138).
// The caller passes a tour id it has already checked against the contract.
export async function ownToursSeen(userId: string): Promise<string[]> {
  return asAccountService(async (client) => {
    const { rows } = await client.query(`select tours_seen from users where user_id = $1`, [userId]);
    return Array.isArray(rows[0]?.tours_seen) ? (rows[0].tours_seen as string[]) : [];
  });
}

export const MARK_TOUR_SEEN_SQL = `update users set tours_seen = case when $2 = any(tours_seen) then tours_seen else array_append(tours_seen, $2) end, updated_at = now()
       where user_id = $1 returning tours_seen`;

// Adds one tour to the user's own list (once) and returns the list.
export async function markTourSeen(userId: string, tourId: string): Promise<string[]> {
  return asAccountService(async (client) => {
    const { rows } = await client.query(MARK_TOUR_SEEN_SQL, [userId, tourId]);
    return Array.isArray(rows[0]?.tours_seen) ? (rows[0].tours_seen as string[]) : [];
  });
}

// Sets (or clears, with null) the signed-in user's own mobile number.
// Returns false when another account already uses that number.
export async function setOwnPhone(userId: string, phone: string | null): Promise<boolean> {
  return asAccountService(async (client) => {
    if (phone) {
      const { rows } = await client.query(
        `select 1 from users where user_id <> $1 and phone is not null
           and right(regexp_replace(phone, '\\D', '', 'g'), 10) = right($2, 10) limit 1`,
        [userId, phone]
      );
      if (rows.length) return false;
    }
    await client.query(`update users set phone = $2, updated_at = now() where user_id = $1`, [userId, phone]);
    return true;
  });
}

// ---- The Family app (M1, C247) ----------------------------------------------------------------------------------
// A family session is not a staff session: its own claims type and cookie (src/lib/family/session.ts), its own
// database role (family_app) and its own GUC (app.current_account_id), set here and nowhere else, from an account id
// that came out of a verified family session. family_app holds no right on any public.* table, and app_user and
// nca_super hold none on family.*, so a staff request can never read a family row, nor the reverse, even by mistake.

export class FamilySessionRevokedError extends Error {
  constructor(reason: string) {
    super(`family session revoked: ${reason}`);
    this.name = 'FamilySessionRevokedError';
  }
}

const ACCOUNT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function familyContextStatements(accountIdOrNull: string | null) {
  if (accountIdOrNull !== null && !ACCOUNT_ID.test(accountIdOrNull)) throw new Error('familyContextStatements: not an account id');
  return {
    setRole: `set local role family_app`,
    setAccount: `select set_config('app.current_account_id', $1, true)`,
    setAccountArg: accountIdOrNull ?? '',
    checkLive: `select token_version from family.accounts where account_id = $1`,
    // A child's own phone (M2b-2, C342): every family table shows that one child only, and the phone must still be linked.
    setChild: `select set_config('app.current_child_id', $1, true)`,
    checkDevice: `select 1 from family.child_devices where device_id = $1 and account_id = $2 and child_id = $3 and revoked_at is null`,
    touchDevice: `update family.child_devices set last_seen_at = now() where device_id = $1 and (last_seen_at is null or last_seen_at < now() - interval '1 hour')`,
  };
}

// A family session's claims. `device`: the session is a child's own phone (M2b-2, C342), for that one child. Family
// code builds claims only through familyClaims (src/lib/family/db.ts), so the phone's scope is never dropped
// (test/family/child-phone.test.ts checks every call site).
export type FamilyDevice = { deviceId: string; childId: string };
export type FamilyClaims = { accountId: string; tokenVersion: number; device?: FamilyDevice | null };

// The account live, and a child's phone still linked to that child: on every request, so removing the phone ends it now.
async function checkFamilyLive(client: PoolClient, stmts: ReturnType<typeof familyContextStatements>, claims: FamilyClaims): Promise<void> {
  const device = claims.device ?? null;
  if (device) {
    if (!ACCOUNT_ID.test(device.deviceId) || !ACCOUNT_ID.test(device.childId)) throw new FamilySessionRevokedError('not a device');
    await client.query(stmts.setChild, [device.childId]);
  }
  const { rows } = await client.query(stmts.checkLive, [claims.accountId]);
  if (!rows[0]) throw new FamilySessionRevokedError('account not found');
  if (Number(rows[0].token_version) !== claims.tokenVersion) throw new FamilySessionRevokedError('token_version mismatch');
  if (device) {
    const linked = (await client.query(stmts.checkDevice, [device.deviceId, claims.accountId, device.childId])).rows[0];
    if (!linked) throw new FamilySessionRevokedError('device removed');
    await client.query(stmts.touchDevice, [device.deviceId]);
  }
}

async function familyTransaction<T>(claims: FamilyClaims | null, fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const stmts = familyContextStatements(claims?.accountId ?? null);
  const client = await getPool().connect();
  try {
    await client.query('begin');
    await client.query(stmts.setRole); // LOCAL, as in withTenantContext
    await client.query(stmts.setAccount, [stmts.setAccountArg]);
    // Live on every request: a deleted account, "sign out everywhere" (token_version bumped), or a child's phone the
    // parent removed ends the session now.
    if (claims) await checkFamilyLive(client, stmts, claims);
    const result = await fn(client);
    await commitOrThrow(client);
    return result;
  } catch (err) {
    await client.query('rollback').catch(() => {});
    throw err;
  } finally {
    await releaseClean(client);
  }
}

// Every request of a signed-in family: own account only (and, on a child's own phone, that one child), by the database's
// own rules.
export async function withFamilyContext<T>(claims: FamilyClaims, fn: (client: PoolClient) => Promise<T>): Promise<T> {
  assertNoAgentTx('withFamilyContext');
  return familyTransaction(claims, fn);
}

// School Link (C230-AA; docs/family-app/03 §4): a linked school read AS the guardian its office made the connect code
// for, so the school's own parent rules decide every row (own children only, read only, its consent ledger first).
// One transaction, two steps: as the family (live account, its own link, not revoked), then as that guardian in that
// school, with the guardian still on record and not merged. A link revoked by either side ends here, this request.
export class SchoolLinkGoneError extends Error {}
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function withGuardianContext<T>(
  claims: FamilyClaims,
  linkId: string,
  fn: (client: PoolClient, link: { schoolId: string; parentId: string }) => Promise<T>
): Promise<T> {
  assertNoAgentTx('withGuardianContext');
  if (!UUID_RE.test(linkId)) throw new SchoolLinkGoneError('not a link id');
  const fam = familyContextStatements(claims.accountId);
  const client = await getPool().connect();
  try {
    await client.query('begin');
    await client.query(fam.setRole);
    await client.query(fam.setAccount, [fam.setAccountArg]);
    await checkFamilyLive(client, fam, claims);
    const link = (
      await client.query(`select school_id, parent_id from family.school_links where link_id = $1 and account_id = $2 and revoked_at is null`, [linkId, claims.accountId])
    ).rows[0] as { school_id: string; parent_id: string } | undefined;
    if (!link) throw new SchoolLinkGoneError('link not active');
    // A child's own phone reads a school only through its own child's match (the family's child links show that child only).
    if (claims.device && !(await client.query(`select 1 from family.child_links where link_id = $1 and child_id = $2`, [linkId, claims.device.childId])).rows[0]) {
      throw new SchoolLinkGoneError('not this child');
    }
    const stmts = tenantContextStatements(link.school_id, 'parent');
    await client.query(stmts.setRole);
    await client.query(stmts.setTenant, [link.school_id]);
    await client.query(stmts.setRoleGuc, ['parent']);
    await client.query(stmts.setUser, [link.parent_id]);
    const guardian = (await client.query(`select 1 from parents where parent_id = $1 and merged_into is null`, [link.parent_id])).rows[0];
    if (!guardian) throw new SchoolLinkGoneError('guardian not on record');
    const result = await fn(client, { schoolId: link.school_id, parentId: link.parent_id });
    await commitOrThrow(client);
    return result;
  } catch (err) {
    await client.query('rollback').catch(() => {});
    throw err;
  } finally {
    await releaseClean(client);
  }
}

// Before any account (sign-in, the code step) and for screens with no session: the same role with no account, so no
// family row is visible. Only the sign-in functions, the switches Control sets and published content are reachable.
export async function withFamilyGate<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  assertNoAgentTx('withFamilyGate');
  return familyTransaction(null, fn);
}

// Control → AI's route revisions (G2, C370): why the transaction changes a profile's route (a save, an undo or a
// rollback, and the revision a rollback restores), for the trigger that writes the revision. Not a tenant or role
// setting: the two nca.ai_route_* names only, local to the transaction; kept here so every set_config stays in this
// module (scripts/check_choke_point.py). Empty strings clear them.
export function aiRouteActivationStatement(activation: 'set' | 'undo' | 'rollback' | '', rollbackOf: string): { sql: string; params: string[] } {
  return { sql: `select set_config('nca.ai_route_activation', $1, true), set_config('nca.ai_route_rollback_of', $2, true)`, params: [activation, rollbackOf] };
}
