'use client';

import { useCallback, useEffect, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { Badge } from '@/components/ui/Badge';

// Career Graph scaffold (C574): shown only when the platform switch is on. The drafts a person has to decide, with
// what each rests on, and Approve / Reject with a required note. Nothing ranks a child: the order is the name.

type Evidence = { kind: 'marks'; subject: string; latestPercent: number; ownAveragePercent: number; examsCount: number } | { kind: 'interest'; interest: string };
type Row = { suggestionId: string; studentName: string; clusterName: string; ruleVersion: number; evidence: Evidence[]; state: 'draft' | 'approved' | 'rejected'; decisionNote: string | null };

const BOX = 'flex flex-col gap-3 rounded-lg border border-slate/10 bg-white p-4';
const TAP = 'min-h-[44px] rounded-md px-5 text-sm font-semibold disabled:opacity-60';

export function CareerView() {
  const { t } = useT();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch('/api/app/career/suggestions').catch(() => null);
    const body = res?.ok ? await res.json().catch(() => null) : null;
    if (body?.suggestions) {
      setRows(body.suggestions as Row[]);
      setFailed(false);
    } else setFailed(true);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const decide = async (id: string, decision: 'approved' | 'rejected') => {
    setBusy(true);
    setSaveFailed(false);
    const res = await fetch(`/api/app/career/suggestions/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ decision, note: notes[id] ?? '' }) }).catch(() => null);
    if (!res?.ok) setSaveFailed(true);
    await load();
    setBusy(false);
  };

  if (failed && !rows) return <p role="alert" className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t('career.loadFailed')}</p>;
  if (!rows) return <p className="text-sm text-slate">{t('career.loading')}</p>;
  if (rows.length === 0) return <p className="text-sm text-slate">{t('career.empty')}</p>;
  const drafts = rows.filter((r) => r.state === 'draft');
  const decided = rows.filter((r) => r.state !== 'draft');
  const evidenceLine = (e: Evidence) =>
    e.kind === 'marks' ? t('career.evidence.marks', { subject: e.subject, latest: e.latestPercent, average: e.ownAveragePercent, count: e.examsCount }) : t('career.evidence.interest', { interest: e.interest });
  const card = (r: Row) => (
    <li key={r.suggestionId} className={BOX}>
      <div className="flex flex-wrap items-center gap-2">
        <strong className="text-slate">{r.studentName}</strong>
        <span className="text-sm text-slate">{r.clusterName}</span>
        <Badge>{t(`career.state.${r.state}`)}</Badge>
      </div>
      <p className="text-sm font-semibold text-slate">{t('career.evidence')}</p>
      <ul className="list-disc pl-5 text-sm text-slate">
        {r.evidence.map((e, i) => (
          <li key={i}>{evidenceLine(e)}</li>
        ))}
      </ul>
      <p className="text-xs text-slate">{t('career.rule', { version: r.ruleVersion })}</p>
      {r.state === 'draft' ? (
        <div className="flex flex-col gap-2">
          <label className="text-sm font-semibold text-slate" htmlFor={`note-${r.suggestionId}`}>{t('career.note.label')}</label>
          <textarea id={`note-${r.suggestionId}`} className="min-h-[88px] rounded-md border border-slate/20 p-2 text-sm" maxLength={2000} value={notes[r.suggestionId] ?? ''} onChange={(e) => setNotes({ ...notes, [r.suggestionId]: e.target.value })} />
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => decide(r.suggestionId, 'approved')} className={`${TAP} bg-sapphire text-white`}>{t('career.approve')}</button>
            <button type="button" disabled={busy} onClick={() => decide(r.suggestionId, 'rejected')} className={`${TAP} border border-slate/20 text-slate`}>{t('career.reject')}</button>
          </div>
        </div>
      ) : (
        r.decisionNote && <p className="text-sm text-slate">{r.decisionNote}</p>
      )}
    </li>
  );
  return (
    <div className="flex flex-col gap-4" data-career="on">
      {saveFailed && <p role="alert" className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t('career.saveFailed')}</p>}
      {drafts.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-base font-semibold text-slate">{t('career.drafts')}</h2>
          <ul className="flex flex-col gap-3">{drafts.map(card)}</ul>
        </section>
      )}
      {decided.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-base font-semibold text-slate">{t('career.decided')}</h2>
          <ul className="flex flex-col gap-3">{decided.map(card)}</ul>
        </section>
      )}
    </div>
  );
}
