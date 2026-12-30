import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { A, accessFor, CLASS_A, CLIENT, grant, M_PRINCIPAL, M_TEACHER, PRINCIPAL, RESOURCE, seed, setEnv, TEACHER, u } from './helpers';
import { REF } from '@/lib/mcp/refs';

// Slice 2B (docs/47): a teacher's assistant, when the principal allows it. Acceptance:
//   1. off by default; the principal's switch lets a teacher connect, and turning it off ends every teacher's grant;
//   2. every route open to a teacher's assistant, run as the teacher, gives nothing of another class of the school;
//   3. a class or student of another class, named or carried over, is refused; a route outside the teacher's list too;
//   4. the context tool and the prompts: today's date, the teacher's own classes, the rules.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
const q = async (sql: string, params: unknown[] = []) => (await db.pg.query(sql, params)).rows;
const CLASS_OTHER = u(33);
const OTHER_STUDENT = u(41);
const OWN_STUDENT = u(42);

// These tests fire many calls in a few seconds; the person's burst limit (C630) is tested in oauth-bridge and server.
process.env.MCP_LIMIT_PERSON_BURST = '10000';
process.env.MCP_LIMIT_PERSON_PER_MINUTE = '10000';
beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  setEnv(db.url);
  await seed(db);
  const { CATALOG } = await import('@/lib/agent/catalog.generated');
  const modules = [...new Set(CATALOG.map((e) => e.module))].filter((m) => /^[a-z][a-z0-9-]{1,39}$/.test(m));
  await db.pg.exec(`
    insert into school_module_entitlements (school_id, module_id, enabled, source)
      select '${A}', m, true, 'plan' from unnest(array[${modules.map((m) => `'${m}'`).join(',')}]) m
      on conflict (school_id, module_id) do update set enabled = true;
    update classes set class_teacher_id = '${TEACHER}' where class_id = '${CLASS_A}';
    insert into classes (class_id, school_id, name, grade, section) values ('${CLASS_OTHER}', '${A}', '7-B', '7', 'B');
    insert into students (student_id, school_id, admission_no, name, class_id, status) values
      ('${OTHER_STUDENT}', '${A}', 'A-900', 'Ojas Otherclass', '${CLASS_OTHER}', 'active'),
      ('${OWN_STUDENT}', '${A}', 'A-901', 'Mira Ownclass', '${CLASS_A}', 'active');
    insert into attendance (school_id, student_id, class_id, date, status) values
      ('${A}', '${OTHER_STUDENT}', '${CLASS_OTHER}', (now() at time zone 'Asia/Kolkata')::date, 'absent'),
      ('${A}', '${OWN_STUDENT}', '${CLASS_A}', (now() at time zone 'Asia/Kolkata')::date, 'present');
  `);
}, 120_000);
afterAll(async () => {
  await (await import('@/lib/auth/db')).endPool();
  await db?.stop();
});
beforeEach(async () => {
  await q(`delete from mcp_rate_windows`);
  await q(`update control.settings set value = '"on"'::jsonb where key = 'mcp.drafts'`);
  await q(`insert into mcp_school_switches (school_id, enabled, teachers, updated_by) values ($1, true, true, '${PRINCIPAL}') on conflict (school_id) do update set enabled = true, teachers = true`, [A]);
});

const rpc = (method: string, params: unknown = {}, id = 1) => ({ jsonrpc: '2.0', id, method, params });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function mcp(method: string, params: unknown, bearer: string): Promise<any> {
  const { POST } = await import('@/app/api/mcp/route');
  const headers = new Headers({ 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18', authorization: `Bearer ${bearer}` });
  const res = await POST(new NextRequest(RESOURCE, { method: 'POST', headers, body: JSON.stringify(rpc(method, params)) }));
  return { status: res.status, json: res.status === 200 ? JSON.parse(await res.text()) : null };
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const call = async (name: string, args: unknown, bearer: string): Promise<any> => JSON.parse((await mcp('tools/call', { name, arguments: args }, bearer)).json.result.content[0].text);
// A reference is random letters, so it can spell a short name like "7-B" by chance (about one in 9,000): names are
// looked for in the answer without its references.
const withoutRefs = (shown: string) => shown.replace(REF, 'ref');
const teacherGrant = (scope: 'read' | 'read draft' = 'read draft') => grant(db, TEACHER, M_TEACHER, A, 'teacher', scope);

describe('the principal’s switch (acceptance 1)', () => {
  it('a teacher’s grant stands only while teachers are allowed; turning it off ends it at once', async () => {
    const { liveGrant, mayConnect } = await import('@/lib/mcp/oauth');
    const g = await teacherGrant();
    const principal = await grant(db, PRINCIPAL, M_PRINCIPAL, A, 'principal');
    expect(await liveGrant(g)).not.toBeNull();
    await q(`update mcp_school_switches set teachers = false where school_id = $1`, [A]);
    expect(await liveGrant(g)).toBeNull();
    expect(await liveGrant(principal)).not.toBeNull();
    expect((await mcp('tools/list', {}, await accessFor(g, TEACHER))).status).toBe(401);
    expect(mayConnect('teacher', { teachers: false })).toBe(false);
    expect(mayConnect('teacher', { teachers: true })).toBe(true);
    expect(mayConnect('accountant', { teachers: true })).toBe(false);
    expect(mayConnect('principal', { teachers: false })).toBe(true);
  });

  it('a school with no row: teachers are off', async () => {
    const { assistantsOpen } = await import('@/lib/mcp/oauth');
    await q(`delete from mcp_school_switches where school_id = $1`, [A]);
    expect(await assistantsOpen(A)).toMatchObject({ school: true, teachers: false });
  });
});

describe('only the teacher’s own classes (acceptance 2, 3)', () => {
  it('every route open to a teacher, run as the teacher, gives nothing of another class', async () => {
    const { TEACHER_READS } = await import('@/lib/mcp/teacher');
    const { assistantRead } = await import('@/lib/mcp/tools');
    const { encodeRef } = await import('@/lib/mcp/refs');
    const g = await teacherGrant();
    const token = await accessFor(g, TEACHER);
    const leaks = [encodeRef(g, CLASS_OTHER), encodeRef(g, OTHER_STUDENT)];
    const names = ['7-B', 'Ojas', 'Otherclass'];
    const ran: string[] = [];
    for (const id of TEACHER_READS) {
      const entry = assistantRead(id);
      expect(entry, `${id} is open to assistants`).not.toBeNull();
      // Path values: the teacher's own class or student; routes keyed by another record are run without one.
      const params: Record<string, string> = {};
      for (const p of entry!.params) {
        if (p === 'classId') params[p] = encodeRef(g, CLASS_A);
        else if (p === 'studentId') params[p] = encodeRef(g, OWN_STUDENT);
      }
      if (Object.keys(params).length !== entry!.params.length) continue;
      const out = await call('read', { reads: [{ route: id, params }] }, token);
      const shown = JSON.stringify(out);
      for (const l of leaks) expect(shown.includes(l), `${id} shows ${l}`).toBe(false);
      for (const n of names) expect(withoutRefs(shown).includes(n), `${id} shows ${n}`).toBe(false);
      ran.push(id);
    }
    expect(ran.length).toBeGreaterThan(20);
  });

  it('the teacher’s own class still comes back', async () => {
    const { encodeRef } = await import('@/lib/mcp/refs');
    const g = await teacherGrant();
    const out = await call('read', { reads: [{ route: 'GET classes' }] }, await accessFor(g, TEACHER));
    expect(JSON.stringify(out)).toContain(encodeRef(g, CLASS_A));
    expect(withoutRefs(JSON.stringify(out))).not.toContain('7-B');
  });

  it('another class or its student, named or carried over, is refused; so is a route outside the teacher’s list', async () => {
    const g = await teacherGrant();
    const token = await accessFor(g, TEACHER);
    // A ref_ for another class cannot be had by a teacher's assistant; a raw id is not a reference and is refused too.
    const foreign = await call('read', { reads: [{ route: 'GET attendance', query: { classId: CLASS_OTHER } }] }, token);
    expect(foreign.results[0]).toMatchObject({ ok: false });
    const office = await call('read', { reads: [{ route: 'GET guardians' }, { route: 'GET fees/summary' }] }, token);
    for (const r of office.results) expect(r).toMatchObject({ ok: false, status: 404 });
    const listed = await call('list', {}, token);
    expect(listed.modules.map((m: { module: string }) => m.module)).not.toContain('fees');
    const carried = await call('school_draft_change', { title: 'x', steps: [{ route: 'GET classes' }, { route: 'POST homework', body: { classIds: ['$1.0.class_id'], subjectId: 'x' } }] }, token);
    expect(carried.error).toMatch(/named directly|only for an id/);
    const notTeachers = await call('school_draft_change', { title: 'x', steps: [{ route: 'POST classes', body: { name: '6-Z', grade: '6', section: 'Z' } }] }, token);
    expect(notTeachers.error).toMatch(/not a route/);
    const writes = await call('write_routes', {}, token);
    expect(writes.routes.map((r: { route: string }) => r.route)).not.toContain('POST classes');
    expect(writes.routes.map((r: { route: string }) => r.route)).toContain('PUT syllabus');
  });

  it('the pure checks: a step and an answer', async () => {
    const { keepOwn, NOT_YOURS, teacherStepRefusal } = await import('@/lib/mcp/teacher');
    const scope = { classes: new Set([CLASS_A]), students: new Set([OWN_STUDENT]), userId: TEACHER };
    expect(teacherStepRefusal(scope, { query: { classId: CLASS_A } })).toBeNull();
    expect(teacherStepRefusal(scope, { query: { classId: CLASS_OTHER } })).toMatch(/not one of your own/);
    expect(teacherStepRefusal(scope, { body: { marks: [{ studentId: OWN_STUDENT }, { studentId: OTHER_STUDENT }] } })).toMatch(/not in one of your own/);
    expect(teacherStepRefusal(scope, { body: { classIds: [CLASS_A, CLASS_OTHER] } })).toMatch(/not one of your own/);
    expect(teacherStepRefusal(scope, { query: { teacherUserId: PRINCIPAL } })).toMatch(/your own/);
    expect(teacherStepRefusal(scope, { body: { userId: TEACHER } })).toBeNull();
    const kept = keepOwn(scope, { classes: [{ class_id: CLASS_A, name: '6-A' }, { class_id: CLASS_OTHER, name: '7-B' }], rows: [{ studentId: OTHER_STUDENT }] });
    expect(kept).toEqual({ classes: [{ class_id: CLASS_A, name: '6-A' }], rows: [] });
    // Events and PTMs name their classes in one string: only the teacher's own stay.
    expect(keepOwn({ ...scope, classNames: new Set(['6-A']) }, [{ title: 'Sports day', classes: '6-A, 7-B' }])).toEqual([{ title: 'Sports day', classes: '6-A' }]);
    // Too deep: refused, and dropped from an answer.
    let deep: Record<string, unknown> = { classId: CLASS_OTHER };
    for (let i = 0; i < 12; i++) deep = { x: deep };
    expect(teacherStepRefusal(scope, { body: deep })).toMatch(/nested too deeply/);
    expect(keepOwn(scope, { class_id: CLASS_OTHER, roll: [] })).toEqual(NOT_YOURS);
  });
});

describe('how the model is told to work (acceptance 4)', () => {
  it('context gives today in India, the role and the teacher’s own classes; the rules and prompts follow the role', async () => {
    const { encodeRef } = await import('@/lib/mcp/refs');
    const { indiaToday } = await import('@/lib/mcp/guide');
    const g = await teacherGrant();
    const token = await accessFor(g, TEACHER);
    const ctx = await call('context', {}, token);
    expect(ctx.today).toBe(indiaToday().date);
    expect(ctx.you_work_for).toEqual({ role: 'teacher' });
    expect(ctx.your_classes).toEqual([{ class: encodeRef(g, CLASS_A), name: '6-A' }]);
    expect(ctx.may_draft).toBe(true);
    const init = await mcp('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } }, token);
    expect(init.json.result.instructions).toMatch(/own classes/);
    expect(init.json.result.instructions).toMatch(/never guess/);
    const prompts = (await mcp('prompts/list', {}, token)).json.result.prompts.map((p: { name: string }) => p.name);
    expect(prompts).toEqual(['school_question', 'prepare_change', 'class_day', 'children_at_risk']);
    const principal = await grant(db, PRINCIPAL, M_PRINCIPAL, A, 'principal');
    const pp = (await mcp('prompts/list', {}, await accessFor(principal))).json.result.prompts.map((p: { name: string }) => p.name);
    expect(pp).toEqual(expect.arrayContaining(['principal_week', 'today_brief', 'fee_followups', 'children_at_risk']));
    const got = (await mcp('prompts/get', { name: 'prepare_change', arguments: { change: 'move [SK7Q2MX] to 6-B' } }, token)).json.result;
    expect(got.messages[0].content.text).toMatch(/school_draft_change/);
    expect(CLIENT).toBeTruthy();
  });
});
