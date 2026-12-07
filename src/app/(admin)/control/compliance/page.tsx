import { ModulePage } from '@/components/app-ui/ModulePage';
import { pickTab } from '@/components/control/console/Console';
import { ComplianceDeskPanel } from '@/components/control/ComplianceDeskPanel';
import { getServerSession } from '@/lib/auth/server-session';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { WordsProvider } from '@/components/app-shell/Words';
import { pageWords } from '@/components/app-shell/page-words';
import { controlHeader } from '@/lib/nav/control-sections';

// Control → Compliance (W21-M6): the data-request desk across schools, the consent counts and the retention jobs.
// The layout has already refused anyone but the founder.
export const dynamic = 'force-dynamic';

const TABS = ['requests', 'consent', 'retention'] as const;

export default async function CompliancePage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const tab = pickTab(searchParams?.tab, TABS);
  return (
    <ModulePage title={t(lang, 'control.m6.cmp.title')} purpose={t(lang, 'control.m6.cmp.purpose')} about={t(lang, 'control.m6.cmp.about')} {...controlHeader('/control/compliance', lang)} headerLang={lang}>
      <WordsProvider words={pageWords(lang, '/control/compliance')}>
        <ComplianceDeskPanel tab={tab} />
      </WordsProvider>
    </ModulePage>
  );
}
