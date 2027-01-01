import { isIsoDate } from '@/lib/time/india';
import { DEFAULT_RANGE, isRangeId, rangeFor } from './screens';
import type { FactRange, FactUnit, RangeId } from './types';

// The dashboard's days and tabs (C578 school b): a preset (today, 7 days, 30 days) or a custom range from a
// calendar, carried in the address (?from=&to=), and the same number of days just before it for the change
// beside each number. Pure: nothing here reads the database.

const DAY_MS = 86_400_000;
const dayNumber = (iso: string) => Math.round(Date.parse(`${iso}T00:00:00Z`) / DAY_MS);
const isoOf = (day: number) => new Date(day * DAY_MS).toISOString().slice(0, 10);

// The most days a custom range may cover, both ends included.
export const MAX_CUSTOM_DAYS = 366;

export const DASHBOARD_TABS = ['today', 'learning', 'money', 'parents', 'staff', 'running'] as const;
export type DashboardTab = (typeof DASHBOARD_TABS)[number];
export const DEFAULT_TAB: DashboardTab = 'today';
export const isDashboardTab = (v: unknown): v is DashboardTab => typeof v === 'string' && (DASHBOARD_TABS as readonly string[]).includes(v);

export type ChosenRangeId = RangeId | 'custom';
// Why a custom range was not used: a date missing or not a date, the end before the start, an end after today, or more days than allowed.
export type RangeProblem = 'dates' | 'order' | 'future' | 'long';
export type ChosenRange = { id: ChosenRangeId; range: FactRange; problem: RangeProblem | null };

export const daysIn = (range: FactRange): number => dayNumber(range.to) - dayNumber(range.from) + 1;

// What a custom range must be: two real dates, in order, not after today, at most MAX_CUSTOM_DAYS days. Null when it is.
export function customRangeProblem(from: unknown, to: unknown, today: string): RangeProblem | null {
  if (!isIsoDate(from) || !isIsoDate(to)) return 'dates';
  if (from > to) return 'order';
  if (to > today) return 'future';
  if (daysIn({ from, to }) > MAX_CUSTOM_DAYS) return 'long';
  return null;
}

// The days the address asks for. ?from=&to= (either one sent) means a custom range; if it is not a valid one the
// preset in ?range= (or today) is used and the problem is said. ?range= alone is a preset.
export function chooseRange(query: { range?: unknown; from?: unknown; to?: unknown }, today: string): ChosenRange {
  const preset: RangeId = isRangeId(query.range) ? query.range : DEFAULT_RANGE;
  const sent = (v: unknown) => typeof v === 'string' && v !== '';
  if (!sent(query.from) && !sent(query.to)) return { id: preset, range: rangeFor(today, preset), problem: null };
  const problem = customRangeProblem(query.from, query.to, today);
  if (problem) return { id: preset, range: rangeFor(today, preset), problem };
  return { id: 'custom', range: { from: query.from as string, to: query.to as string }, problem: null };
}

// The same number of days that end the day before this range begins.
export function previousRange(range: FactRange): FactRange {
  const length = daysIn(range);
  const to = dayNumber(range.from) - 1;
  return { from: isoOf(to - (length - 1)), to: isoOf(to) };
}

// The school's numbers are a part of My Day (C688): this is the part's own place on that page.
export const NUMBERS_ID = 'numbers';

// The address of the numbers for a range and a tab; the default tab is left out, so today's address is unchanged.
export function dashboardHref(opts: { rangeId: ChosenRangeId; range: FactRange; tab?: DashboardTab }, path = '/app/my-day'): string {
  const q = opts.rangeId === 'custom' ? `from=${opts.range.from}&to=${opts.range.to}` : `range=${opts.rangeId}`;
  return `${path}?${q}${opts.tab && opts.tab !== DEFAULT_TAB ? `&tab=${opts.tab}` : ''}#${NUMBERS_ID}`;
}

// ---- Change against the days before ------------------------------------------------------------------------

export type Change = {
  direction: 'up' | 'down' | 'same';
  // A rate moves in points; a count or an amount in per cent of what it was. One decimal.
  amount: number;
  kind: 'points' | 'percent';
  before: number;
  now: number;
};

const oneDecimal = (v: number) => Math.round(v * 10) / 10;

// The change from `before` to `now`, or null where it cannot be said honestly: either side not counted, or (for a
// count or an amount) nothing counted before, which has no per cent to speak of.
export function changeOf(now: number | null, before: number | null, unit: FactUnit): Change | null {
  if (now === null || before === null) return null;
  if (unit === 'percent') {
    const amount = oneDecimal(Math.abs(now - before));
    return { direction: amount === 0 ? 'same' : now > before ? 'up' : 'down', amount, kind: 'points', before, now };
  }
  if (before <= 0) return null;
  const amount = oneDecimal((Math.abs(now - before) / before) * 100);
  return { direction: amount === 0 ? 'same' : now > before ? 'up' : 'down', amount, kind: 'percent', before, now };
}

export type Compared = { id: string; unit: FactUnit; now: number | null; before: number | null };
export type Moved = { id: string; unit: FactUnit; change: Change };

// A move smaller than this is not "what changed": 5 per cent of what a count or an amount was, 2 points of a rate.
export const MOVE_MIN = { percent: 5, points: 2 } as const;

// "What changed": the biggest rises and the biggest falls between the two periods, up to `each` of each, the
// largest first. Measures are compared with themselves only; a rate counts by its points, the rest by per cent.
export function biggestMoves(rows: readonly Compared[], each = 3): { rises: Moved[]; falls: Moved[] } {
  const moved: Moved[] = [];
  for (const r of rows) {
    const change = changeOf(r.now, r.before, r.unit);
    if (change && change.direction !== 'same' && change.amount >= MOVE_MIN[change.kind]) moved.push({ id: r.id, unit: r.unit, change });
  }
  const bySize = (a: Moved, b: Moved) => b.change.amount - a.change.amount || a.id.localeCompare(b.id);
  return { rises: moved.filter((m) => m.change.direction === 'up').sort(bySize).slice(0, each), falls: moved.filter((m) => m.change.direction === 'down').sort(bySize).slice(0, each) };
}
