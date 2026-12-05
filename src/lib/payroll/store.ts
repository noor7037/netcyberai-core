import type { PoolClient } from 'pg';
import { writeAuditLog } from '@/lib/audit/log';
import type { StaffRole } from '@/lib/auth/types';
import { schoolCalendar } from '@/lib/payments/upi';
import { isIsoDate } from '@/lib/time/india';
import {
  PRESENCE_ROLES, isWorkingDay, loadConfig, localParts, monthDays, presenceActive, schoolTimezone, type Calendar,
} from '@/lib/staff/presence';
import {
  MAX_PAISE, absentDaysFrom, arrearsDue, basisDaysFor, computePayee, headKey, isMonth, monthEnd, monthStart, ruleInForce, slabsInForce, slabsProblem, totalsOf,
  type Blocker, type OutLine, type PaidMonth, type PtSlab, type SalaryLine, type StatutoryRule, type Warning,
} from './rules';

type Sql = Pick<PoolClient, 'query'>;
export type Actor = { schoolId: string; userId: string; role: StaffRole };

// Payroll's database side (C573). The pure arithmetic is rules.ts. Who may do what is held twice: here, for a plain
// answer, and in the database (row level security, and the triggers on payroll_runs that hold the steps by role, the
// maker-checker rule and the paid month that never changes).

export const PAYROLL_OFFICE: readonly string[] = ['accountant', 'principal', 'school_admin'];
export const CHECKERS: readonly string[] = ['accountant', 'school_admin'];
export const APPROVERS: readonly string[] = ['principal', 'school_admin'];
export const PAYERS: readonly string[] = ['accountant', 'school_admin'];
export const isOffice = (role: string) => PAYROLL_OFFICE.includes(role);

const num = (v: unknown) => Number(v ?? 0);
const iso = (v: unknown) => (v ? new Date(v as string).toISOString() : null);
const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim();
const validDate = (v: unknown): v is string => isIsoDate(v) && v >= '2000-01-01' && v <= '2100-12-31';
const minor = (v: unknown, max = MAX_PAISE): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max;

// ---- people -----------------------------------------------------------------------------------------------------------

export type Payee = { payeeId: string; userId: string | null; name: string; role: string | null; designation: string | null; active: boolean };

// Every staff user of the school is a payee, made here the first time they are seen and never removed (the office makes one
// inactive). A name is kept as the account has it. Returns how many were added.
export async function syncPayees(db: Sql, actor: Actor): Promise<number> {
  const r = await db.query(
    `insert into payroll_payees (school_id, user_id, display_name, created_by)
     select u.school_id, u.user_id, left(btrim(u.display_name), 120), $2
       from users u
      where u.school_id = $1 and u.is_active and u.role::text = any($3::text[]) and btrim(u.display_name) <> ''
        and not exists (select 1 from payroll_payees p where p.school_id = u.school_id and p.user_id = u.user_id)`,
    [actor.schoolId, actor.userId, [...PRESENCE_ROLES]]
  );
  await db.query(
    `update payroll_payees p set display_name = left(btrim(u.display_name), 120)
       from users u where p.school_id = $1 and u.school_id = p.school_id and u.user_id = p.user_id and btrim(u.display_name) <> '' and p.display_name <> left(btrim(u.display_name), 120)`,
    [actor.schoolId]
  );
  return r.rowCount ?? 0;
}

// How many staff users have no payee yet (shown on the People tab).
export async function unsyncedCount(db: Sql, schoolId: string): Promise<number> {
  const { rows } = await db.query(
    `select count(*)::int as n from users u where u.school_id = $1 and u.is_active and u.role::text = any($2::text[]) and btrim(u.display_name) <> ''
        and not exists (select 1 from payroll_payees p where p.school_id = u.school_id and p.user_id = u.user_id)`,
    [schoolId, [...PRESENCE_ROLES]]
  );
  return num(rows[0]?.n);
}

export type Flags = { pfApplicable: boolean; esiApplicable: boolean; ptApplicable: boolean; ptState: string | null; tdsMinor: number };
export type HeadRow = SalaryLine & { lineId: string };
export type PayeeCard = Payee & { flags: Flags; heads: HeadRow[] };

const rowToHead = (r: Record<string, unknown>): HeadRow => ({
  lineId: r.line_id as string, headName: r.head_name as string, kind: r.kind as 'earning' | 'deduction', calc: r.calc as 'fixed' | 'percent',
  amountMinor: r.amount_minor === null ? null : num(r.amount_minor), percentBp: r.percent_bp === null ? null : num(r.percent_bp), ofHeads: (r.of_heads as string[] | null) ?? null,
  countsForStatutory: Boolean(r.counts_for_statutory), effectiveFrom: r.effective_from as string, createdAt: new Date(r.created_at as string).toISOString(),
});

export async function listPayees(db: Sql, schoolId: string): Promise<PayeeCard[]> {
  const [people, flags, heads] = await Promise.all([
    db.query(`select p.payee_id, p.user_id, p.display_name, p.designation, p.active, u.role::text as role from payroll_payees p left join users u on u.school_id = p.school_id and u.user_id = p.user_id where p.school_id = $1 order by p.display_name, p.payee_id`, [schoolId]),
    db.query(`select payee_id, pf_applicable, esi_applicable, pt_applicable, pt_state, tds_minor from payroll_payee_flags where school_id = $1`, [schoolId]),
    db.query(`select line_id, payee_id, head_name, kind, calc, amount_minor, percent_bp, of_heads, counts_for_statutory, effective_from::text as effective_from, created_at from payroll_salary_lines where school_id = $1 order by created_at, line_id`, [schoolId]),
  ]);
  const flagBy = new Map((flags.rows as Record<string, unknown>[]).map((f) => [f.payee_id as string, f]));
  const headsBy = new Map<string, HeadRow[]>();
  for (const h of heads.rows as Record<string, unknown>[]) headsBy.set(h.payee_id as string, [...(headsBy.get(h.payee_id as string) ?? []), rowToHead(h)]);
  return (people.rows as Record<string, unknown>[]).map((p) => {
    const f = flagBy.get(p.payee_id as string);
    return {
      payeeId: p.payee_id as string, userId: (p.user_id as string | null) ?? null, name: p.display_name as string, role: (p.role as string | null) ?? null, designation: (p.designation as string | null) ?? null, active: Boolean(p.active),
      flags: { pfApplicable: Boolean(f?.pf_applicable), esiApplicable: Boolean(f?.esi_applicable), ptApplicable: Boolean(f?.pt_applicable), ptState: (f?.pt_state as string | null) ?? null, tdsMinor: num(f?.tds_minor) },
      heads: headsBy.get(p.payee_id as string) ?? [],
    };
  });
}

const payeeOf = async (db: Sql, schoolId: string, payeeId: string) =>
  (await db.query(`select payee_id, user_id, active from payroll_payees where school_id = $1 and payee_id = $2`, [schoolId, payeeId])).rows[0] as { payee_id: string; user_id: string | null; active: boolean } | undefined;

export type Done = { ok: true } | { ok: false; reason: string };

export async function addPayee(db: Sql, actor: Actor, input: { name: string; designation?: string | null }): Promise<{ ok: true; payeeId: string } | { ok: false; reason: string }> {
  if (!isOffice(actor.role)) return { ok: false, reason: 'not_allowed' };
  const name = oneLine(String(input.name ?? ''));
  const designation = input.designation ? oneLine(String(input.designation)) : null;
  if (name.length < 1 || name.length > 120 || (designation !== null && designation.length > 80)) return { ok: false, reason: 'name' };
  const { rows } = await db.query(`insert into payroll_payees (school_id, display_name, designation, created_by) values ($1, $2, $3, $4) returning payee_id`, [actor.schoolId, name, designation, actor.userId]);
  await writeAuditLog(db, { schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'payroll.payee_added', targetType: 'payroll_payees', targetId: rows[0].payee_id, afterState: { designationGiven: designation !== null && designation !== undefined && designation !== '' } });
  return { ok: true, payeeId: rows[0].payee_id };
}

export async function setPayeeActive(db: Sql, actor: Actor, payeeId: string, active: boolean): Promise<Done> {
  if (!isOffice(actor.role)) return { ok: false, reason: 'not_allowed' };
  const p = await payeeOf(db, actor.schoolId, payeeId);
  if (!p) return { ok: false, reason: 'person' };
  await db.query(`update payroll_payees set active = $3 where school_id = $1 and payee_id = $2`, [actor.schoolId, payeeId, active]);
  await writeAuditLog(db, { schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'payroll.payee_active', targetType: 'payroll_payees', targetId: payeeId, afterState: { active } });
  return { ok: true };
}

export type HeadInput = { headName: string; kind: string; calc: string; amountMinor?: number; percentBp?: number; ofHeads?: string[]; countsForStatutory?: boolean; effectiveFrom: string };
// A head, from a date. Never changes an earlier row: a rise is a new row. A person's own pay is never set by themselves.
export async function addSalaryLine(db: Sql, actor: Actor, payeeId: string, input: HeadInput): Promise<Done> {
  if (!isOffice(actor.role)) return { ok: false, reason: 'not_allowed' };
  const p = await payeeOf(db, actor.schoolId, payeeId);
  if (!p) return { ok: false, reason: 'person' };
  if (p.user_id === actor.userId) return { ok: false, reason: 'own' };
  const headName = oneLine(String(input.headName ?? ''));
  if (headName.length < 1 || headName.length > 60) return { ok: false, reason: 'head' };
  if (input.kind !== 'earning' && input.kind !== 'deduction') return { ok: false, reason: 'kind' };
  if (!validDate(input.effectiveFrom)) return { ok: false, reason: 'date' };
  let amount: number | null = null;
  let percent: number | null = null;
  let of: string[] | null = null;
  if (input.calc === 'fixed') {
    if (!minor(input.amountMinor)) return { ok: false, reason: 'amount' };
    amount = input.amountMinor;
  } else if (input.calc === 'percent') {
    const names = Array.isArray(input.ofHeads) ? input.ofHeads.map((n) => oneLine(String(n))).filter(Boolean) : [];
    if (!minor(input.percentBp, 1_000_000) || names.length < 1 || names.length > 10 || names.some((n) => n.length > 60) || names.some((n) => headKey(n) === headKey(headName))) return { ok: false, reason: 'percent' };
    percent = input.percentBp;
    of = names;
  } else return { ok: false, reason: 'calc' };
  const counts = input.kind === 'earning' && input.countsForStatutory === true;
  const { rows } = await db.query(
    `insert into payroll_salary_lines (school_id, payee_id, head_name, kind, calc, amount_minor, percent_bp, of_heads, counts_for_statutory, effective_from, created_by)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::date, $11) returning line_id`,
    [actor.schoolId, payeeId, headName, input.kind, input.calc, amount, percent, of, counts, input.effectiveFrom, actor.userId]
  );
  await writeAuditLog(db, {
    schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'payroll.salary_line_added', targetType: 'payroll_salary_lines', targetId: rows[0].line_id,
    afterState: { payeeId, kind: input.kind, calc: input.calc, amountMinor: amount, percentBp: percent, ofHeads: of, countsForStatutory: counts, effectiveFrom: input.effectiveFrom },
  });
  return { ok: true };
}

export async function saveFlags(db: Sql, actor: Actor, payeeId: string, input: Partial<Flags>): Promise<Done> {
  if (!isOffice(actor.role)) return { ok: false, reason: 'not_allowed' };
  const p = await payeeOf(db, actor.schoolId, payeeId);
  if (!p) return { ok: false, reason: 'person' };
  if (p.user_id === actor.userId) return { ok: false, reason: 'own' };
  const cur = (await db.query(`select pf_applicable, esi_applicable, pt_applicable, pt_state, tds_minor from payroll_payee_flags where school_id = $1 and payee_id = $2`, [actor.schoolId, payeeId])).rows[0];
  const next: Flags = {
    pfApplicable: input.pfApplicable ?? Boolean(cur?.pf_applicable), esiApplicable: input.esiApplicable ?? Boolean(cur?.esi_applicable), ptApplicable: input.ptApplicable ?? Boolean(cur?.pt_applicable),
    ptState: input.ptState === undefined ? ((cur?.pt_state as string | null) ?? null) : input.ptState === null || input.ptState === '' ? null : oneLine(String(input.ptState)),
    tdsMinor: input.tdsMinor ?? num(cur?.tds_minor),
  };
  if (typeof next.pfApplicable !== 'boolean' || typeof next.esiApplicable !== 'boolean' || typeof next.ptApplicable !== 'boolean') return { ok: false, reason: 'flag' };
  if (!minor(next.tdsMinor)) return { ok: false, reason: 'amount' };
  if (next.ptState !== null && (next.ptState.length < 2 || next.ptState.length > 60)) return { ok: false, reason: 'state' };
  if (next.ptApplicable && next.ptState === null) return { ok: false, reason: 'state' };
  await db.query(
    `insert into payroll_payee_flags (school_id, payee_id, pf_applicable, esi_applicable, pt_applicable, pt_state, tds_minor, updated_by) values ($1, $2, $3, $4, $5, $6, $7, $8)
     on conflict (school_id, payee_id) do update set pf_applicable = excluded.pf_applicable, esi_applicable = excluded.esi_applicable, pt_applicable = excluded.pt_applicable,
       pt_state = excluded.pt_state, tds_minor = excluded.tds_minor, updated_by = excluded.updated_by, updated_at = now()`,
    [actor.schoolId, payeeId, next.pfApplicable, next.esiApplicable, next.ptApplicable, next.ptState, next.tdsMinor, actor.userId]
  );
  await writeAuditLog(db, {
    schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'payroll.flags_saved', targetType: 'payroll_payee_flags', targetId: payeeId,
    beforeState: cur ? { pf: cur.pf_applicable, esi: cur.esi_applicable, pt: cur.pt_applicable, ptState: cur.pt_state, tdsMinor: num(cur.tds_minor) } : undefined,
    afterState: { pf: next.pfApplicable, esi: next.esiApplicable, pt: next.ptApplicable, ptState: next.ptState, tdsMinor: next.tdsMinor },
  });
  return { ok: true };
}

export type PayrollSettings = { lopBasis: 'calendar_days' | 'working_days' };
export async function loadSettings(db: Sql, schoolId: string): Promise<PayrollSettings> {
  const r = (await db.query(`select lop_basis from payroll_settings where school_id = $1`, [schoolId])).rows[0];
  return { lopBasis: r?.lop_basis === 'working_days' ? 'working_days' : 'calendar_days' };
}
export async function saveSettings(db: Sql, actor: Actor, input: { lopBasis: string }): Promise<Done> {
  if (!isOffice(actor.role)) return { ok: false, reason: 'not_allowed' };
  if (input.lopBasis !== 'calendar_days' && input.lopBasis !== 'working_days') return { ok: false, reason: 'basis' };
  const before = await loadSettings(db, actor.schoolId);
  await db.query(
    `insert into payroll_settings (school_id, lop_basis, updated_by) values ($1, $2, $3) on conflict (school_id) do update set lop_basis = excluded.lop_basis, updated_by = excluded.updated_by, updated_at = now()`,
    [actor.schoolId, input.lopBasis, actor.userId]
  );
  await writeAuditLog(db, { schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'payroll.settings_saved', targetType: 'payroll_settings', targetId: actor.schoolId, beforeState: before ? { lopBasis: (before as { lopBasis?: string }).lopBasis ?? null } : null, afterState: { lopBasis: input.lopBasis } });
  return { ok: true };
}

// ---- statutory rules (NetCyberAI's, and a school's own professional tax table) ------------------------------------------

export type RuleRow = StatutoryRule & { ruleId: string; source: string };
export type SlabRow = PtSlab & { slabId: string; source: string };
export async function loadRules(db: Sql): Promise<{ rules: RuleRow[]; slabs: SlabRow[] }> {
  const [r, s] = await Promise.all([
    db.query(`select rule_id, kind, employee_bp, employer_bp, wage_ceiling_minor, ceiling_mode, source, effective_from::text as effective_from, created_at from payroll_statutory_rules order by effective_from, created_at`),
    db.query(`select slab_id, school_id, state, from_minor, to_minor, amount_minor, source, effective_from::text as effective_from, created_at from payroll_pt_slabs order by lower(btrim(state)), effective_from, from_minor`),
  ]);
  return {
    rules: (r.rows as Record<string, unknown>[]).map((x) => ({
      ruleId: x.rule_id as string, kind: x.kind as 'pf' | 'esi', employeeBp: num(x.employee_bp), employerBp: num(x.employer_bp), wageCeilingMinor: x.wage_ceiling_minor === null ? null : num(x.wage_ceiling_minor),
      ceilingMode: x.ceiling_mode as 'cap' | 'cutoff', effectiveFrom: x.effective_from as string, createdAt: new Date(x.created_at as string).toISOString(), source: x.source as string,
    })),
    slabs: (s.rows as Record<string, unknown>[]).map((x) => ({
      slabId: x.slab_id as string, schoolId: (x.school_id as string | null) ?? null, state: x.state as string, fromMinor: num(x.from_minor), toMinor: x.to_minor === null ? null : num(x.to_minor), amountMinor: num(x.amount_minor),
      effectiveFrom: x.effective_from as string, createdAt: new Date(x.created_at as string).toISOString(), source: x.source as string,
    })),
  };
}

export type RuleInput = { kind: string; employeeBp: number; employerBp: number; wageCeilingMinor?: number | null; ceilingMode: string; source: string; effectiveFrom: string };
// NetCyberAI types a rule, in Control, as the platform role: with the notification or Act it comes from and the date it applies from.
export async function addStatutoryRule(db: Sql, by: { userId: string }, input: RuleInput): Promise<Done> {
  const source = oneLine(String(input.source ?? ''));
  if (input.kind !== 'pf' && input.kind !== 'esi') return { ok: false, reason: 'kind' };
  if (!minor(input.employeeBp, 10_000) || !minor(input.employerBp, 10_000)) return { ok: false, reason: 'rate' };
  if (input.ceilingMode !== 'cap' && input.ceilingMode !== 'cutoff') return { ok: false, reason: 'ceiling_mode' };
  const ceiling = input.wageCeilingMinor ?? null;
  if (ceiling !== null && (!minor(ceiling) || ceiling === 0)) return { ok: false, reason: 'ceiling' };
  if (input.ceilingMode === 'cutoff' && ceiling === null) return { ok: false, reason: 'ceiling' };
  if (source.length < 10 || source.length > 500) return { ok: false, reason: 'source' };
  if (!validDate(input.effectiveFrom)) return { ok: false, reason: 'date' };
  const { rows } = await db.query(
    `insert into payroll_statutory_rules (kind, employee_bp, employer_bp, wage_ceiling_minor, ceiling_mode, source, effective_from, typed_by) values ($1, $2, $3, $4, $5, $6, $7::date, $8) returning rule_id`,
    [input.kind, input.employeeBp, input.employerBp, ceiling, input.ceilingMode, source, input.effectiveFrom, by.userId]
  );
  await writeAuditLog(db, {
    schoolId: null, actorUserId: by.userId, actorRole: null, eventAction: 'payroll.rule_added', targetType: 'payroll_statutory_rules', targetId: rows[0].rule_id,
    afterState: { kind: input.kind, employeeBp: input.employeeBp, employerBp: input.employerBp, wageCeilingMinor: ceiling, ceilingMode: input.ceilingMode, effectiveFrom: input.effectiveFrom, source },
  });
  return { ok: true };
}

export type SlabInput = { state: string; effectiveFrom: string; source: string; slabs: { fromMinor: number; toMinor: number | null; amountMinor: number }[] };
// A professional tax table for one state from a date: NetCyberAI's (schoolId null, the platform role) or a school's own.
export async function addPtTable(db: Sql, by: { userId: string; schoolId: string | null; role: StaffRole | null }, input: SlabInput): Promise<Done> {
  if (by.schoolId !== null && !(by.role && isOffice(by.role))) return { ok: false, reason: 'not_allowed' };
  const state = oneLine(String(input.state ?? ''));
  const source = oneLine(String(input.source ?? ''));
  if (state.length < 2 || state.length > 60) return { ok: false, reason: 'state' };
  if (source.length < 10 || source.length > 500) return { ok: false, reason: 'source' };
  if (!validDate(input.effectiveFrom)) return { ok: false, reason: 'date' };
  const slabs = Array.isArray(input.slabs) ? input.slabs : [];
  const problem = slabsProblem(slabs);
  if (problem) return { ok: false, reason: `slabs_${problem}` };
  for (const s of slabs) {
    await db.query(`insert into payroll_pt_slabs (school_id, state, from_minor, to_minor, amount_minor, source, effective_from, typed_by) values ($1, $2, $3, $4, $5, $6, $7::date, $8)`, [by.schoolId, state, s.fromMinor, s.toMinor, s.amountMinor, source, input.effectiveFrom, by.userId]);
  }
  await writeAuditLog(db, {
    schoolId: by.schoolId, actorUserId: by.userId, actorRole: by.role, eventAction: 'payroll.pt_table_added', targetType: 'payroll_pt_slabs', targetId: by.schoolId ?? undefined,
    afterState: { state, effectiveFrom: input.effectiveFrom, source, slabs },
  });
  return { ok: true };
}

// ---- computing a month ------------------------------------------------------------------------------------------------

export type RunBlocker = Blocker | { code: 'attendance_open'; closedThrough: string | null };
export type PayeeNotes = { blockers: Blocker[]; warnings: Warning[]; lopSource: 'presence' | 'typed' | 'none'; lopReason: string | null };
type Computed = {
  basisDays: number; lopBasis: 'calendar_days' | 'working_days'; presenceMode: 'tracked' | 'not_tracked'; trackingFrom: string | null; runBlockers: RunBlocker[];
  people: { payee: Payee; result: ReturnType<typeof computePayee>; notes: PayeeNotes }[];
  skipped: { payeeId: string; name: string }[];
};

async function computeMonth(db: Sql, schoolId: string, month: string, runId: string | null): Promise<Computed> {
  const settings = await loadSettings(db, schoolId);
  const calendar = (await schoolCalendar(db, schoolId)) as Calendar;
  const isWorking = (d: string) => isWorkingDay(calendar, d);
  const cfg = await loadConfig(db, schoolId);
  const end = monthEnd(month);
  const tracked = presenceActive(cfg) && cfg.trackingFrom !== null && cfg.trackingFrom <= end;
  const runBlockers: RunBlocker[] = [];
  if (tracked && (cfg.closedThrough === null || cfg.closedThrough < end)) runBlockers.push({ code: 'attendance_open', closedThrough: cfg.closedThrough });
  const basisDays = basisDaysFor(month, settings.lopBasis, isWorking);
  const [people, rules, inputs, adjustments, paid] = await Promise.all([
    listPayees(db, schoolId),
    loadRules(db),
    runId ? db.query(`select payee_id, lop_days, reason from payroll_run_inputs where school_id = $1 and run_id = $2`, [schoolId, runId]) : Promise.resolve({ rows: [] }),
    runId ? db.query(`select payee_id, head_name, kind, amount_minor from payroll_run_adjustments where school_id = $1 and run_id = $2 order by created_at, adjustment_id`, [schoolId, runId]) : Promise.resolve({ rows: [] }),
    db.query(
      `select r.month::text as month, l.payee_id, l.source, l.kind, l.amount_minor, l.for_month::text as for_month
         from payroll_runs r join payroll_run_lines l on l.school_id = r.school_id and l.run_id = r.run_id
        where r.school_id = $1 and r.state in ('approved', 'paid') and r.month < $2::date and ($3::uuid is null or r.run_id <> $3::uuid) and l.kind <> 'employer'`,
      [schoolId, monthStart(month), runId]
    ),
  ]);
  const paidRuns = (await db.query(`select month::text as month from payroll_runs where school_id = $1 and state in ('approved', 'paid') and month < $2::date and ($3::uuid is null or run_id <> $3::uuid)`, [schoolId, monthStart(month), runId])).rows.map((r) => (r.month as string).slice(0, 7));

  const lopTyped = new Map((inputs.rows as Record<string, unknown>[]).map((r) => [r.payee_id as string, { days: num(r.lop_days), reason: r.reason as string }]));
  const adjBy = new Map<string, { headName: string; kind: 'earning' | 'deduction'; amountMinor: number }[]>();
  for (const a of adjustments.rows as Record<string, unknown>[]) adjBy.set(a.payee_id as string, [...(adjBy.get(a.payee_id as string) ?? []), { headName: a.head_name as string, kind: a.kind as 'earning' | 'deduction', amountMinor: num(a.amount_minor) }]);
  const pf = ruleInForce(rules.rules, 'pf', month);
  const esi = ruleInForce(rules.rules, 'esi', month);

  const out: Computed['people'] = [];
  const skipped: Computed['skipped'] = [];
  for (const p of people) {
    if (!p.active) continue;
    if (p.heads.length === 0) {
      skipped.push({ payeeId: p.payeeId, name: p.name });
      continue;
    }
    const lines: SalaryLine[] = p.heads;
    // Not in the month at all: every head starts later.
    if (!lines.some((l) => l.effectiveFrom <= end)) {
      skipped.push({ payeeId: p.payeeId, name: p.name });
      continue;
    }
    const paidMonths: PaidMonth[] = paidRuns.map((m) => {
      const mine = (paid.rows as Record<string, unknown>[]).filter((l) => l.payee_id === p.payeeId);
      const base = mine.filter((l) => (l.month as string).slice(0, 7) === m && l.source === 'salary' && l.kind === 'earning').reduce((s, l) => s + num(l.amount_minor), 0);
      const arrears = mine.filter((l) => l.source === 'arrears' && l.for_month && (l.for_month as string).slice(0, 7) === m).reduce((s, l) => s + (l.kind === 'earning' ? num(l.amount_minor) : -num(l.amount_minor)), 0);
      return { month: m, paidBaseMinor: base, arrearsPaidMinor: arrears };
    });
    const typed = lopTyped.get(p.payeeId);
    let lopDays = 0;
    let lopSource: PayeeNotes['lopSource'] = 'none';
    // A person with attendance is cut only from it; typed days are for those it does not cover (presence off, or no login).
    if (typed && (!tracked || p.userId === null)) {
      lopDays = typed.days;
      lopSource = 'typed';
    } else if (tracked && p.userId) {
      lopDays = absentDaysFrom(await monthDays(db, schoolId, p.userId, month), cfg.trackingFrom, isWorking);
      lopSource = 'presence';
    }
    const result = computePayee({
      month, basisDays, lines, lopDays, lopSource,
      flags: { pf: p.flags.pfApplicable, esi: p.flags.esiApplicable, pt: p.flags.ptApplicable, ptState: p.flags.ptState, tdsMinor: p.flags.tdsMinor },
      pf, esi, ptSlabs: p.flags.ptState ? slabsInForce(rules.slabs, p.flags.ptState, month, schoolId) : [],
      adjustments: adjBy.get(p.payeeId) ?? [], arrears: arrearsDue(lines, paidMonths, month),
    });
    out.push({ payee: p, result, notes: { blockers: result.blockers, warnings: result.warnings, lopSource, lopReason: lopSource === 'typed' ? (typed?.reason ?? null) : null } });
  }
  return { basisDays, lopBasis: settings.lopBasis, presenceMode: tracked ? 'tracked' : 'not_tracked', trackingFrom: cfg.trackingFrom, runBlockers, people: out, skipped };
}

// ---- runs --------------------------------------------------------------------------------------------------------------

export type RunState = 'draft' | 'checked' | 'approved' | 'paid';
export type RunHeader = {
  runId: string; month: string; state: RunState; lopBasis: string; presenceMode: 'tracked' | 'not_tracked'; trackingFrom: string | null;
  preparedBy: string | null; checkedBy: string | null; checkedAt: string | null; approvedBy: string | null; approvedAt: string | null; paidAt: string | null; paidRef: string | null; redrafts: number;
};
const rowToRun = (r: Record<string, unknown>): RunHeader => ({
  runId: r.run_id as string, month: (r.month as string).slice(0, 7), state: r.state as RunState, lopBasis: r.lop_basis as string, presenceMode: r.presence_mode as 'tracked' | 'not_tracked', trackingFrom: (r.tracking_from as string | null) ?? null,
  preparedBy: (r.prepared_by as string | null) ?? null, checkedBy: (r.checked_by as string | null) ?? null, checkedAt: iso(r.checked_at), approvedBy: (r.approved_by as string | null) ?? null, approvedAt: iso(r.approved_at),
  paidAt: iso(r.paid_at), paidRef: (r.paid_ref as string | null) ?? null, redrafts: num(r.redrafts),
});
const RUN_COLS = `run_id, month::text as month, state, lop_basis, presence_mode, tracking_from::text as tracking_from, prepared_by, checked_by, checked_at, approved_by, approved_at, paid_at, paid_ref, redrafts`;

export async function listRuns(db: Sql, schoolId: string): Promise<RunHeader[]> {
  return (await db.query(`select ${RUN_COLS} from payroll_runs where school_id = $1 order by month desc limit 36`, [schoolId])).rows.map(rowToRun);
}
async function loadRun(db: Sql, schoolId: string, runId: string, lock = false): Promise<RunHeader | null> {
  if (!/^[0-9a-f-]{36}$/i.test(runId)) return null;
  const r = (await db.query(`select ${RUN_COLS} from payroll_runs where school_id = $1 and run_id = $2${lock ? ' for update' : ''}`, [schoolId, runId])).rows[0];
  return r ? rowToRun(r) : null;
}
const event = (db: Sql, actor: Actor, runId: string, action: string, note: string | null = null) =>
  db.query(`insert into payroll_run_events (school_id, run_id, action, actor_user_id, actor_role, note) values ($1, $2, $3, $4, $5, $6)`, [actor.schoolId, runId, action, actor.userId, actor.role, note]);
const audit = (db: Sql, actor: Actor, action: string, runId: string, after: Record<string, unknown>, before?: Record<string, unknown>) =>
  writeAuditLog(db, { schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: `payroll.${action}`, targetType: 'payroll_runs', targetId: runId, afterState: after, ...(before ? { beforeState: before } : {}) });

// Work the month out and write it into the draft (its people and lines are replaced; the typed days and one-off lines stay).
async function persist(db: Sql, actor: Actor, run: RunHeader): Promise<Computed> {
  const c = await computeMonth(db, actor.schoolId, run.month, run.runId);
  await db.query(`delete from payroll_run_lines where school_id = $1 and run_id = $2`, [actor.schoolId, run.runId]);
  await db.query(`delete from payroll_run_payees where school_id = $1 and run_id = $2`, [actor.schoolId, run.runId]);
  for (const p of c.people) {
    await db.query(`insert into payroll_run_payees (school_id, run_id, payee_id, payee_user_id, display_name, designation, notes) values ($1, $2, $3, $4, $5, $6, $7::jsonb)`, [actor.schoolId, run.runId, p.payee.payeeId, p.payee.userId, p.payee.name, p.payee.designation, JSON.stringify(p.notes)]);
    let order = 0;
    for (const l of p.result.lines) {
      order += 1;
      await db.query(
        `insert into payroll_run_lines (school_id, run_id, payee_id, payee_user_id, head_name, kind, source, amount_minor, lop_days, basis_days, for_month, note, sort_order) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::date, $12, $13)`,
        [actor.schoolId, run.runId, p.payee.payeeId, p.payee.userId, l.headName, l.kind, l.source, l.amountMinor, l.lopDays ?? null, l.basisDays ?? null, l.forMonth ?? null, l.note ?? null, order]
      );
    }
  }
  await db.query(`update payroll_runs set lop_basis = $3, presence_mode = $4, tracking_from = $5 where school_id = $1 and run_id = $2`, [actor.schoolId, run.runId, c.lopBasis, c.presenceMode, c.trackingFrom]);
  return c;
}

export type Drafted = { ok: true; runId: string; created: boolean; backToDraft: boolean } | { ok: false; reason: string };
// Draft a month: a new run, or the same month worked out again (a checked month goes back to a draft, its history kept).
export async function draftRun(db: Sql, actor: Actor, month: string, now: Date = new Date()): Promise<Drafted> {
  if (!isOffice(actor.role)) return { ok: false, reason: 'not_allowed' };
  if (!isMonth(month)) return { ok: false, reason: 'month' };
  const thisMonth = localParts(now, await schoolTimezone(db, actor.schoolId)).date.slice(0, 7);
  if (month > thisMonth) return { ok: false, reason: 'future' };
  await syncPayees(db, actor);
  let run = (await db.query(`select ${RUN_COLS} from payroll_runs where school_id = $1 and month = $2::date for update`, [actor.schoolId, monthStart(month)])).rows[0] as Record<string, unknown> | undefined;
  let created = false;
  let backToDraft = false;
  let header: RunHeader;
  if (!run) {
    const settings = await loadSettings(db, actor.schoolId);
    const ins = await db.query(`insert into payroll_runs (school_id, month, lop_basis, presence_mode, prepared_by) values ($1, $2::date, $3, 'not_tracked', $4) returning ${RUN_COLS}`, [actor.schoolId, monthStart(month), settings.lopBasis, actor.userId]);
    header = rowToRun(ins.rows[0]);
    created = true;
  } else {
    header = rowToRun(run);
    if (header.state === 'approved' || header.state === 'paid') return { ok: false, reason: 'locked' };
    if (header.state === 'checked') {
      await db.query(`update payroll_runs set state = 'draft' where school_id = $1 and run_id = $2`, [actor.schoolId, header.runId]);
      await event(db, actor, header.runId, 'redrafted', 'worked out again');
      backToDraft = true;
      header = { ...header, state: 'draft' };
    }
  }
  const c = await persist(db, actor, header);
  await event(db, actor, header.runId, created ? 'drafted' : 'recomputed');
  await audit(db, actor, created ? 'run_drafted' : 'run_recomputed', header.runId, { month, people: c.people.length, backToDraft });
  return { ok: true, runId: header.runId, created, backToDraft };
}

export type Reason = 'not_allowed' | 'not_found' | 'wrong_state' | 'blocked' | 'stale' | 'same_person' | 'reference';
export type Stepped = { ok: true } | { ok: false; reason: Reason };

export async function sendBack(db: Sql, actor: Actor, runId: string): Promise<Stepped> {
  if (!isOffice(actor.role)) return { ok: false, reason: 'not_allowed' };
  const run = await loadRun(db, actor.schoolId, runId, true);
  if (!run) return { ok: false, reason: 'not_found' };
  if (run.state !== 'checked') return { ok: false, reason: 'wrong_state' };
  await db.query(`update payroll_runs set state = 'draft' where school_id = $1 and run_id = $2`, [actor.schoolId, runId]);
  await event(db, actor, runId, 'redrafted', 'sent back');
  await audit(db, actor, 'run_redrafted', runId, { state: 'draft' }, { state: 'checked' });
  return { ok: true };
}

export async function checkRun(db: Sql, actor: Actor, runId: string): Promise<Stepped> {
  if (!CHECKERS.includes(actor.role)) return { ok: false, reason: 'not_allowed' };
  const run = await loadRun(db, actor.schoolId, runId, true);
  if (!run) return { ok: false, reason: 'not_found' };
  if (run.state !== 'draft') return { ok: false, reason: 'wrong_state' };
  const c = await persist(db, actor, run);
  if (c.runBlockers.length > 0 || c.people.some((p) => p.result.blockers.length > 0)) return { ok: false, reason: 'blocked' };
  await db.query(`update payroll_runs set state = 'checked' where school_id = $1 and run_id = $2`, [actor.schoolId, runId]);
  await event(db, actor, runId, 'checked');
  await audit(db, actor, 'run_checked', runId, { state: 'checked', month: run.month }, { state: 'draft' });
  return { ok: true };
}

type StoredLine = { payeeId: string; headName: string; kind: string; source: string; amountMinor: number; lopDays: number | null; basisDays: number | null; forMonth: string | null; note: string | null; sort: number; payeeUserId: string | null };
async function storedLines(db: Sql, schoolId: string, runId: string): Promise<StoredLine[]> {
  const { rows } = await db.query(`select payee_id, payee_user_id, head_name, kind, source, amount_minor, lop_days, basis_days, for_month::text as for_month, note, sort_order from payroll_run_lines where school_id = $1 and run_id = $2 order by payee_id, sort_order`, [schoolId, runId]);
  return rows.map((r) => ({ payeeId: r.payee_id, payeeUserId: r.payee_user_id ?? null, headName: r.head_name, kind: r.kind, source: r.source, amountMinor: num(r.amount_minor), lopDays: r.lop_days === null ? null : num(r.lop_days), basisDays: r.basis_days === null ? null : num(r.basis_days), forMonth: r.for_month ?? null, note: r.note ?? null, sort: num(r.sort_order) }));
}
const signature = (lines: readonly { payeeId: string; headName: string; kind: string; source: string; amountMinor: number }[]) =>
  lines.map((l) => `${l.payeeId}|${l.headName}|${l.kind}|${l.source}|${l.amountMinor}`).sort().join('\n');

export async function approveRun(db: Sql, actor: Actor, runId: string): Promise<Stepped> {
  if (!APPROVERS.includes(actor.role)) return { ok: false, reason: 'not_allowed' };
  const run = await loadRun(db, actor.schoolId, runId, true);
  if (!run) return { ok: false, reason: 'not_found' };
  if (run.state !== 'checked') return { ok: false, reason: 'wrong_state' };
  if (run.checkedBy === actor.userId) return { ok: false, reason: 'same_person' };
  // Worked out again now, from the rules and heads as they stand: what is approved is exactly what was checked, and no
  // rule has gone missing since.
  const fresh = await computeMonth(db, actor.schoolId, run.month, run.runId);
  if (fresh.runBlockers.length > 0 || fresh.people.some((p) => p.result.blockers.length > 0)) return { ok: false, reason: 'blocked' };
  const freshSig = signature(fresh.people.flatMap((p) => p.result.lines.map((l) => ({ payeeId: p.payee.payeeId, headName: l.headName, kind: l.kind, source: l.source, amountMinor: l.amountMinor }))));
  if (freshSig !== signature(await storedLines(db, actor.schoolId, runId))) return { ok: false, reason: 'stale' };
  await db.query(`update payroll_runs set state = 'approved' where school_id = $1 and run_id = $2`, [actor.schoolId, runId]);
  await event(db, actor, runId, 'approved');
  await audit(db, actor, 'run_approved', runId, { state: 'approved', month: run.month }, { state: 'checked' });
  return { ok: true };
}

export async function markPaid(db: Sql, actor: Actor, runId: string, reference: string): Promise<Stepped> {
  if (!PAYERS.includes(actor.role)) return { ok: false, reason: 'not_allowed' };
  const ref = oneLine(String(reference ?? ''));
  if (ref.length < 1 || ref.length > 100) return { ok: false, reason: 'reference' };
  const run = await loadRun(db, actor.schoolId, runId, true);
  if (!run) return { ok: false, reason: 'not_found' };
  if (run.state !== 'approved') return { ok: false, reason: 'wrong_state' };
  await db.query(`update payroll_runs set state = 'paid', paid_ref = $3 where school_id = $1 and run_id = $2`, [actor.schoolId, runId, ref]);
  await event(db, actor, runId, 'paid', ref);
  await audit(db, actor, 'run_paid', runId, { state: 'paid', month: run.month, referenceGiven: true }, { state: 'approved' });
  return { ok: true };
}

// A person's loss-of-pay days typed for one draft (with a reason), or taken back (days null). Only for a person attendance does not cover.
export async function setLopDays(db: Sql, actor: Actor, runId: string, payeeId: string, days: number | null, reason: string): Promise<Stepped | { ok: false; reason: 'days' | 'reason' | 'covered' }> {
  if (!isOffice(actor.role)) return { ok: false, reason: 'not_allowed' };
  const run = await loadRun(db, actor.schoolId, runId, true);
  if (!run) return { ok: false, reason: 'not_found' };
  if (run.state !== 'draft') return { ok: false, reason: 'wrong_state' };
  const p = await payeeOf(db, actor.schoolId, payeeId);
  if (!p) return { ok: false, reason: 'not_found' };
  if (days !== null) {
    const why = oneLine(String(reason ?? ''));
    if (!Number.isInteger(days) || days < 0 || days > 31) return { ok: false, reason: 'days' };
    if (why.length < 3 || why.length > 300) return { ok: false, reason: 'reason' };
    if (run.presenceMode === 'tracked' && p.user_id !== null) return { ok: false, reason: 'covered' };
    await db.query(
      `insert into payroll_run_inputs (school_id, run_id, payee_id, lop_days, reason, entered_by) values ($1, $2, $3, $4, $5, $6)
       on conflict (run_id, payee_id) do update set lop_days = excluded.lop_days, reason = excluded.reason, entered_by = excluded.entered_by, entered_at = now()`,
      [actor.schoolId, runId, payeeId, days, why, actor.userId]
    );
    await audit(db, actor, 'lop_typed', runId, { payeeId, days, reasonGiven: why.length > 0 });
  } else {
    await db.query(`delete from payroll_run_inputs where school_id = $1 and run_id = $2 and payee_id = $3`, [actor.schoolId, runId, payeeId]);
    await audit(db, actor, 'lop_removed', runId, { payeeId });
  }
  await persist(db, actor, run);
  return { ok: true };
}

export async function addAdjustment(db: Sql, actor: Actor, runId: string, input: { payeeId: string; headName: string; kind: string; amountMinor: number; reason: string }): Promise<Stepped | { ok: false; reason: 'head' | 'kind' | 'amount' | 'reason' }> {
  if (!isOffice(actor.role)) return { ok: false, reason: 'not_allowed' };
  const run = await loadRun(db, actor.schoolId, runId, true);
  if (!run) return { ok: false, reason: 'not_found' };
  if (run.state !== 'draft') return { ok: false, reason: 'wrong_state' };
  if (!(await payeeOf(db, actor.schoolId, input.payeeId))) return { ok: false, reason: 'not_found' };
  const head = oneLine(String(input.headName ?? ''));
  const why = oneLine(String(input.reason ?? ''));
  if (head.length < 1 || head.length > 60) return { ok: false, reason: 'head' };
  if (input.kind !== 'earning' && input.kind !== 'deduction') return { ok: false, reason: 'kind' };
  if (!minor(input.amountMinor) || input.amountMinor < 1) return { ok: false, reason: 'amount' };
  if (why.length < 3 || why.length > 300) return { ok: false, reason: 'reason' };
  const { rows } = await db.query(`insert into payroll_run_adjustments (school_id, run_id, payee_id, head_name, kind, amount_minor, reason, created_by) values ($1, $2, $3, $4, $5, $6, $7, $8) returning adjustment_id`, [actor.schoolId, runId, input.payeeId, head, input.kind, input.amountMinor, why, actor.userId]);
  await audit(db, actor, 'adjustment_added', runId, { adjustmentId: rows[0].adjustment_id, payeeId: input.payeeId, kind: input.kind, amountMinor: input.amountMinor, reasonGiven: why.length > 0 });
  await persist(db, actor, run);
  return { ok: true };
}

export async function removeAdjustment(db: Sql, actor: Actor, runId: string, adjustmentId: string): Promise<Stepped> {
  if (!isOffice(actor.role)) return { ok: false, reason: 'not_allowed' };
  const run = await loadRun(db, actor.schoolId, runId, true);
  if (!run) return { ok: false, reason: 'not_found' };
  if (run.state !== 'draft') return { ok: false, reason: 'wrong_state' };
  const r = await db.query(`delete from payroll_run_adjustments where school_id = $1 and run_id = $2 and adjustment_id = $3`, [actor.schoolId, runId, adjustmentId]);
  if (!r.rowCount) return { ok: false, reason: 'not_found' };
  await audit(db, actor, 'adjustment_removed', runId, { adjustmentId });
  await persist(db, actor, run);
  return { ok: true };
}

// ---- reading a run ---------------------------------------------------------------------------------------------------

export type RunLine = { headName: string; kind: 'earning' | 'deduction' | 'employer'; source: string; amountMinor: number; lopDays: number | null; basisDays: number | null; forMonth: string | null; note: string | null };
export type RunPerson = { payeeId: string; name: string; designation: string | null; notes: PayeeNotes; lines: RunLine[]; grossMinor: number; deductionsMinor: number; netMinor: number; employerMinor: number };
export type RunView = {
  run: RunHeader;
  people: RunPerson[];
  skipped: { payeeId: string; name: string }[];
  runBlockers: RunBlocker[];
  adjustments: { adjustmentId: string; payeeId: string; headName: string; kind: string; amountMinor: number; reason: string }[];
  totals: { grossMinor: number; deductionsMinor: number; netMinor: number; employerMinor: number; bySource: Record<string, number>; employerBySource: Record<string, number> };
  history: { action: string; at: string; role: string; note: string | null }[];
};

const bySourceOf = (lines: readonly { kind: string; source: string; amountMinor: number }[], kind: string) => {
  const out: Record<string, number> = {};
  for (const l of lines) if (l.kind === kind) out[l.source] = (out[l.source] ?? 0) + l.amountMinor;
  return out;
};

export async function getRun(db: Sql, actor: Actor, runId: string): Promise<RunView | null> {
  const run = await loadRun(db, actor.schoolId, runId);
  if (!run || !isOffice(actor.role)) return null;
  const [ppl, lines, adj, hist, active] = await Promise.all([
    db.query(`select payee_id, display_name, designation, notes from payroll_run_payees where school_id = $1 and run_id = $2 order by display_name, payee_id`, [actor.schoolId, runId]),
    storedLines(db, actor.schoolId, runId),
    db.query(`select adjustment_id, payee_id, head_name, kind, amount_minor, reason from payroll_run_adjustments where school_id = $1 and run_id = $2 order by created_at`, [actor.schoolId, runId]),
    db.query(`select action, at, actor_role, note from payroll_run_events where school_id = $1 and run_id = $2 order by at, event_id`, [actor.schoolId, runId]),
    db.query(`select payee_id, display_name from payroll_payees p where school_id = $1 and active and not exists (select 1 from payroll_run_payees r where r.run_id = $2 and r.payee_id = p.payee_id) order by display_name`, [actor.schoolId, runId]),
  ]);
  const people: RunPerson[] = (ppl.rows as Record<string, unknown>[]).map((p) => {
    const mine = lines.filter((l) => l.payeeId === p.payee_id).map((l): RunLine => ({ headName: l.headName, kind: l.kind as RunLine['kind'], source: l.source, amountMinor: l.amountMinor, lopDays: l.lopDays, basisDays: l.basisDays, forMonth: l.forMonth, note: l.note }));
    return { payeeId: p.payee_id as string, name: p.display_name as string, designation: (p.designation as string | null) ?? null, notes: p.notes as PayeeNotes, lines: mine, ...totalsOf(mine) };
  });
  const all = people.flatMap((p) => p.lines);
  let runBlockers: RunBlocker[] = [];
  if (run.state === 'draft' || run.state === 'checked') {
    const cfg = await loadConfig(db, actor.schoolId);
    if (run.presenceMode === 'tracked' && (cfg.closedThrough === null || cfg.closedThrough < monthEnd(run.month))) runBlockers = [{ code: 'attendance_open', closedThrough: cfg.closedThrough }];
  }
  const sum = totalsOf(all);
  return {
    run, people, runBlockers,
    skipped: (active.rows as Record<string, unknown>[]).map((r) => ({ payeeId: r.payee_id as string, name: r.display_name as string })),
    adjustments: (adj.rows as Record<string, unknown>[]).map((a) => ({ adjustmentId: a.adjustment_id as string, payeeId: a.payee_id as string, headName: a.head_name as string, kind: a.kind as string, amountMinor: num(a.amount_minor), reason: a.reason as string })),
    totals: { ...sum, bySource: bySourceOf(all, 'deduction'), employerBySource: bySourceOf(all, 'employer') },
    history: (hist.rows as Record<string, unknown>[]).map((h) => ({ action: h.action as string, at: new Date(h.at as string).toISOString(), role: h.actor_role as string, note: (h.note as string | null) ?? null })),
  };
}

export function runIsBlocked(v: RunView): boolean {
  return v.runBlockers.length > 0 || v.people.some((p) => p.notes.blockers.length > 0);
}

// ---- payslips ----------------------------------------------------------------------------------------------------------

export type Payslip = {
  month: string; state: RunState; schoolName: string; name: string; designation: string | null; paidAt: string | null; paidRef: string | null;
  earnings: RunLine[]; deductions: RunLine[]; grossMinor: number; deductionsMinor: number; netMinor: number; lopDays: number | null; basisDays: number | null;
};

// One payslip. A member of staff reads only their own (the database holds it too); the office reads anyone's. A month that is
// not yet approved has no payslip for the person.
export async function payslip(db: Sql, actor: Actor, runId: string, payeeId: string | null): Promise<Payslip | null> {
  if (!/^[0-9a-f-]{36}$/i.test(runId) || (payeeId !== null && !/^[0-9a-f-]{36}$/i.test(payeeId))) return null;
  const run = await loadRun(db, actor.schoolId, runId);
  if (!run || (run.state !== 'approved' && run.state !== 'paid' && !isOffice(actor.role))) return null;
  const who = await db.query(
    `select rp.payee_id, rp.display_name, rp.designation, rp.payee_user_id from payroll_run_payees rp where rp.school_id = $1 and rp.run_id = $2 and ${payeeId ? 'rp.payee_id = $3' : 'rp.payee_user_id = $3'}`,
    [actor.schoolId, runId, payeeId ?? actor.userId]
  );
  const p = who.rows[0];
  if (!p) return null;
  if (!isOffice(actor.role) && p.payee_user_id !== actor.userId) return null;
  const lines = (await storedLines(db, actor.schoolId, runId)).filter((l) => l.payeeId === p.payee_id && l.kind !== 'employer').map((l): RunLine => ({ headName: l.headName, kind: l.kind as RunLine['kind'], source: l.source, amountMinor: l.amountMinor, lopDays: l.lopDays, basisDays: l.basisDays, forMonth: l.forMonth, note: l.note }));
  const school = (await db.query(`select name from schools where school_id = $1`, [actor.schoolId])).rows[0];
  const t = totalsOf(lines);
  const lop = lines.find((l) => l.source === 'lop');
  return {
    month: run.month, state: run.state, schoolName: (school?.name as string) ?? '', name: p.display_name, designation: p.designation ?? null, paidAt: run.paidAt, paidRef: isOffice(actor.role) ? run.paidRef : null,
    earnings: lines.filter((l) => l.kind === 'earning'), deductions: lines.filter((l) => l.kind === 'deduction'), ...t, lopDays: lop?.lopDays ?? null, basisDays: lop?.basisDays ?? null,
  };
}

// The approved and paid months a person has a payslip in, newest first.
export async function myPayslips(db: Sql, actor: Actor): Promise<{ runId: string; month: string; state: RunState; netMinor: number }[]> {
  const { rows } = await db.query(
    `select r.run_id, r.month::text as month, r.state,
            coalesce(sum(case when l.kind = 'earning' then l.amount_minor when l.kind = 'deduction' then -l.amount_minor else 0 end), 0) as net
       from payroll_runs r join payroll_run_payees rp on rp.school_id = r.school_id and rp.run_id = r.run_id and rp.payee_user_id = $2
       left join payroll_run_lines l on l.school_id = r.school_id and l.run_id = r.run_id and l.payee_id = rp.payee_id
      where r.school_id = $1 and r.state in ('approved', 'paid') group by r.run_id, r.month, r.state order by r.month desc limit 36`,
    [actor.schoolId, actor.userId]
  );
  return rows.map((r) => ({ runId: r.run_id, month: (r.month as string).slice(0, 7), state: r.state, netMinor: num(r.net) }));
}

// What the bank is to be paid for an approved or paid month: each person's net, from the same lines the payslips show.
export async function bankNets(db: Sql, actor: Actor, runId: string): Promise<{ run: RunHeader; rows: { payeeId: string; name: string; netMinor: number }[] } | null> {
  if (!isOffice(actor.role)) return null;
  const run = await loadRun(db, actor.schoolId, runId);
  if (!run || (run.state !== 'approved' && run.state !== 'paid')) return null;
  const [ppl, lines] = await Promise.all([
    db.query(`select payee_id, display_name from payroll_run_payees where school_id = $1 and run_id = $2 order by display_name, payee_id`, [actor.schoolId, runId]),
    storedLines(db, actor.schoolId, runId),
  ]);
  const rows = (ppl.rows as Record<string, unknown>[]).map((p) => ({ payeeId: p.payee_id as string, name: p.display_name as string, netMinor: totalsOf(lines.filter((l) => l.payeeId === p.payee_id)).netMinor }));
  return { run, rows };
}

export type { OutLine };
