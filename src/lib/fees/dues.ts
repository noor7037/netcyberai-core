import type { PoolClient } from 'pg';
import { writeAuditLog } from '@/lib/audit/log';
import type { StaffRole } from '@/lib/auth/types';
import { SETTINGS_SCHEMAS } from '@/lib/frameworks/settings-schemas';
import { readSettings } from '@/lib/frameworks/settings-store';
import { indiaDate } from '@/lib/time/india';
import { useAdvances } from './advances';
import type { Frequency } from './money';
import { applySiblingRule } from './sibling';
import { FINANCE, structureInForce } from './structures';

// Raising dues (docs/23 6b, C159). For a class and a month, every head due
// in that month becomes one ledger line per student: gross from the fee
// structure in force on the first of the month, less the student's approved
// concessions, gives the net. Raising the same month twice makes no second
// line. A due is never changed or deleted afterwards.
//
// Not every child owes every head (C696): an optional head is charged only to
// the children on it (fee_head_students), nothing is charged for the months
// before a child joined, and a "once" head only to a child who has just joined.

type Actor = { schoolId: string; userId: string; role: StaffRole };

// ---- The arithmetic, with no database -------------------------------------

export type AppliedConcession = { concessionId: string | null; kind: string; percentOff: number | null; amountOffMinor: number | null };
export type LineAmounts = { grossMinor: number; concessionMinor: number; netMinor: number; detail: { kind: string; minor: number; concessionId: string | null }[] };

// A percentage of an amount in paise, rounded half up to the paisa, in whole
// numbers only: the percentage is taken in hundredths of a percent.
export function percentOfMinor(grossMinor: number, percentOff: number): number {
  const hundredths = Math.round(percentOff * 100);
  return Math.floor((grossMinor * hundredths + 5000) / 10000);
}

// Gross less concessions. RTE takes the whole of a head it covers. Then the
// percentages (each on the gross), then the fixed amounts, in the order
// given; together they never take more than the gross.
export function lineAmounts(grossMinor: number, concessions: readonly AppliedConcession[], rteCovers: boolean): LineAmounts {
  const detail: LineAmounts['detail'] = [];
  let left = grossMinor;
  const take = (kind: string, want: number, concessionId: string | null) => {
    const minor = Math.min(left, Math.max(0, want));
    if (minor > 0) {
      detail.push({ kind, minor, concessionId });
      left -= minor;
    }
  };
  if (rteCovers) take('rte', grossMinor, null);
  for (const c of concessions.filter((x) => x.percentOff !== null)) take(c.kind, percentOfMinor(grossMinor, c.percentOff as number), c.concessionId);
  for (const c of concessions.filter((x) => x.percentOff === null)) take(c.kind, c.amountOffMinor ?? 0, c.concessionId);
  return { grossMinor, concessionMinor: grossMinor - left, netMinor: left, detail };
}

export type SessionDates = { label: string; start_date: string; end_date: string };
const monthIndex = (iso: string) => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1;

// Which period of a head falls due in a month ("2026-07") of a session, or
// null when that head is not due then. Quarters and halves are counted from
// the session's first month. A one-time head is due once, ever.
export function periodKeyFor(frequency: Frequency, month: string, session: SessionDates): string | null {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return null;
  const n = monthIndex(`${month}-01`) - monthIndex(session.start_date);
  if (n < 0 || monthIndex(`${month}-01`) > monthIndex(session.end_date)) return null;
  if (frequency === 'monthly') return month;
  if (frequency === 'quarterly') return n % 3 === 0 ? `${session.label}-Q${n / 3 + 1}` : null;
  if (frequency === 'half_yearly') return n % 6 === 0 ? `${session.label}-H${n / 6 + 1}` : null;
  if (frequency === 'annual') return n === 0 ? session.label : null;
  return n === 0 ? 'once' : null;
}

// The period a month lies in, whether or not it starts there: what a child who starts in the middle of a quarter,
// half year or year is charged, in full. A "once" head has no running period.
export function runningPeriodKey(frequency: Frequency, month: string, session: SessionDates): string | null {
  if (frequency === 'one_time' || periodKeyFor('monthly', month, session) === null) return null;
  const n = monthIndex(`${month}-01`) - monthIndex(session.start_date);
  if (frequency === 'quarterly') return `${session.label}-Q${Math.floor(n / 3) + 1}`;
  if (frequency === 'half_yearly') return `${session.label}-H${Math.floor(n / 6) + 1}`;
  return frequency === 'annual' ? session.label : month;
}

// A "once" head (an admission fee) is for a new child only: one who joined from six months before the session starts
// to its end; an optional one (a hostel deposit) goes by the month the child was put on it instead. It falls due in the month they joined, or the session's first month if they joined before it.
function onceDueIn(month: string, joinedOn: string | undefined, session: SessionDates): boolean {
  if (!joinedOn || joinedOn > session.end_date || monthIndex(joinedOn) < monthIndex(session.start_date) - 6) return false;
  const first = session.start_date.slice(0, 7);
  const joined = joinedOn.slice(0, 7);
  return month === (joined > first ? joined : first);
}

// ---- With the database ------------------------------------------------------

export async function defaultDueDay(db: PoolClient, schoolId: string): Promise<number> {
  const schema = SETTINGS_SCHEMAS.find((s) => s.moduleId === 'fees');
  const v = schema ? (await readSettings(db, schoolId, schema)).effective.due_day : undefined;
  return typeof v === 'number' && Math.floor(v) >= 1 && Math.floor(v) <= 28 ? Math.floor(v) : 10;
}

export type RaiseResult =
  | { ok: true; raised: number; alreadyThere: number; students: number; grossMinor: number; concessionMinor: number; netMinor: number; advanceUsedMinor: number; optionalHeadsWithNobody: string[] }
  | { ok: false; reason: 'not_allowed' | 'unknown_class' | 'unknown_session' | 'month_outside_session' | 'due_date' | 'no_structure' | 'nothing_due' };

export type WantedLine = { studentId: string; headId: string; periodKey: string; a: LineAmounts };
export type WantedLines = { ok: true; structureId: string; students: number; lines: WantedLine[]; optionalHeadsWithNobody: string[] } | { ok: false; reason: 'no_structure' | 'nothing_due' };

// What a class's children owe for a month by the rules as they stand now: the structure in force, who uses each
// optional head, when each child joined, each child's approved concessions and the RTE tag. It writes nothing.
// Raising a month inserts these lines; a correction (C695) compares the lines already raised with them.
export async function dueLinesFor(db: PoolClient, schoolId: string, input: { classId: string; sessionId: string; session: SessionDates; month: string }): Promise<WantedLines> {
  const { session, month } = input;
  const monthStart = `${month}-01`;
  // The structure in force on the first of the month; if the session starts mid-month, on its first day.
  const structure = await structureInForce(db, schoolId, input.classId, input.sessionId, monthStart < session.start_date ? session.start_date : monthStart);
  if (!structure) return { ok: false, reason: 'no_structure' };
  const items = structure.items.filter((i) => i.amount_minor > 0);

  const heads = (await db.query(`select head_id, rte_covered, is_mandatory from fee_heads where school_id = $1 and head_id = any($2::uuid[])`, [schoolId, items.map((d) => d.head_id)])).rows as { head_id: string; rte_covered: boolean; is_mandatory: boolean }[];
  const rteCovered = new Map(heads.map((h) => [h.head_id, h.rte_covered]));
  const mandatory = new Map(heads.map((h) => [h.head_id, h.is_mandatory]));
  // Active students and those still waiting for consent (C162): a child owes fees before the parent's consent
  // is recorded; consent governs messages. Read through the billing function, so the list is the same whoever
  // presses the button (the consent gate hides a waiting student's record from the accountant).
  // A child the office has marked as left owes the months up to their last day; one who came back does not owe a month
  // they were away for from start to end (C700).
  const students = (await db.query(
    `select s.student_id, s.rte_admission from fee_billing_students() s
      where s.school_id = $1 and s.class_id = $2
        and (s.status in ('active', 'pending_consent') or exists (select 1 from fee_student_departures() d where d.student_id = s.student_id and d.back_on is null and d.left_on >= $3::date))
        and not exists (select 1 from fee_student_departures() d where d.student_id = s.student_id and d.left_on < $3::date and d.back_on >= $3::date + interval '1 month')
      order by s.name`,
    [schoolId, input.classId, monthStart]
  )).rows as { student_id: string; rte_admission: boolean }[];
  const ids = students.map((s) => s.student_id);
  // No row means the child was already here.
  const joined = new Map(((await db.query(`select student_id, joined_on::text as joined_on from fee_student_joined() where student_id = any($1::uuid[])`, [ids])).rows as { student_id: string; joined_on: string }[]).map((r) => [r.student_id, r.joined_on]));
  // Who uses which head this month, and since when.
  const uses = new Map<string, string>();
  for (const u of (await db.query(
    `select head_id, student_id, from_month::text as since from fee_head_students
      where school_id = $1 and student_id = any($2::uuid[]) and from_month <= $3::date and (to_month is null or to_month >= $3::date)
      order by from_month`,
    [schoolId, ids, monthStart]
  )).rows as { head_id: string; student_id: string; since: string }[]) uses.set(`${u.head_id}:${u.student_id}`, u.since);
  // A concession counts for the whole month it starts in, unless it takes over from one that held on the first.
  const concessions = (await db.query(
    `select concession_id, student_id, head_id, kind, percent_off::float8 as percent_off, amount_off_minor, mandatory_only
       from fee_concessions c
      where school_id = $1 and status = 'approved' and student_id = any($2::uuid[]) and valid_from < ($3::date + interval '1 month') and (valid_to is null or valid_to >= $3::date)
        and not exists (select 1 from fee_concessions b where b.school_id = c.school_id and b.student_id = c.student_id and b.status = 'approved' and b.kind = c.kind and b.head_id is not distinct from c.head_id
                           and b.valid_from <= $3::date and b.valid_to >= $3::date and b.valid_to < c.valid_from)
      order by created_at, concession_id`,
    [schoolId, ids, monthStart]
  )).rows as { concession_id: string; student_id: string; head_id: string | null; kind: string; percent_off: number | null; amount_off_minor: string | null; mandatory_only: boolean }[];

  const lines: WantedLine[] = [];
  for (const s of students) {
    const joinedOn = joined.get(s.student_id);
    const joinedMonth = joinedOn?.slice(0, 7);
    // Nothing is owed for the months before the month a child joined.
    if (joinedMonth && joinedMonth > month) continue;
    for (const d of items) {
      const since = mandatory.get(d.head_id) === true ? undefined : uses.get(`${d.head_id}:${s.student_id}`);
      if (mandatory.get(d.head_id) !== true && since === undefined) continue;
      // A child who starts in the middle of a period owes the running one, unless it is on the ledger already (the
      // insert skips it then).
      const periodKey =
        d.frequency === 'one_time'
          ? onceDueIn(month, since ?? joinedOn, session) ? 'once' : null
          : periodKeyFor(d.frequency, month, session) ?? (joinedMonth === month || since === monthStart ? runningPeriodKey(d.frequency, month, session) : null);
      if (periodKey === null) continue;
      const mine = concessions.filter((c) => c.student_id === s.student_id && (c.head_id === null || c.head_id === d.head_id) && (!c.mandatory_only || mandatory.get(d.head_id) === true)).map((c) => ({ concessionId: c.concession_id, kind: c.kind, percentOff: c.percent_off, amountOffMinor: c.amount_off_minor === null ? null : Number(c.amount_off_minor) }));
      // RTE covers the heads the school has marked as covered; any other head is charged as for every child.
      lines.push({ studentId: s.student_id, headId: d.head_id, periodKey, a: lineAmounts(d.amount_minor, mine, s.rte_admission && rteCovered.get(d.head_id) === true) });
    }
  }
  if (lines.length === 0 && !items.some((i) => periodKeyFor(i.frequency, month, session) !== null)) return { ok: false, reason: 'nothing_due' };
  const used = new Set([...uses.keys()].map((k) => k.split(':')[0]));
  const optionalHeadsWithNobody = items.filter((i) => mandatory.get(i.head_id) !== true && !used.has(i.head_id)).map((i) => i.head_name);
  return { ok: true, structureId: structure.structure_id, students: students.length, lines, optionalHeadsWithNobody };
}

export async function raiseDues(db: PoolClient, actor: Actor, input: { classId: string; sessionId: string; month: string; dueDate: string }): Promise<RaiseResult> {
  if (!FINANCE.includes(actor.role)) return { ok: false, reason: 'not_allowed' };
  if (!(await db.query(`select 1 from classes where school_id = $1 and class_id = $2`, [actor.schoolId, input.classId])).rows[0]) return { ok: false, reason: 'unknown_class' };
  const session = (await db.query(`select label, start_date::text as start_date, end_date::text as end_date from academic_sessions where school_id = $1 and session_id = $2`, [actor.schoolId, input.sessionId])).rows[0] as SessionDates | undefined;
  if (!session) return { ok: false, reason: 'unknown_session' };
  if (periodKeyFor('monthly', input.month, session) === null) return { ok: false, reason: 'month_outside_session' };
  const monthStart = `${input.month}-01`;
  // The due date is a real date, no earlier than the month it is for and no more than about two months after it.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.dueDate) || Number.isNaN(Date.parse(`${input.dueDate}T00:00:00Z`)) || input.dueDate < monthStart || (Date.parse(`${input.dueDate}T00:00:00Z`) - Date.parse(`${monthStart}T00:00:00Z`)) / 86_400_000 > 92) return { ok: false, reason: 'due_date' };
  // One class at a time: two people raising the same month wait for each other.
  await db.query(`select pg_advisory_xact_lock(hashtext($1))`, [`dues:${actor.schoolId}:${input.classId}:${input.month}`]);
  // The sibling rule is brought up to date first (C168): a child whose brother or sister has left no longer
  // has the concession from today, and a newly covered child gets a proposal (which applies to nothing until approved).
  await applySiblingRule(db, actor, indiaDate());
  const wanted = await dueLinesFor(db, actor.schoolId, { classId: input.classId, sessionId: input.sessionId, session, month: input.month });
  if (!wanted.ok) return wanted;
  const { structureId, students, lines, optionalHeadsWithNobody } = wanted;
  if (lines.length === 0) return { ok: true, raised: 0, alreadyThere: 0, students, grossMinor: 0, concessionMinor: 0, netMinor: 0, advanceUsedMinor: 0, optionalHeadsWithNobody };
  const inserted = await db.query(
    `insert into fees_ledger (school_id, student_id, head_id, period_key, structure_id, gross_minor, concession_minor, amount_minor, concession_detail, due_date)
     select $1, n.student_id, n.head_id, n.period_key, $2, n.gross, n.concession, n.net, n.detail, $3
       from unnest($4::uuid[], $5::uuid[], $6::text[], $7::bigint[], $8::bigint[], $9::bigint[], $10::jsonb[]) as n(student_id, head_id, period_key, gross, concession, net, detail)
     on conflict (school_id, student_id, head_id, period_key) where head_id is not null do nothing
     returning gross_minor, concession_minor, amount_minor`,
    [actor.schoolId, structureId, input.dueDate, lines.map((l) => l.studentId), lines.map((l) => l.headId), lines.map((l) => l.periodKey), lines.map((l) => l.a.grossMinor), lines.map((l) => l.a.concessionMinor), lines.map((l) => l.a.netMinor), lines.map((l) => JSON.stringify(l.a.detail))]
  );
  const sum = (k: string) => inserted.rows.reduce((t, r) => t + Number(r[k]), 0);
  const result = { ok: true as const, raised: inserted.rows.length, alreadyThere: lines.length - inserted.rows.length, students, grossMinor: sum('gross_minor'), concessionMinor: sum('concession_minor'), netMinor: sum('amount_minor'), advanceUsedMinor: 0, optionalHeadsWithNobody };
  if (result.raised > 0) await writeAuditLog(db, { schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'fees.dues_raised', targetType: 'fee_structures', targetId: structureId, beforeState: undefined, afterState: { classId: input.classId, month: input.month, dueDate: input.dueDate, lines: result.raised, grossMinor: result.grossMinor, concessionMinor: result.concessionMinor, netMinor: result.netMinor } });
  // What these children paid ahead pays the new dues at once (C697).
  result.advanceUsedMinor = (await useAdvances(db, actor, [...new Set(lines.map((l) => l.studentId))])).usedMinor;
  return result;
}

export type DueLine = { fee_id: string; student_id: string; student_name: string; head_name: string; period_key: string; gross_minor: number; concession_minor: number; net_minor: number; due_date: string; status: string; kinds: string[] };

// Every period key that can fall due in a month of a session, whatever the head's frequency.
export function periodKeysIn(month: string, session: SessionDates): string[] {
  return (['monthly', 'quarterly', 'half_yearly', 'annual', 'one_time'] as const).map((f) => periodKeyFor(f, month, session)).filter((k): k is string => k !== null);
}

// Whether any of these children has dues of a month on the ledger already: those keep their amounts, and what is missing
// comes only when the month is raised or checked again. A "once" line says nothing about a month.
export async function monthRaisedFor(db: PoolClient, schoolId: string, studentIds: readonly string[], month: string): Promise<boolean> {
  const sessions = (await db.query(`select label, start_date::text as start_date, end_date::text as end_date from academic_sessions where school_id = $1`, [schoolId])).rows as SessionDates[];
  const keys = sessions.flatMap((s) => periodKeysIn(month, s)).filter((k) => k !== 'once');
  return Boolean((await db.query(`select 1 from fees_ledger where school_id = $1 and student_id = any($2::uuid[]) and period_key = any($3::text[]) limit 1`, [schoolId, studentIds, keys])).rows[0]);
}

// The keys a month can hold outside its usual ones: the running periods, and "once".
export const lateKeysIn = (month: string, session: SessionDates): string[] => [...(['quarterly', 'half_yearly', 'annual'] as const).map((f) => runningPeriodKey(f, month, session)).filter((k): k is string => k !== null), 'once'];
// Whether the line `l` is of a child who started in a month (joined, or was put on the head from it, by mistake or not):
// its running period and "once" line were raised then. `month` is the parameter holding the month's first day.
export const startedInSql = (month: string) => `(exists (select 1 from fee_student_joined() j where j.student_id = l.student_id and date_trunc('month', j.joined_on) = ${month}::date)
        or exists (select 1 from fee_head_students u where u.school_id = l.school_id and u.student_id = l.student_id and u.head_id = l.head_id and u.from_month = ${month}::date))`;

// A class's raised lines for the periods given (see periodKeysIn). With `late`, also the running period or "once" line
// of a child who started in that month: those are raised outside the usual month.
export async function duesFor(db: PoolClient, schoolId: string, classId: string, periodKeys: readonly string[], late?: { month: string; session: SessionDates }): Promise<DueLine[]> {
  const lateKeys = late ? lateKeysIn(late.month, late.session) : [];
  const { rows } = await db.query(
    `select l.fee_id, l.student_id, st.name as student_name, h.name as head_name, l.period_key, l.gross_minor, l.concession_minor, l.amount_minor as net_minor, l.due_date::text as due_date, l.status::text as status,
            coalesce((select jsonb_agg(distinct d->>'kind') from jsonb_array_elements(l.concession_detail) d), '[]'::jsonb) as kinds
       from fees_ledger l
       join fee_billing_students() st on st.school_id = l.school_id and st.student_id = l.student_id
       join fee_heads h on h.school_id = l.school_id and h.head_id = l.head_id
      where l.school_id = $1 and st.class_id = $2 and (l.period_key = any($3::text[])
         or (l.period_key = any($4::text[]) and ${startedInSql('$5')}))
      order by st.name, lower(h.name)`,
    [schoolId, classId, periodKeys, lateKeys, late ? `${late.month}-01` : null]
  );
  return rows.map((r) => ({ ...r, gross_minor: Number(r.gross_minor), concession_minor: Number(r.concession_minor), net_minor: Number(r.net_minor) }));
}

// The reconciliation rule for dues (docs/23 §3 rule 2), as one query: the
// lines whose gross, concession and net do not add up, or whose concession
// detail does not sum to the concession. It must return no row.
export async function duesThatDoNotAddUp(db: PoolClient, schoolId: string): Promise<{ fee_id: string }[]> {
  return (await db.query(
    `select fee_id from fees_ledger l
      where school_id = $1 and (gross_minor - concession_minor <> amount_minor
         or (head_id is not null and concession_minor <> coalesce((select sum((d->>'minor')::bigint) from jsonb_array_elements(l.concession_detail) d), 0)))`,
    [schoolId]
  )).rows;
}
