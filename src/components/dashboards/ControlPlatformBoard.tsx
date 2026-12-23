import Link from 'next/link';
import { AreaTrend } from '@/components/app-ui/ProgressCharts';
import { BarList, Panel, Sparkline, StatStrip, TileGrid, type Bar, type Decision, type Stat, type Tile, type Tone } from '@/components/control/console/Console';
import type { ControlDashboardData } from '@/lib/control/dashboard';
import type { ControlInsights } from '@/lib/control/insights';
import { COST_RISE_SHARE, changePct, perUnit, sharePct, type PlatformPulse } from '@/lib/control/platform-pulse';
import { t, tOr, type Lang } from '@/lib/i18n';
import { BACKLOG_AFTER_MINUTES } from '@/lib/observability/health';
import { lastDays } from './dashboard-parts';

// The Platform tab of the Control dashboard (C577): every service the schools depend on, its state, and where to go
// to act on it. Figures come from loadPlatformPulse and loadControlDashboard; with nothing to count it says so.

const pctText = (lang: Lang, v: number | null) => (v === null ? t(lang, 'control.ins.noData') : `${v}%`);
const band = (v: number | null, low: number, high: number): Tone => (v === null ? 'off' : v < low ? 'fault' : v < high ? 'watch' : 'ok');
const n0 = (v: number) => v.toLocaleString('en-IN');
const usdText = (v: number) => `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: v > 0 && v < 0.01 ? 4 : 2 })}`;
const rupeeText = (paise: number) => `₹${Math.round(paise / 100).toLocaleString('en-IN')}`;
const usdOrNo = (lang: Lang, v: number | null) => (v === null ? t(lang, 'control.ins.noData') : usdText(v));
const rupeesOrNo = (lang: Lang, v: number | null) => (v === null ? t(lang, 'control.ins.noData') : rupeeText(v));
const monthLabel = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const waitText = (lang: Lang, seconds: number | null) => (seconds === null ? t(lang, 'control.pl2.job.noWait') : seconds < 90 ? t(lang, 'control.pl2.wait.seconds', { n: seconds }) : seconds < 5400 ? t(lang, 'control.pl2.wait.minutes', { n: Math.round(seconds / 60) }) : t(lang, 'control.pl2.wait.hours', { n: Math.round(seconds / 3600) }));
const jobName = (lang: Lang, type: string) => tOr(lang, `control.pl2.jobtype.${type}`, type);
const roleName = (lang: Lang, role: string) => tOr(lang, `role.${role}`, role.replace(/_/g, ' '));
const deltaOf = (lang: Lang, pct: number | null): { delta?: string; deltaTone?: Tone } => (pct === null ? {} : { delta: t(lang, 'control.pl2.vsLast', { n: pct > 0 ? `+${pct}` : String(pct) }), deltaTone: pct >= COST_RISE_SHARE ? 'watch' : 'off' });
const stateWord = (lang: Lang, tone: Tone) => t(lang, tone === 'fault' ? 'control.pl2.st.fault' : tone === 'watch' ? 'control.pl2.st.watch' : tone === 'ok' ? 'control.pl2.st.ok' : 'control.pl2.st.none');
const TH = 'px-3 py-2 text-left text-xs font-bold uppercase text-slate/80';
const TD = 'px-3 py-2 tabular-nums text-slate';
const PANEL_LINK = 'inline-flex min-h-[44px] items-center text-sm font-semibold text-royal underline';

// The cost of the month and how it moved, from the records only: dollars (AI) and rupees (WhatsApp) are never added.
function costNumbers(pulse: PlatformPulse) {
  const last = pulse.costs.months.length - 1;
  return {
    aiNow: pulse.ai.thisMonth.costUsd,
    aiPrev: pulse.ai.lastMonth.costUsd,
    msgNow: pulse.costs.messagingPaise[last] ?? null,
    msgPrev: pulse.costs.messagingPaise[last - 1] ?? null,
  };
}
const channelWord = (lang: Lang, c: string) => tOr(lang, `control.pl2.channel.${c}`, c);
const categoryWord = (lang: Lang, c: string) => tOr(lang, `control.pl2.category.${c}`, c);



// What the platform asks of the founder today, for Decide today: faults first, then what to watch. Each says what is
// wrong, why it matters and links to the place that fixes it. Storage is added by the dashboard itself.
export function platformDecisions(pulse: PlatformPulse, lang: Lang): Decision[] {
  const area = t(lang, 'control.ins.area.platform');
  const out: Decision[] = [];
  const add = (id: string, tone: Tone, key: 'provider' | 'dead' | 'email' | 'aifail' | 'limit' | 'aicost' | 'msgcost' | 'backlog' | 'webhooks' | 'payments', href: string, vars: Record<string, string | number> = {}) => out.push({ id, tone, area, href, title: t(lang, `control.pl2.dec.${key}`, vars), why: t(lang, `control.pl2.dec.${key}.why`, vars), action: t(lang, `control.pl2.dec.${key}.do`, vars) });
  const down = pulse.ai.providers.filter((p) => p.state === 'down');
  if (down.length > 0) add('ai-provider-down', 'fault', 'provider', '/control/ai?tab=services', { n: down.length });
  if (pulse.jobs.dead > 0) add('jobs-dead', 'fault', 'dead', '/control/monitoring?tab=jobs', { n: pulse.jobs.dead });
  if (pulse.email.failedJobs > 0) add('email-failed', 'fault', 'email', '/control/monitoring?tab=jobs', { n: pulse.email.failedJobs });
  if (pulse.ai.alerts.length > 0) add('ai-failures', 'fault', 'aifail', '/control/ai?tab=usage', { n: pulse.ai.alerts.length });
  if (pulse.messages.overLimitSchools > 0) add('over-limit', 'fault', 'limit', '/control/messaging-cost?tab=limits', { n: pulse.messages.overLimitSchools });
  const c = costNumbers(pulse);
  const aiRise = changePct(c.aiNow, c.aiPrev);
  if (aiRise !== null && aiRise >= COST_RISE_SHARE) add('ai-cost-up', 'watch', 'aicost', '/control/ai?tab=usage', { n: aiRise });
  const msgRise = changePct(c.msgNow, c.msgPrev);
  if (msgRise !== null && msgRise >= COST_RISE_SHARE) add('msg-cost-up', 'watch', 'msgcost', '/control/messaging-cost?tab=trend', { n: msgRise });
  if (pulse.jobs.oldestQueuedSeconds !== null && pulse.jobs.oldestQueuedSeconds > BACKLOG_AFTER_MINUTES * 60) add('jobs-backlog', 'watch', 'backlog', '/control/monitoring?tab=jobs', { n: Math.round(pulse.jobs.oldestQueuedSeconds / 60) });
  if (pulse.webhooks.refused7d + pulse.webhooks.unprocessed > 0) add('webhooks', 'watch', 'webhooks', '/control/monitoring?tab=messages', { n: pulse.webhooks.refused7d + pulse.webhooks.unprocessed });
  if (pulse.payments.failed7d > 0) add('payments', 'watch', 'payments', '/control/monitoring?tab=health', { n: pulse.payments.failed7d });
  return out.sort((a, b) => ['fault', 'watch'].indexOf(a.tone) - ['fault', 'watch'].indexOf(b.tone));
}

export function ControlPlatformBoard({ pulse, data, ins, storageOk, lang, now }: { pulse: PlatformPulse; data: ControlDashboardData; ins: ControlInsights; storageOk: boolean; lang: Lang; now: Date }) {
  const live = data.liveSchools > 0;
  const { jobs, email, messages, ai, costs, usage } = pulse;
  const cost = costNumbers(pulse);
  const aiDelta = changePct(cost.aiNow, cost.aiPrev);
  const msgDelta = changePct(cost.msgNow, cost.msgPrev);
  const reqDelta = changePct(ai.lastMonth.requests > 0 ? ai.thisMonth.requests : null, ai.lastMonth.requests > 0 ? ai.lastMonth.requests : null);
  const ai30 = ai.daily.reduce((a, d) => a + d.requests, 0);
  const ai30Fail = ai.daily.reduce((a, d) => a + d.failures, 0);

  // ---- Services
  const chat = messages.channels.filter((c) => c.channel !== 'email');
  const chatAttempted = chat.reduce((a, c) => a + c.attempted, 0);
  const chatShare = sharePct(chat.reduce((a, c) => a + c.delivered, 0), chatAttempted);
  const chatHeld = chat.reduce((a, c) => a + c.held, 0);
  const providersDown = ai.providers.filter((p) => p.state === 'down').length;
  const providersWatch = ai.providers.filter((p) => p.state === 'watch').length;
  const aiTone: Tone = ai.providers.length === 0 ? 'off' : providersDown > 0 ? 'fault' : providersWatch > 0 || ai.alerts.length > 0 ? 'watch' : 'ok';
  const jobsTone: Tone = jobs.dead > 0 ? 'fault' : jobs.retrying > 0 || (jobs.oldestQueuedSeconds ?? 0) > BACKLOG_AFTER_MINUTES * 60 ? 'watch' : 'ok';
  const emailTone: Tone = email.failedJobs > 0 ? 'fault' : email.needsFounder > 0 ? 'watch' : 'ok';
  const chatTone: Tone = chatShare === null ? 'off' : messages.overLimitSchools > 0 ? 'fault' : band(chatShare, 70, 90);
  const payTone: Tone = pulse.payments.events7d === 0 ? 'off' : pulse.payments.failed7d > 0 ? 'watch' : 'ok';
  const hookTone: Tone = pulse.webhooks.received7d === 0 ? 'off' : pulse.webhooks.refused7d + pulse.webhooks.unprocessed > 0 ? 'watch' : 'ok';
  const supportTone: Tone = pulse.tickets.open === 0 ? 'ok' : (pulse.tickets.oldestOpenDays ?? 0) >= 3 ? 'fault' : 'watch';
  const tiles = [
    { id: 'storage', name: t(lang, 'control.ins.pl.storage'), tone: storageOk ? 'ok' : 'fault', state: t(lang, storageOk ? 'control.ins.pl.working' : 'control.ins.pl.fault'), line: t(lang, storageOk ? 'control.ins.pl.storage.ok' : 'control.ins.pl.storage.bad'), href: '/control/monitoring' },
    { id: 'jobs', name: t(lang, 'control.ins.pl.jobs'), tone: jobsTone, state: stateWord(lang, jobsTone), line: t(lang, 'control.pl2.svc.jobs', { queued: jobs.queued, running: jobs.running, retrying: jobs.retrying, dead: jobs.dead, wait: waitText(lang, jobs.oldestQueuedSeconds) }), href: '/control/monitoring?tab=jobs' },
    { id: 'email', name: t(lang, 'control.pl2.svc.email'), tone: emailTone, state: stateWord(lang, emailTone), line: email.failedJobs + email.needsFounder === 0 ? t(lang, 'control.pl2.svc.email.ok') : t(lang, 'control.pl2.svc.email.bad', { failed: email.failedJobs, waiting: email.needsFounder }), href: '/control/monitoring?tab=jobs' },
    { id: 'chat', name: t(lang, 'control.pl2.svc.chat'), tone: chatTone, state: chatShare === null ? t(lang, 'control.ins.noData') : `${chatShare}%`, line: t(lang, 'control.pl2.svc.chat.line', { held: chatHeld, over: messages.overLimitSchools }), href: '/control/monitoring?tab=messages' },
    { id: 'ai', name: t(lang, 'control.pl2.svc.ai'), tone: aiTone, state: ai.providers.length === 0 ? t(lang, 'control.ins.noData') : stateWord(lang, aiTone), line: ai.providers.length === 0 ? t(lang, 'control.pl2.svc.ai.none') : t(lang, 'control.pl2.svc.ai.line', { n: ai.providers.length, down: providersDown, watch: providersWatch }), href: '/control/ai?tab=services' },
    { id: 'payments', name: t(lang, 'control.pl2.svc.payments'), tone: payTone, state: pulse.payments.events7d === 0 ? t(lang, 'control.ins.noData') : stateWord(lang, payTone), line: t(lang, 'control.pl2.svc.payments.line', { n: pulse.payments.events7d, failed: pulse.payments.failed7d }), href: '/control/monitoring?tab=health' },
    { id: 'webhooks', name: t(lang, 'control.pl2.svc.webhooks'), tone: hookTone, state: pulse.webhooks.received7d === 0 ? t(lang, 'control.ins.noData') : stateWord(lang, hookTone), line: t(lang, 'control.pl2.svc.webhooks.line', { n: pulse.webhooks.received7d, refused: pulse.webhooks.refused7d, stuck: pulse.webhooks.unprocessed }), href: '/control/monitoring?tab=messages' },
    { id: 'tickets', name: t(lang, 'control.ins.pl.tickets'), tone: supportTone, state: String(pulse.tickets.open), line: t(lang, 'control.ins.pl.tickets.line', { n: pulse.tickets.inProgress }), href: '/control/tickets' },
  ] satisfies Tile[];

  // ---- AI and models
  const aiBars = (rows: PlatformPulse['ai']['byModel'], kind: string): Bar[] =>
    rows.map((r) => ({ id: `${kind}-${r.id}`, label: r.id, value: r.requests, display: n0(r.requests), note: t(lang, 'control.pl2.ai.rowNote', { fail: r.failureShare === null ? t(lang, 'control.ins.noData') : `${r.failureShare}%`, cost: usdOrNo(lang, r.costUsd) }), tone: r.failureShare !== null && r.failureShare >= 20 ? 'fault' : 'ai', href: `/control/ai?tab=${kind === 'model' ? 'services' : 'features'}` }));
  const aiStats: Stat[] = [
    { id: 'req30', label: t(lang, 'control.pl2.ai.req30'), value: n0(ai30), tone: 'ai', note: t(lang, 'control.pl2.ai.fail30', { n: n0(ai30Fail), share: sharePct(ai30Fail, ai30) ?? 0 }), href: '/control/ai?tab=usage', trend: ai.daily.map((d) => d.requests) },
    { id: 'reqMonth', label: t(lang, 'control.pl2.ai.reqMonth'), value: n0(ai.thisMonth.requests), tone: 'ai', ...deltaOf(lang, reqDelta), note: t(lang, 'control.pl2.ai.lastMonth', { n: n0(ai.lastMonth.requests) }), href: '/control/ai?tab=usage' },
    { id: 'costMonth', label: t(lang, 'control.pl2.ai.costMonth'), value: usdOrNo(lang, cost.aiNow), tone: 'ai', ...deltaOf(lang, aiDelta), note: t(lang, 'control.pl2.ai.lastCost', { v: usdOrNo(lang, cost.aiPrev) }), href: '/control/ai?tab=usage' },
    { id: 'eval', label: t(lang, 'control.pl2.ai.eval'), value: ai.eval ? `${ai.eval.share}%` : t(lang, 'control.ins.noData'), tone: ai.eval ? band(ai.eval.share, 60, 80) : 'off', note: ai.eval ? t(lang, 'control.pl2.ai.of', { a: ai.eval.passed, b: ai.eval.total }) : t(lang, 'control.pl2.ai.eval.none'), href: '/control/ai?tab=changes' },
    { id: 'qc', label: t(lang, 'control.pl2.ai.qc'), value: ai.qc ? `${ai.qc.share}%` : t(lang, 'control.ins.noData'), tone: ai.qc ? band(ai.qc.share, 60, 80) : 'off', note: ai.qc ? t(lang, 'control.pl2.ai.of', { a: ai.qc.passed, b: ai.qc.total }) : t(lang, 'control.pl2.ai.qc.none'), href: '/control/ai?tab=overview' },
  ];

  // ---- Costs
  const costStats: Stat[] = [
    { id: 'c-ai', label: t(lang, 'control.pl2.cost.ai'), value: usdOrNo(lang, cost.aiNow), tone: 'ai', ...deltaOf(lang, aiDelta), note: t(lang, 'control.pl2.cost.ai.note'), href: '/control/ai?tab=usage', trend: costs.aiUsd.map((v) => v ?? 0) },
    { id: 'c-msg', label: t(lang, 'control.pl2.cost.msg'), value: rupeesOrNo(lang, cost.msgNow), tone: 'info', ...deltaOf(lang, msgDelta), note: t(lang, 'control.pl2.cost.msg.note'), href: '/control/messaging-cost?tab=trend', trend: costs.messagingPaise.map((v) => v ?? 0) },
    { id: 'c-school', label: t(lang, 'control.pl2.cost.school', { n: costs.liveSchools }), value: costs.liveSchools > 0 ? usdOrNo(lang, perUnit(cost.aiNow, costs.liveSchools)) : t(lang, 'control.ins.noData'), note: t(lang, 'control.pl2.cost.msgPer', { v: costs.liveSchools > 0 ? rupeesOrNo(lang, perUnit(cost.msgNow, costs.liveSchools)) : t(lang, 'control.ins.noData') }), href: '/control/schools' },
    { id: 'c-student', label: t(lang, 'control.pl2.cost.student', { n: n0(costs.activeStudents) }), value: costs.activeStudents > 0 ? usdOrNo(lang, perUnit(cost.aiNow, costs.activeStudents)) : t(lang, 'control.ins.noData'), note: t(lang, 'control.pl2.cost.msgPer', { v: costs.activeStudents > 0 ? rupeesOrNo(lang, perUnit(cost.msgNow, costs.activeStudents)) : t(lang, 'control.ins.noData') }), href: '/control/analytics' },
  ];

  // ---- Jobs
  const jobStats: Stat[] = [
    { id: 'j-queued', label: t(lang, 'control.pl2.job.queued'), value: n0(jobs.queued), tone: 'info', href: '/control/monitoring?tab=jobs' },
    { id: 'j-running', label: t(lang, 'control.pl2.job.running'), value: n0(jobs.running), tone: 'info', href: '/control/monitoring?tab=jobs' },
    { id: 'j-retry', label: t(lang, 'control.pl2.job.retrying'), value: n0(jobs.retrying), tone: jobs.retrying > 0 ? 'watch' : 'ok', href: '/control/monitoring?tab=jobs' },
    { id: 'j-dead', label: t(lang, 'control.pl2.job.dead'), value: n0(jobs.dead), tone: jobs.dead > 0 ? 'fault' : 'ok', href: '/control/monitoring?tab=jobs' },
    { id: 'j-wait', label: t(lang, 'control.pl2.job.wait'), value: waitText(lang, jobs.oldestQueuedSeconds), tone: (jobs.oldestQueuedSeconds ?? 0) > BACKLOG_AFTER_MINUTES * 60 ? 'watch' : 'ok', href: '/control/monitoring?tab=jobs' },
  ];

  // ---- Messages
  const sendBars: Bar[] = messages.byCategory.map((r) => ({ id: `${r.channel}-${r.category}`, label: `${channelWord(lang, r.channel)} · ${categoryWord(lang, r.category)}`, value: r.total, display: n0(r.total), note: t(lang, 'control.pl2.msg.rowNote', { delivered: r.delivered, failed: r.failed, held: r.held }), tone: r.failed > 0 ? 'watch' : 'info', href: '/control/messaging-cost' }));

  return (
    <>
      <nav aria-label={t(lang, 'control.pl2.jump')} className="flex flex-wrap items-center gap-x-4 rounded-xl border border-slate/15 bg-white px-4">
        <span className="text-sm text-slate/80">{t(lang, 'control.pl2.jump')}</span>
        {(['services', 'ai', 'costs', 'jobs', 'messages', 'usage'] as const).map((id) => (
          <a key={id} href={`#pl-${id}`} className={PANEL_LINK}>
            {t(lang, `control.pl2.jump.${id}`)}
          </a>
        ))}
      </nav>

      <Panel id="pl-services" title={t(lang, 'control.ins.pl.title')} meta={t(lang, 'control.pl2.svc.meta')} flush>
        <TileGrid label={t(lang, 'control.ins.pl.title')} tiles={tiles} />
      </Panel>

      <Panel id="pl-ai" title={t(lang, 'control.pl2.ai.title')} meta={t(lang, 'control.pl2.ai.meta')} actions={<Link href="/control/ai?tab=usage" className={PANEL_LINK}>{t(lang, 'control.pl2.ai.open')}</Link>} flush>
        <StatStrip label={t(lang, 'control.pl2.ai.title')} stats={aiStats} />
        <div className="grid gap-4 p-4 lg:grid-cols-2">
          <div>
            <h3 className="mb-2 text-sm font-bold text-slate">{t(lang, 'control.pl2.ai.byModel')}</h3>
            {ai.byModel.length === 0 ? <p className="text-sm text-slate">{t(lang, 'control.pl2.ai.empty')}</p> : <BarList bars={aiBars(ai.byModel, 'model')} />}
          </div>
          <div>
            <h3 className="mb-2 text-sm font-bold text-slate">{t(lang, 'control.pl2.ai.byFeature')}</h3>
            {ai.byFeature.length === 0 ? <p className="text-sm text-slate">{t(lang, 'control.pl2.ai.empty')}</p> : <BarList bars={aiBars(ai.byFeature, 'feature')} />}
          </div>
        </div>
      </Panel>
      <AreaTrend title={t(lang, 'control.pl2.ai.trend')} seriesLabel={t(lang, 'control.pl2.ai.req30')} unit="count" tone="grape" points={lastDays(ai.daily.map((d) => ({ date: d.day, value: d.requests })), 30, null, now)} emptyHint={t(lang, 'control.pl2.ai.trend.empty')} />

      <Panel id="pl-costs" title={t(lang, 'control.pl2.cost.title')} meta={t(lang, 'control.pl2.cost.meta')} flush>
        <StatStrip label={t(lang, 'control.pl2.cost.title')} stats={costStats} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[320px] text-sm">
            <caption className="px-4 pt-3 text-left text-sm font-bold text-slate">{t(lang, 'control.pl2.cost.months')}</caption>
            <thead>
              <tr>
                <th scope="col" className={TH}>{t(lang, 'control.pl2.cost.month')}</th>
                <th scope="col" className={TH}>{t(lang, 'control.pl2.cost.ai')}</th>
                <th scope="col" className={TH}>{t(lang, 'control.pl2.cost.msg')}</th>
              </tr>
            </thead>
            <tbody>
              {costs.months.map((m, i) => (
                <tr key={m} className="border-t border-slate/10">
                  <th scope="row" className={`${TD} text-left font-semibold`}>{monthLabel(m)}</th>
                  <td className={TD}>{usdOrNo(lang, costs.aiUsd[i] ?? null)}</td>
                  <td className={TD}>{rupeesOrNo(lang, costs.messagingPaise[i] ?? null)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="px-4 py-3 text-sm text-slate">{t(lang, 'control.pl2.cost.notRecorded')}</p>
      </Panel>

      <Panel id="pl-jobs" title={t(lang, 'control.pl2.job.title')} meta={t(lang, 'control.pl2.job.meta')} actions={<Link href="/control/monitoring?tab=jobs" className={PANEL_LINK}>{t(lang, 'control.pl2.job.open')}</Link>} flush>
        <StatStrip label={t(lang, 'control.pl2.job.title')} stats={jobStats} min={140} />
        {jobs.week.length === 0 ? (
          <p className="px-4 py-4 text-sm text-slate">{t(lang, 'control.ins.noData')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-sm">
              <caption className="px-4 pt-3 text-left text-sm font-bold text-slate">{t(lang, 'control.pl2.job.week')}</caption>
              <thead>
                <tr>
                  <th scope="col" className={TH}>{t(lang, 'control.pl2.job.type')}</th>
                  <th scope="col" className={TH}>{t(lang, 'control.pl2.job.ran')}</th>
                  <th scope="col" className={TH}>{t(lang, 'control.pl2.job.failed')}</th>
                  <th scope="col" className={TH}>{t(lang, 'control.pl2.job.retrying')}</th>
                  <th scope="col" className={TH}>{t(lang, 'control.pl2.job.share')}</th>
                </tr>
              </thead>
              <tbody>
                {jobs.week.map((r) => (
                  <tr key={r.type} className="border-t border-slate/10">
                    <th scope="row" className={`${TD} text-left font-semibold`}>{jobName(lang, r.type)}</th>
                    <td className={TD}>{n0(r.ran)}</td>
                    <td className={`${TD} ${r.failed > 0 ? 'font-bold text-coral-deep' : ''}`}>{n0(r.failed)}</td>
                    <td className={TD}>{n0(r.retrying)}</td>
                    <td className={TD}>{pctText(lang, r.failureShare)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {jobs.nightly.length > 0 && (
          <ul aria-label={t(lang, 'control.pl2.job.nightly')} className="grid sm:grid-cols-2 lg:grid-cols-3">
            {jobs.nightly.map((r) => (
              <li key={r.type}>
                <Link href="/control/monitoring?tab=jobs" className="flex min-h-[44px] flex-col justify-center border-b border-r border-slate/10 px-4 py-3 hover:bg-royal/5">
                  <span className="font-semibold text-slate">{jobName(lang, r.type)}</span>
                  <span className={`text-sm ${r.deadWeek > 0 ? 'font-bold text-coral-deep' : 'text-slate/85'}`}>{r.lastRanDay ? t(lang, 'control.pl2.job.lastRan', { day: r.lastRanDay }) : t(lang, 'control.pl2.job.neverRan')}{r.deadWeek > 0 ? ` · ${t(lang, 'control.pl2.job.deadWeek', { n: r.deadWeek })}` : ''}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel id="pl-messages" title={t(lang, 'control.pl2.msg.title')} meta={t(lang, 'control.pl2.msg.meta')} flush>
        <StatStrip
          label={t(lang, 'control.pl2.msg.title')}
          stats={messages.channels.map((c) => ({ id: `m-${c.channel}`, label: channelWord(lang, c.channel), value: c.deliveryShare === null ? t(lang, 'control.ins.noData') : `${c.deliveryShare}%`, tone: band(c.deliveryShare, 70, 90), note: t(lang, 'control.pl2.msg.channelNote', { attempted: c.attempted, failed: c.failed, held: c.held }), href: c.channel === 'whatsapp' ? '/control/whatsapp' : '/control/monitoring?tab=messages' }))}
        />
        <div className="p-4">{sendBars.length === 0 ? <p className="text-sm text-slate">{t(lang, 'control.ins.pl.trend.empty')}</p> : <BarList bars={sendBars} />}</div>
        <div className="flex flex-wrap gap-x-5 border-t border-slate/10 px-4">
          <Link href="/control/messaging-cost" className={PANEL_LINK}>{t(lang, 'control.pl2.msg.cost')}</Link>
          <Link href="/control/whatsapp" className={PANEL_LINK}>{t(lang, 'control.pl2.msg.whatsapp')}</Link>
          <Link href="/control/templates" className={PANEL_LINK}>{t(lang, 'control.pl2.msg.templates')}</Link>
        </div>
      </Panel>
      <AreaTrend title={t(lang, 'control.ins.pl.trend')} seriesLabel={t(lang, 'control.ins.pl.messages')} unit="count" tone="royal" points={live ? lastDays(data.dailySends.map((d) => ({ date: d.day, value: d.sent })), 14, 0, now) : []} emptyHint={t(lang, 'control.ins.pl.trend.empty')} />

      <Panel id="pl-usage" title={t(lang, 'control.pl2.use.title')} meta={t(lang, 'control.pl2.use.meta')} actions={<Link href="/control/analytics" className={PANEL_LINK}>{t(lang, 'control.pl2.use.open')}</Link>} flush>
        <StatStrip
          label={t(lang, 'control.pl2.use.title')}
          stats={[
            { id: 'u-now', label: t(lang, 'control.pl2.use.week'), value: usage.weekNow === null ? t(lang, 'control.ins.noData') : n0(usage.weekNow), tone: 'info', ...deltaOf(lang, changePct(usage.weekNow, usage.weekPrev)), href: '/control/analytics' },
            { id: 'u-prev', label: t(lang, 'control.pl2.use.prev'), value: usage.weekPrev === null ? t(lang, 'control.ins.noData') : n0(usage.weekPrev), href: '/control/analytics' },
          ]}
        />
        {usage.byRole.length === 0 ? (
          <p className="px-4 py-4 text-sm text-slate">{t(lang, 'control.ins.noData')}</p>
        ) : (
          <ul aria-label={t(lang, 'control.pl2.use.byRole')} className="divide-y divide-slate/10">
            {usage.byRole.map((r) => {
              const byDay = new Map(r.days.map((d) => [d.day, d.accounts]));
              const series = lastDays(r.days.map((d) => ({ date: d.day, value: d.accounts })), 14, 0, now).map((p) => p.v);
              return (
                <li key={r.role}>
                  <Link href="/control/analytics" className="flex min-h-[44px] flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 hover:bg-royal/5">
                    <span className="w-40 shrink-0 text-sm font-semibold text-slate">{roleName(lang, r.role)}</span>
                    <span className="min-w-[8rem] flex-1">
                      <Sparkline values={series} tone="info" />
                    </span>
                    <span className="text-sm tabular-nums text-slate">{t(lang, 'control.pl2.use.peak', { n: Math.max(0, ...byDay.values()) })}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
      <AreaTrend title={t(lang, 'control.pl2.use.trend')} seriesLabel={t(lang, 'control.pl2.use.week')} unit="count" tone="royal" points={lastDays(usage.daily.map((d) => ({ date: d.day, value: d.accounts })), 14, null, now)} emptyHint={t(lang, 'control.pl2.use.trend.empty')} />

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
  );
}
