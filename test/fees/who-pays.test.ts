import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { decideConcession, proposeConcession } from '@/lib/fees/concessions';
import { checkMonthAgain } from '@/lib/fees/corrections';
import { duesFor, periodKeysIn, raiseDues, runningPeriodKey } from '@/lib/fees/dues';
import { headUseCounts, setHeadStudents, studentsOnHead } from '@/lib/fees/head-students';
import { addHead, addStructureVersion, setHeadMandatory } from '@/lib/fees/structures';

// A fee is charged only to the children who owe it (C696): the whole real schema as app_user.

const SESSION_DATES = { label: '2026-27', start_date: '2026-04-01', end_date: '2027-03-31' };

describe('the running period', () => {
  it('is the quarter, half or year a month lies in; a "once" head has none', () => {
    expect((['quarterly', 'half_yearly', 'annual', 'monthly', 'one_time'] as const).map((f) => runningPeriodKey(f, '2026-09', SESSION_DATES))).toEqual(['2026-27-Q2', '2026-27-H1', '2026-27', '2026-09', null]);
    expect(runningPeriodKey('quarterly', '2027-03', SESSION_DATES)).toBe('2026-27-Q4');
    expect(runningPeriodKey('annual', '2027-04', SESSION_DATES)).toBeNull();
  });
});

const id = (n: number) => `af000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const A = id(1);
const B = id(2);
const PRINCIPAL = id(11);
const ACCOUNTANT = id(12);
const TEACHER = id(13);
const ADMIN = id(14);
const PRINCIPAL_B = id(15);
const C5 = id(21);
const CB = id(22);
const SESSION = id(31);
const OTHER = id(49); // a child of school B

type Who = { role: string; user: string; school: string };
const principal: Who = { role: 'principal', user: PRINCIPAL, school: A };
const admin: Who = { role: 'school_admin', user: ADMIN, school: A };
const accountant: Who = { role: 'accountant', user: ACCOUNTANT, school: A };
const teacher: Who = { role: 'teacher', user: TEACHER, school: A };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const as = <T>(who: Who, fn: (client: any) => Promise<T>): Promise<T> =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db.pg.transaction(async (tx: any) => {
    await tx.query('set local role app_user');
    await tx.query(`select set_config('app.current_tenant_id', $1, true)`, [who.school]);
    await tx.query(`select set_config('app.current_role', $1, true)`, [who.role]);
    await tx.query(`select set_config('app.current_user_id', $1, true)`, [who.user]);
    return fn(tx);
  });
const actor = (who: Who) => ({ schoolId: who.school, userId: who.user, role: who.role as never });

const head: Record<string, string> = {};
// Each test has its own class, so one test's raised months do not change another's.
let classes = 0;
let children = 0;
async function klass(items: [string, number, 'monthly' | 'quarterly' | 'annual' | 'one_time'][]) {
  const classId = id(100 + ++classes);
  await db.pg.query(`insert into classes (class_id, school_id, name) values ($1, $2, $3)`, [classId, A, `T-${classes}`]);
  const made = await as(accountant, (c) => addStructureVersion(c, actor(accountant), { classId, sessionId: SESSION, effectiveFrom: '2026-04-01', items: items.map(([name, amountMinor, frequency]) => ({ headId: head[name], amountMinor, frequency })) }));
  if (!made.ok) throw new Error(made.reason);
  return classId;
}
async function child(classId: string, name: string, joinedOn: string | null = null) {
  const studentId = id(1000 + ++children);
  await db.pg.query(`insert into students (student_id, school_id, admission_no, name, class_id, joined_on, status) values ($1, $2, $3, $4, $5, $6, 'pending_consent')`, [studentId, A, `W-${children}`, name, classId, joinedOn]);
  return studentId;
}
const raise = (classId: string, month: string) => as(accountant, (c) => raiseDues(c, actor(accountant), { classId, sessionId: SESSION, month, dueDate: `${month}-10` }));
const put = (classId: string, name: string, studentIds: string[], fromMonth: string, who = accountant) => as(who, (c) => setHeadStudents(c, actor(who), { headId: head[name], classId, studentIds, fromMonth }));
const linesOf = async (studentId: string) =>
  (await db.pg.query(`select h.name as head, l.period_key, l.amount_minor::int as net from fees_ledger l join fee_heads h using (head_id) where l.student_id = $1 order by h.name, l.period_key`, [studentId])).rows.map((r: { head: string; period_key: string; net: number }) => `${r.head} ${r.period_key} ${r.net}`);

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  await db.pg.exec(`
    insert into schools (school_id, name, jurisdiction) values ('${A}', 'School A', 'IN-HR'), ('${B}', 'School B', 'IN-DL');
    insert into users (user_id, school_id, email, role, display_name) values
      ('${PRINCIPAL}', '${A}', 'p@a.invalid', 'principal', 'Principal A'), ('${ADMIN}', '${A}', 'ad@a.invalid', 'school_admin', 'Admin A'), ('${ACCOUNTANT}', '${A}', 'acc@a.invalid', 'accountant', 'Accountant A'),
      ('${TEACHER}', '${A}', 't@a.invalid', 'teacher', 'Teacher A'), ('${PRINCIPAL_B}', '${B}', 'p@b.invalid', 'principal', 'Principal B');
    insert into academic_sessions (session_id, school_id, label, start_date, end_date, is_current) values ('${SESSION}', '${A}', '2026-27', '2026-04-01', '2027-03-31', true);
    insert into classes (class_id, school_id, name) values ('${C5}', '${A}', '5-A'), ('${CB}', '${B}', '5-B');
    insert into students (student_id, school_id, admission_no, name, class_id, status) values ('${OTHER}', '${B}', 'B-1', 'Other', '${CB}', 'pending_consent');
  `);
  for (const [name, isMandatory] of [['Tuition', true], ['Transport', false], ['Hostel', false], ['Lab', true], ['Yearly', true], ['Admission', true]] as const) {
    const r = await as(accountant, (c) => addHead(c, actor(accountant), { name, isMandatory }));
    if (!r.ok) throw new Error(r.reason);
    head[name] = r.head.head_id;
  }
}, 120_000);
afterAll(async () => db?.stop());

describe('optional heads', () => {
  it('of two children only the bus child pays; with nobody chosen nobody is charged and the head is named', async () => {
    const k = await klass([['Tuition', 1000, 'monthly'], ['Transport', 800, 'monthly']]);
    const bus = await child(k, 'Bus');
    const walk = await child(k, 'Walk');
    expect(await raise(k, '2026-04')).toMatchObject({ ok: true, raised: 2, optionalHeadsWithNobody: ['Transport'] });
    expect(await put(k, 'Transport', [bus], '2026-05')).toEqual({ ok: true, added: 1, ended: 0, monthRaised: false });
    expect(await raise(k, '2026-05')).toMatchObject({ ok: true, raised: 3, optionalHeadsWithNobody: [] });
    expect(await linesOf(bus)).toEqual(['Transport 2026-05 800', 'Tuition 2026-04 1000', 'Tuition 2026-05 1000']);
    expect(await linesOf(walk)).toEqual(['Tuition 2026-04 1000', 'Tuition 2026-05 1000']);
    expect(await raise(k, '2026-05')).toMatchObject({ raised: 0, alreadyThere: 3 });
    expect((await as(accountant, (c) => headUseCounts(c, A)))[head.Transport]).toBe(1);
  });

  it('an unticked child pays up to the month before; ticking again starts a new row; nothing is rewritten', async () => {
    const k = await klass([['Transport', 800, 'monthly']]);
    const s = await child(k, 'Stops');
    await put(k, 'Transport', [s], '2026-04');
    await raise(k, '2026-04');
    expect(await put(k, 'Transport', [], '2026-06')).toEqual({ ok: true, added: 0, ended: 1, monthRaised: false });
    expect(await raise(k, '2026-05')).toMatchObject({ raised: 1 });
    expect(await raise(k, '2026-06')).toMatchObject({ raised: 0, optionalHeadsWithNobody: ['Transport'] });
    expect(await put(k, 'Transport', [s], '2026-09')).toMatchObject({ ok: true, added: 1 });
    expect(await raise(k, '2026-07')).toMatchObject({ raised: 0 });
    expect(await raise(k, '2026-09')).toMatchObject({ raised: 1 });
    // A start chosen too late is moved earlier.
    expect(await put(k, 'Transport', [s], '2026-08')).toMatchObject({ ok: true, added: 1 });
    expect((await as(accountant, (c) => studentsOnHead(c, A, head.Transport, k)))[0]).toMatchObject({ on: true, from_month: '2026-08' });
    expect((await db.pg.query(`select count(*)::int as n from audit_log where school_id = $1 and event_action = 'fees.head_students_set' and after_state->>'classId' = $2`, [A, k])).rows[0].n).toBe(4);
  });

  it('a child who starts an optional quarterly head in the middle of a quarter pays that quarter, once', async () => {
    const k = await klass([['Hostel', 9000, 'quarterly']]);
    const s = await child(k, 'Late');
    await put(k, 'Hostel', [s], '2026-05');
    expect(await raise(k, '2026-05')).toMatchObject({ ok: true, raised: 1 });
    expect(await raise(k, '2026-05')).toMatchObject({ raised: 0, alreadyThere: 1 });
    expect(await linesOf(s)).toEqual(['Hostel 2026-27-Q1 9000']);
    // The month's list shows the line raised in the middle of the quarter.
    expect((await as(accountant, (c) => duesFor(c, A, k, periodKeysIn('2026-05', SESSION_DATES), { month: '2026-05', session: SESSION_DATES }))).map((l) => l.period_key)).toEqual(['2026-27-Q1']);
  });

  it('only the finance roles choose; another school’s child and a head every child pays are refused', async () => {
    const k = await klass([['Transport', 800, 'monthly']]);
    const s = await child(k, 'Mine');
    expect(await put(k, 'Transport', [s, OTHER], '2026-04')).toEqual({ ok: false, reason: 'unknown_student' });
    expect(await put(k, 'Transport', [s], '2026-04', teacher)).toEqual({ ok: false, reason: 'not_allowed' });
    expect(await put(k, 'Tuition', [s], '2026-04')).toEqual({ ok: false, reason: 'unknown_head' });
    expect(await put(k, 'Transport', [s], 'April')).toEqual({ ok: false, reason: 'month' });
    await expect(as(accountant, (c) => c.query(`insert into fee_head_students (school_id, head_id, student_id, from_month, added_by) values ($1, $2, $3, '2026-04-01', $4)`, [A, head.Transport, OTHER, ACCOUNTANT]))).rejects.toThrow(/foreign key/);
    expect((await db.pg.query(`select 1 from fee_head_students where student_id = any($1::uuid[])`, [[s, OTHER]])).rows).toEqual([]);
  });

  it('the migration keeps the children already charged for an optional head', async () => {
    const k = await klass([['Transport', 800, 'monthly']]);
    const charged = await child(k, 'Charged');
    const covered = await child(k, 'Covered'); // a concession covers the whole fee: the child still uses the bus
    const never = await child(k, 'Never');
    await db.pg.query(`insert into fees_ledger (school_id, student_id, head_id, period_key, gross_minor, concession_minor, amount_minor, due_date) values ($1, $2, $3, '2026-04', 800, 0, 800, '2026-04-10')`, [A, charged, head.Transport]);
    await db.pg.query(`insert into fees_ledger (school_id, student_id, head_id, period_key, gross_minor, concession_minor, amount_minor, due_date) values ($1, $2, $3, '2026-04', 800, 800, 0, '2026-04-10')`, [A, covered, head.Transport]);
    const sql = readFileSync('supabase/migrations/20270102110000_c696_who_pays_what.sql', 'utf8');
    const backfill = sql.slice(sql.indexOf('insert into fee_head_students'), sql.indexOf(';', sql.indexOf('insert into fee_head_students')));
    // Only these children's rows: the other tests' children are on their lists already.
    await db.pg.query(backfill.replace('l.gross_minor > 0', `l.gross_minor > 0 and l.student_id in ('${charged}', '${covered}')`));
    expect(await raise(k, '2026-05')).toMatchObject({ raised: 2 });
    expect(await linesOf(covered)).toEqual(['Transport 2026-04 0', 'Transport 2026-05 800']);
    expect(await linesOf(charged)).toEqual(['Transport 2026-04 800', 'Transport 2026-05 800']);
    expect(await linesOf(never)).toEqual([]);
  });
});

describe('choosing who pays (review of C696)', () => {
  it('a one-time optional fee is charged to an old child once, in the month they are put on it', async () => {
    const r = await as(accountant, (c) => addHead(c, actor(accountant), { name: 'Hostel deposit', isMandatory: false }));
    if (!r.ok) throw new Error(r.reason);
    head['Hostel deposit'] = r.head.head_id;
    const k = await klass([['Hostel deposit', 20000, 'one_time'], ['Tuition', 1000, 'monthly']]);
    const old = await child(k, 'Old boarder');
    await child(k, 'New day child', '2026-07-01');
    await put(k, 'Hostel deposit', [old], '2026-07');
    for (const m of ['2026-06', '2026-07', '2026-07', '2026-08']) await raise(k, m);
    expect((await linesOf(old)).filter((l: string) => l.startsWith('Hostel'))).toEqual(['Hostel deposit once 20000']);
    expect((await db.pg.query(`select count(*)::int as n from fees_ledger where head_id = $1`, [r.head.head_id])).rows[0].n).toBe(1);
  });

  it('a change from a month already raised says so; the month raised again then charges it', async () => {
    const k = await klass([['Tuition', 1000, 'monthly'], ['Hostel', 9000, 'quarterly']]);
    const s = await child(k, 'Mid-month');
    expect(await put(k, 'Hostel', [], '2026-05')).toMatchObject({ monthRaised: false });
    await raise(k, '2026-05');
    expect(await put(k, 'Hostel', [s], '2026-05')).toEqual({ ok: true, added: 1, ended: 0, monthRaised: true });
    expect(await put(k, 'Hostel', [s], '2026-05')).toMatchObject({ added: 0, monthRaised: false });
    expect(await raise(k, '2026-05')).toMatchObject({ raised: 1 });
    expect(await put(k, 'Hostel', [], '2026-08')).toEqual({ ok: true, added: 0, ended: 1, monthRaised: false });
  });

  it('a fee every child paid, made optional, keeps the children already charged for it', async () => {
    const r = await as(accountant, (c) => addHead(c, actor(accountant), { name: 'Bus', isMandatory: true }));
    if (!r.ok) throw new Error(r.reason);
    head.Bus = r.head.head_id;
    const k = await klass([['Bus', 700, 'monthly']]);
    const s = await child(k, 'Rider');
    await raise(k, '2026-05');
    const late = await child(k, 'Came after');
    for (const on of [false, true, false]) expect((await as(accountant, (c) => setHeadMandatory(c, actor(accountant), head.Bus, on))).ok).toBe(true);
    expect((await as(accountant, (c) => studentsOnHead(c, A, head.Bus, k))).map((x) => [x.student_id, x.on, x.from_month])).toEqual([[late, false, null], [s, true, '2026-05']]);
    expect(await raise(k, '2026-06')).toMatchObject({ raised: 1 });
    expect(await as(accountant, (c) => checkMonthAgain(c, actor(accountant), { classId: k, sessionId: SESSION, month: '2026-05' }))).toMatchObject({ differences: [] });
  });
});

describe('the joining date', () => {
  it('a child who joined in September owes nothing for April to August, but the running quarter and the year’s fee once', async () => {
    const k = await klass([['Tuition', 1000, 'monthly'], ['Lab', 300, 'quarterly'], ['Yearly', 500, 'annual']]);
    const s = await child(k, 'Autumn', '2026-09-15');
    for (const m of ['2026-04', '2026-07', '2026-08']) expect(await raise(k, m), m).toMatchObject({ ok: true, raised: 0 });
    expect(await raise(k, '2026-09')).toMatchObject({ raised: 3 });
    expect(await raise(k, '2026-10')).toMatchObject({ raised: 2 });
    expect(await raise(k, '2026-09')).toMatchObject({ raised: 0 });
    expect(await linesOf(s)).toEqual(['Lab 2026-27-Q2 300', 'Lab 2026-27-Q3 300', 'Tuition 2026-09 1000', 'Tuition 2026-10 1000', 'Yearly 2026-27 500']);
  });

  it('an old child never gets the admission fee; a new one gets it once, even when the class is raised again', async () => {
    const k = await klass([['Admission', 5000, 'one_time'], ['Tuition', 1000, 'monthly']]);
    const old = await child(k, 'Old');
    const spring = await child(k, 'Spring', '2026-02-10'); // before the session: charged in April
    const longAgo = await child(k, 'LongAgo', '2025-09-30'); // more than six months before it
    const june = await child(k, 'June', '2026-06-01');
    for (const m of ['2026-04', '2026-05', '2026-06', '2026-06', '2026-07']) await raise(k, m);
    const admissions = async (s: string) => (await linesOf(s)).filter((l: string) => l.startsWith('Admission'));
    expect(await admissions(old)).toEqual([]);
    expect(await admissions(longAgo)).toEqual([]);
    expect(await admissions(spring)).toEqual(['Admission once 5000']);
    expect(await admissions(june)).toEqual(['Admission once 5000']);
  });

  it('only the principal and the school admin set or clear it', async () => {
    const k = await klass([['Tuition', 1000, 'monthly']]);
    const s = await child(k, 'Dated', '2026-04-01');
    // The accountant sees no waiting child's record, so the child is made active first.
    await db.pg.exec(`alter table students disable trigger user; update students set status = 'active' where student_id = '${s}'; alter table students enable trigger user;`);
    await expect(as(accountant, (c) => c.query(`update students set joined_on = '2026-05-01' where student_id = $1`, [s]))).rejects.toThrow(/joining date|permission|row-level/);
    for (const who of [principal, admin]) await as(who, (c) => c.query(`update students set joined_on = '2026-05-01' where student_id = $1`, [s]));
    await as(principal, (c) => c.query(`update students set joined_on = null where student_id = $1`, [s]));
    expect((await db.pg.query(`select joined_on from students where student_id = $1`, [s])).rows[0].joined_on).toBeNull();
  });
});

describe('concessions', () => {
  it('one given on 5 July works for July', async () => {
    const k = await klass([['Tuition', 1000, 'monthly']]);
    const s = await child(k, 'Helped');
    const made = await as(accountant, (c) => proposeConcession(c, actor(accountant), { studentId: s, headId: null, kind: 'hardship', percentOff: 10, amountOffMinor: null, reason: 'Help', validFrom: '2026-07-05', validTo: null }));
    if (!made.ok) throw new Error(made.reason);
    expect(made.monthRaised).toBe(false);
    await as(principal, (c) => decideConcession(c, actor(principal), made.concessionId, 'approve', '2026-07-05'));
    await raise(k, '2026-06');
    await raise(k, '2026-07');
    expect(await linesOf(s)).toEqual(['Tuition 2026-06 1000', 'Tuition 2026-07 900']);
    const again = await as(accountant, (c) => proposeConcession(c, actor(accountant), { studentId: s, headId: null, kind: 'hardship', percentOff: 10, amountOffMinor: null, reason: 'Help', validFrom: '2026-07-01', validTo: null }));
    expect(again).toMatchObject({ ok: true, monthRaised: true });
  });
});

describe('one concession taking over from another inside a month', () => {
  it('only the one that held on the first counts that month, and the new one from the next', async () => {
    const k = await klass([['Tuition', 1000, 'monthly']]);
    const s = await child(k, 'Handover');
    for (const [percentOff, validFrom, validTo] of [[50, '2026-07-01', '2026-07-15'], [40, '2026-07-16', null]] as const) {
      const made = await as(accountant, (c) => proposeConcession(c, actor(accountant), { studentId: s, headId: null, kind: 'hardship', percentOff, amountOffMinor: null, reason: 'Help', validFrom, validTo }));
      if (!made.ok) throw new Error(made.reason);
      await as(principal, (c) => decideConcession(c, actor(principal), made.concessionId, 'approve', validFrom));
    }
    await raise(k, '2026-07');
    await raise(k, '2026-08');
    expect(await linesOf(s)).toEqual(['Tuition 2026-07 500', 'Tuition 2026-08 600']);
  });
});

describe('checking a raised month again (C695) by these rules', () => {
  const check = (classId: string, month: string) => as(accountant, (c) => checkMonthAgain(c, actor(accountant), { classId, sessionId: SESSION, month }));
  const found = async (classId: string, month: string) => {
    const r = await check(classId, month);
    if (!r.ok) throw new Error(r.reason);
    return { differences: r.differences.map((d) => `${d.studentName} ${d.headName} ${d.periodKey} ${d.kind} ${d.nowMinor}>${d.shouldMinor}`), leftAlone: r.leftAlone, missing: r.missing };
  };
  const NOTHING_WRONG = { differences: [], leftAlone: 0, missing: 0 };

  it('a quarter that began for a child in May is right in May and is not called wrong in April', async () => {
    const k = await klass([['Tuition', 1000, 'monthly'], ['Hostel', 9000, 'quarterly'], ['Lab', 300, 'quarterly']]);
    const s = await child(k, 'Boarder');
    await child(k, 'New', '2026-05-04');
    await put(k, 'Hostel', [s], '2026-05');
    for (const m of ['2026-04', '2026-05']) await raise(k, m);
    for (const m of ['2026-04', '2026-05', '2026-06']) expect((await found(k, m)).differences, m).toEqual([]);
    expect(await found(k, '2026-04')).toEqual(NOTHING_WRONG);
    expect(await found(k, '2026-05')).toEqual(NOTHING_WRONG);
    // The start moved a month earlier: still one quarter, still right.
    await put(k, 'Hostel', [s], '2026-04');
    for (const m of ['2026-04', '2026-05']) expect(await found(k, m), m).toEqual(NOTHING_WRONG);
  });

  it('a quarter charged to a child chosen by mistake is shown and found wrong in the month it was raised', async () => {
    const k = await klass([['Tuition', 1000, 'monthly'], ['Hostel', 9000, 'quarterly']]);
    const s = await child(k, 'Mistake');
    await put(k, 'Hostel', [s], '2026-05');
    await raise(k, '2026-05');
    await put(k, 'Hostel', [], '2026-05');
    expect((await as(accountant, (c) => duesFor(c, A, k, periodKeysIn('2026-05', SESSION_DATES), { month: '2026-05', session: SESSION_DATES }))).map((l) => l.period_key).sort()).toEqual(['2026-05', '2026-27-Q1']);
    expect(await found(k, '2026-05')).toEqual({ differences: ['Mistake Hostel 2026-27-Q1 cancel 9000>0'], leftAlone: 0, missing: 0 });
    expect(await found(k, '2026-06')).toEqual(NOTHING_WRONG);
  });

  it('a wrong amount on a quarter raised in the middle of it is found in the month it was raised', async () => {
    const k = await klass([['Tuition', 1000, 'monthly'], ['Hostel', 9000, 'quarterly']]);
    const s = await child(k, 'Half');
    await put(k, 'Hostel', [s], '2026-05');
    await raise(k, '2026-05');
    await as(accountant, (c) => addStructureVersion(c, actor(accountant), { classId: k, sessionId: SESSION, effectiveFrom: '2026-04-01', items: [{ headId: head.Tuition, amountMinor: 1000, frequency: 'monthly' }, { headId: head.Hostel, amountMinor: 8000, frequency: 'quarterly' }] }));
    expect(await found(k, '2026-05')).toEqual({ differences: ['Half Hostel 2026-27-Q1 recalculate 9000>8000'], leftAlone: 0, missing: 0 });
  });

  it('an admission fee raised in June is not called wrong in April; one of a child with no joining date is left alone', async () => {
    const k = await klass([['Tuition', 1000, 'monthly'], ['Admission', 5000, 'one_time']]);
    await child(k, 'June', '2026-06-10');
    const old = await child(k, 'Old');
    for (const m of ['2026-04', '2026-06']) await raise(k, m);
    expect(await found(k, '2026-04')).toEqual(NOTHING_WRONG);
    expect(await found(k, '2026-06')).toEqual(NOTHING_WRONG);
    await db.pg.query(`insert into fees_ledger (school_id, student_id, head_id, period_key, structure_id, gross_minor, concession_minor, amount_minor, due_date) select $1, $2, $3, 'once', structure_id, 5000, 0, 5000, '2026-04-10' from fee_structures where class_id = $4`, [A, old, head.Admission, k]);
    expect(await found(k, '2026-04')).toEqual({ differences: [], leftAlone: 1, missing: 0 });
  });

  it('a concession given inside the month and ended later stays on that month’s dues', async () => {
    const k = await klass([['Tuition', 1000, 'monthly']]);
    const s = await child(k, 'Once helped');
    const made = await as(accountant, (c) => proposeConcession(c, actor(accountant), { studentId: s, headId: null, kind: 'hardship', percentOff: 10, amountOffMinor: null, reason: 'Help', validFrom: '2026-07-05', validTo: null }));
    if (!made.ok) throw new Error(made.reason);
    await as(principal, (c) => decideConcession(c, actor(principal), made.concessionId, 'approve', '2026-07-05'));
    await raise(k, '2026-07');
    expect(await found(k, '2026-07')).toEqual(NOTHING_WRONG);
    await as(principal, (c) => decideConcession(c, actor(principal), made.concessionId, 'end', '2026-09-02'));
    expect(await found(k, '2026-07')).toEqual({ differences: [], leftAlone: 1, missing: 0 });
  });
});
