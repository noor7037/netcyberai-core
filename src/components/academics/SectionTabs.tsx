import { PageTabs, type PageTab } from '@/components/academics/PageTabs';
import { getServerSession } from '@/lib/auth/server-session';
import { t, type MessageKey } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';

// The tab row of Attendance, Syllabus and Timetable (C578), words in the reader's language. An async server component
// of its own, so the page itself stays a plain function of its address.
const TABS: Record<'attendance' | 'syllabus' | 'timetable', { base: string; label: MessageKey; tabs: { id: string; key: MessageKey; param: string | null; officeOnly?: boolean }[] }> = {
  attendance: {
    base: '/app/attendance',
    label: 'sch.e.att.tabs',
    tabs: [
      { id: 'mark', key: 'sch.e.att.mark', param: null },
      { id: 'chronic', key: 'sch.e.att.chronic', param: 'chronic' },
    ],
  },
  syllabus: {
    base: '/app/syllabus',
    label: 'sch.e.syllabus.tabs',
    tabs: [
      { id: 'today', key: 'sch.e.syllabus.today', param: 'today' },
      { id: 'coverage', key: 'sch.e.syllabus.coverage', param: 'coverage' },
    ],
  },
  timetable: {
    base: '/app/timetable',
    label: 'sch.e.tt.tabs',
    tabs: [
      { id: 'week', key: 'sch.e.tt.week', param: null },
      { id: 'workload', key: 'sch.e.tt.workload', param: 'workload' },
      { id: 'history', key: 'sch.e.tt.history', param: 'history' },
      { id: 'import', key: 'sch.e.tt.import', param: 'import', officeOnly: true },
    ],
  },
};

export async function SectionTabs({ page, current, office = false }: { page: keyof typeof TABS; current: string; office?: boolean }) {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const def = TABS[page];
  const tabs: PageTab[] = def.tabs.filter((x) => !x.officeOnly || office).map((x) => ({ id: x.id, label: t(lang, x.key), href: x.param ? `${def.base}?tab=${x.param}` : def.base }));
  return <PageTabs label={t(lang, def.label)} tabs={tabs} current={current} />;
}
