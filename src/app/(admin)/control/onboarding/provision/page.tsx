import { getServerSession } from '@/lib/auth/server-session';
import { withTenantContext } from '@/lib/auth/db';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { ProvisionSchool } from '@/components/control/ProvisionSchool';
import { MasterSheetUpload } from '@/components/onboarding/MasterSheetUpload';
import { INDIAN_STATES } from '@/lib/contracts/indian-states';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { defaultSession } from '@/lib/onboarding/provision-input';
import { indiaDate } from '@/lib/time/india';
import { WordsProvider } from '@/components/app-shell/Words';
import { pageWords } from '@/components/app-shell/page-words';
import { controlHeader } from '@/lib/nav/control-sections';

// Control → Onboarding → Provision a school (W6-E, C230-AU; Decision Log C399). The layout already admits only
// NetCyberAI staff; the route the screen posts to checks again. The boards are the exam boards Control keeps.
export const dynamic = 'force-dynamic';

export default async function ProvisionPage() {
  const session = await getServerSession();
  const { lang } = getLang(session!.sub);
  const boards = session
    ? await withTenantContext(session, async (db) =>
        (await db.query(`select board_id, name from boards order by lower(name), board_id`)).rows.map((r) => ({ boardId: r.board_id as string, name: r.name as string }))
      )
    : [];
  return (
    <ModulePage title={t(lang, 'control.provision.title')} purpose={t(lang, 'control.provision.purpose')} {...controlHeader('/control/onboarding', lang)}>
      <WordsProvider words={pageWords(lang, '/control/onboarding/provision')}>
      <ProvisionSchool boards={boards} states={[...INDIAN_STATES]} initialSession={defaultSession(indiaDate())} />
      {/* The master sheet (C568): the same provisioning from one uploaded workbook, closed under the four boxes (C692). */}
      <details className="mt-4 rounded-2xl border border-slate/15 bg-white" data-provision-sheet>
        <summary className="flex min-h-[44px] cursor-pointer items-center px-4 py-2 text-sm font-semibold text-sapphire">{t(lang, 'c692.sheet')}</summary>
        <MasterSheetUpload scope="control" />
      </details>
      </WordsProvider>
    </ModulePage>
  );
}
