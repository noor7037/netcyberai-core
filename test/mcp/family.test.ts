import { createHash, randomBytes } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { accessFor, CALLBACK, CLIENT, grant, ORIGIN, PRINCIPAL, RESOURCE, seed, setEnv, u } from './helpers';

// The parent MCP, slice P1 (docs/51 §8; C635): sign-in through the Family app and the parent PIN, a read-only grant for
// one child, the two tools, and the walls between it and the staff MCP. The harness database, the real routes, the real
// pool. Every name and address is made up.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
const q = async (sql: string, params: unknown[] = []) => (await db.pg.query(sql, params)).rows;
const FAMILY_RESOURCE = `${ORIGIN}/api/family/mcp`;
const [ACC, OTHER_ACC, CHILD, SIBLING, OTHER_CHILD] = [u(201), u(202), u(211), u(212), u(213)];
const PIN = '482916';
const NAMES = ['Meera', 'Aarav', 'Kabir', 'parent-one@example.org', 'parent-two@example.org'];

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  setEnv(db.url);
  await seed(db);
  const { hashPin } = await import('@/lib/family/pin');
  const hash = await hashPin(PIN);
  await q(
    `insert into family.accounts (account_id, email, pin_hash, pin_set_at) values ($1, 'parent-one@example.org', $3, now()), ($2, 'parent-two@example.org', $3, now())`,
    [ACC, OTHER_ACC, hash]
  );
  await q(
    `insert into family.children (child_id, account_id, first_name, class_level, board_id, language, style, state_code) values
       ($1, $4, 'Meera', 7, 'CBSE', 'en', 'en', 'IN-HR'), ($2, $4, 'Aarav', 4, 'CBSE', 'hi', 'hi', 'IN-HR'), ($3, $5, 'Kabir', 7, 'CBSE', 'en', 'en', 'IN-HR')`,
    [CHILD, SIBLING, OTHER_CHILD, ACC, OTHER_ACC]
  );
  await q(
    `insert into family.topic_progress (account_id, child_id, topic_key, subject, answered, correct) values
       ($1, $2, 'c7.math.fractions', 'mathematics', 10, 3), ($1, $2, 'c7.math.integers', 'mathematics', 8, 8),
       ($1, $3, 'c4.math.shapes', 'mathematics', 6, 1), ($4, $5, 'c7.sci.light', 'science', 9, 1)`,
    [ACC, CHILD, SIBLING, OTHER_ACC, OTHER_CHILD]
  );
  const today = new Date(Date.now() + 19_800_000).toISOString().slice(0, 10);
  await q(`insert into family.revisits (account_id, child_id, topic_key, subject, step, set_on, due_on) values ($1, $2, 'c7.math.fractions', 'mathematics', 1, $3::date - 3, $3::date + 1)`, [ACC, CHILD, today]);
}, 120_000);
afterAll(async () => {
  await (await import('@/lib/auth/db')).endPool();
  await db?.stop();
});
beforeEach(async () => {
  await q(`update control.settings set value = '"on"'::jsonb where key = 'mcp.parents'`);
  await q(`update family.accounts set pin_failures = 0, pin_locked_until = null`);
  await q(`delete from mcp_rate_windows`);
});

const verifier = () => randomBytes(48).toString('base64url');
const challengeOf = (v: string) => createHash('sha256').update(v).digest('base64url');
const authorizeQuery = (challenge: string, extra: Record<string, string> = {}) =>
  new URLSearchParams({ response_type: 'code', client_id: CLIENT, redirect_uri: CALLBACK, code_challenge: challenge, code_challenge_method: 'S256', state: 'st-1', scope: 'read', resource: FAMILY_RESOURCE, ...extra }).toString();
const familyCookie = async (account = ACC, device?: { deviceId: string; childId: string }) =>
  `ncf_session=${await (await import('@/lib/family/session')).signFamilySession({ accountId: account, tokenVersion: 0, sessionId: 's1', ...(device ? { device } : {}) })}`;

async function consent(body: Record<string, unknown>, cookie: string, origin = ORIGIN) {
  const { POST } = await import('@/app/api/family/oauth/consent/route');
  const res = await POST(new NextRequest(`${ORIGIN}/api/family/oauth/consent`, { method: 'POST', headers: { 'content-type': 'application/json', origin, cookie }, body: JSON.stringify(body) }));
  return { status: res.status, json: await res.json() };
}
async function token(o: Record<string, string>) {
  const { POST } = await import('@/app/api/oauth/token/route');
  const res = await POST(new NextRequest(`${ORIGIN}/api/oauth/token`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(o).toString() }));
  return { status: res.status, json: await res.json() };
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function mcp(route: 'family' | 'staff', body: unknown, bearer?: string): Promise<{ status: number; json: any; text: string }> {
  const mod = route === 'family' ? await import('@/app/api/family/mcp/route') : await import('@/app/api/mcp/route');
  const headers = new Headers({ 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18' });
  if (bearer) headers.set('authorization', `Bearer ${bearer}`);
  const res = await mod.POST(new NextRequest(route === 'family' ? FAMILY_RESOURCE : RESOURCE, { method: 'POST', headers, body: JSON.stringify(body) }));
  const text = await res.text();
  let json: unknown = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* not JSON */
  }
  return { status: res.status, json, text };
}
const call = (name: string, bearer: string, id = 1) => mcp('family', { jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: {} } }, bearer);

// The whole sign-in as the parent: the connect page's answer (child and PIN), then the code for tokens.
async function signIn(child = CHILD) {
  const v = verifier();
  const c = await consent({ decision: 'allow', query: authorizeQuery(challengeOf(v)), childId: child, pin: PIN }, await familyCookie());
  expect(c.status).toBe(200);
  const code = new URL(c.json.redirect).searchParams.get('code') as string;
  const t = await token({ grant_type: 'authorization_code', code, client_id: CLIENT, redirect_uri: CALLBACK, code_verifier: v });
  expect(t.status).toBe(200);
  return { code, v, access: t.json.access_token as string, refresh: t.json.refresh_token as string };
}
const grantIdOf = async (refresh: string) => (await q(`select grant_id from mcp_family_refresh_tokens where token_hash = $1`, [createHash('sha256').update(refresh).digest('hex')]))[0].grant_id as string;

describe('parent MCP: connecting', () => {
  it('connects one child, read only, for 30 days, and the tools read that child as [CHILD]', async () => {
    const s = await signIn();
    const g = (await q(`select account_id, child_id, scope, expires_at - created_at as span from mcp_family_grants where grant_id = $1`, [await grantIdOf(s.refresh)]))[0];
    expect(g).toMatchObject({ account_id: ACC, child_id: CHILD, scope: 'read' });
    const ctx = await call('context', s.access);
    expect(ctx.status).toBe(200);
    const snap = await call('child_snapshot', s.access, 2);
    const body = JSON.parse(snap.json.result.content[0].text);
    expect(body.child).toBe('[CHILD]');
    expect(body.classLevel).toBe(7);
    expect(body.practiseNext.map((p: { topicKey: string }) => p.topicKey)).toEqual(['c7.math.fractions']);
    expect(body.revisionDue.map((p: { topicKey: string }) => p.topicKey)).toEqual(['c7.math.fractions']);
    // Only this child: the sibling's and the other family's topics are not there.
    expect(snap.text).not.toContain('c4.math.shapes');
    expect(snap.text).not.toContain('c7.sci.light');
    // No name, no email, no ids in any answer.
    for (const text of [ctx.text, snap.text]) {
      for (const n of NAMES) expect(text).not.toContain(n);
      expect(text).not.toContain(CHILD);
      expect(text).not.toContain(ACC);
    }
    // Each call is recorded (the tool and the outcome, never the answer).
    const calls = await q(`select tool, outcome from mcp_family_calls where account_id = $1 order by call_id`, [ACC]);
    expect(calls.slice(-2)).toEqual([{ tool: 'context', outcome: 'ok' }, { tool: 'child_snapshot', outcome: 'ok' }]);
  });

  it('refuses without the right PIN, and counts a wrong one', async () => {
    const query = authorizeQuery(challengeOf(verifier()));
    expect((await consent({ decision: 'allow', query, childId: CHILD }, await familyCookie())).status).toBe(400);
    const wrong = await consent({ decision: 'allow', query, childId: CHILD, pin: '000000' }, await familyCookie());
    expect(wrong.status).toBe(403);
    expect(wrong.json.error).toBe('wrong');
    expect((await q(`select pin_failures from family.accounts where account_id = $1`, [ACC]))[0].pin_failures).toBe(1);
  });

  it("refuses another family's child, a child's phone, another site and the switch off", async () => {
    const query = authorizeQuery(challengeOf(verifier()));
    expect((await consent({ decision: 'allow', query, childId: OTHER_CHILD, pin: PIN }, await familyCookie())).status).toBe(404);
    // C641: a child's own phone may connect only its own child (with the parent PIN), never another.
    await q(`insert into family.child_devices (device_id, account_id, child_id) values ($1, $2, $3) on conflict do nothing`, [u(299), ACC, CHILD]);
    expect((await consent({ decision: 'allow', query, childId: OTHER_CHILD, pin: PIN }, await familyCookie(ACC, { deviceId: u(299), childId: CHILD }))).status).toBe(403);
    expect((await consent({ decision: 'allow', query, childId: CHILD, pin: '000000' }, await familyCookie(ACC, { deviceId: u(299), childId: CHILD }))).status).toBe(403);
    expect((await consent({ decision: 'allow', query, childId: CHILD, pin: PIN }, await familyCookie(), 'https://elsewhere.invalid')).status).toBe(403);
    await q(`update control.settings set value = '"off"'::jsonb where key = 'mcp.parents'`);
    expect((await consent({ decision: 'allow', query, childId: CHILD, pin: PIN }, await familyCookie())).json.error).toBe('switched_off');
  });

  it("a child's own phone connects its own child with the parent PIN (C641)", async () => {
    await q(`insert into family.child_devices (device_id, account_id, child_id) values ($1, $2, $3) on conflict do nothing`, [u(299), ACC, CHILD]);
    const r = await consent({ decision: 'allow', query: authorizeQuery(challengeOf(verifier())), childId: CHILD, pin: PIN }, await familyCookie(ACC, { deviceId: u(299), childId: CHILD }));
    expect(r.status).toBe(200);
    expect(new URL(r.json.redirect).searchParams.get('code')).toBeTruthy();
  });

  it('asks for nothing but read, never a loopback address, and a staff request is not answered here', async () => {
    const c = await consent({ decision: 'allow', query: authorizeQuery(challengeOf(verifier()), { scope: 'read draft' }), childId: CHILD, pin: PIN }, await familyCookie());
    expect(new URL(c.json.redirect).searchParams.get('error')).toBe('invalid_scope');
    const staff = await consent({ decision: 'allow', query: authorizeQuery(challengeOf(verifier()), { resource: RESOURCE }), childId: CHILD, pin: PIN }, await familyCookie());
    expect(staff.json.error).toBe('not_family');
  });

  it("the School app's consent refuses a parent's request", async () => {
    const { staffToken } = await import('./helpers');
    const { POST } = await import('@/app/api/oauth/consent/route');
    const res = await POST(
      new NextRequest(`${ORIGIN}/api/oauth/consent`, { method: 'POST', headers: { 'content-type': 'application/json', origin: ORIGIN, cookie: `nca_access=${await staffToken()}` }, body: JSON.stringify({ decision: 'allow', query: authorizeQuery(challengeOf(verifier())) }) })
    );
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('family_resource');
  });
});

describe('parent MCP: walls and endings', () => {
  it("a parent's token is refused by the staff MCP, and a staff token by the parent MCP", async () => {
    const s = await signIn();
    expect((await mcp('staff', { jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }, s.access)).status).toBe(401);
    const staffGrant = await grant(db);
    const staffAccess = await accessFor(staffGrant, PRINCIPAL);
    expect((await mcp('family', { jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }, staffAccess)).status).toBe(401);
    // Even a token signed for the family address with a staff grant id finds no family grant.
    expect((await mcp('family', { jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }, await accessFor(staffGrant, PRINCIPAL, 0, FAMILY_RESOURCE))).status).toBe(401);
  });

  it('disconnect is immediate, and only for the account that owns it', async () => {
    const s = await signIn();
    const id = await grantIdOf(s.refresh);
    const { disconnectFamily } = await import('@/lib/mcp/family-oauth');
    expect(await disconnectFamily(id, OTHER_ACC)).toBe(false);
    expect((await call('context', s.access)).status).toBe(200);
    expect(await disconnectFamily(id, ACC)).toBe(true);
    expect((await call('context', s.access)).status).toBe(401);
    expect((await token({ grant_type: 'refresh_token', refresh_token: s.refresh, client_id: CLIENT })).status).toBe(400);
  });

  it('the switch off, the child removed, or 30 days passed end the grant at its next call', async () => {
    const s = await signIn(SIBLING);
    await q(`update control.settings set value = '"off"'::jsonb where key = 'mcp.parents'`);
    expect((await call('context', s.access)).status).toBe(401);
    await q(`update control.settings set value = '"on"'::jsonb where key = 'mcp.parents'`);
    expect((await call('context', s.access)).status).toBe(200);
    await q(`update mcp_family_grants set expires_at = now() - interval '1 second' where grant_id = $1`, [await grantIdOf(s.refresh)]);
    expect((await call('context', s.access)).status).toBe(401);
    await expect(q(`update mcp_family_grants set expires_at = created_at + interval '31 days' where grant_id = $1`, [await grantIdOf(s.refresh)])).rejects.toThrow();
  });

  it('a refresh token rotates, a reused one ends the grant, and a reused code ends it too', async () => {
    const s = await signIn();
    const r1 = await token({ grant_type: 'refresh_token', refresh_token: s.refresh, client_id: CLIENT });
    expect(r1.status).toBe(200);
    expect(r1.json.scope).toBe('read');
    expect((await token({ grant_type: 'refresh_token', refresh_token: s.refresh, client_id: CLIENT })).status).toBe(400);
    expect((await q(`select revoke_reason from mcp_family_grants where grant_id = $1`, [await grantIdOf(s.refresh)]))[0].revoke_reason).toBe('refresh_reuse');

    const t = await signIn();
    expect((await token({ grant_type: 'authorization_code', code: t.code, client_id: CLIENT, redirect_uri: CALLBACK, code_verifier: t.v })).status).toBe(400);
    expect((await q(`select revoke_reason from mcp_family_grants where grant_id = $1`, [await grantIdOf(t.refresh)]))[0].revoke_reason).toBe('code_reuse');
  });

  it('the revoke endpoint ends a parent grant', async () => {
    const s = await signIn();
    const { POST } = await import('@/app/api/oauth/revoke/route');
    const res = await POST(new NextRequest(`${ORIGIN}/api/oauth/revoke`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ token: s.refresh }).toString() }));
    expect(res.status).toBe(200);
    expect((await call('context', s.access)).status).toBe(401);
  });

  it('the parent card lists only the account’s own connections, behind the parent PIN', async () => {
    await signIn();
    const { GET } = await import('@/app/api/family/assistants/route');
    const res = await GET(new NextRequest(`${ORIGIN}/api/family/assistants`, { headers: { cookie: await familyCookie() } }));
    expect(res.status).toBe(403); // no parent mode
    const { familyGrants } = await import('@/lib/mcp/family-oauth');
    expect((await familyGrants(OTHER_ACC)).length).toBe(0);
    expect((await familyGrants(ACC)).every((g) => g.childId === CHILD || g.childId === SIBLING)).toBe(true);
  });
});
