'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Input } from '@/components/ui/Input';
import { t } from '@/lib/i18n';
import { AUDIENCE_LABEL, HELP_CATEGORIES, HELP_TEXT, type HelpArticle, type HelpLang } from '@/content/help/articles';
import { searchHelp } from '@/content/help/search';
import { HindiNotice, LanguageSwitch, StillStuck } from './HelpParts';
import { helpHrefs, type HelpMode } from './help-routes';

// The Help Center's front page (C129): search, then the guides by topic.
// Searching works in English, Hindi and Hinglish at once.
export function HelpIndex({ lang, mode, initialQuery = '' }: { lang: HelpLang; mode: HelpMode; initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const hrefs = helpHrefs(mode);
  const searching = query.trim() !== '';
  const found = useMemo(() => searchHelp(query), [query]);

  const card = (a: HelpArticle) => (
    <li key={a.slug}>
      <Link href={hrefs.article(a.slug, lang)} className="nca-lift flex min-h-[44px] flex-col gap-1 rounded-xl border border-slate/10 bg-white p-4">
        <span className="font-semibold text-sapphire">{a.title[lang]}</span>
        <span className="line-clamp-2 text-sm text-slate/80">{a.summary[lang]}</span>
        <span className="sr-only">{AUDIENCE_LABEL[a.audience][lang]}</span>
      </Link>
    </li>
  );

  return (
    <div lang={lang} className="flex flex-col gap-5">
      {/* The page header above already says what the Help Center is. */}
      <div className="flex flex-wrap items-center justify-end gap-3">
        <LanguageSwitch lang={lang} hrefs={{ en: hrefs.index('en'), hi: hrefs.index('hi') }} />
      </div>
      <HindiNotice lang={lang} />

      <div className="flex flex-wrap items-end gap-3">
      <form role="search" onSubmit={(e) => e.preventDefault()} className="flex min-w-0 flex-1 basis-72 flex-col gap-1">
        <Input id="help-search" type="search" label={HELP_TEXT.search[lang]} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={HELP_TEXT.searchHint[lang]} maxLength={80} autoComplete="off" />
        <p aria-live="polite" className="text-sm text-slate/70">
          {searching ? `${found.length} ${(found.length === 1 ? HELP_TEXT.resultOne : HELP_TEXT.results)[lang]}` : ''}
        </p>
      </form>
      <div className="flex flex-wrap gap-2 pb-6">
        <Link href={hrefs.ticket} data-help-raise className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-sapphire px-4 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal">
          {HELP_TEXT.raise[lang]}
        </Link>
        {mode === 'app' && (
          <Link href="/app/help/ticket" data-help-mine className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate/20 bg-white px-4 text-sm font-semibold text-slate focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal">
            {t(lang, 'c578i.help.mine')}
          </Link>
        )}
      </div>
      </div>

      {searching ? (
        found.length > 0 ? (
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{found.map(card)}</ul>
        ) : (
          <div role="status" className="rounded-xl border border-slate/10 bg-white p-5">
            <p className="font-semibold text-slate">{HELP_TEXT.noResults[lang]}</p>
            <p className="text-sm text-slate">{HELP_TEXT.noResultsDo[lang]}</p>
          </div>
        )
      ) : (
        HELP_CATEGORIES.map((c) => (
          <section key={c.id} aria-labelledby={`help-cat-${c.id}`} className="flex flex-col gap-3">
            <h2 id={`help-cat-${c.id}`} className="text-lg font-bold text-slate">
              {c.label[lang]}
            </h2>
            <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{found.filter((a) => a.category === c.id).map(card)}</ul>
          </section>
        ))
      )}

      <StillStuck lang={lang} ticketHref={hrefs.ticket} />
    </div>
  );
}
