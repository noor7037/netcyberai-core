import Link from 'next/link';
import { Panel, StatusChip, TONE_TEXT } from '@/components/control/console/Console';
import { StatTile } from '@/components/app-ui/StatTile';
import type { Alert, Health } from '@/lib/control/health';
import { t, type Lang } from '@/lib/i18n';

// Control → Apps, health and usage (M2-11, C285): today's alerts first, then the AI platform per profile, then M2's
// counts. Numbers and ids only (src/lib/control/health.ts keeps nothing else).

const count = (n: number) => n.toLocaleString('en-IN');

function alertText(a: Alert, lang: Lang): string {
  switch (a.kind) {
    case 'ai_failures':
      return t(lang, 'control.health.alert.aiFailures', { profile: a.profileId, failures: count(a.failures), requests: count(a.requests) });
    case 'ai_cap':
      return t(lang, 'control.health.alert.aiCap', { profile: a.profileId, refusals: count(a.refusals) });
    case 'key_test_failed':
      return t(lang, 'control.health.alert.keyTest', { provider: a.providerId });
    case 'video_quota':
      return t(lang, 'control.health.alert.videoQuota', { used: count(a.used), limit: count(a.limit) });
    case 'review_queue':
      return t(lang, 'control.health.alert.reviewQueue', { days: count(a.oldestDays), target: count(a.targetDays) });
  }
}

// Where each alert is managed.
function alertHref(a: Alert): string {
  switch (a.kind) {
    case 'ai_failures':
    case 'ai_cap':
      return '/control/ai?tab=usage';
    case 'key_test_failed':
      return '/control/ai?tab=services';
    case 'video_quota':
      return '/control/ai?tab=services';
    case 'review_queue':
      return '/control/content/responses';
  }
}

export function HealthView({ health, lang }: { health: Health; lang: Lang }) {
  const c = health.counts;
  const failures = health.profiles.filter((p) => p.failuresToday > 0).length;
  return (
    <div className="flex min-w-0 flex-col gap-4" data-control-health>
      <Panel id="control-health-alerts" title={t(lang, 'control.health.alerts')} meta={t(lang, 'control.health.alertsNote')}>
        {health.alerts.length === 0 ? (
          <p className="text-sm text-slate/80" data-health-ok>
            {t(lang, 'control.health.allClear')}
          </p>
        ) : (
          <ul className="flex flex-col gap-2" data-health-alerts>
            {health.alerts.map((a, i) => (
              <li key={i} role="status" className="flex flex-wrap items-center gap-2 rounded-xl bg-coral/10 px-3 py-2 text-sm font-semibold text-slate">
                <StatusChip tone="fault">{t(lang, 'control.health.alert.chip')}</StatusChip>
                <span className="min-w-0 flex-1">{alertText(a, lang)}</span>
                <Link href={alertHref(a)} className={`inline-flex min-h-[44px] items-center font-semibold underline ${TONE_TEXT.fault}`}>
                  {t(lang, 'control.health.alert.open')}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <Panel id="control-health-ai" title={t(lang, 'control.health.ai')} meta={failures > 0 ? t(lang, 'control.health.aiFailing', { n: failures }) : undefined} flush>
        {health.profiles.length === 0 ? (
          <p className="p-4 text-sm text-slate/80">{t(lang, 'control.health.aiNone')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm text-slate">
              <thead>
                <tr className="border-b border-slate/10 text-xs uppercase tracking-wide text-slate/80">
                  <th scope="col" className="px-4 py-2 pr-3">{t(lang, 'control.health.col.profile')}</th>
                  <th scope="col" className="py-2 pr-3">{t(lang, 'control.health.col.today')}</th>
                  <th scope="col" className="py-2 pr-3">{t(lang, 'control.health.col.failures')}</th>
                  <th scope="col" className="py-2 pr-3">{t(lang, 'control.health.col.capRefusals')}</th>
                  <th scope="col" className="py-2 pr-3">{t(lang, 'control.health.col.month')}</th>
                  <th scope="col" className="py-2 pr-4">{t(lang, 'control.health.col.tokens')}</th>
                </tr>
              </thead>
              <tbody>
                {health.profiles.map((p) => (
                  <tr key={p.profileId} className="border-b border-slate/5">
                    <th scope="row" className="px-4 py-2 pr-3 font-mono text-xs font-semibold">{p.profileId}</th>
                    <td className="py-2 pr-3 tabular-nums">{count(p.requestsToday)}</td>
                    <td className={`py-2 pr-3 tabular-nums ${p.failuresToday > 0 ? `font-bold ${TONE_TEXT.fault}` : ''}`}>{count(p.failuresToday)}</td>
                    <td className="py-2 pr-3 tabular-nums">{count(p.capRefusalsToday)}</td>
                    <td className="py-2 pr-3 tabular-nums">{count(p.requestsMonth)}</td>
                    <td className="py-2 pr-4 tabular-nums">{count(p.tokensMonth)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <Panel id="control-health-use" title={t(lang, 'control.health.use')}>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <StatTile icon="timetable" tone="royal" label={t(lang, 'control.health.plansDone7d')} value={`${count(c.plansDone7d)} / ${count(c.plansBuilt7d)}`} attrs={{ 'data-count': 'plans_done_7d' }} />
          <StatTile icon="student" tone="emerald" label={t(lang, 'control.health.childrenPlanDone7d')} value={count(c.childrenPlanDone7d)} attrs={{ 'data-count': 'children_plan_done_7d' }} />
          <StatTile icon="reports" tone="amber" label={t(lang, 'control.health.revisitsDue')} value={count(c.revisitsDue)} attrs={{ 'data-count': 'revisits_due' }} />
          <StatTile icon="exams" tone="grape" label={t(lang, 'control.health.photoQuestions7d')} value={count(c.photoQuestions7d)} attrs={{ 'data-count': 'photo_questions_7d' }} />
          <StatTile icon="pulse" tone="violet" label={t(lang, 'control.health.videoSearchesToday')} value={`${count(health.video.used)} / ${count(health.video.limit)}`} attrs={{ 'data-count': 'video_searches_today' }} />
          <StatTile icon="student" tone="royal" label={t(lang, 'control.health.videoClicks7d')} value={count(health.videoClicks.week)} attrs={{ 'data-count': 'video_clicks_7d' }} />
        </div>
      </Panel>
    </div>
  );
}
