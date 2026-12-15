import Link from 'next/link';
import { Icon } from '@/components/visual/Icons';
import { t, type Lang } from '@/lib/i18n';
import type { SummarySection } from '@/lib/summary/words';

// The evening summary on the page (C626): the same sections the email carries, one list each. Counts and class labels only.
export function EveningSummaryView({ sections, lang, failed }: { sections: SummarySection[]; lang: Lang; failed: number }) {
  return (
    <div lang={lang} className="flex flex-col gap-5">
      {failed > 0 && (
        <p role="status" className="rounded-md bg-tangerine/10 px-3 py-2 text-sm text-slate">
          {t(lang, 'summary.incomplete')}
        </p>
      )}
      {sections.length === 0 && (
        <p role="status" data-summary-empty className="rounded-2xl border border-dashed border-slate/20 bg-white p-5 text-base font-bold text-slate">
          {t(lang, 'summary.empty')}
        </p>
      )}
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        {sections.map((s) => (
          <section key={s.id} aria-labelledby={`summary-${s.id}`} data-summary-section={s.id} className="flex flex-col gap-2">
            <h2 id={`summary-${s.id}`} className="text-lg font-extrabold text-slate">{s.title}</h2>
            <ul className="flex flex-col divide-y divide-slate/10 rounded-2xl border border-slate/10 bg-white shadow-sm">
              {s.lines.map((l, i) => (
                <li key={i} className="px-3">
                  {l.href ? (
                    <Link href={l.href} className="flex min-h-[44px] items-center justify-between gap-3 py-2 text-sm font-semibold text-slate hover:text-sapphire focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal md:text-base">
                      <span className="min-w-0 flex-1">{l.text}</span>
                      <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-slate/70" aria-hidden="true" />
                    </Link>
                  ) : (
                    <p className="flex min-h-[44px] items-center py-2 text-sm font-semibold text-slate md:text-base">{l.text}</p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
