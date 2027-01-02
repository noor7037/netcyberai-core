import Link from 'next/link';
import { QuizBadge } from './QuizBadge';
import { ShowChosen } from './ShowChosen';
import { SubjectGlyph } from './ui/SubjectGlyph';
import { fill } from '@/lib/family/fill';
import type { Subject } from '@/lib/family/modules';
import { subjectTheme } from '@/lib/family/subject-theme';
import { t } from '@/lib/i18n';

// The child's subjects as one row, the open one in ink (Study and Ask). `waiting` (Study, W22-S1): the quizzes waiting in
// each subject, as a badge on its chip.
export function SubjectStrip({ lang, label, subjects, current, hrefOf, locked, waiting }: {
  lang: 'en' | 'hi';
  label: string;
  subjects: readonly Subject[];
  current: string;
  hrefOf: (subject: string) => string;
  locked: (subject: Subject) => boolean;
  waiting?: Record<string, number>;
}) {
  return (
    <nav aria-label={label} className="fam-surface relative -mx-1 flex gap-2 overflow-x-auto bg-white p-2">
      {subjects.map((s) => {
        const on = s === current;
        const shut = locked(s);
        const n = waiting?.[s] ?? 0;
        return (
          <div key={s} className={`flex shrink-0 items-center rounded-xl ${on ? 'bg-ink shadow-md' : 'bg-white hover:bg-off-white'}`}>
            <Link
              href={hrefOf(s)}
              aria-current={on ? 'page' : undefined}
              className={`fam-press flex min-h-[48px] items-center gap-2 rounded-xl pl-3 text-base font-bold ${n ? 'pr-1' : 'pr-3'} ${on ? 'text-white' : 'text-slate'}`}
            >
              <span aria-hidden="true" className={`flex h-8 w-8 items-center justify-center rounded-lg ${on ? 'fam-icon-glass' : subjectTheme(s).soft + ' ' + subjectTheme(s).ink}`}>
                <SubjectGlyph subject={s} className="h-5 w-5" />
              </span>
              {t(lang, `fam.subject.${s}`)}
              {shut && <span className="sr-only"> ({t(lang, 'fam.subject.locked')})</span>}
              {shut && (
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                </svg>
              )}
            </Link>
            {waiting && (
              <QuizBadge
                href={`/family/study/quizzes?subject=${s}`}
                count={n}
                word={t(lang, 'fam.quiz.chip')}
                label={n > 0 ? fill(t(lang, 'fam.quiz.badge'), { n, subject: t(lang, `fam.subject.${s}`) }) : fill(t(lang, 'fam.quiz.badgeNone'), { subject: t(lang, `fam.subject.${s}`) })}
              />
            )}
          </div>
        );
      })}
      <ShowChosen chosen={current} />
    </nav>
  );
}
