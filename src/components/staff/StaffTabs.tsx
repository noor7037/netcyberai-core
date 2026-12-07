import Link from 'next/link';

// The tabs of the Staff hub and of a person's page (C578): links carried in the address (?tab=), so a tab can be
// bookmarked and works without scripts. A scrolling row of chips on a phone; the same row on a laptop. Each tab can
// carry a count (the leave requests waiting).
export type StaffTabItem = { id: string; label: string; href: string; count?: number | null };

export function StaffTabs({ label, items, current }: { label: string; items: StaffTabItem[]; current: string }) {
  return (
    <nav aria-label={label} data-staff-tabs className="min-w-0">
      <ul className="flex gap-2 overflow-x-auto pb-1">
        {items.map((it) => (
          <li key={it.id} className="shrink-0">
            <Link
              href={it.href}
              data-staff-tab={it.id}
              aria-current={it.id === current ? 'page' : undefined}
              className={`inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal ${it.id === current ? 'border-royal bg-royal/10 text-royal-deep' : 'border-slate/20 bg-white text-slate hover:bg-slate/5'}`}
            >
              {it.label}
              {it.count ? <span className="inline-flex min-w-[1.5rem] items-center justify-center rounded-full bg-amber/20 px-1.5 text-xs font-bold text-amber-text">{it.count}</span> : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
