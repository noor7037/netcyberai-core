import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { recordParentTap } from '@/lib/family/consent';
import { checkPractice, practiceWeeks, type FamilyPracticeGroup } from '@/lib/family/practice-share';
import { weekFrom, weekOf } from '@/lib/contracts/group-weeks';
import { readWeeks } from '@/lib/improvement/weeks';
import { indiaDate } from '@/lib/time/india';

// Who did their part (C669), on the real schema: the school as app_user, the parent as a guardian and as family_app. The
// school sees a child's days and the parent's tap only after the parent's yes, and never again once it is withdrawn.

const id = (n: string) => `ad000000-0000-4000-8000-0000000000${n}`;
const [A, B, PRINCIPAL, T1, T2, ACCOUNTANT, B_PRINCIPAL, C6, C7, SCI, ART, ASHA, BILAL, CHITRA, P1, P2, ACC, ACC2, KID, KID2, LINK, LINK2, GROUP, CONV] = [
  '01', '02', 'a1', 'a2', 'a3', 'a4', 'a5', 'c1', 'c2', 'd1', 'd2', 'e1', 'e2', 'e3', 'f1', 'f2', '11', '12', '21', '22', '31', '32', '41', '51',
].map(id);
const TODAY = indiaDate();
const plus = (n: number) => new Date(Date.parse(`${TODAY}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
// The group began nine days ago, so today is the third day of its second week.
const START = plus(-9);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Tx = any;
const as = <T>(role: string, user: string, fn: (c: Tx) => Promise<T>, school = A): Promise<T> =>
  db.pg.transaction(async (tx: Tx) => {
    await tx.query('set local role app_user');
    await tx.query(`select set_config('app.current_tenant_id', $1, true), set_config('app.current_role', $2, true), set_config('app.current_user_id', $3, true)`, [school, role, user]);
    return fn(tx);
  });
const asFamily = <T>(account: string, fn: (c: Tx) => Promise<T>, child = ''): Promise<T> =>
  db.pg.transaction(async (tx: Tx) => {
    await tx.query('set local role family_app');
    await tx.query(`select set_config('app.current_account_id', $1, true), set_config('app.current_child_id', $2, true)`, [account, child]);
    return fn(tx);
  });
const weeks = (role = 'principal', user = PRINCIPAL, school = A) => as(role, user, (c) => readWeeks(c, { schoolId: school, userId: user, role: role as never }, GROUP, TODAY), school);
const child = async (name: string, week = 2) => (await weeks()).find((w) => w.week === week)!.children.find((c) => c.name === name)!;
const guardianGroups = (parent: string) => as('parent', parent, async (c) => (await c.query(`select student_id, group_id, subject, starts_on::text, ends_on::text from public.guardian_improvement_groups()`)).rows);
const mine = (): FamilyPracticeGroup[] => [{ childId: KID, studentId: ASHA, groupId: GROUP, subject: 'science', startsOn: START, endsOn: plus(21) }];
const say = (account: string, yes: boolean) => asFamily(account, (c) => recordParentTap(c, account, 'practice_share', yes));

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  const test = JSON.stringify(Array.from({ length: 10 }, (_, n) => ({ q: { en: `Q${n}`, hi: `Q${n}` }, options: [{ en: 'a', hi: 'a' }, { en: 'b', hi: 'b' }], answer: 0 })));
  await db.pg.exec(`
    insert into schools (school_id, name, jurisdiction) values ('${A}', 'School A', 'IN-HR'), ('${B}', 'School B', 'IN-HR');
    insert into users (user_id, school_id, email, role, display_name) values
      ('${PRINCIPAL}', '${A}', 'wp@a.invalid', 'principal', 'Principal A'), ('${T1}', '${A}', 'wt1@a.invalid', 'teacher', 'Teacher One'),
      ('${T2}', '${A}', 'wt2@a.invalid', 'teacher', 'Teacher Two'), ('${ACCOUNTANT}', '${A}', 'wacc@a.invalid', 'accountant', 'Accountant'),
      ('${B_PRINCIPAL}', '${B}', 'wp@b.invalid', 'principal', 'Principal B');
    insert into teachers (teacher_id, school_id, name, user_id) values ('${T1}', '${A}', 'Teacher One', '${T1}');
    insert into classes (class_id, school_id, name, class_teacher_id) values ('${C6}', '${A}', '6-A', '${T1}'), ('${C7}', '${A}', '7-A', '${T2}');
    insert into subjects (subject_id, school_id, name) values ('${SCI}', '${A}', 'Science'), ('${ART}', '${A}', 'Art');
    insert into students (student_id, school_id, admission_no, name, class_id, status) values
      ('${ASHA}', '${A}', 'W-1', 'Asha', '${C6}', 'active'), ('${BILAL}', '${A}', 'W-2', 'Bilal', '${C6}', 'active'), ('${CHITRA}', '${A}', 'W-3', 'Chitra', '${C6}', 'active');
    insert into parents (parent_id, school_id, name, phone, relation) values ('${P1}', '${A}', 'Guardian One', '9800000041', 'Mother'), ('${P2}', '${A}', 'Guardian Two', '9800000042', 'Father');
    insert into parent_student_map (school_id, parent_id, student_id) values ('${A}', '${P1}', '${ASHA}'), ('${A}', '${P2}', '${BILAL}');
    insert into consent_ledger (school_id, student_id, purpose, granted, verification_method, notice_version) values
      ('${A}', '${ASHA}', 'core_records', true, 'school_attested', 'v1'), ('${A}', '${BILAL}', 'core_records', true, 'school_attested', 'v1');
    insert into improvement_groups (group_id, school_id, class_id, subject, book_id, chapters, starts_on, ends_on, target_points, start_test, end_test, created_by)
      values ('${GROUP}', '${A}', '${C6}', 'science', 'a-book', '[{"key": "u.c6.science.x.ch01"}]', '${START}', '${plus(21)}', 15, '${test}', '${test}', '${PRINCIPAL}');
    insert into improvement_members (school_id, group_id, class_id, student_id) select '${A}', '${GROUP}', '${C6}', x from unnest(array['${ASHA}', '${BILAL}', '${CHITRA}']::uuid[]) x;
    insert into syllabus_progress (school_id, teacher_id, class_id, subject_id, topic, status, date) values
      ('${A}', '${T1}', '${C6}', '${SCI}', 'One', 'taught', '${plus(-8)}'), ('${A}', '${T1}', '${C6}', '${SCI}', 'Two', 'partial', '${plus(-7)}'),
      ('${A}', '${T1}', '${C6}', '${SCI}', 'Three', 'taught', '${plus(-1)}'), ('${A}', '${T1}', '${C6}', '${SCI}', 'Four', 'not_taught', '${TODAY}'),
      ('${A}', '${T1}', '${C6}', '${ART}', 'Clay', 'taught', '${plus(-7)}');
    insert into family.accounts (account_id, email) values ('${ACC}', 'w-one@example.org'), ('${ACC2}', 'w-two@example.org');
    insert into family.consents (account_id, purpose, granted, verification_method, notice_version) values ('${ACC}', 'study_core', true, 'parent_tap', 'fam-notice-6'), ('${ACC2}', 'study_core', true, 'parent_tap', 'fam-notice-6');
    insert into family.children (child_id, account_id, first_name, class_level, board_id, language, style, state_code) values
      ('${KID}', '${ACC}', 'Asha', 6, 'CBSE', 'en', 'en', 'IN-HR'), ('${KID2}', '${ACC2}', 'Bilal', 6, 'CBSE', 'en', 'en', 'IN-HR');
    insert into family.school_links (link_id, account_id, school_id, parent_id) values ('${LINK}', '${ACC}', '${A}', '${P1}'), ('${LINK2}', '${ACC2}', '${A}', '${P2}');
    insert into family.child_links (child_id, link_id, account_id, student_id) values ('${KID}', '${LINK}', '${ACC}', '${ASHA}'), ('${KID2}', '${LINK2}', '${ACC2}', '${BILAL}');
    insert into family.attempts (account_id, child_id, subject, topic_key, item_key, kind, answer, correct, answered_on) values
      ('${ACC}', '${KID}', 'science', 'u.c6.science.x.ch01.t01', 'i1', 'practice', 'secret answer', true, '${plus(-9)}'),
      ('${ACC}', '${KID}', 'science', 'u.c6.science.x.ch01.t01', 'i2', 'practice', 'a', true, '${plus(-1)}'),
      ('${ACC}', '${KID}', 'science', 'u.c6.science.x.ch01.t01', 'i3', 'practice', 'a', true, '${plus(-1)}'),
      ('${ACC}', '${KID}', 'science', 'u.c6.science.x.ch01.t01', 'i0', 'practice', 'a', true, '${plus(-12)}'),
      ('${ACC}', '${KID}', 'mathematics', 'u.c6.mathematics.x.ch01.t01', 'i4', 'practice', 'a', true, '${plus(-2)}');
    insert into family.chapter_test_attempts (account_id, child_id, chapter_key, block_id, mcq_total, mcq_correct, submitted_at)
      values ('${ACC}', '${KID}', 'u.c6.science.x.ch01', 'test', 5, 3, '${TODAY}T00:30:00+05:30');
    insert into family.tutor_conversations (conversation_id, account_id, child_id, subject) values ('${CONV}', '${ACC}', '${KID}', 'science');
    insert into family.tutor_messages (conversation_id, account_id, child_id, role, body, created_at) values ('${CONV}', '${ACC}', '${KID}', 'child', 'secret question', '${plus(-2)}T10:00:00+05:30');
  `);
}, 120_000);
afterAll(async () => {
  await db?.stop();
});

describe('the weeks', () => {
  it('are seven days each from the first day, and nothing outside the group’s dates', () => {
    expect([weekOf('2026-12-28', '2027-01-27', '2026-12-28'), weekOf('2026-12-28', '2027-01-27', '2027-01-03'), weekOf('2026-12-28', '2027-01-27', '2027-01-04'), weekOf('2026-12-28', '2027-01-27', '2027-01-27')]).toEqual([1, 1, 2, 5]);
    expect(weekOf('2026-12-28', '2027-01-27', '2026-12-27')).toBeNull();
    expect(weekOf('2026-12-28', '2027-01-27', '2027-01-28')).toBeNull();
    expect(weekFrom('2026-12-28', 2)).toBe('2027-01-04');
  });
});

describe('the school’s view', () => {
  it('counts the days a lesson of this subject was recorded; the newest week comes first', async () => {
    const w = await weeks();
    expect(w.map((x) => [x.week, x.from, x.lessonDays])).toEqual([[2, plus(-2), 1], [1, START, 2]]);
    await db.pg.query(`update subjects set name = 'Pottery' where subject_id = $1`, [SCI]);
    expect((await weeks())[0].lessonDays).toBeNull();
    await db.pg.query(`update subjects set name = 'Science' where subject_id = $1`, [SCI]);
  });

  it('shows nothing of home before the parent’s yes: only connected or not', async () => {
    expect(await child('Asha')).toMatchObject({ home: 'asked', days: 0, checked: false });
    expect(await child('Chitra')).toMatchObject({ home: 'off' });
    expect((await weeks())[0]).toMatchObject({ shared: 0, practised: 0, checked: 0 });
  });

  it('after the yes: days in this subject only, counted once each, and never an answer or a question', async () => {
    await say(ACC, true);
    expect(await child('Asha', 1)).toMatchObject({ home: 'shared', days: 1 });
    expect(await child('Asha', 2)).toMatchObject({ home: 'shared', days: 3, checked: false });
    expect(await child('Bilal')).toMatchObject({ home: 'asked', days: 0 });
    const all = JSON.stringify(await weeks());
    for (const secret of ['secret', ACC, KID, 'Guardian', 'w-one']) expect(all).not.toContain(secret);
  });

  it('only the office and the class’s own teacher: no other teacher, accountant, school or parent, even in the database', async () => {
    expect((await weeks('teacher', T1))[0].shared).toBe(1);
    expect(await weeks('teacher', T2)).toEqual([]);
    expect(await weeks('accountant', ACCOUNTANT)).toEqual([]);
    expect(await weeks('principal', B_PRINCIPAL, B)).toEqual([]);
    const door = (role: string, user: string, school = A) => as(role, user, async (c) => (await c.query(`select * from public.improvement_home_weeks($1)`, [GROUP])).rows, school);
    for (const [r, u, s] of [['teacher', T2, A], ['accountant', ACCOUNTANT, A], ['parent', P1, A], ['principal', B_PRINCIPAL, B]]) expect(await door(r, u, s)).toEqual([]);
    await expect(asFamily(ACC, (c) => c.query(`select * from public.improvement_home_weeks($1)`, [GROUP]))).rejects.toThrow(/permission denied/);
    await expect(as('principal', PRINCIPAL, (c) => c.query(`select * from family.practice_checks`))).rejects.toThrow(/permission denied/);
  });
});

describe('the parent’s part', () => {
  it('a guardian is told only of their own child’s running group', async () => {
    expect(await guardianGroups(P1)).toEqual([{ student_id: ASHA, group_id: GROUP, subject: 'science', starts_on: START, ends_on: plus(21) }]);
    expect((await guardianGroups(P2)).map((g: { student_id: string }) => g.student_id)).toEqual([BILAL]);
    expect(await as('principal', PRINCIPAL, async (c) => (await c.query(`select 1 from public.guardian_improvement_groups()`)).rows)).toEqual([]);
  });

  it('sees the same number of days as the school, and one tap counts for this week only', async () => {
    const card = () => asFamily(ACC, (c) => practiceWeeks(c, ACC, mine(), TODAY));
    expect(await card()).toEqual([{ childId: KID, groupId: GROUP, subject: 'science', week: 2, days: 3, checked: false }]);
    const tap = () => asFamily(ACC, (c) => checkPractice(c, ACC, mine(), KID, GROUP, TODAY));
    expect(await tap()).toBe(true);
    expect(await tap()).toBe(true);
    expect((await card())[0].checked).toBe(true);
    expect((await child('Asha', 2)).checked).toBe(true);
    expect((await child('Asha', 1)).checked).toBe(false);
    expect(await asFamily(ACC, (c) => checkPractice(c, ACC, mine(), KID2, GROUP, TODAY))).toBe(false);
  });

  it('a child’s phone and another family can neither tap nor read it', async () => {
    const put = (account: string, onPhone = '') =>
      asFamily(account, (c) => c.query(`insert into family.practice_checks (account_id, child_id, group_id, week) values ($1, $2, $3, 1)`, [ACC, KID, GROUP]), onPhone);
    await expect(put(ACC, KID)).rejects.toThrow(/row-level security/);
    await expect(put(ACC2)).rejects.toThrow(/row-level security/);
    expect(await asFamily(ACC2, async (c) => (await c.query(`select 1 from family.practice_checks`)).rows)).toEqual([]);
    await expect(asFamily(ACC, (c) => c.query(`update family.practice_checks set week = 1`))).rejects.toThrow(/permission denied/);
  });

  it('withdrawing the yes, or closing the link, hides everything at once, past weeks too', async () => {
    await say(ACC, false);
    expect(await child('Asha', 1)).toMatchObject({ home: 'asked', days: 0, checked: false });
    await say(ACC, true);
    expect((await child('Asha', 2)).days).toBe(3);
    await asFamily(ACC, (c) => recordParentTap(c, ACC, 'study_core', false));
    expect(await child('Asha', 2)).toMatchObject({ home: 'asked', days: 0, checked: false });
    await asFamily(ACC, (c) => recordParentTap(c, ACC, 'study_core', true));
    await db.pg.query(`update family.school_links set revoked_at = now(), revoked_by = 'family' where link_id = $1`, [LINK]);
    expect(await child('Asha', 2)).toMatchObject({ home: 'off', days: 0, checked: false });
  });

  it('a stopped group asks nobody any more', async () => {
    await db.pg.query(`update improvement_groups set stopped_at = now(), stopped_by = $2 where group_id = $1`, [GROUP, PRINCIPAL]);
    expect(await guardianGroups(P2)).toEqual([]);
  });
});
