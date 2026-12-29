import { isModuleEnabled, type SchoolEntitlements } from '@/lib/contracts/entitlements';
import type { ModuleId, SchoolRole } from '@/lib/contracts/modules';
import { sameChildrenLearning } from './growth-exams';
import { factContext, factDefinition, loadFact } from '@/lib/insights/load';
import type { FactContext, FactId, FactRange, InsightsSql } from '@/lib/insights/types';

// Growth so far (C664): the school's first 30 days on SchoolingRoot beside its latest 30, from its own records.
//
// Why: the site promises growth, and nothing measured it. This page is the baseline and the measure, read the same
// way on any day by the school and by us.
//   - Every daily figure is a school fact (src/lib/insights), asked twice for two spans of days. No second definition
//     of a number: the dashboard says the same for the same days.
//   - The first 30 days begin on the first day the school recorded anything daily (a register, homework or a Daily
//     Pulse), so setting up the school is not counted as "before".
//   - The two spans never share a day. Until 60 days have passed there is no comparison, and the page says when.
//   - Learning is the SAME children in the SAME subject: each one's first published exam and latest. Two exams are not
//     equally hard, and the page says so. No child, class or teacher is named or ordered (docs/26 section 3 rule 4).
//   - No fee figure is here: money never shares a page with learning (docs/26 section 3 rule 5).
//   - It says what changed, never why.

export const GROWTH_ROLES = ['principal', 'school_admin'] as const satisfies readonly SchoolRole[];
export const mayReadGrowth = (role: string): role is (typeof GROWTH_ROLES)[number] => (GROWTH_ROLES as readonly string[]).includes(role);
export const GROWTH_DAYS = 30;

const DAY_MS = 86_400_000;
const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);

export type GrowthSpans = { first: FactRange; latest: FactRange | null; comparableFrom: string };
// `latest` is null while the two spans would share a day. The first span stops at today while it is still running.
export function growthSpans(start: string, today: string): GrowthSpans {
  const firstEnd = addDays(start, GROWTH_DAYS - 1);
  const comparableFrom = addDays(start, 2 * GROWTH_DAYS - 1);
  return {
    first: { from: start, to: firstEnd < today ? firstEnd : today },
    latest: today >= comparableFrom ? { from: addDays(today, -(GROWTH_DAYS - 1)), to: today } : null,
    comparableFrom,
  };
}

export const GROWTH_LINES = ['register_days', 'present_rate', 'homework_set', 'homework_checked', 'pulse_sent', 'parent_answers'] as const;
export type GrowthLineId = (typeof GROWTH_LINES)[number];
export type GrowthLine = { id: GrowthLineId; unit: 'count' | 'percent'; first: number | null; latest: number | null };

const share = (part: number, whole: number): number | null => (whole > 0 ? Math.round((part / whole) * 1000) / 10 : null);

const LINES: Record<GrowthLineId, { moduleId: ModuleId; unit: GrowthLine['unit']; read: (fact: (id: FactId) => ReturnType<typeof loadFact>) => Promise<number | null> }> = {
  register_days: { moduleId: 'attendance', unit: 'count', read: async (fact) => (await fact('attendance.present_rate')).total ?? 0 },
  present_rate: { moduleId: 'attendance', unit: 'percent', read: async (fact) => (await fact('attendance.present_rate')).value },
  homework_set: { moduleId: 'homework', unit: 'count', read: async (fact) => (await fact('homework.set')).value },
  homework_checked: {
    moduleId: 'homework', unit: 'percent',
    read: async (fact) => {
      const f = await fact('homework.checked');
      return f.value === null ? null : share(f.value, f.total ?? 0);
    },
  },
  pulse_sent: { moduleId: 'pulse', unit: 'count', read: async (fact) => (await fact('pulse.sent')).value },
  parent_answers: { moduleId: 'pulse', unit: 'count', read: async (fact) => ((await fact('pulse.understood')).value ?? 0) + ((await fact('pulse.needs_help')).value ?? 0) },
};

export type GrowthLearning = { results: number; children: number; first: number; latest: number };
export type Growth =
  | { state: 'not_started' }
  | { state: 'ok'; spans: GrowthSpans; lines: GrowthLine[]; learning: GrowthLearning | null; examsOn: boolean };

// The first day anything daily was recorded. India's dates; nothing dated after today counts.
async function firstDay(db: InsightsSql, schoolId: string, today: string): Promise<string | null> {
  const { rows } = await db.query(
    `select min(d)::text as d from (
       select min(date) as d from attendance where school_id = $1 and date <= $2::date
       union all select min((assigned_at at time zone 'Asia/Kolkata')::date) from homework_targets where school_id = $1
       union all select min(sent_on) from pulse_messages where school_id = $1 and status = 'sent' and sent_on <= $2::date
     ) x where d <= $2::date`,
    [schoolId, today]
  );
  return (rows[0]?.d as string | null) ?? null;
}

export async function schoolGrowth(db: InsightsSql, who: { schoolId: string; userId: string; role: SchoolRole }, entitlements: SchoolEntitlements, today: string): Promise<Growth> {
  if (!mayReadGrowth(who.role)) throw new Error('growth is for the principal and the school admin');
  const examsOn = isModuleEnabled(entitlements, 'exams');
  const start = await firstDay(db, who.schoolId, today);
  if (!start) return { state: 'not_started' };
  const spans = growthSpans(start, today);
  const reader = (range: FactRange) => {
    const ctx: FactContext = factContext(who, today, range);
    return (id: FactId) => ctx.once(`growth:${id}`, () => loadFact(db, factDefinition(id), ctx));
  };
  const first = reader(spans.first);
  const latest = spans.latest ? reader(spans.latest) : null;
  const lines: GrowthLine[] = [];
  // One after another: they share the reader's one transaction.
  for (const id of GROWTH_LINES) {
    const line = LINES[id];
    if (!isModuleEnabled(entitlements, line.moduleId)) continue;
    lines.push({ id, unit: line.unit, first: await line.read(first), latest: latest ? await line.read(latest) : null });
  }
  return { state: 'ok', spans, lines, learning: examsOn ? await sameChildrenLearning(db, who.schoolId) : null, examsOn };
}

// The change a line shows: points for a rate, a plain number for a count; null when either side has nothing.
export const growthChange = (line: { first: number | null; latest: number | null }): number | null =>
  line.first === null || line.latest === null ? null : Math.round((line.latest - line.first) * 10) / 10;
