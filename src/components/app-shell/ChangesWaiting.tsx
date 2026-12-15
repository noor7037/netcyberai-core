'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useWords } from './Words';

// C623: changes waiting for this person to check and make live, from the in-app assistant or a connected one (Claude,
// ChatGPT). Shown in the top bar on every screen, only when there are some; it opens the list on Ask, where each one
// has its preview, Go live and, once live, Undo. Counted again on each new screen and when the tab comes back.
export function ChangesWaiting() {
  const { tCount, lang } = useWords();
  const pathname = usePathname() ?? '';
  const [n, setN] = useState(0);

  useEffect(() => {
    let live = true;
    const count = () =>
      fetch('/api/app/agent/requests?waiting=1')
        .then((r) => (r.ok ? r.json() : { waiting: 0 }))
        .then((x) => live && setN(Number(x.waiting) || 0))
        .catch(() => {});
    void count();
    const onFocus = () => document.visibilityState === 'visible' && void count();
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      live = false;
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [pathname]);

  if (n < 1) return null;
  return (
    <Link
      href="/app/ask#changes"
      lang={lang}
      data-changes-waiting={n}
      className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-md border border-tangerine/60 bg-tangerine/10 px-3 text-sm font-semibold text-slate hover:bg-tangerine/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal"
    >
      <span aria-hidden="true" className="h-2 w-2 rounded-full bg-tangerine" />
      {tCount('shell.changesWaiting', n)}
    </Link>
  );
}
