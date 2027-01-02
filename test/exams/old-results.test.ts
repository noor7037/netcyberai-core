import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { coverageTable } from '@/lib/academics/coverage';
import { unitsFor } from '@/lib/academics/taught';
import { makeExam } from '@/lib/exams/exams';
import { paperEntry, saveMarks } from '@/lib/exams/marks';
import { publishClass, reportCardsScreen } from '@/lib/exams/publish';
import { reportCards } from '@/lib/exams/report-card';
import { reportCardFiles } from '@/lib/exams/report-card-files';
import { queueReportCards } from '@/lib/exams/report-card-queue';
import { classResult } from '@/lib/exams/results';
import { paperRoster } from '@/lib/marking/context';
import { checkedPdfData } from '@/lib/marking/checked-pdf-store';
import { makeReportLink } from '@/lib/marking/report-links';
import { tellParentsPreview } from '@/lib/marking/result-send';
import { promote, setOverride, undoPromotion } from '@/lib/setup/promotion';

// An old exam keeps its own children, and chapters start fresh each year (C698), on the whole real schema: a class is
// published, the school is promoted, and last year's results are read again by the staff and the families. Every name
// and number is made up.

const u = (n: number) => `c6980000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const A = u(1);
const [PRINCIPAL, T_SIX, T_FIVE] = [u(11), u(12), u(13)];
const [C5A, C6A, C6B, C7A] = [u(31), u(32), u(33), u(34)];
const [S1Y, S2Y] = [u(51), u(52)];
const [MATHS, SCIENCE] = [u(41), u(42)];
// Last year's 6-A: Asha, Bilal, Chirag (who leaves). Last year's 5-A, who move into 6-A: Nitin, Omar.
const [ASHA, BILAL, CHIRAG, NITIN, OMAR, LATE] = [u(71), u(72), u(73), u(74), u(75), u(76)];
const [P_ASHA, P_NITIN] = [u(81), u(82)];
const [ACC_ASHA, ACC_NITIN] = [u(91), u(92)];
const [KID_ASHA, KID_NITIN] = [u(93), u(94)];

const SCHEME = {
  bands: [{ from: 50, to: 100, grade: 'A', meaning: null }, { from: 0, to: 49, grade: 'B', meaning: null }],
  decimals: 0,
  passMark: 33,
  components: [],
  terms: [{ name: 'Term 1' }],
  layout: { components: true, total: true, percent: true, grade: true, attendance: true, remarks: true, coScholastic: false },
  coScholastic: null,
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
type Who = { role: string; user: string };
const principal: Who = { role: 'principal', user: PRINCIPAL };
const tSix: Who = { role: 'teacher', user: T_SIX }; // class teacher of 6-A, teaches Mathematics there
const tFive: Who = { role: 'teacher', user: T_FIVE }; // class teacher of 5-A only
const actor = (who: Who) => ({ schoolId: A, userId: who.user, role: who.role as never });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const as = <T>(who: Who, fn: (client: any) => Promise<T>): Promise<T> =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db.pg.transaction(async (tx: any) => {
    await tx.query('set local role app_user');
    for (const [k, v] of [['app.current_tenant_id', A], ['app.current_role', who.role], ['app.current_user_id', who.user]]) await tx.query(`select set_config($1, $2, true)`, [k, v]);
    return fn(tx);
  });
const owner = async (sql: string, params: unknown[] = []) => (await db.pg.query(sql, params)).rows;

let examId = '';
let paperId = '';
const links = new Map<string, string>();
const claimsOf = (account: string) => ({ accountId: account, tokenVersion: 0 });

// What the staff read of last year's exam: the names in order with their percent.
const staffView = async (who: Who = principal) =>
  as(who, async (c) => {
    const result = await classResult(c, actor(who), examId, C6A);
    return result ? result.children.map((x) => [x.name, x.rollNo, x.overall.percent]) : null;
  });
const familyView = async (account: string, studentId: string) => {
  const { linkedSchool } = await import('@/lib/family/school');
  const child = (await linkedSchool(claimsOf(account), links.get(account)!, [studentId]))?.children.find((c) => c.studentId === studentId);
  return (child?.results ?? []).map((r) => [r.exam, r.overall.percent]);
};
const LAST_YEAR = [['Asha Madeup', '1', 80], ['Bilal Madeup', '2', 40], ['Chirag Madeup', '10', 60]];

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  process.env.DATABASE_URL = db.url;
  process.env.DB_POOL_MAX = '1';
  process.env.APP_SESSION_SECRET = 'a-test-only-secret-of-thirty-two-letters';
  await db.pg.exec(`
    insert into schools (school_id, name, jurisdiction, board, is_test_fixture) values ('${A}', 'School A', 'IN-HR', 'CBSE', false);
    insert into users (user_id, school_id, email, role, display_name, is_active) values
      ('${PRINCIPAL}', '${A}', 'p@a.invalid', 'principal', 'Priya Principal', true), ('${T_SIX}', '${A}', 's@a.invalid', 'teacher', 'Sara Six', true),
      ('${T_FIVE}', '${A}', 'f@a.invalid', 'teacher', 'Farid Five', true);
    insert into memberships (user_id, school_id, role, is_active) values ('${PRINCIPAL}', '${A}', 'principal', true), ('${T_SIX}', '${A}', 'teacher', true), ('${T_FIVE}', '${A}', 'teacher', true);
    insert into teachers (teacher_id, school_id, user_id, name) values ('${u(21)}', '${A}', '${T_SIX}', 'Sara Six'), ('${u(22)}', '${A}', '${T_FIVE}', 'Farid Five');
    insert into school_module_entitlements (school_id, module_id, enabled, source) values ('${A}', 'exams', true, 'plan') on conflict (school_id, module_id) do update set enabled = true;
    insert into academic_sessions (session_id, school_id, label, start_date, end_date, is_current) values
      ('${S1Y}', '${A}', '2026-27', '2026-04-01', '2027-03-31', true), ('${S2Y}', '${A}', '2027-28', '2027-04-01', '2028-03-31', false);
    insert into classes (class_id, school_id, name, grade, section, session_id, class_teacher_id) values
      ('${C5A}', '${A}', '5-A', '5', 'A', '${S1Y}', '${T_FIVE}'), ('${C6A}', '${A}', '6-A', '6', 'A', '${S1Y}', '${T_SIX}'), ('${C6B}', '${A}', '6-B', '6', 'B', '${S1Y}', null),
      -- 7 is the top class, so 6-A moves up rather than leaving.
      ('${C7A}', '${A}', '7-A', '7', 'A', '${S1Y}', null);
    insert into subjects (subject_id, school_id, name) values ('${MATHS}', '${A}', 'Mathematics'), ('${SCIENCE}', '${A}', 'Science');
    insert into teacher_subjects (school_id, teacher_id, subject_id, class_id) values ('${A}', '${u(21)}', '${MATHS}', '${C6A}');
    insert into students (student_id, school_id, admission_no, name, class_id, roll_no, status) values
      ('${ASHA}', '${A}', 'A-1', 'Asha Madeup', '${C6A}', '1', 'active'), ('${BILAL}', '${A}', 'A-2', 'Bilal Madeup', '${C6A}', '2', 'active'),
      ('${CHIRAG}', '${A}', 'A-3', 'Chirag Madeup', '${C6A}', '10', 'active'), ('${NITIN}', '${A}', 'A-4', 'Nitin Madeup', '${C5A}', '1', 'active'),
      ('${OMAR}', '${A}', 'A-5', 'Omar Madeup', '${C5A}', '2', 'active');
    insert into consent_ledger (school_id, student_id, purpose, granted, verification_method, notice_version)
      select '${A}', s, p::consent_purpose, true, 'school_attested', 'v1' from unnest(array['${ASHA}'::uuid, '${BILAL}', '${CHIRAG}', '${NITIN}', '${OMAR}']) s, unnest(array['core_records', 'operational_communication']) p;
    insert into parents (parent_id, school_id, name, phone, relation) values ('${P_ASHA}', '${A}', 'Asha Parent', '9800000001', 'Mother'), ('${P_NITIN}', '${A}', 'Nitin Parent', '9800000002', 'Father');
    insert into parent_student_map (school_id, parent_id, student_id) values ('${A}', '${P_ASHA}', '${ASHA}'), ('${A}', '${P_NITIN}', '${NITIN}');
    insert into family.accounts (account_id, email) values ('${ACC_ASHA}', 'asha@example.org'), ('${ACC_NITIN}', 'nitin@example.org');
    insert into family.children (child_id, account_id, first_name, class_level, board_id, language, style, state_code) values
      ('${KID_ASHA}', '${ACC_ASHA}', 'Asha', 6, 'CBSE', 'en', 'en', 'IN-HR'), ('${KID_NITIN}', '${ACC_NITIN}', 'Nitin', 5, 'CBSE', 'en', 'en', 'IN-HR');
  `);
  await owner(`insert into grading_schemes (school_id, version, scheme, made_by) values ($1, 1, $2::jsonb, $3)`, [A, JSON.stringify(SCHEME), PRINCIPAL]);

  const made = await as(principal, (c) => makeExam(c, actor(principal), { name: 'Annual', sessionId: S1Y, term: 'Term 1', papers: [{ classId: C6A, subjectId: MATHS, date: '2026-12-01', unitIds: [], maxima: { marks: 50 } }] }));
  examId = (made as { examId: string }).examId;
  paperId = (await owner(`select paper_id from exam_papers where exam_id = $1`, [examId]))[0].paper_id;
  const score = (studentId: string, value: number) => ({ studentId, component: 'marks', kind: 'score', score: value });
  expect(await as(tSix, (c) => saveMarks(c, actor(tSix), paperId, [score(ASHA, 40), score(BILAL, 20), score(CHIRAG, 30)]))).toMatchObject({ ok: true, complete: true });
  expect(await as(principal, (c) => publishClass(c, actor(principal), examId, C6A))).toMatchObject({ ok: true });

  const { issueConnectCode, redeemConnectCode } = await import('@/lib/school-link');
  const { withFamilyContext } = await import('@/lib/auth/db');
  const { setChildLinks } = await import('@/lib/family/school');
  for (const [account, parent, studentId, childId] of [[ACC_ASHA, P_ASHA, ASHA, KID_ASHA], [ACC_NITIN, P_NITIN, NITIN, KID_NITIN]]) {
    const issued = await as(principal, (c) => issueConnectCode(c, { userId: PRINCIPAL, role: 'principal', schoolId: A }, parent));
    const got = await withFamilyContext(claimsOf(account), (c) => redeemConnectCode(c, account, (issued as { code: string }).code));
    links.set(account, got!.linkId);
    await withFamilyContext(claimsOf(account), (c) => setChildLinks(c, account, got!.linkId, [studentId], [{ studentId, childId }]));
  }
}, 120_000);
afterAll(async () => {
  await (await import('@/lib/auth/db')).endPool();
  await db?.stop();
});

describe('after the promotion, last year’s exam keeps its own children', () => {
  beforeAll(async () => {
    expect(await staffView()).toEqual(LAST_YEAR);
    await as(principal, (c) => setOverride(c, actor(principal) as never, { studentId: CHIRAG, decision: 'leave', toSection: null, reason: 'Moved away.' }));
    expect(await as(principal, (c) => promote(c, actor(principal) as never))).toMatchObject({ ok: true });
    // The class row is the same one, with the children who were in 5-A.
    expect((await owner(`select name from students where class_id = $1 and status = 'active' order by name`, [C6A])).map((r: { name: string }) => r.name)).toEqual(['Nitin Madeup', 'Omar Madeup']);
  });

  it('staff see last year’s children, in last year’s roll order, with the same percentages, the one who left too', async () => {
    expect(await staffView()).toEqual(LAST_YEAR);
    expect(await staffView(tSix)).toEqual(LAST_YEAR);
    const names = LAST_YEAR.map((x) => x[0]);
    const screen = (await as(principal, (c) => reportCardsScreen(c, actor(principal), examId, C6A)))!;
    expect(screen.children.map((x) => x.name)).toEqual(names);
    expect(screen.notShown).toBe(0);
    const entry = (await as(principal, (c) => paperEntry(c, actor(principal), paperId)))!;
    expect(entry.children.map((x) => [x.name, x.marks.marks?.score])).toEqual([['Asha Madeup', 40], ['Bilal Madeup', 20], ['Chirag Madeup', 30]]);
    expect((await as(principal, (c) => paperRoster(c, A, { examId, classId: C6A }))).map((x) => x.name)).toEqual(names);
    const keys: string[] = [];
    await as(principal, (c) => queueReportCards(c, { enqueue: async (_db, spec) => void keys.push(spec.payload.studentId as string) }, A, examId, C6A, { publicationId: u(99), version: 1 }));
    expect(keys).toEqual([ASHA, BILAL, CHIRAG]);
    expect(await as(principal, (c) => reportCardFiles(c, actor(principal), examId, C6A))).toMatchObject({ total: 3 });
  });

  it('an old child’s report card and link work; a child of the new class and a child who left are handled', async () => {
    const one = await as(tSix, (c) => reportCards(c, actor(tSix), examId, C6A, ASHA));
    expect(one.ok && one.set.cards.map((x) => x.studentId)).toEqual([ASHA]);
    expect(await as(principal, (c) => reportCards(c, actor(principal), examId, C6A, NITIN))).toEqual({ ok: false, reason: 'not_found' });
    expect(await as(principal, (c) => makeReportLink(c, actor(principal), examId, C6A, NITIN))).toEqual({ ok: false, reason: 'not_found' });
    expect(await as(principal, (c) => makeReportLink(c, actor(principal), examId, C6A, CHIRAG))).toEqual({ ok: false, reason: 'not_found' });
    expect(await as(principal, (c) => makeReportLink(c, actor(principal), examId, C6A, ASHA))).toMatchObject({ ok: true });
    // The checked-answers PDF knows the old child too (this exam has no checked pages), and only the exam's own.
    const pdf = (id: string) => as(principal, (c) => checkedPdfData(c, actor(principal), examId, C6A, id));
    expect(['not_shown', 'no_pages', 'already_sent']).toContain(await pdf(ASHA));
    expect(await pdf(NITIN)).toBe('not_found');
    expect(await pdf(CHIRAG)).toBe('not_found');
    // Nothing is sent to a child who has left.
    const tell = await as(principal, (c) => tellParentsPreview(c, actor(principal), examId, C6A));
    expect(typeof tell === 'string' ? tell : tell.children.map((x) => x.studentId)).toEqual([ASHA, BILAL]);
  });

  it('the parent of a promoted child still sees last year’s result, and never the results of the class the child joined', async () => {
    expect(await familyView(ACC_ASHA, ASHA)).toEqual([['Annual', 80]]);
    expect(await familyView(ACC_NITIN, NITIN)).toEqual([]);
    const { readSchoolToday } = await import('@/lib/school-link');
    expect((await readSchoolToday(claimsOf(ACC_ASHA), links.get(ACC_ASHA)!, ASHA, undefined, { withResults: true }))?.myResults).toBe(true);
    expect((await readSchoolToday(claimsOf(ACC_NITIN), links.get(ACC_NITIN)!, NITIN, undefined, { withResults: true }))?.myResults).toBe(false);
  });

  it('a teacher who does not teach the class gets nothing', async () => {
    expect(await staffView(tFive)).toBeNull();
    expect((await as<{ rows: unknown[] }>(tFive, (c) => c.query(`select * from public.exam_class_roll($1, $2)`, [examId, C6A]))).rows).toEqual([]);
    expect(await as(tFive, (c) => reportCards(c, actor(tFive), examId, C6A, null))).toEqual({ ok: false, reason: 'not_allowed' });
  });

  it('undoing the promotion leaves everything as before', async () => {
    expect(await as(principal, (c) => undoPromotion(c, actor(principal) as never))).toMatchObject({ ok: true });
    expect(await staffView()).toEqual(LAST_YEAR);
    expect(await familyView(ACC_ASHA, ASHA)).toEqual([['Annual', 80]]);
    expect(await familyView(ACC_NITIN, NITIN)).toEqual([]);
  });

  it('an exam made for the new year before the promotion is run lists the class as it is today', async () => {
    const made = await as(principal, (c) => makeExam(c, actor(principal), { name: 'Early test', sessionId: S2Y, term: 'Term 1', papers: [{ classId: C6A, subjectId: MATHS, date: '2027-04-10', unitIds: [], maxima: { marks: 50 } }] }));
    const early = (await owner(`select paper_id from exam_papers where exam_id = $1`, [(made as { examId: string }).examId]))[0].paper_id as string;
    expect((await as(principal, (c) => paperEntry(c, actor(principal), early)))!.children.map((x) => x.name)).toEqual(['Asha Madeup', 'Bilal Madeup', 'Chirag Madeup']);
  });

  it('this year’s exam lists today’s children, a newly added one too; a child who changes section keeps the old mark', async () => {
    expect(await as(principal, (c) => promote(c, actor(principal) as never))).toMatchObject({ ok: true });
    await owner(`insert into students (student_id, school_id, admission_no, name, class_id, roll_no, status) values ($1, $2, 'A-9', 'Lata Madeup', $3, '3', 'active')`, [LATE, A, C6A]);
    await owner(`update students set roll_no = case when student_id = $1 then '1' else '2' end where student_id = any ($2::uuid[])`, [NITIN, [NITIN, OMAR]]);
    const made = await as(principal, (c) => makeExam(c, actor(principal), { name: 'Unit test', sessionId: S2Y, term: 'Term 1', papers: [{ classId: C6A, subjectId: MATHS, date: '2027-05-01', unitIds: [], maxima: { marks: 50 } }] }));
    const next = (made as { examId: string }).examId;
    const nextPaper = (await owner(`select paper_id from exam_papers where exam_id = $1`, [next]))[0].paper_id as string;
    const names = async () => (await as(principal, (c) => paperEntry(c, actor(principal), nextPaper)))!.children.map((x) => x.name);
    expect(await names()).toEqual(['Nitin Madeup', 'Omar Madeup', 'Lata Madeup']);
    await as(principal, (c) => saveMarks(c, actor(principal), nextPaper, [{ studentId: OMAR, component: 'marks', kind: 'score', score: 25 }]));
    await owner(`update students set class_id = $2, roll_no = null where student_id = $1`, [OMAR, C6B]);
    const entry = (await as(principal, (c) => paperEntry(c, actor(principal), nextPaper)))!;
    expect(entry.children.find((x) => x.name === 'Omar Madeup')?.marks.marks?.score).toBe(25);
    expect(entry.children).toHaveLength(3);
    // A child who moved away in the middle of the exam does not hold the class back in a paper they never sat.
    const second = (await owner(`insert into exam_papers (school_id, exam_id, class_id, subject_id, paper_date, components) select school_id, exam_id, class_id, $2, paper_date, components from exam_papers where paper_id = $1 returning paper_id`, [nextPaper, SCIENCE]))[0].paper_id as string;
    const both = [NITIN, LATE].map((studentId) => ({ studentId, component: 'marks', kind: 'score', score: 30 }));
    expect(await as(principal, (c) => saveMarks(c, actor(principal), second, both))).toMatchObject({ ok: true, complete: true });
    expect(await staffView()).toEqual(LAST_YEAR);
  });
});

describe('chapters start fresh each year', () => {
  beforeAll(async () => {
    const unit = (await owner(`insert into syllabus_units (school_id, class_id, subject_id, position, chapter, topic) values ($1, $2, $3, 1, 'Numbers', 'Fractions') returning unit_id`, [A, C6A, MATHS]))[0].unit_id;
    await owner(`insert into syllabus_progress (school_id, teacher_id, class_id, subject_id, topic, status, date, unit_id, note) values ($1, $2, $3, $4, 'Fractions', 'taught', '2026-08-01', $5, 'Done')`, [A, u(21), C6A, MATHS, unit]);
  });
  const ticks = () =>
    as(principal, async (c) => {
      const row = (await coverageTable(c, A, 'principal', '2027-05-01')).rows[0];
      const [unit] = await unitsFor(c, A, [{ class_id: C6A, subject_id: MATHS }]);
      return [row.taught, row.noted, unit.taught];
    });

  it('a lesson of last year does not tick this year’s chapter', async () => {
    // The second promotion above left the new session current.
    expect(await ticks()).toEqual([0, 0, false]);
  });

  it('inside the current session it counts, and a school with no current session counts every lesson', async () => {
    await owner(`update academic_sessions set is_current = false where school_id = $1`, [A]);
    expect(await ticks()).toEqual([1, 1, true]);
    await owner(`update academic_sessions set is_current = true where session_id = $1`, [S1Y]);
    expect(await ticks()).toEqual([1, 1, true]);
  });
});
