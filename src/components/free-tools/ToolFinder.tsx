'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { Icon } from '@/components/visual/Icons';

export interface Findable {
  slug: string;
  text: string; // everything the tool can be found by, in lower case
  card: ReactNode;
}

const words = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean);

// The search box over the tools. Every tool is on the page already; typing only chooses which to show, and what is
// typed stays here. With nothing typed, the page is the grouped list (children).
export function ToolFinder({ tools, children }: { tools: Findable[]; children: ReactNode }) {
  const [q, setQ] = useState('');
  const found = useMemo(() => {
    const ws = words(q);
    return ws.length ? tools.filter((t) => ws.every((w) => t.text.includes(w))) : null;
  }, [q, tools]);
  return (
    <div className="flex flex-col gap-8">
      <form role="search" className="relative max-w-xl" onSubmit={(e) => e.preventDefault()}>
        <label htmlFor="tool-search" className="mb-2 block text-sm font-bold text-slate">
          What do you need to make?
        </label>
        <div className="relative">
          <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate/70" />
          <input
            id="tool-search"
            type="search"
            autoComplete="off"
            enterKeyHint="search"
            placeholder="TC, salary slip, fee reminder…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="min-h-[52px] w-full rounded-xl border border-slate/25 bg-white pl-12 pr-4 text-base text-slate placeholder:text-slate/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sapphire"
          />
        </div>
      </form>
      <p role="status" className="sr-only">
        {found ? `${found.length} ${found.length === 1 ? 'tool' : 'tools'} found` : ''}
      </p>
      {found ? (
        found.length ? (
          <ul aria-label="Tools found" className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {found.map((t) => (
              <li key={t.slug}>{t.card}</li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-start gap-2 text-slate">
            <p>No tool here matches “{q.trim()}”. Try one word, such as fee, marks or certificate.</p>
            <button type="button" className="inline-flex min-h-[44px] items-center font-semibold text-royal-deep underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal" onClick={() => setQ('')}>
              Show every tool
            </button>
          </div>
        )
      ) : (
        children
      )}
    </div>
  );
}
