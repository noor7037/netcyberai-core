'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';

// Finds a setting by its label or its module's name, over the labels the page already carries (C578): no request.
// A hit links to its section, and to its module inside Rules.
export type SearchItem = { label: string; where: string; href: string };
const LIMIT = 12;

export function SettingsSearch({ items }: { items: SearchItem[] }) {
  const { t } = useT();
  const [q, setQ] = useState('');
  const needle = q.trim().toLowerCase();
  const hits = needle === '' ? [] : items.filter((i) => i.label.toLowerCase().includes(needle) || i.where.toLowerCase().includes(needle));
  return (
    <div data-settings-search className="flex flex-col gap-2">
      <label htmlFor="settings-find" className="text-sm font-semibold text-slate">
        {t('sethome.search.label')}
      </label>
      <input id="settings-find" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('sethome.search.placeholder')} autoComplete="off" className="min-h-[44px] w-full rounded-md border border-slate/30 bg-white px-3 text-base text-slate focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal" />
      <div aria-live="polite">
        {needle !== '' && hits.length === 0 && <p className="text-sm text-slate">{t('sethome.search.none', { q: q.trim() })}</p>}
        {hits.length > 0 && (
          <ul data-search-results className="flex flex-col divide-y divide-slate/10 rounded-xl border border-slate/10 bg-white">
            {hits.slice(0, LIMIT).map((h) => (
              <li key={h.href + h.label}>
                <Link href={h.href} className="flex min-h-[44px] flex-wrap items-center justify-between gap-x-3 px-3 py-2 text-sm text-slate hover:bg-slate/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-royal">
                  <span className="font-semibold">{h.label}</span>
                  <span className="text-slate/80">{h.where}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {hits.length > LIMIT && <p className="mt-1 text-sm text-slate/80">{t('sethome.search.more', { count: hits.length - LIMIT })}</p>}
      </div>
    </div>
  );
}
