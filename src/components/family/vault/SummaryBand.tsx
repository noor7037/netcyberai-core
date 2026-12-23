import type { Words } from '@/lib/family/fill';
import type { VaultChildData } from './stats';
import { overview } from './stats';

// One row per child: the questions asked, the files and the days active, as big numbers across the full width.
export function SummaryBand({ w, kids, today }: { w: Words; kids: VaultChildData[]; today: string }) {
  return (
    <section aria-label={w['fam.vault.title']} className="w-full bg-white" data-vault-summary>
      <div className="mx-auto grid w-full max-w-5xl gap-0 divide-y divide-slate/10 px-4 lg:grid-cols-2 lg:divide-x lg:divide-y-0 lg:px-0">
        {kids.map((c) => {
          const o = overview([c], today);
          return (
            <div key={c.childId} className="flex flex-col gap-2 py-4 lg:px-4" data-vault-summary-child>
              <h2 className="text-base font-extrabold text-slate">{c.firstName}</h2>
              <dl className="grid grid-cols-3 gap-2">
                {[
                  [w['fam.vault.stat.questions'], o.questions],
                  [w['fam.vault.stat.files'], o.files],
                  [w['fam.vault.stat.days'], o.daysActive],
                ].map(([label, n]) => (
                  <div key={String(label)} className="flex flex-col">
                    <dd className="order-1 text-3xl font-extrabold leading-none text-slate tabular-nums">{n}</dd>
                    <dt className="order-2 mt-1 text-xs font-semibold text-slate/80">{label}</dt>
                  </div>
                ))}
              </dl>
            </div>
          );
        })}
      </div>
    </section>
  );
}
