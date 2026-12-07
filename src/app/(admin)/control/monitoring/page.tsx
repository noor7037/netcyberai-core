import { ModulePage } from '@/components/app-ui/ModulePage';
import { pickTab } from '@/components/control/console/Console';
import { MONITORING_TABS, MonitoringView } from '@/components/control/MonitoringView';
import { withTenantContext } from '@/lib/auth/db';
import { getServerSession } from '@/lib/auth/server-session';
import { loadMarkingMonitor } from '@/lib/control/marking-monitor';
import { invitationsWaiting, loadMonitoring } from '@/lib/control/monitoring';
import { storageHealth } from '@/lib/observability/storage-health';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { applicationCounts } from '@/lib/onboarding/applications';
import { WordsProvider } from '@/components/app-shell/Words';
import { pageWords } from '@/components/app-shell/page-words';
import { controlHeader } from '@/lib/nav/control-sections';

// Control → Monitoring (docs/26 slice 8g, C206; the job Pipeline of C97 is its second section). One page for what
// can stop without anyone noticing: the health check, dead and stuck jobs with a Retry button, refused delivery
// notices, messages that were uncertain, failed or held back, replies held for "which school?", a school whose
// nightly fee run did not happen, the billing check, templates not approved, and AI answer-sheet marking (pages
// against the plan's limit, scripts by state, marking jobs that gave up: C347). Counts and ages only
// (src/lib/control/monitoring.ts). Below them, the two onboarding lists the page has always had.

export const dynamic = 'force-dynamic';

export default async function MonitoringPage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const tab = pickTab(searchParams?.tab, MONITORING_TABS);
  // The layout has already refused anyone but the founder; this runs as nca_super, in one transaction.
  // File storage's answer first (C236): a slow store must not hold the transaction open.
  const storage = session ? await storageHealth() : 'ok';
  const read = session
    ? await withTenantContext(session, async (db) => ({ data: await loadMonitoring(db, storage), invitations: await invitationsWaiting(db), applications: await applicationCounts(db), marking: await loadMarkingMonitor(db) }))
    : null;
  return (
    <ModulePage title={t(lang, 'monitoring.title')} purpose={t(lang, 'monitoring.purpose')} about={t(lang, 'monitoring.about')} {...controlHeader('/control/monitoring', lang)} headerLang={lang}>
      <WordsProvider words={pageWords(lang, '/control/monitoring')}>
      {read && <MonitoringView data={read.data} invitations={read.invitations} applications={read.applications} marking={read.marking} lang={lang} tab={tab} />}
      </WordsProvider>
    </ModulePage>
  );
}
