import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { DAILY_PAGES, PAGE_READ_EVENT } from '@/lib/academics/syllabus-upload-store';
import { removeUnit } from '@/lib/academics/taught';
import { fakeJpeg } from '../marking/fake-jpeg';

// A school's own syllabus (C722) through its routes, on the whole schema: who may upload, for which classes, what is
// kept when a list replaces the old one, and a page read with the AI platform's call stood in for. Every name is made up.

const state = vi.hoisted(() => ({ claims: null as unknown, tenant: null as unknown }));
const ai = vi.hoisted(() => ({ on: true, answer: '{}', ok: true, asked: [] as { profile: string; system: string; images: number }[] }));
vi.mock('@/lib/i18n/server', () => ({ getLang: () => ({ lang: 'en', known: true }) }));
vi.mock('@/lib/auth/require-session', () => ({ requireSession: async () => state.claims }));
vi.mock('@/lib/auth/db', async (original) => ({
  ...(await original<typeof import('@/lib/auth/db')>()),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  withTenantContext: (claims: any, fn: any) => (state.tenant as any)(claims, fn),
}));
vi.mock('@/lib/ai/platform', async (original) => ({
  ...(await original<typeof import('@/lib/ai/platform')>()),
  prepareText: async (_db: unknown, _ctx: unknown, profile: string, request: { system: string; messages: { images?: unknown[] }[] }) => {
    if (!ai.on) return { ok: false, reason: 'not_switched_on' };
    ai.asked.push({ profile, system: request.system, images: request.messages[0].images?.length ?? 0 });
    return { ok: true, text: { send: async () => ({ result: ai.ok ? { ok: true, text: ai.answer, provider: 'nvidia', model: 'vision-test' } : { ok: false, reason: 'failed' }, record: async () => undefined }) } };
  },
}));

import { GET as getGroups, POST as postSave } from '@/app/api/app/syllabus/upload/route';
import { POST as postPage } from '@/app/api/app/syllabus/upload/page/route';
import { GET as getSheet, POST as postSheet } from '@/app/api/app/syllabus/upload/sheet/route';

const u = (n: number) => `c7221000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [A, B, PRINCIPAL, TEACHER, ACCOUNTANT] = [u(1), u(2), u(11), u(12), u(13)];
const [C6A, C6B, C7A, B6] = [u(21), u(22), u(23), u(24)];
const [SCIENCE, MATHS, B_SCIENCE] = [u(31), u(32), u(33)];
const [T1, T2, T3] = [u(41), u(42), u(43)];
const [OTHER, ELSEWHERE] = [u(14), u(15)];
const PEOPLE = { principal: PRINCIPAL, teacher: TEACHER, accountant: ACCOUNTANT };
type Role = keyof typeof PEOPLE;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
const signIn = (role: Role) => {
  const sub = PEOPLE[role];
  state.claims = { sub, role, schoolId: A, membershipId: sub, tokenVersion: 0, aal: 'aal1', sessionId: sub };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  state.tenant = (_c: unknown, fn: (client: any) => Promise<unknown>) =>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    db.pg.transaction(async (tx: any) => {
      await tx.query('set local role app_user');
      for (const [k, v] of [['app.current_tenant_id', A], ['app.current_role', role], ['app.current_user_id', sub]]) await tx.query(`select set_config($1, $2, true)`, [k, v]);
      return fn(tx);
    });
};
const rows = async (sql: string, params: unknown[] = []) => (await db.pg.query(sql, params)).rows;
const url = (path = '') => `http://localhost/api/app/syllabus/upload${path}`;
const json = async (res: Response) => ({ status: res.status, body: await res.json() });
const save = async (sets: unknown, mode = 'add', role: Role = 'principal') => {
  signIn(role);
  return json(await postSave(new NextRequest(url(), { method: 'POST', body: JSON.stringify({ sets, mode }), headers: { 'content-type': 'application/json' } })));
};
const set = (classIds: string[], titles: Record<string, string[]>, subjectId = SCIENCE) => ({ subjectId, classIds, chapters: Object.entries(titles).map(([title, topics]) => ({ title, topics })) });
const map = async (classId: string, subjectId = SCIENCE) =>
  (await rows(`select chapter, topic from syllabus_units where class_id = $1 and subject_id = $2 order by position`, [classId, subjectId])).map((r: { chapter: string; topic: string }) => `${r.chapter} | ${r.topic}`);
const page = async (fields: Record<string, string> = {}, role: Role = 'teacher', picture: Uint8Array | null = fakeJpeg('contents')) => {
  signIn(role);
  const form = new FormData();
  if (picture) form.append('page', new File([picture as BlobPart], 'page.jpg', { type: 'image/jpeg' }));
  for (const [k, v] of Object.entries({ pageNo: '1', pages: '1', classId: C6A, subjectId: SCIENCE, ...fields })) form.append(k, v);
  return json(await postPage(new NextRequest(url('/page'), { method: 'POST', body: form })));
};

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  await db.pg.exec(`
    insert into schools (school_id, name, board, jurisdiction) values ('${A}', 'Made-up School', 'STATE', 'IN-MH'), ('${B}', 'Other School', 'STATE', 'IN-MH');
    insert into users (user_id, school_id, email, role, display_name) values ('${PRINCIPAL}', '${A}', 'p@a.invalid', 'principal', 'P'), ('${TEACHER}', '${A}', 't@a.invalid', 'teacher', 'T'), ('${ACCOUNTANT}', '${A}', 'c@a.invalid', 'accountant', 'C'), ('${OTHER}', '${A}', 'o@a.invalid', 'teacher', 'O'), ('${ELSEWHERE}', '${B}', 'e@b.invalid', 'teacher', 'E');
    insert into teachers (teacher_id, school_id, user_id, name) values ('${T1}', '${A}', '${TEACHER}', 'T'), ('${T2}', '${A}', '${OTHER}', 'Other'), ('${T3}', '${B}', '${ELSEWHERE}', 'Elsewhere');
    insert into classes (class_id, school_id, name, grade, section) values ('${C6A}', '${A}', '6-A', '6', 'A'), ('${C6B}', '${A}', '6-B', '6', 'B'), ('${C7A}', '${A}', '7-A', '7', 'A'), ('${B6}', '${B}', '6-A', '6', 'A');
    insert into subjects (subject_id, school_id, name) values ('${SCIENCE}', '${A}', 'Science'), ('${MATHS}', '${A}', 'Maths'), ('${B_SCIENCE}', '${B}', 'Science');
    insert into teacher_subjects (school_id, teacher_id, subject_id, class_id) values
      ('${A}', '${T1}', '${SCIENCE}', '${C6A}'), ('${A}', '${T2}', '${SCIENCE}', '${C6B}'), ('${A}', '${T2}', '${MATHS}', '${C6A}'), ('${A}', '${T2}', '${SCIENCE}', '${C7A}'), ('${B}', '${T3}', '${B_SCIENCE}', '${B6}');
    insert into school_module_entitlements (school_id, module_id, enabled, source) values ('${A}', 'academics', true, 'plan') on conflict (school_id, module_id) do update set enabled = true;
  `);
}, 120_000);
afterAll(async () => db?.stop());
beforeEach(async () => {
  Object.assign(ai, { on: true, ok: true, answer: '{}', asked: [] });
  await db.pg.exec(`set session_replication_role = replica; delete from syllabus_progress; delete from teaching_notes; delete from exam_papers; delete from exams; delete from syllabus_units; delete from audit_log; set session_replication_role = origin;`);
});

describe('who may upload, and for what', () => {
  it('the office sees every class and subject somebody teaches, sections together; a teacher their own classes', async () => {
    signIn('principal');
    const groups = async () => (await json(await getGroups(new NextRequest(url())))).body.groups.map((g: { level: string; subjectName: string; classes: { name: string }[] }) => [g.level, g.subjectName, g.classes.map((c) => c.name).join()]);
    expect(await groups()).toEqual([['6', 'Maths', '6-A'], ['6', 'Science', '6-A,6-B'], ['7', 'Science', '7-A']]);
    signIn('teacher');
    expect(await groups()).toEqual([['6', 'Maths', '6-A'], ['6', 'Science', '6-A']]);
  });
  it('anyone else is refused, on every way in', async () => {
    signIn('accountant');
    for (const res of [await getGroups(new NextRequest(url())), await getSheet(new NextRequest(url('/sheet'))), await postSheet(new NextRequest(url('/sheet'), { method: 'POST', body: new FormData() }))]) expect(res.status).toBe(403);
    expect((await save([set([C6A], { Motion: [] })], 'add', 'accountant')).status).toBe(403);
    expect((await page({}, 'accountant')).status).toBe(403);
  });
  it('another class, another school, or a subject nobody teaches there saves nothing at all', async () => {
    expect((await save([set([C6A], { Motion: [] }), set([C7A], { Heat: [] })], 'add', 'teacher')).status).toBe(403);
    expect((await save([set([B6], { Motion: [] }, B_SCIENCE)])).status).toBe(403);
    expect((await save([set([C7A], { Sets: [] }, MATHS)])).status).toBe(403);
    expect(await rows(`select 1 from syllabus_units`)).toEqual([]);
  });
  it('a request that is not a list, or has an empty title, is refused with its reason', async () => {
    expect(await save('x')).toMatchObject({ status: 400 });
    expect(await save([set([C6A], { Motion: [] })], 'wipe')).toMatchObject({ status: 400 });
    expect(await save([set([C6A], { ' ': [] })])).toMatchObject({ status: 400, body: { code: 'title_bad' } });
  });
});

describe('saving', () => {
  it('one list for two sections; saving it again adds nothing; the audit holds counts, never a title', async () => {
    const list = [set([C6A, C6B], { Motion: ['Speed', 'Velocity'], Sound: [] })];
    expect(await save(list)).toEqual({ status: 201, body: { added: 6, removed: 0, stayed: 0, already: 0, pairs: 2 } });
    expect(await map(C6A)).toEqual(['Motion | Speed', 'Motion | Velocity', 'Sound | Sound']);
    expect(await map(C6B)).toEqual(await map(C6A));
    expect((await save(list)).body).toMatchObject({ added: 0, already: 6 });
    const audit = JSON.stringify(await rows(`select event_action, after_state from audit_log where school_id = $1`, [A]));
    expect(audit).toContain('syllabus.uploaded');
    expect(audit).not.toMatch(/Motion|Speed/);
  });
  it('"6" and "6-A" in one sheet both reach 6-A, also when they replace what was there', async () => {
    await save([set([C6A], { Old: [] })]);
    expect((await save([set([C6A, C6B], { Motion: [] }), set([C6A], { Light: [] })], 'replace')).body).toMatchObject({ added: 3, removed: 1 });
    expect(await map(C6A)).toEqual(['Motion | Motion', 'Light | Light']);
    expect(await map(C6B)).toEqual(['Motion | Motion']);
  });
  it('replacing keeps what was taught, what a saved note or a test uses, and every other class and subject', async () => {
    await save([set([C6A, C6B], { Taught: [], Noted: [], Tested: [], Unused: [] }), set([C6A], { Fractions: [] }, MATHS)]);
    const unit = async (chapter: string) => (await rows(`select unit_id from syllabus_units where class_id = $1 and chapter = $2`, [C6A, chapter]))[0].unit_id as string;
    await db.pg.exec(`
      insert into syllabus_progress (school_id, teacher_id, class_id, subject_id, topic, status, date, unit_id) values ('${A}', '${T2}', '${C6A}', '${SCIENCE}', 'Taught', 'partial', current_date, '${await unit('Taught')}');
      insert into teaching_notes (school_id, class_id, subject_id, unit_id, kind, title, body, ai_assisted, approved_by) values ('${A}', '${C6A}', '${SCIENCE}', '${await unit('Noted')}', 'lesson_plan', 'Plan', 'Plan', false, '${PRINCIPAL}');
      set session_replication_role = replica;
      insert into exam_papers (school_id, exam_id, class_id, subject_id, components, unit_ids, created_by) values ('${A}', '${u(99)}', '${C6A}', '${SCIENCE}', '[]', array['${await unit('Tested')}']::uuid[], '${PRINCIPAL}');
      set session_replication_role = origin;`);
    // A teacher who may not read all of those is told the same, never met by the database's own refusal.
    expect(await save([set([C6A], { taught: [], Light: [] })], 'replace', 'teacher')).toEqual({ status: 201, body: { added: 1, removed: 1, stayed: 3, already: 1, pairs: 1 } });
    expect(await map(C6A)).toEqual(['Taught | Taught', 'Noted | Noted', 'Tested | Tested', 'Light | Light']);
    expect(await map(C6B)).toHaveLength(4);
    expect(await map(C6A, MATHS)).toEqual(['Fractions | Fractions']);
    const noted = await unit('Noted');
    signIn('teacher');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(await (state.tenant as any)(null, (c: any) => removeUnit(c, { schoolId: A, userId: TEACHER, role: 'teacher' }, noted))).toBe('in_use');
  });
  it('every table that points at a topic is one the "used" rule knows', async () => {
    const tables = (await rows(`select conrelid::regclass::text as t from pg_constraint where contype = 'f' and confrelid = 'public.syllabus_units'::regclass order by 1`)).map((r: { t: string }) => r.t);
    expect(tables).toEqual(['marking_questions', 'syllabus_progress', 'teaching_notes']);
  });
});

describe('reading a page', () => {
  it('a teacher’s page becomes a draft: one picture, the class and subject named, nothing saved, no title in the audit', async () => {
    ai.answer = '{"chapters": [{"title": "Motion", "topics": [{"title": "Speed"}]}]}';
    expect(await page({ pageNo: '2', pages: '2', carry: 'Gravitation' })).toEqual({ status: 200, body: { chapters: [{ title: 'Motion', topics: ['Speed'] }] } });
    expect(ai.asked).toEqual([{ profile: 'academics.syllabus_read', images: 1, system: expect.stringContaining('"Gravitation"') }]);
    expect(ai.asked[0].system).toContain('class 6, subject "Science"');
    expect(ai.asked[0].system).not.toContain('Made-up School');
    expect(await rows(`select 1 from syllabus_units`)).toEqual([]);
    const audit = await rows(`select event_action, after_state from audit_log`);
    expect(audit).toEqual([{ event_action: PAGE_READ_EVENT, after_state: { page: 2, pages: 2, read: true, chapters: 1, provider: 'nvidia', model: 'vision-test' } }]);
  });
  it('says why when it cannot: not their class, no picture, no reader, no answer, or the day’s limit', async () => {
    expect((await page({ classId: C7A })).status).toBe(403);
    expect((await page({}, 'teacher', null)).status).toBe(400);
    expect((await page({ pages: '13' })).status).toBe(400);
    expect(await page({}, 'teacher', new Uint8Array([1, 2, 3]))).toMatchObject({ status: 422, body: { code: 'not_a_page' } });
    ai.answer = 'sorry';
    expect(await page()).toMatchObject({ status: 502, body: { code: 'unread' } });
    ai.on = false;
    expect(await page()).toMatchObject({ status: 503, body: { code: 'ai_off' } });
    await db.pg.query(`insert into audit_log (school_id, actor_user_id, actor_role, event_action, target_type) select $1, $2, 'teacher', $3, 'syllabus_page' from generate_series(1, $4::int)`, [A, TEACHER, PAGE_READ_EVENT, DAILY_PAGES]);
    expect(await page()).toMatchObject({ status: 429, body: { code: 'day_limit' } });
  });
});

describe('the spreadsheet', () => {
  it('is read for the person’s own classes only, and saves nothing', async () => {
    signIn('teacher');
    const form = new FormData();
    form.append('file', new File(['Class,Subject,Chapter\n6,Science,Motion\n7,Science,Heat\n'], 'syllabus.csv'));
    const r = await json(await postSheet(new NextRequest(url('/sheet'), { method: 'POST', body: form })));
    expect(r.status).toBe(200);
    expect(r.body.lists.map((l: { classes: { name: string }[]; chapters: unknown }) => [l.classes.map((c) => c.name), l.chapters])).toEqual([[['6-A'], [{ title: 'Motion', topics: [] }]]]);
    expect(r.body.problems).toEqual([{ tab: null, row: 3, code: 'class_unknown', value: '7' }]);
    expect(await rows(`select 1 from syllabus_units`)).toEqual([]);
  });
});
