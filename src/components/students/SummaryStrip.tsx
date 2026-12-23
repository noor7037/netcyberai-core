import Link from 'next/link';
import type { ReactNode } from 'react';

// The short strip of real counts at the top of a hub page (C578): each a number that matters, with its words, linking to the
// part of the page that explains it. A count that cannot be known says so (`value` null shows a dash and `note`), never a
// made-up zero. A tile with `onClick` is a button (a filter of the list under it), with `href` a link, with neither a plain box.
export type StripItem = { id: string; label: string; value: number | null; display?: string; note?: string; href?: string; onClick?: () => void; pressed?: boolean; attention?: boolean };

const BOX = 'flex min-h-[72px] min-w-0 flex-col justify-center gap-0.5 rounded-xl border bg-white px-3 py-2 text-left';
const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal';

export function SummaryStrip({ label, items }: { label: string; items: StripItem[] }) {
  return (
    <ul aria-label={label} data-summary-strip className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
      {items.map((it) => {
        const body: ReactNode = (
          <>
            <span data-strip-value className="text-2xl font-extrabold tabular-nums text-slate">{it.display ?? (it.value === null ? '—' : it.value.toLocaleString('en-IN'))}</span>
            <span className="text-sm font-medium text-slate">{it.label}</span>
            {it.note && <span className="text-xs text-slate/70">{it.note}</span>}
          </>
        );
        const tone = `${it.pressed ? 'border-royal bg-royal/10' : it.attention ? 'border-amber/60' : 'border-slate/10'}`;
        return (
          <li key={it.id} data-strip={it.id} className="min-w-0">
            {it.href ? (
              <Link href={it.href} className={`${BOX} ${tone} hover:bg-off-white ${FOCUS}`}>{body}</Link>
            ) : it.onClick ? (
              <button type="button" aria-pressed={it.pressed} onClick={it.onClick} className={`${BOX} ${tone} w-full hover:bg-off-white ${FOCUS}`}>{body}</button>
            ) : (
              <div className={`${BOX} ${tone}`}>{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
