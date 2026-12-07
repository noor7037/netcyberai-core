import Link from 'next/link';
import type { ReactNode } from 'react';
import { AppCard } from '@/components/app-ui/Card';
import { Icon } from '@/components/visual/Icons';
import type { ColorToken } from '@/lib/contracts/modules';
import { t, tCount, type Lang, type MessageKey } from '@/lib/i18n';
import { saySources, sayNumber, sayTime } from '@/lib/insights/dashboard';
import type { ExamSpread, FeeForecast, HomeworkInsight, OfficeInsights, ParentReach, SyllabusPace } from '@/lib/insights/office';
import { EXAM_BANDS, SLIP_LISTED_MAX, type LoadRow, type Share, type Slipping, type WeekdayPattern } from '@/lib/insights/office-rules';
import { screenFor } from '@/lib/insights/screens';
import type { FactRange } from '@/lib/insights/types';
import { FactChart, type FactChartRow } from '../FactChart';

// The insights that are new in C578 school b, one card each, in the tab they belong to. Each says how it is
// counted ("Why this?"), has a table beside every chart, and says "No data yet" where nothing was recorded: never
// a made-up zero. Lists are in the school's own order (class order, names), never by a share. This file draws; the
// counting is in src/lib/insights/office.ts and office-rules.ts.

const TH = 'py-2 pr-3 text-xs font-bold uppercase tracking-wide text-slate/70';
const TD = 'py-2 pr-3 align-top';
const WHY_BUTTON = 'flex h-11 w-11 shrink-0 cursor-pointer list-none items-center justify-center rounded-full text-slate/70 hover:bg-slate/5 hover:text-slate focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal [&::-webkit-details-marker]:hidden';

// "Why this?": the rule in plain words, what it was counted from, and when it was read.
export function Why({ lang, rule, sources, at }: { lang: Lang; rule: MessageKey; sources: readonly string[]; at: string }) {
  return (
    <details data-why-insight={rule} className="text-sm text-slate">
      <summary className={WHY_BUTTON} title={t(lang, 'myDay.why')}>
        <Icon name="info" className="h-5 w-5" />
        <span className="sr-only">{t(lang, 'myDay.why')}</span>
      </summary>
      <div className="mt-1 flex flex-col gap-1 rounded-lg bg-off-white p-3 text-sm text-slate">
        <p>{t(lang, 'dash.why.rule', { rule: t(lang, rule) })}</p>
        {sources.length > 0 && <p className="text-slate/70">{t(lang, 'dash.why.source', { sources: saySources(lang, sources) })}</p>}
        <p className="text-slate/70">{t(lang, 'c578b.why.at', { time: sayTime(lang, at) })}</p>
      </div>
    </details>
  );
}

const noData = (lang: Lang) => (
  <p data-insight-none className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">
    {t(lang, 'dash.chart.none')}
  </p>
);

type PanelProps = { lang: Lang; at: string };

function Table({ head, children, caption }: { head: readonly string[]; children: ReactNode; caption: string }) {
  return (
    <div className="max-w-full overflow-x-auto">
      <table className="w-full text-left text-sm text-slate">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={`${i}-${h}`} scope="col" className={TH}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&>tr]:border-t [&>tr]:border-slate/10">{children}</tbody>
      </table>
    </div>
  );
}

// A chart of the office's own kind, with its table, from rows said in words.
function InsightChart({ id, title, note, kind, tone, rows, href, lang, why }: { id: string; title: string; note: string; kind: 'bars' | 'progress'; tone: ColorToken; rows: FactChartRow[]; href: string | null; lang: Lang; why: ReactNode }) {
  return (
    <FactChart id={id} title={title} note={note} kind={kind} tone={tone} rows={rows} href={href} words={{ showAs: t(lang, 'dash.chart.showAs'), chart: t(lang, 'dash.chart.chart'), table: t(lang, 'dash.chart.table'), what: t(lang, 'dash.chart.what'), value: t(lang, 'dash.chart.value'), none: t(lang, 'dash.chart.none'), open: t(lang, 'dash.open') }}>
      {why}
    </FactChart>
  );
}

// ---- Today -------------------------------------------------------------------------------------------------------------

export function SlippingPanel({ lang, at, data }: PanelProps & { data: NonNullable<OfficeInsights['slipping']> }) {
  const { listed, total } = data;
  const rate = (r: number) => sayNumber(r, 'percent');
  return (
    <AppCard title={t(lang, 'c578b.slip.title')} description={t(lang, 'c578b.slip.note')} tone="coral" actions={<Why lang={lang} rule="c578b.rule.slip" sources={['attendance', 'students']} at={at} />}>
      <div data-insight="slipping">
        {data.seen === 0 ? (
          noData(lang)
        ) : total === 0 ? (
          <p data-insight-quiet className="text-sm text-slate">{t(lang, 'c578b.slip.none')}</p>
        ) : (
          <>
            <p className="mb-2 text-sm font-semibold text-slate">
              {tCount(lang, 'c578b.slip.count', total)}
              {total > SLIP_LISTED_MAX ? ` ${t(lang, 'c578b.slip.shown', { n: listed.length })}` : ''}
            </p>
            <Table caption={t(lang, 'c578b.slip.title')} head={[t(lang, 'c578b.slip.child'), t(lang, 'c578b.slip.class'), t(lang, 'c578b.slip.weeks')]}>
              {listed.map((c: Slipping) => (
                <tr key={c.studentId} data-slipping={c.studentId}>
                  <td className={TD}>
                    <Link href={`/app/students/${c.studentId}`} className="inline-flex min-h-[44px] items-center font-semibold text-sapphire underline">
                      {c.name}
                    </Link>
                  </td>
                  <td className={TD}>{c.className}</td>
                  <td className={`${TD} tabular-nums`}>{c.rates.map(rate).join(' → ')}</td>
                </tr>
              ))}
            </Table>
          </>
        )}
      </div>
    </AppCard>
  );
}

// ---- Learning -----------------------------------------------------------------------------------------------------------

export function WeekdayPanel({ lang, at, data }: PanelProps & { data: WeekdayPattern }) {
  const rows: FactChartRow[] = data.school.map((d) => ({ label: t(lang, `c578b.wd.${d.weekday}` as MessageKey), value: d.rate, text: d.rate === null ? t(lang, 'dash.chart.gap') : sayNumber(d.rate, 'percent') }));
  return (
    <div className="flex min-w-0 flex-col gap-4 lg:col-span-2" data-insight="weekdays">
      <InsightChart id="weekday-pattern" title={t(lang, 'c578b.weekday.title')} note={t(lang, 'c578b.weekday.note')} kind="progress" tone="royal" rows={rows} href={null} lang={lang} why={<Why lang={lang} rule="c578b.rule.weekday" sources={['attendance', 'classes']} at={at} />} />
      {data.classes.length > 0 && data.weekdays.length > 0 && (
        <AppCard title={t(lang, 'c578b.weekday.byClass')} tone="royal">
          <Table caption={t(lang, 'c578b.weekday.byClass')} head={[t(lang, 'c578b.slip.class'), ...data.weekdays.map((d) => t(lang, `c578b.wd.${d}` as MessageKey))]}>
            {data.classes.map((c) => (
              <tr key={c.classId}>
                <th scope="row" className={`${TD} font-semibold`}>
                  {c.label}
                </th>
                {data.weekdays.map((d) => (
                  <td key={d} className={`${TD} tabular-nums`}>
                    {c.rates[d] === null ? <span aria-label={t(lang, 'c578b.wd.none')}>–</span> : sayNumber(c.rates[d] as number, 'percent')}
                  </td>
                ))}
              </tr>
            ))}
          </Table>
        </AppCard>
      )}
    </div>
  );
}

export function PacePanel({ lang, at, data }: PanelProps & { data: SyllabusPace }) {
  const rows: FactChartRow[] = data.classes.map((c) => {
    const trend = c.trend ? ` · ${t(lang, `c578b.pace.${c.trend}` as MessageKey)}` : '';
    const text = c.expected === null ? t(lang, 'c578b.pace.plain', { taught: c.taught, planned: c.planned }) : `${t(lang, 'c578b.pace.row', { taught: c.taught, planned: c.planned, expected: c.expected })}${trend}`;
    return { label: c.label, value: c.planned === 0 ? null : Math.round((c.taught / c.planned) * 1000) / 10, text, href: '/app/syllabus' };
  });
  return (
    <InsightChart
      id="syllabus-pace"
      title={t(lang, 'c578b.pace.title')}
      note={data.elapsedPercent === null ? t(lang, 'c578b.pace.noBasis') : t(lang, 'c578b.pace.note', { percent: data.elapsedPercent })}
      kind="progress"
      tone="grape"
      rows={rows}
      href="/app/syllabus"
      lang={lang}
      why={<Why lang={lang} rule={data.elapsedPercent === null ? 'c578b.rule.pace.plain' : 'c578b.rule.pace'} sources={['syllabus_units', 'syllabus_progress', 'academic_sessions']} at={at} />}
    />
  );
}

export function HomeworkPanels({ lang, at, data, range }: PanelProps & { data: HomeworkInsight; range: FactRange }) {
  const rowsOf = (shares: readonly Share[]): FactChartRow[] => shares.map((s) => ({ label: s.name, value: s.rate, text: t(lang, 'c578b.hw.text', { rate: s.rate === null ? '' : sayNumber(s.rate, 'percent'), done: sayNumber(s.done, 'count'), checked: sayNumber(s.checked, 'count') }) }));
  const why = <Why lang={lang} rule="c578b.rule.homework" sources={['homework', 'homework_targets', 'homework_status', 'students']} at={at} />;
  return (
    <>
      <InsightChart id="homework-by-subject" title={t(lang, 'c578b.hw.subject.title')} note={t(lang, 'c578b.hw.note')} kind="progress" tone="azure" rows={rowsOf(data.bySubject)} href={screenFor.homework('due', range)} lang={lang} why={why} />
      <InsightChart id="homework-by-teacher" title={t(lang, 'c578b.hw.teacher.title')} note={t(lang, 'c578b.hw.note')} kind="progress" tone="azure" rows={rowsOf(data.byTeacher)} href={screenFor.homework('due', range)} lang={lang} why={why} />
    </>
  );
}

// Hidden where there is nothing to show: no published marks, or the module off.
export function ExamPanel({ lang, at, data }: PanelProps & { data: ExamSpread[] }) {
  if (data.length === 0) return null;
  return (
    <div className="min-w-0 lg:col-span-2">
      <AppCard title={t(lang, 'c578b.exam.title')} description={t(lang, 'c578b.exam.note')} tone="violet" actions={<Why lang={lang} rule="c578b.rule.exam" sources={[]} at={at} />}>
        <div data-insight="exams">
          <Table caption={t(lang, 'c578b.exam.title')} head={[t(lang, 'c578b.slip.class'), t(lang, 'c578b.exam.subject'), t(lang, 'c578b.exam.exam'), t(lang, 'c578b.exam.children'), t(lang, 'c578b.exam.average'), ...EXAM_BANDS.map((b) => t(lang, `c578b.band.${b}` as MessageKey))]}>
            {data.map((r) => (
              <tr key={`${r.classId}-${r.subjectName}`}>
                <th scope="row" className={`${TD} font-semibold`}>
                  {r.className}
                </th>
                <td className={TD}>{r.subjectName}</td>
                <td className={TD}>{r.examName}</td>
                <td className={`${TD} tabular-nums`}>{r.children}</td>
                <td className={`${TD} tabular-nums`}>{sayNumber(r.mean, 'percent')}</td>
                {EXAM_BANDS.map((b) => (
                  <td key={b} className={`${TD} tabular-nums`}>
                    {r.bands[b] ?? 0}
                  </td>
                ))}
              </tr>
            ))}
          </Table>
        </div>
      </AppCard>
    </div>
  );
}

// ---- Money ----------------------------------------------------------------------------------------------------------------

const monthWords = (lang: Lang, key: string) => new Date(`${key}-01T00:00:00Z`).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { month: 'short', year: '2-digit', timeZone: 'UTC' });

export function FeesPanels({ lang, at, data }: PanelProps & { data: FeeForecast }) {
  const why = (rule: MessageKey) => <Why lang={lang} rule={rule} sources={['fees_ledger', 'payments']} at={at} />;
  const months: FactChartRow[] = data.months.map((m) => ({ label: monthWords(lang, m.key), value: m.rate, text: m.rate === null ? t(lang, 'c578b.fees.noDue') : t(lang, 'c578b.fees.monthText', { rate: sayNumber(m.rate, 'percent'), paid: sayNumber(m.paid, 'inr_paise'), billed: sayNumber(m.billed, 'inr_paise') }) }));
  const hasOverdue = data.overdueByAge.some((a) => a.count > 0);
  const ages: FactChartRow[] = data.overdueByAge.map((a) => ({ label: t(lang, `c578b.age.${a.bucket}` as MessageKey), value: hasOverdue ? a.minor : null, text: `${sayNumber(a.minor, 'inr_paise')} · ${tCount(lang, 'c578b.fees.entries', a.count)}` }));
  return (
    <>
      <AppCard title={t(lang, 'c578b.fees.next.title')} description={t(lang, 'c578b.fees.next.note')} tone="tangerine" actions={why('c578b.rule.fees.next')}>
        <p data-insight="fees-next" className="flex flex-wrap items-baseline gap-x-3 text-slate">
          <span className="text-3xl font-extrabold tabular-nums">{sayNumber(data.dueNext30.minor, 'inr_paise')}</span>
          <span className="text-sm text-slate/70">{tCount(lang, 'c578b.fees.entries', data.dueNext30.count)}</span>
        </p>
      </AppCard>
      <InsightChart id="fees-by-month" title={t(lang, 'c578b.fees.months.title')} note={t(lang, 'c578b.fees.months.note')} kind="progress" tone="tangerine" rows={months} href={null} lang={lang} why={why('c578b.rule.fees.months')} />
      <InsightChart id="fees-by-age" title={t(lang, 'c578b.fees.age.title')} note={t(lang, 'c578b.fees.age.note')} kind="bars" tone="tangerine" rows={ages} href={screenFor.dues('overdue')} lang={lang} why={why('c578b.rule.fees.age')} />
    </>
  );
}

// ---- Parents --------------------------------------------------------------------------------------------------------------

export function ReachPanel({ lang, at, data }: PanelProps & { data: ParentReach[] }) {
  const share = (part: number, whole: number) => (whole === 0 ? '' : ` (${sayNumber(Math.round((part / whole) * 1000) / 10, 'percent')})`);
  return (
    <AppCard title={t(lang, 'c578b.reach.title')} description={t(lang, 'c578b.reach.note')} tone="cyan" actions={<Why lang={lang} rule="c578b.rule.reach" sources={['communication_log', 'students', 'pulse_messages', 'pulse_response_log']} at={at} />}>
      <div data-insight="reach">
        {data.length === 0 ? (
          noData(lang)
        ) : (
          <Table caption={t(lang, 'c578b.reach.title')} head={[t(lang, 'c578b.slip.class'), t(lang, 'c578b.reach.messages'), t(lang, 'c578b.reach.delivered'), t(lang, 'c578b.reach.read'), t(lang, 'c578b.reach.pulses'), t(lang, 'c578b.reach.replies')]}>
            {data.map((r) => (
              <tr key={r.classId}>
                <th scope="row" className={`${TD} font-semibold`}>
                  {r.className}
                </th>
                <td className={`${TD} tabular-nums`}>{r.messages}</td>
                <td className={`${TD} tabular-nums`}>
                  {r.delivered}
                  {share(r.delivered, r.messages)}
                </td>
                <td className={`${TD} tabular-nums`}>
                  {r.read}
                  {share(r.read, r.messages)}
                </td>
                <td className={`${TD} tabular-nums`}>{r.pulses}</td>
                <td className={`${TD} tabular-nums`}>{r.replies}</td>
              </tr>
            ))}
          </Table>
        )}
      </div>
    </AppCard>
  );
}

// ---- Staff ----------------------------------------------------------------------------------------------------------------

export function LoadPanel({ lang, at, data }: PanelProps & { data: LoadRow[] }) {
  return (
    <AppCard title={t(lang, 'c578b.load.title')} description={t(lang, 'c578b.load.note')} tone="sapphire" actions={<Why lang={lang} rule="c578b.rule.load" sources={['timetable_entries', 'substitutions']} at={at} />}>
      <div data-insight="teacher-load">
        {data.length === 0 ? (
          noData(lang)
        ) : (
          <Table caption={t(lang, 'c578b.load.title')} head={[t(lang, 'c578b.load.teacher'), t(lang, 'c578b.load.periods'), t(lang, 'c578b.load.covers')]}>
            {data.map((r) => (
              <tr key={r.teacher_id}>
                <th scope="row" className={`${TD} font-semibold`}>
                  {r.name}
                </th>
                <td className={`${TD} tabular-nums`}>{r.periods}</td>
                <td className={`${TD} tabular-nums`}>{r.covers}</td>
              </tr>
            ))}
          </Table>
        )}
      </div>
    </AppCard>
  );
}
