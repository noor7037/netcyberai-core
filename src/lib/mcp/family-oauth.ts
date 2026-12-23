import type { PoolClient } from 'pg';
import { commitOrThrow, withBackendConnection } from '@/lib/auth/db';
import { MCP_ACCESS_TTL_SECONDS, signMcpAccessToken } from '@/lib/auth/jwt';
import { familyResourceUrl, newSecret, pkceMatches, sha256hex, CODE_TTL_SECONDS, type AuthorizeRequest, type TokenAnswer } from './oauth';

// The Family app's door to the shared OAuth server (scripts/check_family_boundary.py): the request check and the
// addresses are re-exported from here, so family pages and routes import one module.
export { checkAuthorize, errorRedirect, familyResourceUrl, publicOrigin } from './oauth';

// The parent MCP's grants (docs/51 §8; C615, C633, C635). The same OAuth server as the staff MCP (registration, PKCE S256,
// exact return addresses, one-use 60-second codes, rotating refresh tokens, reuse ends the grant), on its own tables:
// one child per grant, read only, 30 days. The Family app's sign-in and a fresh parent PIN decide who connects
// (api/family/oauth/consent). Every secret is stored only as a hash. All of it runs as app_backend.

export const FAMILY_GRANT_TTL_DAYS = 30;
export const FAMILY_REFRESH_TTL_DAYS = 30;

export async function parentsOpen(db?: PoolClient): Promise<boolean> {
  const read = async (c: PoolClient) => (await c.query(`select public.mcp_parents_open() as open`)).rows[0]?.open === true;
  return db ? read(db) : withBackendConnection(read);
}

// After the parent allows: the grant (one child, read, 30 days) and a one-use code, in one transaction.
export async function familyGrantAndCode(who: { accountId: string; childId: string }, request: AuthorizeRequest, origin: string): Promise<string> {
  if (request.audience !== 'family') throw new Error('not a family request');
  const code = newSecret();
  await withBackendConnection(async (db) => {
    await db.query('begin');
    try {
      const { rows } = await db.query(
        `insert into mcp_family_grants (account_id, child_id, client_id, client_name, scope, expires_at)
         values ($1, $2, $3, $4, 'read', now() + make_interval(days => $5)) returning grant_id`,
        [who.accountId, who.childId, request.client.clientId, request.client.clientName, FAMILY_GRANT_TTL_DAYS]
      );
      await db.query(
        `insert into mcp_family_auth_codes (code_hash, grant_id, client_id, redirect_uri, code_challenge, expires_at)
         values ($1, $2, $3, $4, $5, now() + make_interval(secs => $6))`,
        [sha256hex(code), rows[0].grant_id, request.client.clientId, request.redirectUri, request.codeChallenge, CODE_TTL_SECONDS]
      );
      await db.query(`update mcp_clients set first_used_at = coalesce(first_used_at, now()) where client_id = $1`, [request.client.clientId]);
      await commitOrThrow(db);
    } catch (err) {
      await db.query('rollback').catch(() => {});
      throw err;
    }
  });
  const url = new URL(request.redirectUri);
  url.searchParams.set('code', code);
  if (request.state) url.searchParams.set('state', request.state);
  url.searchParams.set('iss', origin);
  return url.toString();
}

export type FamilyGrant = { accountId: string; childId: string; tokenVersion: number; scope: string; clientId: string };
const liveIn = async (db: PoolClient, grantId: string): Promise<FamilyGrant | null> => {
  const r = (await db.query(`select account_id, child_id, token_version, scope, client_id from public.mcp_family_grant_live($1)`, [grantId])).rows[0];
  return r ? { accountId: String(r.account_id), childId: String(r.child_id), tokenVersion: Number(r.token_version), scope: String(r.scope), clientId: String(r.client_id) } : null;
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export async function familyLiveGrant(grantId: string): Promise<FamilyGrant | null> {
  if (!UUID.test(grantId)) return null;
  return withBackendConnection((db) => liveIn(db, grantId));
}

export type FamilyGrantEnd = 'parent' | 'refresh_reuse' | 'code_reuse';
async function revoke(db: PoolClient, grantId: string, reason: FamilyGrantEnd): Promise<void> {
  await db.query(`update mcp_family_grants set revoked_at = now(), revoke_reason = $2 where grant_id = $1 and revoked_at is null`, [grantId, reason]);
}

async function issue(db: PoolClient, grantId: string, grant: FamilyGrant, origin: string): Promise<TokenAnswer> {
  const refresh = newSecret();
  await db.query(`insert into mcp_family_refresh_tokens (token_hash, grant_id, client_id, expires_at) values ($1, $2, $3, now() + make_interval(days => $4))`, [sha256hex(refresh), grantId, grant.clientId, FAMILY_REFRESH_TTL_DAYS]);
  await db.query(`update mcp_family_grants set last_used_at = now() where grant_id = $1`, [grantId]);
  const access = await signMcpAccessToken({ grantId, userId: grant.accountId, tokenVersion: grant.tokenVersion, audience: familyResourceUrl(origin) });
  return { ok: true, body: { access_token: access, token_type: 'Bearer', expires_in: MCP_ACCESS_TTL_SECONDS, refresh_token: refresh, scope: 'read' } };
}

// Which grant kind a code or a refresh token belongs to, so the one token endpoint serves both. Codes and tokens are
// 256-bit random values, looked up by their hash.
export async function isFamilyCode(code: string): Promise<boolean> {
  if (!code) return false;
  return withBackendConnection(async (db) => (await db.query(`select 1 from mcp_family_auth_codes where code_hash = $1`, [sha256hex(code)])).rows.length > 0);
}
export async function isFamilyRefresh(token: string): Promise<boolean> {
  if (!token) return false;
  return withBackendConnection(async (db) => (await db.query(`select 1 from mcp_family_refresh_tokens where token_hash = $1`, [sha256hex(token)])).rows.length > 0);
}

// authorization_code, as the staff exchange: spent by the statement that reads it; a spent code shown again ends its grant.
export async function exchangeFamilyCode(p: { code: string; clientId: string; redirectUri: string; verifier: string; origin: string }): Promise<TokenAnswer> {
  if (!p.code || !p.clientId || !p.redirectUri || !p.verifier) return { ok: false, error: 'invalid_request' };
  return withBackendConnection(async (db) => {
    const hash = sha256hex(p.code);
    const c = (await db.query(
      `update mcp_family_auth_codes set used_at = now() where code_hash = $1 and used_at is null
       returning grant_id, client_id, redirect_uri, code_challenge, expires_at > now() as fresh`,
      [hash]
    )).rows[0];
    if (!c) {
      const spent = (await db.query(`select grant_id from mcp_family_auth_codes where code_hash = $1`, [hash])).rows[0];
      if (spent) await revoke(db, String(spent.grant_id), 'code_reuse');
      return { ok: false, error: 'invalid_grant' };
    }
    if (!c.fresh || c.client_id !== p.clientId || c.redirect_uri !== p.redirectUri || !pkceMatches(p.verifier, String(c.code_challenge))) return { ok: false, error: 'invalid_grant' };
    const grant = await liveIn(db, String(c.grant_id));
    if (!grant || grant.clientId !== p.clientId) return { ok: false, error: 'invalid_grant' };
    await db.query(`delete from mcp_family_auth_codes where expires_at < now() - interval '1 hour'`);
    return issue(db, String(c.grant_id), grant, p.origin);
  });
}

// refresh_token, rotated at every use; a rotated token shown again means two holders, and the grant ends.
export async function refreshFamilyTokens(p: { refreshToken: string; clientId: string; origin: string }): Promise<TokenAnswer> {
  if (!p.refreshToken || !p.clientId) return { ok: false, error: 'invalid_request' };
  return withBackendConnection(async (db) => {
    const hash = sha256hex(p.refreshToken);
    const reuse = async (): Promise<TokenAnswer> => {
      const spent = (await db.query(`select grant_id from mcp_family_refresh_tokens where token_hash = $1 and used_at is not null`, [hash])).rows[0];
      if (spent) await revoke(db, String(spent.grant_id), 'refresh_reuse');
      return { ok: false, error: 'invalid_grant' };
    };
    const r = (await db.query(`select grant_id, client_id from mcp_family_refresh_tokens where token_hash = $1 and used_at is null and expires_at > now()`, [hash])).rows[0];
    if (!r) return reuse();
    if (r.client_id !== p.clientId) return { ok: false, error: 'invalid_grant' };
    const grant = await liveIn(db, String(r.grant_id));
    if (!grant) return { ok: false, error: 'invalid_grant' };
    const spent = await db.query(`update mcp_family_refresh_tokens set used_at = now() where token_hash = $1 and used_at is null returning grant_id`, [hash]);
    if (!spent.rows[0]) return reuse();
    return issue(db, String(r.grant_id), grant, p.origin);
  });
}

// RFC 7009: a parent's refresh token shown here ends its grant. True when it was one.
export async function revokeFamilyByRefreshToken(token: string): Promise<boolean> {
  if (!token) return false;
  return withBackendConnection(async (db) => {
    const row = (await db.query(`select grant_id from mcp_family_refresh_tokens where token_hash = $1`, [sha256hex(token)])).rows[0];
    if (row) await revoke(db, String(row.grant_id), 'parent');
    return Boolean(row);
  });
}

// What each call did, never its arguments or answer.
export async function recordFamilyCall(p: { grantId: string; accountId: string; tool: string; outcome: 'ok' | 'refused' | 'failed'; bytes: number; ms: number }): Promise<void> {
  await withBackendConnection(async (db) => {
    await db.query(`insert into mcp_family_calls (grant_id, account_id, tool, outcome, bytes_sent, ms) values ($1, $2, $3, $4, $5, $6)`, [p.grantId, p.accountId, p.tool, p.outcome, p.bytes, p.ms]);
    await db.query(`update mcp_family_grants set last_used_at = now() where grant_id = $1`, [p.grantId]);
  });
}

export type FamilyGrantRow = { grantId: string; childId: string; clientName: string; createdAt: string; lastUsedAt: string | null; expiresAt: string; calls30d: number };
// The account's connections still standing, newest first.
export async function familyGrants(accountId: string): Promise<FamilyGrantRow[]> {
  const { rows } = await withBackendConnection((db) =>
    db.query(
      `select g.grant_id, g.child_id, g.client_name, g.created_at, g.last_used_at, g.expires_at,
              (select count(*)::int from mcp_family_calls c where c.grant_id = g.grant_id and c.created_at > now() - interval '30 days') as calls
         from mcp_family_grants g
        where g.account_id = $1 and g.revoked_at is null and g.expires_at > now()
        order by g.created_at desc limit 50`,
      [accountId]
    )
  );
  return rows.map((r) => ({
    grantId: String(r.grant_id),
    childId: String(r.child_id),
    clientName: String(r.client_name),
    createdAt: new Date(r.created_at).toISOString(),
    lastUsedAt: r.last_used_at ? new Date(r.last_used_at).toISOString() : null,
    expiresAt: new Date(r.expires_at).toISOString(),
    calls30d: Number(r.calls),
  }));
}

// One-tap disconnect: only the account's own grant. False when it was not.
export async function disconnectFamily(grantId: string, accountId: string): Promise<boolean> {
  if (!UUID.test(grantId)) return false;
  return withBackendConnection(async (db) => {
    const r = await db.query(`update mcp_family_grants set revoked_at = now(), revoke_reason = 'parent' where grant_id = $1 and account_id = $2 and revoked_at is null returning 1`, [grantId, accountId]);
    return r.rows.length > 0;
  });
}
