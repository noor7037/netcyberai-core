import Link from 'next/link';

// A row of tabs carried in the address (?tab=), drawn on the server: each tab is a link, the first has no ?tab=. Other
// parts of the address are kept. Scrolls sideways inside its own row on a phone, never the page (C578).
export type TabLink = { id: string; label: string; count?: number };

const BASE = 'inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal';

export function TabLinks({ path, tabs, active, label, keep = {} }: { path: string; tabs: TabLink[]; active: string; label: string; keep?: Record<string, string | undefined> }) {
  const href = (id: string) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(keep)) if (v) q.set(k, v);
    if (id !== tabs[0]?.id) q.set('tab', id);
    const s = q.toString();
    return s ? `${path}?${s}` : path;
  };
  return (
    <nav aria-label={label} data-tab-links className="flex gap-2 overflow-x-auto pb-1">
      {tabs.map((x) => (
        <Link key={x.id} href={href(x.id)} replace scroll={false} aria-current={x.id === active ? 'page' : undefined} data-tab-link={x.id} className={`${BASE} ${x.id === active ? 'border-sapphire bg-sapphire text-white' : 'border-slate/20 bg-white text-slate'}`}>
          {x.label}
          {typeof x.count === 'number' && x.count > 0 && <span className={`rounded-full px-2 text-xs font-bold ${x.id === active ? 'bg-white/20 text-white' : 'bg-slate/10 text-slate'}`}>{x.count}</span>}
        </Link>
      ))}
    </nav>
  );
}
