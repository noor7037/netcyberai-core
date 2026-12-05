import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { WordsProvider } from '@/components/app-shell/Words';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { CareerView } from '@/components/career/CareerView';
import { getServerSession } from '@/lib/auth/server-session';
import { withTenantContext } from '@/lib/auth/db';
import { careerEnabled } from '@/lib/career/career';
import { pageWords } from '@/components/app-shell/page-words';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';

// Career Graph scaffold (C574). Dark: while the platform switch career.enabled is false the page says so and shows
// nothing else. When it is on: the drafts, each with what it rests on, and Approve / Reject with a note.
export default async function CareerPage() {
  const off = await moduleOffReason('career');
  if (off) return <ModuleOffPage moduleId="career" reason={off} />;
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  // If the switch cannot be read, the page stays blocked: nothing about a child is shown on a guess.
  const on = session?.schoolId ? await withTenantContext(session, (db) => careerEnabled(db)).catch(() => false) : false;
  return (
    <ModulePage moduleId="career" help="career-graph" tour="career" title={t(lang, 'career.page.title')} purpose={t(lang, 'career.page.purpose')} about={t(lang, 'career.page.about')}>
      {on ? (
        <WordsProvider words={pageWords(lang, '/app/career')}>
          <CareerView />
        </WordsProvider>
      ) : <p data-career="blocked" className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t(lang, 'career.blocked')}</p>}
    </ModulePage>
  );
}
