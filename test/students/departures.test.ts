import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { getAttendanceRoster, markAttendance } from '@/lib/attendance/attendance';
import { classesOnDay, studentsOnDay } from '@/lib/attendance/day';
import { classCsvRows } from '@/lib/classes/class-csv';
import { openDues } from '@/lib/fees/payments';
import { dueLinesFor, raiseDues } from '@/lib/fees/dues';
import { followUpList } from '@/lib/fees/recovery';
import { addHead, addStructureVersion } from '@/lib/fees/structures';
import { parseStudentSearch, searchStudents } from '@/lib/frameworks/student-search';
import { bringBack, leavingPreview, markLeft } from '@/lib/students/departures';
import { promote, readPromotion, setOverride, undoPromotion } from '@/lib/setup/promotion';
import { indiaDate } from '@/lib/time/india';

// The office marks a child as left, and brings back a child who returns (C700). First the database's own rules.

const A = 'd7000000-0000-4000-8000-000000000001';
const PRINCIPAL = 'd7000000-0000-4000-8000-0000000000a1';
const ADMIN = 'd7000000-0000-4000-8000-0000000000a2';
const TEACHER = 'd7000000-0000-4000-8000-0000000000a3';
const C5 = 'd7000000-0000-4000-8000-0000000000c1';
const sid = (n: number) => `d7000000-0000-4000-8000-0000005000${String(n).padStart(2, '0')}`;
const S = { asha: sid(1), bilal: sid(2), chitra: sid(3) };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
type Who = { role: string; user: string };
const principal: Who = { role: 'principal', user: PRINCIPAL };
const admin: Who = { role: 'school_admin', user: ADMIN };
const teacher: Who = { role: 'teacher', user: TEACHER };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const as = <T>(who: Who, fn: (client: any) => Promise<T>): Promise<T> =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db.pg.transaction(async (tx: any) => {
    await tx.query('set local role app_user');
    await tx.query(`select set_config('app.current_tenant_id', $1, true)`, [A]);
    await tx.query(`select set_config('app.current_role', $1, true)`, [who.role]);
    await tx.query(`select set_config('app.current_user_id', $1, true)`, [who.user]);
    return fn(tx);
  });

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  await db.pg.exec(`
    insert into schools (school_id, name, jurisdiction) values ('${A}', 'School A', 'IN-HR');
    insert into users (user_id, school_id, email, role, display_name) values
      ('${PRINCIPAL}', '${A}', 'p@a.invalid', 'principal', 'Principal A'), ('${ADMIN}', '${A}', 'adm@a.invalid', 'school_admin', 'Admin A'), ('${TEACHER}', '${A}', 't@a.invalid', 'teacher', 'Teacher A');
    insert into classes (class_id, school_id, name) values ('${C5}', '${A}', '5-A');
    insert into students (student_id, school_id, admission_no, name, class_id, roll_no) values
      ('${S.asha}', '${A}', 'A-1', 'Asha', '${C5}', '1'), ('${S.bilal}', '${A}', 'A-2', 'Bilal', '${C5}', '2'), ('${S.chitra}', '${A}', 'A-3', 'Chitra', '${C5}', '3');
    alter table students disable trigger user;
    update students set status = 'active' where student_id <> '${S.chitra}';
    alter table students enable trigger user;`);
}, 120000);
afterAll(async () => { await db?.stop(); });

describe('the database’s own rules', () => {
  const insert = (who: Who, student: string, by = who.user) =>
    as(who, (c) => c.query(`insert into student_departures (school_id, student_id, left_on, reason, from_status, from_class_id, from_roll_no, recorded_by) values ($1, $2, current_date, 'another_school', 'active', $3, '1', $4) returning departure_id`, [A, student, C5, by]));

  it('only the office records a child leaving, in its own name, one open record a child', async () => {
    await expect(insert(teacher, S.asha)).rejects.toThrow(/row-level security/);
    await expect(insert(admin, S.asha, PRINCIPAL)).rejects.toThrow(/row-level security/);
    await insert(admin, S.asha);
    await expect(insert(principal, S.asha)).rejects.toThrow(/student_departures_one_open/);
    expect((await as<{ rows: unknown[] }>(teacher, (c) => c.query(`select * from student_departures`))).rows).toHaveLength(0);
  });

  it('a record is closed once, by the person signed in, and never changed', async () => {
    const id = ((await insert(admin, S.bilal)) as { rows: { departure_id: string }[] }).rows[0].departure_id;
    await expect(as(admin, (c) => c.query(`update student_departures set left_on = '2026-01-01' where departure_id = $1`, [id]))).rejects.toThrow(/never changed/);
    await expect(as(admin, (c) => c.query(`update student_departures set back_at = now(), back_by = $2 where departure_id = $1`, [id, PRINCIPAL]))).rejects.toThrow(/person signed in/);
    await as(principal, (c) => c.query(`update student_departures set back_at = now(), back_by = $2 where departure_id = $1`, [id, PRINCIPAL]));
    await expect(as(principal, (c) => c.query(`update student_departures set back_at = now() where departure_id = $1`, [id]))).rejects.toThrow(/closed once/);
    await insert(principal, S.bilal); // the child leaves again, later
  });
});

describe('the office marks a child as left (C700)', () => {
  const C6 = 'd7000000-0000-4000-8000-0000000000c2';
  const ACCOUNTANT = 'd7000000-0000-4000-8000-0000000000a4';
  const kid = { dev: sid(11), esha: sid(12), farid: sid(13), gita: sid(14), hema: sid(15) };
  const actor = (who: Who) => ({ schoolId: A, userId: who.user, role: who.role as never });
  const accountant: Who = { role: 'accountant', user: ACCOUNTANT };
  let today = '';
  let yesterday = '';
  const day = (back: number) => indiaDate(new Date(Date.now() - back * 86_400_000));
  const one = async (sql: string, params: unknown[] = []) => (await db.pg.query(sql, params)).rows[0];
  const roll = (date: string) => as(principal, (c) => classesOnDay(c, A, date)).then((rows) => rows.find((r) => r.class_id === C6));
  const register = (date: string) => as(principal, (c) => getAttendanceRoster(c, { schoolId: A, classId: C6, date, today })).then((rows) => rows.map((r) => r.name));

  beforeAll(async () => {
    today = indiaDate();
    yesterday = day(1);
    await db.pg.exec(`
      insert into users (user_id, school_id, email, role, display_name) values ('${ACCOUNTANT}', '${A}', 'f@a.invalid', 'accountant', 'Accounts A');
      insert into classes (class_id, school_id, name) values ('${C6}', '${A}', '6-A');
      insert into students (student_id, school_id, admission_no, name, class_id, roll_no, joined_on) values
        ('${kid.dev}', '${A}', 'B-1', 'Dev', '${C6}', '1', null), ('${kid.esha}', '${A}', 'B-2', 'Esha', '${C6}', '2', null),
        ('${kid.farid}', '${A}', 'B-3', 'Farid', '${C6}', '3', '${day(10)}'), ('${kid.gita}', '${A}', 'B-4', 'Gita', '${C6}', '4', null),
        ('${kid.hema}', '${A}', 'B-5', 'Hema', '${C6}', '5', null);
      alter table students disable trigger user;
      update students set status = 'active' where class_id = '${C6}' and student_id <> '${kid.gita}';
      alter table students enable trigger user;
      insert into consent_ledger (school_id, student_id, purpose, granted, verification_method, notice_version)
        select '${A}', '${kid.dev}', p::consent_purpose, true, (enum_range(null::consent_method))[1], 'v1' from unnest(array['core_records', 'operational_communication']) p;
      insert into attendance (school_id, class_id, date, student_id, status, marked_by)
        select '${A}', '${C6}', '${yesterday}', s, 'present', '${PRINCIPAL}' from unnest(array['${kid.dev}', '${kid.esha}']::uuid[]) s;
      insert into fees_ledger (school_id, student_id, amount_minor, due_date)
        values ('${A}', '${kid.dev}', 450000, '${day(5)}');`);
  });

  it('only the office, today or earlier, not before joining, one of six reasons', async () => {
    const mark = (who: Who, over: Partial<{ studentIds: string[]; leftOn: string; reason: string }> = {}) =>
      as(who, (c) => markLeft(c, actor(who), { studentIds: [kid.farid], leftOn: today, reason: 'moved_away', ...over }));
    expect(await mark(teacher)).toEqual({ ok: false, reason: 'not_allowed' });
    expect(await mark(accountant)).toEqual({ ok: false, reason: 'not_allowed' });
    expect(await mark(principal, { leftOn: day(-1) })).toEqual({ ok: false, reason: 'future' });
    expect(await mark(principal, { leftOn: day(11) })).toEqual({ ok: false, reason: 'before_joined' });
    expect(await mark(principal, { reason: 'Moved to Delhi' })).toEqual({ ok: false, reason: 'reason' });
    expect(await mark(principal, { studentIds: [sid(99)] })).toEqual({ ok: false, reason: 'unknown_student' });
    expect((await one(`select status from students where student_id = $1`, [kid.farid])).status).toBe('active');
  });

  it('marks a child left: off the roll and the counts, history and what is owed kept', async () => {
    const before = await roll(yesterday);
    expect(before).toMatchObject({ students: 5, present: 2 });
    expect((await as(principal, (c) => leavingPreview(c, A, [kid.dev])))[0]).toMatchObject({ onRoll: true, owedMinor: 450000, leftOn: null });

    const done = await as(admin, (c) => markLeft(c, actor(admin), { studentIds: [kid.dev], leftOn: today, reason: 'another_school' }));
    expect(done).toEqual({ ok: true, left: [kid.dev], already: [] });
    expect(await one(`select status, left_on::text as left_on, class_id, roll_no from students where student_id = $1`, [kid.dev])).toEqual({ status: 'transferred', left_on: today, class_id: C6, roll_no: '1' });
    expect(await one(`select count(*)::int as n, min(reason) as reason, min(from_roll_no) as roll from student_departures where student_id = $1`, [kid.dev])).toEqual({ n: 1, reason: 'another_school', roll: '1' });
    const audit = await one(`select after_state from audit_log where event_action = 'student.left' and target_id = $1`, [kid.dev]);
    expect(audit.after_state).toEqual({ status: 'transferred', left_on: today, reason: 'another_school' });

    expect(await register(today)).not.toContain('Dev');
    // A teacher's phone that sends the morning's marks after the office did this: the mark is kept.
    await db.pg.transaction(async (tx: { query: (q: string, p?: unknown[]) => Promise<unknown>; rollback: () => Promise<void> }) => {
      const sent = await markAttendance(tx as never, { schoolId: A, classId: C6, date: today, markedBy: PRINCIPAL, entries: [{ studentId: kid.dev, status: 'present' }] });
      expect(sent).toMatchObject({ inserted: [kid.dev], notInClass: [] });
      await tx.rollback();
    });
    expect((await roll(today))!.students).toBe(4); // Dev, whose last day is today, has no mark to keep
    expect(await register(yesterday)).toContain('Dev');
    expect(await roll(yesterday)).toEqual(before);
    expect((await as(principal, (c) => studentsOnDay(c, A, yesterday, 'present'))).map((s) => s.name).sort()).toEqual(['Dev', 'Esha']);
    expect((await as(principal, (c) => classCsvRows(c, A))).find((r) => r[3] === '6-A')![4]).toBe(4);
    expect((await as(principal, (c) => openDues(c, A, kid.dev, 'student'))).map((d) => d.balance_minor)).toEqual([450000]);
    expect((await as(principal, (c) => leavingPreview(c, A, [kid.dev])))[0]).toMatchObject({ onRoll: false, leftOn: today, reason: 'another_school', classId: C6, rollNo: '1', owedMinor: 450000 });

    const again = await as(principal, (c) => markLeft(c, actor(principal), { studentIds: [kid.dev], leftOn: yesterday, reason: 'fees' }));
    expect(again).toEqual({ ok: true, left: [], already: [kid.dev] });
    expect((await one(`select count(*)::int as n from audit_log where event_action = 'student.left' and target_id = $1`, [kid.dev])).n).toBe(1);
  });

  it('a child who left days ago was on the roll until their last day', async () => {
    await as(principal, (c) => markLeft(c, actor(principal), { studentIds: [kid.farid], leftOn: day(3), reason: 'stopped_coming' }));
    expect((await one(`select status from students where student_id = $1`, [kid.farid])).status).toBe('inactive');
    expect(await register(day(3))).toContain('Farid');
    expect(await register(day(2))).not.toContain('Farid');
    expect(await register(day(11))).not.toContain('Farid'); // not yet joined
    // The register of a day they attended can still be saved.
    const saved = await as(principal, (c) => markAttendance(c, { schoolId: A, classId: C6, date: day(4), markedBy: PRINCIPAL, entries: [{ studentId: kid.farid, status: 'present' }] }));
    expect(saved).toMatchObject({ inserted: [kid.farid], notInClass: [] });
    const late = await as(principal, (c) => markAttendance(c, { schoolId: A, classId: C6, date: day(2), markedBy: PRINCIPAL, entries: [{ studentId: kid.farid, status: 'present' }] }));
    expect(late.notInClass).toEqual([kid.farid]);
  });

  it('brought back with a free roll number, or told who has it', async () => {
    await db.pg.exec(`update students set roll_no = '1' where student_id = '${kid.esha}'`);
    const back = (who: Who, studentId: string, rollNo: string) => as(who, (c) => bringBack(c, actor(who), { studentId, classId: C6, rollNo }));
    expect(await back(teacher, kid.dev, '1')).toEqual({ ok: false, reason: 'not_allowed' });
    expect(await back(principal, kid.dev, '1')).toMatchObject({ ok: false, reason: 'roll_taken', clash: 'roll 1 is already Esha in 6-A' });
    expect(await back(principal, kid.dev, '9')).toEqual({ ok: true, status: 'active' }); // consents on record
    expect(await one(`select status, left_on, roll_no from students where student_id = $1`, [kid.dev])).toEqual({ status: 'active', left_on: null, roll_no: '9' });
    expect((await one(`select back_by from student_departures where student_id = $1`, [kid.dev])).back_by).toBe(PRINCIPAL);
    expect(await back(principal, kid.dev, '9')).toEqual({ ok: false, reason: 'not_left' });
    expect(await back(principal, kid.farid, '3')).toEqual({ ok: true, status: 'pending_consent' });
    expect(await register(today)).toEqual(expect.arrayContaining(['Dev', 'Farid']));
    // The days Farid was away are still not his.
    expect(await register(day(1))).not.toContain('Farid');
    expect(await register(day(3))).toContain('Farid');
  });

  it('a child a promotion marked as left comes back too; a promotion leaves a mid-year leaver where they are', async () => {
    await db.pg.exec(`alter table students disable trigger user;
      update students set status = 'inactive', left_on = current_date where student_id = '${kid.hema}';
      alter table students enable trigger user;`);
    expect((await as(principal, (c) => leavingPreview(c, A, [kid.hema])))[0]).toMatchObject({ onRoll: false, reason: null });
    expect(await as(principal, (c) => bringBack(c, actor(principal), { studentId: kid.hema, classId: C6, rollNo: '5' }))).toEqual({ ok: true, status: 'pending_consent' });

    await as(principal, (c) => markLeft(c, actor(principal), { studentIds: [kid.gita], leftOn: today, reason: 'finished' }));
    await db.pg.exec(`insert into academic_sessions (school_id, label, start_date, end_date, is_current) values
      ('${A}', '2026-27', '2026-04-01', '2027-03-31', true), ('${A}', '2027-28', '2027-04-01', '2028-03-31', false)`);
    const plan = await as(principal, (c) => readPromotion(c, A));
    const named = plan.classes.flatMap((k) => k.students.map((s) => s.name));
    expect(named).toContain('Dev');
    expect(named).not.toContain('Gita');
  });

  it('the month they left is still billed, a later one is not, nor a month they were away for; search and Fees follow-up still find them; search and Fees follow-up still find them', async () => {
    await as(principal, (c) => markLeft(c, actor(principal), { studentIds: [kid.dev], leftOn: today, reason: 'fees' }));
    const session = (await one(`select session_id from academic_sessions where school_id = $1 and is_current`, [A])).session_id as string;
    await db.pg.query(`update classes set session_id = $2 where class_id = $1`, [C6, session]);
    const head = await as(accountant, (c) => addHead(c, actor(accountant), { name: 'Tuition', isMandatory: true }));
    if (!head.ok) throw new Error(head.reason);
    await as(accountant, (c) => addStructureVersion(c, actor(accountant), { classId: C6, sessionId: session, effectiveFrom: '2026-04-01', items: [{ headId: head.head.head_id, amountMinor: 100000, frequency: 'monthly' }] }));
    const month = today.slice(0, 7);
    await as(accountant, (c) => raiseDues(c, actor(accountant), { classId: C6, sessionId: session, month, dueDate: `${month}-28` }));
    const billed = (await db.pg.query(`select s.name from fees_ledger l join students s using (student_id) where l.head_id = $1 order by s.name`, [head.head.head_id])).rows.map((r: { name: string }) => r.name);
    expect(billed).toContain('Esha');
    expect(billed).toContain('Dev'); // today is Dev's last day
    const plus = (m: string, n: number) => new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5)) - 1 + n, 1)).toISOString().slice(0, 7);
    const dates = { label: 'x', start_date: '2020-04-01', end_date: '2035-03-31' };
    const owes = async (m: string) => {
      const w = await as(accountant, (c) => dueLinesFor(c, A, { classId: C6, sessionId: session, session: dates, month: m }));
      return w.ok ? w.lines.map((l) => l.studentId) : [];
    };
    expect(await owes(plus(month, 1))).toContain(kid.esha);
    expect(await owes(plus(month, 1))).not.toContain(kid.dev);
    // Esha was away for the two whole months before last month's end.
    await db.pg.query(`insert into student_departures (school_id, student_id, left_on, reason, from_status, recorded_by, back_by, back_at) values ($1, $2, $3, 'other', 'active', $4, $4, $5)`, [A, kid.esha, `${plus(month, -2)}-15`, PRINCIPAL, `${month}-01T12:00:00+05:30`]);
    await db.pg.query(`update fee_structures set effective_from = '2020-04-01' where class_id = $1`, [C6]);
    expect(await owes(plus(month, -2))).toContain(kid.esha);
    expect(await owes(plus(month, -1))).not.toContain(kid.esha);
    expect(await owes(month)).toContain(kid.esha);
    expect((await as(accountant, (c) => followUpList(c, A))).map((r) => r.student_id)).toContain(kid.dev);
    expect((await as(principal, (c) => searchStudents(c, A, parseStudentSearch('Dev', 10)!))).map((r) => JSON.stringify(r)).join()).toContain(kid.dev);
  });

  it('undoing a promotion does not take back a child the office itself marked as left since', async () => {
    const who = actor(principal) as never;
    await db.pg.query(
      `insert into consent_ledger (school_id, student_id, purpose, granted, verification_method, notice_version)
       select school_id, student_id, p::consent_purpose, true, (enum_range(null::consent_method))[1], 'v1' from students, unnest(array['core_records', 'operational_communication']) p where status = 'active'`
    );
    const view = await as(principal, (c) => readPromotion(c, A));
    for (const s of view.classes.flatMap((k) => k.students)) await as(principal, (c) => setOverride(c, who, { studentId: s.studentId, decision: 'leave', toSection: null, reason: 'Made up for the test.' }));
    expect(await as(principal, (c) => promote(c, who))).toMatchObject({ ok: true });
    expect(await as(principal, (c) => bringBack(c, actor(principal), { studentId: kid.dev, classId: C6, rollNo: null }))).toMatchObject({ ok: true });
    expect(await as(principal, (c) => markLeft(c, actor(principal), { studentIds: [kid.dev], leftOn: today, reason: 'moved_away' }))).toMatchObject({ ok: true, left: [kid.dev] });
    expect(await as(principal, (c) => undoPromotion(c, who))).toMatchObject({ ok: true });
    const { rows } = await db.pg.query(`select status::text as status, left_on::text as left_on from students where student_id = any($1::uuid[]) order by student_id = $2 desc`, [[kid.dev, kid.hema], kid.dev]);
    expect(rows).toEqual([{ status: 'inactive', left_on: today }, { status: 'pending_consent', left_on: null }]);
    expect((await as(principal, (c) => leavingPreview(c, A, [kid.dev])))[0]).toMatchObject({ onRoll: false, reason: 'moved_away' });
  });
});
