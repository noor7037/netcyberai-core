'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { useFeesChanged, useFeesPart } from './FeesFirstLoad';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useToast } from '@/components/ui/Toast';
import type { MessageKey } from '@/lib/i18n';
import { minorToRupees, rupeesToMinor } from '@/lib/fees/money';

// A wrong fee is put right (C695): check a raised month again, correct one
// due, and approve what is waiting. The office gives a reason once; from the
// principal or the school admin it is done in that one step, from the
// accountant it waits for their approval. No amount is edited by hand.

type Difference = { feeId: string; studentName: string; headName: string; nowMinor: number; shouldMinor: number; keptMinor: number; blocked: 'paid_more' | 'being_checked' | null };
type Check = { differences: Difference[]; leftAlone: number; missing: number };
type Group = { headName: string | null; lines: number; beforeMinor: number; afterMinor: number; studentName: string | null };
type Batch = { batchId: string; reason: string; proposedBy: string | null; decidedBy: string | null; className: string | null; lines: number; status: 'proposed' | 'approved' | 'rejected'; notApplied: number; keptMinor: number; groups: Group[] };
type NotDone = { studentName: string; headName: string | null; reason: string };
const TAP = 'min-h-[44px] rounded-md border border-slate/20 px-4 text-sm font-semibold text-slate';
const PRIMARY = 'min-h-[44px] rounded-md bg-sapphire px-5 text-sm font-semibold text-white disabled:opacity-60';

function useCorrect() {
  const { t } = useT();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const notDone = useCallback((list: NotDone[]) => list.slice(0, 5).map((r) => `${[r.studentName, r.headName ?? t('fcr.lateFee')].filter(Boolean).join(', ')}: ${t(`fcr.why.${r.reason}` as MessageKey)}`).join('; '), [t]);
  const send = useCallback(
    async (url: string, body: unknown): Promise<boolean> => {
      setBusy(true);
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
      const answer = (await res?.json().catch(() => null)) ?? {};
      setBusy(false);
      const refused: NotDone[] = answer.refused ?? answer.notApplied ?? [];
      if (!res?.ok) toast.show(refused.length ? t('fcr.notChanged', { list: notDone(refused) }) : t('fee.failed'), 'danger');
      else {
        if (typeof answer.lines === 'number') toast.show(t(answer.applied ? 'fcr.done' : 'fcr.sent', { count: answer.lines }), 'success');
        // An approval answers with how many were corrected; a rejection with none.
        else if (typeof answer.applied === 'number') toast.show(answer.applied > 0 ? t('fcr.done', { count: answer.applied }) : t('fcr.status.rejected'), 'success');
        if (answer.keptMinor > 0) toast.show(t('adv.kept', { amount: minorToRupees(answer.keptMinor) }), 'success');
        if (refused.length) toast.show(t('fcr.notChanged', { list: notDone(refused) }), 'danger');
      }
      return !!res?.ok;
    },
    [notDone, t, toast]
  );
  return { busy, send };
}

// The small "Correct" action on a raised line: the due is not owed, or it is another amount.
export function CorrectLine({ feeId, mayApprove, onChanged }: { feeId: string; mayApprove: boolean; onChanged: () => void }) {
  const { t } = useT();
  const toast = useToast();
  const { busy, send } = useCorrect();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<'cancel' | 'amount'>('cancel');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');

  async function save() {
    const netMinor = kind === 'amount' ? rupeesToMinor(amount) : null;
    if (kind === 'amount' && !netMinor) return toast.show(t('fcr.needAmount'), 'danger');
    if (!reason.trim()) return toast.show(t('fcr.needReason'), 'danger');
    if (!(await send('/api/app/fees/corrections', { reason, items: [kind === 'amount' ? { feeId, kind, netMinor } : { feeId, kind }] }))) return;
    setOpen(false);
    setAmount('');
    setReason('');
    onChanged();
  }

  return (
    <>
      <button type="button" data-correct className="min-h-[44px] min-w-[44px] px-2 text-sm font-semibold text-sapphire underline" aria-expanded={open} onClick={() => setOpen(!open)}>
        {t('fcr.one')}
      </button>
      {open && (
        <span data-correct-form className="flex basis-full flex-col gap-2 border-t border-slate/10 py-2">
          <SegmentedControl
            id={`fcr-kind-${feeId}`}
            label={t('fcr.one.what')}
            value={kind}
            onChange={setKind}
            options={[
              { value: 'cancel', label: t('fcr.one.notOwed') },
              { value: 'amount', label: t('fcr.one.amount') },
            ]}
          />
          {kind === 'amount' && <Input id={`fcr-amount-${feeId}`} label={t('fee.rupees')} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />}
          <Input id={`fcr-reason-${feeId}`} label={t('fcr.reason')} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
          <button type="button" data-correct-save disabled={busy} className={`${PRIMARY} self-start`} onClick={() => void save()}>
            {t(mayApprove ? 'fcr.one.save' : 'fcr.send')}
          </button>
        </span>
      )}
    </>
  );
}

// `raised`: the class and month chosen have dues. `version` changes when a due has been corrected or raised, and
// the lists here are read again.
export function FeeCorrections({ classId, sessionId, month, raised, mayApprove, version, onChanged }: { classId: string; sessionId: string; month: string; raised: boolean; mayApprove: boolean; version: number; onChanged: () => void }) {
  const { t } = useT();
  const toast = useToast();
  const getList = useFeesPart('corrections', '/api/app/fees/corrections');
  const feesChanged = useFeesChanged();
  const { busy, send } = useCorrect();
  const [list, setList] = useState<{ waiting: Batch[]; decided: Batch[] }>({ waiting: [], decided: [] });
  const [check, setCheck] = useState<Check | null>(null);
  const [reason, setReason] = useState('');
  const [checking, setChecking] = useState(false);
  const here = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const res = await getList().catch(() => null);
    const body = (await res?.json().catch(() => null)) ?? {};
    if (res?.ok) setList({ waiting: body.waiting, decided: body.decided });
  }, [getList]);
  useEffect(() => {
    void load();
  }, [load, version]);
  useEffect(() => {
    setCheck(null);
    setReason('');
  }, [classId, sessionId, month, version]);
  // The dues panel is folded until asked for: someone who can decide must not miss what waits for them.
  useEffect(() => {
    const panel = here.current?.closest('details');
    if (mayApprove && list.waiting.length > 0 && panel) panel.open = true;
  }, [mayApprove, list.waiting.length]);

  async function checkAgain() {
    setChecking(true);
    const res = await fetch(`/api/app/fees/corrections/check?classId=${classId}&sessionId=${sessionId}&month=${month}`).catch(() => null);
    const body = (await res?.json().catch(() => null)) ?? {};
    setChecking(false);
    if (!res?.ok) return toast.show(t(body.code === 'no_structure' ? 'due.refused.no_structure' : 'fee.failed'), 'danger');
    setCheck(body as Check);
  }

  const changed = () => {
    feesChanged();
    onChanged();
  };

  async function correctThese(feeIds: string[]) {
    if (!reason.trim()) return toast.show(t('fcr.needReason'), 'danger');
    if (await send('/api/app/fees/corrections', { reason, items: feeIds.map((feeId) => ({ feeId, kind: 'recalculate' })), check: { classId, sessionId, month } })) changed();
  }

  async function decide(batchId: string, approve: boolean) {
    await send(`/api/app/fees/corrections/${batchId}`, { approve });
    // Read again whatever the answer: someone else may have decided it.
    changed();
  }

  // Differences that read the same are one line: the head, how many children, what it is and what it should be.
  const text = (head: string | null, count: number, name: string | null, now: number, should: number) =>
    count === 1 && name
      ? t('fcr.group.one', { head: head ?? t('fcr.lateFee'), name, now: minorToRupees(now), should: minorToRupees(should) })
      : t('fcr.group', { head: head ?? t('fcr.lateFee'), count, now: minorToRupees(now), should: minorToRupees(should) });
  const grouped = new Map<string, Difference[]>();
  for (const d of check?.differences.filter((x) => !x.blocked) ?? []) {
    const key = `${d.headName}|${d.nowMinor}|${d.shouldMinor}`;
    grouped.set(key, [...(grouped.get(key) ?? []), d]);
  }
  const blocked = check?.differences.filter((d) => d.blocked) ?? [];
  const kept = [...grouped.values()].flat().reduce((sum, d) => sum + d.keptMinor, 0);
  const batch = (b: Batch) => (
    <>
      <span className="font-semibold">
        {b.className ? `${b.className} · ` : ''}
        {b.reason}
      </span>
      {b.groups.map((g) => (
        <span key={`${g.headName}|${g.beforeMinor}|${g.afterMinor}`} className="block">
          {text(g.headName, g.lines, g.studentName, g.beforeMinor, g.afterMinor)}
        </span>
      ))}
      {b.keptMinor > 0 && (
        <span data-kept className="block font-semibold">
          {t('adv.kept', { amount: minorToRupees(b.keptMinor) })}
        </span>
      )}
      {b.proposedBy && <span className="block text-slate/70">{t('fcr.by', { name: b.proposedBy })}</span>}
    </>
  );

  return (
    <div ref={here} className="flex flex-col gap-3">
      {raised && (
        <div data-check-again className="flex flex-col gap-2">
          <button type="button" data-check disabled={checking || busy} className={`${TAP} self-start`} onClick={() => void checkAgain()}>
            {t('fcr.check')}
          </button>
          {check && (
            <div data-check-result role="status" className="flex flex-col gap-2 rounded-md border border-slate/10 p-3 text-sm text-slate">
              {check.differences.length === 0 && check.missing === 0 && <p className="font-semibold">{t('fcr.right')}</p>}
              {[...grouped].map(([key, d]) => (
                <p key={key} data-difference className="font-semibold">
                  {text(d[0].headName, d.length, d[0].studentName, d[0].nowMinor, d[0].shouldMinor)}
                </p>
              ))}
              {kept > 0 && <p data-kept>{t('adv.kept', { amount: minorToRupees(kept) })}</p>}
              {blocked.map((d) => (
                <p key={d.feeId} data-blocked>
                  {d.studentName}, {d.headName}: {t(`fcr.why.${d.blocked}` as MessageKey)}
                </p>
              ))}
              {check.leftAlone > 0 && <p className="text-slate/70">{t('fcr.leftAlone', { count: check.leftAlone })}</p>}
              {check.missing > 0 && <p className="text-slate/70">{t('fcr.missing', { count: check.missing })}</p>}
              {grouped.size > 0 && (
                <>
                  <Input id="fcr-reason" label={t('fcr.reason')} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
                  <button type="button" data-correct-these disabled={busy} className={`${PRIMARY} self-start`} onClick={() => void correctThese([...grouped.values()].flat().map((d) => d.feeId))}>
                    {t(mayApprove ? 'fcr.correctThese' : 'fcr.send')}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {list.waiting.length > 0 && (
        <div data-corrections-waiting className="flex flex-col gap-2 rounded-lg border border-slate/10 bg-white p-4">
          <h2 className="text-base font-bold text-slate">{t('fcr.waiting')}</h2>
          {list.waiting.map((b) => (
            <div key={b.batchId} data-correction="proposed" className="flex flex-col gap-2 border-t border-slate/10 pt-2 text-sm text-slate">
              <div className="min-w-0 break-words">{batch(b)}</div>
              {mayApprove && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" data-approve-correction disabled={busy} className={PRIMARY} onClick={() => void decide(b.batchId, true)}>
                    {t('con.approve')}
                  </button>
                  <button type="button" data-reject-correction disabled={busy} className={TAP} onClick={() => void decide(b.batchId, false)}>
                    {t('con.reject')}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {list.decided.length > 0 && (
        <details data-corrections-history className="rounded-lg border border-slate/10 bg-white px-4">
          <summary className="flex min-h-[44px] cursor-pointer items-center text-sm font-bold text-slate">{t('fcr.history')}</summary>
          <div className="flex flex-col gap-2 pb-3">
            {list.decided.map((b) => (
              <div key={b.batchId} data-correction={b.status} className="flex flex-wrap items-start justify-between gap-2 border-t border-slate/10 pt-2 text-sm text-slate">
                <div className="min-w-0 break-words">
                  {batch(b)}
                  {b.notApplied > 0 && <span className="block text-slate/70">{t('fcr.notApplied', { count: b.notApplied })}</span>}
                </div>
                <Badge variant={b.status === 'approved' ? 'success' : 'neutral'}>{t(b.status === 'approved' ? 'fcr.status.approved' : 'fcr.status.rejected')}</Badge>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
