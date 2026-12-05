import Link from 'next/link';
import { ModuleComingPage } from '@/components/app-shell/ModuleComingPage';
import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { WordsProvider } from '@/components/app-shell/Words';
import { pageWords } from '@/components/app-shell/page-words';
import { ModulePage, QUIET_ACTION } from '@/components/app-ui/ModulePage';
import { MasterSheetUpload } from '@/components/onboarding/MasterSheetUpload';
import { getServerSession } from '@/lib/auth/server-session';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';

// Setup -> Set up from one sheet (Decision Log C568): the school's own master sheet, for the principal and the school
// admin. The school is the session's; the API (/api/app/setup/master-sheet) and the database say the same.
export default async function SetupMasterSheetPage() {
  const session = await getServerSession();
  if (session?.role !== 'principal' && session?.role !== 'school_admin') {
    return <ModuleComingPage moduleId="setup" />;
  }
  const off = await moduleOffReason('setup');
  if (off) return <ModuleOffPage moduleId="setup" reason={off} />;
  const { lang } = getLang(session.sub);
  return (
    <ModulePage
      moduleId="setup"
      help="set-up-your-school"
      tour="setup"
      title={t(lang, 'msheet.page.title')}
      purpose={t(lang, 'msheet.page.purpose')}
      about={t(lang, 'msheet.page.about')}
      more={
        <Link href="/app/setup" className={QUIET_ACTION}>
          {t(lang, 'setup.back')}
        </Link>
      }
    >
      <WordsProvider words={pageWords(lang, '/app/setup/master-sheet')}>
        <MasterSheetUpload scope="school" />
      </WordsProvider>
    </ModulePage>
  );
}
