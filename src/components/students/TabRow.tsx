import Link from 'next/link';

// A row of tabs carried in the address (?tab=): a scrolling row of chips on a phone, the same row on a laptop. Each tab is a
// link, so the page works without scripts and the back button keeps the tab (C578). No hooks: it renders on the server and
// in the browser alike. `count` is a real figure for the tab, when it has one.
export type TabRowItem = { id: string; label: string; href: string; count?: number | null };

// `onSelect`: the page keeps the tab itself (no new request): the link still carries the address, so it opens in a new tab.
export function TabRow({ label, items, current, onSelect }: { label: string; items: TabRowItem[]; current: string; onSelect?: (id: string) => void }) {
  return (
    <nav aria-label={label} data-tab-row className="min-w-0">
      <ul className="flex gap-2 overflow-x-auto pb-1">
        {items.map((it) => {
          const on = it.id === current;
          return (
            <li key={it.id} className="shrink-0">
              <Link
                href={it.href}
                scroll={false}
                onClick={onSelect ? (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); onSelect(it.id); } : undefined}
                data-tab={it.id}
                aria-current={on ? 'page' : undefined}
                className={`inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal ${on ? 'border-royal bg-royal/10 text-royal-deep' : 'border-slate/20 bg-white text-slate hover:bg-slate/5'}`}
              >
                {it.label}
                {typeof it.count === 'number' && <span className="rounded-full bg-slate/10 px-2 text-xs font-bold tabular-nums text-slate">{it.count}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
