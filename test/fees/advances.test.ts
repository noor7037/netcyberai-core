import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { advancesOf, giveBackAdvance, undoGiveBack, useAdvances } from '@/lib/fees/advances';
import { correctionsList, decideCorrections, proposeCorrections } from '@/lib/fees/corrections';
import { setStudentFamily } from '@/lib/families/families';
import { raiseDues } from '@/lib/fees/dues';
import { createPaymentLink } from '@/lib/fees/family';
import { collectedBetween, getReceipt, openDues, reconcile, reverseReceipt, takePayment, type TakeInput } from '@/lib/fees/payments';
import { addHead, addStructureVersion } from '@/lib/fees/structures';
import { verifyReport } from '@/lib/payments/upi';
import { indiaDate } from '@/lib/time/india';

// A family may pay ahead (C697). An advance is the part of a receipt that no payment has used yet: nothing else holds a
// balance, so money is counted once, on the day it came. First the database's own rules, then the app's.

const A = 'a7000000-0000-4000-8000-000000000001';
const PRINCIPAL = 'a7000000-0000-4000-8000-0000000000a1';
const ACCOUNTANT = 'a7000000-0000-4000-8000-0000000000a2';
const C5 = 'a7000000-0000-4000-8000-0000000000c1';
const FAMILY = 'a7000000-0000-4000-8000-0000000000d1';
const PARENT = 'a7000000-0000-4000-8000-0000000000e1';
const sid = (n: number) => `a7000000-0000-4000-8000-0000005000${String(n).padStart(2, '0')}`;
const fid = (n: number) => `a7000000-0000-4000-8000-0000006000${String(n).padStart(2, '0')}`;
// Asha and Bilal are one family; the parent on record is Asha's alone. Chitra has no family group.
const S = { asha: sid(1), bilal: sid(2), chitra: sid(3) };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
type Who = { role: string; user: string };
const principal: Who = { role: 'principal', user: PRINCIPAL };
const accountant: Who = { role: 'accountant', user: ACCOUNTANT };
const parent: Who = { role: 'parent', user: PARENT };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const as = <T = any>(who: Who, fn: (client: any) => Promise<T>): Promise<T> =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db.pg.transaction(async (tx: any) => {
    await tx.query('set local role app_user');
    await tx.query(`select set_config('app.current_tenant_id', $1, true)`, [A]);
    await tx.query(`select set_config('app.current_role', $1, true)`, [who.role]);
    await tx.query(`select set_config('app.current_user_id', $1, true)`, [who.user]);
    return fn(tx);
  });
const due = async (n: number, student: string, minor: number) => {
  await db.pg.query(`insert into fees_ledger (fee_id, school_id, student_id, amount_minor, due_date) values ($1, $2, $3, $4, '2026-06-10')`, [fid(n), A, student, minor]);
  return fid(n);
};
let no = 0;
const receipt = async (student: string, minor: number, family: string | null = null, holds = true) =>
  (await as<any>(accountant, (c) => c.query(`insert into receipts (school_id, receipt_no, student_id, family_id, total_minor, method, issued_by, holds_advance) values ($1, $2, $3, $4, $5, 'cash', $6, $7) returning receipt_id`, [A, `R-${++no}`, student, family, minor, ACCOUNTANT, holds]))).rows[0].receipt_id as string;
const pay = (receiptId: string, parts: [string, number][]) =>
  as(accountant, (c) => c.query(`insert into payments (school_id, fee_id, amount_minor, method, receipt_id, received_by) select $1, n.fee_id, n.minor, 'cash', $2, $3 from unnest($4::uuid[], $5::bigint[]) as n(fee_id, minor)`, [A, receiptId, ACCOUNTANT, parts.map((p) => p[0]), parts.map((p) => p[1])]));
const giveBack = (who: Who, receiptId: string, minor: number) =>
  as(who, (c) => c.query(`insert into fee_advance_returns (school_id, receipt_id, amount_minor, how, returned_on, recorded_by) values ($1, $2, $3, 'Cash', current_date, $4) returning return_id`, [A, receiptId, minor, who.user]));
const left = async (receiptId: string) => Number((await as<any>(accountant, (c) => c.query(`select receipt_money_left($1, $2) as m`, [A, receiptId]))).rows[0].m);

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  await db.pg.exec(`
    insert into schools (school_id, name, jurisdiction) values ('${A}', 'School A', 'IN-HR');
    insert into users (user_id, school_id, email, role, display_name) values ('${PRINCIPAL}', '${A}', 'p@a.invalid', 'principal', 'Principal A'), ('${ACCOUNTANT}', '${A}', 'acc@a.invalid', 'accountant', 'Accountant A');
    insert into classes (class_id, school_id, name) values ('${C5}', '${A}', '5-A');
    insert into families (family_id, school_id, family_code, created_by) values ('${FAMILY}', '${A}', 'FAM-1', '${PRINCIPAL}');
    insert into students (student_id, school_id, admission_no, name, class_id, family_id) values
      ('${S.asha}', '${A}', 'A-1', 'Asha', '${C5}', '${FAMILY}'), ('${S.bilal}', '${A}', 'A-2', 'Bilal', '${C5}', '${FAMILY}'), ('${S.chitra}', '${A}', 'A-3', 'Chitra', '${C5}', null);
    insert into parents (parent_id, school_id, name, phone, relation) values ('${PARENT}', '${A}', 'Parent of Asha', '9000000001', 'mother');
    insert into parent_student_map (school_id, parent_id, student_id) values ('${A}', '${PARENT}', '${S.asha}');
    insert into consent_ledger (school_id, student_id, purpose, granted, verification_method, notice_version) values ('${A}', '${S.asha}', 'core_records', true, 'school_attested', 'v1');
    alter table students disable trigger user;
    update students set status = 'active';
    alter table students enable trigger user;`);
}, 120000);
afterAll(async () => { await db?.stop(); });

describe('the database’s own rules', () => {
  it('a receipt never pays more than came in on it, also when several payments are written at once', async () => {
    const r = await receipt(S.chitra, 100000);
    const [a, b, c] = [await due(1, S.chitra, 60000), await due(2, S.chitra, 60000), await due(3, S.chitra, 60000)];
    await expect(pay(r, [[a, 60000], [b, 60000]])).rejects.toThrow(/more than was received/); // each fits alone, together they do not
    expect(await left(r)).toBe(100000);
    await pay(r, [[a, 60000], [b, 40000]]);
    expect(await left(r)).toBe(0);
    await expect(pay(r, [[c, 1]])).rejects.toThrow(/more than was received/);
  });

  it('money given back is money gone: only the office records it, never more than is left, and a wrong entry is undone once', async () => {
    const r = await receipt(S.chitra, 50000);
    await expect(giveBack(accountant, r, 100)).rejects.toThrow(/row-level security/);
    await expect(giveBack(principal, r, 50001)).rejects.toThrow(/more than was received/);
    const id = (await giveBack(principal, r, 30000)).rows[0].return_id as string;
    expect(await left(r)).toBe(20000);
    const reverse = () => as(principal, (c) => c.query(`update receipts set reversed_at = now(), reversed_by = $2, reversal_reason = 'Wrong child' where receipt_id = $1`, [r, PRINCIPAL]));
    await expect(reverse()).rejects.toThrow(/given back/);
    await expect(as(principal, (c) => c.query(`update fee_advance_returns set amount_minor = 1 where return_id = $1`, [id]))).rejects.toThrow(/never changed/);
    const undo = (who: Who) => as(who, (c) => c.query(`update fee_advance_returns set undone_at = now(), undone_by = $2 where return_id = $1 returning return_id`, [id, who.user]));
    expect((await undo(accountant)).rows).toHaveLength(0);
    expect((await undo(principal)).rows).toHaveLength(1);
    expect(await left(r)).toBe(50000);
    await expect(undo(principal)).rejects.toThrow(/undone once/);
    await reverse();
    expect(await left(r)).toBe(0);
    await expect(giveBack(principal, r, 1)).rejects.toThrow(/more than was received/);
  });

  it('a receipt that held an advance stays marked so', async () => {
    const r = await receipt(S.chitra, 1000);
    await expect(as(principal, (c) => c.query(`update receipts set holds_advance = false where receipt_id = $1`, [r]))).rejects.toThrow(/always marked/);
  });

  it('a parent is told the total kept for their own child, also when a brother’s fee used part of it, and nobody else’s', async () => {
    const family = await receipt(S.asha, 90000, FAMILY);
    await receipt(S.asha, 5000);
    await receipt(S.bilal, 7000); // Bilal's own: not for Asha
    const bilals = await due(4, S.bilal, 20000);
    await pay(family, [[bilals, 20000]]);
    const told = async (who: Who, student: string) => Number((await as(who, (c) => c.query(`select family_fee_advance($1) as m`, [student]))).rows[0].m);
    expect(await told(parent, S.asha)).toBe(75000); // 70,000 left for the family, 5,000 of Asha's own
    expect(await told(parent, S.bilal)).toBe(0);
    expect(await told(parent, S.chitra)).toBe(0);
    expect(await told(accountant, S.asha)).toBe(0); // the office reads the receipts themselves
    expect((await as(parent, (c) => c.query(`select * from fee_advance_returns`))).rows).toHaveLength(0);
  });

  it('once no child is in the family any more, a family receipt is kept for the child it was written for', async () => {
    const told = async () => Number((await as<any>(parent, (c) => c.query(`select family_fee_advance($1) as m`, [S.asha]))).rows[0].m);
    const before = await told();
    const family = (student: string, to: string | null) => db.pg.query(`update students set family_id = $2 where student_id = $1`, [student, to]);
    await family(S.asha, null);
    expect(await told()).toBe(5000); // Bilal is still in the family: the rest stays with it
    await family(S.bilal, null);
    expect(await told()).toBe(before);
    await family(S.asha, FAMILY);
    await family(S.bilal, FAMILY);
    expect(await told()).toBe(before);
  });
});

// The app's own rules, on a second school: paying ahead, and everything that moves an advance afterwards.
describe('a family pays ahead (C697)', () => {
  const B = 'a7000000-0000-4000-8000-000000000002';
  const HEAD_B = 'a7000000-0000-4000-8000-0000000000b1';
  const ACC_B = 'a7000000-0000-4000-8000-0000000000b2';
  const CLASS = 'a7000000-0000-4000-8000-0000000000b3';
  const SESSION = 'a7000000-0000-4000-8000-0000000000b4';
  const FAM = 'a7000000-0000-4000-8000-0000000000b5';
  const kid = { asha: sid(11), bilal: sid(12), chitra: sid(13) };
  const office: Who = { role: 'principal', user: HEAD_B };
  const desk: Who = { role: 'accountant', user: ACC_B };
  const inB = <T = any>(who: Who, fn: (client: any) => Promise<T>): Promise<T> =>
    db.pg.transaction(async (tx: any) => {
      await tx.query('set local role app_user');
      await tx.query(`select set_config('app.current_tenant_id', $1, true)`, [B]);
      await tx.query(`select set_config('app.current_role', $1, true)`, [who.role]);
      await tx.query(`select set_config('app.current_user_id', $1, true)`, [who.user]);
      return fn(tx);
    });
  const actor = (who: Who) => ({ schoolId: B, userId: who.user, role: who.role as never });
  const today = indiaDate();
  let head = '';

  const take = (student: string, amountMinor: number, more: Partial<TakeInput> = {}) => inB(desk, (c) => takePayment(c, actor(desk), { studentId: student, scope: 'student', amountMinor, method: 'cash', reference: null, allocations: null, keepAdvance: true, ...more }));
  const taken = async (student: string, amountMinor: number, more: Partial<TakeInput> = {}) => {
    const r = await take(student, amountMinor, more);
    if (!r.ok) throw new Error(r.reason);
    return r;
  };
  const raise = async (month: string) => {
    const r = await inB(desk, (c) => raiseDues(c, actor(desk), { classId: CLASS, sessionId: SESSION, month, dueDate: `${month}-10` }));
    if (!r.ok) throw new Error(r.reason);
    return r;
  };
  const paidOn = async (student: string, month: string) => Number((await db.pg.query(`select coalesce(sum(p.amount_minor), 0) as m from fees_ledger l left join payments p on p.fee_id = l.fee_id where l.student_id = $1 and l.period_key = $2`, [student, month])).rows[0].m);
  const feeOf = async (student: string, month: string) => (await db.pg.query(`select fee_id from fees_ledger where student_id = $1 and period_key = $2`, [student, month])).rows[0].fee_id as string;
  const receiptOf = async (id: string) => (await inB(desk, (c) => getReceipt(c, B, id)))!;
  const lineSum = async (id: string) => (await receiptOf(id)).lines.map((l) => [l.period_key, l.amount_minor]);
  const cardOf = (student: string) => inB(desk, (c) => advancesOf(c, B, student));
  // After every step: the books hold, and every receipt's lines, what was given back and what is kept add up to it.
  const booksHold = async () => {
    expect((await inB(desk, (c) => reconcile(c, B))).problems).toEqual([]);
    for (const row of (await db.pg.query(`select receipt_id, reversed_at from receipts where school_id = $1`, [B])).rows) {
      const r = await receiptOf(row.receipt_id);
      expect(r.lines.reduce((t, l) => t + l.amount_minor, 0) + r.given_back_minor + r.advance_left_minor).toBe(r.total_minor);
      expect(r.advance_left_minor).toBeGreaterThanOrEqual(0);
      if (!row.reversed_at) expect(Number((await inB<any>(desk, (c) => c.query(`select receipt_money_left($1, $2) as m`, [B, row.receipt_id]))).rows[0].m)).toBe(r.advance_left_minor);
    }
  };
  const linkStatus = async (id: string) => (await db.pg.query(`select status from payment_links where link_id = $1`, [id])).rows[0].status as string;
  const collected = () => inB(desk, (c) => collectedBetween(c, B, today, today));

  beforeAll(async () => {
    await db.pg.exec(`
      insert into schools (school_id, name, jurisdiction) values ('${B}', 'School B', 'IN-HR');
      insert into users (user_id, school_id, email, role, display_name) values ('${HEAD_B}', '${B}', 'p@b.invalid', 'principal', 'Principal B'), ('${ACC_B}', '${B}', 'acc@b.invalid', 'accountant', 'Accountant B');
      insert into academic_sessions (session_id, school_id, label, start_date, end_date, is_current) values ('${SESSION}', '${B}', '2026-27', '2026-04-01', '2027-03-31', true);
      insert into classes (class_id, school_id, name) values ('${CLASS}', '${B}', '5-A');
      insert into families (family_id, school_id, family_code, created_by) values ('${FAM}', '${B}', 'FAM-1', '${HEAD_B}');
      insert into students (student_id, school_id, admission_no, name, class_id, family_id) values
        ('${kid.asha}', '${B}', 'B-1', 'Asha', '${CLASS}', '${FAM}'), ('${kid.bilal}', '${B}', 'B-2', 'Bilal', '${CLASS}', '${FAM}'), ('${kid.chitra}', '${B}', 'B-3', 'Chitra', '${CLASS}', null);
      alter table students disable trigger user;
      update students set status = 'active' where school_id = '${B}';
      alter table students enable trigger user;`);
    const made = await inB(desk, (c) => addHead(c, actor(desk), { name: 'Tuition', isMandatory: true }));
    if (!made.ok) throw new Error('head');
    head = made.head.head_id;
    await inB(desk, (c) => addStructureVersion(c, actor(desk), { classId: CLASS, sessionId: SESSION, effectiveFrom: '2026-04-01', items: [{ headId: head, amountMinor: 100000, frequency: 'monthly' }] }));
  });

  let ahead = '';
  it('money paid ahead with nothing owed pays the next two months by itself, and is counted once, on its own day', async () => {
    expect(await take(kid.chitra, 200000, { keepAdvance: false })).toEqual({ ok: false, reason: 'nothing_owed' });
    const ref = 'a7000000-0000-4000-8000-00000000c001';
    const first = await taken(kid.chitra, 200000, { clientRef: ref });
    ahead = first.receiptId;
    expect(first).toMatchObject({ keptMinor: 200000, payments: [], replayed: false });
    expect(await taken(kid.chitra, 200000, { clientRef: ref })).toMatchObject({ receiptId: ahead, replayed: true, keptMinor: 200000 });
    expect((await db.pg.query(`select amount_minor::int as a, applied_minor::int as b from payment_evidence where receipt_id = $1`, [ahead])).rows).toEqual([{ a: 200000, b: 200000 }]);
    expect(await collected()).toMatchObject({ count: 1, minor: 200000 });

    expect(await raise('2026-04')).toMatchObject({ raised: 3, advanceUsedMinor: 100000 });
    expect(await raise('2026-05')).toMatchObject({ raised: 3, advanceUsedMinor: 100000 });
    expect([await paidOn(kid.chitra, '2026-04'), await paidOn(kid.chitra, '2026-05'), await paidOn(kid.asha, '2026-04')]).toEqual([100000, 100000, 0]);
    expect(await raise('2026-05')).toMatchObject({ raised: 0, advanceUsedMinor: 0 });
    expect((await cardOf(kid.chitra)).leftMinor).toBe(0);
    expect(await collected()).toMatchObject({ count: 1, minor: 200000 });
    expect((await db.pg.query(`select after_state->>'usedMinor' as used, after_state->>'children' as children from audit_log where school_id = $1 and event_action = 'fees.advances_used' order by created_at`, [B])).rows).toEqual([{ used: '100000', children: '1' }, { used: '100000', children: '1' }]);
    await booksHold();
  });

  it('more than is owed is refused without the tick; chosen dues keep the rest only when nothing else is owed', async () => {
    const april = await feeOf(kid.asha, '2026-04');
    expect(await take(kid.asha, 300000, { keepAdvance: false })).toEqual({ ok: false, reason: 'more_than_owed' });
    expect(await take(kid.asha, 150000, { allocations: [{ feeId: april, amountMinor: 100000 }] })).toEqual({ ok: false, reason: 'bad_allocation' });
    expect(await take(kid.asha, 250000, { allocations: [{ feeId: april, amountMinor: 100000 }] })).toEqual({ ok: false, reason: 'bad_allocation' });
    expect(await take(kid.asha, 10_000_000_000_000)).toEqual({ ok: false, reason: 'amount' });
  });

  let own = '';
  let family = '';
  it('a child’s own advance never pays a brother’s due; a family’s does', async () => {
    own = (await taken(kid.asha, 300000)).receiptId; // April, May, and 1,000 kept for Asha alone
    expect(await raise('2026-06')).toMatchObject({ advanceUsedMinor: 100000 });
    expect([await paidOn(kid.asha, '2026-06'), await paidOn(kid.bilal, '2026-06'), await paidOn(kid.bilal, '2026-04')]).toEqual([100000, 0, 0]);

    family = (await taken(kid.bilal, 500000, { scope: 'family' })).receiptId; // Bilal's three months, and 2,000 for the family
    expect((await cardOf(kid.asha)).leftMinor).toBe(200000);
    expect(await raise('2026-07')).toMatchObject({ advanceUsedMinor: 200000 });
    expect([await paidOn(kid.asha, '2026-07'), await paidOn(kid.bilal, '2026-07')]).toEqual([100000, 100000]);
    expect((await cardOf(kid.bilal)).leftMinor).toBe(0);
    expect((await lineSum(own)).map((l) => l[0])).toEqual(['2026-04', '2026-05', '2026-06']);
    await booksHold();
  });

  it('reversing a receipt takes back everything it paid, later uses too; its lines still say what it had paid', async () => {
    const before = await lineSum(ahead);
    expect(await inB(office, (c) => reverseReceipt(c, actor(office), ahead, 'Wrong child'))).toEqual({ ok: true, reversed: 2 });
    expect([await paidOn(kid.chitra, '2026-04'), await paidOn(kid.chitra, '2026-05')]).toEqual([0, 0]);
    expect(await lineSum(ahead)).toEqual(before);
    expect((await cardOf(kid.chitra)).leftMinor).toBe(0);
    await booksHold();
  });

  let plain = '';
  it('a correction below what was paid keeps the rest as an advance, which pays the next due', async () => {
    // April, May, June and July are open for Chitra. April is paid in full.
    plain = (await taken(kid.chitra, 100000, { keepAdvance: false })).receiptId;
    const april = await feeOf(kid.chitra, '2026-04');
    const proposed = await inB(desk, (c) => proposeCorrections(c, actor(desk), { reason: 'The fee was typed wrong', items: [{ feeId: april, kind: 'amount', netMinor: 60000 }] }));
    expect(proposed).toMatchObject({ ok: true, applied: false, keptMinor: 40000 });
    expect((await inB(office, (c) => correctionsList(c, B))).waiting).toMatchObject([{ keptMinor: 40000 }]);
    if (!proposed.ok) throw new Error('unreachable');
    expect(await inB(office, (c) => decideCorrections(c, actor(office), { batchId: proposed.batchId, approve: true }))).toEqual({ ok: true, applied: 1, keptMinor: 40000, notApplied: [] });
    expect([await paidOn(kid.chitra, '2026-04'), await paidOn(kid.chitra, '2026-05')]).toEqual([60000, 40000]);
    expect(await lineSum(plain)).toEqual([['2026-04', 60000], ['2026-05', 40000]]);
    await booksHold();

    // May is not owed at all: its 400 goes on to June.
    const may = await feeOf(kid.chitra, '2026-05');
    expect(await inB(office, (c) => proposeCorrections(c, actor(office), { reason: 'Not owed', items: [{ feeId: may, kind: 'cancel' }] }))).toMatchObject({ ok: true, applied: true, keptMinor: 40000 });
    expect([await paidOn(kid.chitra, '2026-05'), await paidOn(kid.chitra, '2026-06')]).toEqual([0, 40000]);
    expect(await lineSum(plain)).toEqual([['2026-04', 60000], ['2026-06', 40000]]);
    await booksHold();

    // Reversed afterwards: the payments the corrections had undone stay out of its lines.
    const two = await lineSum(plain);
    expect(await inB(office, (c) => reverseReceipt(c, actor(office), plain, 'Typed twice'))).toMatchObject({ ok: true, reversed: 2 });
    expect(await lineSum(plain)).toEqual(two);
    expect([await paidOn(kid.chitra, '2026-04'), await paidOn(kid.chitra, '2026-06')]).toEqual([0, 0]);
    await booksHold();
  });

  it('money given back: only the office, never more than is left, once a press; a wrong entry is undone and the money pays again', async () => {
    const owed = (await inB(desk, (c) => openDues(c, B, kid.chitra, 'student'))).reduce((t, d) => t + d.balance_minor, 0);
    const r = (await taken(kid.chitra, owed + 50000)).receiptId;
    const back = (who: Who, amountMinor: number, more: Record<string, unknown> = {}) => inB(who, (c) => giveBackAdvance(c, actor(who), { receiptId: r, amountMinor, how: 'Cash to the mother', returnedOn: today, ...more }));
    expect(await back(desk, 100)).toEqual({ ok: false, reason: 'not_allowed' });
    expect(await back(office, 50001)).toEqual({ ok: false, reason: 'more_than_left' });
    expect(await back(office, 100, { returnedOn: '2020-01-01' })).toEqual({ ok: false, reason: 'date' });
    expect(await back(office, 100, { returnedOn: '2099-01-01' })).toEqual({ ok: false, reason: 'date' });
    expect(await back(office, 100, { how: '  ' })).toEqual({ ok: false, reason: 'how' });
    const given = await back(office, 20000, { seenLeftMinor: 50000 });
    expect(given).toMatchObject({ ok: true, leftMinor: 30000 });
    expect(await back(office, 20000, { seenLeftMinor: 50000 })).toEqual({ ok: false, reason: 'changed' });
    expect(await cardOf(kid.chitra)).toMatchObject({ leftMinor: 30000, returns: [{ amountMinor: 20000, how: 'Cash to the mother' }] });
    expect(await receiptOf(r)).toMatchObject({ given_back_minor: 20000, advance_left_minor: 30000 });
    expect(await inB(office, (c) => reverseReceipt(c, actor(office), r, 'Wrong child'))).toEqual({ ok: false, reason: 'given_back' });
    await booksHold();

    // August is raised: what is still kept pays part of it. Then the give-back turns out to be a mistake.
    expect(await raise('2026-08')).toMatchObject({ advanceUsedMinor: 30000 });
    if (!given.ok) throw new Error('unreachable');
    const undo = (who: Who) => inB(who, (c) => undoGiveBack(c, actor(who), given.returnId));
    expect(await undo(desk)).toEqual({ ok: false, reason: 'not_allowed' });
    expect(await undo(office)).toEqual({ ok: true, usedMinor: 20000 });
    expect(await undo(office)).toEqual({ ok: false, reason: 'already_undone' });
    expect(await paidOn(kid.chitra, '2026-08')).toBe(50000);
    expect((await cardOf(kid.chitra)).returns).toEqual([]);
    const audit = JSON.stringify((await db.pg.query(`select after_state from audit_log where school_id = $1 and event_action like 'fees.advance%'`, [B])).rows);
    expect(audit).not.toContain('mother');
    await booksHold();
  });

  it('a due whose UPI payment the school is still checking is left alone by an advance', async () => {
    // Asha's own receipt is reversed, so April to June are open again; a link for them is paid by UPI and reported.
    expect(await inB(office, (c) => reverseReceipt(c, actor(office), own, 'Wrong child'))).toMatchObject({ ok: true });
    const made = await inB(desk, (c) => createPaymentLink(c, actor(desk), { studentId: kid.asha, amountMinor: null }));
    if (!made.ok) throw new Error(made.reason);
    await db.pg.query(`insert into payment_reports (school_id, link_id, utr, amount_minor) values ($1, $2, '123456789012', $3)`, [B, made.link.linkId, made.link.amountMinor]);
    const linked = (await db.pg.query(`select fee_id from payment_link_lines where link_id = $1`, [made.link.linkId])).rows.map((x: any) => x.fee_id) as string[];
    const paid = async (ids: string[]) => Number((await db.pg.query(`select coalesce(sum(amount_minor), 0) as m from payments where fee_id = any($1::uuid[])`, [ids])).rows[0].m);
    const held = await paid(linked);
    await raise('2026-10'); // after the link: not part of it
    const r = (await inB<any>(desk, (c) => c.query(`insert into receipts (school_id, receipt_no, student_id, family_id, total_minor, method, issued_by, holds_advance) values ($1, 'B-ADV', $2, $3, 100000000, 'cash', $4, true) returning receipt_id`, [B, kid.asha, FAM, ACC_B]))).rows[0].receipt_id as string;
    expect((await inB(desk, (c) => useAdvances(c, actor(desk), [kid.asha, kid.bilal]))).usedMinor).toBeGreaterThanOrEqual(0);
    expect(linked.length).toBeGreaterThan(0);
    expect(await paid(linked)).toBe(held);
    expect((await inB(desk, (c) => openDues(c, B, kid.asha, 'family'))).map((d) => d.fee_id).sort()).toEqual([...linked].sort());
    expect(await inB(desk, (c) => useAdvances(c, actor(desk), [kid.asha, kid.bilal]))).toEqual({ children: 0, usedMinor: 0 });
    expect(await linkStatus(made.link.linkId)).toBe('open');
    // The school looks and does not find it: in that same step the advance pays those too, and the link stops asking.
    const report = (await db.pg.query(`select report_id from payment_reports where link_id = $1`, [made.link.linkId])).rows[0].report_id as string;
    expect(await inB(office, (c) => verifyReport(c, actor(office), report, { action: 'not_found' }))).toEqual({ ok: true, state: 'not_found' });
    expect(await inB(desk, (c) => openDues(c, B, kid.asha, 'family'))).toEqual([]);
    expect(await linkStatus(made.link.linkId)).toBe('cancelled');
    await booksHold();
    expect(await inB(office, (c) => reverseReceipt(c, actor(office), r, 'Typed by mistake'))).toMatchObject({ ok: true });
    await booksHold();
  });

  const owes = async (student: string) => (await inB(desk, (c) => openDues(c, B, student, 'student'))).reduce((t, d) => t + d.balance_minor, 0);

  it('a due that is owed again after a reversal is paid at once from another receipt’s advance', async () => {
    const wrong = (await taken(kid.chitra, await owes(kid.chitra))).receiptId;
    const other = (await taken(kid.chitra, 30000)).receiptId;
    expect((await cardOf(kid.chitra)).leftMinor).toBe(30000);
    expect(await inB(office, (c) => reverseReceipt(c, actor(office), wrong, 'Typed twice'))).toMatchObject({ ok: true });
    expect((await cardOf(kid.chitra)).leftMinor).toBe(0);
    expect((await lineSum(other)).reduce((t, l) => t + Number(l[1]), 0)).toBe(30000);
    await booksHold();
  });

  it('an open payment link is closed when an advance pays a due on it, and only then', async () => {
    await taken(kid.chitra, await owes(kid.chitra));
    await raise('2026-11');
    const made = await inB(desk, (c) => createPaymentLink(c, actor(desk), { studentId: kid.chitra, amountMinor: null }));
    const family = await inB(desk, (c) => createPaymentLink(c, actor(desk), { studentId: kid.asha, amountMinor: null }));
    if (!made.ok || !family.ok) throw new Error('no link');
    // June's fee, not on the link, turns out not to be owed: what was paid for it goes to November, which the link asks for.
    const june = await feeOf(kid.chitra, '2026-06');
    expect(await inB(office, (c) => proposeCorrections(c, actor(office), { reason: 'Not owed', items: [{ feeId: june, kind: 'cancel' }] }))).toMatchObject({ ok: true, keptMinor: 100000 });
    expect(await owes(kid.chitra)).toBe(0);
    expect([await linkStatus(made.link.linkId), await linkStatus(family.link.linkId)]).toEqual(['cancelled', 'open']);
    await booksHold();
  });

  it('a family receipt’s advance follows the children when nobody is left in the family', async () => {
    const r = (await taken(kid.asha, (await owes(kid.asha)) + (await owes(kid.bilal)) + 250000, { scope: 'family' })).receiptId;
    const move = (student: string, to: string | null) => inB(office, (c) => setStudentFamily(c, { schoolId: B, userId: HEAD_B, role: 'principal' }, student, to));
    // Asha alone is moved: the money stays with the family that Bilal is still in.
    expect(await move(kid.asha, null)).toMatchObject({ ok: true });
    expect([(await cardOf(kid.asha)).leftMinor, (await cardOf(kid.bilal)).leftMinor]).toEqual([0, 250000]);
    // Bilal too: it is Asha's, whose name is on the receipt, and pays her next fee; the office can give it back.
    expect(await move(kid.bilal, null)).toMatchObject({ ok: true });
    expect([(await cardOf(kid.asha)).leftMinor, (await cardOf(kid.bilal)).leftMinor]).toEqual([250000, 0]);
    expect(await raise('2026-12')).toMatchObject({ advanceUsedMinor: 100000 });
    expect([await owes(kid.asha), await owes(kid.bilal)]).toEqual([0, 100000]);
    expect(await inB(office, (c) => giveBackAdvance(c, actor(office), { receiptId: r, amountMinor: 50000, how: 'Cash', returnedOn: today }))).toMatchObject({ ok: true, leftMinor: 100000 });
    await booksHold();
    // Back together, it is the family's again.
    expect(await move(kid.asha, FAM)).toMatchObject({ ok: true });
    expect(await move(kid.bilal, FAM)).toMatchObject({ ok: true });
    expect((await cardOf(kid.bilal)).leftMinor).toBe(100000);
  });
});
