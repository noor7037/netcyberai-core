import { ModulePage } from '@/components/app-ui/ModulePage';
import { pickTab } from '@/components/control/console/Console';
import { SystemSettingsPanel } from '@/components/control/SystemSettingsPanel';
import { getServerSession } from '@/lib/auth/server-session';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { WordsProvider } from '@/components/app-shell/Words';
import { pageWords } from '@/components/app-shell/page-words';
import { controlHeader } from '@/lib/nav/control-sections';

// The platform's own settings, read only (W13-E): each with the Control screen that changes it. The layout has
// already refused anyone but the founder.
export const dynamic = 'force-dynamic';

const TABS = ['here', 'elsewhere', 'changed'] as const;

export default async function SystemSettingsPage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const tab = pickTab(searchParams?.tab, TABS);
  return (
    <ModulePage title={t(lang, 'control.sys.title')} purpose={t(lang, 'control.sys.purpose')} about={t(lang, 'control.sys.about')} {...controlHeader('/control/system-settings', lang)} headerLang={lang}>
      <WordsProvider words={pageWords(lang, '/control/system-settings')}>
        <SystemSettingsPanel tab={tab} />
      </WordsProvider>
    </ModulePage>
  );
}
