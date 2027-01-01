import Link from 'next/link';
import { Icon } from '@/components/visual/Icons';
import { toolPicture, type FreeTool } from '@/content/free-tools';

// One free tool with a still picture of what it makes and how much there is to fill. The picture is the tool's own
// PDF, made from its example and saved small in public/tool-pictures, so a page of them stays light.
export function ToolCard({ t, row = false, eager = false }: { t: FreeTool; row?: boolean; eager?: boolean }) {
  return (
    <Link
      href={`/free-tools/${t.slug}`}
      className={`group flex h-full gap-4 rounded-2xl border border-slate/10 bg-white p-3 transition-shadow hover:border-slate/25 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal motion-reduce:transition-none ${row ? 'flex-row items-center' : 'flex-row items-center sm:flex-col sm:items-stretch sm:gap-3'}`}
    >
      <span className={`block shrink-0 overflow-hidden rounded-xl bg-off-white ${row ? 'w-28 sm:w-36' : 'w-28 sm:w-full'}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a small static file, already at its final size */}
        <img src={toolPicture(t.slug)} alt="" width={480} height={360} loading={eager ? 'eager' : 'lazy'} decoding="async" className="block h-auto w-full" />
      </span>
      <span className={`flex min-w-0 flex-1 flex-col gap-1 ${row ? '' : 'sm:px-1 sm:pb-1'}`}>
        <b className="block text-base font-bold leading-snug text-slate group-hover:text-royal-deep">{t.name}</b>
        <span className="block text-sm text-slate/80">{t.menuBlurb}</span>
        <span className="mt-auto inline-flex items-center gap-1.5 pt-1 text-sm font-semibold text-slate">
          <Icon name="homework" className="h-4 w-4 shrink-0 text-royal-deep" /> {t.needs}
        </span>
      </span>
    </Link>
  );
}
