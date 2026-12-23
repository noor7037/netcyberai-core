import type { ProgressOverview } from '@/lib/exams/result-insights';
import { t, type Lang } from '@/lib/i18n';

// Marking progress of the exams still open (C578), for the whole school: papers open, papers nobody has begun, and
// scanned copies waiting for a teacher's approval. Never per teacher (docs/26 section 3 rule 4).
export function MarkingProgressPanel({ progress, lang }: { progress: ProgressOverview; lang: Lang }) {
  const tile = 'flex min-w-0 flex-col gap-0.5 rounded-2xl border border-slate/10 bg-white p-3 shadow-sm';
  return (
    <div data-marking-progress className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className={tile}><span className="text-2xl font-extrabold tabular-nums">{progress.papersOpen}</span><span className="font-medium text-slate/70">{t(lang, 'ex2.prog.open')}</span></div>
        <div className={tile}><span className="text-2xl font-extrabold tabular-nums">{progress.papersNotBegun}</span><span className="font-medium text-slate/70">{t(lang, 'ex2.prog.notBegun')}</span></div>
        <div className={tile}><span className="text-2xl font-extrabold tabular-nums">{progress.sheetsWaiting}</span><span className="font-medium text-slate/70">{t(lang, 'ex2.prog.waiting')}</span></div>
      </div>
    </div>
  );
}
