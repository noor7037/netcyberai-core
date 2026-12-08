import Link from 'next/link';

// Tabs carried in the address (?tab=), for a page that has several parts (C578). A row of chips that scrolls sideways on a
// phone and is the same row on a laptop. Server-rendered links, so it works without scripts; each link keeps the other
// parts of the address it is given. The panel under it is the page's own.
export type PageTab = { id: string; label: string; href: string; count?: number | null };

export function PageTabs({ label, tabs, current }: { label: string; tabs: PageTab[]; current: string }) {
  return (
    <nav aria-label={label} data-page-tabs className="min-w-0">
      <ul className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => (
          <li key={tab.id} className="shrink-0">
            <Link
              href={tab.href}
              data-tab={tab.id}
              aria-current={tab.id === current ? 'page' : undefined}
              className={`inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal ${tab.id === current ? 'border-royal bg-royal/10 text-royal-deep' : 'border-slate/20 bg-white text-slate hover:bg-slate/5'}`}
            >
              {tab.label}
              {tab.count !== undefined && tab.count !== null && <span className="rounded-full bg-slate/10 px-2 text-xs tabular-nums">{tab.count}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
