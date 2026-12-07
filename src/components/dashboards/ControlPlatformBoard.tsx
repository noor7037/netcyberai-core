import Link from 'next/link';
import { AreaTrend } from '@/components/app-ui/ProgressCharts';
import { Panel, TileGrid, type Decision, type Tile, type Tone } from '@/components/control/console/Console';
import type { ControlDashboardData } from '@/lib/control/dashboard';
import type { ControlInsights } from '@/lib/control/insights';
import type { PlatformPulse } from '@/lib/control/platform-pulse';
import { t, type Lang } from '@/lib/i18n';
import { lastDays } from './dashboard-parts';

// The Platform tab of the Control dashboard (C577): every service the schools depend on, its state, and where to go
// to act on it. Figures come from loadPlatformPulse and loadControlDashboard; with nothing to count it says so.

const pctText = (lang: Lang, v: number | null) => (v === null ? t(lang, 'control.ins.noData') : `${v}%`);
const band = (v: number | null, low: number, high: number): Tone => (v === null ? 'off' : v < low ? 'fault' : v < high ? 'watch' : 'ok');

// What the platform asks of the founder today, for Decide today.
export function platformDecisions(_pulse: PlatformPulse, _lang: Lang): Decision[] {
  return [];
}

export function ControlPlatformBoard({ data, ins, storageOk, lang, now }: { pulse: PlatformPulse; data: ControlDashboardData; ins: ControlInsights; storageOk: boolean; lang: Lang; now: Date }) {
  const live = data.liveSchools > 0;
  return (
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
  );
}
