'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { errorMessage, explainError } from '@/lib/errors/catalogue';
import { LANG_NAME, LANGS, type Lang } from '@/lib/i18n/lang';

// The language the app is shown in, chosen on the account page as well as in the header (C578). It saves through the
// same route as the header's switch (/api/auth/language), on the person's own account, and redraws the page.
export function AccountLanguage({ lang, title, lead, saved }: { lang: Lang; title: string; lead: string; saved: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<Lang | null>(null);
  const [said, setSaid] = useState('');
  const [problem, setProblem] = useState('');
  const choose = async (next: Lang) => {
    if (next === lang || busy) return;
    setBusy(next);
    setSaid('');
    setProblem('');
    try {
      const post = () => fetch('/api/auth/language', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lang: next }) });
      let res = await post();
      if (res.status === 401) {
        const renewed = await fetch('/api/auth/refresh', { method: 'POST' }).catch(() => null);
        if (renewed?.ok) res = await post();
      }
      if (!res.ok) return setProblem(explainError(await res.json().catch(() => null), errorMessage('not_saved', {}, lang), lang, res.status));
      setSaid(saved.replace('{language}', LANG_NAME[next]));
      router.refresh();
    } catch {
      setProblem(errorMessage('not_saved', {}, lang));
    } finally {
      setBusy(null);
    }
  };
  return (
    <section data-account-language className="flex w-full max-w-2xl flex-col gap-3 rounded-xl border border-slate/10 bg-white p-4 text-sm text-slate">
      <h2 className="text-base font-bold">{title}</h2>
      <p>{lead}</p>
      <div role="group" aria-label={title} className="flex flex-wrap gap-2">
        {LANGS.map((l) => (
          <button key={l} type="button" lang={l} aria-pressed={l === lang} disabled={busy !== null} onClick={() => void choose(l)} className={`min-h-[44px] min-w-[120px] rounded-md border px-4 text-base font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal disabled:opacity-60 ${l === lang ? 'border-sapphire bg-sapphire text-white' : 'border-slate/20 bg-white text-slate'}`}>
            {LANG_NAME[l]}
          </button>
        ))}
      </div>
      <p role="status" className={said ? 'font-semibold' : 'sr-only'}>{said}</p>
      {problem && <p role="alert" className="rounded-md border border-red-800/30 px-3 py-2 text-red-800">{problem}</p>}
    </section>
  );
}
