import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { A, accessFor, B, B_PRINCIPAL, CLIENT, grant, M_B_PRINCIPAL, M_OFFICE, M_PRINCIPAL, M_TEACHER, OFFICE, ORIGIN, PRINCIPAL, RESOURCE, seed, setEnv, staffToken, TEACHER } from './helpers';

// C625: the controls on one connection: pause and resume, an earlier end date, the parts of the school it may see.
//   1. A paused connection is refused with a plain reason, its refresh token is kept, and it works again once resumed.
//   2. A limited connection is offered and allowed only the routes of its parts (list, find, read, draft, context).
//   3. An end date only brings the end closer, from tomorrow on.
//   4. A person controls their own; the principal and the office any of the school's; never another school's.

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
beforeEach(async () => {
  await q(`delete from mcp_rate_windows`);
});

async function route(method: 'GET' | 'POST', token: string, body?: unknown) {
  const mod = await import('@/app/api/auth/assistants/route');
  const cookie = `nca_access=${token}`;
  const res = await mod[method](new NextRequest(`${ORIGIN}/api/auth/assistants`, { method, headers: { 'content-type': 'application/json', origin: ORIGIN, cookie }, body: body ? JSON.stringify(body) : undefined }));
  return { status: res.status, json: await res.json() };
}
const asPrincipal = () => staffToken();
const asOffice = () => staffToken(OFFICE, 'school_admin', A, M_OFFICE);
const asTeacher = () => staffToken(TEACHER, 'teacher', A, M_TEACHER);
const asOther = () => staffToken(B_PRINCIPAL, 'principal', B, M_B_PRINCIPAL);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function mcp(name: string | null, args: unknown, bearer: string): Promise<{ status: number; json: any }> {
  const mod = await import('@/app/api/mcp/route');
  const headers = new Headers({ 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18', authorization: `Bearer ${bearer}` });
  const body = name ? { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } } : { jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} };
  const res = await mod.POST(new NextRequest(RESOURCE, { method: 'POST', headers, body: JSON.stringify(body) }));
  return { status: res.status, json: JSON.parse(await res.text()) };
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const value = (r: { json: any }) => JSON.parse(r.json.result.content[0].text);

describe('pause and resume', () => {
  it('a paused connection is refused with a reason, keeps its refresh token, and works again after a resume', async () => {
    const { refreshTokens, sha256hex, PAUSED_MESSAGE } = await import('@/lib/mcp/oauth');
    const g = await grant(db);
    await q(`insert into mcp_refresh_tokens (token_hash, grant_id, client_id, expires_at) values ($1, $2, $3, now() + interval '30 days')`, [sha256hex('refresh-one'), g, CLIENT]);
    expect((await mcp('context', {}, await accessFor(g))).status).toBe(200);

    expect((await route('POST', await asPrincipal(), { action: 'pause', grantId: g })).status).toBe(200);
    const refused = await mcp('context', {}, await accessFor(g));
    expect(refused.status).toBe(403);
    expect(refused.json.error_description).toBe(PAUSED_MESSAGE);
    expect(refused.json.error_description).toContain('resume it in the School app');
    // The assistant is told to come back later, not that the connection ended; the token is not spent.
    expect(await refreshTokens({ refreshToken: 'refresh-one', clientId: CLIENT, origin: ORIGIN })).toEqual({ ok: false, error: 'temporarily_unavailable' });
    expect((await q(`select used_at from mcp_refresh_tokens where token_hash = $1`, [sha256hex('refresh-one')]))[0].used_at).toBeNull();
    expect((await q(`select revoked_at from mcp_grants where grant_id = $1`, [g]))[0].revoked_at).toBeNull();
    // A pause is not a way round anything: a revoked connection still reads as ended, and so does a stranger's token.
    expect((await mcp('context', {}, await accessFor(g, OFFICE))).status).toBe(401);

    // Resuming is one tap (C667): the same assistant carries on with no new consent and no password.
    expect((await route('POST', await asPrincipal(), { action: 'resume', grantId: g })).status).toBe(200);
    expect((await mcp('context', {}, await accessFor(g))).status).toBe(200);
    const again = await refreshTokens({ refreshToken: 'refresh-one', clientId: CLIENT, origin: ORIGIN });
    expect(again.ok).toBe(true);

    // Ended while paused: it is simply ended.
    await route('POST', await asPrincipal(), { action: 'pause', grantId: g });
    await q(`update mcp_grants set revoked_at = now(), revoke_reason = 'person' where grant_id = $1`, [g]);
    expect((await mcp('context', {}, await accessFor(g))).status).toBe(401);
  });

  it('the database check refuses a paused grant and names it paused only while it otherwise stands', async () => {
    const g = await grant(db);
    await q(`update mcp_grants set paused_at = now() where grant_id = $1`, [g]);
    expect(await q(`select * from public.mcp_grant_live($1)`, [g])).toEqual([]);
    expect((await q(`select public.mcp_grant_paused($1) o`, [g]))[0].o).toBe(PRINCIPAL);
    await q(`update mcp_grants set expires_at = now() - interval '1 minute' where grant_id = $1`, [g]);
    expect((await q(`select public.mcp_grant_paused($1) o`, [g]))[0].o).toBeNull();
    await q(`update mcp_grants set revoked_at = now(), revoke_reason = 'person' where grant_id = $1`, [g]);
    await expect(q(`update mcp_grants set areas = '{}' where grant_id = $1`, [g])).rejects.toThrow();
  });
});

describe('the C625 migration', () => {
  it('the two functions are definer-run with an empty search path; the live check by the backend and the app role, the paused check by the backend only', async () => {
    const fns = await q(
      `select p.proname, p.prosecdef, array_to_string(p.proconfig, ';') cfg,
              string_agg(r.rolname, ',' order by r.rolname) filter (where has_function_privilege(r.rolname, p.oid, 'execute')) roles
         from pg_proc p cross join (select rolname from pg_roles where rolname in ('app_user', 'app_backend', 'nca_super', 'anon', 'authenticated', 'service_role', 'family_app')) r
        where p.pronamespace = 'public'::regnamespace and p.proname in ('mcp_grant_live', 'mcp_grant_paused')
        group by 1, 2, 3 order by 1`
    );
    expect(fns).toEqual([
      { proname: 'mcp_grant_live', prosecdef: true, cfg: 'search_path=""', roles: 'app_backend,app_user' },
      { proname: 'mcp_grant_paused', prosecdef: true, cfg: 'search_path=""', roles: 'app_backend' },
    ]);
  });
});

describe('parts of the school', () => {
  it('a limited connection is offered and allowed only its parts', async () => {
    const { CATALOG } = await import('@/lib/agent/catalog.generated');
    const { areaOf } = await import('@/lib/mcp/activity');
    const { readsFor, AREA_REFUSAL } = await import('@/lib/mcp/tools');
    const feeRead = readsFor({ role: 'principal' }).find((e) => areaOf(e.id) === 'fees');
    const studentRead = readsFor({ role: 'principal' }).find((e) => areaOf(e.id) === 'students');
    expect(feeRead && studentRead && CATALOG.length > 0).toBeTruthy();

    const g = await grant(db);
    expect((await route('POST', await asPrincipal(), { action: 'areas', grantId: g, areas: ['students'] })).status).toBe(200);
    const token = await accessFor(g);

    const listed = value(await mcp('list', {}, token));
    expect(listed.modules.map((m: { module: string }) => m.module)).toEqual(expect.arrayContaining([studentRead!.module]));
    expect(listed.modules.map((m: { module: string }) => m.module)).not.toContain(feeRead!.module);
    expect(value(await mcp('list', { module: feeRead!.module }, token))).toMatchObject({ routes: [], note: AREA_REFUSAL });
    expect(value(await mcp('find', { question: 'fees overdue' }, token)).routes.every((r: { module: string }) => areaOf(`GET ${r.module}`) === 'students')).toBe(true);

    const read = value(await mcp('read', { reads: [{ route: feeRead!.id }] }, token));
    expect(read.results[0]).toMatchObject({ ok: false, status: 403, error: AREA_REFUSAL });

    const ctx = value(await mcp('context', {}, token));
    expect(ctx.open_areas).toEqual(['students']);
    expect(ctx.may_read).not.toContain(feeRead!.module);

    // The same connection with no limit sees the fees again.
    expect((await route('POST', await asPrincipal(), { action: 'areas', grantId: g, areas: null })).status).toBe(200);
    expect(value(await mcp('list', {}, token)).modules.map((m: { module: string }) => m.module)).toContain(feeRead!.module);
    expect(value(await mcp('context', {}, token)).open_areas).toBeUndefined();
  });

  it('a draft step outside the parts is refused', async () => {
    await q(`update control.settings set value = '"on"'::jsonb where key = 'mcp.drafts'`);
    const g = await grant(db, PRINCIPAL, M_PRINCIPAL, A, 'principal', 'read draft');
    await route('POST', await asPrincipal(), { action: 'areas', grantId: g, areas: ['students'] });
    const r = value(await mcp('school_draft_change', { title: 'x', steps: [{ route: 'PUT settings/:moduleId', params: { moduleId: 'timetable' }, body: {} }] }, await accessFor(g)));
    expect(r).toMatchObject({ ok: false, step: 1 });
    expect(r.error).toContain('not open to this connection');
    await q(`update control.settings set value = '"off"'::jsonb where key = 'mcp.drafts'`);
  });

  it('the parts a person may choose come from the role, and at least one is needed', async () => {
    const t = await grant(db, TEACHER, M_TEACHER, A, 'teacher');
    const view = (await route('GET', await asTeacher())).json.grants.find((x: { grantId: string }) => x.grantId === t);
    expect(view.allowedAreas.length).toBeGreaterThan(0);
    expect(view.allowedAreas).not.toContain('fees');
    expect((await route('POST', await asTeacher(), { action: 'areas', grantId: t, areas: ['fees'] })).json.error).toBe('bad_areas');
    expect((await route('POST', await asTeacher(), { action: 'areas', grantId: t, areas: [] })).json.error).toBe('bad_areas');
    expect((await route('POST', await asTeacher(), { action: 'areas', grantId: t, areas: ['nonsense'] })).json.error).toBe('bad_areas');
    expect((await route('POST', await asTeacher(), { action: 'areas', grantId: t, areas: [view.allowedAreas[0]] })).status).toBe(200);
    // Widening asks for nothing more either (C667).
    expect((await route('POST', await asTeacher(), { action: 'areas', grantId: t, areas: null })).status).toBe(200);
  });
});

describe('the school and teacher switches (C667)', () => {
  it('turn on and off with one tap, by the right person only, and are in the audit log', async () => {
    const flip = async (who: () => Promise<string>, action: string, enabled: boolean) => (await route('POST', await who(), { action, enabled })).status;
    expect(await flip(asPrincipal, 'school', false)).toBe(200);
    expect(await flip(asPrincipal, 'school', true)).toBe(200);
    expect((await q(`select enabled from mcp_school_switches where school_id = $1`, [A]))[0].enabled).toBe(true);
    expect(await flip(asTeacher, 'school', true)).toBe(403);
    expect(await flip(asPrincipal, 'teachers', true)).toBe(200);
    expect(await flip(asOffice, 'teachers', true)).toBe(403);
    const rows = await q(`select event_action from audit_log where target_id = $1 and event_action like 'mcp.%_switch'`, [A]);
    expect(rows.map((r: { event_action: string }) => r.event_action).sort()).toEqual(['mcp.school_switch', 'mcp.school_switch', 'mcp.teachers_switch']);
  });
});

describe('end date', () => {
  it('can only bring the end closer, from tomorrow; never later, never today', async () => {
    const g = await grant(db);
    const v = async () => (await route('GET', await asPrincipal())).json.grants.find((x: { grantId: string }) => x.grantId === g);
    const { endMin, endMax } = await v();
    const end = async (date: unknown) => route('POST', await asPrincipal(), { action: 'end', grantId: g, date });
    const today = new Date(Date.now() + 19_800_000).toISOString().slice(0, 10);
    const original = (await q(`select expires_at from mcp_grants where grant_id = $1`, [g]))[0].expires_at as Date;

    expect(endMin > today).toBe(true);
    for (const bad of [today, '2020-01-01', 'soon', 20260101, null]) expect((await end(bad)).json.error).toBe('bad_date');
    const past = new Date(original.getTime() + 3 * 86_400_000).toISOString().slice(0, 10);
    expect((await end(past)).json.error).toBe('bad_date');
    expect((await q(`select expires_at from mcp_grants where grant_id = $1`, [g]))[0].expires_at).toEqual(original);

    expect((await end(endMax)).status).toBe(200);
    const after = (await q(`select expires_at from mcp_grants where grant_id = $1`, [g]))[0].expires_at as Date;
    expect(after.getTime()).toBeLessThanOrEqual(original.getTime());
    expect((await end(endMin)).status).toBe(200);
    expect((await v()).endsOn).toBe(endMin);
    // Having shortened it, it cannot be lengthened again.
    expect((await end(endMax)).json.error).toBe('bad_date');
    // The connection stands until the end of that day.
    expect((await mcp('context', {}, await accessFor(g))).status).toBe(200);
    await q(`update mcp_grants set expires_at = now() - interval '1 second' where grant_id = $1`, [g]);
    expect((await mcp('context', {}, await accessFor(g))).status).toBe(401);
  });
});

describe('who may change a connection, and the record of it', () => {
  it('a person their own; the principal and office any of the school’s; no one another school’s', async () => {
    const mine = await grant(db, TEACHER, M_TEACHER, A, 'teacher');
    const principals = await grant(db);
    const pause = (token: Promise<string>, grantId: string) => token.then((t) => route('POST', t, { action: 'pause', grantId }));

    expect((await pause(asTeacher(), principals)).status).toBe(404); // not theirs
    expect((await pause(asOther(), mine)).status).toBe(404); // another school
    expect((await pause(asOther(), principals)).status).toBe(404);
    expect((await q(`select paused_at from mcp_grants where grant_id = any($1::uuid[])`, [[mine, principals]])).every((r: { paused_at: unknown }) => r.paused_at === null)).toBe(true);

    expect((await pause(asTeacher(), mine)).status).toBe(200); // their own
    await q(`update mcp_grants set paused_at = null where grant_id = $1`, [mine]);
    expect((await pause(asOffice(), mine)).status).toBe(200); // the office, a teacher's
    expect((await pause(asPrincipal(), mine)).status).toBe(200); // pausing twice is harmless
    expect((await route('POST', await asOffice(), { action: 'areas', grantId: principals, areas: ['students'] })).status).toBe(200);
    expect((await route('POST', await asOther(), { action: 'areas', grantId: principals, areas: null })).status).toBe(404);
    expect((await q(`select areas from mcp_grants where grant_id = $1`, [principals]))[0].areas).toEqual(['students']);
  });

  it('every change is written to the audit log with before and after', async () => {
    const g = await grant(db);
    await route('POST', await asPrincipal(), { action: 'pause', grantId: g });
    await route('POST', await asPrincipal(), { action: 'resume', grantId: g });
    await route('POST', await asPrincipal(), { action: 'areas', grantId: g, areas: ['students'] });
    const { endMax } = (await route('GET', await asPrincipal())).json.grants.find((x: { grantId: string }) => x.grantId === g);
    await route('POST', await asPrincipal(), { action: 'end', grantId: g, date: endMax });
    const rows = await q(`select event_action, target_id, before_state, after_state, actor_user_id from audit_log where target_id = $1 order by created_at, event_action`, [g]);
    expect(rows.map((r: { event_action: string }) => r.event_action).sort()).toEqual(['mcp.connection_areas', 'mcp.connection_end_date', 'mcp.connection_pause', 'mcp.connection_resume']);
    const paused = rows.find((r: { event_action: string }) => r.event_action === 'mcp.connection_pause');
    expect(paused.before_state.paused_at).toBeNull();
    expect(paused.after_state.paused_at).not.toBeNull();
    expect(rows.every((r: { actor_user_id: string }) => r.actor_user_id === PRINCIPAL)).toBe(true);
    expect(JSON.stringify(rows)).not.toMatch(/token|secret/i);
  });
});
