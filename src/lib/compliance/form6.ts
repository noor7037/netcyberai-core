import type { PoolClient } from 'pg';
import { writeAuditLog } from '@/lib/audit/log';
import type { StaffRole } from '@/lib/auth/types';
import { classOrderSql } from '@/lib/classes/class-order';
import { hasAadhaarNumber } from '@/lib/privacy/aadhaar';
import { indiaDate } from '@/lib/time/india';

// 05_BUSINESS_LOGIC.md Sec3: Haryana's Form 6 advisory. CPI and the
// filing deadline are both admin-entered configuration with a recorded
// source -- never a hardcoded constant (the deadline in particular has
// moved in practice across past years; a literal date in code or copy
// is a live correctness bug waiting to happen, not just stale content).
// no_comparison: the CPI is known, but no class has a fee for two years, so there is no rise to judge.
export type CpiState = 'unknown' | 'no_comparison' | 'within_advisory' | 'above_advisory';
export type DeadlineState = 'unknown' | 'before_deadline' | 'past_deadline';

export interface Form6Advisory {
  jurisdictionApplies: boolean;
  cpiState: CpiState;
  cpiPercent: number | null;
  cpiSource: string | null;
  permissibleIncreasePercent: number | null;
  year: string | null; // the newest year with a fee structure
  payCommission: boolean; // the school applies a new pay commission in that year
  classes: ClassRise[]; // in the classes' own order
  // Of the class with the largest rise.
  worstClass: string | null;
  proposedIncreasePercent: number | null;
  lastYearTotalMinor: number | null;
  thisYearTotalMinor: number | null;
  deadlineState: DeadlineState;
  filingDeadline: string | null;
  filingDeadlineSource: string | null;
  advisoryMuted: boolean;
  // Who entered each figure, when, and the day its source was read (C232 part B); null for a figure typed before the
  // desk could enter one.
  cpiReadOn: string | null;
  cpiRecordedBy: string | null;
  cpiRecordedAt: string | null;
  filingDeadlineReadOn: string | null;
  filingDeadlineRecordedBy: string | null;
  filingDeadlineRecordedAt: string | null;
}

interface ComplianceConfigRow {
  cpi_percent: string | null;
  cpi_source: string | null;
  cpi_read_on: string | null;
  cpi_recorded_by: string | null;
  cpi_recorded_at: Date | string | null;
  filing_deadline: string | null;
  filing_deadline_source: string | null;
  filing_deadline_read_on: string | null;
  filing_deadline_recorded_by: string | null;
  filing_deadline_recorded_at: Date | string | null;
  advisory_muted: boolean;
  pay_commission_year: string | null;
}
const iso = (at: Date | string | null | undefined) => (at ? new Date(at).toISOString() : null);

// Every charge as an annual figure (amount_minor), so that monthly, quarterly and yearly charges can be added up. A
// one-time charge, such as an admission fee, is not part of a yearly rise and is left out.
const ANNUAL_MULTIPLIER: Record<string, number> = {
  monthly: 12,
  quarterly: 4,
  half_yearly: 2,
  annual: 1,
};

// The limit on a yearly rise over the CPI, in percentage points (Haryana's rule 158(9), as changed on 24 December 2026:
// src/content/blog/haryana-form-6-fee-hike-compliance-guide.ts has the sources).
export const OVER_CPI = 5;
export const OVER_CPI_PAY_COMMISSION = 10;

// A class's fee for a year, this year and the year before (C715): what every child of the class pays, so an optional
// charge such as transport is not counted; and the version in force last, so a fee that was revised counts once.
export type ClassRise = { classId: string; className: string; lastYearMinor: number | null; thisYearMinor: number; risePercent: number | null };

// The school's fee years that can be compared, newest first: those with a recurring fee every child pays. The pay
// commission switch is saved for the first of them, the one the screen shows.
const FEE_YEARS = `select f.academic_year from fee_structures f
       join fee_structure_items i on i.school_id = f.school_id and i.structure_id = f.structure_id and i.frequency <> 'one_time'
       join fee_heads h on h.school_id = f.school_id and h.head_id = i.head_id and h.is_mandatory
      where f.school_id = $1 group by f.academic_year order by f.academic_year desc`;

async function classRises(client: PoolClient, schoolId: string): Promise<{ year: string | null; classes: ClassRise[] }> {
  const { rows } = await client.query(
    `with years as (${FEE_YEARS} limit 2),
          latest as (select distinct on (f.class_id, f.academic_year) f.structure_id, f.class_id, f.academic_year
                       from fee_structures f where f.school_id = $1 and f.academic_year in (select academic_year from years)
                      order by f.class_id, f.academic_year, f.effective_from desc, f.created_at desc)
     select l.academic_year, c.class_id, c.name, i.frequency, sum(i.amount_minor)::bigint as total
       from latest l join classes c on c.school_id = $1 and c.class_id = l.class_id
       join fee_structure_items i on i.school_id = $1 and i.structure_id = l.structure_id
       join fee_heads h on h.school_id = $1 and h.head_id = i.head_id
      where h.is_mandatory and i.frequency <> 'one_time'
      group by l.academic_year, c.class_id, c.name, i.frequency
      order by ${classOrderSql('c')}, c.class_id`,
    [schoolId]
  );
  const years = [...new Set(rows.map((r) => String(r.academic_year)))].sort().reverse();
  const totals = (year: string | undefined) => {
    const by = new Map<string, { classId: string; className: string; minor: number }>();
    for (const r of rows.filter((x) => x.academic_year === year)) {
      const was = by.get(r.class_id) ?? { classId: r.class_id, className: r.name, minor: 0 };
      by.set(r.class_id, { ...was, minor: was.minor + Number(r.total) * (ANNUAL_MULTIPLIER[r.frequency] ?? 1) });
    }
    return by;
  };
  const before = totals(years[1]);
  // A class made anew for the year is another row with the same name.
  const named = new Map([...before.values()].map((c) => [c.className.trim().toLowerCase(), c]));
  const classes = [...totals(years[0]).values()].map((c): ClassRise => {
    const last = (before.get(c.classId) ?? named.get(c.className.trim().toLowerCase()))?.minor ?? null;
    return { classId: c.classId, className: c.className, lastYearMinor: last, thisYearMinor: c.minor, risePercent: last ? Math.round(((c.minor - last) / last) * 1e8) / 1e6 : null };
  });
  return { year: years[0] ?? null, classes };
}

// jurisdiction is read from the caller (schools.jurisdiction, Pre-F
// hardening) -- this module never queries it itself, so the same
// "renders only for IN-HR" gate a caller checks is the only place that
// decision is made, not duplicated here.
export async function computeForm6Advisory(client: PoolClient, schoolId: string, jurisdiction: string): Promise<Form6Advisory> {
  const jurisdictionApplies = jurisdiction === 'IN-HR';

  // Who entered a figure is read by name; a name the reader cannot see is left out, never guessed.
  const { rows } = await client.query<ComplianceConfigRow>(
    `select c.cpi_percent, c.cpi_source, c.cpi_read_on::text as cpi_read_on, cu.display_name as cpi_recorded_by, c.cpi_recorded_at,
            c.filing_deadline::text as filing_deadline, c.filing_deadline_source, c.filing_deadline_read_on::text as filing_deadline_read_on,
            du.display_name as filing_deadline_recorded_by, c.filing_deadline_recorded_at, c.advisory_muted, c.pay_commission_year
       from compliance_config c
       left join users cu on cu.school_id = c.school_id and cu.user_id = c.cpi_recorded_by
       left join users du on du.school_id = c.school_id and du.user_id = c.filing_deadline_recorded_by
      where c.school_id = $1`,
    [schoolId]
  );
  const config = rows[0];
  const cpiPercent = config?.cpi_percent != null ? Number(config.cpi_percent) : null;
  const advisoryMuted = config?.advisory_muted ?? false;

  // Class by class: a large rise in one class is not hidden behind the others.
  const { year, classes } = jurisdictionApplies ? await classRises(client, schoolId) : { year: null, classes: [] };
  const worst = classes.reduce<ClassRise | null>((top, c) => (c.risePercent !== null && (top === null || c.risePercent > top.risePercent!) ? c : top), null);
  const proposedIncreasePercent = worst?.risePercent ?? null;

  const payCommission = year !== null && config?.pay_commission_year === year;
  const permissibleIncreasePercent = cpiPercent != null ? Math.round((cpiPercent + (payCommission ? OVER_CPI_PAY_COMMISSION : OVER_CPI)) * 100) / 100 : null;
  let cpiState: CpiState;
  if (permissibleIncreasePercent === null) {
    cpiState = 'unknown'; // never guess a number
  } else if (proposedIncreasePercent === null) {
    cpiState = 'no_comparison'; // nothing was compared, so nothing is "within" (C715)
  } else {
    cpiState = proposedIncreasePercent <= permissibleIncreasePercent ? 'within_advisory' : 'above_advisory';
  }

  let deadlineState: DeadlineState;
  if (!config?.filing_deadline) {
    deadlineState = 'unknown'; // never assume 1 Feb
  } else if (indiaDate() > config.filing_deadline) {
    // India's day against the date as typed (YYYY-MM-DD): the deadline day itself is not past (review of C227).
    deadlineState = 'past_deadline';
  } else {
    deadlineState = 'before_deadline';
  }

  return {
    jurisdictionApplies,
    cpiState,
    cpiPercent,
    cpiSource: config?.cpi_source ?? null,
    permissibleIncreasePercent,
    year,
    payCommission,
    classes,
    worstClass: worst?.className ?? null,
    proposedIncreasePercent,
    lastYearTotalMinor: worst?.lastYearMinor ?? null,
    thisYearTotalMinor: worst?.thisYearMinor ?? null,
    deadlineState,
    filingDeadline: config?.filing_deadline ?? null,
    filingDeadlineSource: config?.filing_deadline_source ?? null,
    advisoryMuted,
    cpiReadOn: config?.cpi_read_on ?? null,
    cpiRecordedBy: config?.cpi_recorded_by ?? null,
    cpiRecordedAt: iso(config?.cpi_recorded_at),
    filingDeadlineReadOn: config?.filing_deadline_read_on ?? null,
    filingDeadlineRecordedBy: config?.filing_deadline_recorded_by ?? null,
    filingDeadlineRecordedAt: iso(config?.filing_deadline_recorded_at),
  };
}

// compliance_config.state has no database default (Pre-F Architecture
// Hardening deliberately dropped it: migration
// 20260921085859_jurisdiction_timezone_currency_statutory_label.sql --
// a fixed 'HR' default silently mislabeled every non-Haryana school.
// That migration's own comment leaves a standing rule for this exact
// prompt: any insert must derive `state` from schools.jurisdiction
// (the state segment of 'IN-HR'), never rely on a default. Found live
// while gathering VERIFY evidence: the first mute attempt against a
// school with no existing compliance_config row failed with a
// not-null violation on `state` because this function never supplied
// it, exactly the gap that comment warned about.
function stateFromJurisdiction(jurisdiction: string): string {
  const parts = jurisdiction.split('-');
  return parts[1] ?? jurisdiction;
}

export async function muteForm6Advisory(client: PoolClient, schoolId: string, jurisdiction: string, mutedBy: string): Promise<void> {
  await client.query(
    `insert into compliance_config (school_id, state, advisory_muted, muted_by, muted_at)
     values ($1, $3, true, $2, now())
     on conflict (school_id) do update set advisory_muted = true, muted_by = $2, muted_at = now(), updated_at = now()`,
    [schoolId, mutedBy, stateFromJurisdiction(jurisdiction)]
  );
}

export async function unmuteForm6Advisory(client: PoolClient, schoolId: string, jurisdiction: string, actorUserId: string): Promise<void> {
  await client.query(
    `insert into compliance_config (school_id, state, advisory_muted, muted_by, muted_at)
     values ($1, $3, false, $2, now())
     on conflict (school_id) do update set advisory_muted = false, muted_by = $2, muted_at = now(), updated_at = now()`,
    [schoolId, actorUserId, stateFromJurisdiction(jurisdiction)]
  );
}

// ---- entering the CPI and the filing deadline (C230-A, C232 part B) -------------------------------------------------
// On the compliance desk, by the principal or the school admin: each figure with the https address of its source and
// the day that source was read, as the Form 6 feature page promises. Never a default number: a figure is empty (the
// advisory says "not set") until a person enters it, and the office may clear it again. The database holds the same
// rules (compliance_config_figures) and records who entered it and when. Audited with the figure and the day read,
// never the address (C56: typed text stays off the audit row).

export const FIGURE_ROLES: readonly string[] = ['principal', 'school_admin'];
export const SOURCE_MAX = 500;
export type Figure = 'cpi' | 'deadline';
export type FigureValue =
  | { figure: 'cpi'; clear: false; percent: number; source: string; readOn: string }
  | { figure: 'deadline'; clear: false; deadline: string; source: string; readOn: string }
  | { figure: Figure; clear: true };
export type FigureProblem = 'figure' | 'percent' | 'deadline' | 'source' | 'aadhaar' | 'read_on' | 'future';

const realDate = (v: unknown): string | null => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v ? null : v;
};

// An https address with a host, at most SOURCE_MAX characters, never an Aadhaar number.
export function readSource(v: unknown): { ok: true; source: string } | { ok: false; reason: 'source' | 'aadhaar' } {
  const typed = typeof v === 'string' ? v.trim() : '';
  // A phone may type "Https://": the scheme is kept in small letters, as the database's rule reads it.
  const s = typed.toLowerCase().startsWith('https://') ? `https://${typed.slice(8)}` : typed;
  if (!s || s.length > SOURCE_MAX || /\s/.test(s) || !s.startsWith('https://')) return { ok: false, reason: 'source' };
  let host = '';
  try {
    const u = new URL(s);
    host = u.protocol === 'https:' ? u.hostname : '';
  } catch {
    host = '';
  }
  if (!host.includes('.')) return { ok: false, reason: 'source' };
  if (hasAadhaarNumber(s)) return { ok: false, reason: 'aadhaar' };
  return { ok: true, source: s };
}

// What the office sent, read: { figure: 'cpi', percent, source, readOn }, { figure: 'deadline', deadline, source,
// readOn }, or { figure, clear: true }. The CPI is a percent above -100 and below 100 with at most two decimal places.
export function readFigure(input: Readonly<Record<string, unknown>>, today: string): { ok: true; value: FigureValue } | { ok: false; reason: FigureProblem } {
  const figure = input.figure;
  if (figure !== 'cpi' && figure !== 'deadline') return { ok: false, reason: 'figure' };
  if (input.clear === true) return { ok: true, value: { figure, clear: true } };
  let percent = 0;
  let deadline = '';
  if (figure === 'cpi') {
    const raw = typeof input.percent === 'number' ? String(input.percent) : typeof input.percent === 'string' ? input.percent.trim() : '';
    if (!/^-?\d{1,2}(\.\d{1,2})?$/.test(raw)) return { ok: false, reason: 'percent' };
    percent = Number(raw);
  } else {
    const d = realDate(input.deadline);
    if (!d) return { ok: false, reason: 'deadline' };
    deadline = d;
  }
  const source = readSource(input.source);
  if (!source.ok) return source;
  const readOn = realDate(input.readOn);
  if (!readOn) return { ok: false, reason: 'read_on' };
  if (readOn > today) return { ok: false, reason: 'future' };
  return { ok: true, value: figure === 'cpi' ? { figure, clear: false, percent, source: source.source, readOn } : { figure, clear: false, deadline, source: source.source, readOn } };
}

export type FigureResult = { ok: true; figure: Figure | 'pay_commission'; cleared: boolean } | { ok: false; reason: 'not_allowed' | 'not_haryana' | 'unchanged' | 'no_year' | FigureProblem };
type FigureActor = { schoolId: string; userId: string; role: StaffRole };

export async function saveForm6Figure(client: Pick<PoolClient, 'query'>, actor: FigureActor, jurisdiction: string, input: Readonly<Record<string, unknown>>): Promise<FigureResult> {
  if (!FIGURE_ROLES.includes(actor.role)) return { ok: false, reason: 'not_allowed' };
  // Form 6 is Haryana's: a school elsewhere has no figure to enter.
  if (jurisdiction !== 'IN-HR') return { ok: false, reason: 'not_haryana' };
  if (input.figure === 'pay_commission') return savePayCommission(client, actor, jurisdiction, input.on);
  const read = readFigure(input, indiaDate());
  if (!read.ok) return read;
  const v = read.value;
  const cols = v.figure === 'cpi' ? ['cpi_percent', 'cpi_source', 'cpi_read_on'] : ['filing_deadline', 'filing_deadline_source', 'filing_deadline_read_on'];
  const values = v.clear ? [null, null, null] : v.figure === 'cpi' ? [v.percent, v.source, v.readOn] : [v.deadline, v.source, v.readOn];
  const before = (await client.query(`select ${cols[0]}::text as a, ${cols[1]} as b, ${cols[2]}::text as c from compliance_config where school_id = $1`, [actor.schoolId])).rows[0];
  const same = before
    ? (v.figure === 'cpi' ? (before.a === null ? null : Number(before.a)) : before.a) === values[0] && before.b === values[1] && before.c === values[2]
    : v.clear;
  if (same) return { ok: false, reason: 'unchanged' };
  await client.query(
    `insert into compliance_config (school_id, state, ${cols.join(', ')})
     values ($1, $2, $3, $4, $5)
     on conflict (school_id) do update set ${cols.map((c) => `${c} = excluded.${c}`).join(', ')}, updated_at = now()`,
    [actor.schoolId, stateFromJurisdiction(jurisdiction), ...values]
  );
  await writeAuditLog(client, {
    schoolId: actor.schoolId,
    actorUserId: actor.userId,
    actorRole: actor.role,
    eventAction: 'compliance_desk.form6_figure_saved',
    targetType: 'compliance_config',
    targetId: actor.schoolId,
    afterState: {
      figure: v.figure,
      cleared: v.clear,
      percent: v.clear || v.figure !== 'cpi' ? null : v.percent,
      deadline: v.clear || v.figure !== 'deadline' ? null : v.deadline,
      readOn: v.clear ? null : v.readOn,
    },
  });
  return { ok: true, figure: v.figure, cleared: v.clear };
}

// Whether the school applies a new pay commission in the newest year with fees to compare (C715): on or off. The year
// is the database's own, never the browser's, and the next year starts off again.
async function savePayCommission(client: Pick<PoolClient, 'query'>, actor: FigureActor, jurisdiction: string, on: unknown): Promise<FigureResult> {
  if (typeof on !== 'boolean') return { ok: false, reason: 'figure' };
  const year = (await client.query(`${FEE_YEARS} limit 1`, [actor.schoolId])).rows[0]?.academic_year as string | undefined;
  if (!year) return { ok: false, reason: 'no_year' };
  const before = (await client.query(`select pay_commission_year as year from compliance_config where school_id = $1 for update`, [actor.schoolId])).rows[0];
  if ((before?.year === year) === on) return { ok: false, reason: 'unchanged' };
  await client.query(
    `insert into compliance_config (school_id, state, pay_commission_year) values ($1, $2, $3)
     on conflict (school_id) do update set pay_commission_year = excluded.pay_commission_year, updated_at = now()`,
    [actor.schoolId, stateFromJurisdiction(jurisdiction), on ? year : null]
  );
  await writeAuditLog(client, {
    schoolId: actor.schoolId,
    actorUserId: actor.userId,
    actorRole: actor.role,
    eventAction: 'compliance_desk.form6_figure_saved',
    targetType: 'compliance_config',
    targetId: actor.schoolId,
    afterState: { figure: 'pay_commission', on, year },
  });
  return { ok: true, figure: 'pay_commission', cleared: !on };
}
