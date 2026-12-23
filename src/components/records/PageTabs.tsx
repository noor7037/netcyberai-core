import Link from 'next/link';

// Tabs carried in the address (?tab=), server-rendered so they work without scripts. A scrolling row of chips on a phone,
// the same row on a laptop (C578 money, records and reports pages). `badge` is a real count shown beside a label.
export type PageTab = { id: string; href: string; label: string; badge?: number | null };

export function PageTabs({ label, tabs, current }: { label: string; tabs: PageTab[]; current: string }) {
  return (
    <nav aria-label={label} data-page-tabs className="min-w-0">
      <ul className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {tabs.map((tab) => (
          <li key={tab.id} className="shrink-0">
            <Link
              href={tab.href}
              data-tab={tab.id}
              aria-current={tab.id === current ? 'page' : undefined}
              className={`inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal ${tab.id === current ? 'border-royal bg-royal/10 text-royal-deep' : 'border-slate/20 bg-white text-slate hover:bg-slate/5'}`}
            >
              {tab.label}
              {tab.badge ? <span className="rounded-full bg-tangerine/20 px-2 text-xs text-slate">{tab.badge}</span> : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
