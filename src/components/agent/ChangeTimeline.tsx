'use client';

import { useEffect, useState } from 'react';
import type { ChangeRow } from '@/lib/agent/changes';
import type { RequestView } from '@/lib/agent/requests';
import { changeLine } from './change-text';
import { UndoPanel } from './UndoPanel';
import { agentWords } from './words';

// What changed, who changed it, by hand or by an assistant, when, newest first (C624). Undo sits on each line it can
// be done on. For the whole school (Ask), or for one record (a student, a class).
export function ChangeTimeline({ lang, targetType, targetId }: { lang: string; targetType?: string; targetId?: string }) {
  const w = agentWords(lang);
  const [rows, setRows] = useState<ChangeRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<{ auditId: string; view?: RequestView; say?: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function load() {
    const qs = targetType && targetId ? `?targetType=${encodeURIComponent(targetType)}&targetId=${encodeURIComponent(targetId)}` : '';
    const res = await fetch(`/api/app/changes${qs}`).catch(() => null);
    if (!res?.ok) return setFailed(true);
    setRows(((await res.json()) as { changes: ChangeRow[] }).changes);
  }
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetType, targetId]);

  async function undo(auditId: string) {
    setBusy(auditId);
    setDone(null);
    try {
      const res = await fetch(`/api/app/changes/${auditId}/undo`, { method: 'POST' });
      const out = await res.json().catch(() => ({}));
      if (res.ok && out.request) setOpen({ auditId, view: out.request });
      else setOpen({ auditId, say: out.error === 'changed_since' ? w.undoChangedSince : out.error === 'not_reversible' ? w.undoNeedsAssistant : out.error === 'not_yours_to_approve' ? w.undoNotYours : w.undoCannot });
    } finally {
      setBusy(null);
    }
  }

  return (
    <section lang={lang} className="flex flex-col gap-2 rounded-lg border border-slate/10 bg-white p-4">
      <h2 className="text-base font-semibold text-slate">{w.timelineTitle}</h2>
      {done && <p role="status" className="rounded-lg bg-royal/10 px-3 py-2 text-sm font-semibold text-slate">{done}</p>}
      {failed ? (
        <p className="text-sm text-slate/70">{w.timelineFail}</p>
      ) : rows === null ? (
        <p className="text-sm text-slate/70">{w.timelineLoading}</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-slate/70">{w.timelineNone}</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {rows.map((r) => (
            <li key={r.auditId} className="flex flex-col gap-2 border-b border-slate/10 pb-3 last:border-b-0 last:pb-0">
              <p className="break-words text-sm text-slate">{changeLine(r.change)}</p>
              <p className="text-xs text-slate/70">
                {r.who ? `${w.timelineBy} ${r.who} · ` : ''}{r.byAssistant ? w.timelineAssistant : w.timelineHand} · {new Date(r.at).toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
              </p>
              {r.reversible && open?.auditId !== r.auditId && (
                <button type="button" disabled={busy !== null} onClick={() => void undo(r.auditId)} className="min-h-[44px] self-start rounded-lg border-2 border-slate/30 px-4 text-sm text-slate disabled:opacity-50">{w.undo}</button>
              )}
              {open?.auditId === r.auditId && open.say && <p role="status" className="text-sm font-semibold text-slate">{open.say}</p>}
              {open?.auditId === r.auditId && open.view && (
                <UndoPanel prepared={open.view} lang={lang} onDone={(said, ok) => { setOpen(null); if (said) setDone(said); if (ok) void load(); }} />
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
