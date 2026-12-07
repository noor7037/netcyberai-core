import { ModulePage } from '@/components/app-ui/ModulePage';
import { pickTab } from '@/components/control/console/Console';
import { WhatsAppAccountPanel } from '@/components/control/WhatsAppAccountPanel';
import { WhatsAppSchoolsPanel } from '@/components/control/WhatsAppSchoolsPanel';
import { getServerSession } from '@/lib/auth/server-session';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { WordsProvider } from '@/components/app-shell/Words';
import { pageWords } from '@/components/app-shell/page-words';
import { controlHeader } from '@/lib/nav/control-sections';

// The platform's WhatsApp account (docs/25 slice 7e, C186), and each school's number, today's sends and the held queue
// (W21-M6). The layout has already refused anyone but the founder.
export const dynamic = 'force-dynamic';

const TABS = ['account', 'credentials', 'schools', 'held'] as const;

export default async function WhatsAppAccountPage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const tab = pickTab(searchParams?.tab, TABS);
  return (
    <ModulePage title={t(lang, 'wa.title')} purpose={t(lang, 'wa.purpose')} about={t(lang, 'wa.how')} {...controlHeader('/control/whatsapp', lang)} headerLang={lang}>
      <WordsProvider words={pageWords(lang, '/control/whatsapp')}>
      {tab === 'account' || tab === 'credentials' ? <WhatsAppAccountPanel tab={tab} /> : <WhatsAppSchoolsPanel section={tab} />}
      </WordsProvider>
    </ModulePage>
  );
}
