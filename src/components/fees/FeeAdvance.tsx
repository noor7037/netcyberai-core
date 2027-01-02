'use client';

import { useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { useFeesChanged } from './FeesFirstLoad';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import type { MessageKey } from '@/lib/i18n';
import type { Advance } from '@/lib/fees/advances';
import { minorToRupees, rupeesToMinor } from '@/lib/fees/money';
import { indiaDate } from '@/lib/time/india';

// What a family has paid ahead, on the child's card at the counter (C697). The principal or the school admin can record
// money given back, and undo a give-back recorded by mistake. The amounts come from the receipts; nothing is edited.

const TAP = 'min-h-[44px] rounded-md border border-slate/20 px-4 text-sm font-semibold text-slate disabled:opacity-60';
const PRIMARY = 'min-h-[44px] rounded-md bg-sapphire px-5 text-sm font-semibold text-white disabled:opacity-60';
type Form = { receiptId: string; leftMinor: number; from: string; amount: string; how: string; date: string };

export function FeeAdvance({ advance, mayGiveBack, onChanged }: { advance: Advance; mayGiveBack: boolean; onChanged: () => void }) {
  const { t } = useT();
  const toast = useToast();
  const feesChanged = useFeesChanged();
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  if (advance.leftMinor === 0 && advance.returns.length === 0) return null;

  async function send(url: string, method: 'POST' | 'DELETE', body: unknown, done: 'adv.recorded' | 'adv.undone') {
    setBusy(true);
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) }).catch(() => null);
    const answer = (await res?.json().catch(() => null)) ?? {};
    setBusy(false);
    const code = String(answer.code ?? '');
    if (!res?.ok) toast.show(t((['more_than_left', 'changed', 'date', 'how'].includes(code) ? `adv.refused.${code}` : 'fee.failed') as MessageKey), 'danger');
    else {
      toast.show(t(done), 'success');
      setForm(null);
    }
    // Read again whatever the answer: the money may have moved meanwhile.
    onChanged();
    feesChanged();
  }

  function save() {
    if (!form) return;
    const amountMinor = rupeesToMinor(form.amount);
    if (!amountMinor) return toast.show(t('fee.amount.bad'), 'danger');
    if (!form.how.trim()) return toast.show(t('adv.refused.how'), 'danger');
    void send(`/api/app/fees/receipts/${form.receiptId}/returns`, 'POST', { amountMinor, how: form.how, returnedOn: form.date, seenLeftMinor: form.leftMinor }, 'adv.recorded');
  }

  return (
    <div data-advance className="flex flex-col gap-2 rounded-md border border-slate/10 px-3 py-2 text-sm text-slate">
      <p data-advance-total={advance.leftMinor} className="font-semibold">
        {t('adv.card', { amount: minorToRupees(advance.leftMinor) })}
      </p>
      {mayGiveBack &&
        advance.receipts.map((r) => (
          <div key={r.receiptId} className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{t('adv.receipt', { number: r.receiptNo, amount: minorToRupees(r.leftMinor) })}</span>
              <button type="button" data-give-back aria-expanded={form?.receiptId === r.receiptId} className={TAP} onClick={() => setForm(form?.receiptId === r.receiptId ? null : { receiptId: r.receiptId, leftMinor: r.leftMinor, from: r.date, amount: minorToRupees(r.leftMinor).replace(/,/g, ''), how: '', date: indiaDate() })}>
                {t('adv.give')}
              </button>
            </div>
            {form?.receiptId === r.receiptId && (
              <div data-give-back-form className="grid gap-2 sm:grid-cols-3">
                <Input id="adv-amount" label={t('adv.give.amount')} inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
                <Input id="adv-how" label={t('adv.give.how')} maxLength={300} value={form.how} onChange={(e) => setForm({ ...form, how: e.target.value })} />
                <Input id="adv-date" type="date" label={t('adv.give.date')} min={form.from} max={indiaDate()} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                <button type="button" data-give-back-save disabled={busy} className={`${PRIMARY} justify-self-start`} onClick={save}>
                  {t('adv.give.save')}
                </button>
              </div>
            )}
          </div>
        ))}
      {advance.returns.map((b) => (
        <div key={b.returnId} data-given-back className="flex flex-wrap items-center justify-between gap-2 border-t border-slate/10 pt-2">
          <span className="min-w-0 break-words">{t('adv.given', { amount: minorToRupees(b.amountMinor), date: b.returnedOn, how: b.how })}</span>
          {mayGiveBack && (
            <button type="button" data-undo-give-back disabled={busy} className={TAP} onClick={() => void send(`/api/app/fees/receipts/${b.receiptId}/returns/${b.returnId}`, 'DELETE', null, 'adv.undone')}>
              {t('adv.undo')}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
