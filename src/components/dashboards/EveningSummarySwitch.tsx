'use client';

import { useState } from 'react';
import { t, type Lang } from '@/lib/i18n';

// The principal's own switch for the evening summary email (C626).
export function EveningSummarySwitch({ initial, lang }: { initial: boolean; lang: Lang }) {
  const [on, setOn] = useState(initial);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  async function flip() {
    const next = !on;
    setBusy(true);
    setFailed(false);
    try {
      const r = await fetch('/api/auth/evening-summary', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ on: next }) });
      if (r.ok) setOn(next);
      else setFailed(true);
    } catch {
      setFailed(true);
    }
    setBusy(false);
  }
  return (
    <div lang={lang} data-evening-switch className="flex flex-col gap-1 rounded-2xl border border-slate/10 bg-white p-4 shadow-sm">
      <div className="flex min-h-[44px] items-center justify-between gap-3">
        <span id="evening-switch-label" className="text-base font-bold text-slate">{t(lang, 'summary.switch.label')}</span>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby="evening-switch-label"
          disabled={busy}
          onClick={flip}
          className={`relative h-11 w-16 shrink-0 rounded-full border border-slate/20 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal motion-reduce:transition-none ${on ? 'bg-sapphire' : 'bg-slate/20'}`}
        >
          <span aria-hidden="true" className={`absolute top-1 h-8 w-8 rounded-full bg-white shadow transition-all motion-reduce:transition-none ${on ? 'left-[30px]' : 'left-1'}`} />
        </button>
      </div>
      <p className="text-sm text-slate/70">{t(lang, 'summary.switch.help')}</p>
      {failed && <p role="status" className="text-sm font-semibold text-slate">{t(lang, 'summary.switch.failed')}</p>}
    </div>
  );
}
