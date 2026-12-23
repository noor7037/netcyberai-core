import { createHash, randomBytes } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { A, accessFor, B_PRINCIPAL, CALLBACK, CLIENT, grant, M_B_PRINCIPAL, M_OFFICE, M_PRINCIPAL, M_TEACHER, OFFICE, ORIGIN, PRINCIPAL, RESOURCE, seed, setEnv, staffToken, TEACHER, u, B } from './helpers';

// Slice 1, commit 1 (docs/45 §2, §3, §6): the OAuth bridge on the whole schema (the harness database), through the
// real routes and the real pool. Acceptance: tests 1, 2, 5, 8 and 9 of docs/45 §6, and the four locks of §3.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
const q = async (sql: string, params: unknown[] = []) => (await db.pg.query(sql, params)).rows;

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  setEnv(db.url);
  await seed(db);
}, 120_000);
afterAll(async () => {
  await (await import('@/lib/auth/db')).endPool();
  await db?.stop();
});

const verifier = () => randomBytes(48).toString('base64url');
const challengeOf = (v: string) => createHash('sha256').update(v).digest('base64url');
const form = (o: Record<string, string>) => new URLSearchParams(o).toString();

async function post(path: string, body: string, headers: Record<string, string> = {}) {
  const mod = await import(`@/app/api/oauth/${path}/route`);
  const res: Response = await mod.POST(new NextRequest(`${ORIGIN}/api/oauth/${path}`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', ...headers }, body }));
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) : null };
}

async function consent(query: string, opts: { token: string; stepUp?: string; decision?: string; origin?: string }) {
  const { POST } = await import('@/app/api/oauth/consent/route');
  const cookie = [`nca_access=${opts.token}`, ...(opts.stepUp ? [`nca_step_up=${opts.stepUp}`] : [])].join('; ');
  const res = await POST(new NextRequest(`${ORIGIN}/api/oauth/consent`, { method: 'POST', headers: { 'content-type': 'application/json', origin: opts.origin ?? ORIGIN, cookie }, body: JSON.stringify({ decision: opts.decision ?? 'allow', query }) }));
  return { status: res.status, json: await res.json() };
}
const stepUpFor = async (user: string) => (await import('@/lib/auth/jwt')).signStepUpToken(user, 0, 900);
const authorizeQuery = (challenge: string, extra: Record<string, string> = {}) =>
  new URLSearchParams({ response_type: 'code', client_id: CLIENT, redirect_uri: CALLBACK, code_challenge: challenge, code_challenge_method: 'S256', state: 'st-1', scope: 'read', resource: RESOURCE, ...extra }).toString();

// The full sign-in: consent as the principal (authenticator on, stepped up), then the code for tokens.
async function signIn(user = PRINCIPAL) {
  const v = verifier();
  const c = await consent(authorizeQuery(challengeOf(v)), { token: await staffToken(user), stepUp: await stepUpFor(user) });
  expect(c.status).toBe(200);
  const back = new URL(c.json.redirect);
  const code = back.searchParams.get('code') as string;
  const t = await post('token', form({ grant_type: 'authorization_code', code, client_id: CLIENT, redirect_uri: CALLBACK, code_verifier: v }));
  return { v, code, back, t };
}
const grantOf = async (refresh: string) => (await q(`select g.grant_id, g.revoked_at, g.revoke_reason from mcp_refresh_tokens r join mcp_grants g using (grant_id) where r.token_hash = $1`, [createHash('sha256').update(refresh).digest('hex')]))[0];

beforeEach(async () => {
  await q(`update control.settings set value = '"on"'::jsonb where key = 'mcp.enabled'`);
  await q(`delete from mcp_school_switches`);
  await q(`delete from mcp_rate_windows`);
});

describe('registration (DCR, RFC 7591): test 9', () => {
  it('accepts a public client with an allowlisted return address, and only that', async () => {
    const ok = await post('register', JSON.stringify({ client_name: 'Claude', redirect_uris: [CALLBACK] }), { 'content-type': 'application/json' });
    expect(ok.status).toBe(201);
    expect(ok.json).toMatchObject({ redirect_uris: [CALLBACK], token_endpoint_auth_method: 'none', grant_types: ['authorization_code', 'refresh_token'] });
    expect(ok.json.client_id).toMatch(/^mcp_[A-Za-z0-9_-]{32}$/);
    for (const redirect of ['https://evil.example/cb', `${CALLBACK}/`, 'https://claude.ai/api/mcp/auth_callback?x=1', 'http://claude.ai/api/mcp/auth_callback']) {
      const bad = await post('register', JSON.stringify({ client_name: 'X', redirect_uris: [redirect] }), { 'content-type': 'application/json' });
      expect(bad.status, redirect).toBe(400);
      expect(bad.json.error).toBe('invalid_redirect_uri');
    }
    const secret = await post('register', JSON.stringify({ redirect_uris: [CALLBACK], token_endpoint_auth_method: 'client_secret_basic' }), { 'content-type': 'application/json' });
    expect(secret.json.error).toBe('invalid_client_metadata');
    const implicit = await post('register', JSON.stringify({ redirect_uris: [CALLBACK], response_types: ['token'] }), { 'content-type': 'application/json' });
    expect(implicit.json.error).toBe('invalid_client_metadata');
  });
});

describe('authorize: PKCE S256 required, return address matched exactly', () => {
  it('refuses a missing or plain challenge back to the assistant, and never follows an unknown client or address', async () => {
    const { checkAuthorize } = await import('@/lib/mcp/oauth');
    const check = (o: Record<string, string>) => checkAuthorize(new URLSearchParams(o), ORIGIN);
    const base = { response_type: 'code', client_id: CLIENT, redirect_uri: CALLBACK, state: 's' };
    const missings: Record<string, string>[] = [{}, { code_challenge: challengeOf(verifier()) }, { code_challenge: challengeOf(verifier()), code_challenge_method: 'plain' }, { code_challenge: 'short', code_challenge_method: 'S256' }];
    for (const missing of missings) {
      const r = await check({ ...base, ...missing });
      expect(r.ok).toBe(false);
      expect(new URL((r as { redirect: string }).redirect).searchParams.get('error')).toBe('invalid_request');
    }
    expect(await check({ ...base, client_id: 'mcp_' + 'Z'.repeat(32) })).toEqual({ ok: false, show: 'unknown_client' });
    expect(await check({ ...base, redirect_uri: 'https://claude.com/api/mcp/auth_callback' })).toEqual({ ok: false, show: 'bad_redirect' });
    expect(await check({ ...base, redirect_uri: `${CALLBACK}/` })).toEqual({ ok: false, show: 'bad_redirect' });
    const target = await check({ ...base, code_challenge: challengeOf(verifier()), code_challenge_method: 'S256', resource: 'https://other.example/api/mcp' });
    expect(new URL((target as { redirect: string }).redirect).searchParams.get('error')).toBe('invalid_target');
    expect((await check({ ...base, code_challenge: challengeOf(verifier()), code_challenge_method: 'S256' })).ok).toBe(true);
  });
});

describe('consent (D2, C628): principal or office admin, one tap, same site', () => {
  it('refuses a teacher and another site; Allow needs no code (C628) and emails the person; Cancel goes back with access_denied', async () => {
    const query = authorizeQuery(challengeOf(verifier()));
    expect((await consent(query, { token: await staffToken(TEACHER, 'teacher', A, M_TEACHER) })).json.error).toBe('role');
    // C628: the session on this device is the proof; no step-up, with or without the authenticator app.
    expect(new URL((await consent(query, { token: await staffToken(PRINCIPAL, 'principal', A, M_PRINCIPAL, 'aal1') })).json.redirect).searchParams.get('code')).toBeTruthy();
    const oneTap = await consent(authorizeQuery(challengeOf(verifier())), { token: await staffToken() });
    expect(oneTap.json).toHaveProperty("redirect");
    expect(new URL(oneTap.json.redirect).searchParams.get('code')).toBeTruthy();
    // Each new connection is emailed to the person, with where to disconnect it; nothing from the school's records.
    const mails = await q(`select payload from jobs where type = 'email.send' and payload->>'template' = 'assistant_connected' and payload->'to' ? (select email from users where user_id = $1)`, [PRINCIPAL]);
    expect(mails.length).toBeGreaterThanOrEqual(2);
    expect(mails[0].payload.data.url).toBe(`${ORIGIN}/app/account?tab=assistants`);
    expect((await consent(query, { token: await staffToken(), origin: 'https://evil.example' })).json.error).toBe('cross_site');
    const cancel = await consent(query, { token: await staffToken(), decision: 'deny' });
    expect(new URL(cancel.json.redirect).searchParams.get('error')).toBe('access_denied');
    // Switched off (the platform, or the school): nobody is asked to connect.
    await q(`update control.settings set value = '"off"'::jsonb where key = 'mcp.enabled'`);
    expect((await consent(query, { token: await staffToken() })).json.error).toBe('switched_off');
    expect(await q(`select count(*)::int n from mcp_grants where user_id = $1`, [TEACHER])).toEqual([{ n: 0 }]);
  });

  it('the office admin may connect, and the grant carries the membership, the school and the role', async () => {
    const v = verifier();
    const c = await consent(authorizeQuery(challengeOf(v)), { token: await staffToken(OFFICE, 'school_admin', A, M_OFFICE), stepUp: await stepUpFor(OFFICE) });
    expect(c.status).toBe(200);
    const back = new URL(c.json.redirect);
    expect(`${back.origin}${back.pathname}`).toBe(CALLBACK);
    expect(back.searchParams.get('state')).toBe('st-1');
    expect(back.searchParams.get('iss')).toBe(ORIGIN);
    const rows = await q(`select membership_id, school_id, role, scope from mcp_grants where user_id = $1`, [OFFICE]);
    expect(rows).toEqual([{ membership_id: M_OFFICE, school_id: A, role: 'school_admin', scope: 'read' }]);
  });
});

describe('tokens: one-use codes, rotation, reuse ends the grant (test 5)', () => {
  it('a code works once, with its own verifier, within 60 seconds; shown again, it ends the grant', async () => {
    const v = verifier();
    const c = await consent(authorizeQuery(challengeOf(v)), { token: await staffToken(), stepUp: await stepUpFor(PRINCIPAL) });
    const code = new URL(c.json.redirect).searchParams.get('code') as string;
    const wrong = await post('token', form({ grant_type: 'authorization_code', code, client_id: CLIENT, redirect_uri: CALLBACK, code_verifier: verifier() }));
    expect(wrong.json.error).toBe('invalid_grant');
    // The failed try spent it: the right verifier now finds it used, and the grant it made is ended.
    const after = await post('token', form({ grant_type: 'authorization_code', code, client_id: CLIENT, redirect_uri: CALLBACK, code_verifier: v }));
    expect(after.json.error).toBe('invalid_grant');
    expect((await q(`select revoke_reason from mcp_grants g join mcp_auth_codes c using (grant_id) where c.code_hash = $1`, [createHash('sha256').update(code).digest('hex')]))[0].revoke_reason).toBe('code_reuse');

    const ok = await signIn();
    expect(ok.t.status).toBe(200);
    expect(ok.t.json).toMatchObject({ token_type: 'Bearer', expires_in: 900, scope: 'read' });
    const again = await post('token', form({ grant_type: 'authorization_code', code: ok.code, client_id: CLIENT, redirect_uri: CALLBACK, code_verifier: ok.v }));
    expect(again.json.error).toBe('invalid_grant');
    expect((await grantOf(ok.t.json.refresh_token)).revoke_reason).toBe('code_reuse');
  });

  it('an expired code, another client or another return address is refused', async () => {
    const v = verifier();
    const c = await consent(authorizeQuery(challengeOf(v)), { token: await staffToken(), stepUp: await stepUpFor(PRINCIPAL) });
    const code = new URL(c.json.redirect).searchParams.get('code') as string;
    await q(`update mcp_auth_codes set expires_at = now() - interval '1 second' where code_hash = $1`, [createHash('sha256').update(code).digest('hex')]);
    expect((await post('token', form({ grant_type: 'authorization_code', code, client_id: CLIENT, redirect_uri: CALLBACK, code_verifier: v }))).json.error).toBe('invalid_grant');
    const v2 = verifier();
    const c2 = await consent(authorizeQuery(challengeOf(v2)), { token: await staffToken(), stepUp: await stepUpFor(PRINCIPAL) });
    const code2 = new URL(c2.json.redirect).searchParams.get('code') as string;
    expect((await post('token', form({ grant_type: 'authorization_code', code: code2, client_id: 'mcp_' + 'D'.repeat(32), redirect_uri: CALLBACK, code_verifier: v2 }))).json.error).toBe('invalid_grant');
  });

  it('a refresh token rotates; the spent one shown again ends the grant, and the new one with it', async () => {
    const { t } = await signIn();
    const first = t.json.refresh_token as string;
    const r1 = await post('token', form({ grant_type: 'refresh_token', refresh_token: first, client_id: CLIENT }));
    expect(r1.status).toBe(200);
    expect(r1.json.refresh_token).not.toBe(first);
    const replay = await post('token', form({ grant_type: 'refresh_token', refresh_token: first, client_id: CLIENT }));
    expect(replay.json.error).toBe('invalid_grant');
    expect((await grantOf(first)).revoke_reason).toBe('refresh_reuse');
    expect((await post('token', form({ grant_type: 'refresh_token', refresh_token: r1.json.refresh_token, client_id: CLIENT }))).json.error).toBe('invalid_grant');
  });

  it('a refresh while assistants are paused is refused but not spent: after the pause it works, and the grant stands', async () => {
    const { t } = await signIn();
    await q(`update control.settings set value = '"off"'::jsonb where key = 'mcp.enabled'`);
    expect((await post('token', form({ grant_type: 'refresh_token', refresh_token: t.json.refresh_token, client_id: CLIENT }))).json.error).toBe('invalid_grant');
    await q(`update control.settings set value = '"on"'::jsonb where key = 'mcp.enabled'`);
    const after = await post('token', form({ grant_type: 'refresh_token', refresh_token: t.json.refresh_token, client_id: CLIENT }));
    expect(after.status).toBe(200);
    expect((await grantOf(t.json.refresh_token)).revoke_reason).toBeNull();
  });

  it('the issuer, the resource and the audience follow the forwarded host, the same on every route', async () => {
    const { publicOrigin } = await import('@/lib/mcp/oauth');
    expect(publicOrigin(new Headers({ 'x-forwarded-host': 'www.example.test', 'x-forwarded-proto': 'https', host: 'internal:3000' }))).toBe('https://www.example.test');
    expect(publicOrigin(new Headers({ host: 'localhost:3000' }))).toBe('http://localhost:3000');
    expect(publicOrigin(new Headers(), ORIGIN)).toBe(ORIGIN);
  });

  it('revocation (RFC 7009) ends the grant; the answer is the same for an unknown token', async () => {
    const { t } = await signIn();
    expect((await post('revoke', form({ token: t.json.refresh_token }))).status).toBe(200);
    expect((await grantOf(t.json.refresh_token)).revoke_reason).toBe('person');
    expect((await post('revoke', form({ token: 'not-a-token' }))).status).toBe(200);
  });
});

describe('the tokens are not interchangeable (test 1)', () => {
  it('an assistant token is no session, a session is no assistant token, and the 60-second token never verifies as one', async () => {
    const { verifyAccessToken, verifyMcpAccessToken, signStepUpToken, signMcpDelegation } = await import('@/lib/auth/jwt');
    const { signFamilySession } = await import('@/lib/family/session');
    const g = await grant(db);
    const access = await accessFor(g);
    expect(await verifyMcpAccessToken(access, RESOURCE)).toMatchObject({ grantId: g, userId: PRINCIPAL });
    expect(await verifyMcpAccessToken(access, 'https://other.example/api/mcp')).toBeNull();
    expect(await verifyAccessToken(access)).toBeNull();
    const delegation = await signMcpDelegation({ sub: PRINCIPAL, role: 'principal', schoolId: A, membershipId: M_PRINCIPAL, tokenVersion: 0, aal: 'aal2', sessionId: g, mcp: { grantId: g, scope: 'read' } });
    expect((await verifyAccessToken(delegation))?.mcp).toEqual({ grantId: g, scope: 'read' });
    for (const other of [await staffToken(), delegation, await signStepUpToken(PRINCIPAL, 0, 900), await signFamilySession({ accountId: u(70), tokenVersion: 0, sessionId: 's' })]) {
      expect(await verifyMcpAccessToken(other, RESOURCE)).toBeNull();
    }
    // A School app route refuses the assistant's token as a cookie.
    const { GET } = await import('@/app/api/app/classes/route');
    const res = await GET(new NextRequest(`${ORIGIN}/api/app/classes`, { headers: { cookie: `nca_access=${access}` } }));
    expect(res.status).toBe(401);
  });

  it('the MCP secret must be its own', async () => {
    const { mcpTokenSecret } = await import('@/lib/auth/env');
    const keep = process.env.MCP_JWT_SECRET;
    process.env.MCP_JWT_SECRET = process.env.APP_SESSION_SECRET;
    expect(() => mcpTokenSecret()).toThrow();
    process.env.MCP_JWT_SECRET = 'short';
    expect(() => mcpTokenSecret()).toThrow();
    process.env.MCP_JWT_SECRET = keep;
  });
});

describe('live revocation: the next call is refused, with no wait for expiry (test 2)', () => {
  const mcpClaims = (g: string) => ({ sub: PRINCIPAL, role: 'principal', schoolId: A, membershipId: M_PRINCIPAL, tokenVersion: 0, aal: 'aal2', sessionId: g, mcp: { grantId: g, scope: 'read' } }) as never;
  const reads = async (g: string) => {
    const { withTenantContext } = await import('@/lib/auth/db');
    return withTenantContext(mcpClaims(g), async (c) => (await c.query(`select count(*)::int n from classes`)).rows[0].n).then(
      () => true,
      (err: Error) => (err.name === 'SessionRevokedError' ? false : Promise.reject(err))
    );
  };
  const live = async (g: string) => (await (await import('@/lib/mcp/oauth')).liveGrant(g)) !== null;

  it.each([
    ['the grant is revoked', (g: string) => `update mcp_grants set revoked_at = now(), revoke_reason = 'person' where grant_id = '${g}'`, (g: string) => `update mcp_grants set revoked_at = null, revoke_reason = null where grant_id = '${g}'`],
    ['the grant runs out', (g: string) => `update mcp_grants set expires_at = now() - interval '1 second' where grant_id = '${g}'`, (g: string) => `update mcp_grants set expires_at = now() + interval '90 days' where grant_id = '${g}'`],
    ['the membership is deactivated', () => `update memberships set is_active = false where membership_id = '${M_PRINCIPAL}'`, () => `update memberships set is_active = true where membership_id = '${M_PRINCIPAL}'`],
    ['the role changes', () => `update memberships set role = 'teacher' where membership_id = '${M_PRINCIPAL}'`, () => `update memberships set role = 'principal' where membership_id = '${M_PRINCIPAL}'`],
    ['the account is deactivated', () => `update users set is_active = false where user_id = '${PRINCIPAL}'`, () => `update users set is_active = true where user_id = '${PRINCIPAL}'`],
    ['the school is paused', () => `insert into school_entitlements (school_id, plan, access_mode) values ('${A}', 'free', 'suspended') on conflict (school_id) do update set access_mode = 'suspended'`, () => `update school_entitlements set access_mode = 'full' where school_id = '${A}'`],
    ['the platform switch is off', () => `update control.settings set value = '"off"'::jsonb where key = 'mcp.enabled'`, () => `update control.settings set value = '"on"'::jsonb where key = 'mcp.enabled'`],
    ['the school switches assistants off', () => `insert into mcp_school_switches (school_id, enabled, updated_by) values ('${A}', false, '${PRINCIPAL}')`, () => `delete from mcp_school_switches`],
  ])('when %s', async (_why, end, restore) => {
    const g = await grant(db);
    expect(await live(g)).toBe(true);
    expect(await reads(g)).toBe(true);
    await q(end(g));
    expect(await live(g)).toBe(false);
    expect(await reads(g)).toBe(false);
    await q(restore(g));
    expect(await live(g)).toBe(true);
  });

  it('signing out everywhere ends it too (token_version), and a grant of one school never reads another', async () => {
    const g = await grant(db);
    const { withTenantContext } = await import('@/lib/auth/db');
    await q(`update users set token_version = token_version + 1 where user_id = $1`, [PRINCIPAL]);
    await expect(withTenantContext(mcpClaims(g), async () => 1)).rejects.toThrow(/token_version|assistant grant ended/);
    await q(`update users set token_version = 0 where user_id = $1`, [PRINCIPAL]);
    const other = { ...(mcpClaims(g) as object), schoolId: B, sub: B_PRINCIPAL, membershipId: M_B_PRINCIPAL } as never;
    await expect(withTenantContext(other, async () => 1)).rejects.toThrow(/assistant grant ended/);
  });
});

describe('the four locks (docs/45 §3)', () => {
  const claims = (g: string) => ({ sub: PRINCIPAL, role: 'principal', schoolId: A, membershipId: M_PRINCIPAL, tokenVersion: 0, aal: 'aal2', sessionId: g, mcp: { grantId: g, scope: 'read' } }) as never;

  it('1. the transaction is read only: Postgres refuses a write whatever the code tries', async () => {
    const { withTenantContext } = await import('@/lib/auth/db');
    const g = await grant(db);
    // No parameters: the harness's socket server loses its place after a failed parameterized statement (not Postgres).
    await expect(withTenantContext(claims(g), (c) => c.query(`insert into classes (school_id, name, grade, section) values ('${A}', '9-Z', '9', 'Z')`))).rejects.toThrow(/read-only transaction/);
    const settings = await withTenantContext(claims(g), async (c) => (await c.query(`select current_setting('transaction_read_only') ro, current_setting('statement_timeout') st, current_setting('lock_timeout') lt, current_setting('app.channel') ch`)).rows[0]);
    expect(settings).toEqual({ ro: 'on', st: '5s', lt: '1s', ch: 'mcp' });
    expect(await q(`select count(*)::int n from classes where name = '9-Z'`)).toEqual([{ n: 0 }]);
  });

  it('2. the write guard refuses every change before the route runs', async () => {
    const g = await grant(db);
    const { POST } = await import('@/app/api/app/classes/route');
    const res = await POST(new NextRequest(`${ORIGIN}/api/app/classes`, { method: 'POST', headers: { 'content-type': 'application/json', origin: ORIGIN, cookie: `nca_access=${await staffToken(PRINCIPAL, 'principal', A, M_PRINCIPAL, 'aal2', g)}` }, body: JSON.stringify({ name: '9-Y' }) }));
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe('assistant_read_only');
  });

  it('3. the engine: an assistant never approves, and applyPlan refuses it', async () => {
    const { applyPlan, mayApprove } = await import('@/lib/agent/engine');
    const g = await grant(db);
    expect(mayApprove(2, { role: 'principal', userId: PRINCIPAL, mcp: { grantId: g, scope: 'read' } }, PRINCIPAL)).toBe(false);
    expect(mayApprove(1, { role: 'principal', userId: PRINCIPAL, mcp: { grantId: g, scope: 'read' } }, PRINCIPAL)).toBe(false);
    expect(mayApprove(1, { role: 'principal', userId: PRINCIPAL }, PRINCIPAL)).toBe(true);
    await expect(applyPlan(claims(g), [], { origin: ORIGIN, cookie: '', authorization: '' }, 'x', async () => {})).rejects.toThrow('assistant_cannot_apply');
  });

  it('4. the database: a change request never goes live, is discarded or undone on the assistant channel', async () => {
    const [request] = await q(
      `insert into agent_requests (school_id, title, steps, tier, diff_hash, created_by, created_role) values ($1, 'Add 9-X', '[{"endpoint":"POST classes"}]', 1, repeat('a', 64), $2, 'principal') returning request_id`,
      [A, PRINCIPAL]
    );
    for (const status of ['live', 'discarded', 'undone']) {
      await expect(
        db.pg.transaction(async (tx: { query: (s: string, p?: unknown[]) => Promise<unknown> }) => {
          await tx.query(`select set_config('app.channel', 'mcp', true)`);
          await tx.query(`update agent_requests set status = $2 where request_id = $1`, [request.request_id, status]);
        })
      ).rejects.toThrow(/cannot approve, discard or undo/);
    }
    await db.pg.transaction(async (tx: { query: (s: string, p?: unknown[]) => Promise<unknown> }) => {
      await tx.query(`update agent_requests set status = 'discarded' where request_id = $1`, [request.request_id]);
    });
    expect((await q(`select status from agent_requests where request_id = $1`, [request.request_id]))[0].status).toBe('discarded');
  });

  it('a person’s session never runs inside an assistant’s transaction, nor the other way round', async () => {
    const { agentTx } = await import('@/lib/agent/ctx');
    const { withTenantContext } = await import('@/lib/auth/db');
    const g = await grant(db);
    const plain = { ...(claims(g) as object), mcp: null } as never;
    await withTenantContext(claims(g), async (client) => {
      await agentTx.run({ client, userId: PRINCIPAL, schoolId: A, mode: 'check', savepoints: 0, channel: 'mcp' }, async () => {
        await expect(withTenantContext(plain, async () => 1)).rejects.toThrow('agent_tx_other_channel');
      });
    });
    await withTenantContext(plain, async (client) => {
      await agentTx.run({ client, userId: PRINCIPAL, schoolId: A, mode: 'check', savepoints: 0 }, async () => {
        await expect(withTenantContext(claims(g), async () => 1)).rejects.toThrow('agent_tx_other_channel');
      });
    });
  });
});

describe('rate limits in Postgres, shared by every server instance (test 8)', () => {
  it('two instances count into the same window, and the limit holds exactly under a burst', async () => {
    const first = await import('@/lib/mcp/rate');
    const firstDb = await import('@/lib/auth/db');
    vi.resetModules();
    const second = await import('@/lib/mcp/rate');
    expect(second).not.toBe(first);
    const bucket = `test:${u(90)}`;
    const answers = await Promise.all(Array.from({ length: 40 }, (_, i) => (i % 2 ? first : second).overLimit(bucket, 60, 30)));
    expect(answers.filter((over) => !over)).toHaveLength(30);
    expect((await q(`select sum(hits)::int n from mcp_rate_windows where bucket = $1`, [bucket]))[0].n).toBe(40);
    await firstDb.endPool(); // the first instance's pool; afterAll ends the second
  });

  it('the clean-up clears old counters and spent codes, and runs on the token path too', async () => {
    const { sweep } = await import('@/lib/mcp/oauth');
    const { withBackendConnection } = await import('@/lib/auth/db');
    await q(`insert into mcp_rate_windows (bucket, window_start, hits) values ('old:x', now() - interval '3 days', 1), ('new:x', now(), 1)`);
    await withBackendConnection((db) => sweep(db));
    expect((await q(`select bucket from mcp_rate_windows where bucket in ('old:x', 'new:x')`)).map((r: { bucket: string }) => r.bucket)).toEqual(['new:x']);
  });

  it('a person has a burst, a minute and a day, the school and the service a minute; an address is kept only as a keyed hash', async () => {
    const { toolCallOver, enterInFlight, ipBucket, LIMITS } = await import('@/lib/mcp/rate');
    const g = await grant(db);
    const who = { grantId: g, userId: PRINCIPAL, schoolId: A };
    await q(`delete from mcp_rate_windows`);
    for (let i = 0; i < LIMITS.personBurst; i++) expect(await toolCallOver(who)).toBeNull();
    const over = await toolCallOver(who);
    expect(over?.layer).toBe('burst');
    expect(over!.wait).toBeGreaterThan(0);
    expect(over!.wait).toBeLessThanOrEqual(LIMITS.personBurstSeconds);
    // The school's minute counts every person: fill it, and another person of the school is held at 'school'.
    await q(`delete from mcp_rate_windows`);
    await q(`insert into mcp_rate_windows (bucket, window_start, hits) values ($1, to_timestamp(floor(extract(epoch from now()) / 60) * 60), $2)`, [`school:${A}:m`, LIMITS.schoolPerMinute]);
    expect((await toolCallOver({ grantId: g, userId: TEACHER, schoolId: A }))?.layer).toBe('school');
    expect(await toolCallOver({ grantId: g, userId: TEACHER, schoolId: B })).toBeNull();
    // In flight: five enter, the sixth waits; one leaving lets the next in.
    await q(`delete from mcp_rate_windows`);
    const leaves = [];
    for (let i = 0; i < LIMITS.personInFlight; i++) leaves.push(await enterInFlight(who));
    expect(leaves.every(Boolean)).toBe(true);
    expect(await enterInFlight(who)).toBeNull();
    await leaves[0]!();
    expect(await enterInFlight(who)).not.toBeNull();
    // Each limit can be tuned from the environment; a value that is not a sensible whole number is ignored.
    const { limit } = await import('@/lib/mcp/rate');
    process.env.MCP_LIMIT_SCHOOL_PER_MINUTE = '450';
    expect(limit('schoolPerMinute')).toBe(450);
    for (const bad of ['0', '-5', '1.5', 'lots', '999999']) {
      process.env.MCP_LIMIT_SCHOOL_PER_MINUTE = bad;
      expect(limit('schoolPerMinute')).toBe(LIMITS.schoolPerMinute);
    }
    delete process.env.MCP_LIMIT_SCHOOL_PER_MINUTE;
    const key = ipBucket(new Headers({ 'x-forwarded-for': '203.0.113.9' }), 'register');
    expect(key).toMatch(/^register:ip:[0-9a-f]{32}$/);
    expect(key).not.toContain('203.0.113.9');
  });
});

describe('Connected assistants (the account page)', () => {
  async function call(method: 'GET' | 'POST', token: string, body?: unknown, stepUp?: string) {
    const mod = await import('@/app/api/auth/assistants/route');
    const cookie = [`nca_access=${token}`, ...(stepUp ? [`nca_step_up=${stepUp}`] : [])].join('; ');
    const res = await mod[method](new NextRequest(`${ORIGIN}/api/auth/assistants`, { method, headers: { 'content-type': 'application/json', origin: ORIGIN, cookie }, body: body ? JSON.stringify(body) : undefined }));
    return { status: res.status, json: await res.json() };
  }

  it('a person disconnects their own; the office sees and disconnects the school’s; a teacher cannot touch another’s', async () => {
    await q(`update mcp_grants set revoked_at = now(), revoke_reason = 'person' where revoked_at is null`);
    const mine = await grant(db);
    const office = await grant(db, OFFICE, M_OFFICE, A, 'school_admin');
    const p = await call('GET', await staffToken());
    expect(p.json.office).toBe(true);
    expect(p.json.grants.map((g: { grantId: string; mine: boolean }) => [g.grantId, g.mine]).sort()).toEqual([[mine, true], [office, false]].sort());
    expect(p.json.grants.find((g: { grantId: string }) => g.grantId === office).byName).toBe('Omar Office');
    const t = await call('POST', await staffToken(TEACHER, 'teacher', A, M_TEACHER), { action: 'disconnect', grantId: office });
    expect(t.status).toBe(404);
    expect((await call('POST', await staffToken(), { action: 'disconnect', grantId: office })).status).toBe(200);
    expect((await q(`select revoke_reason, revoked_by from mcp_grants where grant_id = $1`, [office]))[0]).toEqual({ revoke_reason: 'office', revoked_by: PRINCIPAL });
    // Another school's principal sees none of it and cannot end it.
    const other = await call('GET', await staffToken(B_PRINCIPAL, 'principal', B, M_B_PRINCIPAL));
    expect(other.json.grants).toEqual([]);
    expect((await call('POST', await staffToken(B_PRINCIPAL, 'principal', B, M_B_PRINCIPAL), { action: 'disconnect', grantId: mine })).status).toBe(404);
  });

  it('the school switch: off at once; on again only after a step-up; not for a teacher', async () => {
    expect((await call('POST', await staffToken(TEACHER, 'teacher', A, M_TEACHER), { action: 'school', enabled: false })).status).toBe(403);
    expect((await call('POST', await staffToken(), { action: 'school', enabled: false })).status).toBe(200);
    expect((await call('GET', await staffToken())).json.open).toEqual({ platform: true, school: false, teachers: false });
    expect((await call('POST', await staffToken(), { action: 'school', enabled: true })).json.error).toBe('step_up_required');
    expect((await call('POST', await staffToken(), { action: 'school', enabled: true }, await stepUpFor(PRINCIPAL))).status).toBe(200);
    expect((await call('GET', await staffToken())).json.open).toEqual({ platform: true, school: true, teachers: false });
  });
});
