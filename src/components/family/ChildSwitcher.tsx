'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Words } from '@/lib/family/fill';
import { familyApi } from './client';

// One tap to switch child (M1-2, C248): many families share one phone. First names only. `big` (C643): the home page
// asking who is learning, each name a full-width button.
// `news` (C685): what is new from school for each child, said on the name. Kept from when the screen opened, since looking
// at one child's school page marks the whole school as seen; a child's line goes once that child is opened.
export function ChildSwitcher({ w, children, activeId, big = false, news }: { w: Words; children: { childId: string; firstName: string }[]; activeId: string | null; big?: boolean; news?: Record<string, string> }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [fresh, setFresh] = useState(news ?? {});
  if (children.length < 2) return null;
  return (
    <nav aria-label={w['fam.home.whoIsLearning']} className={big ? 'flex flex-col gap-3' : '-mx-1 flex gap-2 overflow-x-auto px-1 pb-1'}>
      {children.map((c) => {
        const active = c.childId === activeId;
        return (
          <button
            key={c.childId}
            type="button"
            aria-pressed={active}
            disabled={busy !== null}
            onClick={async () => {
              if (active) return;
              setBusy(c.childId);
              await familyApi('/api/family/child', 'POST', { childId: c.childId });
              setBusy(null);
              setFresh(({ [c.childId]: _opened, ...rest }) => rest);
              router.refresh();
            }}
            className={`fam-press flex shrink-0 items-center gap-2 rounded-full font-bold ${big ? 'min-h-[64px] w-full py-2 pl-2 pr-6 text-xl' : 'min-h-[44px] py-1 pl-1 pr-4 text-base'} ${
              active ? 'bg-white text-ink shadow-lg' : 'bg-ink text-white ring-1 ring-white/40 hover:bg-ink/90'
            }`}
          >
            <span aria-hidden="true" className={`flex items-center justify-center rounded-full ${big ? 'h-12 w-12 text-lg' : 'h-9 w-9 text-sm'} ${active ? 'bg-saffron text-ink' : 'bg-ink text-white'}`}>
              {c.firstName.slice(0, 1).toUpperCase()}
            </span>
            {c.firstName}
            {!active && fresh[c.childId] && (
              <span data-child-news={c.childId} className="text-sm font-semibold">
                {fresh[c.childId]}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
