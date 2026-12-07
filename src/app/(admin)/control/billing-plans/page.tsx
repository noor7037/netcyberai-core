import { ModulePage } from '@/components/app-ui/ModulePage';
import { BillingPlansView } from '@/components/control/BillingPlansView';
import { ConsoleTabs, pickTab, StatStrip, type ConsoleTab, type Stat } from '@/components/control/console/Console';
import { withTenantContext } from '@/lib/auth/db';
import { getServerSession } from '@/lib/auth/server-session';
import { billingOverview, type BillingOverview } from '@/lib/control/billing';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { WordsProvider } from '@/components/app-shell/Words';
import { pageWords } from '@/components/app-shell/page-words';
import { controlHeader } from '@/lib/nav/control-sections';

// Billing & Plans (docs/26 slice 8e, C204). The plans are rows typed here: their names and prices are in the
// database, never in code. Below them, every school by plan and state: what it has paid until, its access, when
// grace ends, with "Record a payment" and "Change plan". The nightly check moves a school past its paid-until day
// into grace and then read-only (src/lib/control/billing-nightly.ts).
// The console (C576): the numbers that need the founder on top, then one view at a time: the schools, the plans, the
// free months. Test schools are never counted in the numbers (C132).

export const dynamic = 'force-dynamic';

const TABS = ['schools', 'plans', 'trials'] as const;

function stats(lang: Parameters<typeof t>[0], data: BillingOverview): Stat[] {
  const real = data.schools.filter((s) => !s.isTest);
  const attention = real.filter((s) => s.state === 'due' || s.state === 'grace' || s.state === 'read_only' || s.state === 'suspended');
  const locked = attention.filter((s) => s.state === 'read_only' || s.state === 'suspended').length;
  const noPlan = real.filter((s) => !s.planId).length;
  const trials = data.trials.filter((x) => x.inForce && !x.isTest);
  const ending = trials.filter((x) => x.daysLeft <= data.trialNoticeDays).length;
  const plans = data.plans.filter((p) => !p.retired);
  return [
    { id: 'paid', label: t(lang, 'control.cc.billing.stat.paid'), value: String(real.filter((s) => s.state === 'paid').length), tone: 'ok', note: t(lang, 'control.cc.billing.stat.paid.note', { n: real.length }), href: '/control/billing-plans' },
    { id: 'attention', label: t(lang, 'control.cc.billing.stat.attention'), value: String(attention.length), tone: locked > 0 ? 'fault' : attention.length > 0 ? 'watch' : 'off', note: locked > 0 ? t(lang, 'control.cc.billing.stat.attention.locked', { n: locked }) : t(lang, 'control.cc.billing.stat.attention.note'), href: '/control/billing-plans' },
    { id: 'unbilled', label: t(lang, 'control.cc.billing.stat.unbilled'), value: String(real.filter((s) => s.state === 'not_billed').length), tone: 'off', note: noPlan > 0 ? t(lang, 'control.cc.billing.stat.unbilled.noPlan', { n: noPlan }) : t(lang, 'control.cc.billing.stat.unbilled.note'), href: '/control/billing-plans' },
    { id: 'trials', label: t(lang, 'control.cc.billing.stat.trials'), value: String(trials.length), tone: ending > 0 ? 'watch' : 'info', note: ending > 0 ? t(lang, 'control.cc.billing.stat.trials.ending', { n: ending, days: data.trialNoticeDays }) : t(lang, 'control.cc.billing.stat.trials.note'), href: '/control/billing-plans?tab=trials' },
    { id: 'plans', label: t(lang, 'control.cc.billing.stat.plans'), value: String(plans.length), tone: 'info', note: data.defaultPlanId ? t(lang, 'control.cc.billing.stat.plans.default', { name: data.plans.find((p) => p.planId === data.defaultPlanId)?.name ?? data.defaultPlanId }) : t(lang, 'control.cc.billing.stat.plans.noDefault'), href: '/control/billing-plans?tab=plans' },
  ];
}

export default async function BillingPlansPage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const tab = pickTab(searchParams?.tab, TABS);
  // The layout has already refused anyone but the founder; this runs as nca_super.
  const data = session ? await withTenantContext(session, (db) => billingOverview(db)) : null;
  const real = data?.schools.filter((s) => !s.isTest) ?? [];
  const attention = real.filter((s) => s.state === 'due' || s.state === 'grace' || s.state === 'read_only' || s.state === 'suspended').length;
  const ending = data ? data.trials.filter((x) => x.inForce && !x.isTest && x.daysLeft <= data.trialNoticeDays).length : 0;
  const tabs: ConsoleTab[] = [
    { id: 'schools', label: t(lang, 'control.cc.billing.tab.schools'), count: attention, tone: 'fault' },
    { id: 'plans', label: t(lang, 'control.cc.billing.tab.plans') },
    { id: 'trials', label: t(lang, 'control.cc.billing.tab.trials'), count: ending, tone: 'watch' },
  ];
  return (
    <ModulePage title={t(lang, 'billing.title')} purpose={t(lang, 'billing.purpose')} about={t(lang, 'billing.about')} {...controlHeader('/control/billing-plans', lang)} headerLang={lang}>
      <WordsProvider words={pageWords(lang, '/control/billing-plans')}>
        {data && <StatStrip stats={stats(lang, data)} label={t(lang, 'control.cc.billing.stat.aria')} />}
        <ConsoleTabs tabs={tabs} active={tab} base="/control/billing-plans" label={t(lang, 'control.cc.billing.tabs.aria')} />
        {data && <BillingPlansView key={tab} initial={data} section={tab} />}
      </WordsProvider>
    </ModulePage>
  );
}
