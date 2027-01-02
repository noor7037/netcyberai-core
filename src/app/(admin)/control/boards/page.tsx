import { ConsoleTabs, StatStrip, pickTab, type ConsoleTab, type Stat } from '@/components/control/console/Console';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { BoardsView } from '@/components/control/BoardsView';
import { FamilyBoardsSection } from '@/components/control/FamilyBoardsSection';
import { withTenantContext } from '@/lib/auth/db';
import { getServerSession } from '@/lib/auth/server-session';
import { listFamilyBoardsForControl } from '@/lib/content/family-boards';
import { controlBoards } from '@/lib/exams/boards';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { WordsProvider } from '@/components/app-shell/Words';
import { pageWords } from '@/components/app-shell/page-words';
import { controlHeader } from '@/lib/nav/control-sections';

// Control → Boards & grading (docs/27 row 9a, C213). The boards and their presets are rows: CBSE and CISCE copied
// from their official documents, a state board's from its circular when a school from it signs. A preset is never
// changed; a new one replaces it. Below them, the family app's boards (content.boards, C230-AP): two lists, two
// tables, because a school exam board carries grading presets and a family board does not.

export const dynamic = 'force-dynamic';

const BOARD_TABS = ['school', 'family'] as const;

export default async function BoardsPage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  // The layout has already refused anyone but NetCyberAI staff; this runs as the platform role.
  const data = session ? await withTenantContext(session, async (db) => ({ exam: await controlBoards(db), family: await listFamilyBoardsForControl(db) })) : null;
  const tab = pickTab(searchParams?.tab, BOARD_TABS);
  const presets = data ? data.exam.flatMap((b) => b.presets) : [];
  const inUse = presets.filter((p) => !p.replacedBy).length;
  // What needs a look: a board some school is on with no grade table, and a board a parent picks with no Hindi name. The
  // other states' boards wait for their first school (C721), and a parent never sees a state board's own row.
  const noPreset = data ? data.exam.filter((b) => b.schools > 0 && b.presets.filter((p) => !p.replacedBy).length === 0) : [];
  const noHindi = data ? data.family.filter((b) => !b.nameHi && !b.boardId.startsWith('ST-')).length : 0;
  // The numbers on top are what the page already reads: the school exam boards with their presets, and the family boards.
  const stats: Stat[] = data
    ? [
        { id: 'boards', label: t(lang, 'boards.stat.boards'), value: String(data.exam.length), note: t(lang, 'boards.stat.boards.note', { n: data.exam.reduce((a, b) => a + b.schools, 0) }), href: '/control/boards' },
        { id: 'presets', label: t(lang, 'boards.stat.presets'), value: String(inUse), note: t(lang, 'boards.stat.presets.note', { n: presets.length - inUse }), tone: 'ok', href: '/control/boards' },
        { id: 'noPreset', label: t(lang, 'boards.stat.noPreset'), value: String(noPreset.length), tone: noPreset.length > 0 ? 'watch' : 'ok', note: t(lang, 'boards.stat.noPreset.note'), href: '/control/boards' },
        { id: 'family', label: t(lang, 'boards.stat.family'), value: String(data.family.length), note: t(lang, 'boards.stat.family.note', { n: data.family.reduce((a, b) => a + b.versions, 0) }), href: '/control/boards?tab=family' },
        { id: 'noHindi', label: t(lang, 'boards.stat.noHindi'), value: String(noHindi), tone: noHindi > 0 ? 'watch' : 'ok', note: t(lang, 'boards.stat.noHindi.note'), href: '/control/boards?tab=family' },
      ]
    : [];
  const tabs: ConsoleTab[] = [
    { id: 'school', label: t(lang, 'boards.tab.school'), count: noPreset.length, tone: 'watch' },
    { id: 'family', label: t(lang, 'boards.tab.family'), count: noHindi, tone: 'watch' },
  ];
  return (
    <ModulePage title={t(lang, 'boards.title')} purpose={t(lang, 'boards.purpose')} about={t(lang, 'boards.about')} {...controlHeader('/control/boards', lang)} headerLang={lang}>
      <WordsProvider words={pageWords(lang, '/control/boards')}>
      {data && (
        <div className="flex flex-col gap-4">
          <StatStrip stats={stats} label={t(lang, 'boards.stat.aria')} />
          <ConsoleTabs tabs={tabs} active={tab} base="/control/boards" label={t(lang, 'boards.tab.aria')} />
          {tab === 'school' ? <BoardsView initial={data.exam} /> : <FamilyBoardsSection initial={data.family} />}
        </div>
      )}
      </WordsProvider>
    </ModulePage>
  );
}
