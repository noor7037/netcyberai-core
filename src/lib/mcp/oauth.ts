import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { callAreas, type ActivityRow } from './activity';
import type { PoolClient } from 'pg';
import { commitOrThrow, withBackendConnection } from '@/lib/auth/db';
import { MCP_ACCESS_TTL_SECONDS, signMcpAccessToken } from '@/lib/auth/jwt';
import type { SessionClaims } from '@/lib/auth/types';

// The staff MCP's own OAuth 2.1 server (docs/45 §2). The School app's sign-in, authenticator and step-up decide who
// connects; these functions keep the rest: registered assistants, the grant, one-use sign-in codes, rotating refresh
// tokens. Every secret is stored only as a hash. All of it runs as app_backend, like `sessions`.

export const MCP_PATH = '/api/mcp';
export const SCOPE = 'read';
// Slice 2 (docs/46): 'draft' lets an assistant prepare a change that a person approves in the School app. A grant is
// read only unless the assistant asked for draft by name (C642): an assistant that names no scope gets read.
export const SCOPES: readonly string[] = ['read', 'draft'];
export type GrantScope = 'read' | 'read draft';
export const grantScope = (asked: string | null): GrantScope => (asked?.split(' ').includes('draft') ? 'read draft' : 'read');
// D2 (docs/45 §8): principal and office admin, with the authenticator and a fresh step-up at consent. A teacher too,
// once the principal lets teachers connect (Slice 2B, docs/47), and only within their own classes (teacher.ts).
export const CONNECT_ROLES: readonly string[] = ['principal', 'school_admin'];
export type Open = { platform: boolean; school: boolean; teachers: boolean };
export const mayConnect = (role: string, open: Pick<Open, 'teachers'>): boolean => CONNECT_ROLES.includes(role) || (role === 'teacher' && open.teachers);
export const CODE_TTL_SECONDS = 60;
export const REFRESH_TTL_DAYS = 30;
export const GRANT_TTL_DAYS = 90;
// Return addresses, each matched exactly, character for character (docs/46 §2): Claude's two, and OpenAI's stable one
// (offered only to a server that returns `iss`, as this one does).
export const REDIRECT_ALLOWLIST: readonly string[] = [
  'https://claude.ai/api/mcp/auth_callback',
  'https://claude.com/api/mcp/auth_callback',
  'https://chatgpt.com/connector_platform_oauth_redirect',
];
// An address on the person's own computer (RFC 8252 §7.3), as the Gemini CLI uses: only the /oauth/callback path, any
// port, and only while the platform's mcp.loopback switch is on. It cannot prove which program asks, so the consent page
// says the name is not checked.
const LOOPBACK = /^http:\/\/(localhost|127\.0\.0\.1|\[::1\]):([1-9][0-9]{0,4})\/oauth\/callback$/;
export const isLoopback = (uri: string): boolean => {
  const m = LOOPBACK.exec(uri);
  return Boolean(m && Number(m[2]) <= 65535);
};
export type Switches = { drafts: boolean; loopback: boolean };
export async function switches(db?: PoolClient): Promise<Switches> {
  const read = async (c: PoolClient) => (await c.query(`select drafts, loopback from public.mcp_switches()`)).rows[0];
  const r = db ? await read(db) : await withBackendConnection(read);
  return { drafts: r?.drafts === true, loopback: r?.loopback === true };
}
const allowed = (uri: string, loopback: boolean) => REDIRECT_ALLOWLIST.includes(uri) || (loopback && isLoopback(uri));

export const resourceUrl = (origin: string) => `${origin}${MCP_PATH}`;
// The parent MCP (docs/51, C635): its own address, so a parent's token (audience: this address) is refused by the staff
// MCP and a staff token here. An assistant names the one it connects to in `resource` (RFC 8707).
export const FAMILY_MCP_PATH = '/api/family/mcp';
export const familyResourceUrl = (origin: string) => `${origin}${FAMILY_MCP_PATH}`;
export type Audience = 'school' | 'family';
// The site's public address, worked out the same way on every OAuth and MCP route and on the consent page, so the
// issuer, the resource and the token's audience always agree: the forwarded host (as the platform sets it), else the
// Host header, else the request's own URL.
export function publicOrigin(h: { get(name: string): string | null }, fallback?: string): string {
  const host = h.get('x-forwarded-host')?.split(',')[0].trim() || h.get('host');
  if (!host) return fallback ?? 'http://localhost';
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  const proto = h.get('x-forwarded-proto')?.split(',')[0].trim() || (local ? 'http' : 'https');
  return `${proto}://${host}`;
}
export const sha256hex = (value: string) => createHash('sha256').update(value).digest('hex');
export const newSecret = () => randomBytes(32).toString('base64url');
const CHALLENGE = /^[A-Za-z0-9_-]{43}$/;
const VERIFIER = /^[A-Za-z0-9._~-]{43,128}$/;

// PKCE S256 only (RFC 7636): BASE64URL(SHA256(verifier)) must equal the challenge sent at authorize.
export function pkceMatches(verifier: string, challenge: string): boolean {
  if (!VERIFIER.test(verifier) || !CHALLENGE.test(challenge)) return false;
  const a = Buffer.from(createHash('sha256').update(verifier).digest('base64url'));
  const b = Buffer.from(challenge);
  return a.length === b.length && timingSafeEqual(a, b);
}

export type McpClient = { clientId: string; clientName: string; redirectUris: string[] };

export async function findClient(clientId: string): Promise<McpClient | null> {
  if (!/^mcp_[A-Za-z0-9_-]{32}$/.test(clientId)) return null;
  const { rows } = await withBackendConnection((db) => db.query(`select client_id, client_name, redirect_uris from mcp_clients where client_id = $1`, [clientId]));
  const r = rows[0];
  return r ? { clientId: String(r.client_id), clientName: String(r.client_name), redirectUris: r.redirect_uris as string[] } : null;
}

// Dynamic client registration (RFC 7591), for public clients with PKCE only. Anything the server does not accept is
// refused with the RFC's own error, never quietly narrowed.
export type Registration = { ok: true; client: McpClient } | { ok: false; error: 'invalid_redirect_uri' | 'invalid_client_metadata'; description: string };
export async function registerClient(body: Record<string, unknown>): Promise<Registration> {
  const uris = body.redirect_uris;
  const { loopback } = await switches();
  if (!Array.isArray(uris) || uris.length < 1 || uris.length > 5 || !uris.every((u) => typeof u === 'string' && allowed(u, loopback))) {
    return { ok: false, error: 'invalid_redirect_uri', description: 'only the listed assistant return addresses are accepted' };
  }
  const method = body.token_endpoint_auth_method ?? 'none';
  if (method !== 'none') return { ok: false, error: 'invalid_client_metadata', description: 'public clients only (token_endpoint_auth_method none, with PKCE S256)' };
  const grants = body.grant_types ?? ['authorization_code', 'refresh_token'];
  if (!Array.isArray(grants) || !grants.every((g) => g === 'authorization_code' || g === 'refresh_token')) {
    return { ok: false, error: 'invalid_client_metadata', description: 'grant_types: authorization_code and refresh_token only' };
  }
  const responses = body.response_types ?? ['code'];
  if (!Array.isArray(responses) || !responses.every((r) => r === 'code')) return { ok: false, error: 'invalid_client_metadata', description: 'response_types: code only' };
  const rawName = typeof body.client_name === 'string' ? body.client_name : 'Assistant';
  const clientName = rawName.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 100) || 'Assistant';
  const clientId = `mcp_${newSecret().slice(0, 32)}`;
  const redirectUris = [...new Set(uris as string[])];
  await withBackendConnection(async (db) => {
    await sweep(db);
    await db.query(`insert into mcp_clients (client_id, client_name, redirect_uris) values ($1, $2, $3)`, [clientId, clientName, redirectUris]);
  });
  return { ok: true, client: { clientId, clientName, redirectUris } };
}

// Housekeeping: assistants never used within a day, codes long spent, old counters. Run at every registration and on
// about one token request in a hundred, so the counters never pile up between registrations.
export async function sweep(db: PoolClient): Promise<void> {
  await db.query(`delete from mcp_clients where first_used_at is null and created_at < now() - interval '1 day'`);
  await db.query(`delete from mcp_auth_codes where expires_at < now() - interval '1 hour'`);
  await db.query(`delete from mcp_rate_windows where window_start < now() - interval '2 days'`);
}
export const sweepNow = () => Math.random() < 0.01;

export type AuthorizeRequest = { client: McpClient; redirectUri: string; codeChallenge: string; state: string | null; scope: GrantScope; local: boolean; audience: Audience };
// Checks an authorize request. Until the client and its exact return address are known, nothing is sent anywhere: the
// page shows the error ('show'). After that, errors go back to the assistant ('redirect'), as RFC 6749 §4.1.2.1 says.
export type AuthorizeCheck =
  | { ok: true; request: AuthorizeRequest }
  | { ok: false; show: 'unknown_client' | 'bad_redirect' }
  | { ok: false; redirect: string };

export function errorRedirect(redirectUri: string, error: string, state: string | null, origin: string): string {
  const url = new URL(redirectUri);
  url.searchParams.set('error', error);
  if (state) url.searchParams.set('state', state);
  url.searchParams.set('iss', origin);
  return url.toString();
}

export async function checkAuthorize(q: URLSearchParams, origin: string): Promise<AuthorizeCheck> {
  const client = await findClient(q.get('client_id') ?? '');
  if (!client) return { ok: false, show: 'unknown_client' };
  const redirectUri = q.get('redirect_uri') ?? '';
  if (!client.redirectUris.includes(redirectUri) || !allowed(redirectUri, (await switches()).loopback)) return { ok: false, show: 'bad_redirect' };
  const state = q.get('state');
  const back = (error: string): AuthorizeCheck => ({ ok: false, redirect: errorRedirect(redirectUri, error, state, origin) });
  if (q.get('response_type') !== 'code') return back('unsupported_response_type');
  // PKCE is required, and only S256: a missing challenge, 'plain', or no method at all is refused.
  const challenge = q.get('code_challenge') ?? '';
  if (q.get('code_challenge_method') !== 'S256' || !CHALLENGE.test(challenge)) return back('invalid_request');
  const scope = q.get('scope');
  if (scope && scope.split(' ').some((s) => s && !SCOPES.includes(s))) return back('invalid_scope');
  const resource = q.get('resource');
  const audience: Audience = resource === familyResourceUrl(origin) ? 'family' : 'school';
  if (resource && audience === 'school' && resource !== resourceUrl(origin)) return back('invalid_target');
  // A parent's connection is read only (C615) and never through an address on the person's computer.
  if (audience === 'family' && (isLoopback(redirectUri) || (scope && scope.split(' ').some((s) => s && s !== 'read')))) return back(isLoopback(redirectUri) ? 'invalid_request' : 'invalid_scope');
  return { ok: true, request: { client, redirectUri, codeChallenge: challenge, state, scope: audience === 'family' ? 'read' : grantScope(scope), local: isLoopback(redirectUri), audience } };
}

// After consent: the grant and a one-use code (60 seconds), in one transaction. Returns where the browser goes next.
export async function grantAndCode(claims: SessionClaims, request: AuthorizeRequest, origin: string): Promise<string> {
  const code = newSecret();
  await withBackendConnection(async (db) => {
    await db.query('begin');
    try {
      const { rows } = await db.query(
        `insert into mcp_grants (user_id, membership_id, school_id, role, client_id, client_name, scope, loopback, expires_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, now() + make_interval(days => $9)) returning grant_id`,
        [claims.sub, claims.membershipId, claims.schoolId, claims.role, request.client.clientId, request.client.clientName, request.scope, request.local, GRANT_TTL_DAYS]
      );
      await db.query(
        `insert into mcp_auth_codes (code_hash, grant_id, client_id, redirect_uri, code_challenge, expires_at)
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

export type LiveGrant = { userId: string; schoolId: string; membershipId: string; role: string; tokenVersion: number; scope: string; clientId: string; areas: string[] | null };
const liveIn = async (db: PoolClient, grantId: string): Promise<LiveGrant | null> => {
  const { rows } = await db.query(`select user_id, school_id, membership_id, role, token_version, scope, client_id, areas from public.mcp_grant_live($1)`, [grantId]);
  const r = rows[0];
  return r
    ? { userId: String(r.user_id), schoolId: String(r.school_id), membershipId: String(r.membership_id), role: String(r.role), tokenVersion: Number(r.token_version), scope: String(r.scope), clientId: String(r.client_id), areas: (r.areas as string[] | null) ?? null }
    : null;
};

// The grant as it stands now: null when it was revoked, paused or ran out, the person or their membership changed, the school
// is paused, either switch is off, or (for a grant made through the person's own computer) the loopback switch is off.
export async function liveGrant(grantId: string): Promise<LiveGrant | null> {
  if (!/^[0-9a-f-]{36}$/.test(grantId)) return null;
  return withBackendConnection((db) => liveIn(db, grantId));
}

// The person a grant belongs to while it is paused (and otherwise standing); null for any other grant. Lets a paused
// call be told why, and a refresh be answered as "try again later" rather than as the end of the connection (C625).
export async function pausedOwner(grantId: string): Promise<string | null> {
  if (!/^[0-9a-f-]{36}$/.test(grantId)) return null;
  const { rows } = await withBackendConnection((db) => db.query(`select public.mcp_grant_paused($1) as owner`, [grantId]));
  return rows[0]?.owner ? String(rows[0].owner) : null;
}
export const PAUSED_MESSAGE = 'this connection is paused by the school; ask the person to resume it in the School app';

export type GrantEnd = 'person' | 'office' | 'refresh_reuse' | 'code_reuse';
export async function revokeGrant(db: PoolClient, grantId: string, reason: GrantEnd, by: string | null): Promise<void> {
  await db.query(`update mcp_grants set revoked_at = now(), revoke_reason = $2, revoked_by = $3 where grant_id = $1 and revoked_at is null`, [grantId, reason, by]);
}

export type TokenAnswer =
  | { ok: true; body: { access_token: string; token_type: 'Bearer'; expires_in: number; refresh_token: string; scope: string } }
  | { ok: false; error: 'invalid_grant' | 'invalid_request' | 'temporarily_unavailable' };

async function issue(db: PoolClient, grantId: string, grant: LiveGrant, origin: string): Promise<TokenAnswer> {
  const refresh = newSecret();
  await db.query(
    `insert into mcp_refresh_tokens (token_hash, grant_id, client_id, expires_at) values ($1, $2, $3, now() + make_interval(days => $4))`,
    [sha256hex(refresh), grantId, grant.clientId, REFRESH_TTL_DAYS]
  );
  await db.query(`update mcp_grants set last_used_at = now() where grant_id = $1`, [grantId]);
  const access = await signMcpAccessToken({ grantId, userId: grant.userId, tokenVersion: grant.tokenVersion, audience: resourceUrl(origin) });
  return { ok: true, body: { access_token: access, token_type: 'Bearer', expires_in: MCP_ACCESS_TTL_SECONDS, refresh_token: refresh, scope: grant.scope === 'read' ? 'read' : 'read draft' } };
}

// authorization_code: the code is spent by the same statement that reads it, so it works once. A spent code shown
// again ends the grant it made (RFC 6749 §4.1.2: the code may have been stolen).
export async function exchangeCode(p: { code: string; clientId: string; redirectUri: string; verifier: string; origin: string }): Promise<TokenAnswer> {
  if (!p.code || !p.clientId || !p.redirectUri || !p.verifier) return { ok: false, error: 'invalid_request' };
  return withBackendConnection(async (db) => {
    const hash = sha256hex(p.code);
    const { rows } = await db.query(
      `update mcp_auth_codes set used_at = now() where code_hash = $1 and used_at is null
       returning grant_id, client_id, redirect_uri, code_challenge, expires_at > now() as fresh`,
      [hash]
    );
    const c = rows[0];
    if (!c) {
      const spent = (await db.query(`select grant_id from mcp_auth_codes where code_hash = $1`, [hash])).rows[0];
      if (spent) await revokeGrant(db, String(spent.grant_id), 'code_reuse', null);
      return { ok: false, error: 'invalid_grant' };
    }
    if (!c.fresh || c.client_id !== p.clientId || c.redirect_uri !== p.redirectUri || !pkceMatches(p.verifier, String(c.code_challenge))) return { ok: false, error: 'invalid_grant' };
    const grant = await liveIn(db, String(c.grant_id));
    if (!grant || grant.clientId !== p.clientId) return { ok: false, error: 'invalid_grant' };
    if (sweepNow()) await sweep(db);
    return issue(db, String(c.grant_id), grant, p.origin);
  });
}

// refresh_token: rotated at every use. A token already rotated and shown again means two holders: the grant ends.
// The grant is checked live before the token is spent: while it is paused (a switch off, the school suspended) the
// token is refused but kept, so the assistant's retry once it is back is not taken for a second holder.
export async function refreshTokens(p: { refreshToken: string; clientId: string; origin: string }): Promise<TokenAnswer> {
  if (!p.refreshToken || !p.clientId) return { ok: false, error: 'invalid_request' };
  return withBackendConnection(async (db) => {
    const hash = sha256hex(p.refreshToken);
    const reuse = async (): Promise<TokenAnswer> => {
      const spent = (await db.query(`select grant_id from mcp_refresh_tokens where token_hash = $1 and used_at is not null`, [hash])).rows[0];
      if (spent) await revokeGrant(db, String(spent.grant_id), 'refresh_reuse', null);
      return { ok: false, error: 'invalid_grant' };
    };
    const r = (await db.query(`select grant_id, client_id from mcp_refresh_tokens where token_hash = $1 and used_at is null and expires_at > now()`, [hash])).rows[0];
    if (!r) return reuse();
    if (r.client_id !== p.clientId) return { ok: false, error: 'invalid_grant' };
    const grant = await liveIn(db, String(r.grant_id));
    if (!grant) {
      // A paused grant is not an ended one: the token is kept and the assistant is told to try again later, so it
      // does not throw its connection away and ask for a new consent.
      const paused = (await db.query(`select public.mcp_grant_paused($1) as owner`, [String(r.grant_id)])).rows[0]?.owner;
      return { ok: false, error: paused ? 'temporarily_unavailable' : 'invalid_grant' };
    }
    // Spent by the statement that checks it is unspent: of two requests racing with one token, the second is reuse.
    const spent = await db.query(`update mcp_refresh_tokens set used_at = now() where token_hash = $1 and used_at is null returning grant_id`, [hash]);
    if (!spent.rows[0]) return reuse();
    if (sweepNow()) await sweep(db);
    return issue(db, String(r.grant_id), grant, p.origin);
  });
}

// RFC 7009: a refresh token shown here ends its grant. The answer is the same whether or not it was known.
export async function revokeByRefreshToken(token: string): Promise<void> {
  if (!token) return;
  await withBackendConnection(async (db) => {
    const row = (await db.query(`select grant_id from mcp_refresh_tokens where token_hash = $1`, [sha256hex(token)])).rows[0];
    if (row) await revokeGrant(db, String(row.grant_id), 'person', null);
  });
}

// What the MCP route records after each tool call: never the arguments or the answer.
export async function recordCall(p: { grantId: string; schoolId: string; tool: string; routes: string[]; outcome: 'ok' | 'refused' | 'failed'; rows: number; bytes: number; ms: number }): Promise<void> {
  await withBackendConnection(async (db) => {
    await db.query(
      `insert into mcp_calls (grant_id, school_id, tool, routes, outcome, rows_sent, bytes_sent, ms) values ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [p.grantId, p.schoolId, p.tool, p.routes.slice(0, 15), p.outcome, p.rows, p.bytes, p.ms]
    );
    await db.query(`update mcp_grants set last_used_at = now() where grant_id = $1`, [p.grantId]);
  });
}

// Whether assistants may connect at a school now: the platform switch, and the school's own.
export async function assistantsOpen(schoolId: string): Promise<Open> {
  const { rows } = await withBackendConnection((db) => db.query(`select platform, school, teachers from public.mcp_open($1)`, [schoolId]));
  return { platform: rows[0]?.platform === true, school: rows[0]?.school === true, teachers: rows[0]?.teachers === true };
}

export type GrantRow = { grantId: string; userId: string; role: string; clientName: string; createdAt: string; lastUsedAt: string | null; calls30d: number; expiresAt: string; pausedAt: string | null; areas: string[] | null };
// The grants still standing at a school: one person's own, or (for the office) everyone's.
export async function standingGrants(schoolId: string, userId: string, everyone: boolean): Promise<GrantRow[]> {
  const { rows } = await withBackendConnection((db) =>
    db.query(
      `select g.grant_id, g.user_id, g.role, g.client_name, g.created_at, g.last_used_at, g.expires_at, g.paused_at, g.areas,
              (select count(*)::int from mcp_calls c where c.grant_id = g.grant_id and c.created_at > now() - interval '30 days') as calls
         from mcp_grants g
        where g.school_id = $1 and g.revoked_at is null and g.expires_at > now() and (g.user_id = $2 or $3)
        order by g.created_at desc limit 100`,
      [schoolId, userId, everyone]
    )
  );
  return rows.map((r) => ({
    grantId: String(r.grant_id),
    userId: String(r.user_id),
    role: String(r.role),
    clientName: String(r.client_name),
    createdAt: new Date(r.created_at).toISOString(),
    lastUsedAt: r.last_used_at ? new Date(r.last_used_at).toISOString() : null,
    calls30d: Number(r.calls),
    expiresAt: new Date(r.expires_at).toISOString(),
    pausedAt: r.paused_at ? new Date(r.paused_at).toISOString() : null,
    areas: (r.areas as string[] | null) ?? null,
  }));
}

// Assistant activity (C622): the last 30 days of calls, newest first, at most 50. A person sees their own connections'
// calls; the office sees the whole school's, including connections since ended. Only the school's own rows: both the
// call and its grant must belong to it.
export async function recentCalls(schoolId: string, userId: string, everyone: boolean): Promise<ActivityRow[]> {
  const { rows } = await withBackendConnection((db) =>
    db.query(
      `select c.created_at, c.tool, c.routes, c.outcome, c.rows_sent, g.user_id, g.client_name
         from mcp_calls c join mcp_grants g on g.grant_id = c.grant_id
        where c.school_id = $1 and g.school_id = $1 and (g.user_id = $2 or $3) and c.created_at > now() - interval '30 days'
        order by c.created_at desc limit 50`,
      [schoolId, userId, everyone]
    )
  );
  return rows.map((r) => ({
    at: new Date(r.created_at).toISOString(),
    userId: String(r.user_id),
    clientName: String(r.client_name),
    tool: String(r.tool),
    areas: callAreas((r.routes as string[] | null) ?? []),
    rows: Number(r.rows_sent),
    outcome: r.outcome as ActivityRow['outcome'],
  }));
}

// Disconnect: the person's own grant, or, for the office, any grant of their school. False when it was neither.
export async function disconnect(grantId: string, by: { userId: string; schoolId: string; office: boolean }): Promise<boolean> {
  if (!/^[0-9a-f-]{36}$/.test(grantId)) return false;
  return withBackendConnection(async (db) => {
    const g = (await db.query(`select user_id, school_id from mcp_grants where grant_id = $1 and revoked_at is null`, [grantId])).rows[0];
    if (!g || g.school_id !== by.schoolId) return false;
    const own = g.user_id === by.userId;
    if (!own && !by.office) return false;
    await revokeGrant(db, grantId, own ? 'person' : 'office', by.userId);
    return true;
  });
}

// Per-connection controls (C625): pause and resume, an earlier end date, and the parts of the school a connection may
// see. The person's own connection, or, for the principal and the office, any of their school's. A pause is not an end:
// the grant and its refresh tokens stay. An end date only ever brings the end closer, and never earlier than tomorrow.
export type ConnectionChange =
  | { kind: 'pause' }
  | { kind: 'resume' }
  | { kind: 'end'; date: string } // YYYY-MM-DD, a school day in India
  | { kind: 'areas'; areas: string[] | null };
export type ConnectionResult =
  | { ok: true; before: { pausedAt: string | null; expiresAt: string; areas: string[] | null }; after: { pausedAt: string | null; expiresAt: string; areas: string[] | null } }
  | { ok: false; error: 'not_found' | 'bad_date' | 'bad_areas' };
const DATE = /^\d{4}-\d{2}-\d{2}$/;
export async function changeConnection(grantId: string, by: { userId: string; schoolId: string; office: boolean }, change: ConnectionChange, allowedAreas: (role: string) => readonly string[]): Promise<ConnectionResult> {
  if (!/^[0-9a-f-]{36}$/.test(grantId)) return { ok: false, error: 'not_found' };
  return withBackendConnection(async (db) => {
    await db.query('begin');
    try {
      const g = (await db.query(`select user_id, school_id, role, paused_at, expires_at, areas from mcp_grants where grant_id = $1 and revoked_at is null and expires_at > now() for update`, [grantId])).rows[0];
      if (!g || g.school_id !== by.schoolId || (g.user_id !== by.userId && !by.office)) {
        await db.query('rollback');
        return { ok: false, error: 'not_found' } as const;
      }
      const snap = (r: Record<string, unknown>) => ({ pausedAt: r.paused_at ? new Date(r.paused_at as string).toISOString() : null, expiresAt: new Date(r.expires_at as string).toISOString(), areas: (r.areas as string[] | null) ?? null });
      const before = snap(g);
      if (change.kind === 'pause') await db.query(`update mcp_grants set paused_at = coalesce(paused_at, now()) where grant_id = $1`, [grantId]);
      else if (change.kind === 'resume') await db.query(`update mcp_grants set paused_at = null where grant_id = $1`, [grantId]);
      else if (change.kind === 'end') {
        // The end of that day in India (UTC+5:30, no daylight saving), from tomorrow on, and only earlier than now.
        if (!DATE.test(change.date)) { await db.query('rollback'); return { ok: false, error: 'bad_date' } as const; }
        const ok = (await db.query(
          `with d as (select (($2::date + 1)::timestamp at time zone 'Asia/Kolkata') as at)
           update mcp_grants g set expires_at = d.at from d
            where g.grant_id = $1 and d.at > (((now() at time zone 'Asia/Kolkata')::date + 1)::timestamp at time zone 'Asia/Kolkata') and d.at <= g.expires_at
           returning 1`,
          [grantId, change.date]
        )).rows[0];
        if (!ok) { await db.query('rollback'); return { ok: false, error: 'bad_date' } as const; }
      } else {
        const allowed = new Set(allowedAreas(String(g.role)));
        const asked = change.areas === null ? null : [...new Set(change.areas)];
        if (asked !== null && (asked.length < 1 || !asked.every((a) => allowed.has(a)))) { await db.query('rollback'); return { ok: false, error: 'bad_areas' } as const; }
        // Every part the role allows, chosen one by one, is the same as no limit.
        const everything = asked !== null && asked.length === allowed.size;
        await db.query(`update mcp_grants set areas = $2 where grant_id = $1`, [grantId, asked === null || everything ? null : asked]);
      }
      const after = snap((await db.query(`select paused_at, expires_at, areas from mcp_grants where grant_id = $1`, [grantId])).rows[0]);
      await commitOrThrow(db);
      return { ok: true, before, after } as const;
    } catch (err) {
      await db.query('rollback').catch(() => {});
      throw err;
    }
  });
}

// The end date a person may pick, in India's calendar: from tomorrow, and not past the day before the grant's own end
// (an end date is the end of that day, and a connection's end is never moved later).
const DAY = 86_400_000;
const IST = 19_800_000;
const istDay = (ms: number) => new Date(ms + IST).toISOString().slice(0, 10);
export function endRange(expiresAt: string, now = Date.now()) {
  const last = istDay(new Date(expiresAt).getTime() - DAY);
  const first = istDay(now + DAY);
  return { endsOn: istDay(new Date(expiresAt).getTime() - 1), endMin: first, endMax: last >= first ? last : null };
}

// Whether the school's teachers may connect an assistant (the principal's choice). Off stops every teacher's grant at
// its next call (mcp_grant_live).
export async function setTeacherSwitch(schoolId: string, teachers: boolean, by: string): Promise<void> {
  await withBackendConnection((db) =>
    db.query(
      `insert into mcp_school_switches (school_id, enabled, teachers, updated_by) values ($1, true, $2, $3)
       on conflict (school_id) do update set teachers = excluded.teachers, updated_by = excluded.updated_by, updated_at = now()`,
      [schoolId, teachers, by]
    )
  );
}

// The school's own switch for assistants. Off stops every grant of the school at its next call.
export async function setSchoolSwitch(schoolId: string, enabled: boolean, by: string): Promise<void> {
  await withBackendConnection((db) =>
    db.query(
      `insert into mcp_school_switches (school_id, enabled, updated_by) values ($1, $2, $3)
       on conflict (school_id) do update set enabled = excluded.enabled, updated_by = excluded.updated_by, updated_at = now()`,
      [schoolId, enabled, by]
    )
  );
}
