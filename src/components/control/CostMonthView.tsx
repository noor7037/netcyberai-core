import Link from 'next/link';
import { InfoTip } from '@/components/app-ui/InfoTip';
import { QUIET_ACTION } from '@/components/app-ui/ModulePage';
import { ConsoleTabs, Panel, StatStrip, StatusChip, type Stat } from '@/components/control/console/Console';
import { Select } from '@/components/ui/Select';
import { COST_LIST_COLUMNS, costListCells, LIMIT_STATE_KEY, type CostMonth, type MonthLine } from '@/lib/control/messaging-cost';
import { t, tOr, type Lang } from '@/lib/i18n';
import { shiftMonth } from '@/lib/whatsapp/cost';

// Control → Messaging & Cost, one month (docs/26 slice 8f, C205). Drawn on the server from loadCostMonth: the list
// of live schools (the rows the CSV export writes), the schools at or near their limit or held back by it, the same
// month by category, six months of each school's spend, and the rates. One sentence says what every figure counts.

const TH = 'px-3 py-2 text-left text-xs font-bold uppercase tracking-wider text-slate/70';
const TD = 'px-3 py-2 text-sm text-slate tabular-nums';
const PATH = '/control/messaging-cost';
export const COST_TABS = ['spend', 'trend', 'limits', 'rates'] as const;
export type CostTab = (typeof COST_TABS)[number];
// The schools the page lists against their limit, in this order: at or over it, then those it held a message back
// for, then those near it.
const FLAG_ORDER: readonly string[] = ['reached', 'held', 'near'];
const rupees = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const count = (n: number) => n.toLocaleString('en-IN');
// A cell of the list as the screen shows it: an amount gets the rupee sign and commas, a count its commas; words stay.
const shown = (cell: string | number) => (typeof cell === 'number' ? count(cell) : /^\d+\.\d{2}$/.test(cell) ? rupees(Math.round(Number(cell) * 100)) : cell);

export function monthName(lang: Lang, month: string, short = false): string {
  return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { month: short ? 'short' : 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`));
}

// The month switch: any month from the first logged message to this one, and one step either way.
// The select is keyed by the month shown. A step by a link changes the month without loading the page afresh, and
// React does not apply a new defaultValue to a select it has already drawn: without the key it would go on naming
// the month shown before, and "Show month" would jump back to it.
export function CostMonthPicker({ data, lang }: { data: CostMonth; lang: Lang }) {
  return (
    <form method="get" action={PATH} data-cost-month-picker lang={lang} className="flex flex-wrap items-end gap-2">
      <div key={data.month} className="min-w-[12rem]">
        <Select id="cost-month" name="month" label={t(lang, 'cost.month.month')} defaultValue={data.month}>
          {data.months.map((m) => (
            <option key={m} value={m}>
              {m === data.thisMonth ? `${monthName(lang, m)} (${t(lang, 'cost.month.thisMonth')})` : monthName(lang, m)}
            </option>
          ))}
        </Select>
      </div>
      <button type="submit" data-cost-month-show className={QUIET_ACTION}>
        {t(lang, 'cost.month.show')}
      </button>
      {data.month > data.firstMonth && (
        <Link href={`${PATH}?month=${shiftMonth(data.month, -1)}`} data-cost-month-earlier className={QUIET_ACTION}>
          {t(lang, 'cost.month.earlier')}
        </Link>
      )}
      {data.month < data.thisMonth && (
        <Link href={`${PATH}?month=${shiftMonth(data.month, 1)}`} data-cost-month-later className={QUIET_ACTION}>
          {t(lang, 'cost.month.later')}
        </Link>
      )}
    </form>
  );
}

function CategoryNumbers({ line }: { line: MonthLine }) {
  return (
    <>
      <td className={TD}>{count(line.attempts)}</td>
      <td className={TD}>{count(line.delivered)}</td>
      <td className={TD}>{rupees(line.costPaise)}</td>
      <td className={TD}>{rupees(line.gstPaise)}</td>
      <td className={`${TD} font-semibold`}>{rupees(line.spentPaise)}</td>
      <td className={TD}>{count(line.onItsWay)}</td>
      <td className={TD}>{count(line.heldForBudget)}</td>
      <td className={TD}>{count(line.heldNoRate)}</td>
      <td className={TD}>{count(line.rateNotVerified)}</td>
    </>
  );
}

export function CostMonthView({ data, lang, tab = 'spend' }: { data: CostMonth; lang: Lang; tab?: CostTab }) {
  const category = (c: string) => tOr(lang, `cost.category.${c}`, c);
  const month = monthName(lang, data.month);
  const flagged = data.schools.filter((s) => FLAG_ORDER.includes(s.state)).sort((a, b) => FLAG_ORDER.indexOf(a.state) - FLAG_ORDER.indexOf(b.state));
  const tot = data.totals;
  const noRate = tot.heldNoRate + tot.rateNotVerified;
  const inForce = data.rates.filter((r) => r.inForce).length;
  const here = (id: CostTab) => (id === 'spend' ? PATH : `${PATH}?tab=${id}`);
  const stats: Stat[] = [
    { id: 'spent', label: t(lang, 'cost.c576.stat.spent'), value: rupees(tot.spentPaise), note: t(lang, 'cost.c576.stat.spent.note', { n: count(tot.delivered), month }), tone: 'info', href: here('spend') },
    { id: 'onItsWay', label: t(lang, 'cost.c576.stat.onItsWay'), value: count(tot.onItsWay), note: rupees(tot.onItsWayPaise), tone: 'info', href: here('spend') },
    { id: 'near', label: t(lang, 'cost.c576.stat.near'), value: count(flagged.length), note: t(lang, 'cost.c576.stat.near.note'), tone: flagged.length > 0 ? 'watch' : 'ok', href: here('limits') },
    { id: 'held', label: t(lang, 'cost.c576.stat.held'), value: count(tot.heldForBudget), note: t(lang, 'cost.c576.stat.held.note'), tone: tot.heldForBudget > 0 ? 'fault' : 'ok', href: here('limits') },
    { id: 'noRate', label: t(lang, 'cost.c576.stat.noRate'), value: count(noRate), note: t(lang, 'cost.c576.stat.noRate.note'), tone: noRate > 0 || data.categoriesWithoutRate.length > 0 ? 'watch' : 'ok', href: here('rates') },
    { id: 'rates', label: t(lang, 'cost.c576.stat.rates'), value: count(inForce), note: t(lang, 'cost.c576.stat.rates.note', { n: count(data.rates.length) }), tone: 'info', href: here('rates') },
  ];
  const tabs = [
    { id: 'spend', label: t(lang, 'cost.c576.tab.spend') },
    { id: 'trend', label: t(lang, 'cost.c576.tab.trend') },
    { id: 'limits', label: t(lang, 'cost.c576.tab.limits'), count: flagged.length, tone: 'watch' as const },
    { id: 'rates', label: t(lang, 'cost.c576.tab.rates'), count: data.categoriesWithoutRate.length, tone: 'watch' as const },
  ];
  return (
    <div lang={lang} data-cost-month={data.month} className="flex flex-col gap-4">
      {data.categoriesWithoutRate.length > 0 && (
        <div role="status" data-rate-gap className="rounded-xl border border-tangerine/40 bg-tangerine/10 p-4">
          <p className="text-base font-bold text-slate">{t(lang, 'cost.gap.title')}</p>
          <p className="max-w-prose text-sm text-slate">{t(lang, 'cost.gap.text', { categories: data.categoriesWithoutRate.map(category).join(', ') })}</p>
        </div>
      )}

      <StatStrip stats={stats} label={t(lang, 'cost.c576.stat.aria')} />
      <ConsoleTabs tabs={tabs} active={tab} base={PATH} keep={{ month: data.month }} label={t(lang, 'cost.c576.tabs.aria')} />

      {tab === 'spend' && (
        <>
          {/* The definitions fold away so the tables come first; one tap (or Enter) opens them. */}
          <details className="rounded-xl border border-slate/15 bg-white px-4">
            <summary className="flex min-h-[44px] cursor-pointer items-center text-sm font-semibold text-royal">{t(lang, 'cost.month.counts.summary')}</summary>
            <p data-cost-counts className="max-w-prose pb-4 text-sm text-slate">
              {t(lang, 'cost.month.counts', { month })}
            </p>
          </details>

          <div data-cost-flagged>
            <Panel
              id="cost-flagged"
              title={
                <span className="flex flex-wrap items-center gap-x-1">
                  {t(lang, 'cost.month.flagged.title')}
                  <InfoTip>
                    <p>{t(lang, 'cost.month.flagged.rule')}</p>
                    {data.month < data.thisMonth && <p data-cost-limit-then>{t(lang, 'cost.month.limitThen')}</p>}
                  </InfoTip>
                </span>
              }
              flush={flagged.length > 0}
            >
              {flagged.length === 0 && <p className="max-w-prose text-sm text-slate">{t(lang, 'cost.month.flagged.none', { month })}</p>}
              {flagged.length > 0 && (
                <ul className="divide-y divide-slate/10">
                  {flagged.map((s) => (
                    <li key={s.schoolId} data-cost-flag={s.state} className="flex flex-wrap items-center gap-2 px-4 py-3 text-sm text-slate">
                      <Link href={`/control/schools/${s.schoolId}`} className="inline-flex min-h-[44px] items-center font-bold text-royal underline">{s.schoolName}</Link>
                      <StatusChip tone={s.state === 'near' ? 'watch' : 'fault'}>{t(lang, LIMIT_STATE_KEY[s.state])}</StatusChip>
                      <span>{t(lang, 'cost.month.flagged.line', { counted: rupees(s.countedPaise), limit: rupees(s.budgetPaise ?? 0), held: count(s.heldForBudget) })}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <Panel id="cost-list" title={t(lang, 'cost.month.list.title', { month })} flush={data.schools.length > 0}>
            {data.schools.length === 0 && (
              <div>
                <p className="text-base font-bold text-slate">{t(lang, 'cost.month.list.none.title')}</p>
                <p className="max-w-prose text-sm text-slate">{t(lang, 'cost.month.list.none.do')}</p>
              </div>
            )}
            {data.schools.length > 0 && (
              <div className="overflow-x-auto">
                <table data-cost-list className="w-full min-w-[1100px] border-collapse">
                  <thead>
                    <tr className="border-b border-slate/10">
                      {COST_LIST_COLUMNS.map((k) => (
                        <th key={k} scope="col" className={TH}>
                          {t(lang, k)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.schools.map((s) => {
                      const [name, ...cells] = costListCells(lang, s);
                      return (
                        <tr key={s.schoolId} data-cost-list-row={s.schoolId} data-cost-state={s.state} className="border-b border-slate/10 last:border-0">
                          <th scope="row" className={`${TD} text-left font-semibold`}>
                            <Link href={`/control/schools/${s.schoolId}`} className="inline-flex min-h-[44px] items-center text-royal underline">
                              {name}
                            </Link>
                          </th>
                          {cells.map((cell, i) => (
                            <td key={COST_LIST_COLUMNS[i + 1]} className={TD}>
                              {shown(cell)}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <Panel id="cost-by-school" title={t(lang, 'cost.month.byCategory', { month })} flush={data.byCategory.length > 0}>
            {data.byCategory.length === 0 && (
              <div data-cost-empty>
                <p className="text-base font-bold text-slate">{t(lang, 'cost.month.empty.title', { month })}</p>
                <p className="max-w-prose text-sm text-slate">{t(lang, 'cost.month.empty.do')}</p>
              </div>
            )}
            {data.byCategory.length > 0 && (
              <div className="overflow-x-auto">
                <table data-cost-categories className="w-full min-w-[1080px] border-collapse">
                  <thead>
                    <tr className="border-b border-slate/10">
                      {(['cost.school', 'cost.category', 'cost.attempts', 'cost.month.delivered', 'cost.cost', 'cost.gst', 'cost.total', 'cost.month.onItsWay', 'cost.month.held', 'cost.month.heldNoRate', 'cost.month.rateNotVerified'] as const).map((k) => (
                        <th key={k} scope="col" className={TH}>
                          {t(lang, k)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.byCategory.flatMap((s) =>
                      s.categories.map((c, i) => (
                        <tr key={`${s.schoolId}-${c.category}`} className="border-b border-slate/10">
                          <th scope="row" className={`${TD} text-left font-semibold`}>
                            {i === 0 ? <Link href={`/control/schools/${s.schoolId}`} className="inline-flex min-h-[44px] items-center text-royal underline">{s.schoolName}</Link> : ''}
                          </th>
                          <td className={TD}>{category(c.category)}</td>
                          <CategoryNumbers line={c} />
                        </tr>
                      ))
                    )}
                    <tr data-cost-totals>
                      <th scope="row" colSpan={2} className={`${TD} text-left font-bold`}>
                        {t(lang, 'cost.totals')}
                      </th>
                      <CategoryNumbers line={data.totals} />
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </>
      )}

      {tab === 'trend' && (
        <Panel
          id="cost-history"
          title={
            <span className="flex flex-wrap items-center gap-x-1">
              {t(lang, 'cost.month.history.title', { month })}
              <InfoTip>{t(lang, 'cost.month.history.how')}</InfoTip>
            </span>
          }
          flush={data.history.schools.length > 0}
        >
          {data.history.schools.length === 0 && <p className="max-w-prose text-sm text-slate">{t(lang, 'cost.c576.history.none')}</p>}
          {data.history.schools.length > 0 && (
            <div className="overflow-x-auto">
              <table data-cost-history className="w-full min-w-[720px] border-collapse">
                <thead>
                  <tr className="border-b border-slate/10">
                    <th scope="col" className={TH}>
                      {t(lang, 'cost.school')}
                    </th>
                    {data.history.months.map((m) => (
                      <th key={m} scope="col" className="px-3 py-0 text-left text-sm font-semibold">
                        <Link href={`${PATH}?month=${m}`} aria-current={m === data.month ? 'true' : undefined} className="inline-flex min-h-[44px] items-center text-royal underline">
                          {monthName(lang, m, true)}
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.history.schools.map((s) => (
                    <tr key={s.schoolId} data-cost-history-row={s.schoolId} className="border-b border-slate/10 last:border-0">
                      <th scope="row" className={`${TD} text-left font-semibold`}>
                        <Link href={`/control/schools/${s.schoolId}`} className="inline-flex min-h-[44px] items-center text-royal underline">
                          {s.schoolName}
                        </Link>
                      </th>
                      {s.spentPaise.map((paise, i) => (
                        <td key={data.history.months[i]} className={TD}>
                          {rupees(paise)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}

      {tab === 'rates' && (
        <Panel id="cost-rates" title={t(lang, 'cost.rates')} flush={data.rates.length > 0}>
          {data.rates.length === 0 && <p className="max-w-prose text-sm text-slate">{t(lang, 'cost.rates.none')}</p>}
          {data.rates.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse">
                <thead>
                  <tr className="border-b border-slate/10">
                    {(['cost.category', 'cost.rate', 'cost.gstPercent', 'cost.from', 'cost.source', 'cost.verifiedOn', 'cost.inForce'] as const).map((k) => (
                      <th key={k} scope="col" className={TH}>
                        {t(lang, k)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.rates.map((r, i) => (
                    <tr key={`${r.category}-${r.effectiveFrom}-${i}`} className="border-b border-slate/10 last:border-0">
                      <th scope="row" className={`${TD} text-left font-semibold`}>
                        {category(r.category)}
                      </th>
                      <td className={TD}>{rupees(r.ratePaise)}</td>
                      <td className={TD}>{r.gstPercent}</td>
                      <td className={TD}>{r.effectiveFrom}</td>
                      <td className={`${TD} break-words`}>{r.verifiedSource}</td>
                      <td className={TD}>{r.verifiedAt.slice(0, 10)}</td>
                      <td className={TD}>
                        <StatusChip tone={r.inForce ? 'ok' : 'off'}>{t(lang, r.inForce ? 'cost.inForce' : 'cost.notInForce')}</StatusChip>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}
    </div>
  );
}
