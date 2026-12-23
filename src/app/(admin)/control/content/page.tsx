import Link from 'next/link';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { ConsoleTabs, Panel, StatStrip, pickTab, type ConsoleTab, type Stat } from '@/components/control/console/Console';
import { ContentView } from '@/components/control/content/ContentView';
import { EnglishVersionsView } from '@/components/control/content/EnglishVersionsView';
import { VideoPicksView } from '@/components/control/content/VideoPicksView';
import { listEnglishVersions } from '@/lib/content/english-library';
import { withTenantContext } from '@/lib/auth/db';
import { getServerSession } from '@/lib/auth/server-session';
import { listVersions } from '@/lib/content/library';
import { listResponses, oldestQueueAgeDays } from '@/lib/content/response-queue';
import { listVideoReview } from '@/lib/content/video-picks';
import { indiaDate } from '@/lib/time/india';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { WordsProvider } from '@/components/app-shell/Words';
import { pageWords } from '@/components/app-shell/page-words';
import { controlHeader } from '@/lib/nav/control-sections';

// Control → Content (M1-4, docs/family-app/10 §4): the syllabus library. Import a catalog CSV, review and approve it
// (two people), look at it as a family will in staff preview, release it to everyone, compare versions and roll back.

export const dynamic = 'force-dynamic';

const CONTENT_TABS = ['syllabus', 'import', 'english', 'videos', 'tools'] as const;

export default async function ContentPage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  // The layout has already refused anyone but NetCyberAI staff; this runs as the platform role.
  const versions = session ? await withTenantContext(session, (db) => listVersions(db, { userId: session.sub })) : null;
  // The English course's versions (C274).
  const english = session ? await withTenantContext(session, (db) => listEnglishVersions(db)) : null;
  // The video finder's picks and channels (M2-5, C279).
  const videos = session ? await withTenantContext(session, (db) => listVideoReview(db, { today: indiaDate() })) : null;
  // AI-made explanations waiting for a check (the review queue's own read, C286): a count and the oldest one's age.
  const queue = session ? await withTenantContext(session, async (db) => ({ waiting: (await listResponses(db, { userId: session.sub }, 'ai_made')).length, age: await oldestQueueAgeDays(db) })) : null;
  const tab = pickTab(searchParams?.tab, CONTENT_TABS);
  const href = (id: (typeof CONTENT_TABS)[number]) => (id === 'syllabus' ? '/control/content' : `/control/content?tab=${id}`);
  const inWaiting = (v: { status: string; audience: string | null }) => v.status === 'in_review' || (v.status === 'published' && v.audience === 'staff_preview');
  const syllabusWaiting = versions ? versions.filter(inWaiting).length : 0;
  const syllabusLive = versions ? new Set(versions.filter((v) => v.status === 'published' && v.audience === 'everyone').map((v) => `${v.board}|${v.classLevel}|${v.subject}|${v.academicYear}`)).size : 0;
  const englishWaiting = english ? english.filter(inWaiting).length : 0;
  const pinned = videos ? videos.picks.filter((p) => p.status === 'pinned').length : 0;
  const blocked = videos ? videos.channels.filter((c) => c.kind === 'blocked').length : 0;
  const overdue = queue?.age.overdue ?? false;
  const stats: Stat[] = [
    { id: 'syllabusWaiting', label: t(lang, 'control.content.stat.waiting'), value: String(syllabusWaiting), tone: syllabusWaiting > 0 ? 'watch' : 'ok', note: t(lang, 'control.content.stat.waiting.note'), href: href('syllabus') },
    { id: 'syllabusLive', label: t(lang, 'control.content.stat.live'), value: String(syllabusLive), tone: 'ok', note: t(lang, 'control.content.stat.live.note'), href: href('syllabus') },
    { id: 'english', label: t(lang, 'control.content.stat.english'), value: String(englishWaiting), tone: englishWaiting > 0 ? 'watch' : undefined, note: t(lang, 'control.content.stat.english.note'), href: href('english') },
    { id: 'queue', label: t(lang, 'control.content.stat.queue'), value: String(queue?.waiting ?? 0), tone: overdue ? 'fault' : (queue?.waiting ?? 0) > 0 ? 'watch' : 'ok', ...(queue?.age.oldestDays != null ? { note: t(lang, 'control.content.stat.queue.note', { days: queue.age.oldestDays, target: queue.age.targetDays }) } : {}), href: '/control/content/responses' },
    { id: 'videos', label: t(lang, 'control.content.stat.videos'), value: String(pinned), note: t(lang, 'control.content.stat.videos.note', { n: blocked }), href: href('videos') },
  ];
  const tabs: ConsoleTab[] = [
    { id: 'syllabus', label: t(lang, 'control.content.tab.syllabus'), count: syllabusWaiting, tone: 'watch' },
    { id: 'import', label: t(lang, 'control.content.tab.import') },
    { id: 'english', label: t(lang, 'control.content.tab.english'), count: englishWaiting, tone: 'watch' },
    { id: 'videos', label: t(lang, 'control.content.tab.videos') },
    { id: 'tools', label: t(lang, 'control.content.tab.tools'), count: queue?.waiting ?? 0, tone: overdue ? 'fault' : 'watch' },
  ];
  const tools = [
    { id: 'responses', href: '/control/content/responses', attr: { 'data-content-queue-link': '' }, title: t(lang, 'control.queue.title'), line: t(lang, 'control.queue.linkHow') },
    { id: 'reports', href: '/control/content/reports', attr: { 'data-reports-link': '' }, title: t(lang, 'control.reports.title'), line: t(lang, 'control.reports.purpose') },
    { id: 'studio', href: '/control/content/studio', attr: { 'data-studio-link': '' }, title: t(lang, 'control.content.studioLink'), line: t(lang, 'control.studio.purpose') },
    { id: 'coverage', href: '/control/content/coverage', attr: { 'data-coverage-link': '' }, title: t(lang, 'control.coverage.link'), line: t(lang, 'control.coverage.purpose') },
    { id: 'hubs', href: '/control/content/hubs', attr: { 'data-hubs-link': '' }, title: t(lang, 'control.content.hubsLink'), line: t(lang, 'control.hubs.purpose') },
    { id: 'future', href: '/control/content/future', attr: { 'data-future-link': '' }, title: t(lang, 'control.content.futureLink'), line: t(lang, 'control.future.purpose') },
    { id: 'careers', href: '/control/content/careers', attr: { 'data-careers-link': '' }, title: t(lang, 'control.content.careersLink'), line: t(lang, 'control.careers.purpose') },
  ];
  return (
    <ModulePage title={t(lang, 'control.content.title')} purpose={t(lang, 'control.content.purpose')} about={t(lang, 'control.content.about')} {...controlHeader('/control/content', lang)} headerLang={lang}>
      <div className="flex flex-col gap-4">
        <StatStrip stats={stats} label={t(lang, 'control.content.stat.aria')} />
        <ConsoleTabs tabs={tabs} active={tab} base="/control/content" label={t(lang, 'control.content.tab.aria')} />
        <WordsProvider words={pageWords(lang, '/control/content')}>
          {tab === 'syllabus' && versions && <ContentView initial={versions} section="versions" />}
          {tab === 'import' && versions && <ContentView initial={versions} section="import" />}
          {tab === 'english' && english && <EnglishVersionsView initial={english} />}
          {tab === 'videos' && videos && <VideoPicksView initial={videos} />}
        </WordsProvider>
        {tab === 'tools' && (
          <Panel id="content-tools" title={t(lang, 'control.content.tools.title')} meta={t(lang, 'control.content.tools.meta')} flush>
            <ul className="grid divide-y divide-slate/10 md:grid-cols-2 md:divide-y-0">
              {tools.map((x) => (
                <li key={x.id} className="border-b border-slate/10 md:odd:border-r">
                  <Link href={x.href} {...x.attr} className="flex min-h-[44px] flex-col gap-1 px-4 py-3 hover:bg-royal/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal">
                    <span className="font-bold text-royal underline">{x.title}</span>
                    <span className="text-sm text-slate/80">{x.line}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
    </ModulePage>
  );
}
