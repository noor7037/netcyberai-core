import Link from 'next/link';
import { ModuleIcon } from '@/components/app-ui/ModuleIcon';
import { MODULE_GROUPS, moduleById, type ModuleId } from '@/lib/contracts/modules';
import type { HubFigures } from '@/lib/academics/hub';
import { t, type Lang, type MessageKey } from '@/lib/i18n';

// The Academics hub (C578): one card for each area of teaching and exams, each with what it says today and a link into
// it. The figures are the records' own (src/lib/academics/hub.ts); an area that is switched off for the school, or not
// for this person's role, is left out; a figure that cannot be read says so in words.
type Card = { id: ModuleId; href: string; title: MessageKey; state: string; attention: boolean; label: MessageKey };

export function AcademicsHub({ figures, lang, available }: { figures: HubFigures; lang: Lang; available: ReadonlySet<ModuleId> }) {
  const f = figures;
  const x = (key: MessageKey, params?: Record<string, string | number>) => t(lang, key, params);
  const all: Card[] = [
    {
      id: 'attendance', href: '/app/attendance', title: 'ac.card.attendance', label: 'ac.open.attendance',
      state: f.attendance ? x('ac.state.attendance', { marked: f.attendance.marked, classes: f.attendance.classes }) : x('ac.state.attendance.none'),
      attention: !!f.attendance && f.attendance.marked < f.attendance.classes,
    },
    {
      id: 'timetable', href: '/app/timetable', title: 'ac.card.timetable', label: 'ac.open.timetable',
      state: f.timetable ? x('ac.state.timetable', { periods: f.timetable.periods, classes: f.timetable.classes }) : x('ac.state.timetable.none'),
      attention: false,
    },
    {
      id: 'proxy', href: '/app/proxy', title: 'ac.card.proxy', label: 'ac.open.proxy',
      state: f.proxy ? (f.proxy.needCover ? x('ac.state.proxy', { n: f.proxy.needCover }) : x('ac.state.proxy.none')) : x('ac.state.proxy.yours'),
      attention: !!f.proxy && f.proxy.needCover > 0,
    },
    {
      id: 'homework', href: '/app/homework', title: 'ac.card.homework', label: 'ac.open.homework',
      state: f.homework ? x('ac.state.homework', { due: f.homework.due, unchecked: f.homework.unchecked }) : x('ac.state.unread'),
      attention: !!f.homework && f.homework.unchecked > 0,
    },
    {
      id: 'academics', href: '/app/syllabus', title: 'ac.card.syllabus', label: 'ac.open.syllabus',
      state: f.syllabus ? (f.syllabus.percent === null ? x('ac.state.syllabus.noFigure', { n: f.syllabus.classSubjects }) : x('ac.state.syllabus', { percent: f.syllabus.percent, behind: f.syllabus.behind })) : x('ac.state.syllabus.none'),
      attention: !!f.syllabus && f.syllabus.behind > 0,
    },
    {
      id: 'recovery', href: '/app/recovery', title: 'ac.card.recovery', label: 'ac.open.recovery',
      state: f.recovery ? (f.recovery.children ? x('ac.state.recovery', { n: f.recovery.children }) : x('ac.state.recovery.none')) : x('ac.state.unread'),
      attention: !!f.recovery && f.recovery.children > 0,
    },
    {
      id: 'exams', href: '/app/exams', title: 'ac.card.exams', label: 'ac.open.exams',
      state: f.exams ? x('ac.state.exams', { open: f.exams.inProgress, waiting: f.exams.waiting }) : x('ac.state.unread'),
      attention: !!f.exams && f.exams.waiting > 0,
    },
    {
      id: 'exams', href: '/app/exams?show=published', title: 'ac.card.reports', label: 'ac.open.reports',
      state: f.exams ? (f.exams.published ? x('ac.state.reports', { n: f.exams.published }) : x('ac.state.reports.none')) : x('ac.state.unread'),
      attention: false,
    },
  ];
  const cards = all.filter((c) => available.has(c.id));
  const tone = MODULE_GROUPS.find((g) => g.id === 'teaching-learning')?.tone[0] ?? 'royal';
  const attention = cards.filter((c) => c.attention);
  return (
    <div data-academics-hub className="flex flex-col gap-4 text-sm text-slate">
      <section aria-labelledby="ac-today" data-hub-attention className="flex flex-col gap-2 rounded-lg border border-slate/10 bg-white p-4">
        <h2 id="ac-today" className="text-base font-bold">{x('ac.today.title')}</h2>
        {attention.length ? (
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {attention.map((c) => (
              <li key={c.href}>
                <Link href={c.href} className="flex min-h-[44px] flex-col justify-center rounded-md bg-amber/10 px-3 py-2 font-semibold text-amber-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal">
                  <span>{x(c.title)}</span>
                  <span className="font-normal">{c.state}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p data-hub-clear className="text-slate/80">{x('ac.today.clear')}</p>
        )}
      </section>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((c) => {
          const mod = moduleById(c.id);
          return (
            <li key={c.href} data-hub-card={c.href} className="flex min-w-0 flex-col gap-3 rounded-lg border border-slate/10 bg-white p-4">
              <div className="flex items-center gap-3">
                <ModuleIcon name={mod.icon} tone={tone} size="md" />
                <h2 className="text-base font-bold">{x(c.title)}</h2>
              </div>
              <p className="min-h-[2.5rem] text-slate/80">{c.state}</p>
              <Link href={c.href} className="mt-auto inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate/20 bg-white px-4 text-sm font-semibold text-slate focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal">
                {x(c.label)}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
