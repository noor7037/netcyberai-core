import Link from 'next/link';

// The short strip at the top of the Staff hub (C578): the counts that matter today, each a link to the tab that
// explains it. A count the data cannot honestly give (staff presence is off, so nobody is "in") says so in words
// instead of a number.
export type SummaryTile = { id: string; label: string; value: number | null; note?: string; href: string; edge: string };

export function StaffSummary({ label, tiles }: { label: string; tiles: SummaryTile[] }) {
  return (
    <ul aria-label={label} data-staff-summary className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {tiles.map((x) => (
        <li key={x.id}>
          <Link
            href={x.href}
            data-staff-summary-tile={x.id}
            className={`flex h-full min-h-[84px] flex-col justify-between gap-1 rounded-xl border border-l-4 border-slate/10 bg-white p-3 shadow-sm hover:bg-slate/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal ${x.edge}`}
          >
            {x.value === null ? <span className="text-sm font-semibold text-slate/70">{x.note}</span> : <span className="text-3xl font-extrabold tabular-nums text-slate">{x.value}</span>}
            <span className="text-sm font-semibold text-slate">{x.label}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
