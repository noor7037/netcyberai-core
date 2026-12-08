import Link from 'next/link';
import type { ReactNode } from 'react';
import type { ColorToken } from '@/lib/contracts/modules';
import { FirstVisitTour } from '@/components/app-shell/FirstVisitTour';
import { ShowMeHow } from '@/components/app-shell/ShowMeHow';
import type { TourId } from '@/lib/contracts/tours';
import { t, tCount, type Lang, type MessageKey } from '@/lib/i18n';
import { chartNote, chartRowLabel, chartTitle, dashboardModel, isDayChart, sayNumber, sayPeriod, type DashboardChart, type DashboardModel } from '@/lib/insights/dashboard';
import type { OfficeInsights } from '@/lib/insights/office';
import { tabCharts, tabTiles } from '@/lib/insights/office-model';
import type { ChosenRangeId, DashboardTab, RangeProblem } from '@/lib/insights/range';
import { RANGE_IDS, type FactRange, type FactResult } from '@/lib/insights/types';
import { FactAttention, FactTile, QuickActions, WhyThis } from './dashboard-parts';
import { FactChart, type FactChartRow } from './FactChart';
import { ExamPanel, FeesPanels, HomeworkPanels, LoadPanel, PacePanel, ReachPanel, SlippingPanel, WeekdayPanel } from './school/InsightPanels';
import { ChangeLine, factChange, KeyMeasures, RangeBar, TabBar, tabLabel, WhatChanged } from './school/OfficeParts';

// The principal's and school admin's dashboard (docs/26 slice 8d, C203;
// anatomy of docs/19 §3.3): the hero band with what needs a person, the
// day's numbers, the attention list, the rest of the numbers in groups a
// principal recognises, charts each with a table, and quick actions.
//
// Every number is a school fact (src/lib/insights): counted from the
// school's own rows, in the reader's own session, at the moment the page
// was asked for. A tile and each bar of a chart open the rows behind them
// (a fact whose screen cannot yet list exactly its rows is drawn without a
// link), and "Why this?" says the rule, the source and the time. A fact
// that was not loaded is not drawn: no tile, no zero. This file does not
// count anything.

export type OfficeDashboardData = {
  schoolName: string;
  rangeId: ChosenRangeId;
  range: FactRange;
  facts: FactResult[];
  // How many facts could not be computed just now.
  failed: number;
  // C578 school b: with a `tab`, the dashboard is drawn as the six numbers that matter most and that tab (its tiles,
  // charts and insights); without one, as the whole list of every tile and chart in order (the development gallery).
  tab?: DashboardTab;
  today?: string;
  // A custom range that was asked for and could not be used.
  problem?: RangeProblem | null;
  // The same number of days before `range`, and the facts about days counted for them.
  previous?: FactRange;
  before?: FactResult[];
  insights?: OfficeInsights;
};

const greeting = (lang: Lang, now: Date): string => {
  const hour = Number(new Intl.DateTimeFormat('en-IN', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }).format(now));
  const date = now.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
  return `${t(lang, hour < 12 ? 'myDay.morning' : hour < 17 ? 'myDay.afternoon' : 'myDay.evening')} · ${date}`;
};

// The midnight band: where you are, and how many things need you. The things themselves, each with its one tap,
// are the attention list below (C235-C: the band no longer repeats them as chips).
// With a number missing, an empty list is not "all clear": the band says the numbers are incomplete instead.
function Hero({ data, attention, lang, now }: { data: OfficeDashboardData; attention: readonly FactResult[]; lang: Lang; now: Date }) {
  return (
    <section aria-label={t(lang, 'dash.group.today')} className="nca-mesh-dark relative overflow-hidden rounded-3xl bg-midnight p-5 text-white md:p-7">
      <span aria-hidden="true" className="nca-spectrum-bar absolute inset-x-0 top-0 h-1.5" />
      <p className="text-sm font-semibold">{greeting(lang, now)}</p>
      <h1 className="mt-1 text-2xl font-extrabold md:text-3xl">{data.schoolName || t(lang, 'module.dashboard')}</h1>
      <p data-needs-you={attention.length} className="mt-3 text-base font-semibold">
        {attention.length > 0 ? tCount(lang, 'dash.needs', attention.length) : t(lang, data.failed > 0 ? 'dash.incomplete' : 'dash.allClear')}
      </p>
    </section>
  );
}

// Today, 7 days, 30 days: links, so the choice is in the address and can be shared or bookmarked.
function RangeSwitch({ rangeId, lang }: { rangeId: ChosenRangeId; lang: Lang }) {
  return (
    <nav aria-label={t(lang, 'dash.range.label')} title={t(lang, 'dash.range.note')} data-range={rangeId} className="flex gap-1 rounded-xl bg-slate/5 p-1 ring-1 ring-inset ring-slate/10">
      {RANGE_IDS.map((id) =>
        id === rangeId ? (
          <Link key={id} href={`/app/dashboard?range=${id}`} aria-current="page" className="inline-flex min-h-[44px] items-center rounded-lg bg-white px-4 text-sm font-semibold text-slate shadow-sm">
            {t(lang, `dash.range.${id}` as MessageKey)}
          </Link>
        ) : (
          <Link key={id} href={`/app/dashboard?range=${id}`} className="inline-flex min-h-[44px] items-center rounded-lg px-4 text-sm font-semibold text-slate/70 hover:text-slate">
            {t(lang, `dash.range.${id}` as MessageKey)}
          </Link>
        )
      )}
    </nav>
  );
}

function Chart({ chart, lang }: { chart: DashboardChart; lang: Lang }) {
  // A funnel's step says how many did not go on from the step before: the two steps' own counts, one taken from the other.
  const drop = (i: number): string | undefined => {
    const before = chart.rows[i - 1]?.value;
    const now = chart.rows[i]?.value;
    return chart.kind === 'funnel' && i > 0 && before != null && now != null && before > now ? tCount(lang, 'dash.chart.drop', before - now) : undefined;
  };
  const rows: FactChartRow[] = chart.rows.map((r, i) => ({ label: chartRowLabel(lang, chart, r), value: r.value, text: r.value === null ? t(lang, 'dash.chart.gap') : sayNumber(r.value, chart.unit), href: r.href, muted: r.key === 'not_marked', note: drop(i) }));
  const gaps = chart.kind === 'line' ? chart.rows.filter((r) => r.value === null).length : 0;
  return (
    <FactChart
      id={chart.id}
      title={chartTitle(lang, chart)}
      note={chartNote(lang, chart)}
      kind={chart.kind}
      tone={chart.tone}
      rows={rows}
      href={chart.href}
      wide={chart.wide}
      centre={chart.kind === 'donut' && chart.total !== undefined ? { value: sayNumber(chart.total, chart.unit), word: t(lang, 'dash.chart.inAll') } : undefined}
      words={{ showAs: t(lang, 'dash.chart.showAs'), chart: t(lang, 'dash.chart.chart'), table: t(lang, 'dash.chart.table'), what: t(lang, isDayChart(chart) ? 'dash.chart.day' : 'dash.chart.what'), value: t(lang, 'dash.chart.value'), none: t(lang, 'dash.chart.none'), open: t(lang, 'dash.open'), gaps: gaps > 0 ? tCount(lang, 'dash.chart.gaps', gaps) : undefined }}
    >
      <WhyThis fact={chart.fact} others={chart.others} lang={lang} />
    </FactChart>
  );
}

// The tiles of one group (a heading, and each number a link to its rows).
function Group({ id, tone, tiles, lang, todayShown, before, previous }: { id: string; tone: ColorToken; tiles: readonly FactResult[]; lang: Lang; todayShown: boolean; before?: readonly FactResult[]; previous?: FactRange }) {
  return (
    <section data-group={id} aria-labelledby={`dash-group-${id}`} className="flex flex-col gap-2">
      <h2 id={`dash-group-${id}`} className="text-xs font-bold uppercase tracking-wider text-slate/70">
        {id === 'staff' ? t(lang, 'c578b.group.staff') : t(lang, `dash.group.${id}` as MessageKey)}
      </h2>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {tiles.map((f) => (
          <FactTile key={f.id} fact={f} tone={tone} lang={lang} todayShown={todayShown} change={previous && before ? <ChangeLine change={factChange(f, before)} previous={previous} lang={lang} /> : undefined} />
        ))}
      </ul>
    </section>
  );
}

function ChartGrid({ charts, lang, children }: { charts: readonly DashboardChart[]; lang: Lang; children?: ReactNode }) {
  if (charts.length === 0 && !children) return null;
  return (
    <section aria-label={t(lang, 'dash.charts')} data-charts className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {charts.map((c) => (
        <div key={c.id} className={c.wide ? 'min-w-0 lg:col-span-2' : 'min-w-0'}>
          <Chart chart={c} lang={lang} />
        </div>
      ))}
      {children}
    </section>
  );
}

// One tab: its tiles, then what belongs only to it. Nothing here counts; the insights were read by the loader.
function TabBody({ data, model, lang, now }: { data: OfficeDashboardData & { tab: DashboardTab }; model: DashboardModel; lang: Lang; now: Date }) {
  const { tab, insights, previous, before } = data;
  const at = now.toISOString();
  const group = tabTiles(model, tab);
  const charts = tabCharts(model, tab);
  const attention = <div id="needs-attention" className="scroll-mt-4"><FactAttention facts={model.attention} lang={lang} incomplete={data.failed > 0} /></div>;
  const panels: ReactNode[] = [];
  if (tab === 'today' && insights?.slipping) panels.push(<div key="slipping" className="min-w-0"><SlippingPanel lang={lang} at={at} data={insights.slipping} /></div>);
  if (tab === 'learning') {
    if (insights?.weekdays) panels.push(<WeekdayPanel key="weekdays" lang={lang} at={at} data={insights.weekdays} />);
    if (insights?.pace) panels.push(<div key="pace" className="min-w-0"><PacePanel lang={lang} at={at} data={insights.pace} /></div>);
    if (insights?.homework) panels.push(<HomeworkPanels key="homework" lang={lang} at={at} data={insights.homework} range={data.range} />);
    if (insights?.exams) panels.push(<ExamPanel key="exams" lang={lang} at={at} data={insights.exams} />);
  }
  if (tab === 'money' && insights?.fees) panels.push(<FeesPanels key="fees" lang={lang} at={at} data={insights.fees} />);
  if (tab === 'parents' && insights?.reach) panels.push(<div key="reach" className="min-w-0 lg:col-span-2"><ReachPanel lang={lang} at={at} data={insights.reach} /></div>);
  if (tab === 'staff' && insights?.teacherLoad) panels.push(<div key="load" className="min-w-0 lg:col-span-2"><LoadPanel lang={lang} at={at} data={insights.teacherLoad} /></div>);
  const empty = !group && charts.length === 0 && panels.length === 0 && tab !== 'today';
  return (
    <div data-tab-body={tab} className="flex flex-col gap-5">
      {group && <Group id={group.id} tone={group.tone} tiles={group.tiles} lang={lang} todayShown={data.rangeId === 'today'} before={before} previous={previous} />}
      {tab === 'today' && attention}
      {tab === 'today' && <WhatChanged lang={lang} facts={data.facts} before={before} insights={insights} previous={previous as FactRange} at={at} />}
      <ChartGrid charts={charts} lang={lang}>
        {panels}
      </ChartGrid>
      {empty && (
        <p data-tab-empty className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">
          {t(lang, 'c578b.tab.empty', { tab: tabLabel(lang, tab) })}
        </p>
      )}
    </div>
  );
}

export function OfficeDashboardView({ data, lang = 'en', tour, help, now = new Date() }: { data: OfficeDashboardData; lang?: Lang; tour?: TourId; help?: string; now?: Date }) {
  const model = dashboardModel(data.facts);
  const [first, ...rest] = model.groups;
  const tab = data.tab;
  const previous = data.previous;
  const exportHref = data.rangeId === 'custom' ? `/api/app/dashboard/export?from=${data.range.from}&to=${data.range.to}` : `/api/app/dashboard/export?range=${data.rangeId}`;
  const group = (g: (typeof model.groups)[number]) => <Group key={g.id} id={g.id} tone={g.tone} tiles={g.tiles} lang={lang} todayShown={data.rangeId === 'today'} />;
  return (
    <div lang={lang} data-module-page="dashboard" data-dashboard={data.rangeId} {...(tab ? { 'data-dashboard-tab': tab } : {})} className="flex min-w-0 max-w-full flex-col gap-5 p-4 md:p-6">
      <Hero data={data} attention={model.attention} lang={lang} now={now} />

      <div data-slot="more" className="flex flex-wrap items-center justify-between gap-3">
        {tab && previous ? (
          <RangeBar lang={lang} rangeId={data.rangeId} range={data.range} tab={tab} today={data.today ?? data.range.to} problem={data.problem ?? null} previous={previous} />
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <RangeSwitch rangeId={data.rangeId} lang={lang} />
            {data.rangeId !== 'today' && (
              <span data-range-days className="text-sm font-semibold text-slate/70">
                {sayPeriod(lang, { period: 'range', range: data.range })}
              </span>
            )}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {help && <ShowMeHow slug={help} />}
          <a href={exportHref} data-dashboard-export className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate/10 bg-white px-4 text-sm font-semibold text-slate shadow-sm">
            {t(lang, 'dash.export')}
          </a>
        </div>
      </div>
      {tour && <FirstVisitTour id={tour} />}

      {data.failed > 0 && (
        <p role="status" data-dashboard-incomplete className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">
          {t(lang, 'dash.incomplete')}
        </p>
      )}

      {tab && previous ? (
        <>
          <KeyMeasures lang={lang} facts={data.facts} before={data.before} insights={data.insights} model={model} range={data.range} previous={previous} rangeId={data.rangeId} />
          <TabBar lang={lang} rangeId={data.rangeId} range={data.range} tab={tab} />
          <div data-slot="body">
            <TabBody data={{ ...data, tab }} model={model} lang={lang} now={now} />
          </div>
        </>
      ) : (
        <>
          <div data-slot="body" className="flex flex-col gap-5">
            {first && group(first)}
            <FactAttention facts={model.attention} lang={lang} incomplete={data.failed > 0} />
            {rest.map(group)}
          </div>
          {model.charts.length > 0 && <ChartGrid charts={model.charts} lang={lang} />}
        </>
      )}

      <QuickActions
        lang={lang}
        actions={[
          { label: t(lang, 'dash.quick.student'), href: '/app/students?new=1', icon: 'student', tone: 'sapphire' },
          { label: t(lang, 'dash.quick.scan'), href: '/app/ask?scan=1', icon: 'sparkle', tone: 'royal' },
          { label: t(lang, 'dash.quick.register'), href: '/app/students/read-register', icon: 'reports', tone: 'sapphire' },
          { label: t(lang, 'dash.quick.attendance'), href: '/app/attendance', icon: 'attendance', tone: 'royal' },
          { label: t(lang, 'dash.quick.ticket'), href: '/app/help/ticket/new', icon: 'ticket', tone: 'gold' },
          { label: t(lang, 'dash.quick.help'), href: '/app/help', icon: 'support', tone: 'gold' },
        ]}
      />
    </div>
  );
}
