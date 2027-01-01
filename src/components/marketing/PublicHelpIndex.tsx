'use client';

import Link from 'next/link';
import { useState } from 'react';

// The public guides by topic, with a search that runs on the page. It is given only what it draws: the steps stay on the
// guide's own page, so this list is light on a phone.
export interface PublicHelpItem {
  slug: string;
  title: string;
  summary: string;
  // The Hindi title and the extra words people search with.
  words: string;
}

const plain = (s: string) => s.toLowerCase().normalize('NFC').replace(/[़‌‍]/g, '');

export function PublicHelpIndex({ groups }: { groups: { id: string; title: string; items: PublicHelpItem[] }[] }) {
  const [query, setQuery] = useState('');
  const words = plain(query).split(/\s+/).filter(Boolean);
  const match = (i: PublicHelpItem) => words.every((w) => plain(`${i.title} ${i.summary} ${i.words}`).includes(w));
  const shown = groups.map((g) => ({ ...g, items: g.items.filter(match) })).filter((g) => g.items.length > 0);
  const count = shown.reduce((n, g) => n + g.items.length, 0);
  return (
    <div>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="max-w-xl">
        <label htmlFor="help-search" className="font-semibold text-slate">
          Search the guides
        </label>
        <input
          id="help-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="fee receipt, TC, हाज़िरी"
          maxLength={80}
          autoComplete="off"
          className="mt-2 min-h-[48px] w-full rounded-xl border border-slate/30 bg-white px-4 text-base text-slate focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal"
        />
        <p aria-live="polite" className="mt-2 min-h-[1.5rem] text-sm text-slate/70">
          {words.length ? (count ? `${count} ${count === 1 ? 'guide' : 'guides'} found` : 'No guide matches. Try a shorter word.') : ''}
        </p>
      </form>
      <div className="mt-6 space-y-8 sm:space-y-12">
        {shown.map((g) => (
          <section key={g.id} aria-labelledby={`help-${g.id}`}>
            <h2 id={`help-${g.id}`} className="text-2xl font-extrabold tracking-tight text-slate">
              {g.title}
            </h2>
            <ul className="mt-4 grid grid-cols-1 gap-x-10 md:grid-cols-2">
              {g.items.map((i) => (
                <li key={i.slug} className="border-t border-slate/10">
                  <Link href={`/help/${i.slug}`} className="block min-h-[44px] py-2.5 sm:py-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal">
                    <span className="block font-bold text-royal">{i.title}</span>
                    <span className="mt-1 hidden text-sm text-slate/70 sm:block">{i.summary}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
