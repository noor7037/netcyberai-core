import { ModulePage } from '@/components/app-ui/ModulePage';
import { APPS_TABS, AppsView, appsSummary } from '@/components/control/apps/AppsView';
import { ConsoleTabs, StatStrip, pickTab, type ConsoleTab, type Stat } from '@/components/control/console/Console';
import { HealthView } from '@/components/control/apps/HealthView';
import { withTenantContext } from '@/lib/auth/db';
import { getServerSession } from '@/lib/auth/server-session';
import { APP_IDS } from '@/lib/contracts/app-flags';
import { liveBuild, loadControlApps } from '@/lib/control/apps';
import { loadHealth } from '@/lib/control/health';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { pageWords } from '@/components/app-shell/page-words';
import { WordsProvider } from '@/components/app-shell/Words';
import { controlHeader } from '@/lib/nav/control-sections';

// Control → Apps (docs/family-app/10 §2, M1-7): the version, the modules and who sees them, the kill switch and the
// banner of each app, the staff-preview accounts, and the recent changes with Undo. The layout has already refused
// anyone but the founder; this runs as nca_super, in one transaction. Changes go through /api/control/apps/**. Health
// and usage with today's alerts come first (M2-11, C285).

export const dynamic = 'force-dynamic';

export default async function ControlAppsPage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const data = session ? await withTenantContext(session, async (db) => ({ apps: await loadControlApps(db), health: await loadHealth(db) })) : null;
  const tab = pickTab(searchParams?.tab, APPS_TABS);
  const now = new Date();
  const sum = data ? appsSummary(data.apps, now) : null;
  const href = (id: (typeof APPS_TABS)[number]) => (id === 'health' ? '/control/apps' : `/control/apps?tab=${id}`);
  const alerts = data?.health.alerts.length ?? 0;
  const stats: Stat[] =
    data && sum
      ? [
          { id: 'alerts', label: t(lang, 'control.apps.stat.alerts'), value: String(alerts), tone: alerts > 0 ? 'fault' : 'ok', note: t(lang, 'control.apps.stat.alerts.note'), href: href('health') },
          { id: 'appsOff', label: t(lang, 'control.apps.stat.appsOff'), value: `${sum.appOff.length}/${APP_IDS.length}`, tone: sum.appOff.length > 0 ? 'fault' : 'ok', note: t(lang, 'control.apps.stat.appsOff.note'), href: href(sum.appOff[0] ?? 'family') },
          { id: 'modulesOff', label: t(lang, 'control.apps.stat.modulesOff'), value: String(sum.modulesOff), tone: sum.modulesOff > 0 ? 'watch' : 'ok', note: t(lang, 'control.apps.stat.modulesOff.note', { n: sum.modules }), href: href('family') },
          { id: 'banners', label: t(lang, 'control.apps.stat.banners'), value: String(sum.banners), tone: sum.banners > 0 ? 'info' : undefined, href: href('family') },
          { id: 'preview', label: t(lang, 'control.apps.stat.preview'), value: String(sum.preview), href: href('preview') },
        ]
      : [];
  const tabs: ConsoleTab[] = [
    { id: 'health', label: t(lang, 'control.apps.tab.health'), count: alerts, tone: 'fault' },
    { id: 'family', label: t(lang, 'control.apps.app.family'), count: sum ? sum.modulesOff + (sum.appOff.includes('family') ? 1 : 0) : 0, tone: 'watch' },
    { id: 'teacher', label: t(lang, 'control.apps.app.teacher'), count: sum?.appOff.includes('teacher') ? 1 : 0, tone: 'fault' },
    { id: 'school_web', label: t(lang, 'control.apps.app.school_web'), count: sum?.appOff.includes('school_web') ? 1 : 0, tone: 'fault' },
    { id: 'preview', label: t(lang, 'control.apps.tab.preview') },
    { id: 'changes', label: t(lang, 'control.apps.tab.changes') },
  ];
  return (
    <ModulePage title={t(lang, 'control.apps.title')} purpose={t(lang, 'control.apps.purpose')} about={t(lang, 'control.apps.about')} {...controlHeader('/control/apps', lang)} headerLang={lang}>
      {data && (
        <div className="flex flex-col gap-4">
          <StatStrip stats={stats} label={t(lang, 'control.apps.stat.aria')} />
          <ConsoleTabs tabs={tabs} active={tab} base="/control/apps" label={t(lang, 'control.apps.tab.aria')} />
          {tab === 'health' ? (
            <section aria-label={t(lang, 'control.health.title')}>
              <HealthView health={data.health} lang={lang} />
            </section>
          ) : (
            // The change forms' shared parts take picked words (ChangeForm, C401).
            <WordsProvider words={pageWords(lang, '/control/apps')}>
              <AppsView data={data.apps} build={liveBuild()} lang={lang} now={now} tab={tab} />
            </WordsProvider>
          )}
        </div>
      )}
    </ModulePage>
  );
}
