import { ModulePage } from '@/components/app-ui/ModulePage';
import { WordsProvider } from '@/components/app-shell/Words';
import { pageWords } from '@/components/app-shell/page-words';
import { ContentReportsView } from '@/components/control/content/ContentReportsView';
import { withTenantContext } from '@/lib/auth/db';
import { getServerSession } from '@/lib/auth/server-session';
import { loadContentReports } from '@/lib/control/content-reports';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { controlHeader } from '@/lib/nav/control-sections';

// Control → Content → What children marked wrong (C649): nobody checks every answer by hand; a teacher reads only what a
// child marked. The layout already admits only NetCyberAI staff; nothing is read below the authenticator's step (aal2),
// and each read is audited (loadContentReports).
export const dynamic = 'force-dynamic';

export default async function ContentReportsPage() {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const reports = session && session.aal === 'aal2' ? await withTenantContext(session, (db) => loadContentReports(db, { userId: session.sub, role: session.role }, lang === 'hi' ? 'hi' : 'en')) : null;
  return (
    <ModulePage title={t(lang, 'control.reports.title')} purpose={t(lang, 'control.reports.purpose')} about={t(lang, 'control.reports.about')} {...controlHeader('/control/content', lang)} headerLang={lang}>
      {reports ? (
        <WordsProvider words={pageWords(lang, '/control/content/reports')}>
          <ContentReportsView initial={reports} />
        </WordsProvider>
      ) : (
        <p data-reports-need-aal2 className="rounded-md border border-slate/20 bg-off-white px-3 py-2 text-sm font-semibold text-slate">
          {t(lang, 'control.people.needAal2')}
        </p>
      )}
    </ModulePage>
  );
}
