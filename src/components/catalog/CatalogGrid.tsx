import Link from 'next/link';
import { Icon } from '@/components/visual/Icons';
import type { PageLink } from '@/content/page-links';

// Plain cards for the /products, /solutions and /features indexes: a name, a line, and where it stands.
export function CatalogGrid({ links }: { links: readonly (PageLink & { status?: string })[] }) {
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {links.map((l) => (
        <li key={l.href}>
          <Link href={l.href} className="flex h-full min-h-[44px] gap-4 rounded-2xl border border-slate/10 bg-white p-5 hover:border-royal focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal">
            <Icon name={l.icon} className="mt-0.5 h-6 w-6 shrink-0 text-royal" />
            <span className="min-w-0">
              <span className="block text-lg font-bold text-slate">{l.name}</span>
              <span className="mt-1 block text-sm text-slate/70">{l.blurb}</span>
              {l.status ? <span className="mt-2 block text-sm font-semibold text-emerald">{l.status}</span> : null}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
