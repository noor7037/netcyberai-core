'use client';

import { useMemo, useState } from 'react';
import { Icon } from '@/components/visual/Icons';
import type { BlogLanguage, BlogTopicId } from '@/content/contract';
import { PostCard, type PostCardData } from './PostCard';

export interface BrowserTopic {
  id: BlogTopicId;
  title: string;
  lead: string;
  cards: PostCardData[];
}

// How many of a topic's posts stand open before "Show all". The rest stay on the page, so a search engine and a reader
// without scripts' "Find in page" still meet every link.
const OPEN = 6;
// On a phone, where each card fills the width, three.
const OPEN_PHONE = 3;

const chip = (on: boolean) =>
  `inline-flex min-h-[44px] items-center rounded-full border px-4 text-base font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal ${on ? 'border-sapphire bg-sapphire text-white' : 'border-slate/20 bg-white text-slate hover:border-sapphire/50'}`;

const LANGUAGES: { id: 'all' | BlogLanguage; label: string }[] = [
  { id: 'all', label: 'All languages' },
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिंदी' },
];

export function BlogBrowser({ topics }: { topics: BrowserTopic[] }) {
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState<'all' | BlogTopicId>('all');
  const [language, setLanguage] = useState<'all' | BlogLanguage>('all');
  const [opened, setOpened] = useState<readonly BlogTopicId[]>([]);

  // The language buttons appear with the first Hindi guide: before that they could only lead to an empty list.
  const bilingual = useMemo(() => new Set(topics.flatMap((t) => t.cards.map((c) => c.language))).size > 1, [topics]);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const filtering = words.length > 0 || topic !== 'all' || language !== 'all';
  const shown = topics
    .filter((t) => topic === 'all' || t.id === topic)
    .map((t) => ({ ...t, cards: t.cards.filter((c) => (language === 'all' || c.language === language) && words.every((w) => c.words.includes(w))) }))
    .filter((t) => t.cards.length > 0);
  const count = shown.reduce((n, t) => n + t.cards.length, 0);

  function clear() {
    setQuery('');
    setTopic('all');
    setLanguage('all');
  }

  return (
    <div className="flex flex-col gap-12">
      <div role="search" className="flex flex-col gap-4">
        <div className="relative max-w-xl">
          <label htmlFor="blog-search" className="sr-only">
            Search the guides
          </label>
          <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate/70" />
          <input
            id="blog-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search, for example attendance or TC"
            className="min-h-[52px] w-full rounded-xl border border-slate/30 bg-white pl-12 pr-4 text-base text-slate placeholder:text-slate/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal"
          />
        </div>
        <div role="group" aria-label="Topic" className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={topic === 'all'} onClick={() => setTopic('all')} className={chip(topic === 'all')}>
            All topics
          </button>
          {topics.map((t) => (
            <button key={t.id} type="button" aria-pressed={topic === t.id} onClick={() => setTopic(t.id)} className={chip(topic === t.id)}>
              {t.title}
            </button>
          ))}
        </div>
        {bilingual && (
          <div role="group" aria-label="Language" className="flex flex-wrap gap-2">
            {LANGUAGES.map((l) => (
              <button key={l.id} type="button" lang={l.id === 'hi' ? 'hi' : undefined} aria-pressed={language === l.id} onClick={() => setLanguage(l.id)} className={chip(language === l.id)}>
                {l.label}
              </button>
            ))}
          </div>
        )}
        <p role="status" className={filtering ? 'text-base text-slate' : 'sr-only'}>
          {filtering ? `${count} ${count === 1 ? 'guide' : 'guides'} found` : ''}
        </p>
      </div>

      {shown.map((t) => {
        const all = filtering || opened.includes(t.id) || t.cards.length <= OPEN_PHONE;
        return (
          <section key={t.id} id={`topic-${t.id}`} aria-labelledby={`topic-${t.id}-title`} className="flex scroll-mt-24 flex-col gap-5">
            <div className="flex flex-col gap-1">
              <h2 id={`topic-${t.id}-title`} className="text-2xl font-bold tracking-tight text-sapphire">
                {t.title}
              </h2>
              <p className="text-base text-slate/80">{t.lead}</p>
            </div>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {t.cards.map((c, i) => (
                <li key={c.slug} className={all || i < OPEN_PHONE ? '' : i < OPEN ? 'hidden sm:block' : 'hidden'}>
                  <PostCard card={c} />
                </li>
              ))}
            </ul>
            {!all && (
              <button type="button" onClick={() => setOpened([...opened, t.id])} className={`w-fit ${chip(false)} ${t.cards.length <= OPEN ? 'sm:hidden' : ''}`}>
                Show all {t.cards.length} guides on {t.title}
              </button>
            )}
          </section>
        );
      })}

      {count === 0 && (
        <div className="flex flex-col items-start gap-3 rounded-2xl border border-slate/15 bg-white p-6">
          <p className="text-lg font-semibold text-slate">No guide matches that yet.</p>
          <p className="text-base text-slate/80">Try one plain word, such as fees, TC or UDISE.</p>
          <button type="button" onClick={clear} className={chip(false)}>
            Show every guide
          </button>
        </div>
      )}
    </div>
  );
}
