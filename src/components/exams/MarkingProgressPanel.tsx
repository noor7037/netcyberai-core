import type { ProgressOverview } from '@/lib/exams/result-insights';
import { t, type Lang } from '@/lib/i18n';

// Marking progress of the exams still open (C578): per teacher, the papers they have finished, the marks they have
// entered and the scanned copies they have approved; and what nobody has begun. From the records; never a ranking of
// teachers (the list is alphabetical).
export function MarkingProgressPanel({ progress, lang }: { progress: ProgressOverview; lang: Lang }) {
  const tile = 'flex min-w-0 flex-col gap-0.5 rounded-2xl border border-slate/10 bg-white p-3 shadow-sm';
  return (
    <div data-marking-progress className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className={tile}><span className="text-2xl font-extrabold tabular-nums">{progress.papersOpen}</span><span className="font-medium text-slate/70">{t(lang, 'ex2.prog.open')}</span></div>
        <div className={tile}><span className="text-2xl font-extrabold tabular-nums">{progress.papersNotBegun}</span><span className="font-medium text-slate/70">{t(lang, 'ex2.prog.notBegun')}</span></div>
        <div className={tile}><span className="text-2xl font-extrabold tabular-nums">{progress.sheetsWaiting}</span><span className="font-medium text-slate/70">{t(lang, 'ex2.prog.waiting')}</span></div>
      </div>
      {progress.teachers.length ? (
        <div className="overflow-x-auto rounded-lg border border-slate/10 bg-white">
          <table className="w-full min-w-[26rem] border-collapse text-left">
            <caption className="p-3 text-left text-base font-bold">{t(lang, 'ex2.prog.title')}</caption>
            <thead>
              <tr>
                <th scope="col" className="p-3">{t(lang, 'ex2.prog.teacher')}</th>
                <th scope="col" className="p-3 text-right">{t(lang, 'ex2.prog.finished')}</th>
                <th scope="col" className="p-3 text-right">{t(lang, 'ex2.prog.marks')}</th>
                <th scope="col" className="p-3 text-right">{t(lang, 'ex2.prog.approved')}</th>
              </tr>
            </thead>
            <tbody>
              {progress.teachers.map((x) => (
                <tr key={x.userId} data-progress-teacher={x.userId} className="border-t border-slate/10">
                  <th scope="row" className="p-3 font-semibold">{x.name}</th>
                  <td className="p-3 text-right tabular-nums">{x.papersFinished}</td>
                  <td className="p-3 text-right tabular-nums">{x.marksEntered}</td>
                  <td className="p-3 text-right tabular-nums">{x.sheetsApproved}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p data-progress-none className="rounded-md bg-off-white px-3 py-2">{t(lang, 'ex2.prog.none')}</p>
      )}
    </div>
  );
}
