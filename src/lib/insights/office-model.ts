import type { ColorToken } from '@/lib/contracts/modules';
import type { DashboardChart, DashboardChartId, DashboardModel } from './dashboard';
import type { Compared } from './range';
import type { DashboardTab } from './range';
import type { FactId, FactResult } from './types';

// Where each tile and chart of the office's dashboard lives (C578 school b): the six tabs. Every tile of
// dashboardModel and every chart is in exactly one tab, so nothing is dropped (test/insights/office-tabs.test.ts
// holds it to that). Pure.

// The staff facts: counts for running the day, never a list of who (docs/26 §3 rule 4). They leave "Running the
// school" for their own tab; the rest of that group stays.
export const STAFF_FACT_IDS: readonly FactId[] = ['staff.leave_waiting', 'staff.on_leave_today', 'staff.presence_today', 'proxy.uncovered_today'];

export const TAB_CHARTS: Record<DashboardTab, readonly DashboardChartId[]> = {
  today: ['attendance-today', 'attendance-by-class'],
  learning: ['present-rate', 'syllabus-by-class', 'homework-checked'],
  money: ['fees-daily', 'fees-owed'],
  parents: ['messages-by-state'],
  staff: [],
  running: ['students-by-class', 'admissions-funnel'],
};

export type TabGroup = { id: DashboardTab; tone: ColorToken; tiles: FactResult[] };

// The tiles of a tab, in the order dashboardModel gives them (the groups of the screen and the CSV).
export function tabTiles(model: DashboardModel, tab: DashboardTab): TabGroup | null {
  const staff = (f: FactResult) => STAFF_FACT_IDS.includes(f.id);
  if (tab === 'staff') {
    const tiles = model.groups.flatMap((g) => g.tiles).filter(staff);
    return tiles.length ? { id: 'staff', tone: 'sapphire', tiles } : null;
  }
  const group = model.groups.find((g) => g.id === tab);
  const tiles = (group?.tiles ?? []).filter((f) => tab !== 'running' || !staff(f));
  return group && tiles.length ? { id: tab, tone: group.tone, tiles } : null;
}

export const tabCharts = (model: DashboardModel, tab: DashboardTab): DashboardChart[] => model.charts.filter((c) => TAB_CHARTS[tab].includes(c.id));

// The numbers about days that can be set against the days before: the same fact in both loads, counted in both.
export function comparedFacts(now: readonly FactResult[], before: readonly FactResult[]): Compared[] {
  const was = new Map(before.map((f) => [f.id, f]));
  return now
    .filter((f) => f.period === 'range' && f.state === 'ok' && was.get(f.id)?.state === 'ok')
    .map((f) => ({ id: f.id, unit: f.unit, now: f.value, before: was.get(f.id)?.value ?? null }));
}
