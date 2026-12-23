import Link from 'next/link';
import type { ExamInsights, Spread } from '@/lib/exams/result-insights';
import { t, type Lang, type MessageKey } from '@/lib/i18n';

// Result insights of a published exam (C578): the real marks, as the school may see them. A class and a subject are in
// the school's own order, never best to worst; no child is named. Rendered on the server from examInsights().
const SEGMENTS = ['bg-red-800', 'bg-amber', 'bg-royal', 'bg-emerald'] as const;
const SEGMENT_KEYS: MessageKey[] = ['ex2.ins.band0', 'ex2.ins.band1', 'ex2.ins.band2', 'ex2.ins.band3'];

function SpreadBar({ spread, lang }: { spread: Spread; lang: Lang }) {
  const total = spread.reduce((a, b) => a + b, 0);
  if (!total) return <p className="text-slate/70">{t(lang, 'ex2.ins.noMarks')}</p>;
  return (
    <div>
      <div role="img" aria-label={spread.map((n, i) => `${t(lang, SEGMENT_KEYS[i])}: ${n}`).join(', ')} className="flex h-3 w-full overflow-hidden rounded-full bg-slate/10">
        {spread.map((n, i) => (n ? <div key={i} className={SEGMENTS[i]} style={{ width: `${(n / total) * 100}%` }} /> : null))}
      </div>
      <ul className="mt-1 flex flex-wrap gap-x-3 text-xs text-slate/80">
        {spread.map((n, i) => (
          <li key={i} className="whitespace-nowrap">{t(lang, SEGMENT_KEYS[i])}: <span className="font-semibold tabular-nums">{n}</span></li>
        ))}
      </ul>
    </div>
  );
}

export function ExamInsightsPanel({ insights, exam, lang }: { insights: ExamInsights; exam: { name: string }; lang: Lang }) {
  const pct = (n: number | null) => (n === null ? t(lang, 'ex2.ins.noFigure') : `${n}%`);
  return (
    <div data-exam-insights className="flex flex-col gap-4">
      <p className="text-slate/80">{t(lang, 'ex2.ins.rule', { name: exam.name })}</p>
      <div className="grid gap-4 lg:grid-cols-2">
        <section aria-labelledby="ins-classes" className="flex flex-col gap-3 rounded-lg border border-slate/10 bg-white p-4">
          <h3 id="ins-classes" className="text-base font-bold">{t(lang, 'ex2.ins.classes')}</h3>
          <p className="text-slate/70">{t(lang, 'ex2.ins.classesHow')}</p>
          <ul className="flex flex-col gap-3">
            {insights.classes.map((c) => (
              <li key={c.classId} data-insight-class={c.classId} className="flex flex-col gap-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold">{c.className}</span>
                  <span className="tabular-nums">{pct(c.average)} <span className="text-slate/70">· {t(lang, 'ex2.ins.children', { n: c.children })}</span></span>
                </div>
                <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-slate/10">
                  <div className="h-full bg-sapphire" style={{ width: `${c.average ?? 0}%` }} />
                </div>
                <SpreadBar spread={c.spread} lang={lang} />
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="ins-weak" className="flex flex-col gap-3 rounded-lg border border-slate/10 bg-white p-4">
          <h3 id="ins-weak" className="text-base font-bold">{t(lang, 'ex2.ins.weak')}</h3>
          {insights.weakChapters.length ? (
            <>
              <p className="text-slate/70">{t(lang, 'ex2.ins.weakHow', { line: insights.line ?? 0 })}</p>
              <ul data-insight-weak className="flex flex-col gap-2">
                {insights.weakChapters.map((w, i) => (
                  <li key={i} className="flex items-baseline justify-between gap-3 rounded-md border border-slate/10 p-2">
                    <span className="min-w-0"><span className="font-semibold">{w.chapter}</span> <span className="text-slate/70">· {w.className} · {w.subjectName}</span></span>
                    <span className="shrink-0 font-semibold tabular-nums">{w.percent}%</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p data-insight-weak-none className="rounded-md bg-off-white px-3 py-2">{insights.approvedPapers > 0 ? t(lang, 'ex2.ins.weakClear', { line: insights.line ?? 0 }) : t(lang, 'ex2.ins.weakNone')}</p>
          )}
        </section>
      </div>

      <section aria-labelledby="ins-grid" className="flex flex-col gap-3 rounded-lg border border-slate/10 bg-white p-4">
        <h3 id="ins-grid" className="text-base font-bold">{t(lang, 'ex2.ins.grid')}</h3>
        <p className="text-slate/70">{t(lang, 'ex2.ins.gridHow')}</p>
        <div className="overflow-x-auto">
          <table data-insight-grid className="w-full min-w-[28rem] border-collapse text-left">
            <thead>
              <tr>
                <th scope="col" className="p-2">{t(lang, 'ex2.ins.class')}</th>
                {insights.subjects.map((s) => (
                  <th key={s.subjectId} scope="col" className="p-2">{s.subjectName}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {insights.classes.map((c) => (
                <tr key={c.classId} className="border-t border-slate/10">
                  <th scope="row" className="p-2 font-semibold">{c.className}</th>
                  {insights.subjects.map((s) => {
                    const cell = insights.cells.find((x) => x.classId === c.classId && x.subjectId === s.subjectId);
                    return (
                      <td key={s.subjectId} className="p-2 align-top">
                        {cell ? (
                          <Link href={`/app/exams/papers/${cell.paperId}/insights`} className="inline-flex min-h-[44px] flex-col justify-center font-semibold text-royal-deep underline">
                            <span className="tabular-nums">{pct(cell.average)}</span>
                            <span className="text-xs font-normal text-slate/70">{t(lang, 'ex2.ins.children', { n: cell.children })}</span>
                          </Link>
                        ) : (
                          <span className="text-slate/70">{t(lang, 'ex2.ins.noPaper')}</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
