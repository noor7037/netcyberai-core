import Link from 'next/link';
import type { ReactNode } from 'react';
import { ModulePage, PRIMARY_ACTION } from '@/components/app-ui/ModulePage';
import { AreaTrend, RingProgress } from '@/components/app-ui/ProgressCharts';
import { BarList, ConsoleTabs, DecisionList, Heatmap, Panel, StatStrip, StatusChip, TileGrid, TONE_FILL, type Decision, type Stat, type Tile, type Tone } from '@/components/control/console/Console';
import type { ControlDashboardData } from '@/lib/control/dashboard';
import { LOW_ATTENDANCE, type ControlInsights } from '@/lib/control/insights';
import { t, tOr, type Lang } from '@/lib/i18n';
import { controlHeader } from '@/lib/nav/control-sections';
import { lastDays } from './dashboard-parts';

// The founder's Control dashboard as a decision console (C576, docs/43): the six measures that matter most on top,
// then one view at a time: what to decide today, how children are learning, how each school is doing, growth, and the
// platform. Every figure comes from loadControlInsights / loadControlDashboard (live schools only, C132); with nothing
// to count it says "No data yet". Children are counted by class, never named: names open in the school's own app.
// Marks and the Early Warning flags are closed to Control by the database, so learning is read from attendance,
// homework and the lessons teachers log as taught.

export const DASHBOARD_TABS = ['decide', 'learning', 'schools', 'pipeline', 'platform'] as const;
export type DashboardTab = (typeof DASHBOARD_TABS)[number];

const rupees = (paise: number) => `₹${Math.round(paise / 100).toLocaleString('en-IN')}`;
const pctText = (lang: Lang, v: number | null) => (v === null ? t(lang, 'control.ins.noData') : `${v}%`);
const change = (lang: Lang, now: number | null, prev: number | null): { delta?: string; deltaTone?: Tone } =>
  now === null || prev === null ? {} : { delta: t(lang, 'control.ins.points', { n: now - prev > 0 ? `+${now - prev}` : String(now - prev) }), deltaTone: now > prev ? 'ok' : now < prev ? 'fault' : 'off' };
const numbers = (vs: (number | null)[]) => vs.filter((v): v is number => v !== null);
const weekLabel = (lang: Lang, w: number) => (w === 0 ? t(lang, 'control.ins.att.thisWeek') : w === 1 ? t(lang, 'control.ins.att.lastWeek') : t(lang, 'control.ins.att.weeksAgo', { n: w }));
const band = (v: number | null, low: number, high: number): Tone => (v === null ? 'off' : v < low ? 'fault' : v < high ? 'watch' : 'ok');

export function ControlInsightsView({ data, ins, tab, storageOk, schoolsTable, lang = 'en', now = new Date() }: { data: ControlDashboardData; ins: ControlInsights; tab: DashboardTab; storageOk: boolean; schoolsTable: ReactNode; lang?: Lang; now?: Date }) {
  const live = data.liveSchools > 0;
  const onboarding = data.schools.filter((s) => !s.isFixture && s.stage !== 'go_live').length;
  const hwShare = ins.homework.checked > 0 ? Math.round((ins.homework.done / ins.homework.checked) * 100) : null;
  const drop = (c: ControlInsights['classes'][number]) => (c.attendance !== null && c.attendancePrev !== null ? c.attendance - c.attendancePrev : 0);
  const helpClasses = ins.classes.filter((c) => c.lowAttendance > 0 || drop(c) <= -5 || (c.homework !== null && c.homework < 60)).sort((a, b) => b.lowAttendance - a.lowAttendance || drop(a) - drop(b));
  const greatClasses = ins.classes.filter((c) => !helpClasses.includes(c) && (c.attendance ?? 0) >= 95 && (c.homework === null || c.homework >= 90));

  const stats: Stat[] = [
    { id: 'attendance', label: t(lang, 'control.ins.kpi.attendance'), value: pctText(lang, ins.attendance), ...change(lang, ins.attendance, ins.attendancePrev), tone: band(ins.attendance, 80, 90), trend: numbers(ins.attendanceWeeks), note: t(lang, 'control.ins.kpi.attendance.note'), href: '/control?tab=learning' },
    { id: 'low', label: t(lang, 'control.ins.kpi.low', { n: LOW_ATTENDANCE }), value: String(ins.lowAttendance), tone: ins.lowAttendance > 0 ? 'fault' : 'ok', note: t(lang, 'control.ins.kpi.low.note'), href: '/control?tab=learning' },
    { id: 'homework', label: t(lang, 'control.ins.kpi.homework'), value: pctText(lang, hwShare), tone: band(hwShare, 60, 80), note: t(lang, 'control.ins.kpi.homework.note', { done: ins.homework.done, checked: ins.homework.checked }), href: '/control?tab=learning' },
    { id: 'lessons', label: t(lang, 'control.ins.kpi.lessons'), value: String(ins.lessons.now), ...(ins.lessons.prev > 0 || ins.lessons.now > 0 ? { delta: t(lang, 'control.ins.kpi.lessons.prev', { n: ins.lessons.prev }), deltaTone: (ins.lessons.now >= ins.lessons.prev ? 'ok' : 'watch') as Tone } : {}), tone: 'ai', trend: ins.lessonWeeks, note: t(lang, 'control.ins.kpi.lessons.note', { n: ins.lessons.delayed }), href: '/control?tab=schools' },
    { id: 'fees', label: t(lang, 'control.ins.kpi.fees'), value: pctText(lang, ins.feesCollectedShare), ...(ins.feesOverdueMinor > 0 ? { delta: t(lang, 'control.ins.kpi.fees.overdue', { amount: rupees(ins.feesOverdueMinor) }), deltaTone: 'watch' as Tone } : {}), tone: band(ins.feesCollectedShare, 50, 75), note: t(lang, 'control.ins.kpi.fees.note', { paid: rupees(data.feesCollectedMinor) }), href: '/control?tab=schools' },
    { id: 'schools', label: t(lang, 'control.ins.kpi.schools'), value: String(data.liveSchools), tone: 'info', note: t(lang, 'control.ins.kpi.schools.note', { n: onboarding, students: data.totalStudents }), href: '/control/schools' },
  ];

  // What to decide, most important first: faults before things to watch, then by how many children or how much money.
  const decisions: Decision[] = [
    ...(storageOk ? [] : [{ id: 'storage', title: t(lang, 'control.ins.dec.storage'), why: t(lang, 'control.ins.dec.storage.why'), area: t(lang, 'control.ins.area.platform'), tone: 'fault' as Tone, href: '/control/monitoring', action: t(lang, 'control.ins.dec.storage.do') }]),
    ...helpClasses.slice(0, 3).map((c) => ({
      id: `class-${c.classId}`,
      title: c.lowAttendance > 0 ? t(lang, c.lowAttendance === 1 ? 'control.ins.dec.low.one' : 'control.ins.dec.low', { n: c.lowAttendance, cls: c.className, school: c.school }) : drop(c) <= -5 ? t(lang, 'control.ins.dec.drop', { cls: c.className, school: c.school, n: Math.abs(drop(c)) }) : t(lang, 'control.ins.dec.hw', { cls: c.className, school: c.school, n: c.homework ?? 0 }),
      why: t(lang, c.lowAttendance > 0 ? 'control.ins.dec.low.why' : 'control.ins.dec.drop.why', { n: LOW_ATTENDANCE, att: c.attendance ?? 0 }),
      area: t(lang, 'control.ins.area.learning'),
      tone: (c.lowAttendance > 0 ? 'fault' : 'watch') as Tone,
      href: `/control/schools/${c.schoolId}`,
      action: t(lang, 'control.ins.dec.risk.do'),
    })),
    ...(data.ticketsOpen > 0 ? [{ id: 'tickets', title: t(lang, data.ticketsOpen === 1 ? 'control.ins.dec.tickets.one' : 'control.ins.dec.tickets', { n: data.ticketsOpen }), why: t(lang, 'control.ins.dec.tickets.why'), area: t(lang, 'control.ins.area.schools'), tone: 'fault' as Tone, href: '/control/tickets', action: t(lang, 'control.ins.dec.tickets.do') }] : []),
    ...(ins.feesOverdueMinor > 0 ? [{ id: 'fees', title: t(lang, ins.feesOverdueChildren === 1 ? 'control.ins.dec.fees.one' : 'control.ins.dec.fees', { amount: rupees(ins.feesOverdueMinor), n: ins.feesOverdueChildren }), why: t(lang, 'control.ins.dec.fees.why'), area: t(lang, 'control.ins.area.money'), tone: 'watch' as Tone, href: '/control?tab=schools', action: t(lang, 'control.ins.dec.fees.do') }] : []),
    ...ins.schools.filter((s) => s.score !== null && s.score < 60).map((s) => ({ id: `health-${s.schoolId}`, title: t(lang, 'control.ins.dec.health', { school: s.name, n: s.score ?? 0 }), why: t(lang, 'control.ins.dec.health.why'), area: t(lang, 'control.ins.area.schools'), tone: 'watch' as Tone, href: `/control/schools/${s.schoolId}`, action: t(lang, 'control.ins.dec.risk.do') })),
    ...ins.stalled.slice(0, 2).map((s) => ({ id: `stalled-${s.schoolId}`, title: t(lang, 'control.ins.dec.stalled', { school: s.name, days: s.days }), why: t(lang, 'control.ins.dec.stalled.why', { stage: tOr(lang, `onb.stage.${s.stage}`, s.stage.replace(/_/g, ' ')) }), area: t(lang, 'control.ins.area.pipeline'), tone: 'watch' as Tone, href: `/control/schools/${s.schoolId}`, action: t(lang, 'control.ins.dec.stalled.do') })),
    ...((ins.applications.email_verified ?? 0) + (ins.applications.under_review ?? 0) > 0 ? [{ id: 'apps', title: t(lang, (ins.applications.email_verified ?? 0) + (ins.applications.under_review ?? 0) === 1 ? 'control.ins.dec.apps.one' : 'control.ins.dec.apps', { n: (ins.applications.email_verified ?? 0) + (ins.applications.under_review ?? 0) }), why: t(lang, 'control.ins.dec.apps.why'), area: t(lang, 'control.ins.area.pipeline'), tone: 'watch' as Tone, href: '/control/onboarding', action: t(lang, 'control.ins.dec.apps.do') }] : []),
    ...((ins.leads.new ?? 0) > 0 ? [{ id: 'leads', title: t(lang, ins.leads.new === 1 ? 'control.ins.dec.leads.one' : 'control.ins.dec.leads', { n: ins.leads.new ?? 0 }), why: t(lang, 'control.ins.dec.leads.why'), area: t(lang, 'control.ins.area.pipeline'), tone: 'info' as Tone, href: '/control/leads', action: t(lang, 'control.ins.dec.leads.do') }] : []),
  ].sort((a, b) => ['fault', 'watch', 'info'].indexOf(a.tone) - ['fault', 'watch', 'info'].indexOf(b.tone));

  const tabs = [
    { id: 'decide', label: t(lang, 'control.ins.tab.decide'), count: decisions.length, tone: decisions.some((d) => d.tone === 'fault') ? ('fault' as Tone) : ('watch' as Tone) },
    { id: 'learning', label: t(lang, 'control.ins.tab.learning'), count: helpClasses.length, tone: 'watch' as Tone },
    { id: 'schools', label: t(lang, 'control.ins.tab.schools') },
    { id: 'pipeline', label: t(lang, 'control.ins.tab.pipeline') },
    { id: 'platform', label: t(lang, 'control.ins.tab.platform'), count: storageOk ? 0 : 1, tone: 'fault' as Tone },
  ];

  return (
    <ModulePage
      {...controlHeader('/control', lang)}
      title={t(lang, 'control.ins.title')}
      purpose={t(lang, 'control.ins.purpose')}
      primary={
        <Link href="/control/onboarding" className={PRIMARY_ACTION}>
          {t(lang, 'control.ins.primary')}
        </Link>
      }
    >
      {!live && <p role="note" className="rounded-md border border-gold/50 bg-gold/10 p-3 text-sm text-slate">{t(lang, 'control.ins.noLive')}</p>}
      <StatStrip stats={stats} label={t(lang, 'control.ins.kpi.aria')} />
      <ConsoleTabs tabs={tabs} active={tab} base="/control" label={t(lang, 'control.ins.tabs.aria')} />

      {tab === 'decide' && (
        <Panel id="decide" title={t(lang, 'control.ins.dec.title')} meta={t(lang, 'control.ins.dec.meta')} flush>
          <DecisionList items={decisions} empty={t(lang, 'control.ins.dec.none')} />
        </Panel>
      )}

      {tab === 'learning' && (
        <>
          <Panel id="heat" title={t(lang, 'control.ins.heat.title')} meta={t(lang, 'control.ins.heat.meta')}>
            <Heatmap
              rows={ins.heat.rows}
              cols={ins.heat.cols.map((w) => weekLabel(lang, w))}
              cells={ins.heat.cells.map((row, i) => row.map((v, j) => ({ value: v, href: `/control/schools/${ins.classes.find((c) => c.classId === ins.heat.rowIds[i])?.schoolId ?? ''}`, label: t(lang, 'control.ins.heat.cell', { row: ins.heat.rows[i], col: String(ins.heat.cols[j]), v: v ?? 0 }) })))}
              low={LOW_ATTENDANCE}
              high={90}
              empty={t(lang, 'control.ins.heat.empty')}
            />
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate/80">
              <Legend tone="fault" label={t(lang, 'control.ins.heat.low', { n: LOW_ATTENDANCE })} />
              <Legend tone="watch" label={t(lang, 'control.ins.heat.mid', { n: LOW_ATTENDANCE })} />
              <Legend tone="ok" label={t(lang, 'control.ins.heat.high')} />
            </p>
          </Panel>
          <Panel id="classes" title={t(lang, 'control.ins.cls.title')} meta={t(lang, 'control.ins.cls.meta')} flush>
            {helpClasses.length + greatClasses.length === 0 ? (
              <p className="px-4 py-6 text-sm text-slate">{t(lang, 'control.ins.cls.none')}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[40rem] text-sm">
                  <thead>
                    <tr className="text-left text-xs text-slate/80">
                      <th className="px-4 py-2 font-semibold">{t(lang, 'control.ins.cls.group')}</th>
                      <th className="px-2 py-2 font-semibold">{t(lang, 'control.ins.cls.where')}</th>
                      <th className="px-2 py-2 text-right font-semibold">{t(lang, 'control.ins.cls.children')}</th>
                      <th className="px-2 py-2 font-semibold">{t(lang, 'control.ins.cls.signal')}</th>
                      <th className="px-4 py-2 font-semibold">{t(lang, 'control.ins.cls.step')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate/10">
                    {[...helpClasses.map((c) => ({ c, great: false })), ...greatClasses.map((c) => ({ c, great: true }))].map(({ c, great }) => (
                      <tr key={`${great}-${c.classId}`} className="hover:bg-royal/5">
                        <td className="px-4 py-2">
                          <StatusChip tone={great ? 'ok' : c.lowAttendance > 0 ? 'fault' : 'watch'}>{t(lang, great ? 'control.ins.cls.great' : c.lowAttendance > 0 ? 'control.ins.cls.help' : 'control.ins.cls.watch')}</StatusChip>
                        </td>
                        <td className="px-2 py-2">
                          <Link href={`/control/schools/${c.schoolId}`} className="inline-flex min-h-[44px] items-center font-semibold text-royal underline">
                            {c.school}, {c.className}
                          </Link>
                        </td>
                        <td className="px-2 py-2 text-right font-bold tabular-nums">{great ? c.children : c.lowAttendance || c.children}</td>
                        <td className="px-2 py-2 text-slate/85">
                          {great
                            ? t(lang, 'control.ins.cls.sig.great', { a: c.attendance ?? 0, h: c.homework ?? 0 })
                            : c.lowAttendance > 0
                              ? t(lang, 'control.ins.cls.sig.low', { n: LOW_ATTENDANCE })
                              : drop(c) <= -5
                                ? t(lang, 'control.ins.cls.sig.drop', { n: Math.abs(drop(c)) })
                                : t(lang, 'control.ins.cls.sig.hw', { n: c.homework ?? 0 })}
                        </td>
                        <td className="px-4 py-2 font-semibold text-slate">{t(lang, great ? 'control.ins.cls.step.great' : c.lowAttendance > 0 ? 'control.ins.cls.step.help' : 'control.ins.cls.step.watch')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel id="att" title={t(lang, 'control.ins.att.title')}>
              <BarList
                of={100}
                bars={ins.attendanceWeeks.flatMap((v, i) => (v === null ? [] : [{ id: `w${i}`, label: weekLabel(lang, 7 - i), value: v, display: pctText(lang, v), tone: band(v, 80, 90) }]))}
              />
              {ins.attendanceWeeks.every((v) => v === null) && <p className="text-sm text-slate">{t(lang, 'control.ins.heat.empty')}</p>}
            </Panel>
            <Panel id="homework" title={t(lang, 'control.ins.hw.title')}>
              {ins.classes.some((c) => c.homework !== null) ? (
                <BarList of={100} bars={ins.classes.filter((c) => c.homework !== null).map((c) => ({ id: c.classId, label: `${c.school}, ${c.className}`, value: c.homework ?? 0, display: `${c.homework}%`, tone: band(c.homework, 60, 80), href: `/control/schools/${c.schoolId}` }))} />
              ) : (
                <p className="text-sm text-slate">{t(lang, 'control.ins.hw.empty')}</p>
              )}
            </Panel>
          </div>
        </>
      )}

      {tab === 'schools' && (
        <>
          <Panel id="health" title={t(lang, 'control.ins.sch.title')} meta={t(lang, 'control.ins.sch.meta')} flush>
            {ins.schools.length === 0 ? (
              <p className="px-4 py-6 text-sm text-slate">{t(lang, 'control.ins.sch.none')}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[56rem] text-sm">
                  <thead>
                    <tr className="text-left text-xs text-slate/80">
                      {(['school', 'health', 'students', 'attendance', 'low', 'homework', 'lessons', 'fees', 'consent'] as const).map((k) => (
                        <th key={k} className={`py-2 font-semibold ${k === 'school' ? 'px-4' : 'px-2'} ${['students', 'attendance', 'low', 'homework', 'lessons', 'fees', 'consent'].includes(k) ? 'text-right' : ''}`}>
                          {t(lang, `control.ins.sch.${k}`)}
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
                        <td className="px-2 py-2">
                          {s.score === null ? (
                            <span className="text-slate/80">{t(lang, 'control.ins.noData')}</span>
                          ) : (
                            <span className="flex min-w-[8rem] items-center gap-2">
                              <span className="w-8 font-extrabold tabular-nums">{s.score}</span>
                              <span className="h-2 flex-1 rounded-full bg-slate/10">
                                <span className={`block h-2 rounded-full ${TONE_FILL[band(s.score, 60, 80)]}`} style={{ width: `${s.score}%` }} />
                              </span>
                            </span>
                          )}
                        </td>
                        <td className="px-2 py-2 text-right tabular-nums">{s.students}</td>
                        <td className="px-2 py-2 text-right tabular-nums">{pctText(lang, s.attendance)}</td>
                        <td className={`px-2 py-2 text-right font-bold tabular-nums ${s.lowAttendance > 0 ? 'text-coral-deep' : ''}`}>{s.lowAttendance}</td>
                        <td className="px-2 py-2 text-right tabular-nums">{pctText(lang, s.homework)}</td>
                        <td className="px-2 py-2 text-right tabular-nums">{s.lessons}</td>
                        <td className="px-2 py-2 text-right tabular-nums">{pctText(lang, s.feesCollected)}</td>
                        <td className="px-2 py-2 text-right tabular-nums">{pctText(lang, s.consent)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
          <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
            <Panel id="all" title={t(lang, 'control.ins.sch.all')} flush>
              {schoolsTable}
            </Panel>
            <RingProgress title={t(lang, 'control.ins.consent')} done={data.consentActive} total={data.consentActive + data.consentPending} noun={t(lang, 'control.ins.consent.noun')} doneWord={t(lang, 'control.ins.consent.done')} tone="emerald" emptyHint={t(lang, 'control.ins.consent.empty')} />
          </div>
        </>
      )}

      {tab === 'pipeline' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel id="leads" title={t(lang, 'control.ins.gr.leads')} meta={t(lang, 'control.ins.gr.leads.meta')}>
            <BarList bars={(['new', 'contacted', 'qualified', 'converted'] as const).map((k) => ({ id: k, label: tOr(lang, `control.leads.status.${k}`, k), value: ins.leads[k] ?? 0, tone: k === 'converted' ? 'ok' : 'info', href: '/control/leads' }))} />
          </Panel>
          <Panel id="apps" title={t(lang, 'control.ins.gr.apps')}>
            <BarList bars={(['email_verified', 'under_review', 'approved', 'provisioned', 'active'] as const).map((k) => ({ id: k, label: t(lang, `monitoring.applications.state.${k}`), value: ins.applications[k] ?? 0, tone: k === 'active' ? 'ok' : k === 'email_verified' || k === 'under_review' ? 'watch' : 'info', href: '/control/onboarding' }))} />
          </Panel>
          <Panel id="stalled" title={t(lang, 'control.ins.gr.stalled')} flush>
            {ins.stalled.length === 0 ? (
              <p className="px-4 py-6 text-sm text-slate">{t(lang, 'control.ins.gr.stalled.none')}</p>
            ) : (
              <ul className="divide-y divide-slate/10">
                {ins.stalled.map((s) => (
                  <li key={s.schoolId}>
                    <Link href={`/control/schools/${s.schoolId}`} className="flex min-h-[44px] flex-wrap items-center justify-between gap-2 px-4 py-2 hover:bg-royal/5">
                      <span className="font-semibold text-royal underline">{s.name}</span>
                      <span className="text-sm text-slate/85">{t(lang, 'control.ins.gr.stalled.line', { stage: tOr(lang, `onb.stage.${s.stage}`, s.stage.replace(/_/g, ' ')), days: s.days })}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel id="ai" title={t(lang, 'control.ins.gr.ai')}>
            <BarList bars={[{ id: 'prev', label: t(lang, 'control.ins.gr.ai.prev'), value: ins.aiLastMonth, tone: 'off' }, { id: 'now', label: t(lang, 'control.ins.gr.ai.now'), value: ins.aiThisMonth, tone: 'ai', href: '/control/ai' }]} />
          </Panel>
        </div>
      )}

      {tab === 'platform' && (
        <>
          <Panel id="services" title={t(lang, 'control.ins.pl.title')} flush>
            <TileGrid
              label={t(lang, 'control.ins.pl.title')}
              tiles={
                [
                  { id: 'storage', name: t(lang, 'control.ins.pl.storage'), tone: storageOk ? 'ok' : 'fault', state: t(lang, storageOk ? 'control.ins.pl.working' : 'control.ins.pl.fault'), line: t(lang, storageOk ? 'control.ins.pl.storage.ok' : 'control.ins.pl.storage.bad'), href: '/control/monitoring' },
                  { id: 'messages', name: t(lang, 'control.ins.pl.messages'), tone: data.deliveryRate === null ? 'off' : band(data.deliveryRate, 70, 90), state: pctText(lang, data.deliveryRate), line: t(lang, 'control.ins.pl.messages.line', { n: data.totalComms, held: data.blocked }), href: '/control/messaging-cost' },
                  { id: 'tickets', name: t(lang, 'control.ins.pl.tickets'), tone: data.ticketsOpen > 0 ? 'fault' : 'ok', state: String(data.ticketsOpen), line: t(lang, 'control.ins.pl.tickets.line', { n: data.ticketsInProgress }), href: '/control/tickets' },
                  { id: 'ai', name: t(lang, 'control.ins.pl.ai'), tone: 'ai', state: String(ins.aiThisMonth), line: t(lang, 'control.ins.pl.ai.line'), href: '/control/ai' },
                  { id: 'jobs', name: t(lang, 'control.ins.pl.jobs'), tone: 'info', state: t(lang, 'control.ins.pl.jobs.state'), line: t(lang, 'control.ins.pl.jobs.line'), href: '/control/monitoring' },
                ] satisfies Tile[]
              }
            />
          </Panel>
          <AreaTrend title={t(lang, 'control.ins.pl.trend')} seriesLabel={t(lang, 'control.ins.pl.messages')} unit="count" tone="royal" points={live ? lastDays(data.dailySends.map((d) => ({ date: d.day, value: d.sent })), 14, 0, now) : []} emptyHint={t(lang, 'control.ins.pl.trend.empty')} />
          <Panel id="apps-links" title={t(lang, 'control.dash.apps.title')} flush>
            <ul className="grid sm:grid-cols-2 lg:grid-cols-4" aria-label={t(lang, 'control.dash.apps.aria')}>
              {(
                [
                  { id: 'site', href: '/' },
                  { id: 'school', href: '/login' },
                  { id: 'family', href: '/family' },
                  { id: 'teacher', href: '/control/schools' },
                ] as const
              ).map((a) => (
                <li key={a.id}>
                  <Link href={a.href} className="flex min-h-[44px] flex-col justify-center border-b border-r border-slate/10 px-4 py-3 hover:bg-royal/5">
                    <span className="font-semibold text-royal underline">{t(lang, `control.dash.apps.${a.id}`)}</span>
                    <span className="text-sm text-slate/85">{t(lang, `control.dash.apps.${a.id}.hint`)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </>
      )}
    </ModulePage>
  );
}

function Legend({ tone, label }: { tone: Tone; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span aria-hidden="true" className={`h-3 w-3 rounded-sm ${TONE_FILL[tone]}`} />
      {label}
    </span>
  );
}
