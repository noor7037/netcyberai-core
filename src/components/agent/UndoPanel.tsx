'use client';

import { useState } from 'react';
import type { RequestView } from '@/lib/agent/requests';
import { changeLine } from './change-text';
import { agentWords } from './words';

// The prepared reverse of a change (C624), shown right where Undo was pressed: what will be put back, "Undo now" (goes
// live, checked again first, like any change) and "See it in the app first". That is the preview; no extra page.
export function UndoPanel({ prepared, lang, onDone }: { prepared: RequestView; lang: string; onDone: (said: string, ok: boolean) => void }) {
  const w = agentWords(lang);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function act(action: 'go_live' | 'preview_on' | 'discard') {
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch(`/api/app/agent/requests/${prepared.requestId}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action }) });
      const out = await res.json().catch(() => ({}));
      if (action === 'preview_on' && res.ok) {
        window.location.href = '/app';
        return;
      }
      if (action === 'discard') return onDone('', false);
      if (res.ok) return onDone(w.undoDone, true);
      setNote(out.error === 'changed_since_review' ? w.staleDone : w.failDone);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div role="group" lang={lang} className="flex flex-col gap-3 rounded-lg border-2 border-royal bg-white p-3">
      <p className="text-sm font-semibold text-slate">{w.undoIntro}</p>
      <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-slate">
        {prepared.changes.map((c, i) => (
          <li key={i} className="break-words">{changeLine(c)}</li>
        ))}
      </ul>
      {note && <p role="status" className="text-sm font-semibold text-slate">{note}</p>}
      <div className="flex flex-col gap-2 sm:flex-row">
        {prepared.mayGoLive ? (
          <button type="button" disabled={busy} onClick={() => void act('go_live')} className="min-h-[44px] rounded-lg bg-tangerine px-4 text-base font-bold text-slate disabled:opacity-50">{w.undoNow}</button>
        ) : (
          <p className="text-sm font-semibold text-slate">{w.undoNotYours}</p>
        )}
        <button type="button" disabled={busy} onClick={() => void act('preview_on')} className="min-h-[44px] rounded-lg border-2 border-royal px-4 text-base font-semibold text-royal disabled:opacity-50">{w.seeLive}</button>
        <button type="button" disabled={busy} onClick={() => void act('discard')} className="min-h-[44px] px-3 text-sm text-slate/70 underline">{w.undoClose}</button>
      </div>
    </div>
  );
}
