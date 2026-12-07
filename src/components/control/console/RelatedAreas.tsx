'use client';

import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import { relatedAreaOf } from '@/lib/nav/control-related';

export type RelatedItem = { id: string; href: string; label: string; why: string };

// The "Go next" strip at the foot of every Control page (C577): the few places a decision usually leads to, each a deep link to
// the tab that answers the next question. The server layout passes the words for every area; this picks the one for the path.
// Not on the dashboard, which already links everywhere.
export function RelatedAreas({ sets, title, label }: { sets: Record<string, readonly RelatedItem[]>; title: string; label: string }) {
  const pathname = usePathname() ?? '';
  const params = useParams<{ schoolId?: string }>();
  const area = relatedAreaOf(pathname);
  const items = area ? sets[area] : undefined;
  if (!area || !items || items.length === 0) return null;
  const schoolId = typeof params?.schoolId === 'string' ? params.schoolId : '';
  return (
    <nav aria-label={label} data-related-areas={area} className="mx-auto mt-8 w-full max-w-screen-2xl px-4 pb-8 sm:px-6">
      <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate/80">{title}</h2>
      <ul className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))' }}>
        {items.map((it) => (
          <li key={it.id}>
            <Link href={it.href.replace('{id}', encodeURIComponent(schoolId))} data-related={it.id} className="flex h-full min-h-[44px] flex-col justify-center gap-0.5 rounded-xl border border-slate/15 bg-white px-4 py-2 hover:bg-royal/5 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-royal">
              <span className="text-sm font-semibold text-royal">{it.label} <span aria-hidden="true">&rarr;</span></span>
              <span className="text-xs text-slate/80">{it.why}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
