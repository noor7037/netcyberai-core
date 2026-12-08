import Link from 'next/link';

// A list of links that is a scrolling row of chips on a phone and a column on a laptop: the six sections, and the
// modules inside Rules. Server-rendered, so it works without scripts.
export type SettingsLink = { href: string; label: string; current: boolean };

export function SettingsLinks({ label, items }: { label: string; items: SettingsLink[] }) {
  return (
    <nav aria-label={label} data-settings-links className="min-w-0 lg:sticky lg:top-4">
      <ul className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-1 lg:overflow-visible lg:pb-0">
        {items.map((it) => (
          <li key={it.href} className="shrink-0 lg:shrink">
            <Link
              href={it.href}
              aria-current={it.current ? 'page' : undefined}
              className={`inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full border px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal lg:flex lg:w-full lg:rounded-md ${it.current ? 'border-royal bg-royal/10 text-royal-deep' : 'border-slate/20 bg-white text-slate hover:bg-slate/5'}`}
            >
              {it.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
