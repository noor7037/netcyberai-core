import Link from 'next/link';
import type { ReactNode } from 'react';
import { AppCard } from '@/components/app-ui/Card';
import { t, type Lang, type MessageKey } from '@/lib/i18n';
import { say, sayNumber, sayPeriod, sayValue, type DashboardModel } from '@/lib/insights/dashboard';
import { comparedFacts } from '@/lib/insights/office-model';
import type { OfficeInsights } from '@/lib/insights/office';
import { biggestMoves, changeOf, dashboardHref, DASHBOARD_TABS, type Change, type ChosenRangeId, type DashboardTab, type RangeProblem } from '@/lib/insights/range';
import { screenFor } from '@/lib/insights/screens';
import { RANGE_IDS, type FactRange, type FactResult } from '@/lib/insights/types';
import { Why } from './InsightPanels';
import { sayAmount, sayChange, sayDays, sayWas } from './words';

// The parts of the dashboard that are new in C578 school b: the days (presets and a calendar), the six numbers
// that matter most, the tabs, and "What changed". Server components: no script, the days and the tab are in the address.

const PILL = 'inline-flex min-h-[44px] items-center rounded-lg px-4 text-sm font-semibold';

// ---- The days ------------------------------------------------------------------------------------------------------

export function RangeBar({ lang, rangeId, range, tab, today, problem, previous }: { lang: Lang; rangeId: ChosenRangeId; range: FactRange; tab: DashboardTab; today: string; problem: RangeProblem | null; previous: FactRange }) {
  const custom = rangeId === 'custom';
  return (
    <div data-range-bar className="flex min-w-0 flex-wrap items-center gap-3">
      <nav aria-label={t(lang, 'dash.range.label')} title={t(lang, 'dash.range.note')} data-range={rangeId} className="flex flex-wrap gap-1 rounded-xl bg-slate/5 p-1 ring-1 ring-inset ring-slate/10">
        {RANGE_IDS.map((id) => (
          <Link key={id} href={dashboardHref({ rangeId: id, range, tab })} aria-current={id === rangeId ? 'page' : undefined} className={id === rangeId ? `${PILL} bg-white text-slate shadow-sm` : `${PILL} text-slate/70 hover:text-slate`}>
            {t(lang, `dash.range.${id}` as MessageKey)}
          </Link>
        ))}
      </nav>
      <details data-custom-range open={custom || problem !== null} className="min-w-0 [&[open]]:basis-full">
        <summary className={`${PILL} cursor-pointer list-none border border-slate/10 bg-white shadow-sm [&::-webkit-details-marker]:hidden ${custom ? 'ring-2 ring-inset ring-sapphire' : 'text-slate'}`}>{t(lang, 'c578b.range.custom')}</summary>
        <form method="get" action="/app/dashboard" className="mt-2 flex flex-wrap items-end gap-3 rounded-xl border border-slate/10 bg-white p-3">
          {tab !== 'today' && <input type="hidden" name="tab" value={tab} />}
          <label className="flex min-w-0 flex-col gap-1 text-sm font-semibold text-slate">
            {t(lang, 'c578b.range.from')}
            <input type="date" name="from" required max={today} defaultValue={custom ? range.from : undefined} className="min-h-[44px] rounded-md border border-slate/30 bg-white px-3 text-base font-normal text-slate" />
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-sm font-semibold text-slate">
            {t(lang, 'c578b.range.to')}
            <input type="date" name="to" required max={today} defaultValue={custom ? range.to : undefined} className="min-h-[44px] rounded-md border border-slate/30 bg-white px-3 text-base font-normal text-slate" />
          </label>
          <button type="submit" className="inline-flex min-h-[44px] items-center rounded-lg bg-sapphire px-4 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal">
            {t(lang, 'c578b.range.apply')}
          </button>
          <p className="basis-full text-sm text-slate/70">{t(lang, 'c578b.range.help')}</p>
        </form>
      </details>
      {problem && (
        <p role="alert" data-range-problem={problem} className="basis-full rounded-md bg-off-white px-3 py-2 text-sm font-semibold text-slate">
          {t(lang, `c578b.range.problem.${problem}` as MessageKey)}
        </p>
      )}
      {rangeId !== 'today' && (
        <span data-range-days className="text-sm font-semibold text-slate/70">
          {sayPeriod(lang, { period: 'range', range })}
        </span>
      )}
      <span data-range-compared className="text-sm text-slate/70">
        {t(lang, 'c578b.range.compared', { period: sayDays(lang, previous) })}
      </span>
    </div>
  );
}

// ---- The tabs ------------------------------------------------------------------------------------------------------

export const tabLabel = (lang: Lang, tab: DashboardTab): string => t(lang, (tab === 'staff' ? 'c578b.group.staff' : `dash.group.${tab}`) as MessageKey);

// Links, the days kept in each. The row scrolls sideways on a phone; the page does not.
export function TabBar({ lang, rangeId, range, tab }: { lang: Lang; rangeId: ChosenRangeId; range: FactRange; tab: DashboardTab }) {
  return (
    <nav aria-label={t(lang, 'c578b.tabs.label')} data-tabs className="-mx-1 max-w-full overflow-x-auto px-1">
      <ul className="flex w-max gap-1 border-b border-slate/10">
        {DASHBOARD_TABS.map((id) => (
          <li key={id}>
            <Link href={dashboardHref({ rangeId, range, tab: id })} data-tab={id} aria-current={id === tab ? 'page' : undefined} className={`inline-flex min-h-[44px] items-center whitespace-nowrap border-b-2 px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal ${id === tab ? 'border-sapphire text-slate' : 'border-transparent text-slate/70 hover:text-slate'}`}>
              {tabLabel(lang, id)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

// ---- The change beside a number --------------------------------------------------------------------------------------

export function ChangeLine({ change, previous, lang }: { change: Change | null; previous: FactRange; lang: Lang }) {
  if (!change) return null;
  return (
    <span data-change={change.direction} className="text-xs font-semibold text-slate">
      <span aria-hidden="true">{change.direction === 'up' ? '▲' : change.direction === 'down' ? '▼' : '='} </span>
      {sayChange(lang, change, previous)}
    </span>
  );
}

// The change of a fact that is about days, against the same fact for the days before; null where it cannot be said.
export const factChange = (fact: FactResult, before: readonly FactResult[] | undefined): Change | null => {
  const was = before?.find((f) => f.id === fact.id);
  return fact.period === 'range' && fact.state === 'ok' && was?.state === 'ok' ? changeOf(fact.value, was.value, fact.unit) : null;
};

// ---- The six numbers that matter most ---------------------------------------------------------------------------------

type Measure = { id: string; label: string; value: string; detail: string | null; change: Change | null; href: string | null; muted: boolean };

export function KeyMeasures({ lang, facts, before, insights, model, range, previous, rangeId }: { lang: Lang; facts: readonly FactResult[]; before: readonly FactResult[] | undefined; insights: OfficeInsights | undefined; model: DashboardModel; range: FactRange; previous: FactRange; rangeId: ChosenRangeId }) {
  const fact = (id: string) => facts.find((f) => f.id === id);
  const fromFact = (id: string): Measure | null => {
    const f = fact(id);
    if (!f) return null;
    return { id, label: say(lang, `fact.${id}.label`), value: sayValue(lang, f), detail: f.period === 'range' ? null : sayPeriod(lang, f), change: factChange(f, before), href: f.href, muted: f.state !== 'ok' };
  };
  const hw = insights?.homework?.school;
  const hwBefore = insights?.homeworkBefore;
  const homework: Measure | null = hw
    ? { id: 'homework.done', label: t(lang, 'c578b.kpi.homework'), value: hw.rate === null ? t(lang, 'dash.noData') : sayNumber(hw.rate, 'percent'), detail: hw.rate === null ? null : t(lang, 'c578b.kpi.homework.detail', { done: sayNumber(hw.done, 'count'), checked: sayNumber(hw.checked, 'count') }), change: changeOf(hw.rate, hwBefore?.rate ?? null, 'percent'), href: screenFor.homework('due', range), muted: hw.rate === null }
    : null;
  const open: Measure = { id: 'open', label: t(lang, 'c578b.kpi.open'), value: sayNumber(model.attention.length, 'count'), detail: t(lang, 'c578b.kpi.open.detail'), change: null, href: `${dashboardHref({ rangeId, range, tab: 'today' })}#needs-attention`, muted: false };
  const measures = [fromFact('attendance.present_rate'), fromFact('fees.collected'), fromFact('fees.overdue'), homework, fromFact('syllabus.coverage'), open].filter((m): m is Measure => m !== null);
  return (
    <section aria-label={t(lang, 'c578b.kpi.title')} data-key-measures>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {measures.map((m) => {
          const body: ReactNode = (
            <>
              <span className="text-sm font-medium text-slate/70">{m.label}</span>
              <span data-measure-value className={`mt-1 font-extrabold tabular-nums tracking-tight text-slate ${m.muted ? 'text-base' : 'text-3xl'}`}>{m.value}</span>
              <ChangeLine change={m.change} previous={previous} lang={lang} />
              {m.detail && <span className="mt-auto pt-1 text-xs text-slate/70">{m.detail}</span>}
            </>
          );
          const cls = 'flex min-h-[88px] flex-1 flex-col rounded-xl p-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal';
          return (
            <li key={m.id} data-measure={m.id} className="nca-lift flex min-w-0 flex-col rounded-2xl border border-slate/10 bg-white p-3 shadow-sm">
              {m.href ? <Link href={m.href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ---- What changed -------------------------------------------------------------------------------------------------------

export function WhatChanged({ lang, facts, before, insights, previous, at }: { at: string; lang: Lang; facts: readonly FactResult[]; before: readonly FactResult[] | undefined; insights: OfficeInsights | undefined; previous: FactRange }) {
  const rows = comparedFacts(facts, before ?? []);
  const hw = insights?.homework?.school;
  if (hw && insights?.homeworkBefore) rows.push({ id: 'homework.done', unit: 'percent', now: hw.rate, before: insights.homeworkBefore.rate });
  const { rises, falls } = biggestMoves(rows);
  const label = (id: string) => (id === 'homework.done' ? t(lang, 'c578b.kpi.homework') : say(lang, `fact.${id}.label`));
  const line = (m: (typeof rises)[number], dir: 'up' | 'down') => {
    const was = sayWas(lang, m.change, m.unit);
    return (
      <li key={m.id} data-moved={dir} className="text-sm text-slate">
        {t(lang, dir === 'up' ? 'c578b.changed.up' : 'c578b.changed.down', { label: label(m.id), amount: sayAmount(lang, m.change), before: was.before, now: was.now })}
      </li>
    );
  };
  return (
    <AppCard title={t(lang, 'c578b.changed.title')} description={t(lang, 'c578b.changed.note', { period: sayDays(lang, previous) })} tone="azure" actions={<Why lang={lang} rule="c578b.rule.changed" sources={[]} at={at} />}>
      <div data-what-changed>
        {rows.length === 0 ? (
          <p data-changed-none className="text-sm text-slate">{t(lang, 'dash.chart.none')}</p>
        ) : rises.length + falls.length === 0 ? (
          <p data-changed-quiet className="text-sm text-slate">{t(lang, 'c578b.changed.quiet')}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {rises.map((m) => line(m, 'up'))}
            {falls.map((m) => line(m, 'down'))}
          </ul>
        )}
      </div>
    </AppCard>
  );
}
