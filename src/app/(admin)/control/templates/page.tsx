import { ModulePage } from '@/components/app-ui/ModulePage';
import { pickTab } from '@/components/control/console/Console';
import { TemplatesPanel } from '@/components/control/TemplatesPanel';
import { EmailTemplatesPanel } from '@/components/control/EmailTemplatesPanel';
import { getServerSession } from '@/lib/auth/server-session';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { WordsProvider } from '@/components/app-shell/Words';
import { pageWords } from '@/components/app-shell/page-words';
import { controlHeader } from '@/lib/nav/control-sections';

// WhatsApp templates (docs/25 slice 7c, C184): every version's words and its two approvals, read only here beyond
// Meta's review path; and the emails, whose plain-value words the founder can edit (W21-M6). The layout has already
// refused anyone but the founder.
export const dynamic = 'force-dynamic';

const TABS = ['whatsapp', 'email'] as const;

export default async function TemplatesPage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const tab = pickTab(searchParams?.tab, TABS);
  return (
    <ModulePage title={t(lang, 'tpl.title')} purpose={t(lang, 'tpl.purpose')} about={t(lang, 'tpl.about')} {...controlHeader('/control/templates', lang)} headerLang={lang}>
      <WordsProvider words={pageWords(lang, '/control/templates')}>
      {tab === 'whatsapp' ? <TemplatesPanel /> : <EmailTemplatesPanel />}
      </WordsProvider>
    </ModulePage>
  );
}
