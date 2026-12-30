'use client';

import { useT } from '@/components/app-shell/LangContext';
import type { GroupWeek, WeekChild } from '@/lib/improvement/weeks';
import { CARD, dayWords } from './ImprovementView';

// Who did their part, week by week (C669): the newest week open, the earlier ones a tap away.
export function Weeks({ weeks }: { weeks: GroupWeek[] }) {
  const { t, lang } = useT();
  if (!weeks.length) return null;
  const parent = (c: WeekChild) => (c.home === 'shared' ? t(c.checked ? 'imp.week.checked' : 'imp.week.notChecked') : t(c.home === 'asked' ? 'imp.week.asked' : 'imp.week.off'));
  const days = (n: number) => t(n === 1 ? 'imp.week.day' : 'imp.week.days', { n });
  return (
    <section data-imp-weeks className={CARD}>
      <h3 className="text-base font-bold">{t('imp.week.title')}</h3>
      <p>{t('imp.week.how')}</p>
      {weeks.map((w, i) => (
        <details key={w.week} open={i === 0} className="rounded-md border border-slate/20 px-4 py-1">
          <summary className="min-h-11 cursor-pointer py-2.5 font-semibold">{t('imp.week.name', { n: w.week, from: dayWords(w.from, lang), to: dayWords(w.to, lang) })}</summary>
          <dl className="grid gap-3 py-2 sm:grid-cols-3">
            {(
              [
                ['imp.week.teacher', w.lessonDays === null ? t('imp.week.noSubject') : t(w.lessonDays === 1 ? 'imp.week.lesson' : 'imp.week.lessons', { n: w.lessonDays })],
                ['imp.week.child', w.shared ? t('imp.week.practised', { n: w.practised, all: w.shared }) : t('imp.week.nobody')],
                ['imp.week.parent', w.shared ? t('imp.week.parents', { n: w.checked, all: w.shared }) : t('imp.week.nobody')],
              ] as const
            ).map(([k, words]) => (
              <div key={k}>
                <dt className="text-sm">{t(k)}</dt>
                <dd className="text-base font-semibold">{words}</dd>
              </div>
            ))}
          </dl>
          <ul className="divide-y divide-slate/10">
            {w.children.map((c) => (
              <li key={c.studentId} className="flex flex-wrap gap-x-4 gap-y-1 py-3">
                <span className="min-w-[8rem] flex-1 text-base font-semibold">{c.name}</span>
                {c.home === 'shared' && <span>{days(c.days)}</span>}
                <span>{parent(c)}</span>
              </li>
            ))}
          </ul>
          {w.shared < w.children.length && <p className="pb-3 text-sm">{t('imp.week.uncounted')}</p>}
        </details>
      ))}
    </section>
  );
}
