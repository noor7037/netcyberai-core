import Link from 'next/link';
import type { ConsoleTab } from '@/components/control/console/Console';
import { TONE_SOFT, TONE_TEXT } from '@/components/control/console/Console';

// The second row of a console page's tabs (C576): pill links under the main tabs, each with its own address
// (?tab=…&sub=…). The first one has no `sub`. Same rule as ConsoleTabs: links, not buttons, so a view opens on the server.
export function SubTabLinks({ subs, active, base, tab, label, keep }: { subs: readonly ConsoleTab[]; active: string; base: string; tab: string; label: string; keep?: Record<string, string> }) {
  if (subs.length < 2) return null;
  return (
    <nav aria-label={label} data-console-subtabs className="-mx-1 overflow-x-auto">
      <ul className="flex min-w-max gap-2 px-1">
        {subs.map((s, i) => {
          const on = s.id === active;
          const query = new URLSearchParams({ ...(keep ?? {}), ...(tab ? { tab } : {}), ...(i === 0 ? {} : { sub: s.id }) }).toString();
          return (
            <li key={s.id}>
              <Link
                href={query ? `${base}?${query}` : base}
                aria-current={on ? 'page' : undefined}
                data-console-sub={s.id}
                className={`flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-royal ${on ? 'border-royal bg-royal/10 text-slate' : 'border-slate/20 text-slate/80 hover:bg-royal/5'}`}
              >
                {s.label}
                {s.count !== undefined && s.count > 0 && <span className={`rounded-full px-2 text-xs font-bold tabular-nums ${s.tone ? `${TONE_SOFT[s.tone]} ${TONE_TEXT[s.tone]}` : 'bg-slate/10 text-slate'}`}>{s.count}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
