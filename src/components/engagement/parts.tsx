import Link from 'next/link';
import type { ReactNode } from 'react';

// The two parts every Parent engagement page shares (C578 school f): the row of tabs (links, so the tab is in the
// address and the page works without scripts) and the strip of numbers that matter, each a link to the tab that
// explains it. Server-rendered; a number with nothing behind it says so (value null), never a made-up zero.

export type TabLink = { id: string; label: string; href: string; count?: number | null };

export function TabLinks({ label, tabs, current }: { label: string; tabs: TabLink[]; current: string }) {
  return (
    <nav aria-label={label} data-engagement-tabs className="min-w-0">
      <ul className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => (
          <li key={tab.id} className="shrink-0">
            <Link
              href={tab.href}
              data-engagement-tab={tab.id}
              aria-current={tab.id === current ? 'page' : undefined}
              className={`inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal ${tab.id === current ? 'border-royal bg-royal/10 text-royal-deep' : 'border-slate/20 bg-white text-slate hover:bg-slate/5'}`}
            >
              {tab.label}
              {tab.count !== undefined && tab.count !== null && tab.count > 0 && <span className="rounded-full bg-slate/10 px-2 text-xs font-bold tabular-nums">{tab.count}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export type StripItem = { id: string; label: string; value: number | string | null; href: string; note?: string; attention?: boolean };

export function SummaryStrip({ label, items, noData }: { label: string; items: StripItem[]; noData: string }) {
  return (
    <ul aria-label={label} data-engagement-strip className="grid grid-cols-2 gap-2 lg:grid-cols-4">
      {items.map((it) => (
        <li key={it.id} className="min-w-0">
          <Link
            href={it.href}
            data-strip-item={it.id}
            className="flex h-full min-h-[44px] flex-col gap-0.5 rounded-2xl border border-slate/10 bg-white p-3 shadow-sm hover:bg-slate/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal"
          >
            <span className={`text-2xl font-extrabold tabular-nums tracking-tight ${it.attention ? 'text-red-800' : 'text-slate'}`}>{it.value === null ? '—' : it.value}</span>
            <span className="text-sm font-medium text-slate/80">{it.label}</span>
            <span className="text-xs text-slate/70">{it.value === null ? noData : (it.note ?? '')}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

// A list's own header: its title and count on the left, the one clear "Create …" button on the right.
export function ListHeader({ title, count, action, children }: { title: string; count?: ReactNode; action?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
        <h2 className="text-base font-bold text-slate">{title}</h2>
        {count !== undefined && <span className="text-sm text-slate/70">{count}</span>}
        {children}
      </div>
      {action}
    </div>
  );
}
