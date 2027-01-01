import Link from 'next/link';
import { getServerSession } from '@/lib/auth/server-session';
import { withTenantContext } from '@/lib/auth/db';
import { CreateSchoolForm } from '@/components/control/CreateSchoolForm';
import { EmptyState } from '@/components/ui/EmptyState';
import { InfoTip } from '@/components/app-ui/InfoTip';
import { ModulePage, PRIMARY_ACTION } from '@/components/app-ui/ModulePage';
import { BarList, ConsoleTabs, Panel, pickTab, StatStrip, StatusChip, type Stat, type Tone } from '@/components/control/console/Console';
import { leadCounts } from '@/lib/control/leads';
import { applicationCounts } from '@/lib/onboarding/applications';
import { t, tOr } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { controlHeader } from '@/lib/nav/control-sections';

// Onboarding, as a console (C576): what is waiting on the founder on top (applications, new leads, schools stuck in a
// stage), then one job at a time: the schools being set up, making one, and the latest leads. A school with no change of
// stage for more than STUCK_DAYS days is marked, the one signal the stage dates give.
const TABS = ['pipeline', 'new', 'leads'] as const;
const STUCK_DAYS = 14;
const STAGE_ORDER = ['tenant_created', 'admin_invited', 'data_imported', 'data_validated', 'consent_collection', 'configuration', 'training', 'pilot_outbound_approved', 'go_live'];
const LEAD_TONE: Record<string, Tone> = { new: 'watch', contacted: 'info', qualified: 'info', converted: 'ok', rejected: 'fault', duplicate: 'off' };
const SOURCE_LABELS: Record<string, string> = {
  get_started: 'Get Started',
  book_demo: 'Book Demo',
  start_pilot: 'Start a Pilot',
  contact: 'Contact',
  callback: 'Callback request',
  quote: 'Quote request',
  free_tools: 'Free tools account',
};

export default async function OnboardingPage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const session = await getServerSession();
  const lang = session ? getLang(session.sub).lang : 'en';
  const tab = pickTab(searchParams?.tab, TABS);
  // canAccessControl already gated this whole route group at the layout
  // (Prompt D) -- session is real and super_admin by construction here.
  const { inProgress, leads, apps, counts } = session
    ? await withTenantContext(session, async (client) => {
        const [schoolsRes, leadsRes, apps, counts] = await Promise.all([
          client.query(
            `select school_id, name, onboarding_stage, onboarding_stage_updated_at
             from schools where onboarding_stage <> 'go_live' order by onboarding_stage_updated_at desc`
          ),
          client.query(
            `select lead_id, source, school_name, contact_name, contact_phone, contact_email, city, status, created_at
             from leads order by created_at desc limit 20`
          ),
          applicationCounts(client),
          leadCounts(client),
        ]);
        return { inProgress: schoolsRes.rows, leads: leadsRes.rows, apps, counts };
      })
    : { inProgress: [], leads: [], apps: {} as Record<string, number>, counts: { byStatus: {}, total: 0, oldestNewDays: null } };

  const now = Date.now();
  const rows = inProgress.map((s) => ({ id: s.school_id as string, name: s.name as string, stage: s.onboarding_stage as string, days: s.onboarding_stage_updated_at ? Math.max(0, Math.floor((now - new Date(s.onboarding_stage_updated_at).getTime()) / 86_400_000)) : 0 }));
  const stuck = rows.filter((r) => r.days > STUCK_DAYS);
  const waitingApps = (apps.email_verified ?? 0) + (apps.under_review ?? 0);
  const newLeads = counts.byStatus.new ?? 0;
  const lastStep = rows.filter((r) => r.stage === 'pilot_outbound_approved').length;
  const stageLabel = (id: string) => tOr(lang, `onb.stage.${id}`, id.replace(/_/g, ' '));

  const stats: Stat[] = [
    { id: 'pipeline', label: t(lang, 'control.cc.onb.stat.pipeline'), value: String(rows.length), tone: 'info', note: lastStep > 0 ? t(lang, 'control.cc.onb.stat.pipeline.last', { n: lastStep }) : undefined, href: '/control/onboarding' },
    { id: 'apps', label: t(lang, 'control.cc.onb.stat.apps'), value: String(waitingApps), tone: waitingApps > 0 ? 'fault' : 'off', note: t(lang, 'control.cc.onb.stat.apps.note'), href: '/control/onboarding/applications' },
    { id: 'leads', label: t(lang, 'control.cc.onb.stat.leads'), value: String(newLeads), tone: newLeads > 0 ? 'watch' : 'off', note: counts.oldestNewDays !== null && newLeads > 0 ? t(lang, 'control.cc.onb.stat.leads.old', { n: counts.oldestNewDays }) : t(lang, 'control.cc.onb.stat.leads.note'), href: '/control/leads' },
    { id: 'stuck', label: t(lang, 'control.cc.onb.stat.stuck'), value: String(stuck.length), tone: stuck.length > 0 ? 'watch' : 'off', note: t(lang, 'control.cc.onb.stat.stuck.note', { days: STUCK_DAYS }), href: '/control/onboarding' },
  ];
  const tabs = [
    { id: 'pipeline', label: t(lang, 'control.cc.onb.tab.pipeline'), count: stuck.length, tone: 'watch' as Tone },
    { id: 'new', label: t(lang, 'control.cc.onb.tab.new') },
    { id: 'leads', label: t(lang, 'control.cc.onb.tab.leads'), count: newLeads, tone: 'watch' as Tone },
  ];
  const bars = STAGE_ORDER.filter((id) => rows.some((r) => r.stage === id)).map((id) => ({ id, label: stageLabel(id), value: rows.filter((r) => r.stage === id).length, tone: (id === 'pilot_outbound_approved' ? 'ok' : 'info') as Tone }));

  return (
    <ModulePage
      title={t(lang, 'control.onboarding.title')}
      purpose={t(lang, 'control.onboarding.purpose')}
      {...controlHeader('/control/onboarding', lang)}
      // The "Make a school" tab holds the same button, so the bar does not say it twice there (C692).
      primary={
        tab === 'new' ? undefined : (
          <Link href="/control/onboarding/provision" data-provision-link className={PRIMARY_ACTION} title={t(lang, 'control.provision.link.lead')}>
            {t(lang, 'control.provision.link.title')}
          </Link>
        )
      }
    >
      <StatStrip stats={stats} label={t(lang, 'control.cc.onb.stat.aria')} />
      <ConsoleTabs tabs={tabs} active={tab} base="/control/onboarding" label={t(lang, 'control.cc.onb.tabs.aria')} />

      {tab === 'pipeline' && (
        <>
          <Link
            href="/control/onboarding/applications"
            className="flex min-h-[44px] items-center justify-between gap-3 rounded-xl border border-slate/15 bg-white px-4 py-3 text-slate hover:bg-royal/5 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-royal"
          >
            <span>
              <span className="block font-semibold">{t(lang, 'control.cc.onb.apps.title')}</span>
              <span className="block text-sm text-slate/80">{t(lang, 'control.cc.onb.apps.text')}</span>
            </span>
            <span className="flex items-center gap-3">
              {waitingApps > 0 && <StatusChip tone="fault">{t(lang, 'control.cc.onb.apps.waiting', { n: waitingApps })}</StatusChip>}
              <span className="text-sm font-bold text-royal underline">{t(lang, 'control.cc.onb.apps.open')}</span>
            </span>
          </Link>
          <Panel
            id="pipeline"
            title={
              <span className="inline-flex flex-wrap items-center gap-x-1">
                {t(lang, 'control.cc.onb.pipeline.title')}
                <InfoTip>{t(lang, 'control.cc.onb.pipeline.how')}</InfoTip>
              </span>
            }
            meta={t(lang, 'control.cc.onb.pipeline.meta', { n: rows.length })}
            flush
          >
            {rows.length === 0 ? (
              <EmptyState title={t(lang, 'control.cc.onb.pipeline.empty.title')} description={t(lang, 'control.cc.onb.pipeline.empty.text')} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[30rem] text-sm">
                  <thead>
                    <tr className="text-left text-xs text-slate/80">
                      <th className="px-4 py-2 font-semibold">{t(lang, 'control.cc.onb.col.school')}</th>
                      <th className="px-2 py-2 font-semibold">{t(lang, 'control.cc.onb.col.stage')}</th>
                      <th className="px-2 py-2 font-semibold">{t(lang, 'control.cc.onb.col.days')}</th>
                      <th className="px-4 py-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate/10">
                    {rows.map((s) => (
                      <tr key={s.id} className="hover:bg-royal/5">
                        <td className="px-4 py-2 font-semibold text-slate">{s.name}</td>
                        <td className="px-2 py-2">
                          <StatusChip tone={s.stage === 'pilot_outbound_approved' ? 'ok' : 'info'}>{stageLabel(s.stage)}</StatusChip>
                        </td>
                        <td className="px-2 py-2">
                          <StatusChip tone={s.days > STUCK_DAYS ? 'watch' : 'off'}>{s.days === 0 ? t(lang, 'control.cc.schools.today') : t(lang, 'control.cc.schools.days', { n: s.days })}</StatusChip>
                        </td>
                        <td className="px-4 py-2 text-right">
                          <Link href={`/control/schools/${s.id}`} className="inline-flex min-h-[44px] items-center text-sm font-bold text-royal underline">
                            {t(lang, 'control.cc.onb.manage')}
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
          {bars.length > 1 && (
            <Panel id="stages" title={t(lang, 'control.cc.onb.stages.title')}>
              <BarList bars={bars} />
            </Panel>
          )}
        </>
      )}

      {/* One way to make a school (C692): the four-box form. The bare school record stays, closed, for a coaching centre
          or a college, which the form does not make. */}
      {tab === 'new' && (
        <>
          <Link href="/control/onboarding/provision" className={`${PRIMARY_ACTION} self-start`}>
            {t(lang, 'control.provision.link.title')}
          </Link>
          <details className="rounded-xl border border-slate/15 bg-white">
            <summary className="flex min-h-[44px] cursor-pointer items-center px-4 py-2 text-sm font-semibold text-royal">{t(lang, 'c692.recordOnly')}</summary>
            <div className="border-t border-slate/10 p-2">
              <CreateSchoolForm />
            </div>
          </details>
        </>
      )}

      {tab === 'leads' && (
        <Panel
          id="leads"
          title={
            <span className="inline-flex flex-wrap items-center gap-x-1">
              {t(lang, 'control.cc.onb.leads.title')}
              <InfoTip>{t(lang, 'control.cc.onb.leads.how')}</InfoTip>
            </span>
          }
          meta={t(lang, 'control.cc.onb.leads.meta', { n: counts.total })}
          actions={
            <Link href="/control/leads" className="inline-flex min-h-[44px] items-center text-sm font-bold text-royal underline">
              {t(lang, 'control.leads.recent.all')}
            </Link>
          }
          flush
        >
          {leads.length === 0 ? (
            <EmptyState title={t(lang, 'control.cc.onb.leads.empty.title')} description={t(lang, 'control.cc.onb.leads.empty.text')} />
          ) : (
            <ul className="divide-y divide-slate/10">
              {leads.map((l) => (
                <li key={l.lead_id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate">
                      {l.school_name} <span className="font-normal text-slate/80">— {l.contact_name}</span>
                    </p>
                    {(l.contact_email || l.city) && <p className="break-all text-sm text-slate/80">{[l.contact_email, l.city].filter(Boolean).join(' · ')}</p>}
                    <p className="text-sm text-slate/80">
                      {l.contact_phone} · {tOr(lang, `control.leads.source.${l.source}`, SOURCE_LABELS[l.source] ?? l.source)} ·{' '}
                      {new Date(l.created_at).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                  <StatusChip tone={LEAD_TONE[l.status] ?? 'off'}>{tOr(lang, `control.leads.status.${l.status}`, l.status)}</StatusChip>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}
    </ModulePage>
  );
}
