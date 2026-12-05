'use client';

import { useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { Badge } from '@/components/ui/Badge';
import type { DraftResult, DraftView, GateReason } from '@/lib/automation/store';
import { explainError } from '@/lib/errors/catalogue';
import type { MessageKey } from '@/lib/i18n';

// The messages a rule wrote for families (C570). Each waits here: only the principal approves or rejects it, and an approved
// message still goes through the WhatsApp send-gate, whose own reason is shown for every message it holds back.
const TAP = 'min-h-[44px] rounded-md px-5 text-sm font-semibold disabled:opacity-60';
const BOX = 'flex flex-col gap-3 rounded-lg border border-slate/10 bg-white p-4';
const GATE_WORDS = new Set(['blocked_pilot', 'blocked_consent', 'blocked_quiet_hours', 'blocked_budget', 'blocked_no_template']);

export function ApprovalsTab({ drafts, mayDecide, reload }: { drafts: DraftView[]; mayDecide: boolean; reload: () => Promise<void> }) {
  const { t, lang } = useT();
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  // What the gate said to the decision made on this screen, shown with the draft after the list is read again.
  const waiting = drafts.filter((d) => d.state === 'waiting');
  const decided = drafts.filter((d) => d.state !== 'waiting');

  const decide = async (draft: DraftView, decision: 'approve' | 'reject') => {
    setBusy(draft.draftId);
    setNote(null);
    const res = await fetch(`/api/app/automation/drafts/${draft.draftId}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ decision }) }).catch(() => null);
    const got = res ? await res.json().catch(() => null) : null;
    if (res?.ok && got) {
      const r = got.result as DraftResult;
      setNote({ ok: true, text: got.state === 'sent' ? t('auto.draft.done.sent', { queued: r.queued }) : got.state === 'approved' ? t('auto.draft.done.approved') : t('auto.draft.done.rejected') });
    } else setNote({ ok: false, text: got?.code === 'already_decided' ? t('auto.draft.already') : explainError(got, t('auto.err.other'), lang, res?.status) });
    await reload();
    setBusy(null);
  };

  const reasons = (list: GateReason[]) =>
    list.map((g) => (
      <li key={`${g.status}:${g.reason}`} data-gate-status={g.status}>
        <p>{GATE_WORDS.has(g.status) ? t(`auto.gate.${g.status}` as MessageKey) : t('auto.gate.other')}</p>
        {g.reason && <p className="break-words text-slate/70">{t('auto.gate.said', { reason: g.reason })}</p>}
      </li>
    ));

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-slate/80">{t('auto.approvals.intro')}</p>
      {!mayDecide && <p data-automation="only-principal" className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t('auto.approvals.onlyPrincipal')}</p>}
      {note && (
        <p role={note.ok ? 'status' : 'alert'} data-automation-note={note.ok ? 'ok' : 'error'} className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">
          {note.text}
        </p>
      )}
      <section aria-label={t('auto.approvals.waiting')} className="flex flex-col gap-3">
        <h3 className="text-base font-bold text-slate">{t('auto.approvals.waiting')}</h3>
        {waiting.length === 0 && <p data-automation="empty" className="rounded-xl border border-dashed border-slate/20 bg-white p-4 text-sm text-slate">{t('auto.approvals.empty')}</p>}
        <ul className="flex flex-col gap-3">
          {waiting.map((d) => (
            <li key={d.draftId} data-automation-draft={d.draftId} data-state={d.state} className={BOX}>
              <p className="break-words text-sm font-bold text-slate">{t('auto.draft.about', { student: d.studentName, class: d.className })}</p>
              <p className="whitespace-pre-line break-words rounded-md bg-off-white px-3 py-2 text-sm text-slate">{d.body}</p>
              {mayDecide && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={busy === d.draftId} onClick={() => void decide(d, 'approve')} className={`${TAP} bg-sapphire text-white`}>
                    {t('auto.draft.approve')}
                  </button>
                  <button type="button" disabled={busy === d.draftId} onClick={() => void decide(d, 'reject')} className={`${TAP} border border-slate/20 text-slate`}>
                    {t('auto.draft.reject')}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
      {decided.length > 0 && (
        <section aria-label={t('auto.approvals.decided')} className="flex flex-col gap-3">
          <h3 className="text-base font-bold text-slate">{t('auto.approvals.decided')}</h3>
          <ul className="flex flex-col gap-3">
            {decided.map((d) => (
              <li key={d.draftId} data-automation-draft={d.draftId} data-state={d.state} className={BOX}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="min-w-0 break-words text-sm font-bold text-slate">{t('auto.draft.about', { student: d.studentName, class: d.className })}</p>
                  <Badge variant={d.state === 'sent' ? 'success' : d.state === 'approved' ? 'warning' : 'neutral'}>{t(`auto.draft.state.${d.state}` as MessageKey)}</Badge>
                </div>
                {d.result && d.state !== 'rejected' && (
                  <div className="flex flex-col gap-1 text-sm text-slate">
                    <p>{t('auto.draft.result', { queued: d.result.queued, held: d.result.held, none: d.result.withoutNumber })}</p>
                    <ul className="flex flex-col gap-1">{reasons(d.result.reasons)}</ul>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
