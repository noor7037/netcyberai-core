import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { A, accessFor, B, B_PRINCIPAL, CLASS_B, CLIENT, grant, M_B_PRINCIPAL, M_OFFICE, M_PRINCIPAL, OFFICE, PRINCIPAL, RESOURCE, seed, setEnv, staffToken } from './helpers';

// Slice 2 (docs/46): an assistant drafts a change; a person approves it in the School app. Acceptance:
//   1. a draft is checked and rolled back: nothing in the school changes, one 'ready' request is saved;
//   2. the assistant gets before → after, the approve link and a reference, never a student's name;
//   3. a read-only grant, the drafts switch off, a closed route or another grant's reference: refused, nothing saved;
//   4. the assistant can never make it live; a person in the School app can, and status then says live;
//   5. outside a draft's own check an assistant's write is refused, and its transactions stay read only;
//   6. return addresses: ChatGPT's stable one; a computer's own (Gemini CLI) only with mcp.loopback on.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
const q = async (sql: string, params: unknown[] = []) => (await db.pg.query(sql, params)).rows;

// These tests fire many calls in a few seconds; the person's burst limit (C630) is tested in oauth-bridge and server.
process.env.MCP_LIMIT_PERSON_BURST = '10000';
process.env.MCP_LIMIT_PERSON_PER_MINUTE = '10000';
beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  setEnv(db.url);
  await seed(db);
}, 120_000);
afterAll(async () => {
  await (await import('@/lib/auth/db')).endPool();
  await db?.stop();
});
beforeEach(async () => {
  await q(`delete from mcp_rate_windows`);
  await q(`update control.settings set value = '"on"'::jsonb where key = 'mcp.drafts'`);
  await q(`update control.settings set value = '"off"'::jsonb where key = 'mcp.loopback'`);
});

const rpc = (method: string, params: unknown = {}, id = 1) => ({ jsonrpc: '2.0', id, method, params });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function call(name: string, args: unknown, bearer: string): Promise<any> {
  const { POST } = await import('@/app/api/mcp/route');
  const headers = new Headers({ 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18', authorization: `Bearer ${bearer}` });
  const res = await POST(new NextRequest(RESOURCE, { method: 'POST', headers, body: JSON.stringify(rpc('tools/call', { name, arguments: args })) }));
  const json = JSON.parse(await res.text());
  return JSON.parse(json.result.content[0].text);
}
const addClass = (name: string) => ({ title: `Add class ${name}`, summary: 'A new section for the new term', steps: [{ route: 'POST classes', body: { name, grade: '6', section: name.slice(-1) } }] });
const classes = async () => Number((await q(`select count(*)::int n from classes where school_id = $1`, [A]))[0].n);
const asPrincipal = () => ({ sub: PRINCIPAL, role: 'principal', schoolId: A, membershipId: M_PRINCIPAL, tokenVersion: 0, aal: 'aal2', sessionId: PRINCIPAL, impersonation: null }) as never;

describe('a draft (acceptance 1, 2)', () => {
  it('is checked and rolled back, saved once as ready, and comes back as before → after with an approve link', async () => {
    const g = await grant(db, PRINCIPAL, M_PRINCIPAL, A, 'principal', 'read draft');
    const before = await classes();
    const d = await call('school_draft_change', addClass('6-B'), await accessFor(g));
    expect(d.ok).toBe(true);
    expect(await classes()).toBe(before); // nothing in the school changed
    expect(d.status).toBe('ready');
    expect(d.request).toMatch(/^ref_/);
    expect(d.approve_url).toMatch(/^https:\/\/www\.netcyberai\.test\/app\/ask\/[0-9a-f-]{36}$/);
    expect(d.changes.length).toBeGreaterThan(0);
    expect(JSON.stringify(d.changes)).toContain('6-B');
    expect(d.note).toContain('Nothing has changed yet');
    const saved = await q(`select status, channel, mcp_grant_id, created_by, tier from agent_requests where request_id = $1`, [d.approve_url.split('/').pop()]);
    expect(saved).toEqual([{ status: 'ready', channel: 'mcp', mcp_grant_id: g, created_by: PRINCIPAL, tier: 1 }]);
    // The call is recorded with its routes, never its words.
    const rec = await q(`select tool, routes, outcome from mcp_calls where grant_id = $1`, [g]);
    expect(rec).toEqual([{ tool: 'school_draft_change', routes: ['POST classes'], outcome: 'ok' }]);
  });

  it('the same draft sent again (a retry) is the same request, never a second copy to approve (C630)', async () => {
    const g = await grant(db, PRINCIPAL, M_PRINCIPAL, A, 'principal', 'read draft');
    const token = await accessFor(g);
    const first = await call('school_draft_change', addClass('6-R'), token);
    const again = await call('school_draft_change', addClass('6-R'), token);
    expect(first.ok && again.ok).toBe(true);
    expect(again.approve_url).toBe(first.approve_url);
    expect(await q(`select count(*)::int n from agent_requests where mcp_grant_id = $1`, [g])).toEqual([{ n: 1 }]);
    // A different change is its own request.
    const other = await call('school_draft_change', addClass('6-S'), token);
    expect(other.approve_url).not.toBe(first.approve_url);
    // Two identical drafts at once still make one request (the transaction lock on grant and change). PGlite runs one
    // statement at a time, so this does not create contention; the staging plan in docs/45 §5 tests that on Postgres.
    const [x, y] = await Promise.all([call('school_draft_change', addClass('6-T'), token), call('school_draft_change', addClass('6-T'), token)]);
    expect(x.approve_url).toBe(y.approve_url);
    // Another connection of the same person is its own request: each assistant tracks its own drafts.
    const g2 = await grant(db, PRINCIPAL, M_PRINCIPAL, A, 'principal', 'read draft');
    const fromOther = await call('school_draft_change', addClass('6-R'), await accessFor(g2));
    expect(fromOther.approve_url).not.toBe(first.approve_url);
  });

  it('never sends a student’s name back, even for a change to that student', async () => {
    const g = await grant(db, PRINCIPAL, M_PRINCIPAL, A, 'principal', 'read draft');
    const list = await call('read', { reads: [{ route: 'GET students', query: { classId: (await q(`select class_id from classes where school_id = $1 and name = '6-A'`, [A]))[0].class_id } }] }, await accessFor(g));
    const ref = JSON.stringify(list).match(/ref_[A-Za-z0-9_-]{32}/)?.[0] as string;
    expect(ref).toBeTruthy();
    const d = await call('school_draft_change', { title: 'Roll number', steps: [{ route: 'PATCH students/:studentId', params: { studentId: ref }, body: { rollNo: '41' } }] }, await accessFor(g));
    expect(d.ok).toBe(true);
    expect(JSON.stringify(d)).not.toMatch(/Kumar|Child \d/);
  });
});

describe('refusals (acceptance 3): nothing is saved', () => {
  const ready = async () => Number((await q(`select count(*)::int n from agent_requests where channel = 'mcp'`))[0].n);

  it('a read-only grant, the drafts switch off, a closed route, a read-only plan, too many steps, a reference from another grant', async () => {
    const n = await ready();
    const readOnly = await grant(db);
    expect((await call('school_draft_change', addClass('6-C'), await accessFor(readOnly))).error).toMatch(/may only read/);

    const g = await grant(db, PRINCIPAL, M_PRINCIPAL, A, 'principal', 'read draft');
    const token = await accessFor(g);
    await q(`update control.settings set value = '"off"'::jsonb where key = 'mcp.drafts'`);
    expect((await call('school_draft_change', addClass('6-C'), token)).error).toMatch(/switched off/);
    await q(`update control.settings set value = '"on"'::jsonb where key = 'mcp.drafts'`);

    for (const route of ['POST staff/logins', 'POST staff/invitations', 'DELETE students/:studentId/guardians', 'POST compliance/form6', 'POST recovery']) {
      const r = await call('school_draft_change', { title: 'x', steps: [{ route, params: {}, body: {} }] }, token);
      expect(r.error, route).toMatch(/not a route an assistant may use/);
    }
    expect((await call('school_draft_change', { title: 'x', steps: [{ route: 'GET students' }] }, token)).error).toMatch(/at least one step must be a write/);
    // Module settings (docs/47 §4, C627): only the opened forms; every other form is refused by name.
    for (const moduleId of ['fees', 'attendance', 'setup', 'staff', 'exams', 'documents', 'compliance', undefined]) {
      const r = await call('school_draft_change', { title: 'x', steps: [{ route: 'PUT settings/:moduleId', params: moduleId ? { moduleId } : {}, body: { baseRevision: 0, set: {} } }] }, token);
      expect(r.error, String(moduleId)).toMatch(/settings open to drafts: timetable, recovery, early-warning, learning-genome, admissions, students/);
    }
    // Students is open for the ID card design only (C627).
    const fam = await call('school_draft_change', { title: 'x', steps: [{ route: 'PUT settings/:moduleId', params: { moduleId: 'students' }, body: { baseRevision: 0, set: { family_code_format: 'F{SEQ:4}' } } }] }, token);
    expect(fam.error).toMatch(/only these fields are open to drafts: id_card_template/);
    const { writeRoutes } = await import('@/lib/mcp/tools');
    const open = writeRoutes().routes.map((r) => r.route);
    expect(open).toContain('POST classes');
    for (const closed of ['POST staff/logins', 'POST communication/messages/:logId/retry', 'POST exams/:examId/classes/:classId/tell-parents', 'PATCH compliance/retention']) expect(open).not.toContain(closed);
    for (const r of open) expect(r).not.toMatch(/payment|attendance$|control/);

    // A reference another grant was given opens nothing here.
    const other = await grant(db, B_PRINCIPAL, M_B_PRINCIPAL, B, 'principal', 'read draft');
    const { encodeRef } = await import('@/lib/mcp/refs');
    const foreign = encodeRef(other, CLASS_B);
    expect((await call('school_draft_change', { title: 'x', steps: [{ route: 'PATCH students/:studentId', params: { studentId: foreign }, body: { rollNo: '1' } }] }, token)).error).toMatch(/unknown reference/);
    const leak = await call('school_draft_change', { title: 'x', steps: [{ route: 'GET students' }, { route: 'POST fees/heads', body: { name: '$1.students.0.name' } }] }, token);
    expect(leak.error).toMatch(/only for an id/);
    expect(leak.step).toBe(2);
    const idOnly = await call('school_draft_change', { title: 'x', steps: [{ route: 'POST classes', body: { name: '6-Q', grade: '6', section: 'Q' } }, { route: 'GET classes/:classId', params: { classId: '$1.class_id' } }] }, token);
    expect(String(idOnly.error ?? '')).not.toMatch(/only for an id/);
    expect(await ready()).toBe(n);
  });

  it('a step that fails: told which step and why; nothing saved', async () => {
    const g = await grant(db, PRINCIPAL, M_PRINCIPAL, A, 'principal', 'read draft');
    const n = await ready();
    const r = await call('school_draft_change', { title: 'x', steps: [{ route: 'POST classes', body: {} }] }, await accessFor(g));
    expect(r).toMatchObject({ ok: false, step: 1 });
    expect(r.note).toContain('Nothing was changed or saved');
    expect(await ready()).toBe(n);
  });
});

describe('module settings for principal drafts (docs/47 §4, founder 2026-12-14)', () => {
  it('a principal drafts one of the five forms; it waits for the principal and nothing is saved', async () => {
    // The school has the timetable module on its plan, as a school using the form would.
    await q(`insert into school_entitlements (school_id, plan) values ($1, 'standard') on conflict (school_id) do update set plan = 'standard', access_mode = 'full'`, [A]);
    await q(`insert into school_module_entitlements (school_id, module_id, enabled, source) values ($1, 'timetable', true, 'plan') on conflict do nothing`, [A]);
    const g = await grant(db, PRINCIPAL, M_PRINCIPAL, A, 'principal', 'read draft');
    const stored = async () => (await q(`select count(*)::int n from school_settings where school_id = $1 and module_id = 'timetable'`, [A]))[0].n;
    const was = await stored();
    const d = await call('school_draft_change', { title: 'Seven periods a day', steps: [{ route: 'PUT settings/:moduleId', params: { moduleId: 'timetable' }, body: { baseRevision: 0, set: { periods_per_day: 7, max_consecutive: 4 } } }] }, await accessFor(g));
    expect(d.error, JSON.stringify(d)).toBeUndefined();
    const saved = await q(`select status, tier from agent_requests where request_id = $1`, [d.approve_url.split('/').pop()]);
    expect(saved).toEqual([{ status: 'ready', tier: 2 }]);
    expect(await stored()).toBe(was);
    const card = await call('school_draft_change', { title: 'Modern ID cards', steps: [{ route: 'PUT settings/:moduleId', params: { moduleId: 'students' }, body: { baseRevision: 0, set: { id_card_template: 'band' } } }] }, await accessFor(g));
    expect(card.error, JSON.stringify(card)).toBeUndefined();
    expect(await q(`select status, tier from agent_requests where request_id = $1`, [card.approve_url.split('/').pop()])).toEqual([{ status: 'ready', tier: 2 }]);
    expect(await stored()).toBe(was);
    const { writeRoutes } = await import('@/lib/mcp/tools');
    const route = writeRoutes('settings', { role: 'principal' }).routes.find((r) => r.route === 'PUT settings/:moduleId');
    expect(route).toMatchObject({ approver: 'principal', only: { moduleId: ['timetable', 'recovery', 'early-warning', 'learning-genome', 'admissions', 'students'], fields: { students: ['id_card_template'] } } });
  });

  it('the office’s assistant may not draft settings at all, and is not offered the route', async () => {
    const g = await grant(db, OFFICE, M_OFFICE, A, 'school_admin', 'read draft');
    const r = await call('school_draft_change', { title: 'x', steps: [{ route: 'PUT settings/:moduleId', params: { moduleId: 'timetable' }, body: { baseRevision: 0, set: { periods_per_day: 7 } } }] }, await accessFor(g, OFFICE));
    expect(r.error).toMatch(/only a principal/);
    const { writeRoutes } = await import('@/lib/mcp/tools');
    expect(writeRoutes(undefined, { role: 'school_admin' }).routes.map((x) => x.route)).not.toContain('PUT settings/:moduleId');
  });
});

describe('approval stays a person’s (acceptance 4)', () => {
  it('the assistant cannot make it live; the principal in the School app can, and status says live', async () => {
    const g = await grant(db, PRINCIPAL, M_PRINCIPAL, A, 'principal', 'read draft');
    const token = await accessFor(g);
    const d = await call('school_draft_change', addClass('6-D'), token);
    const id = d.approve_url.split('/').pop() as string;
    const { getRequest, goLive } = await import('@/lib/agent/requests');
    expect((await getRequest(asPrincipal(), id))?.byAssistant).toBe(true);
    const { accessCookieOf } = await import('@/lib/auth/surfaces');
    const auth = { origin: 'http://localhost', cookie: `${accessCookieOf('app')}=${await staffToken()}`, authorization: '' };
    const asAssistant = { ...(asPrincipal() as object), mcp: { grantId: g, scope: 'read draft' } } as never;
    expect(await goLive(asAssistant, id, auth)).toMatchObject({ ok: false });
    expect((await q(`select status from agent_requests where request_id = $1`, [id]))[0].status).toBe('ready');
    const before = await classes();
    const live = await goLive(asPrincipal(), id, auth);
    expect(live, JSON.stringify(live)).toMatchObject({ ok: true });
    expect(await classes()).toBe(before + 1);
    const s = await call('school_change_status', {}, token);
    expect(s.requests.find((r: { request: string }) => r.request === d.request)).toMatchObject({ status: 'live' });
  });

  it('the database refuses an assistant saving a request that is not its own ready draft', async () => {
    const g = await grant(db, PRINCIPAL, M_PRINCIPAL, A, 'principal', 'read draft');
    const { withTenantContext } = await import('@/lib/auth/db');
    const { mcpDraft } = await import('@/lib/agent/ctx');
    const claims = { ...(asPrincipal() as object), mcp: { grantId: g, scope: 'read draft' } } as never;
    const insert = (status: string, channel: string) =>
      mcpDraft.run('save', () =>
        withTenantContext(claims, (c) =>
          c.query(`insert into agent_requests (school_id, title, steps, tier, diff_hash, created_by, created_role, status, channel, mcp_grant_id) values ('${A}', 't', '[{"endpoint":"POST classes"}]', 1, repeat('d', 64), '${PRINCIPAL}', 'principal', '${status}', '${channel}', ${channel === 'mcp' ? `'${g}'` : 'null'})`)
        )
      );
    await expect(insert('live', 'mcp')).rejects.toThrow(/ready draft/);
    const other = await grant(db, PRINCIPAL, M_PRINCIPAL, A, 'principal', 'read draft');
    await expect(
      mcpDraft.run('save', () =>
        withTenantContext(claims, (c) =>
          c.query(`insert into agent_requests (school_id, title, steps, tier, diff_hash, created_by, created_role, status, channel, mcp_grant_id) values ('${A}', 't', '[{"endpoint":"POST classes"}]', 1, repeat('d', 64), '${PRINCIPAL}', 'principal', 'ready', 'mcp', '${other}')`)
        )
      )
    ).rejects.toThrow(/ready draft/);
    await expect(insert('ready', 'app')).rejects.toThrow(/ready draft/);
  });
});

describe('outside a draft, an assistant stays read only (acceptance 5)', () => {
  it('a write route called with an assistant’s token is refused by the write guard', async () => {
    const g = await grant(db, PRINCIPAL, M_PRINCIPAL, A, 'principal', 'read draft');
    const { POST } = await import('@/app/api/app/classes/route');
    const token = await staffToken(PRINCIPAL, 'principal', A, M_PRINCIPAL, 'aal2', g, 'read draft');
    const { accessCookieOf } = await import('@/lib/auth/surfaces');
    const res = await POST(new NextRequest('http://localhost/api/app/classes', { method: 'POST', headers: { 'content-type': 'application/json', cookie: `${accessCookieOf('app')}=${token}` }, body: JSON.stringify({ name: '6-Z' }) }));
    expect(res.status).toBe(403);
    expect(await q(`select 1 from classes where school_id = $1 and name = '6-Z'`, [A])).toEqual([]);
  });

  it('its transactions are read only unless drafting', async () => {
    const g = await grant(db, PRINCIPAL, M_PRINCIPAL, A, 'principal', 'read draft');
    const { withTenantContext } = await import('@/lib/auth/db');
    const claims = { ...(asPrincipal() as object), mcp: { grantId: g, scope: 'read draft' } } as never;
    await expect(withTenantContext(claims, (c) => c.query(`insert into classes (school_id, name, grade, section) values ('${A}', '6-Y', '6', 'Y')`))).rejects.toThrow(/read-only/);
  });
});

describe('return addresses (acceptance 6)', () => {
  const register = async (uri: string) => (await import('@/lib/mcp/oauth')).registerClient({ client_name: 'Gemini CLI', redirect_uris: [uri] });

  it('ChatGPT’s stable address is accepted; a computer’s own only with mcp.loopback on, and only /oauth/callback', async () => {
    expect((await register('https://chatgpt.com/connector_platform_oauth_redirect')).ok).toBe(true);
    expect((await register('https://chatgpt.com/connector/oauth/abc')).ok).toBe(false);
    expect((await register('http://localhost:7777/oauth/callback')).ok).toBe(false);
    await q(`update control.settings set value = '"on"'::jsonb where key = 'mcp.loopback'`);
    expect((await register('http://localhost:7777/oauth/callback')).ok).toBe(true);
    expect((await register('http://127.0.0.1:51234/oauth/callback')).ok).toBe(true);
    for (const bad of ['http://localhost:7777/callback', 'http://localhost/oauth/callback', 'http://localhost:99999/oauth/callback', 'https://localhost:7777/oauth/callback', 'http://evil.example:7777/oauth/callback', 'http://localhost:7777/oauth/callback?x=1']) {
      expect((await register(bad)).ok, bad).toBe(false);
    }
  });

  it('consent asks for read only unless the assistant asked for drafts by name (C642); a computer’s own address is flagged', async () => {
    const { checkAuthorize } = await import('@/lib/mcp/oauth');
    const base = { response_type: 'code', client_id: CLIENT, redirect_uri: 'https://claude.ai/api/mcp/auth_callback', code_challenge: 'A'.repeat(43), code_challenge_method: 'S256' };
    const scopeOf = async (extra: Record<string, string>) => {
      const r = await checkAuthorize(new URLSearchParams({ ...base, ...extra }), 'https://www.netcyberai.test');
      return r.ok ? r.request.scope : r;
    };
    expect(await scopeOf({})).toBe('read');
    expect(await scopeOf({ scope: 'read draft' })).toBe('read draft');
    expect(await scopeOf({ scope: 'read' })).toBe('read');
    const bad = await checkAuthorize(new URLSearchParams({ ...base, scope: 'read admin' }), 'https://www.netcyberai.test');
    expect(new URL((bad as { redirect: string }).redirect).searchParams.get('error')).toBe('invalid_scope');
  });

  it('turning mcp.loopback off ends a grant made through a computer’s own address at once; other grants stand', async () => {
    const { liveGrant } = await import('@/lib/mcp/oauth');
    const local = await grant(db, PRINCIPAL, M_PRINCIPAL, A, 'principal', 'read draft');
    await q(`update mcp_grants set loopback = true where grant_id = $1`, [local]);
    const other = await grant(db, PRINCIPAL, M_PRINCIPAL, A, 'principal', 'read draft');
    await q(`update control.settings set value = '"on"'::jsonb where key = 'mcp.loopback'`);
    expect(await liveGrant(local)).not.toBeNull();
    await q(`update control.settings set value = '"off"'::jsonb where key = 'mcp.loopback'`);
    expect(await liveGrant(local)).toBeNull();
    expect(await liveGrant(other)).not.toBeNull();
    const res = await call('school_change_status', {}, await accessFor(local)).catch((e: Error) => e);
    expect(JSON.stringify(res)).not.toMatch(/"requests"/);
  });
});
