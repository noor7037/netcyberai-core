import Link from 'next/link';
import { getServerSession } from '@/lib/auth/server-session';
import { withTenantContext } from '@/lib/auth/db';
import { EmptyState } from '@/components/ui/EmptyState';
import { ApprovalModeToggle } from '@/components/control/ApprovalModeToggle';
import { ConsoleTabs, Panel, pickTab, StatStrip, StatusChip, type Stat, type Tone } from '@/components/control/console/Console';
import { APPLICATION_STATES, STATE_LABELS, isApplicationState, type ApplicationState } from '@/lib/onboarding/application-machine';
import { applicationCounts, approvalMode, listApplications } from '@/lib/onboarding/applications';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { controlHeader } from '@/lib/nav/control-sections';

// School applications from /register-school (C98), newest first, filtered
// by state. Each opens to its detail, decisions and history.
export const dynamic = 'force-dynamic';


const STATE_TONE: Record<ApplicationState, Tone> = { submitted: 'off', email_verified: 'watch', under_review: 'watch', approved: 'info', provisioned: 'info', active: 'ok', rejected: 'fault' };
const TABS = ['all', ...APPLICATION_STATES] as const;

export default async function ApplicationsPage({ searchParams }: { searchParams: { status?: string; tab?: string } }) {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  // The console's tab, or the older ?status= address that other pages and bookmarks still use.
  const tab = pickTab(searchParams.tab ?? searchParams.status, TABS);
  const filter = isApplicationState(tab) ? tab : null;
  const data = session
    ? await withTenantContext(session, async (db) => ({
        apps: await listApplications(db, filter),
        counts: await applicationCounts(db),
        mode: await approvalMode(db),
      }))
    : { apps: [], counts: {} as Record<string, number>, mode: 'manual' as const };

  const n = (s: ApplicationState) => data.counts[s] ?? 0;
  const waiting = n('email_verified') + n('under_review');
  const total = APPLICATION_STATES.reduce((a, s) => a + n(s), 0);
  const stats: Stat[] = [
    { id: 'waiting', label: t(lang, 'control.cc.apps.stat.waiting'), value: String(waiting), tone: waiting > 0 ? 'fault' : 'off', note: t(lang, 'control.cc.apps.stat.waiting.note'), href: '/control/onboarding/applications?tab=under_review' },
    { id: 'submitted', label: t(lang, 'control.cc.apps.stat.submitted'), value: String(n('submitted')), tone: 'off', note: t(lang, 'control.cc.apps.stat.submitted.note'), href: '/control/onboarding/applications?tab=submitted' },
    { id: 'approved', label: t(lang, 'control.cc.apps.stat.approved'), value: String(n('approved') + n('provisioned')), tone: 'info', href: '/control/onboarding/applications?tab=approved' },
    { id: 'active', label: t(lang, 'control.cc.apps.stat.active'), value: String(n('active')), tone: 'ok', href: '/control/onboarding/applications?tab=active' },
    { id: 'rejected', label: t(lang, 'control.cc.apps.stat.rejected'), value: String(n('rejected')), tone: 'off', href: '/control/onboarding/applications?tab=rejected' },
  ];
  const tabs = TABS.map((id) => ({ id, label: id === 'all' ? t(lang, 'control.cc.apps.tab.all') : STATE_LABELS[id], count: id === 'all' ? total : n(id), ...(id === 'email_verified' || id === 'under_review' ? { tone: 'fault' as Tone } : {}) }));

  return (
    <ModulePage
      title={t(lang, 'control.applications.title')}
      purpose={t(lang, 'control.applications.purpose')}
      {...controlHeader('/control/onboarding', lang)}
      eyebrow={t(lang, 'control.onboarding.title')}
      more={
        <Link href="/control/onboarding" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-sapphire underline">
          ← {t(lang, 'control.onboarding.title')}
        </Link>
      }
    >
      <StatStrip stats={stats} label={t(lang, 'control.cc.apps.stat.aria')} />
      <ApprovalModeToggle mode={data.mode} />
      <ConsoleTabs tabs={tabs} active={tab} base="/control/onboarding/applications" label={t(lang, 'control.cc.apps.tabs.aria')} />
      <Panel id="applications" title={filter ? STATE_LABELS[filter] : t(lang, 'control.cc.apps.tab.all')} meta={t(lang, 'control.cc.apps.meta', { n: data.apps.length })} flush>
        {data.apps.length === 0 ? (
          <EmptyState title="No applications here" description="Applications appear here." />
        ) : (
          <ul className="divide-y divide-slate/10">
            {data.apps.map((a) => (
              <li key={a.application_id}>
                <Link
                  href={`/control/onboarding/applications/${a.application_id}`}
                  data-application={a.application_id}
                  className="flex min-h-[44px] flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-royal/5 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-royal"
                >
                  <span>
                    <span className="block font-semibold text-slate">{a.school_name}</span>
                    <span className="block text-sm text-slate/80">
                      {a.city} · {a.board} · {a.principal_name} ·{' '}
                      {new Date(a.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                  </span>
                  <StatusChip tone={STATE_TONE[a.status as ApplicationState] ?? 'off'}>{STATE_LABELS[a.status as ApplicationState]}</StatusChip>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </ModulePage>
  );
}
