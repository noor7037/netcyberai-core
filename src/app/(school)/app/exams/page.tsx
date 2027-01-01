import Link from 'next/link';
import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { PageTabs, type PageTab } from '@/components/academics/PageTabs';
import { ModulePage, PRIMARY_ACTION, QUIET_ACTION } from '@/components/app-ui/ModulePage';
import { ExamInsightsPanel } from '@/components/exams/ExamInsightsPanel';
import { ExamsView } from '@/components/exams/ExamsView';
import { MarkingProgressPanel } from '@/components/exams/MarkingProgressPanel';
import { withTenantContext } from '@/lib/auth/db';
import { canAccessApp } from '@/lib/auth/guards';
import { getServerSession } from '@/lib/auth/server-session';
import { examsScreen, EXAM_RUNNERS } from '@/lib/exams/exams';
import { EXAM_SHOWS, isPublishedExam, STEP_IDS, type ExamShow, type StepId } from '@/lib/exams/journey';
import { paperExtras, type PaperExtras } from '@/lib/exams/paper-extras';
import { examInsights, markingProgress } from '@/lib/exams/result-insights';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';

// Exams (docs/27 row 9b, C214; one journey, C578): the exams of a session first, each with its steps (Plan, Papers, Check
// copies, Review, Publish, Report cards). ?exam=<id>&step=<step> opens one exam on its steps; ?make=1 opens the form to
// make one. For the people who run exams two more tabs (?tab=): what a published exam's marks say, and how far marking
// has come. Who may do what is the API's check, and the database's.
type Params = { tab?: string; exam?: string; step?: string; make?: string; show?: string; session?: string };

export default async function ExamsPage({ searchParams = {} }: { searchParams?: Params }) {
  const off = await moduleOffReason('exams');
  if (off) return <ModuleOffPage moduleId="exams" reason={off} />;
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const readsScheme = session?.role === 'principal' || session?.role === 'school_admin' || session?.role === 'academic_coordinator';
  const runs = !!session && (EXAM_RUNNERS as readonly string[]).includes(session.role);
  const tab = runs && (searchParams.tab === 'insights' || searchParams.tab === 'progress') ? searchParams.tab : 'exams';
  const sessionParam = searchParams.session === 'none' || isUuid(searchParams.session) ? searchParams.session : undefined;
  const keep = sessionParam ? `&session=${encodeURIComponent(sessionParam)}` : '';
  const tabs: PageTab[] = [{ id: 'exams', label: t(lang, 'ex2.tab.exams'), href: `/app/exams${sessionParam ? `?session=${encodeURIComponent(sessionParam)}` : ''}` }];
  if (runs) {
    tabs.push({ id: 'insights', label: t(lang, 'ex2.tab.insights'), href: `/app/exams?tab=insights${keep}` }, { id: 'progress', label: t(lang, 'ex2.tab.progress'), href: `/app/exams?tab=progress${keep}` });
  }

  let body;
  if (tab === 'exams') {
    let extras: Record<string, PaperExtras> = {};
    if (session?.schoolId) {
      const schoolId = session.schoolId;
      extras = await withTenantContext(session, (db) => paperExtras(db, schoolId)).catch(() => ({}));
    }
    const step = STEP_IDS.includes(searchParams.step as StepId) ? (searchParams.step as StepId) : undefined;
    const show = (EXAM_SHOWS as readonly string[]).includes(searchParams.show ?? '') ? (searchParams.show as ExamShow) : 'all';
    body = <ExamsView examId={isUuid(searchParams.exam) ? searchParams.exam : undefined} step={step} making={runs && searchParams.make === '1'} show={show} sessionParam={sessionParam} extras={extras} />;
  } else if (canAccessApp(session)) {
    const actor = { schoolId: session.schoolId, userId: session.sub, role: session.role };
    const screen = await withTenantContext(session, (db) => examsScreen(db, actor, sessionParam ?? null)).catch(() => null);
    if (!screen) {
      body = <p role="alert" className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t(lang, 'ex.failed')}</p>;
    } else if (tab === 'progress') {
      const progress = await withTenantContext(session, (db) => markingProgress(db, actor, screen.session)).catch(() => null);
      body = progress ? <MarkingProgressPanel progress={progress} lang={lang} /> : <p role="alert" className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t(lang, 'ex.failed')}</p>;
    } else {
      const published = screen.exams.filter((e) => isPublishedExam(e.papers));
      const chosen = published.find((e) => e.examId === searchParams.exam) ?? published[0] ?? null;
      const insights = chosen ? await withTenantContext(session, (db) => examInsights(db, actor, chosen.examId)).catch(() => null) : null;
      body = (
        <div className="flex flex-col gap-4 text-sm text-slate">
          {published.length > 0 && (
            <nav aria-label={t(lang, 'ex2.ins.pick')} className="flex gap-2 overflow-x-auto pb-1">
              {published.map((e) => (
                <Link key={e.examId} href={`/app/exams?tab=insights&exam=${e.examId}${keep}`} aria-current={chosen?.examId === e.examId ? 'page' : undefined} className={`inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-full border px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal ${chosen?.examId === e.examId ? 'border-royal bg-royal/10 text-royal-deep' : 'border-slate/20 bg-white text-slate hover:bg-slate/5'}`}>
                  {e.name}
                </Link>
              ))}
            </nav>
          )}
          {chosen && insights ? (
            <ExamInsightsPanel insights={insights} exam={chosen} lang={lang} />
          ) : (
            <p data-insight-none className="rounded-md bg-off-white px-3 py-2">{t(lang, 'ex2.ins.none')}</p>
          )}
        </div>
      );
    }
  } else {
    body = null;
  }

  return (
    <ModulePage
      moduleId="exams"
      help="enter-exam-marks"
      tour="exams"
      title={t(lang, 'ex.page.title')}
      purpose={t(lang, 'ex.page.purpose')}
      primary={
        runs ? (
          tab === 'exams' ? <Link href={`/app/exams?make=1${keep}`} data-exam-make-open className={PRIMARY_ACTION}>{t(lang, 'ex2.make.button')}</Link> : undefined
        ) : (
          <Link href="/app/exams/check" data-check-copies-open className={PRIMARY_ACTION}>{t(lang, 'chk.title')}</Link>
        )
      }
      more={
        <>
          {runs && <Link href="/app/exams/check" data-check-copies-open className={QUIET_ACTION}>{t(lang, 'chk.title')}</Link>}
          <Link href="/app/exams/improvement" data-exams-improvement-link className={QUIET_ACTION}>{t(lang, 'imp.link')}</Link>
          {readsScheme && <a href="/app/exams/scheme" data-exams-scheme-link className={QUIET_ACTION}>{t(lang, 'ex.page.scheme')}</a>}
        </>
      }
    >
      {runs && <PageTabs label={t(lang, 'ex2.tab.label')} tabs={tabs} current={tab} />}
      {body}
    </ModulePage>
  );
}
