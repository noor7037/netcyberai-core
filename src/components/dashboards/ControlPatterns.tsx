import Link from 'next/link';
import type { ReactNode } from 'react';
import { BarList, Panel, StatStrip, StatusChip, type Decision, type Stat, type Tone } from '@/components/control/console/Console';
import { Columns, Scatter, type Column } from '@/components/control/console/Charts';
import type { ControlInsights } from '@/lib/control/insights';
import { ATT_LINE, HW_LINE, MIN_GROUP, MIN_PEERS, median, peerComparison, type LearningPatterns, type PeerMetric, type PeerRow } from '@/lib/control/learning-patterns';
import { LOW_ATTENDANCE } from '@/lib/control/insights';
import { t, tOr, type Lang } from '@/lib/i18n';

// The pattern views of the Control dashboard (C577): extra panels at the end of the Learning and Schools tabs, the
// whole Parents and staff tab, and the decisions these patterns add to Decide today. Every panel says in one line what
// it means and links to where to act. Children, parents and teachers are counted, never named; a group under
// MIN_GROUP people shows "too few to show". With nothing to compute from, a figure says "No data yet".

type Props = { p: LearningPatterns; ins: ControlInsights; lang: Lang };

const FEES_FLOOR = 75; // the fees-collected line in the scatter, as the school table's colour band uses it
const rupees = (minor: number) => `₹${Math.round(minor / 100).toLocaleString('en-IN')}`;
const pctText = (lang: Lang, v: number | null) => (v === null ? t(lang, 'control.ins.noData') : `${v}%`);
const band = (v: number | null, low: number, high: number): Tone => (v === null ? 'off' : v < low ? 'fault' : v < high ? 'watch' : 'ok');
const share = (a: number, b: number): number | null => (b > 0 ? Math.round((100 * a) / b) : null);
const weekLabel = (lang: Lang, w: number) => (w === 0 ? t(lang, 'control.ins.att.thisWeek') : w === 1 ? t(lang, 'control.ins.att.lastWeek') : t(lang, 'control.ins.att.weeksAgo', { n: w }));

// The one line under a panel title: what the pattern means for the founder.
function Means({ lang, children }: { lang: Lang; children: ReactNode }) {
  return (
    <p className="mb-3 rounded-md bg-royal/5 px-3 py-2 text-sm text-slate">
      <span className="font-bold">{t(lang, 'control.pat.means')} </span>
      {children}
    </p>
  );
}

function Act({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="mt-3 inline-flex min-h-[44px] items-center text-sm font-bold text-royal underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal">
      {children}
    </Link>
  );
}

const Empty = ({ children }: { children: ReactNode }) => <p className="text-sm text-slate">{children}</p>;

// ---- Decide today ---------------------------------------------------------------------------------------------------
// Classes the existing Decide list already names (its first three "needs help" classes), so a pattern does not repeat them.
function alreadyNamed(ins: ControlInsights): Set<string> {
  const drop = (c: ControlInsights['classes'][number]) => (c.attendance !== null && c.attendancePrev !== null ? c.attendance - c.attendancePrev : 0);
  const help = ins.classes.filter((c) => c.lowAttendance > 0 || drop(c) <= -5 || (c.homework !== null && c.homework < 60)).sort((a, b) => b.lowAttendance - a.lowAttendance || drop(a) - drop(b));
  return new Set(help.slice(0, 3).map((c) => c.classId));
}

export function patternDecisions(p: LearningPatterns, ins: ControlInsights, lang: Lang): Decision[] {
  const out: Decision[] = [];
  const named = alreadyNamed(ins);
  const area = t(lang, 'control.ins.area.learning');
  const schoolsArea = t(lang, 'control.ins.area.schools');

  for (const d of p.drops.filter((x) => !named.has(x.classId)).slice(0, 2)) {
    out.push({ id: `pat-drop-${d.classId}`, title: t(lang, 'control.pat.dec.drop', { cls: d.className, school: d.school, n: d.drop }), why: t(lang, 'control.pat.dec.drop.why', { now: d.current, usual: d.usual }), area, tone: 'watch', href: `/control/schools/${d.schoolId}`, action: t(lang, 'control.ins.dec.risk.do') });
  }

  const lowSubject = p.subjects.find((s) => s.share !== null && s.share < HW_LINE && s.checked >= MIN_GROUP * 3);
  if (lowSubject) {
    out.push({ id: `pat-hw-${lowSubject.key}`, title: t(lang, 'control.pat.dec.hw', { subject: lowSubject.name, n: lowSubject.share ?? 0 }), why: t(lang, 'control.pat.dec.hw.why'), area, tone: 'watch', href: '/control?tab=learning#pat-hw', action: t(lang, 'control.pat.dec.hw.do') });
  }

  // A school far below the median school, not already named for a low score (under 60) by the health decision.
  const scored = ins.schools.filter((s) => s.score !== null);
  const med = scored.length >= MIN_PEERS ? median(scored.map((s) => s.score ?? 0)) : null;
  if (med !== null) {
    for (const s of scored.filter((x) => (x.score ?? 0) >= 60 && (x.score ?? 0) <= med - 15).slice(0, 2)) {
      out.push({ id: `pat-peer-${s.schoolId}`, title: t(lang, 'control.pat.dec.peer', { school: s.name, n: s.score ?? 0, med: Math.round(med) }), why: t(lang, 'control.pat.dec.peer.why'), area: schoolsArea, tone: 'watch', href: `/control/schools/${s.schoolId}`, action: t(lang, 'control.ins.dec.risk.do') });
    }
  }

  if (p.support.complaintsLate > 0) {
    out.push({ id: 'pat-complaints', title: t(lang, p.support.complaintsLate === 1 ? 'control.pat.dec.complaints.one' : 'control.pat.dec.complaints', { n: p.support.complaintsLate }), why: t(lang, 'control.pat.dec.complaints.why'), area: schoolsArea, tone: 'fault', href: '/control/tickets', action: t(lang, 'control.pat.dec.complaints.do') });
  }

  for (const s of p.teachers.schools.filter((x) => x.lessonsBefore > 0 && x.lessonsNow === 0).slice(0, 2)) {
    out.push({ id: `pat-stopped-${s.schoolId}`, title: t(lang, 'control.pat.dec.stopped', { school: s.name }), why: t(lang, 'control.pat.dec.stopped.why', { n: s.lessonsBefore }), area: schoolsArea, tone: 'watch', href: `/control/schools/${s.schoolId}`, action: t(lang, 'control.pat.dec.stopped.do') });
  }
  return out;
}

// ---- Learning tab ---------------------------------------------------------------------------------------------------
export function LearningPatternPanels({ p, ins, lang }: Props) {
  const day = (d: number) => t(lang, (['control.pat.day.1', 'control.pat.day.2', 'control.pat.day.3', 'control.pat.day.4', 'control.pat.day.5', 'control.pat.day.6'] as const)[d - 1]);

  // Weekdays: the lowest day against the average of all six.
  const rated = p.weekdays.filter((w) => w.rate !== null);
  const avg = rated.length > 0 ? rated.reduce((a, w) => a + (w.rate ?? 0), 0) / rated.length : null;
  const lowest = rated.length > 0 ? rated.reduce((a, w) => ((w.rate ?? 101) < (a.rate ?? 101) ? w : a)) : null;
  const lowestGap = lowest && avg !== null ? avg - (lowest.rate ?? 0) : 0;

  // Children in bands, the chronic trend.
  const bandTones: Tone[] = ['fault', 'watch', 'info', 'ok'];
  const bandKeys = ['under50', 'to75', 'to90', 'over90'] as const;
  const underLine = p.bands.counts[0] !== null && p.bands.counts[1] !== null ? (p.bands.counts[0] ?? 0) + (p.bands.counts[1] ?? 0) : null;
  const chronicSeen = p.chronic.map((c, i) => ({ ...c, w: 7 - i })).filter((c) => c.low !== null);
  const chronicFirst = chronicSeen[0];
  const chronicLast = chronicSeen[chronicSeen.length - 1];

  // Scatter: classes with attendance and homework and at least MIN_GROUP children.
  const scatterClasses = ins.classes.filter((c) => c.attendance !== null && c.homework !== null);
  const shownClasses = scatterClasses.filter((c) => c.children >= MIN_GROUP);
  const hiddenClasses = scatterClasses.length - shownClasses.length;

  const hwWithShare = p.subjects.filter((s) => s.share !== null);
  const hwHidden = p.subjects.length - hwWithShare.length;

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel id="pat-weekday" title={t(lang, 'control.pat.wd.title')} meta={t(lang, 'control.pat.wd.meta')}>
          {rated.length === 0 ? (
            <Empty>{t(lang, 'control.pat.noMarks')}</Empty>
          ) : (
            <>
              <Means lang={lang}>{lowest && lowestGap >= 2 ? t(lang, 'control.pat.wd.means', { day: day(lowest.day), rate: Math.round(lowest.rate ?? 0), avg: Math.round(avg ?? 0) }) : t(lang, 'control.pat.wd.flat')}</Means>
              <Columns
                label={t(lang, 'control.pat.wd.title')}
                hiddenText={t(lang, 'control.pat.small')} noDataText={t(lang, 'control.ins.noData')}
                max={100}
                items={p.weekdays.map((w): Column => ({ id: `d${w.day}`, label: day(w.day), value: w.rate === null ? null : Math.round(w.rate), display: w.rate === null ? undefined : `${Math.round(w.rate)}%`, tone: lowest && lowestGap >= 2 && w.day === lowest.day ? 'fault' : 'info' }))}
              />
              <Act href="/control/schools">{t(lang, 'control.pat.wd.act')}</Act>
            </>
          )}
        </Panel>

        <Panel id="pat-bands" title={t(lang, 'control.pat.band.title')} meta={t(lang, 'control.pat.band.meta')}>
          {p.bands.total === 0 ? (
            <Empty>{t(lang, 'control.pat.noMarks')}</Empty>
          ) : (
            <>
              <Means lang={lang}>{underLine !== null ? t(lang, 'control.pat.band.means', { n: underLine, total: p.bands.total, line: LOW_ATTENDANCE }) : t(lang, 'control.pat.band.small')}</Means>
              <Columns label={t(lang, 'control.pat.band.title')} hiddenText={t(lang, 'control.pat.small')} noDataText={t(lang, 'control.ins.noData')} items={bandKeys.map((k, i): Column => ({ id: k, label: t(lang, `control.pat.band.${k}`), value: p.bands.counts[i], small: p.bands.counts[i] === null, tone: bandTones[i], href: i < 2 ? '/control?tab=learning#classes' : undefined }))} />
              <Act href="/control?tab=learning#classes">{t(lang, 'control.pat.band.act')}</Act>
            </>
          )}
        </Panel>
      </div>

      <Panel id="pat-chronic" title={t(lang, 'control.pat.chr.title', { n: LOW_ATTENDANCE })} meta={t(lang, 'control.pat.chr.meta')}>
        {chronicSeen.length === 0 ? (
          <Empty>{t(lang, 'control.pat.noMarks')}</Empty>
        ) : (
          <>
            <Means lang={lang}>
              {chronicFirst !== chronicLast && chronicFirst.low !== null && chronicLast.low !== null
                ? t(lang, chronicLast.low > chronicFirst.low ? 'control.pat.chr.up' : chronicLast.low < chronicFirst.low ? 'control.pat.chr.down' : 'control.pat.chr.same', { now: chronicLast.low, then: chronicFirst.low, n: chronicFirst.w - chronicLast.w })
                : t(lang, 'control.pat.chr.one')}
            </Means>
            <Columns
              label={t(lang, 'control.pat.chr.title', { n: LOW_ATTENDANCE })}
              hiddenText={t(lang, 'control.pat.small')} noDataText={t(lang, 'control.ins.noData')}
              items={p.chronic.map((c, i): Column => ({ id: `w${i}`, label: weekLabel(lang, 7 - i), value: c.low, small: c.low === null && c.assessed > 0, tone: 'fault', href: '/control?tab=learning#classes' }))}
            />
            <Act href="/control?tab=learning#classes">{t(lang, 'control.pat.band.act')}</Act>
          </>
        )}
      </Panel>

      <Panel id="pat-scatter" title={t(lang, 'control.pat.sc.title')} meta={t(lang, 'control.pat.sc.meta', { a: ATT_LINE, h: HW_LINE })}>
        {shownClasses.length === 0 ? (
          <Empty>{t(lang, 'control.pat.sc.empty')}</Empty>
        ) : (
          <>
            <Means lang={lang}>{t(lang, 'control.pat.sc.means', { a: ATT_LINE, h: HW_LINE })}</Means>
            <Scatter
              label={t(lang, 'control.pat.sc.title')}
              xLine={ATT_LINE}
              yLine={HW_LINE}
              xLabel={t(lang, 'control.pat.sc.x')}
              yLabel={t(lang, 'control.pat.sc.y')}
              lowTitle={t(lang, 'control.pat.sc.low')}
              lowEmpty={t(lang, 'control.pat.sc.lowNone')}
              columns={[t(lang, 'control.ins.cls.where'), t(lang, 'control.pat.sc.x'), t(lang, 'control.pat.sc.y')]}
              dots={shownClasses.map((c) => ({ id: c.classId, label: `${c.school}, ${c.className}: ${t(lang, 'control.pat.sc.dot', { a: c.attendance ?? 0, h: c.homework ?? 0 })}`, x: c.attendance ?? 0, y: c.homework ?? 0, href: `/control/schools/${c.schoolId}` }))}
            />
            {hiddenClasses > 0 && <p className="mt-2 text-xs text-slate/80">{t(lang, 'control.pat.sc.hidden', { n: hiddenClasses })}</p>}
          </>
        )}
      </Panel>

      <Panel id="pat-drops" title={t(lang, 'control.pat.drop.title')} meta={t(lang, 'control.pat.drop.meta')} flush>
        <div className="px-4 pt-4">
          <Means lang={lang}>{t(lang, 'control.pat.drop.means')}</Means>
        </div>
        {p.drops.length === 0 ? (
          <p className="px-4 pb-4 text-sm text-slate">{t(lang, 'control.pat.drop.none')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-sm">
              <thead>
                <tr className="text-left text-xs text-slate/80">
                  <th className="px-4 py-2 font-semibold">{t(lang, 'control.ins.cls.where')}</th>
                  <th className="px-2 py-2 text-right font-semibold">{t(lang, 'control.pat.drop.now')}</th>
                  <th className="px-2 py-2 text-right font-semibold">{t(lang, 'control.pat.drop.usual')}</th>
                  <th className="px-4 py-2 text-right font-semibold">{t(lang, 'control.pat.drop.gap')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate/10">
                {p.drops.map((d) => (
                  <tr key={d.classId} className="hover:bg-royal/5">
                    <td className="px-4 py-2">
                      <Link href={`/control/schools/${d.schoolId}`} className="inline-flex min-h-[44px] items-center font-semibold text-royal underline">
                        {d.school}, {d.className}
                      </Link>
                    </td>
                    <td className="px-2 py-2 text-right font-bold tabular-nums">{d.current}%</td>
                    <td className="px-2 py-2 text-right tabular-nums">{d.usual}%</td>
                    <td className="px-4 py-2 text-right">
                      <StatusChip tone={d.drop >= 15 ? 'fault' : 'watch'}>{t(lang, 'control.pat.drop.points', { n: d.drop })}</StatusChip>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel id="pat-hw" title={t(lang, 'control.pat.hw.title')} meta={t(lang, 'control.pat.hw.meta')}>
          {p.subjects.length === 0 ? (
            <Empty>{t(lang, 'control.pat.hw.empty')}</Empty>
          ) : (
            <>
              <Means lang={lang}>{t(lang, 'control.pat.hw.means', { n: p.homeworkSet.perClassWeek === null ? t(lang, 'control.ins.noData') : p.homeworkSet.perClassWeek })}</Means>
              {hwWithShare.length > 0 && <BarList of={100} bars={hwWithShare.map((s) => ({ id: s.key, label: s.name, value: s.share ?? 0, display: `${s.share}%`, note: t(lang, 'control.pat.hw.set', { n: s.set }), tone: band(s.share, HW_LINE, 80) }))} />}
              {hwHidden > 0 && <p className="mt-2 text-xs text-slate/80">{t(lang, 'control.pat.hw.hidden', { n: hwHidden })}</p>}
              <Act href="/control/schools">{t(lang, 'control.pat.hw.act')}</Act>
            </>
          )}
        </Panel>

        <Panel id="pat-pace" title={t(lang, 'control.pat.pace.title')} meta={t(lang, 'control.pat.pace.meta')} flush>
          <div className="px-4 pt-4">
            <Means lang={lang}>{t(lang, 'control.pat.pace.means')}</Means>
          </div>
          {p.pace.length === 0 ? (
            <p className="px-4 pb-4 text-sm text-slate">{t(lang, 'control.pat.pace.empty')}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[28rem] text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate/80">
                    <th className="px-4 py-2 font-semibold">{t(lang, 'control.pat.pace.subject')}</th>
                    <th className="px-2 py-2 text-right font-semibold">{t(lang, 'control.pat.pace.planned')}</th>
                    <th className="px-2 py-2 text-right font-semibold">{t(lang, 'control.pat.pace.taught')}</th>
                    <th className="px-4 py-2 text-right font-semibold">{t(lang, 'control.pat.pace.delayed')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate/10">
                  {p.pace.map((r) => {
                    const covered = share(Math.min(r.taught, r.planned), r.planned);
                    return (
                      <tr key={r.key}>
                        <td className="px-4 py-2 font-semibold text-slate">{r.name}</td>
                        <td className="px-2 py-2 text-right tabular-nums">{r.planned}</td>
                        <td className="px-2 py-2 text-right tabular-nums">
                          {r.taught}
                          {covered !== null && <span className="ml-1 text-xs text-slate/80">({covered}%)</span>}
                        </td>
                        <td className="px-4 py-2 text-right">{r.delayedShare === null ? <span className="text-slate/80">{t(lang, 'control.ins.noData')}</span> : <StatusChip tone={r.delayedShare >= 30 ? 'fault' : r.delayedShare >= 15 ? 'watch' : 'ok'}>{r.delayedShare}%</StatusChip>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <div className="px-4 pb-3">
            <Act href="/control/schools">{t(lang, 'control.pat.pace.act')}</Act>
          </div>
        </Panel>
      </div>
    </>
  );
}

// ---- Schools tab ----------------------------------------------------------------------------------------------------
const PCT_METRICS: PeerMetric[] = ['attendance', 'homework', 'fees'];
function peerTone(metric: PeerMetric, gap: number | null, med: number | null): Tone {
  if (gap === null || med === null) return 'off';
  const rel = metric === 'lessons' ? (med > 0 ? (gap / med) * 100 : 0) : gap;
  const [bad, warn] = metric === 'lessons' ? [30, 15] : [10, 5];
  return rel <= -bad ? 'fault' : rel <= -warn ? 'watch' : rel >= warn ? 'ok' : 'info';
}
const peerValue = (lang: Lang, m: PeerMetric, v: number | null) => (v === null ? t(lang, 'control.ins.noData') : PCT_METRICS.includes(m) ? `${v}%` : String(v));
const gapText = (g: number) => (g > 0 ? `+${g}` : String(g));

export function SchoolPatternPanels({ p, ins, lang }: Props) {
  const peers = peerComparison(ins.schools);
  const enough = peers.some((r) => r.median !== null);
  const sizeBands = [
    { id: 'u20', test: (n: number) => n < 20 },
    { id: 'b30', test: (n: number) => n >= 20 && n < 30 },
    { id: 'b40', test: (n: number) => n >= 30 && n < 40 },
    { id: 'o40', test: (n: number) => n >= 40 },
  ] as const;
  const sized = ins.classes.filter((c) => c.children > 0);
  const perTeacher = ins.schools.filter((s) => s.teachers > 0).map((s) => ({ s, v: Math.round((s.students / s.teachers) * 10) / 10 }));
  const perTeacherMed = median(perTeacher.map((x) => x.v));
  const feesDots = ins.schools.filter((s) => s.attendance !== null && s.feesCollected !== null);
  const ageTones: Tone[] = ['info', 'watch', 'watch', 'fault'];
  const ageKeys = ['d30', 'd60', 'd90', 'over90'] as const;
  const overdue = p.feesAge.reduce((a, b) => a + b.amountMinor, 0);

  return (
    <>
      <Panel id="pat-peer" title={t(lang, 'control.pat.peer.title')} meta={t(lang, 'control.pat.peer.meta')} flush>
        <div className="px-4 pt-4">
          <Means lang={lang}>{t(lang, 'control.pat.peer.means')}</Means>
        </div>
        {!enough ? (
          <p className="px-4 pb-4 text-sm text-slate">{t(lang, 'control.pat.peer.few', { n: MIN_PEERS })}</p>
        ) : (
          <>
            <ul className="grid border-y border-slate/10 sm:grid-cols-2 lg:grid-cols-4" aria-label={t(lang, 'control.pat.peer.title')}>
              {peers.map((r: PeerRow) => (
                <li key={r.metric} className="flex flex-col gap-1 border-b border-r border-slate/10 px-4 py-3 text-sm">
                  <span className="font-semibold text-slate">{t(lang, `control.pat.peer.${r.metric}`)}</span>
                  <span className="text-slate/85">{t(lang, 'control.pat.peer.median', { v: peerValue(lang, r.metric, r.median) })}</span>
                  {r.best && (
                    <Link href={`/control/schools/${r.best.schoolId}`} className="inline-flex min-h-[44px] items-center text-royal underline">
                      {t(lang, 'control.pat.peer.best', { school: r.best.name, v: peerValue(lang, r.metric, r.best.value) })}
                    </Link>
                  )}
                  {r.weakest && (
                    <Link href={`/control/schools/${r.weakest.schoolId}`} className="inline-flex min-h-[44px] items-center font-semibold text-royal underline">
                      {t(lang, 'control.pat.peer.weakest', { school: r.weakest.name, v: peerValue(lang, r.metric, r.weakest.value) })}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate/80">
                    <th className="px-4 py-2 font-semibold">{t(lang, 'control.ins.sch.school')}</th>
                    {peers.map((r) => (
                      <th key={r.metric} className="px-2 py-2 text-right font-semibold">
                        {t(lang, `control.pat.peer.${r.metric}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate/10">
                  {ins.schools.map((s) => (
                    <tr key={s.schoolId} className="hover:bg-royal/5">
                      <td className="px-4 py-2">
                        <Link href={`/control/schools/${s.schoolId}`} className="inline-flex min-h-[44px] items-center font-semibold text-royal underline">
                          {s.name}
                        </Link>
                      </td>
                      {peers.map((r) => {
                        const cell = r.schools.find((x) => x.schoolId === s.schoolId);
                        return (
                          <td key={r.metric} className="px-2 py-2 text-right tabular-nums">
                            <span className="mr-2">{peerValue(lang, r.metric, cell?.value ?? null)}</span>
                            {cell?.gap !== null && cell?.gap !== undefined && <StatusChip tone={peerTone(r.metric, cell.gap, r.median)}>{gapText(cell.gap)}</StatusChip>}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel id="pat-fees" title={t(lang, 'control.pat.fees.title')} meta={t(lang, 'control.pat.fees.meta')}>
          {overdue === 0 ? (
            <Empty>{t(lang, 'control.pat.fees.none')}</Empty>
          ) : (
            <>
              <Means lang={lang}>{t(lang, 'control.pat.fees.means')}</Means>
              <Columns
                label={t(lang, 'control.pat.fees.title')}
                hiddenText={t(lang, 'control.pat.small')} noDataText={t(lang, 'control.ins.noData')}
                items={p.feesAge.map((a, i): Column => ({ id: ageKeys[i], label: `${t(lang, `control.pat.fees.${ageKeys[i]}`)}${a.children === null ? '' : ` · ${t(lang, 'control.pat.fees.children', { n: a.children })}`}`, value: a.amountMinor, display: rupees(a.amountMinor), tone: ageTones[i], href: '/control?tab=schools#health' }))}
              />
              <Act href="/control?tab=schools#health">{t(lang, 'control.pat.fees.act')}</Act>
            </>
          )}
        </Panel>

        <Panel id="pat-feesatt" title={t(lang, 'control.pat.fa.title')} meta={t(lang, 'control.pat.fa.meta', { a: ATT_LINE, f: FEES_FLOOR })}>
          {feesDots.length === 0 ? (
            <Empty>{t(lang, 'control.pat.fa.empty')}</Empty>
          ) : (
            <>
              <Means lang={lang}>{t(lang, 'control.pat.fa.means')}</Means>
              <Scatter
                label={t(lang, 'control.pat.fa.title')}
                xLine={ATT_LINE}
                yLine={FEES_FLOOR}
                xLabel={t(lang, 'control.pat.sc.x')}
                yLabel={t(lang, 'control.pat.fa.y')}
                lowTitle={t(lang, 'control.pat.fa.low')}
                lowEmpty={t(lang, 'control.pat.fa.lowNone')}
                columns={[t(lang, 'control.ins.sch.school'), t(lang, 'control.pat.sc.x'), t(lang, 'control.pat.fa.y')]}
                dots={feesDots.map((s) => ({ id: s.schoolId, label: `${s.name}: ${t(lang, 'control.pat.fa.dot', { a: s.attendance ?? 0, f: s.feesCollected ?? 0 })}`, x: s.attendance ?? 0, y: s.feesCollected ?? 0, href: `/control/schools/${s.schoolId}` }))}
              />
            </>
          )}
        </Panel>
      </div>

      <Panel id="pat-growth" title={t(lang, 'control.pat.gr.title')} meta={t(lang, 'control.pat.gr.meta')}>
        <Means lang={lang}>{t(lang, 'control.pat.gr.means')}</Means>
        <div className="grid gap-6 lg:grid-cols-3">
          <div>
            <h3 className="mb-2 text-sm font-bold text-slate">{t(lang, 'control.pat.gr.added')}</h3>
            {p.growth.every((g) => g.added === 0) ? (
              <Empty>{t(lang, 'control.ins.noData')}</Empty>
            ) : (
              <Columns
                label={t(lang, 'control.pat.gr.added')}
                hiddenText={t(lang, 'control.pat.small')} noDataText={t(lang, 'control.ins.noData')}
                items={p.growth.map((g): Column => ({ id: g.month, label: new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { month: 'short', timeZone: 'UTC' }).format(new Date(`${g.month}-01T00:00:00Z`)), value: g.added, tone: 'ok', href: '/control/schools' }))}
              />
            )}
          </div>
          <div>
            <h3 className="mb-2 text-sm font-bold text-slate">{t(lang, 'control.pat.gr.size')}</h3>
            {sized.length === 0 ? (
              <Empty>{t(lang, 'control.ins.noData')}</Empty>
            ) : (
              <Columns label={t(lang, 'control.pat.gr.size')} hiddenText={t(lang, 'control.pat.small')} noDataText={t(lang, 'control.ins.noData')} items={sizeBands.map((b): Column => ({ id: b.id, label: t(lang, `control.pat.gr.size.${b.id}`), value: sized.filter((c) => b.test(c.children)).length, tone: b.id === 'o40' ? 'watch' : 'info' }))} />
            )}
          </div>
          <div>
            <h3 className="mb-2 text-sm font-bold text-slate">{t(lang, 'control.pat.gr.ratio')}</h3>
            {perTeacher.length === 0 ? (
              <Empty>{t(lang, 'control.ins.noData')}</Empty>
            ) : (
              <BarList bars={perTeacher.map(({ s, v }) => ({ id: s.schoolId, label: s.name, value: v, display: String(v), tone: perTeacherMed !== null && v > perTeacherMed * 1.5 ? 'watch' : 'info', href: `/control/schools/${s.schoolId}` }))} />
            )}
          </div>
        </div>
      </Panel>
    </>
  );
}

// ---- Parents and staff tab ------------------------------------------------------------------------------------------
const TICKET_CATEGORIES = ['not_working', 'how_to', 'data_correction', 'sign_in', 'billing', 'other'];

export function PeoplePanels({ p, lang }: Props) {
  const { teachers, parents, support } = p;
  const activeShare = share(teachers.activeTotal, teachers.teacherTotal);
  const sameShare = share(teachers.sameDay.same, teachers.sameDay.total);
  const consentShare = share(parents.consentGiven, parents.children);
  const reachedShare = parents.reached === null ? (parents.parentsTotal > 0 && parents.delivered === 0 ? 0 : null) : share(parents.reached, parents.parentsTotal);
  const hours = support.ticketReplyHours;
  const replyText = hours === null ? t(lang, 'control.ins.noData') : hours < 48 ? t(lang, 'control.pat.unit.hours', { n: Math.round(hours * 10) / 10 }) : t(lang, 'control.pat.unit.days', { n: Math.round(hours / 24) });
  const ratingTones: Tone[] = ['fault', 'fault', 'watch', 'ok', 'ok'];

  const stats: Stat[] = [
    { id: 'teachers', label: t(lang, 'control.pat.st.teachers'), value: pctText(lang, activeShare), tone: band(activeShare, 50, 80), note: t(lang, 'control.pat.st.teachers.note', { a: teachers.activeTotal, n: teachers.teacherTotal }), href: '/control?tab=people#pat-teachers' },
    { id: 'sameday', label: t(lang, 'control.pat.st.sameday'), value: pctText(lang, sameShare), tone: band(sameShare, 50, 80), note: t(lang, 'control.pat.st.sameday.note'), href: '/control?tab=people#pat-teachers' },
    { id: 'consent', label: t(lang, 'control.pat.st.consent'), value: pctText(lang, consentShare), tone: band(consentShare, 60, 85), note: t(lang, 'control.pat.st.consent.note', { n: parents.consentWithdrawn }), href: '/control?tab=schools' },
    { id: 'reached', label: t(lang, 'control.pat.st.reached'), value: parents.reached === null && parents.parentsTotal > 0 && reachedShare === null ? t(lang, 'control.pat.small') : pctText(lang, reachedShare), tone: band(reachedShare, 50, 80), note: t(lang, 'control.pat.st.reached.note', { n: parents.delivered }), href: '/control/messaging-cost' },
    { id: 'complaints', label: t(lang, 'control.pat.st.complaints'), value: support.complaintsOpen === null ? t(lang, 'control.pat.small') : String(support.complaintsOpen), tone: support.complaintsLate > 0 ? 'fault' : 'ok', note: t(lang, 'control.pat.st.complaints.note', { n: support.complaintsLate }), href: '/control/tickets' },
    { id: 'tickets', label: t(lang, 'control.pat.st.tickets'), value: String(support.ticketsOpen), tone: support.ticketsOpen > 0 ? 'watch' : 'ok', note: t(lang, 'control.pat.st.tickets.note', { v: replyText }), href: '/control/support' },
  ];

  const lessonKeys = ['none', 'few', 'some', 'many'] as const;
  const lessonTones: Tone[] = ['fault', 'watch', 'info', 'ok'];
  const lessonHref = '/control?tab=schools';

  return (
    <>
      <StatStrip stats={stats} label={t(lang, 'control.pat.st.aria')} min={190} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel id="pat-teachers" title={t(lang, 'control.pat.te.title')} meta={t(lang, 'control.pat.te.meta')}>
          {teachers.schools.length === 0 ? (
            <Empty>{t(lang, 'control.ins.noData')}</Empty>
          ) : (
            <>
              <Means lang={lang}>{t(lang, 'control.pat.te.means')}</Means>
              <BarList
                bars={teachers.schools.map((s) => {
                  const known = s.total !== null && s.active !== null;
                  const sh = known ? share(s.active ?? 0, s.total ?? 0) : null;
                  return { id: s.schoolId, label: s.name, value: sh ?? 0, display: known ? t(lang, 'control.pat.te.of', { a: s.active ?? 0, n: s.total ?? 0 }) : t(lang, 'control.pat.small'), tone: band(sh, 50, 80), href: `/control/schools/${s.schoolId}` };
                })}
                of={100}
              />
            </>
          )}
        </Panel>

        <Panel id="pat-lessons" title={t(lang, 'control.pat.le.title')} meta={t(lang, 'control.pat.le.meta')}>
          {teachers.teacherTotal === 0 ? (
            <Empty>{t(lang, 'control.ins.noData')}</Empty>
          ) : (
            <>
              <Means lang={lang}>{t(lang, 'control.pat.le.means')}</Means>
              <Columns label={t(lang, 'control.pat.le.title')} hiddenText={t(lang, 'control.pat.small')} noDataText={t(lang, 'control.ins.noData')} items={lessonKeys.map((k, i): Column => ({ id: k, label: t(lang, `control.pat.le.${k}`), value: teachers.perTeacher[i], small: teachers.perTeacher[i] === null, tone: lessonTones[i], href: lessonHref }))} />
              <Act href={lessonHref}>{t(lang, 'control.pat.le.act')}</Act>
            </>
          )}
        </Panel>
      </div>

      <Panel id="pat-parents" title={t(lang, 'control.pat.pa.title')} meta={t(lang, 'control.pat.pa.meta')}>
        <Means lang={lang}>{t(lang, 'control.pat.pa.means')}</Means>
        <div className="grid gap-6 lg:grid-cols-2">
          <ul className="flex flex-col divide-y divide-slate/10 text-sm" aria-label={t(lang, 'control.pat.pa.title')}>
            {(
              [
                { id: 'consent', value: t(lang, 'control.pat.pa.consent.v', { a: parents.consentGiven, b: parents.children }), href: '/control?tab=schools' },
                { id: 'withdrawn', value: String(parents.consentWithdrawn), href: '/control?tab=schools' },
                { id: 'reached', value: parents.reached === null ? t(lang, 'control.pat.small') : String(parents.reached), href: '/control/messaging-cost' },
                { id: 'delivered', value: String(parents.delivered), href: '/control/messaging-cost' },
                { id: 'ptm', value: t(lang, 'control.pat.pa.ptm.v', { n: parents.ptmBooked, a: parents.ptmAttended, m: parents.ptmMarked }), href: '/control/schools' },
                { id: 'events', value: parents.eventYes === null || parents.eventNo === null ? t(lang, 'control.pat.small') : t(lang, 'control.pat.pa.events.v', { y: parents.eventYes, n: parents.eventNo }), href: '/control/schools' },
                { id: 'pulse', value: parents.pulseResponses === null ? t(lang, 'control.pat.small') : t(lang, 'control.pat.pa.pulse.v', { r: parents.pulseResponses, s: parents.pulseSent }), href: '/control/schools' },
              ] as const
            ).map((r) => (
              <li key={r.id}>
                <Link href={r.href} className="flex min-h-[44px] items-center justify-between gap-3 px-1 hover:bg-royal/5">
                  <span className="text-slate">{t(lang, `control.pat.pa.${r.id}`)}</span>
                  <span className="font-bold tabular-nums text-slate">{r.value}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div>
            <h3 className="mb-2 text-sm font-bold text-slate">{t(lang, 'control.pat.pa.rating')}</h3>
            {parents.ratingsTotal === 0 ? (
              <Empty>{t(lang, 'control.ins.noData')}</Empty>
            ) : (
              <Columns label={t(lang, 'control.pat.pa.rating')} hiddenText={t(lang, 'control.pat.small')} noDataText={t(lang, 'control.ins.noData')} items={parents.ratings.map((v, i): Column => ({ id: `r${i + 1}`, label: t(lang, 'control.pat.pa.star', { n: i + 1 }), value: v, small: v === null, tone: ratingTones[i] }))} />
            )}
          </div>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel id="pat-complaints" title={t(lang, 'control.pat.cp.title')} meta={t(lang, 'control.pat.cp.meta')} flush>
          <div className="px-4 pt-4">
            <Means lang={lang}>{t(lang, 'control.pat.cp.means')}</Means>
          </div>
          {support.complaints.length === 0 ? (
            <p className="px-4 pb-4 text-sm text-slate">{t(lang, 'control.pat.cp.none')}</p>
          ) : (
            <>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate/80">
                    <th className="px-4 py-2 font-semibold">{t(lang, 'control.pat.cp.source')}</th>
                    <th className="px-2 py-2 text-right font-semibold">{t(lang, 'control.pat.cp.open')}</th>
                    <th className="px-4 py-2 text-right font-semibold">{t(lang, 'control.pat.cp.closed')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate/10">
                  {support.complaints.map((c) => (
                    <tr key={c.source}>
                      <td className="px-4 py-2 font-semibold text-slate">{tOr(lang, `control.pat.cp.src.${c.source}`, c.source.replace(/_/g, ' '))}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{c.open === null ? <span className="text-slate/80">{t(lang, 'control.pat.small')}</span> : c.open}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{c.closed === null ? <span className="text-slate/80">{t(lang, 'control.pat.small')}</span> : c.closed}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="flex flex-wrap gap-x-6 gap-y-1 px-4 py-3 text-sm text-slate">
                <span>{t(lang, 'control.pat.cp.openDays', { n: support.complaintsOpenDays === null ? t(lang, 'control.ins.noData') : support.complaintsOpenDays })}</span>
                <span>{t(lang, 'control.pat.cp.closeDays', { n: support.complaintsCloseDays === null ? t(lang, 'control.ins.noData') : support.complaintsCloseDays })}</span>
                <span className={support.complaintsLate > 0 ? 'font-bold text-coral-deep' : ''}>{t(lang, 'control.pat.cp.late', { n: support.complaintsLate })}</span>
              </p>
            </>
          )}
          <div className="px-4 pb-3">
            <Act href="/control/tickets">{t(lang, 'control.pat.cp.act')}</Act>
          </div>
        </Panel>

        <Panel id="pat-tickets" title={t(lang, 'control.pat.tk.title')} meta={t(lang, 'control.pat.tk.meta')}>
          {support.tickets.length === 0 ? (
            <Empty>{t(lang, 'control.pat.tk.none')}</Empty>
          ) : (
            <>
              <Means lang={lang}>{t(lang, 'control.pat.tk.means', { v: replyText })}</Means>
              <BarList
                bars={[...support.tickets]
                  .sort((a, b) => TICKET_CATEGORIES.indexOf(a.category) - TICKET_CATEGORIES.indexOf(b.category))
                  .map((c) => ({ id: c.category, label: tOr(lang, `control.pat.tk.cat.${c.category}`, c.category.replace(/_/g, ' ')), value: c.total, note: t(lang, 'control.pat.tk.open', { n: c.open }), tone: c.open > 0 ? 'watch' : 'info', href: '/control/tickets' }))}
              />
              <Act href="/control/support">{t(lang, 'control.pat.tk.act')}</Act>
            </>
          )}
        </Panel>
      </div>
    </>
  );
}
