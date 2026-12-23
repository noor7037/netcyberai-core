import { createHash, randomBytes } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { A, CALLBACK, CLIENT, grant, M_OFFICE, OFFICE, ORIGIN, PRINCIPAL, RESOURCE, seed, setEnv, staffToken, u } from './helpers';

// C642 (independent audit, 17 Dec): an AI-assistant connection ends when the person's sign-in changes. Staff: sign out
// everywhere or a password reset (token_version), a signed-in password change. Family: sign out on every phone, the
// parent PIN changed or reset, the child removed, the account deleted. Each ends the grant at once: its access token is
// refused at the next call and its refresh token is refused. And an assistant that names no scope gets read only.
// The harness database, the real routes, the real pool. Every name and address is made up.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
const q = async (sql: string, params: unknown[] = []) => (await db.pg.query(sql, params)).rows;
// The family functions take the account's own transaction; here, the harness connection.
const fdb = { query: (sql: string, params: unknown[] = []) => db.pg.query(sql, params) };
const FAMILY_RESOURCE = `${ORIGIN}/api/family/mcp`;
const [ACC, OTHER_ACC, CHILD, SIBLING, OTHER_CHILD] = [u(401), u(402), u(411), u(412), u(413)];
const PIN = '482916';

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  setEnv(db.url);
  await seed(db);
  const { hashPin } = await import('@/lib/family/pin');
  await q(`insert into family.accounts (account_id, email, pin_hash, pin_set_at) values ($1, 'parent-one@example.org', $3, now()), ($2, 'parent-two@example.org', $3, now())`, [ACC, OTHER_ACC, await hashPin(PIN)]);
  await q(
    `insert into family.children (child_id, account_id, first_name, class_level, board_id, language, style, state_code) values
       ($1, $4, 'Meera', 7, 'CBSE', 'en', 'en', 'IN-HR'), ($2, $4, 'Aarav', 4, 'CBSE', 'hi', 'hi', 'IN-HR'), ($3, $5, 'Kabir', 7, 'CBSE', 'en', 'en', 'IN-HR')`,
    [CHILD, SIBLING, OTHER_CHILD, ACC, OTHER_ACC]
  );
}, 120_000);
afterAll(async () => {
  await (await import('@/lib/auth/db')).endPool();
  await db?.stop();
});
beforeEach(async () => {
  await q(`update control.settings set value = '"on"'::jsonb where key in ('mcp.enabled', 'mcp.parents')`);
  // The sessions below are signed at version 0; putting it back ends any grant left from the test before.
  await q(`update users set token_version = 0 where token_version <> 0`);
  await q(`update family.accounts set token_version = 0, pin_failures = 0, pin_locked_until = null`);
  await q(`delete from mcp_rate_windows`);
});

const verifier = () => randomBytes(48).toString('base64url');
const challengeOf = (v: string) => createHash('sha256').update(v).digest('base64url');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const query = (challenge: string, resource: string, scope: string | null = 'read') => {
  const p = new URLSearchParams({ response_type: 'code', client_id: CLIENT, redirect_uri: CALLBACK, code_challenge: challenge, code_challenge_method: 'S256', state: 'st-1', resource });
  if (scope !== null) p.set('scope', scope);
  return p.toString();
};

async function token(o: Record<string, string>) {
  const { POST } = await import('@/app/api/oauth/token/route');
  const res = await POST(new NextRequest(`${ORIGIN}/api/oauth/token`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(o).toString() }));
  return { status: res.status, json: await res.json() };
}
async function mcp(route: 'family' | 'staff', bearer: string): Promise<number> {
  const mod = route === 'family' ? await import('@/app/api/family/mcp/route') : await import('@/app/api/mcp/route');
  const headers = new Headers({ 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18', authorization: `Bearer ${bearer}` });
  const res = await mod.POST(new NextRequest(route === 'family' ? FAMILY_RESOURCE : RESOURCE, { method: 'POST', headers, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }) }));
  await res.text();
  return res.status;
}
const refreshStatus = async (refresh: string) => (await token({ grant_type: 'refresh_token', refresh_token: refresh, client_id: CLIENT })).status;

// The staff sign-in: consent as the principal (authenticator on, stepped up), then the code for tokens.
async function staffSignIn(scope: string | null = 'read') {
  const v = verifier();
  const { POST } = await import('@/app/api/oauth/consent/route');
  const stepUp = await (await import('@/lib/auth/jwt')).signStepUpToken(PRINCIPAL, 0, 900);
  const res = await POST(
    new NextRequest(`${ORIGIN}/api/oauth/consent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: ORIGIN, cookie: `nca_access=${await staffToken()}; nca_step_up=${stepUp}` },
      body: JSON.stringify({ decision: 'allow', query: query(challengeOf(v), RESOURCE, scope) }),
    })
  );
  expect(res.status).toBe(200);
  const code = new URL((await res.json()).redirect).searchParams.get('code') as string;
  const t = await token({ grant_type: 'authorization_code', code, client_id: CLIENT, redirect_uri: CALLBACK, code_verifier: v });
  expect(t.status).toBe(200);
  const grantId = (await q(`select grant_id from mcp_refresh_tokens where token_hash = $1`, [sha(t.json.refresh_token)]))[0].grant_id as string;
  return { access: t.json.access_token as string, refresh: t.json.refresh_token as string, grantId };
}

// The parent's sign-in: the connect page's answer (child and PIN), then the code for tokens.
async function familySignIn(account = ACC, child = CHILD) {
  const v = verifier();
  const cookie = `ncf_session=${await (await import('@/lib/family/session')).signFamilySession({ accountId: account, tokenVersion: 0, sessionId: 's1' })}`;
  const { POST } = await import('@/app/api/family/oauth/consent/route');
  const res = await POST(
    new NextRequest(`${ORIGIN}/api/family/oauth/consent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: ORIGIN, cookie },
      body: JSON.stringify({ decision: 'allow', query: query(challengeOf(v), FAMILY_RESOURCE), childId: child, pin: PIN }),
    })
  );
  expect(res.status).toBe(200);
  const code = new URL((await res.json()).redirect).searchParams.get('code') as string;
  const t = await token({ grant_type: 'authorization_code', code, client_id: CLIENT, redirect_uri: CALLBACK, code_verifier: v });
  expect(t.status).toBe(200);
  const grantId = (await q(`select grant_id from mcp_family_refresh_tokens where token_hash = $1`, [sha(t.json.refresh_token)]))[0].grant_id as string;
  return { access: t.json.access_token as string, refresh: t.json.refresh_token as string, grantId };
}
const staffEnd = async (id: string) => (await q(`select revoked_at is not null as ended, revoke_reason from mcp_grants where grant_id = $1`, [id]))[0];
const familyEnd = async (id: string) => (await q(`select revoked_at is not null as ended, revoke_reason from mcp_family_grants where grant_id = $1`, [id]))[0];

describe('staff: a connection ends when the sign-in changes', () => {
  it('sign out everywhere (or a password reset, which signs out everywhere) ends it at once, and its refresh is refused', async () => {
    const s = await staffSignIn();
    const office = await grant(db, OFFICE, M_OFFICE, A, 'school_admin');
    expect(await mcp('staff', s.access)).toBe(200);
    await (await import('@/lib/auth/db')).bumpTokenVersion(PRINCIPAL);
    expect(await staffEnd(s.grantId)).toEqual({ ended: true, revoke_reason: 'signed_out' });
    expect(await mcp('staff', s.access)).toBe(401);
    expect(await refreshStatus(s.refresh)).toBe(400);
    // Another person's connection in the same school stands.
    expect(await staffEnd(office)).toEqual({ ended: false, revoke_reason: null });
  });

  it('a connection made before this change ends the same way', async () => {
    const old = await grant(db);
    await q(`update users set token_version = token_version + 1 where user_id = $1`, [PRINCIPAL]);
    expect(await staffEnd(old)).toEqual({ ended: true, revoke_reason: 'signed_out' });
  });

  it('a signed-in password change ends every connection of the person', async () => {
    const s = await staffSignIn();
    const { endAssistantConnections } = await import('@/lib/auth/db');
    expect(await endAssistantConnections(PRINCIPAL)).toBe(1);
    expect(await staffEnd(s.grantId)).toEqual({ ended: true, revoke_reason: 'password' });
    expect(await mcp('staff', s.access)).toBe(401);
    expect(await refreshStatus(s.refresh)).toBe(400);
  });

  it('an assistant that names no scope gets read only; draft only when it asks for draft by name', async () => {
    const { grantScope } = await import('@/lib/mcp/oauth');
    expect([null, '', 'read', 'read read'].map(grantScope)).toEqual(['read', 'read', 'read', 'read']);
    expect(['draft', 'read draft', 'draft read'].map(grantScope)).toEqual(['read draft', 'read draft', 'read draft']);
    const s = await staffSignIn(null);
    expect((await q(`select scope from mcp_grants where grant_id = $1`, [s.grantId]))[0].scope).toBe('read');
  });
});

describe('family: a connection ends when the sign-in or the PIN changes', () => {
  it('sign out on every phone ends it at once, and its refresh is refused; another family stands', async () => {
    const s = await familySignIn();
    const other = await familySignIn(OTHER_ACC, OTHER_CHILD);
    expect(await mcp('family', s.access)).toBe(200);
    await (await import('@/lib/family/account')).signOutEverywhere(fdb, ACC);
    expect(await familyEnd(s.grantId)).toEqual({ ended: true, revoke_reason: 'signed_out' });
    expect(await mcp('family', s.access)).toBe(401);
    expect(await refreshStatus(s.refresh)).toBe(400);
    expect(await familyEnd(other.grantId)).toEqual({ ended: false, revoke_reason: null });
    expect(await mcp('family', other.access)).toBe(200);
  });

  it('changing or resetting the parent PIN ends it; a wrong PIN try does not', async () => {
    const s = await familySignIn();
    const { checkPin, setPin } = await import('@/lib/family/pin');
    expect((await checkPin(fdb, ACC, '000000')).status).toBe('wrong');
    expect(await familyEnd(s.grantId)).toEqual({ ended: false, revoke_reason: null });
    expect(await mcp('family', s.access)).toBe(200);
    await setPin(fdb, ACC, '135790');
    expect(await familyEnd(s.grantId)).toEqual({ ended: true, revoke_reason: 'pin' });
    expect(await mcp('family', s.access)).toBe(401);
    expect(await refreshStatus(s.refresh)).toBe(400);
    await setPin(fdb, ACC, PIN);
  });

  it('removing the child, or deleting the account, removes the connection', async () => {
    const s = await familySignIn(ACC, SIBLING);
    expect(await (await import('@/lib/family/children')).removeChild(fdb, ACC, SIBLING)).toBe(true);
    expect(await familyEnd(s.grantId)).toBeUndefined();
    expect(await mcp('family', s.access)).toBe(401);
    expect(await refreshStatus(s.refresh)).toBe(400);

    const o = await familySignIn(OTHER_ACC, OTHER_CHILD);
    expect(await (await import('@/lib/family/account')).deleteAccount(fdb, OTHER_ACC)).toBe(true);
    expect(await familyEnd(o.grantId)).toBeUndefined();
    expect(await mcp('family', o.access)).toBe(401);
    expect(await refreshStatus(o.refresh)).toBe(400);
  });
});
