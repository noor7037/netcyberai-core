import Link from 'next/link';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { CoverageView } from '@/components/control/CoverageView';
import { WordsProvider } from '@/components/app-shell/Words';
import { pageWords } from '@/components/app-shell/page-words';
import { withTenantContext } from '@/lib/auth/db';
import { getServerSession } from '@/lib/auth/server-session';
import { coverage } from '@/lib/content/coverage';
import { EMPTY_PILOT_SCOPE, readPilotScope } from '@/lib/content/pilot-scope';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { controlHeader } from '@/lib/nav/control-sections';

// Control → Content → Coverage (W9-D, docs/39 §4): what the library holds against the syllabus, unit by unit. The layout
// already admits only NetCyberAI staff; /api/control/content/coverage/export checks again for the export,
// and /api/control/content/pilot for the pilot scope (super_admin only, W12-D).
export const dynamic = 'force-dynamic';

export default async function CoveragePage() {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const data = session ? await withTenantContext(session, async (db) => ({ coverage: await coverage(db), scope: await readPilotScope(db) })) : null;
  return (
    <ModulePage
      title={t(lang, 'control.coverage.title')}
      purpose={t(lang, 'control.coverage.purpose')}
      about={t(lang, 'control.coverage.about')}
      {...controlHeader('/control/content', lang)}
      headerLang={lang}
      more={
        <Link href="/control/content" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-sapphire underline">
          {t(lang, 'control.coverage.back')}
        </Link>
      }
    >
      <WordsProvider words={pageWords(lang, '/control/content/coverage')}>{data && <CoverageView initial={data.coverage} initialScope={data.scope ?? EMPTY_PILOT_SCOPE} canEdit={session?.role === 'super_admin'} />}</WordsProvider>
    </ModulePage>
  );
}
