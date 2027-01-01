import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { makeExam } from '@/lib/exams/exams';
import { checkScreen, removeClassTest, startClassTest } from '@/lib/marking/class-test';
import { readSetup, saveSetup } from '@/lib/marking/setup';
import { TODAY_PROVIDERS } from '@/lib/today/cards';

// "Check copies" on the whole schema, as the app's own database role (C684). The acceptance test: "a teacher makes a
// class test for their own class and subject only; its total follows its questions until a mark is in; it goes again
// while it is empty; a teacher still cannot make an exam or change a paper the office made; the principal is told when
// every child has a mark." Every name and number is made up.

const u = (n: number) => `c6840000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [A, B] = [u(1), u(2)];
const [PRINCIPAL, T_MATHS, T_OTHER, ACCOUNTANT, T_CLASS, B_TEACHER] = [u(11), u(12), u(13), u(14), u(15), u(16)];
const [C7A, C7B, CB] = [u(21), u(22), u(23)];
const [MATHS, HINDI, B_MATHS] = [u(31), u(32), u(33)];
const SESSION = u(41);
const [K1, K2] = [u(61), u(62)];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
type Who = { role: string; user: string; school: string };
const principal: Who = { role: 'principal', user: PRINCIPAL, school: A };
const tMaths: Who = { role: 'teacher', user: T_MATHS, school: A }; // Mathematics in 7-A
const tOther: Who = { role: 'teacher', user: T_OTHER, school: A }; // Mathematics in 7-B
const tClass: Who = { role: 'teacher', user: T_CLASS, school: A }; // class teacher of 7-A, teaches Hindi in it
const accountant: Who = { role: 'accountant', user: ACCOUNTANT, school: A };
const bTeacher: Who = { role: 'teacher', user: B_TEACHER, school: B };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const as = <T>(who: Who, fn: (client: any) => Promise<T>): Promise<T> =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db.pg.transaction(async (tx: any) => {
    await tx.query('set local role app_user');
    for (const [k, v] of [['app.current_tenant_id', who.school], ['app.current_role', who.role], ['app.current_user_id', who.user]]) await tx.query(`select set_config($1, $2, true)`, [k, v]);
    return fn(tx);
  });
const actor = (who: Who) => ({ schoolId: who.school, userId: who.user, role: who.role as never });
const owner = async (sql: string, params: unknown[] = []) => (await db.pg.query(sql, params)).rows;
const NOW = new Date('2026-11-05T06:00:00Z');
const question = (label: string, maxMarks: number, more = {}) => ({ label, component: 'anything', maxMarks, kind: 'short', prompt: `Question ${label}`, answerKey: '', steps: [], choiceGroup: null, unitId: null, options: [], correct: null, difficulty: null, section: null, ...more });
const body = (more = {}) => ({ classId: C7A, subjectId: MATHS, setup: { language: 'en', guidance: '', choiceCounts: {} }, questions: [question('1', 4), question('2', 6)], ...more });
const start = (who: Who, raw: unknown, lang: 'en' | 'hi' = 'en') => as(who, (c) => startClassTest(c, actor(who), raw, lang, NOW));
const made = async (who: Who, raw: unknown) => {
  const r = await start(who, raw);
  if (!r.ok) throw new Error(JSON.stringify(r));
  return r.paperId;
};
const paper = async (id: string) => (await owner(`select p.components, p.paper_date = (now() at time zone 'Asia/Kolkata')::date as today, e.name, e.exam_type, e.quick, e.created_by from exam_papers p join exams e using (exam_id) where p.paper_id = $1`, [id]))[0];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const setTotal = (who: Who, id: string, max: number) => as(who, async (c) => ((await c.query(`select public.class_test_total($1, $2) as changed`, [id, max])) as { rows: any[] }).rows[0].changed);

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  await db.pg.exec(`
    insert into schools (school_id, name, jurisdiction, board, is_test_fixture) values ('${A}', 'School A', 'IN-HR', 'CBSE', true), ('${B}', 'School B', 'IN-DL', 'CBSE', true);
    insert into users (user_id, school_id, email, role, display_name, is_active) values
      ('${PRINCIPAL}', '${A}', 'principal@a.example', 'principal', 'Priya Principal', true), ('${T_MATHS}', '${A}', 'tara@a.example', 'teacher', 'Tara Maths', true),
      ('${T_OTHER}', '${A}', 'omar@a.example', 'teacher', 'Omar Other', true), ('${ACCOUNTANT}', '${A}', 'anil@a.example', 'accountant', 'Anil Accountant', true),
      ('${T_CLASS}', '${A}', 'hema@a.example', 'teacher', 'Hema Hindi', true), ('${B_TEACHER}', '${B}', 'bela@b.example', 'teacher', 'Bela Teacher', true);
    insert into teachers (teacher_id, school_id, user_id, name) values (gen_random_uuid(), '${A}', '${T_MATHS}', 'Tara Maths'), (gen_random_uuid(), '${A}', '${T_OTHER}', 'Omar Other'), (gen_random_uuid(), '${A}', '${T_CLASS}', 'Hema Hindi'), (gen_random_uuid(), '${B}', '${B_TEACHER}', 'Bela Teacher');
    insert into academic_sessions (session_id, school_id, label, start_date, end_date, is_current) values ('${SESSION}', '${A}', '2026-27', '2026-04-01', '2027-03-31', true);
    insert into classes (class_id, school_id, name, grade, section, class_teacher_id) values ('${C7A}', '${A}', '7', '7', 'A', '${T_CLASS}'), ('${C7B}', '${A}', '7', '7', 'B', null), ('${CB}', '${B}', '7', '7', 'A', null);
    insert into subjects (subject_id, school_id, name) values ('${MATHS}', '${A}', 'Mathematics'), ('${HINDI}', '${A}', 'Hindi'), ('${B_MATHS}', '${B}', 'Mathematics');
    insert into teacher_subjects (school_id, teacher_id, subject_id, class_id)
      select t.school_id, t.teacher_id, x.subject_id, x.class_id from teachers t join (values ('${T_MATHS}'::uuid, '${MATHS}'::uuid, '${C7A}'::uuid), ('${T_OTHER}', '${MATHS}', '${C7B}'), ('${T_CLASS}', '${HINDI}', '${C7A}'), ('${B_TEACHER}', '${B_MATHS}', '${CB}')) x(user_id, subject_id, class_id) on x.user_id = t.user_id;
    insert into students (student_id, school_id, admission_no, name, class_id, roll_no, status) values ('${K1}', '${A}', 'A-1', 'Meera Example', '${C7A}', '1', 'active'), ('${K2}', '${A}', 'A-2', 'Zoya Example', '${C7A}', '2', 'active');
    insert into school_module_entitlements (school_id, module_id, enabled, source) select s, 'exams', true, 'plan' from unnest(array['${A}', '${B}']::uuid[]) s on conflict (school_id, module_id) do update set enabled = true;
  `);
}, 120_000);
afterAll(async () => {
  await db?.stop();
});

describe('which classes and subjects a person is shown', () => {
  it('a teacher: their own subject; a class teacher: theirs first, then the class’s others; the office: all', async () => {
    const places = async (who: Who) => (await as(who, (c) => checkScreen(c, actor(who))))?.places.map((p) => `${p.className} ${p.subjectName}${p.own ? '*' : ''}`) ?? null;
    expect(await places(tMaths)).toEqual(['7-A Mathematics*']);
    expect(await places(tOther)).toEqual(['7-B Mathematics*']);
    expect(await places(tClass)).toEqual(['7-A Hindi*', '7-A Mathematics']);
    expect(await places(principal)).toEqual(['7-A Hindi', '7-A Mathematics', '7-B Mathematics']);
    expect(await places(accountant)).toBeNull();
    expect(await places(bTeacher)).toEqual(['7-A Mathematics*']);
  });
});

describe('making a class test', () => {
  it('one exam with one paper, in the teacher’s name, its total what the questions come to', async () => {
    const id = await made(tMaths, body({ name: '  Unit   test 2 ' }));
    expect(await paper(id)).toMatchObject({ name: 'Unit test 2 · 7-A Mathematics', exam_type: 'other', quick: true, created_by: T_MATHS, today: true, components: [{ max: 10 }] });
    const rows = await owner(`select after_state from audit_log where event_action = 'exam.made' and target_id = (select exam_id::text from exam_papers where paper_id = $1)`, [id]);
    expect(rows).toHaveLength(1);
    expect(rows[0].after_state).toMatchObject({ class_test: true, total: 10, papers: 1 });
  });
  it('a test with no name gets the day’s, in the teacher’s language, and a second of the day is told apart', async () => {
    expect((await paper(await made(tMaths, body()))).name).toMatch(/^Class test · 7-A Mathematics · 5 Nov$/);
    expect((await paper(await made(tMaths, body()))).name).toMatch(/^Class test · 7-A Mathematics · 5 Nov \(2\)$/);
  });
  it('the same save sent twice makes one test, with the questions as sent last', async () => {
    const id = u(900);
    const before = (await owner(`select count(*)::int as n from exams`))[0].n;
    expect(await made(tMaths, body({ name: 'Once', paperId: id }))).toBe(id);
    expect(await made(tMaths, body({ name: 'Once', paperId: id, questions: [question('1', 4), question('2', 8)] }))).toBe(id);
    expect((await owner(`select count(*)::int as n from exams`))[0].n).toBe(before + 1);
    expect((await paper(id)).components[0].max).toBe(12);
  });
  it('a choice counts once towards the total', async () => {
    const id = await made(tMaths, body({ name: 'Choice', setup: { language: 'en', guidance: '', choiceCounts: { A: 1 } }, questions: [question('1', 4), question('2', 6, { choiceGroup: 'A' }), question('2-OR', 6, { choiceGroup: 'A' })] }));
    expect((await paper(id)).components[0].max).toBe(10);
  });
  it('not for another’s class or subject, not by the accountant, not in another school; and nothing is left behind', async () => {
    const before = await owner(`select count(*)::int as n from exams`);
    expect(await start(tOther, body())).toMatchObject({ ok: false, reason: 'not_allowed' });
    expect(await start(tMaths, body({ subjectId: HINDI }))).toMatchObject({ ok: false, reason: 'not_allowed' });
    expect(await start(accountant, body())).toMatchObject({ ok: false, reason: 'not_allowed' });
    expect(await start(bTeacher, body())).toMatchObject({ ok: false, reason: 'class' });
    await expect(as(tOther, (c) => c.query(`select public.start_class_test($1, $2, 'x', '{"key":"marks","name":"Marks","share":null,"max":10}'::jsonb)`, [C7A, MATHS]))).rejects.toThrow();
    expect(await owner(`select count(*)::int as n from exams`)).toEqual(before);
  });
  it('a question the server refuses leaves no empty test', async () => {
    const before = await owner(`select count(*)::int as n from exams`);
    expect(await start(tMaths, body({ questions: [question('1', 4), question('1', 6)] }))).toMatchObject({ ok: false, reason: 'twice' });
    expect(await start(tMaths, body({ questions: [] }))).toMatchObject({ ok: false, reason: 'question' });
    expect(await start(tMaths, body({ name: 'x'.repeat(61) }))).toMatchObject({ ok: false, reason: 'name' });
    expect(await owner(`select count(*)::int as n from exams`)).toEqual(before);
  });
});

describe('the total of a class test, and an office paper', () => {
  it('follows the questions as they are saved again, and stops once a mark is in', async () => {
    const id = await made(tMaths, body({ name: 'Total' }));
    const save = (questions: unknown[]) => as(tMaths, (c) => saveSetup(c, actor(tMaths), id, { setup: { language: 'en', guidance: '', choiceCounts: {} }, questions }));
    const own = (await paper(id)).components[0].key;
    const more = [question('1', 4), question('2', 6), question('3', 5)].map((x) => ({ ...x, component: own }));
    const saved = await save(more);
    expect(saved).toMatchObject({ ok: true, screen: { paper: { components: [{ max: 15 }], classTest: true, totalFollows: true } } });
    await as(tMaths, (c) => c.query(`insert into marks (school_id, exam_id, paper_id, subject_id, student_id, component, kind, score, max_score, entered_by) select $1, exam_id, paper_id, subject_id, $2, $3, 'score', 9, 15, $4 from exam_papers where paper_id = $5`, [A, K1, own, T_MATHS, id]));
    expect(await setTotal(tMaths, id, 99)).toBe(false);
    // The screen is told, so a question added now is said not to add up.
    expect((await as(tMaths, (c) => readSetup(c, actor(tMaths), id)))?.paper).toMatchObject({ classTest: true, totalFollows: false });
    expect((await paper(id)).components[0].max).toBe(15);
    expect(await as(tMaths, (c) => removeClassTest(c, actor(tMaths), id))).toEqual({ ok: false, reason: 'has_marks' });
  });
  it('a teacher still cannot make an exam, or change the marks of a paper, by any other way', async () => {
    const id = await made(tMaths, body({ name: 'Direct' }));
    await expect(as(tMaths, (c) => c.query(`insert into exams (school_id, name, session_id, created_by, quick) values ($1, 'Mine', $2, $3, true)`, [A, SESSION, T_MATHS]))).rejects.toThrow();
    const sneak = await as(tMaths, (c) => c.query(`update exam_papers set components = '[{"key":"marks","name":"Marks","share":null,"max":50}]'::jsonb where paper_id = $1`, [id])).catch(() => ({ rowCount: 0 }));
    expect((sneak as { rowCount?: number }).rowCount ?? 0).toBe(0);
    expect((await paper(id)).components[0].max).toBe(10);
  });
  it('an office paper keeps the maximum the office gave it, and is offered by its name', async () => {
    const exam = await as(principal, (c) => makeExam(c, actor(principal), { name: 'Half-yearly', sessionId: SESSION, term: null, papers: [{ classId: C7A, subjectId: HINDI, date: '2026-11-02', maxima: { marks: 80 }, unitIds: [] }] } as never));
    expect(exam).toMatchObject({ ok: true });
    const [p] = await owner(`select paper_id from exam_papers p join exams e using (exam_id) where e.name = 'Half-yearly'`);
    expect(await setTotal(tClass, p.paper_id, 10)).toBe(false);
    expect((await paper(p.paper_id)).components[0].max).toBe(80);
    expect(await as(tClass, (c) => removeClassTest(c, actor(tClass), p.paper_id))).toEqual({ ok: false, reason: 'not_found' });
    const screen = await as(tClass, (c) => checkScreen(c, actor(tClass)));
    expect(screen?.places.find((x) => x.subjectId === HINDI)?.papers).toEqual([expect.objectContaining({ examName: 'Half-yearly', classTest: false, questions: 0, copies: 0, ready: 0, needs: 0 })]);
  });
});

describe('taking a class test away', () => {
  it('its own teacher or the office, while it is empty; not another teacher', async () => {
    const [one, two] = [await made(tMaths, body({ name: 'Gone 1' })), await made(tMaths, body({ name: 'Gone 2' }))];
    expect((await as(tOther, (c) => removeClassTest(c, actor(tOther), one))).ok).toBe(false);
    expect(await as(tMaths, (c) => removeClassTest(c, actor(tMaths), one))).toEqual({ ok: true });
    expect(await as(principal, (c) => removeClassTest(c, actor(principal), two))).toEqual({ ok: true });
    expect(await owner(`select 1 from exam_papers where paper_id = any($1)`, [[one, two]])).toEqual([]);
  });
});

describe('a class test with something recorded for it', () => {
  it('stays when bubble sheets are printed', async () => {
    const id = await made(tMaths, body({ name: 'Printed' }));
    await db.pg.exec(`set session_replication_role = replica; insert into bubble_sheets (school_id, paper_id, sheet_no, student_id, layout, printed_by) values ('${A}', '${id}', 1, '${K1}', 'v1-10-0123abcd', '${T_MATHS}'); set session_replication_role = origin;`);
    expect(await as(tMaths, (c) => removeClassTest(c, actor(tMaths), id))).toEqual({ ok: false, reason: 'has_marks' });
    expect(await owner(`select 1 as here from bubble_sheets where paper_id = $1`, [id])).toHaveLength(1);
  });
});

describe('the principal’s card', () => {
  const provider = TODAY_PROVIDERS.find((p) => p.type === 'results-ready')!;
  const cards = (who: Who) => as(who, (c) => provider.load(c, { schoolId: who.school, userId: who.user, role: who.role as never, sunday: false }));
  it('comes when every child has a mark, names the class, and goes when one more child joins', async () => {
    expect(await cards(principal)).toEqual([]);
    const id = await made(tMaths, body({ name: 'Ready' }));
    const [{ exam_id: examId, components }] = await owner(`select exam_id, components from exam_papers where paper_id = $1`, [id]);
    for (const k of [K1, K2]) {
      await as(tMaths, (c) => c.query(`insert into marks (school_id, exam_id, paper_id, subject_id, student_id, component, kind, score, max_score, entered_by) select $1, exam_id, paper_id, subject_id, $2, $3, 'score', 7, 10, $4 from exam_papers where paper_id = $5`, [A, k, components[0].key, T_MATHS, id]));
    }
    await as(tMaths, (c) => c.query(`update exam_papers set entered_by = $1 where paper_id = $2`, [T_MATHS, id]));
    expect(await cards(principal)).toEqual([expect.objectContaining({ type: 'results-ready', state: 'todo', count: 1, subject: '7-A', href: `/app/exams/${examId}/classes/${C7A}/report-cards` })]);
    expect(provider.roles).not.toContain('teacher');
    await owner(`insert into students (student_id, school_id, admission_no, name, class_id, roll_no, status) values ($1, $2, 'A-3', 'Dev Example', $3, '3', 'active')`, [u(63), A, C7A]);
    expect(await cards(principal)).toEqual([]);
  });
});
