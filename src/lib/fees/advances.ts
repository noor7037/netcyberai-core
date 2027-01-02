import type { PoolClient } from 'pg';
import { writeAuditLog } from '@/lib/audit/log';
import type { StaffRole } from '@/lib/auth/types';
import { indiaDate, isIsoDate } from '@/lib/time/india';
import { MAX_MINOR } from './money';
import { beingCheckedSql } from './overdue';
import { FINANCE } from './structures';

// A family may pay ahead (C697). An advance is the part of a receipt that no payment has used yet
// (receipt_money_left): nothing else holds a balance. The money is counted on the day its receipt was written; using it
// later only adds payments to that same receipt. A family's receipt serves every child of that family, a receipt of one
// child serves that child alone. When no child is in the family any more (they were moved or taken out of it), its
// receipt serves the child it was written for, so that no money is ever kept where nobody sees it.
//
// Everything that moves an advance takes the payer's lock first, the one every payment takes (takePayment).

const OFFICE: readonly string[] = ['principal', 'school_admin'];
type Actor = { schoolId: string; userId: string; role: StaffRole };

const FAMILY_EMPTY = `not exists (select 1 from fee_billing_students() fs where fs.school_id = r.school_id and fs.family_id = r.family_id)`;
// The receipt `r` may pay for the child `st`. family_fee_advance() in the database says the same for a parent.
const SERVES = `(r.family_id = st.family_id or (r.student_id = st.student_id and (r.family_id is null or ${FAMILY_EMPTY})))`;
const HOLDING = `from fee_billing_students() st
  join receipts r on r.school_id = st.school_id and r.holds_advance and r.reversed_at is null and ${SERVES}`;

// The locks of these children's payers, several in the order of the key, so that two never wait in a circle.
async function lockPayers(db: PoolClient, schoolId: string, studentIds: readonly string[]): Promise<void> {
  await db.query(
    `select pg_advisory_xact_lock(x.key)
       from (select distinct hashtext('pay:' || st.school_id || ':' || coalesce(st.family_id, st.student_id)) as key
               from fee_billing_students() st where st.school_id = $1 and st.student_id = any($2::uuid[]) order by 1) x`,
    [schoolId, studentIds]
  );
}

// The lock of whoever a receipt's money belongs to. False when there is no such receipt.
export async function lockReceiptPayer(db: PoolClient, schoolId: string, receiptId: string): Promise<boolean> {
  const { rows } = await db.query(
    `select pg_advisory_xact_lock(hashtext('pay:' || r.school_id || ':' || coalesce(case when ${FAMILY_EMPTY} then null else r.family_id end, st.family_id, r.student_id)))
       from receipts r join fee_billing_students() st on st.school_id = r.school_id and st.student_id = r.student_id
      where r.school_id = $1 and r.receipt_id = $2`,
    [schoolId, receiptId]
  );
  return rows.length > 0;
}

const moneyLeft = async (db: PoolClient, schoolId: string, receiptId: string): Promise<number> => Number((await db.query(`select receipt_money_left($1, $2) as minor`, [schoolId, receiptId])).rows[0].minor);

export type Advance = { leftMinor: number; receipts: { receiptId: string; receiptNo: string; date: string; leftMinor: number }[]; returns: { returnId: string; receiptId: string; receiptNo: string; amountMinor: number; how: string; returnedOn: string }[] };

// What is kept for a child (oldest receipt first), and what was given back of it.
export async function advancesOf(db: PoolClient, schoolId: string, studentId: string): Promise<Advance> {
  const receipts = ((await db.query(
    `select r.receipt_id, r.receipt_no, (r.issued_at at time zone 'Asia/Kolkata')::date::text as date, receipt_money_left(r.school_id, r.receipt_id) as minor
       ${HOLDING} where st.school_id = $1 and st.student_id = $2 order by r.issued_at, r.receipt_id`,
    [schoolId, studentId]
  )).rows as { receipt_id: string; receipt_no: string; date: string; minor: string }[])
    .map((r) => ({ receiptId: r.receipt_id, receiptNo: r.receipt_no, date: r.date, leftMinor: Number(r.minor) }))
    .filter((r) => r.leftMinor > 0);
  const returns = ((await db.query(
    `select b.return_id, r.receipt_id, r.receipt_no, b.amount_minor, b.how, b.returned_on::text as returned_on
       ${HOLDING} join fee_advance_returns b on b.school_id = r.school_id and b.receipt_id = r.receipt_id and b.undone_at is null
      where st.school_id = $1 and st.student_id = $2 order by b.recorded_at, b.return_id`,
    [schoolId, studentId]
  )).rows as Record<string, unknown>[]).map((r) => ({ returnId: r.return_id as string, receiptId: r.receipt_id as string, receiptNo: r.receipt_no as string, amountMinor: Number(r.amount_minor), how: r.how as string, returnedOn: r.returned_on as string }));
  return { leftMinor: receipts.reduce((t, r) => t + r.leftMinor, 0), receipts, returns };
}

export type Used = { children: number; usedMinor: number };

// Pay these children's open dues from what is kept for them, oldest due first, from the oldest receipt first. A due
// whose UPI payment the school is still checking is left alone. An open payment link for a due paid here is closed: it
// would ask the family for that money again. Run twice, the second run finds nothing to do.
export async function useAdvances(db: PoolClient, actor: Actor, studentIds: readonly string[]): Promise<Used> {
  const none: Used = { children: 0, usedMinor: 0 };
  if (!FINANCE.includes(actor.role) || studentIds.length === 0) return none;
  const { schoolId } = actor;
  // Most schools have no advance at all: then nothing else runs, and nothing is locked.
  const with_ = ((await db.query(
    `select distinct st.student_id ${HOLDING} where st.school_id = $1 and st.student_id = any($2::uuid[]) and receipt_money_left(r.school_id, r.receipt_id) > 0`,
    [schoolId, studentIds]
  )).rows as { student_id: string }[]).map((r) => r.student_id);
  if (with_.length === 0) return none;
  await lockPayers(db, schoolId, with_);
  const receipts = (await db.query(
    `select r.receipt_id, r.student_id, case when ${FAMILY_EMPTY} then null else r.family_id end as family_id, r.method from receipts r
      where r.school_id = $1 and r.holds_advance and r.reversed_at is null
        and exists (select 1 from fee_billing_students() st where st.school_id = r.school_id and st.student_id = any($2::uuid[]) and ${SERVES})
      order by r.issued_at, r.receipt_id for update of r`,
    [schoolId, with_]
  )).rows as { receipt_id: string; student_id: string; family_id: string | null; method: string }[];
  const dues = ((await db.query(
    `select l.fee_id, l.student_id, st.family_id, l.amount_minor - coalesce((select sum(p.amount_minor) from payments p where p.fee_id = l.fee_id), 0) as balance
       from fees_ledger l join fee_billing_students() st on st.school_id = l.school_id and st.student_id = l.student_id
      where l.school_id = $1 and l.student_id = any($2::uuid[]) and not ${beingCheckedSql('l')}
      order by l.due_date, l.created_at, l.fee_id`,
    [schoolId, with_]
  )).rows as { fee_id: string; student_id: string; family_id: string | null; balance: string }[]).map((d) => ({ ...d, left: Number(d.balance) }));
  const children = new Set<string>();
  const paidDues = new Set<string>();
  let usedMinor = 0;
  let receiptsUsed = 0;
  for (const r of receipts) {
    let left = await moneyLeft(db, schoolId, r.receipt_id);
    const parts: { feeId: string; amountMinor: number }[] = [];
    for (const d of dues) {
      if (left <= 0) break;
      if (d.left <= 0 || !(r.family_id ? r.family_id === d.family_id : r.student_id === d.student_id)) continue;
      const take = Math.min(left, d.left);
      parts.push({ feeId: d.fee_id, amountMinor: take });
      left -= take;
      d.left -= take;
      usedMinor += take;
      children.add(d.student_id);
      paidDues.add(d.fee_id);
    }
    if (parts.length === 0) continue;
    receiptsUsed += 1;
    await db.query(
      `insert into payments (school_id, fee_id, amount_minor, method, receipt_id, received_by, gateway)
       select $1, n.fee_id, n.amount_minor, $2, $3, $4, 'advance' from unnest($5::uuid[], $6::bigint[]) as n(fee_id, amount_minor)`,
      [schoolId, r.method, r.receipt_id, actor.userId, parts.map((p) => p.feeId), parts.map((p) => p.amountMinor)]
    );
  }
  if (usedMinor === 0) return none;
  await closeLinksOf(db, actor, [...paidDues]);
  await writeAuditLog(db, { schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'fees.advances_used', targetType: 'receipts', targetId: undefined, beforeState: undefined, afterState: { children: children.size, receipts: receiptsUsed, dues: paidDues.size, usedMinor } });
  return { children: children.size, usedMinor };
}

// The open links that hold one of these dues, closed as the office closes them (cancelPaymentLink). A link that an online
// payment holds at this very moment is left to it: applyPayment locks the link before the payer, so waiting for it here
// would be a circle, and it pays only what is still owed and closes the link itself.
async function closeLinksOf(db: PoolClient, actor: Actor, feeIds: readonly string[]): Promise<void> {
  const { rows } = await db.query(
    `update payment_links k set status = 'cancelled', closed_at = now()
      where k.school_id = $1 and k.link_id in (
        select o.link_id from payment_links o
         where o.school_id = $1 and o.status = 'open' and exists (select 1 from payment_link_lines n where n.school_id = o.school_id and n.link_id = o.link_id and n.fee_id = any($2::uuid[]))
         for update skip locked)
     returning k.link_id`,
    [actor.schoolId, feeIds]
  );
  for (const k of rows as { link_id: string }[]) await writeAuditLog(db, { schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'fees.payment_link_cancelled', targetType: 'payment_links', targetId: k.link_id, beforeState: { status: 'open' }, afterState: { status: 'cancelled' } });
}

// A correction made a due smaller than what was paid on it (C695). The newest payments on it are undone exactly, as a
// reversal writes them, and what still belongs to the due is paid again from the same receipt: the rest stays on that
// receipt as an advance. Only payments that came on a receipt can be freed. The caller holds the payer's lock.
export async function freePaidAbove(db: PoolClient, actor: Actor, feeId: string, netAfterMinor: number): Promise<number> {
  const { schoolId } = actor;
  let paid = Number((await db.query(`select coalesce(sum(amount_minor), 0) as minor from payments where school_id = $1 and fee_id = $2`, [schoolId, feeId])).rows[0].minor);
  if (paid <= netAfterMinor) return 0;
  const freed = paid - netAfterMinor;
  const live = (await db.query(
    `select p.payment_id, p.amount_minor, p.receipt_id, p.gateway, r.method
       from payments p join receipts r on r.school_id = p.school_id and r.receipt_id = p.receipt_id
      where p.school_id = $1 and p.fee_id = $2 and p.reverses_payment_id is null
        and not exists (select 1 from payments u where u.school_id = p.school_id and u.reverses_payment_id = p.payment_id)
      order by p.received_at desc, p.payment_id desc`,
    [schoolId, feeId]
  )).rows as { payment_id: string; amount_minor: string; receipt_id: string; gateway: string; method: string }[];
  for (const p of live) {
    if (paid <= netAfterMinor) break;
    await db.query(`update receipts set holds_advance = true where school_id = $1 and receipt_id = $2 and not holds_advance`, [schoolId, p.receipt_id]);
    await db.query(
      `insert into payments (school_id, fee_id, amount_minor, method, received_by, receipt_id, reverses_payment_id, gateway) values ($1, $2, $3, 'adjustment', $4, $5, $6, $7)`,
      [schoolId, feeId, -Number(p.amount_minor), actor.userId, p.receipt_id, p.payment_id, p.gateway]
    );
    paid -= Number(p.amount_minor);
    const back = netAfterMinor - paid;
    if (back > 0) {
      await db.query(`insert into payments (school_id, fee_id, amount_minor, method, receipt_id, received_by, gateway) values ($1, $2, $3, $4, $5, $6, 'advance')`, [schoolId, feeId, back, p.method, p.receipt_id, actor.userId]);
      paid += back;
    }
  }
  return freed;
}

export type GiveBackInput = { receiptId: string; amountMinor: number; how: string; returnedOn: string; seenLeftMinor?: number };
export type GiveBackResult = { ok: true; returnId: string; leftMinor: number } | { ok: false; reason: 'not_allowed' | 'amount' | 'how' | 'date' | 'not_found' | 'reversed' | 'changed' | 'more_than_left' };

// Money of an advance handed back to the family. `seenLeftMinor` is what the screen showed: the same press arriving
// twice finds less left and records nothing more.
export async function giveBackAdvance(db: PoolClient, actor: Actor, input: GiveBackInput): Promise<GiveBackResult> {
  if (!OFFICE.includes(actor.role)) return { ok: false, reason: 'not_allowed' };
  if (!Number.isInteger(input.amountMinor) || input.amountMinor <= 0 || input.amountMinor > MAX_MINOR) return { ok: false, reason: 'amount' };
  const how = input.how.trim().replace(/\s+/g, ' ');
  if (!how || how.length > 300) return { ok: false, reason: 'how' };
  if (!isIsoDate(input.returnedOn)) return { ok: false, reason: 'date' };
  const { schoolId } = actor;
  if (!(await lockReceiptPayer(db, schoolId, input.receiptId))) return { ok: false, reason: 'not_found' };
  const receipt = (await db.query(`select reversed_at, (issued_at at time zone 'Asia/Kolkata')::date::text as issued_on from receipts where school_id = $1 and receipt_id = $2 for update`, [schoolId, input.receiptId])).rows[0];
  if (receipt.reversed_at) return { ok: false, reason: 'reversed' };
  if (input.returnedOn < receipt.issued_on || input.returnedOn > indiaDate()) return { ok: false, reason: 'date' };
  const left = await moneyLeft(db, schoolId, input.receiptId);
  if (input.seenLeftMinor !== undefined && input.seenLeftMinor !== left) return { ok: false, reason: 'changed' };
  if (input.amountMinor > left) return { ok: false, reason: 'more_than_left' };
  const returnId = (await db.query(
    `insert into fee_advance_returns (school_id, receipt_id, amount_minor, how, returned_on, recorded_by) values ($1, $2, $3, $4, $5, $6) returning return_id`,
    [schoolId, input.receiptId, input.amountMinor, how, input.returnedOn, actor.userId]
  )).rows[0].return_id as string;
  await writeAuditLog(db, { schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'fees.advance_given_back', targetType: 'fee_advance_returns', targetId: returnId, beforeState: undefined, afterState: { receiptId: input.receiptId, amountMinor: input.amountMinor, returnedOn: input.returnedOn, leftMinor: left - input.amountMinor } });
  return { ok: true, returnId, leftMinor: left - input.amountMinor };
}

export type UndoGiveBackResult = { ok: true; usedMinor: number } | { ok: false; reason: 'not_allowed' | 'not_found' | 'already_undone' };

// A give-back recorded by mistake: the money is still with the school, so it pays what is owed, as any advance does.
export async function undoGiveBack(db: PoolClient, actor: Actor, returnId: string): Promise<UndoGiveBackResult> {
  if (!OFFICE.includes(actor.role)) return { ok: false, reason: 'not_allowed' };
  const { schoolId } = actor;
  const row = (await db.query(`select receipt_id from fee_advance_returns where school_id = $1 and return_id = $2`, [schoolId, returnId])).rows[0];
  if (!row) return { ok: false, reason: 'not_found' };
  const receiptId = row.receipt_id as string;
  await lockReceiptPayer(db, schoolId, receiptId);
  const undone = (await db.query(`update fee_advance_returns set undone_at = now(), undone_by = $3 where school_id = $1 and return_id = $2 and undone_at is null returning amount_minor`, [schoolId, returnId, actor.userId])).rows[0];
  if (!undone) return { ok: false, reason: 'already_undone' };
  await writeAuditLog(db, { schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'fees.advance_give_back_undone', targetType: 'fee_advance_returns', targetId: returnId, beforeState: undefined, afterState: { receiptId, amountMinor: Number(undone.amount_minor) } });
  const served = ((await db.query(`select st.student_id from receipts r join fee_billing_students() st on st.school_id = r.school_id and ${SERVES} where r.school_id = $1 and r.receipt_id = $2`, [schoolId, receiptId])).rows as { student_id: string }[]).map((r) => r.student_id);
  return { ok: true, usedMinor: (await useAdvances(db, actor, served)).usedMinor };
}
