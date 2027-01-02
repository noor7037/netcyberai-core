import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { decideConcession, proposeConcession } from '@/lib/fees/concessions';
import { checkMonthAgain, correctionsList, decideCorrections, proposeCorrections, type CorrectionItem } from '@/lib/fees/corrections';
import { duesThatDoNotAddUp, raiseDues } from '@/lib/fees/dues';
import { createPaymentLink } from '@/lib/fees/family';
import { reconcile, takePayment } from '@/lib/fees/payments';
import { addHead, addStructureVersion } from '@/lib/fees/structures';

// A wrong fee is put right, with a reason and the principal's approval (C695), on the whole real schema as app_user.

const A = 'c5000000-0000-4000-8000-000000000001';
const B = 'c5000000-0000-4000-8000-000000000002';
const PRINCIPAL = 'c5000000-0000-4000-8000-0000000000a1';
const ADMIN = 'c5000000-0000-4000-8000-0000000000a2';
const ACCOUNTANT = 'c5000000-0000-4000-8000-0000000000a3';
const TEACHER = 'c5000000-0000-4000-8000-0000000000a4';
const PRINCIPAL_B = 'c5000000-0000-4000-8000-0000000000b1';
const C5 = 'c5000000-0000-4000-8000-0000000000c1';
const SESSION = 'c5000000-0000-4000-8000-0000000000e1';
const sid = (n: number) => `c5000000-0000-4000-8000-0000005000${String(n).padStart(2, '0')}`;
const S = { asha: sid(1), bilal: sid(2), chitra: sid(3) };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
type Who = { role: string; user: string; school: string };
const principal: Who = { role: 'principal', user: PRINCIPAL, school: A };
const admin: Who = { role: 'school_admin', user: ADMIN, school: A };
const accountant: Who = { role: 'accountant', user: ACCOUNTANT, school: A };
const teacher: Who = { role: 'teacher', user: TEACHER, school: A };
const parent: Who = { role: 'parent', user: TEACHER, school: A };
const principalB: Who = { role: 'principal', user: PRINCIPAL_B, school: B };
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
let tuition = '';
let transport = '';
const structure = (tuitionMinor: number, transportMinor: number) =>
  as(accountant, (c) => addStructureVersion(c, actor(accountant), { classId: C5, sessionId: SESSION, effectiveFrom: '2026-04-01', items: [{ headId: tuition, amountMinor: tuitionMinor, frequency: 'monthly' }, ...(transportMinor > 0 ? [{ headId: transport, amountMinor: transportMinor, frequency: 'monthly' as const }] : [])] }));
const raise = (month: string) => as(accountant, (c) => raiseDues(c, actor(accountant), { classId: C5, sessionId: SESSION, month, dueDate: `${month}-10` }));
const check = (month: string, who = accountant) => as(who, (c) => checkMonthAgain(c, actor(who), { classId: C5, sessionId: SESSION, month }));
const differences = async (month: string) => {
  const r = await check(month);
  if (!r.ok) throw new Error(r.reason);
  return r.differences;
};
const propose = (who: Who, items: CorrectionItem[], month?: string, reason = 'The fee was set wrong') => as(who, (c) => proposeCorrections(c, actor(who), { reason, items, check: month ? { classId: C5, sessionId: SESSION, month } : undefined }));
const again = async (who: Who, month: string) => propose(who, (await differences(month)).map((d) => ({ feeId: d.feeId, kind: 'recalculate' })), month);
const decide = (who: Who, batchId: string, approve = true) => as(who, (c) => decideCorrections(c, actor(who), { batchId, approve }));
type L = { fee_id: string; name: string; head: string | null; gross: number; concession: number; net: number; status: string; late_fee_for: string | null };
const lines = async (month: string): Promise<L[]> =>
  (await db.pg.query(
    `select l.fee_id, s.name, h.name as head, l.gross_minor::int as gross, l.concession_minor::int as concession, l.amount_minor::int as net, l.status::text as status, l.late_fee_for
       from fees_ledger l join students s on s.student_id = l.student_id left join fee_heads h on h.head_id = l.head_id
      where l.school_id = $1 and (l.period_key = $2 or l.late_fee_for in (select fee_id from fees_ledger where period_key = $2)) order by s.name, h.name nulls last`,
    [A, month]
  )).rows;
const line = async (month: string, name: string, head: string | null) => (await lines(month)).find((l) => l.name === name && l.head === head)!;
const pay = (studentId: string, feeId: string, amountMinor: number) => as(accountant, (c) => takePayment(c, actor(accountant), { studentId, scope: 'student', amountMinor, method: 'cash', reference: null, allocations: [{ feeId, amountMinor }] }));
// A payment with no receipt cannot be kept as an advance, so it still stops a correction below it (C697, advances.test).
const paidWithoutReceipt = (feeId: string, amountMinor: number) => db.pg.query(`insert into payments (school_id, fee_id, amount_minor, method) values ($1, $2, $3, 'cash')`, [A, feeId, amountMinor]);
const lateFee = async (feeId: string, studentId: string) => (await db.pg.query(`insert into fees_ledger (school_id, student_id, gross_minor, concession_minor, amount_minor, due_date, late_fee_for) values ($1, $2, 5000, 0, 5000, '2026-05-01', $3) returning fee_id`, [A, studentId, feeId])).rows[0].fee_id as string;

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  await db.pg.exec(`
    insert into schools (school_id, name, jurisdiction) values ('${A}', 'School A', 'IN-HR'), ('${B}', 'School B', 'IN-DL');
    insert into users (user_id, school_id, email, role, display_name) values
      ('${PRINCIPAL}', '${A}', 'p@a.invalid', 'principal', 'Principal A'), ('${ADMIN}', '${A}', 'ad@a.invalid', 'school_admin', 'Admin A'), ('${ACCOUNTANT}', '${A}', 'acc@a.invalid', 'accountant', 'Accountant A'),
      ('${TEACHER}', '${A}', 't@a.invalid', 'teacher', 'Teacher A'), ('${PRINCIPAL_B}', '${B}', 'p@b.invalid', 'principal', 'Principal B');
    insert into academic_sessions (session_id, school_id, label, start_date, end_date, is_current) values ('${SESSION}', '${A}', '2026-27', '2026-04-01', '2027-03-31', true);
    insert into classes (class_id, school_id, name) values ('${C5}', '${A}', '5-A');
    insert into students (student_id, school_id, admission_no, name, class_id) values ('${S.asha}', '${A}', 'A-1', 'Asha', '${C5}'), ('${S.bilal}', '${A}', 'A-2', 'Bilal', '${C5}'), ('${S.chitra}', '${A}', 'A-3', 'Chitra', '${C5}');
    alter table students disable trigger user; update students set status = 'active'; alter table students enable trigger user;
  `);
  const head = async (name: string) => {
    const r = await as(accountant, (c) => addHead(c, actor(accountant), { name, isMandatory: true }));
    if (!r.ok) throw new Error('head');
    return r.head.head_id;
  };
  tuition = await head('Tuition');
  transport = await head('Transport');
  // April and May are raised from a wrong structure: tuition 2,000 where 1,500 was meant.
  await structure(200000, 120000);
  await raise('2026-04');
  await raise('2026-05');
}, 120_000);
afterAll(async () => {
  await db?.stop();
});

describe('a wrong fee is put right (C695)', () => {
  it('a wrong April structure replaced on the same date: the check shows only what differs, and changes nothing', async () => {
    expect(await differences('2026-04')).toEqual([]);
    expect(await structure(150000, 120000)).toMatchObject({ ok: true, monthsRaised: true });
    const diffs = await differences('2026-04');
    expect(diffs.map((d) => [d.studentName, d.headName, d.kind, d.nowMinor, d.shouldMinor, d.blocked])).toEqual(['Asha', 'Bilal', 'Chitra'].map((n) => [n, 'Tuition', 'recalculate', 200000, 150000, null]));
    expect((await line('2026-04', 'Asha', 'Tuition')).net).toBe(200000);
    expect(await check('2026-04', teacher)).toEqual({ ok: false, reason: 'not_allowed' });
  });

  it('an accountant’s correction changes nothing until the principal approves it; a second one cannot be opened', async () => {
    const proposed = await again(accountant, '2026-04');
    expect(proposed).toMatchObject({ ok: true, applied: false, lines: 3, refused: [] });
    if (!proposed.ok) throw new Error('unreachable');
    expect((await lines('2026-04')).map((l) => l.net)).toEqual([120000, 200000, 120000, 200000, 120000, 200000]);
    expect(await differences('2026-04')).toEqual([]); // an open correction is not offered twice
    const asha = await line('2026-04', 'Asha', 'Tuition');
    expect(await propose(accountant, [{ feeId: asha.fee_id, kind: 'cancel' }])).toMatchObject({ ok: false, reason: 'nothing_to_correct', refused: [{ studentName: 'Asha', reason: 'already_open' }] });
    for (const who of [accountant, teacher, parent]) expect(await decide(who, proposed.batchId)).toEqual({ ok: false, reason: 'not_allowed' });
    expect(await decide(principalB, proposed.batchId)).toEqual({ ok: false, reason: 'not_found' });
    // The database says the same, whatever the code says.
    await expect(as(accountant, (c) => c.query(`update fee_corrections set status = 'approved', decided_by = $1, decided_at = now()`, [ACCOUNTANT]))).rejects.toThrow(/only the principal/);
    for (const who of [teacher, parent, principalB]) expect(await as(who, (c) => c.query(`select 1 from fee_corrections`).then((r: { rows: unknown[] }) => r.rows)), who.role).toEqual([]);
    const list = await as(accountant, (c) => correctionsList(c, A));
    expect(list.waiting).toMatchObject([{ proposedBy: 'Accountant A', reason: 'The fee was set wrong', className: '5-A', lines: 3, changeMinor: -150000, status: 'proposed', groups: [{ headName: 'Tuition', lines: 3, beforeMinor: 200000, afterMinor: 150000 }] }]);

    expect(await decide(principal, proposed.batchId)).toEqual({ ok: true, applied: 3, keptMinor: 0, notApplied: [] });
    expect((await lines('2026-04')).filter((l) => l.head === 'Tuition').map((l) => [l.gross, l.net, l.status])).toEqual(Array(3).fill([150000, 150000, 'overdue']));
    expect(await decide(admin, proposed.batchId)).toEqual({ ok: false, reason: 'already_decided' });
    const done = await as(principal, (c) => correctionsList(c, A));
    expect(done.waiting).toEqual([]);
    expect(done.decided).toMatchObject([{ status: 'approved', decidedBy: 'Principal A', notApplied: 0 }]);
    const audit = (await db.pg.query(`select event_action, after_state from audit_log where school_id = $1 and target_type = 'fee_corrections' order by audit_id`, [A])).rows;
    expect(audit.map((r: { event_action: string }) => r.event_action)).toEqual(['fees.corrections_proposed', 'fees.corrections_applied']);
    expect(JSON.stringify(audit)).not.toMatch(/set wrong|Asha|Accountant/);
    expect(audit[0].after_state).toMatchObject({ batchId: proposed.batchId, lines: 3, netBeforeMinor: 600000, netAfterMinor: 450000 });
  });

  it('nobody changes an amount without an approved correction, not even the principal', async () => {
    for (const who of [principal, accountant]) await expect(as(who, (c) => c.query(`update fees_ledger set amount_minor = 1, gross_minor = 1 where school_id = $1`, [A]))).rejects.toThrow(/approved correction/);
    await expect(as(accountant, (c) => c.query(`delete from fee_corrections`))).rejects.toThrow(/permission denied/);
  });

  it('a principal’s correction applies at once: "not owed" takes the unpaid late fee with it, and the link is closed', async () => {
    const transportDue = await line('2026-04', 'Asha', 'Transport');
    await lateFee(transportDue.fee_id, S.asha);
    const link = await as(accountant, (c) => createPaymentLink(c, actor(accountant), { studentId: S.asha, amountMinor: null }));
    expect(link.ok).toBe(true);
    const r = await propose(principal, [{ feeId: transportDue.fee_id, kind: 'cancel' }]);
    expect(r).toMatchObject({ ok: true, applied: true, lines: 2, refused: [] });
    expect((await lines('2026-04')).filter((l) => l.name === 'Asha').map((l) => [l.head, l.net, l.status])).toEqual([['Transport', 0, 'waived'], ['Tuition', 150000, 'overdue'], [null, 0, 'waived']]);
    expect((await db.pg.query(`select status from payment_links`)).rows).toEqual([{ status: 'cancelled' }]);
    // A due cancelled by hand is left alone by the next check.
    const after = await check('2026-04');
    expect(after).toMatchObject({ ok: true, differences: [], leftAlone: 1 });
  });

  it('the office types what should be paid; less than what is paid is refused; a due changed by hand is left alone', async () => {
    const bilal = await line('2026-05', 'Bilal', 'Tuition');
    await paidWithoutReceipt(bilal.fee_id, 140000);
    const chitra = await line('2026-05', 'Chitra', 'Tuition');
    const r = await propose(principal, [{ feeId: bilal.fee_id, kind: 'amount', netMinor: 100000 }, { feeId: chitra.fee_id, kind: 'amount', netMinor: 110000 }]);
    expect(r).toMatchObject({ ok: true, lines: 1, refused: [{ studentName: 'Bilal', headName: 'Tuition', reason: 'paid_more' }] });
    expect(await line('2026-05', 'Chitra', 'Tuition')).toMatchObject({ gross: 110000, concession: 0, net: 110000 });
    const may = await check('2026-05');
    expect(may.ok && may.differences.map((d) => [d.studentName, d.headName, d.shouldMinor, d.blocked])).toEqual([['Asha', 'Tuition', 150000, null], ['Bilal', 'Tuition', 150000, null]]);
    expect(may.ok && may.leftAlone).toBe(1);
    // Paid exactly the new amount: the due is paid.
    const asha = await line('2026-05', 'Asha', 'Tuition');
    expect(await pay(S.asha, asha.fee_id, 150000)).toMatchObject({ ok: true });
    expect(await again(principal, '2026-05')).toMatchObject({ ok: true, lines: 2 });
    expect(await line('2026-05', 'Asha', 'Tuition')).toMatchObject({ net: 150000, status: 'paid' });
  });

  it('paid meanwhile: that line is rejected on approval and named, the rest are applied', async () => {
    await raise('2026-06');
    const a = await line('2026-06', 'Asha', 'Transport');
    const b = await line('2026-06', 'Bilal', 'Transport');
    const r = await propose(accountant, [{ feeId: a.fee_id, kind: 'cancel' }, { feeId: b.fee_id, kind: 'cancel' }]);
    if (!r.ok) throw new Error('unreachable');
    await paidWithoutReceipt(a.fee_id, 5000);
    expect(await decide(admin, r.batchId)).toMatchObject({ ok: true, applied: 1, notApplied: [{ studentName: 'Asha', reason: 'paid_more' }] });
    expect([(await line('2026-06', 'Asha', 'Transport')).net, (await line('2026-06', 'Bilal', 'Transport')).net]).toEqual([120000, 0]);
    expect((await as(principal, (c) => correctionsList(c, A))).decided[0]).toMatchObject({ status: 'approved', notApplied: 1 });
  });

  it('an approval takes the lock a payment of the same family takes, so neither reads the other half done', async () => {
    const asha = await line('2026-05', 'Asha', 'Tuition');
    const proposed = await propose(accountant, [{ feeId: asha.fee_id, kind: 'amount', netMinor: asha.net + 100 }]);
    if (!proposed.ok) throw new Error(proposed.reason);
    const held = (await db.pg.query(`select hashtext($1)::bigint & 4294967295 as key`, [`pay:${A}:${S.asha}`])).rows[0].key;
    await expect(
      as(principal, async (c) => {
        expect(await decideCorrections(c, actor(principal), { batchId: proposed.batchId, approve: true })).toMatchObject({ ok: true, applied: 1 });
        const locks = (await c.query(`select objid::bigint as key from pg_locks where locktype = 'advisory'`)).rows.map((r: { key: number }) => Number(r.key));
        expect(locks).toContain(Number(held));
        throw new Error('undone');
      })
    ).rejects.toThrow('undone');
    expect(await decide(principal, proposed.batchId, false)).toMatchObject({ ok: true });
  });

  it('a late fee added between the proposal and the approval goes with its due', async () => {
    const chitra = await line('2026-05', 'Chitra', 'Transport');
    const proposed = await propose(accountant, [{ feeId: chitra.fee_id, kind: 'cancel' }]);
    if (!proposed.ok) throw new Error(proposed.reason);
    expect(proposed.lines).toBe(1);
    await lateFee(chitra.fee_id, S.chitra);
    await expect(
      as(principal, async (c) => {
        expect(await decideCorrections(c, actor(principal), { batchId: proposed.batchId, approve: true })).toEqual({ ok: true, applied: 2, keptMinor: 0, notApplied: [] });
        expect((await c.query(`select amount_minor::int as net from fees_ledger where fee_id = $1 or late_fee_for = $1`, [chitra.fee_id])).rows).toEqual([{ net: 0 }, { net: 0 }]);
        throw new Error('undone');
      })
    ).rejects.toThrow('undone');
    await db.pg.query(`delete from fees_ledger where late_fee_for = $1`, [chitra.fee_id]);
    expect(await decide(principal, proposed.batchId, false)).toMatchObject({ ok: true });
  });

  it('a rejected correction changes nothing', async () => {
    const c = await line('2026-06', 'Chitra', 'Transport');
    const r = await propose(accountant, [{ feeId: c.fee_id, kind: 'cancel' }]);
    if (!r.ok) throw new Error('unreachable');
    expect(await decide(principal, r.batchId, false)).toEqual({ ok: true, applied: 0, keptMinor: 0, notApplied: [] });
    expect((await line('2026-06', 'Chitra', 'Transport')).net).toBe(120000);
    expect(await propose(accountant, [{ feeId: c.fee_id, kind: 'cancel' }], undefined, '   ')).toMatchObject({ ok: false, reason: 'reason' });
    expect(await propose(teacher, [{ feeId: c.fee_id, kind: 'cancel' }])).toMatchObject({ ok: false, reason: 'not_allowed' });
    expect(await propose(principalB, [{ feeId: c.fee_id, kind: 'cancel' }])).toMatchObject({ ok: false, refused: [{ reason: 'unknown' }] });
  });

  it('a concession approved late is picked up by the check', async () => {
    await raise('2026-07');
    const p = await as(accountant, (c) => proposeConcession(c, actor(accountant), { studentId: S.bilal, headId: tuition, kind: 'scholarship', percentOff: 10, amountOffMinor: null, reason: 'Merit', validFrom: '2026-07-01', validTo: null }));
    if (!p.ok) throw new Error('unreachable');
    await as(principal, (c) => decideConcession(c, actor(principal), p.concessionId, 'approve', '2026-07-20'));
    expect((await differences('2026-07')).map((d) => [d.studentName, d.nowMinor, d.shouldMinor])).toEqual([['Bilal', 150000, 135000]]);
    expect(await again(principal, '2026-07')).toMatchObject({ ok: true, lines: 1 });
    expect(await line('2026-07', 'Bilal', 'Tuition')).toMatchObject({ gross: 150000, concession: 15000, net: 135000 });
    // Ended later, it stays on the month it held in.
    await as(principal, (c) => decideConcession(c, actor(principal), p.concessionId, 'end', '2026-07-25'));
    expect(await check('2026-07')).toMatchObject({ ok: true, differences: [], leftAlone: 1 });
  });

  it('a head no longer charged shows as not owed; a new one shows as not raised yet', async () => {
    await raise('2026-08');
    await structure(150000, 0);
    const diffs = await differences('2026-08');
    expect(diffs.map((d) => [d.studentName, d.headName, d.kind, d.shouldMinor])).toEqual(['Asha', 'Bilal', 'Chitra'].map((n) => [n, 'Transport', 'cancel', 0]));
    expect(await again(principal, '2026-08')).toMatchObject({ ok: true, lines: 3 });
    expect((await lines('2026-08')).filter((l) => l.head === 'Transport').map((l) => [l.gross, l.net, l.status])).toEqual(Array(3).fill([0, 0, 'waived']));
    // Charged again: the check puts the amount back (a check's own correction is not a hand correction).
    await structure(150000, 90000);
    expect((await differences('2026-08')).map((d) => d.shouldMinor)).toEqual([90000, 90000, 90000]);
    await raise('2026-09');
    await as(accountant, async (c) => {
      const lab = await addHead(c, actor(accountant), { name: 'Lab', isMandatory: true });
      if (!lab.ok) throw new Error('head');
      await addStructureVersion(c, actor(accountant), { classId: C5, sessionId: SESSION, effectiveFrom: '2026-04-01', items: [{ headId: tuition, amountMinor: 150000, frequency: 'monthly' }, { headId: transport, amountMinor: 90000, frequency: 'monthly' }, { headId: lab.head.head_id, amountMinor: 10000, frequency: 'monthly' }] });
    });
    expect(await check('2026-09')).toMatchObject({ ok: true, differences: [], missing: 3 });
    expect(await check('2026-10')).toMatchObject({ ok: true, differences: [], missing: 0 });
  });

  it('a due covered by a UPI payment the family reported is not corrected until the school has looked', async () => {
    const chitra = await line('2026-09', 'Chitra', 'Tuition');
    const link = await as(accountant, (c) => createPaymentLink(c, actor(accountant), { studentId: S.chitra, amountMinor: null }));
    if (!link.ok) throw new Error('link');
    await db.pg.query(`insert into payment_reports (school_id, link_id, utr, amount_minor) values ($1, $2, '123456789012', $3)`, [A, link.link.linkId, link.link.amountMinor]);
    expect(await propose(principal, [{ feeId: chitra.fee_id, kind: 'cancel' }])).toMatchObject({ ok: false, reason: 'nothing_to_correct', refused: [{ studentName: 'Chitra', reason: 'being_checked' }] });
    await structure(140000, 90000);
    expect((await differences('2026-09')).filter((d) => d.studentName === 'Chitra').every((d) => d.blocked === 'being_checked')).toBe(true);
    await db.pg.query(`update payment_reports set status = 'not_found', decided_by = $1, decided_at = now()`, [PRINCIPAL]);
    expect(await propose(principal, [{ feeId: chitra.fee_id, kind: 'cancel' }])).toMatchObject({ ok: true, applied: true });
  });

  it('after all of it the books still add up', async () => {
    expect(await as(accountant, (c) => duesThatDoNotAddUp(c, A))).toEqual([]);
    expect((await as(accountant, (c) => reconcile(c, A))).problems).toEqual([]);
  });
});
