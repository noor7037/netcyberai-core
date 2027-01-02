import { feeIsOverdueSql, feeIsPendingSql, ENTRIES_WITH_PAID, INDIA_TODAY_SQL, loadFeesSummary, type FeesSummary } from '@/lib/fees/overdue';

// One school's fees, read-only, for the platform super admin's Control → school → Fees tab (W13-D). Totals reuse the
// fee screens' own rule (loadFeesSummary); the last 30 days of money received are read from the receipts. No
// student names and no bank details: counts and paise only. Every query names the school.

type Sql = { query: (text: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> };

export const FEES_WINDOW_DAYS = 30;

export type SchoolFees = {
  hasFees: boolean; // the school has a fee structure or at least one fee entry
  summary: FeesSummary;
  studentsWithDues: number; // students with something still owed (pending, part paid or overdue)
  byMethod: { method: string; amountMinor: number; count: number }[]; // last 30 days
  perDay: { day: string; amountMinor: number; count: number }[]; // last 30 days, only days with money received
};

// Money counts once, on the day it came (C697): a receipt that stands, by its total, on the day it was written, and a
// payment with no receipt on its own day (left out when reversed, with the row that undid it). What an advance or a
// correction moves later adds payment rows to an old receipt, and is not money received again.
const SINCE = `> ${INDIA_TODAY_SQL} - ${FEES_WINDOW_DAYS}`;
const RECEIVED = `(
    select (r.issued_at at time zone 'Asia/Kolkata')::date as day, r.method, r.total_minor as amount_minor from receipts r
     where r.school_id = $1 and r.reversed_at is null and (r.issued_at at time zone 'Asia/Kolkata')::date ${SINCE}
    union all
    select (p.received_at at time zone 'Asia/Kolkata')::date, p.method, p.amount_minor from payments p
     where p.school_id = $1 and p.receipt_id is null and p.reverses_payment_id is null
       and not exists (select 1 from payments u where u.school_id = p.school_id and u.reverses_payment_id = p.payment_id)
       and (p.received_at at time zone 'Asia/Kolkata')::date ${SINCE}) m`;

export async function loadSchoolFees(db: Sql, schoolId: string): Promise<SchoolFees> {
  const summary = await loadFeesSummary(db, schoolId);
  const has = await db.query(`select (exists (select 1 from fee_structures where school_id = $1) or exists (select 1 from fees_ledger where school_id = $1)) as has`, [schoolId]);
  const dues = await db.query(
    `select count(distinct e.student_id) as n
       from (${ENTRIES_WITH_PAID}) x join fees_ledger e on e.fee_id = x.fee_id
      where (${feeIsOverdueSql('x.')} or ${feeIsPendingSql('x.')}) and x.amount_minor > x.paid`,
    [schoolId]
  );
  const methods = await db.query(`select m.method, sum(m.amount_minor) as amount_minor, count(*) as n from ${RECEIVED} group by m.method order by sum(m.amount_minor) desc, m.method`, [schoolId]);
  const days = await db.query(`select m.day::text as day, sum(m.amount_minor) as amount_minor, count(*) as n from ${RECEIVED} group by 1 order by 1`, [schoolId]);
  return {
    hasFees: has.rows[0]?.has === true,
    summary,
    studentsWithDues: Number(dues.rows[0]?.n ?? 0),
    byMethod: methods.rows.map((r) => ({ method: String(r.method), amountMinor: Number(r.amount_minor), count: Number(r.n) })),
    perDay: days.rows.map((r) => ({ day: String(r.day), amountMinor: Number(r.amount_minor), count: Number(r.n) })),
  };
}
