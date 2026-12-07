import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import { t, type Lang } from '@/lib/i18n';
import { SettingsSearch, type SearchItem } from './SettingsSearch';
import { sectionAbout, sectionHref, sectionName, type SectionStatus } from './sections';

// The settings home (C578): a search box, one line of what is not set up yet, and six cards, each with its real state.
const BADGE = { ok: 'success', attn: 'warning', off: 'neutral' } as const;

export function SettingsHome({ lang, statuses, items }: { lang: Lang; statuses: SectionStatus[]; items: SearchItem[] }) {
  const gaps = statuses.filter((s) => s.gap);
  return (
    <div lang={lang} data-settings-home className="flex flex-col gap-4">
      <SettingsSearch items={items} />
      <section aria-labelledby="settings-gaps" data-settings-gaps className={`flex flex-col gap-2 rounded-xl px-3 py-3 ${gaps.length > 0 ? 'bg-tangerine/10' : 'bg-emerald/10'}`}>
        <h2 id="settings-gaps" className="text-sm font-bold text-slate">
          {gaps.length > 0 ? t(lang, 'sethome.gaps.title') : t(lang, 'sethome.gaps.none')}
        </h2>
        {gaps.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {gaps.map((s) => (
              <li key={s.id}>
                <Link href={sectionHref(s.id)} className="inline-flex min-h-[44px] items-center rounded-full border border-slate/20 bg-white px-4 text-sm font-semibold text-slate focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal">
                  {t(lang, s.gap!)}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {statuses.map((s) => (
          <li key={s.id}>
            <Link href={sectionHref(s.id)} data-settings-card={s.id} data-state={s.state} className="flex h-full min-h-[44px] flex-col gap-2 rounded-2xl border border-slate/10 bg-white p-4 shadow-sm hover:bg-slate/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal md:p-5">
              <span className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-lg font-bold text-slate">{t(lang, sectionName(s.id))}</span>
                <Badge variant={BADGE[s.state]}>{t(lang, `sethome.state.${s.state}`)}</Badge>
              </span>
              <span className="text-sm text-slate/80">{t(lang, sectionAbout(s.id))}</span>
              <span className="text-sm font-semibold text-slate">{t(lang, s.detail.key, s.detail.params)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
