import { randomUUID } from 'crypto';
import type { PoolClient } from 'pg';
import { writeAuditLog } from '@/lib/audit/log';
import type { StaffRole } from '@/lib/auth/types';
import { freePaidAbove, useAdvances } from './advances';
import { dueLinesFor, lateKeysIn, periodKeyFor, periodKeysIn, startedInSql, type LineAmounts, type SessionDates } from './dues';
import { cancelPaymentLink } from './family';
import { MAX_MINOR } from './money';
import { beingCheckedSql } from './overdue';
import { FINANCE } from './structures';

// A wrong fee is put right (C695). A due is never edited by hand: a finance
// role proposes what it should be, with a reason, and the principal or the
// school admin approves it. The database lets a due's amount change only by
// an approved correction, and keeps what it was before. When the principal or
// the school admin proposes, it is approved and applied in the same step.
// Money already paid above the new amount is kept as an advance (C697).

const APPROVERS: readonly string[] = ['principal', 'school_admin'];
const MAX_LINES = 2000;
type Actor = { schoolId: string; userId: string; role: StaffRole };
export type MonthInput = { classId: string; sessionId: string; month: string };
export type Blocked = 'paid_more' | 'being_checked';

export type Difference = { feeId: string; studentId: string; studentName: string; headId: string; headName: string; periodKey: string; kind: 'recalculate' | 'cancel'; nowMinor: number; shouldMinor: number; keptMinor: number; blocked: Blocked | null };
// leftAlone: dues the check does not touch (changed by hand before, a child who left the class, a concession that held
// then and has ended since). missing: dues the rules give that were never raised; raising the month again adds them.
export type MonthCheck =
  | { ok: true; differences: Difference[]; leftAlone: number; missing: number }
  | { ok: false; reason: 'not_allowed' | 'unknown_class' | 'unknown_session' | 'month_outside_session' | 'no_structure' };

type After = LineAmounts & { structureId: string | null };
type Line = {
  feeId: string; studentId: string; studentName: string; headName: string | null; lateFeeFor: string | null;
  gross: number; concession: number; net: number; detail: LineAmounts['detail']; paid: number; loose: number; open: boolean; byHand: boolean; checking: boolean;
};

const LINE = `select l.fee_id, l.student_id, st.name as student_name, h.name as head_name, h.is_mandatory, l.head_id, l.period_key, l.late_fee_for, l.gross_minor, l.concession_minor, l.amount_minor, l.concession_detail,
       coalesce((select sum(p.amount_minor) from payments p where p.fee_id = l.fee_id), 0) as paid,
       coalesce((select sum(p.amount_minor) from payments p where p.fee_id = l.fee_id and p.receipt_id is null), 0) as loose,
       exists (select 1 from fee_corrections c where c.school_id = l.school_id and c.fee_id = l.fee_id and (c.status = 'proposed' or (c.status = 'approved' and c.applied_at is null))) as open,
       exists (select 1 from fee_corrections c where c.school_id = l.school_id and c.fee_id = l.fee_id and c.applied_at is not null and c.kind in ('cancel', 'amount')) as by_hand,
       ${beingCheckedSql('l')} as checking
  from fees_ledger l
  join fee_billing_students() st on st.school_id = l.school_id and st.student_id = l.student_id
  left join fee_heads h on h.school_id = l.school_id and h.head_id = l.head_id`;
const asLine = (r: Record<string, unknown>): Line => ({
  feeId: r.fee_id as string, studentId: r.student_id as string, studentName: r.student_name as string, headName: (r.head_name as string | null) ?? null, lateFeeFor: (r.late_fee_for as string | null) ?? null,
  gross: Number(r.gross_minor), concession: Number(r.concession_minor), net: Number(r.amount_minor), detail: r.concession_detail as LineAmounts['detail'], paid: Number(r.paid), loose: Number(r.loose), open: r.open === true, byHand: r.by_hand === true, checking: r.checking === true,
});
// Money that came on a receipt can be freed as an advance; a payment with no receipt cannot, so it still blocks.
const blockedBy = (l: Line, netAfter: number): Blocked | null => (l.loose > netAfter ? 'paid_more' : l.checking ? 'being_checked' : null);
const keptOf = (l: Line, netAfter: number) => Math.max(0, l.paid - netAfter);
const NOTHING: LineAmounts = { grossMinor: 0, concessionMinor: 0, netMinor: 0, detail: [] };

const nextMonth = (m: string) => (m.endsWith('-12') ? `${Number(m.slice(0, 4)) + 1}-01` : `${m.slice(0, 5)}${String(Number(m.slice(5)) + 1).padStart(2, '0')}`);

type Compared = { ok: true; differences: (Difference & { after: After })[]; leftAlone: number; missing: number } | Extract<MonthCheck, { ok: false }>;

// The month's raised lines of a class beside what the rules give today (dueLinesFor). It writes nothing.
async function compare(db: PoolClient, actor: Actor, input: MonthInput): Promise<Compared> {
  const { schoolId } = actor;
  if (!FINANCE.includes(actor.role)) return { ok: false, reason: 'not_allowed' };
  if (!(await db.query(`select 1 from classes where school_id = $1 and class_id = $2`, [schoolId, input.classId])).rows[0]) return { ok: false, reason: 'unknown_class' };
  const session = (await db.query(`select label, start_date::text as start_date, end_date::text as end_date from academic_sessions where school_id = $1 and session_id = $2`, [schoolId, input.sessionId])).rows[0] as SessionDates | undefined;
  if (!session) return { ok: false, reason: 'unknown_session' };
  if (periodKeyFor('monthly', input.month, session) === null) return { ok: false, reason: 'month_outside_session' };
  const wanted = await dueLinesFor(db, schoolId, { classId: input.classId, sessionId: input.sessionId, session, month: input.month });
  if (!wanted.ok && wanted.reason === 'no_structure') return { ok: false, reason: 'no_structure' };
  const should = new Map((wanted.ok ? wanted.lines : []).map((w) => [`${w.studentId}|${w.headId}|${w.periodKey}`, { ...w.a, structureId: wanted.ok ? wanted.structureId : null }]));
  const keys = periodKeysIn(input.month, session);
  // A child who starts in the middle of a period owes the running one, raised in the month they start (C696).
  const lateKeys = lateKeysIn(input.month, session);
  const roll = new Set(((await db.query(`select student_id from fee_billing_students() where school_id = $1 and class_id = $2 and status in ('active', 'pending_consent')`, [schoolId, input.classId])).rows as { student_id: string }[]).map((r) => r.student_id));
  // The lines raised for this class: by the structure they were raised from, so a child who has moved class keeps theirs here.
  const rows = (await db.query(
    `${LINE}
      where l.school_id = $1 and l.late_fee_for is null and l.head_id is not null and (l.period_key = any($2::text[]) or (l.period_key = any($5::text[]) and ${startedInSql('$6')}))
        and (exists (select 1 from fee_structures f where f.school_id = l.school_id and f.structure_id = l.structure_id and f.class_id = $3 and f.session_id = $4) or (l.structure_id is null and st.class_id = $3))
      order by lower(h.name), st.name`,
    [schoolId, keys, input.classId, input.sessionId, lateKeys, `${input.month}-01`]
  )).rows as Record<string, unknown>[];
  // A concession that held on the first of the month and was ended later stays on the dues it was raised with.
  const held = new Set(((await db.query(`select concession_id from fee_concessions where school_id = $1 and status = 'ended' and approved_by is not null and valid_from < ($2::date + interval '1 month') and valid_to >= $2::date and valid_to > valid_from`, [schoolId, `${input.month}-01`])).rows as { concession_id: string }[]).map((r) => r.concession_id));
  // What falls due in another month of the session: the quarter of a child who joined, or began to use the bus, inside it.
  let other: Set<string> | null = null;
  const dueInAnother = async (key: string): Promise<boolean> => {
    if (!other) {
      other = new Set();
      for (let m = session.start_date.slice(0, 7); periodKeyFor('monthly', m, session) !== null; m = nextMonth(m)) {
        if (m === input.month) continue;
        const w = await dueLinesFor(db, schoolId, { classId: input.classId, sessionId: input.sessionId, session, month: m });
        if (w.ok) for (const x of w.lines) other.add(`${x.studentId}|${x.headId}|${x.periodKey}`);
      }
    }
    return other.has(key);
  };
  const joined = new Set(((await db.query(`select student_id from fee_student_joined() where student_id = any($1::uuid[])`, [[...roll]])).rows as { student_id: string }[]).map((r) => r.student_id));
  const differences: (Difference & { after: After })[] = [];
  let leftAlone = 0;
  for (const r of rows) {
    const l = asLine(r);
    if (l.open) continue;
    const key = `${l.studentId}|${r.head_id}|${r.period_key}`;
    const rule = should.get(key);
    // Right, but another month's: the child started inside the period, or a start was moved since.
    if (!rule && r.period_key !== input.month && (await dueInAnother(key))) continue;
    const after: After = rule ?? { ...NOTHING, structureId: null };
    if (after.grossMinor === l.gross && after.concessionMinor === l.concession && after.netMinor === l.net) continue;
    // A "once" fee every new child pays, of a child with no joining date on record: nothing says it is wrong.
    const unknownJoining = !rule && r.period_key === 'once' && r.is_mandatory === true && !joined.has(l.studentId);
    if (l.byHand || unknownJoining || !roll.has(l.studentId) || l.detail.some((d) => d.concessionId !== null && held.has(d.concessionId))) {
      leftAlone += 1;
      continue;
    }
    differences.push({ feeId: l.feeId, studentId: l.studentId, studentName: l.studentName, headId: r.head_id as string, headName: l.headName ?? '', periodKey: r.period_key as string, kind: after.grossMinor === 0 ? 'cancel' : 'recalculate', nowMinor: l.net, shouldMinor: after.netMinor, keptMinor: keptOf(l, after.netMinor), blocked: blockedBy(l, after.netMinor), after });
  }
  // Only once the month has been raised: before that, everything is "missing" and raising is the answer.
  let missing = 0;
  if (rows.length > 0 && should.size > 0) {
    const there = new Set(((await db.query(`select student_id, head_id, period_key from fees_ledger where school_id = $1 and student_id = any($2::uuid[]) and period_key = any($3::text[])`, [schoolId, [...new Set([...should.keys()].map((k) => k.split('|')[0]))], [...keys, ...lateKeys]])).rows as { student_id: string; head_id: string; period_key: string }[]).map((r) => `${r.student_id}|${r.head_id}|${r.period_key}`));
    missing = [...should.keys()].filter((k) => !there.has(k)).length;
  }
  return { ok: true, differences, leftAlone, missing };
}

export async function checkMonthAgain(db: PoolClient, actor: Actor, input: MonthInput): Promise<MonthCheck> {
  const result = await compare(db, actor, input);
  return result.ok ? { ...result, differences: result.differences.map(({ after: _after, ...d }) => d) } : result;
}

export type CorrectionItem = { feeId: string; kind: 'cancel' } | { feeId: string; kind: 'amount'; netMinor: number } | { feeId: string; kind: 'recalculate' };
export type NotDone = { feeId: string; studentName: string; headName: string | null; reason: Blocked | 'already_open' | 'no_change' | 'unknown' | 'amount' | 'changed' };
export type ProposeResult =
  | { ok: true; batchId: string; lines: number; applied: boolean; keptMinor: number; refused: NotDone[] }
  | { ok: false; reason: 'not_allowed' | 'reason' | 'no_items' | 'nothing_to_correct'; refused: NotDone[] }
  | Extract<MonthCheck, { ok: false }> & { refused?: NotDone[] };

type Row = { feeId: string; kind: 'cancel' | 'amount' | 'recalculate'; before: Line; after: After };
const totals = (rows: readonly { netBefore: number; netAfter: number }[]) => ({ lines: rows.length, netBeforeMinor: rows.reduce((t, r) => t + r.netBefore, 0), netAfterMinor: rows.reduce((t, r) => t + r.netAfter, 0) });
const countKinds = (kinds: readonly string[]) => Object.fromEntries([...new Set(kinds)].map((k) => [k, kinds.filter((x) => x === k).length]));
// One row per batch: counts, totals and ids. Never the reason's words or a name.
const audit = (db: PoolClient, actor: Actor, event: string, batchId: string, after: Record<string, unknown>) =>
  writeAuditLog(db, { schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: event, targetType: 'fee_corrections', targetId: batchId, beforeState: undefined, afterState: { batchId, ...after } });

// `check` is the month the 'recalculate' items come from. Their amounts are worked out here again; nothing the browser
// says about money is used except the amount a person typed for an 'amount' correction.
export async function proposeCorrections(db: PoolClient, actor: Actor, input: { reason: string; items: CorrectionItem[]; check?: MonthInput }): Promise<ProposeResult> {
  if (!FINANCE.includes(actor.role)) return { ok: false, reason: 'not_allowed', refused: [] };
  const reason = input.reason.trim().replace(/\s+/g, ' ');
  if (!reason || reason.length > 300) return { ok: false, reason: 'reason', refused: [] };
  const items = [...new Map(input.items.map((i) => [i.feeId, i])).values()];
  if (items.length === 0 || items.length > MAX_LINES) return { ok: false, reason: 'no_items', refused: [] };
  // Two people correcting at once wait for each other.
  await db.query(`select pg_advisory_xact_lock(hashtext($1))`, [`fees.corrections:${actor.schoolId}`]);
  let again = new Map<string, Difference & { after: After }>();
  if (items.some((i) => i.kind === 'recalculate')) {
    if (!input.check) return { ok: false, reason: 'no_items', refused: [] };
    const found = await compare(db, actor, input.check);
    if (!found.ok) return found;
    again = new Map(found.differences.map((d) => [d.feeId, d]));
  }
  const ids = items.map((i) => i.feeId);
  // The lines asked for, and the late fees raised on them.
  const lines = ((await db.query(`${LINE} where l.school_id = $1 and (l.fee_id = any($2::uuid[]) or l.late_fee_for = any($2::uuid[]))`, [actor.schoolId, ids])).rows as Record<string, unknown>[]).map(asLine);
  const byId = new Map(lines.map((l) => [l.feeId, l]));
  const refused: NotDone[] = [];
  const rows: Row[] = [];
  const no = (feeId: string, reasonCode: NotDone['reason']) => refused.push({ feeId, studentName: byId.get(feeId)?.studentName ?? '', headName: byId.get(feeId)?.headName ?? null, reason: reasonCode });
  for (const item of items) {
    const line = byId.get(item.feeId);
    if (!line) no(item.feeId, 'unknown');
    else if (line.open) no(item.feeId, 'already_open');
    else {
      let after: After;
      if (item.kind === 'cancel') after = { ...NOTHING, structureId: null };
      else if (item.kind === 'amount') {
        if (!Number.isInteger(item.netMinor) || item.netMinor <= 0 || item.netMinor + line.concession > MAX_MINOR) {
          no(item.feeId, 'amount');
          continue;
        }
        // The office types what should be paid: the concession stays, the full fee follows.
        after = { grossMinor: item.netMinor + line.concession, concessionMinor: line.concession, netMinor: item.netMinor, detail: line.detail, structureId: null };
      } else {
        const found = again.get(item.feeId);
        if (!found) {
          no(item.feeId, 'no_change');
          continue;
        }
        after = found.after;
      }
      const blocked = blockedBy(line, after.netMinor);
      if (after.grossMinor === line.gross && after.concessionMinor === line.concession && after.netMinor === line.net) no(item.feeId, 'no_change');
      else if (blocked) no(item.feeId, blocked);
      else rows.push({ feeId: item.feeId, kind: item.kind, before: line, after });
    }
  }
  // Nothing left to pay on a due: its unpaid late fee goes with it.
  const gone = new Set(rows.filter((r) => r.after.netMinor === 0).map((r) => r.feeId));
  for (const late of lines) {
    if (late.lateFeeFor === null || !gone.has(late.lateFeeFor) || rows.some((r) => r.feeId === late.feeId) || late.open || late.net === 0) continue;
    const blocked = blockedBy(late, 0);
    if (blocked) no(late.feeId, blocked);
    else rows.push({ feeId: late.feeId, kind: 'cancel', before: late, after: { ...NOTHING, structureId: null } });
  }
  if (rows.length === 0) return { ok: false, reason: 'nothing_to_correct', refused };
  const batchId = randomUUID();
  await db.query(
    `insert into fee_corrections (school_id, batch_id, fee_id, kind, gross_before, concession_before, net_before, gross_after, concession_after, net_after, detail_after, structure_after, reason, proposed_by)
     select $1, $2, n."feeId", n.kind, n.gb, n.cb, n.nb, n.ga, n.ca, n.na, n.detail, n.structure, $3, $4
       from jsonb_to_recordset($5::jsonb) as n("feeId" uuid, kind text, gb bigint, cb bigint, nb bigint, ga bigint, ca bigint, na bigint, detail jsonb, structure uuid)`,
    [actor.schoolId, batchId, reason, actor.userId, JSON.stringify(rows.map((r) => ({ feeId: r.feeId, kind: r.kind, gb: r.before.gross, cb: r.before.concession, nb: r.before.net, ga: r.after.grossMinor, ca: r.after.concessionMinor, na: r.after.netMinor, detail: r.after.detail, structure: r.after.structureId })))]
  );
  const counted = { ...totals(rows.map((r) => ({ netBefore: r.before.net, netAfter: r.after.netMinor }))), kinds: countKinds(rows.map((r) => r.kind)) };
  if (!APPROVERS.includes(actor.role)) {
    await audit(db, actor, 'fees.corrections_proposed', batchId, counted);
    return { ok: true, batchId, lines: rows.length, applied: false, keptMinor: rows.reduce((t, r) => t + keptOf(r.before, r.after.netMinor), 0), refused };
  }
  const done = await decideCorrections(db, actor, { batchId, approve: true });
  if (!done.ok) throw new Error(`a correction could not be applied: ${done.reason}`);
  return { ok: true, batchId, lines: done.applied, applied: true, keptMinor: done.keptMinor, refused: [...refused, ...done.notApplied] };
}

export type DecideResult = { ok: true; applied: number; keptMinor: number; notApplied: NotDone[] } | { ok: false; reason: 'not_allowed' | 'not_found' | 'already_decided' };

// Approve or reject a whole batch. A line that can no longer be applied (paid meanwhile, being checked, changed by
// something else) is rejected and named; the rest are applied.
export async function decideCorrections(db: PoolClient, actor: Actor, input: { batchId: string; approve: boolean }): Promise<DecideResult> {
  if (!APPROVERS.includes(actor.role)) return { ok: false, reason: 'not_allowed' };
  const all = (await db.query(`select correction_id, fee_id, kind, status, reason, gross_before, concession_before, net_before, net_after from fee_corrections where school_id = $1 and batch_id = $2 for update`, [actor.schoolId, input.batchId])).rows as Record<string, unknown>[];
  if (all.length === 0) return { ok: false, reason: 'not_found' };
  const waiting = all.filter((c) => c.status === 'proposed');
  if (waiting.length === 0) return { ok: false, reason: 'already_decided' };
  const decide = (ids: unknown[], status: 'approved' | 'rejected') => db.query(`update fee_corrections set status = $3, decided_by = $4, decided_at = now() where school_id = $1 and correction_id = any($2::uuid[])`, [actor.schoolId, ids, status, actor.userId]);
  const money = (rows: Record<string, unknown>[]) => ({ ...totals(rows.map((c) => ({ netBefore: Number(c.net_before), netAfter: Number(c.net_after) }))), kinds: countKinds(rows.map((c) => c.kind as string)) });
  if (!input.approve) {
    await decide(waiting.map((c) => c.correction_id), 'rejected');
    await audit(db, actor, 'fees.corrections_rejected', input.batchId, money(waiting));
    return { ok: true, applied: 0, keptMinor: 0, notApplied: [] };
  }
  const dueIds = waiting.map((c) => c.fee_id as string);
  // An online payment locks its link first and the family second (applyPayment): the same order here, so that neither
  // waits for the other in a circle.
  await db.query(
    `select k.link_id from payment_links k
      where k.school_id = $1 and k.status = 'open' and exists (
        select 1 from payment_link_lines n join fees_ledger l on l.school_id = n.school_id and l.fee_id = n.fee_id
         where n.school_id = k.school_id and n.link_id = k.link_id and (l.fee_id = any($2::uuid[]) or l.late_fee_for = any($2::uuid[])))
      order by k.link_id for update`,
    [actor.schoolId, dueIds]
  );
  // A payment and an approval for the same family wait for each other, on the lock every payment takes (takePayment,
  // applyPayment), in one order so that two approvals never wait in a circle.
  await db.query(
    `select pg_advisory_xact_lock(x.key)
       from (select distinct hashtext('pay:' || l.school_id || ':' || coalesce(st.family_id, l.student_id)) as key
               from fees_ledger l join fee_billing_students() st on st.school_id = l.school_id and st.student_id = l.student_id
              where l.school_id = $1 and l.fee_id = any($2::uuid[]) order by 1) x`,
    [actor.schoolId, dueIds]
  );
  // A late fee the nightly job added after the correction was proposed goes with its due too.
  const gone = waiting.filter((c) => Number(c.net_after) === 0);
  const added = (await db.query(
    `insert into fee_corrections (school_id, batch_id, fee_id, kind, gross_before, concession_before, net_before, gross_after, concession_after, net_after, reason, proposed_by)
     select l.school_id, $2, l.fee_id, 'cancel', l.gross_minor, l.concession_minor, l.amount_minor, 0, 0, 0, $4, $5
       from fees_ledger l
      where l.school_id = $1 and l.late_fee_for = any($3::uuid[]) and l.amount_minor > 0
        and not exists (select 1 from fee_corrections c where c.school_id = l.school_id and c.fee_id = l.fee_id and (c.status = 'proposed' or (c.status = 'approved' and c.applied_at is null)))
     returning correction_id, fee_id, kind, status, reason, gross_before, concession_before, net_before, net_after`,
    [actor.schoolId, input.batchId, gone.map((c) => c.fee_id), waiting[0].reason, actor.userId]
  )).rows as Record<string, unknown>[];
  waiting.push(...added);
  const feeIds = waiting.map((c) => c.fee_id as string);
  await db.query(`select fee_id from fees_ledger where school_id = $1 and fee_id = any($2::uuid[]) order by fee_id for update`, [actor.schoolId, feeIds]);
  const byId = new Map(((await db.query(`${LINE} where l.school_id = $1 and l.fee_id = any($2::uuid[])`, [actor.schoolId, feeIds])).rows as Record<string, unknown>[]).map((r) => [r.fee_id as string, asLine(r)]));
  const notApplied: NotDone[] = [];
  const failed = new Set<string>();
  const good: Record<string, unknown>[] = [];
  // Dues before their late fees: a late fee stays when its due could not be cancelled.
  for (const c of [...waiting].sort((a, b) => Number(byId.get(a.fee_id as string)?.lateFeeFor !== null) - Number(byId.get(b.fee_id as string)?.lateFeeFor !== null))) {
    const line = byId.get(c.fee_id as string);
    const why: NotDone['reason'] | null = !line || line.gross !== Number(c.gross_before) || line.concession !== Number(c.concession_before) || line.net !== Number(c.net_before) || (line.lateFeeFor !== null && failed.has(line.lateFeeFor)) ? 'changed' : blockedBy(line, Number(c.net_after));
    if (why) {
      failed.add(c.fee_id as string);
      notApplied.push({ feeId: c.fee_id as string, studentName: line?.studentName ?? '', headName: line?.headName ?? null, reason: why });
    } else good.push(c);
  }
  if (failed.size > 0) await decide(waiting.filter((c) => failed.has(c.fee_id as string)).map((c) => c.correction_id), 'rejected');
  if (good.length > 0) await decide(good.map((c) => c.correction_id), 'approved');
  let keptMinor = 0;
  for (const c of good) {
    // What was paid above the new amount is freed first: the database will not apply an amount smaller than what is paid.
    keptMinor += await freePaidAbove(db, actor, c.fee_id as string, Number(c.net_after));
    // The database applies only what was approved, and stamps the correction applied.
    await db.query(
      `update fees_ledger l set gross_minor = c.gross_after, concession_minor = c.concession_after, amount_minor = c.net_after, concession_detail = c.detail_after, structure_id = coalesce(c.structure_after, l.structure_id)
         from (select gross_after, concession_after, net_after, detail_after, structure_after from fee_corrections where school_id = $1 and correction_id = $2) c
        where l.school_id = $1 and l.fee_id = $3`,
      [actor.schoolId, c.correction_id, c.fee_id]
    );
  }
  // An open link still asks for the old amount: it is closed, as the office would close it.
  const links = (await db.query(`select distinct k.link_id from payment_link_lines n join payment_links k on k.school_id = n.school_id and k.link_id = n.link_id where n.school_id = $1 and n.fee_id = any($2::uuid[]) and k.status = 'open'`, [actor.schoolId, good.map((c) => c.fee_id)])).rows as { link_id: string }[];
  for (const k of links) await cancelPaymentLink(db, actor, k.link_id);
  await audit(db, actor, 'fees.corrections_applied', input.batchId, { ...money(good), notApplied: notApplied.length, linksClosed: links.length, keptMinor });
  // What was freed, or was already kept, pays what these children (and their brothers and sisters) still owe.
  const children = ((await db.query(
    `with mine as (select student_id from fees_ledger where school_id = $1 and fee_id = any($2::uuid[]))
     select st.student_id from fee_billing_students() st
      where st.school_id = $1 and (st.student_id in (select student_id from mine)
         or st.family_id in (select s.family_id from fee_billing_students() s where s.school_id = $1 and s.student_id in (select student_id from mine)))`,
    [actor.schoolId, good.map((c) => c.fee_id)]
  )).rows as { student_id: string }[]).map((r) => r.student_id);
  await useAdvances(db, actor, children);
  return { ok: true, applied: good.length, keptMinor, notApplied };
}

export type CorrectionGroup = { headName: string | null; lines: number; beforeMinor: number; afterMinor: number; studentName: string | null };
export type CorrectionBatch = { batchId: string; reason: string; proposedBy: string | null; decidedBy: string | null; className: string | null; createdAt: string; lines: number; changeMinor: number; status: 'proposed' | 'approved' | 'rejected'; notApplied: number; keptMinor: number; groups: CorrectionGroup[] };

// Batches waiting for a decision (all of them) and the last 50 decided.
export async function correctionsList(db: PoolClient, schoolId: string): Promise<{ waiting: CorrectionBatch[]; decided: CorrectionBatch[] }> {
  const rows = (await db.query(
    `with wanted as (
       select batch_id from fee_corrections where school_id = $1 and status = 'proposed'
       union
       (select batch_id from fee_corrections where school_id = $1 and status <> 'proposed' group by batch_id order by max(decided_at) desc limit 50))
     select c.batch_id, c.reason, c.status, c.net_before, c.net_after, c.created_at, c.decided_at, h.name as head_name, st.name as student_name,
            coalesce((select sum(p.amount_minor) from payments p where p.fee_id = l.fee_id), 0) as paid,
            pu.display_name as proposed_by, du.display_name as decided_by, coalesce(fc.name, sc.name) as class_name
       from fee_corrections c
       join fees_ledger l on l.school_id = c.school_id and l.fee_id = c.fee_id
       join fee_billing_students() st on st.school_id = l.school_id and st.student_id = l.student_id
       left join fee_heads h on h.school_id = l.school_id and h.head_id = l.head_id
       left join fee_structures f on f.school_id = l.school_id and f.structure_id = l.structure_id
       left join classes fc on fc.school_id = f.school_id and fc.class_id = f.class_id
       left join classes sc on sc.school_id = st.school_id and sc.class_id = st.class_id
       left join users pu on pu.school_id = c.school_id and pu.user_id = c.proposed_by
       left join users du on du.school_id = c.school_id and du.user_id = c.decided_by
      where c.school_id = $1 and c.batch_id in (select batch_id from wanted)
      order by c.created_at desc, c.batch_id, lower(h.name), st.name`,
    [schoolId]
  )).rows as Record<string, unknown>[];
  const batches = new Map<string, Record<string, unknown>[]>();
  for (const r of rows) batches.set(r.batch_id as string, [...(batches.get(r.batch_id as string) ?? []), r]);
  const out = [...batches].map(([batchId, mine]): CorrectionBatch => {
    const first = mine[0];
    const groups = new Map<string, CorrectionGroup>();
    for (const r of mine) {
      const key = `${r.head_name}|${r.net_before}|${r.net_after}`;
      const g = groups.get(key);
      if (g) {
        g.lines += 1;
        g.studentName = null;
      } else groups.set(key, { headName: (r.head_name as string | null) ?? null, lines: 1, beforeMinor: Number(r.net_before), afterMinor: Number(r.net_after), studentName: r.student_name as string });
    }
    const classes = [...new Set(mine.map((r) => r.class_name as string | null).filter((c): c is string => c !== null))];
    const status = mine.some((r) => r.status === 'proposed') ? 'proposed' : mine.some((r) => r.status === 'approved') ? 'approved' : 'rejected';
    return {
      batchId, reason: first.reason as string, proposedBy: (first.proposed_by as string | null) ?? null, decidedBy: (first.decided_by as string | null) ?? null, className: classes.join(', ') || null,
      createdAt: new Date(first.created_at as string).toISOString(), lines: mine.length, changeMinor: mine.reduce((t, r) => t + Number(r.net_after) - Number(r.net_before), 0),
      status, notApplied: status === 'approved' ? mine.filter((r) => r.status === 'rejected').length : 0,
      // Only for a batch still waiting: what approving it would keep as an advance.
      keptMinor: status === 'proposed' ? mine.reduce((t, r) => t + Math.max(0, Number(r.paid) - Number(r.net_after)), 0) : 0, groups: [...groups.values()],
    };
  });
  return { waiting: out.filter((b) => b.status === 'proposed'), decided: out.filter((b) => b.status !== 'proposed') };
}
