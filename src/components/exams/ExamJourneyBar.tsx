import type { Journey, StepId } from '@/lib/exams/journey';

// The step bar of an exam (C578): Plan, Papers, Check copies, Review, Publish, Report cards, with where the exam is. Not
// a control: a plain list that reads the same on a phone (three to a row) and on a laptop (six in a row). The state is
// in words too, for a screen reader. With `hrefs` each step is a link (the exam's own sections).
const BASE = 'flex min-h-[44px] w-full min-w-0 items-center gap-2 rounded-md px-2 py-1.5 text-sm font-semibold';
const LOOK = {
  done: 'bg-emerald/10 text-emerald-text',
  current: 'bg-sapphire text-white',
  todo: 'bg-slate/10 text-slate',
} as const;

export function ExamJourneyBar({ journey, labels, states, hrefs, active }: { journey: Journey; labels: Record<StepId, string>; states: { done: string; current: string; todo: string }; hrefs?: Partial<Record<StepId, string>>; active?: StepId }) {
  return (
    <ol data-exam-steps data-exam-current={journey.current} className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
      {journey.steps.map((s, i) => {
        const inner = (
          <>
            <span aria-hidden="true" className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/70 text-xs font-bold text-slate">{s.state === 'done' ? '✓' : i + 1}</span>
            <span className="min-w-0 break-words leading-tight">{labels[s.id]}</span>
            <span className="sr-only">{states[s.state]}</span>
          </>
        );
        const cls = `${BASE} ${LOOK[s.state]} ${active === s.id ? 'ring-2 ring-royal ring-offset-1' : ''}`;
        const href = hrefs?.[s.id];
        return (
          <li key={s.id} data-step-id={s.id} data-step-state={s.state} className="min-w-0">
            {href ? (
              <a href={href} aria-current={active === s.id ? 'step' : undefined} className={`${cls} focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal`}>{inner}</a>
            ) : (
              <div className={cls}>{inner}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
