'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { useFeesChanged, useFeesPart } from './FeesFirstLoad';
import { FeeClearance } from './FeeClearance';
import { FeeAdvance } from './FeeAdvance';
import { InfoTip } from '@/components/app-ui/InfoTip';
import { Badge } from '@/components/ui/Badge';
import { Checkbox } from '@/components/ui/Checkbox';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/Toast';
import type { MessageKey } from '@/lib/i18n';
import type { Advance } from '@/lib/fees/advances';
import { minorToRupees, rupeesToMinor } from '@/lib/fees/money';

// Taking a payment at the counter (docs/23 6c, C160). The office finds the
// student (by name, or by class: C688), sees what is owed (oldest first), types the amount received and
// how it was paid. By default the money goes to the oldest due first; the
// office may instead pick the dues. One press makes one numbered receipt,
// however many times the press arrives. A wrong receipt is reversed with a
// reason by the principal or the school admin; nothing is edited. More than is
// owed is taken only with the tick that keeps the rest as an advance (C697).

type Due = { fee_id: string; student_id: string; student_name: string; head_name: string | null; period_key: string | null; is_late_fee: boolean; overdue: boolean; due_date: string; balance_minor: number };
type Receipt = { receipt_id: string; receipt_no: string; issued_at: string; total_minor: number; method: string; student_name: string; reversed_at: string | null };
type Found = { student_id: string; name: string; class_id: string | null; class_label: string | null };
type PayLink = { linkId: string; token: string; amountMinor: number; payable: boolean };
const METHODS = ['cash', 'upi', 'cheque', 'card', 'netbanking'] as const;
const TAP = 'min-h-[44px] rounded-md border border-slate/20 px-4 text-sm font-semibold text-slate';
const PRIMARY = 'min-h-[44px] rounded-md bg-sapphire px-5 text-sm font-semibold text-white disabled:opacity-60';

export function FeesCollectView({ part = 'collect' }: { part?: 'collect' | 'receipts' }) {
  const { t, lang } = useT();
  const toast = useToast();
  const getPayments = useFeesPart('payments', '/api/app/fees/payments');
  const getSetup = useFeesPart('setup', '/api/app/fees/setup');
  const feesChanged = useFeesChanged();
  const [classes, setClasses] = useState<{ class_id: string; name: string }[]>([]);
  const [classId, setClassId] = useState('');
  const [students, setStudents] = useState<{ student_id: string; name: string }[]>([]);
  const [studentId, setStudentId] = useState('');
  // C688: the child by a part of the name, in any class. A child chosen from the list waits in `picking` until the
  // class's own list is read.
  const [q, setQ] = useState('');
  const [found, setFound] = useState<Found[] | null>(null);
  const [findFailed, setFindFailed] = useState(false);
  const picking = useRef<Found | null>(null);
  const [scope, setScope] = useState<'student' | 'family'>('student');
  const [inFamily, setInFamily] = useState(false);
  const [dues, setDues] = useState<Due[] | null>(null);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<(typeof METHODS)[number]>('cash');
  const [reference, setReference] = useState('');
  const [choose, setChoose] = useState(false);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [clientRef, setClientRef] = useState('');
  const [busy, setBusy] = useState(false);
  const [keep, setKeep] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [advance, setAdvance] = useState<Advance | null>(null);
  const [mayGiveBack, setMayGiveBack] = useState(false);
  const [last, setLast] = useState<{ receiptId: string; receiptNo: string } | null>(null);
  const [link, setLink] = useState<PayLink | null>(null);
  const [online, setOnline] = useState(false);
  const [familyOwed, setFamilyOwed] = useState<number | null>(null);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [mayReverse, setMayReverse] = useState(false);
  const [reversing, setReversing] = useState<{ id: string; reason: string } | null>(null);

  const loadSummary = useCallback(async () => {
    const res = await getPayments().catch(() => null);
    const body = (await res?.json().catch(() => null)) ?? {};
    if (res?.ok) {
      setReceipts(body.receipts);
      setMayReverse(body.mayReverse === true);
    }
  }, [getPayments]);
  useEffect(() => {
    getSetup()
      .then((r) => r.json() as Promise<{ classes?: typeof classes }>)
      .then((b) => setClasses(b.classes ?? []))
      .catch(() => undefined);
    void loadSummary();
  }, [loadSummary, getSetup]);

  useEffect(() => {
    const want = picking.current;
    picking.current = null;
    setStudents(want ? [want] : []);
    setStudentId(want?.student_id ?? '');
    if (!classId) return;
    let current = true;
    fetch(`/api/app/fees/students?classId=${classId}`)
      .then((r) => r.json())
      .then((b) => current && setStudents(b.students ?? []))
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [classId]);

  useEffect(() => {
    const text = q.trim();
    setFindFailed(false);
    if (text.length < 2) {
      setFound(null);
      return;
    }
    let current = true;
    const wait = setTimeout(() => {
      // A search that did not work says so; it never reads as "no such child".
      fetch(`/api/app/fees/students?q=${encodeURIComponent(text)}`)
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null)
        .then((b) => {
          if (!current) return;
          setFound(Array.isArray(b?.students) ? b.students : null);
          setFindFailed(!Array.isArray(b?.students));
        });
    }, 250);
    return () => {
      current = false;
      clearTimeout(wait);
    };
  }, [q]);

  const pickChild = (s: Found) => {
    setQ('');
    setScope('student');
    if ((s.class_id ?? '') === classId) {
      setStudents((list) => (list.some((x) => x.student_id === s.student_id) ? list : [...list, s]));
      setStudentId(s.student_id);
      return;
    }
    picking.current = s;
    setClassId(s.class_id ?? '');
  };

  // The child (or family) the form is for now: an answer that comes late, for the child chosen before, is dropped, so
  // one child's dues and amount never stand under another child's name.
  const asked = useRef('');
  const loadDues = useCallback(async () => {
    const mine = `${studentId}|${scope}`;
    asked.current = mine;
    if (!studentId) {
      setDues(null);
      return;
    }
    const res = await fetch(`/api/app/fees/payments?studentId=${studentId}&scope=${scope}`).catch(() => null);
    const body = (await res?.json().catch(() => null)) ?? {};
    if (asked.current !== mine) return;
    if (!res?.ok) {
      // A list that could not be read is not "nothing owed": no form is offered for it.
      setDues(null);
      setLoadFailed(true);
      return;
    }
    setLoadFailed(false);
    setDues(body.dues);
    // With nothing owed there are no dues to choose from.
    if (!(body.dues as Due[]).length) setChoose(false);
    setAdvance(body.advance ?? null);
    setMayGiveBack(body.mayGiveBack === true);
    setKeep(false);
    setInFamily(body.student?.in_family === true);
    setAmount((body.dues as Due[]).length ? minorToRupees((body.dues as Due[]).reduce((s, d) => s + d.balance_minor, 0)).replace(/,/g, '') : '');
    setPicked({});
    // One id per form: pressing twice, or a retry, is the same payment.
    setClientRef(crypto.randomUUID());
    // The family's total and its payment link, whichever way the dues above are shown.
    const fam = await fetch(`/api/app/fees/family?studentId=${studentId}`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (asked.current !== mine) return;
    setFamilyOwed(fam?.family?.totalMinor ?? null);
    setLink(fam?.link ?? null);
    setOnline(fam?.online === true);
  }, [studentId, scope]);
  useEffect(() => {
    // Another child or the family: what stood here was not theirs.
    setLast(null);
    setDues(null);
    setAdvance(null);
    setAmount('');
    setPicked({});
    setChoose(false);
    setLoadFailed(false);
    setFamilyOwed(null);
    setLink(null);
    void loadDues();
  }, [loadDues]);

  const owed = (dues ?? []).reduce((s, d) => s + d.balance_minor, 0);
  const pickedParts = Object.entries(picked).map(([feeId, v]) => ({ feeId, amountMinor: v.trim() === '' ? 0 : rupeesToMinor(v) }));
  const pickedBad = pickedParts.some((p) => p.amountMinor === null);
  const pickedTotal = pickedParts.reduce((s, p) => s + (p.amountMinor ?? 0), 0);
  const amountMinor = choose ? pickedTotal : rupeesToMinor(amount);
  // What is more than is owed, and so can only be kept ahead. With chosen dues the amount is their sum.
  const extra = !choose && amountMinor !== null && amountMinor > owed ? amountMinor - owed : 0;

  // One link per family, for everything it owes now. Its lines are fixed when it is made.
  async function makeLink() {
    setBusy(true);
    const res = await fetch('/api/app/fees/links', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ studentId, amountMinor: null }) }).catch(() => null);
    setBusy(false);
    if (!res?.ok) toast.show(t('fee.failed'), 'danger');
    void loadDues();
  }
  async function cancelLink() {
    if (!link) return;
    setBusy(true);
    const res = await fetch(`/api/app/fees/links/${link.linkId}`, { method: 'DELETE' }).catch(() => null);
    setBusy(false);
    if (!res?.ok) toast.show(t('fee.failed'), 'danger');
    void loadDues();
  }

  async function take() {
    if (!amountMinor || amountMinor <= 0 || pickedBad) {
      toast.show(t('fee.amount.bad'), 'danger');
      return;
    }
    if (amountMinor > owed && !(keep && !choose)) {
      toast.show(t('pay.refused.more_than_owed'), 'danger');
      return;
    }
    setBusy(true);
    const res = await fetch('/api/app/fees/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId, scope, amountMinor, method, reference, clientRef, keepAdvance: extra > 0 && keep, allocations: choose ? pickedParts.filter((p) => (p.amountMinor ?? 0) > 0) : null }),
    }).catch(() => null);
    const body = (await res?.json().catch(() => null)) ?? {};
    setBusy(false);
    if (!res?.ok) {
      const code = String(body.code ?? '');
      toast.show(t((['more_than_owed', 'nothing_owed', 'bad_allocation'].includes(code) ? `pay.refused.${code}` : res ? 'fee.failed' : 'pay.refused.network') as MessageKey), 'danger');
      // An advance may have paid some of what stood here: read the dues again. With no answer, the form keeps its id.
      if (res) void loadDues();
      return;
    }
    setLast({ receiptId: body.receiptId, receiptNo: body.receiptNo });
    toast.show(t('pay.taken', { number: body.receiptNo }), 'success');
    setReference('');
    setChoose(false);
    void loadDues();
    void loadSummary();
    feesChanged();
  }

  async function reverse() {
    if (!reversing || !reversing.reason.trim()) return;
    setBusy(true);
    const res = await fetch(`/api/app/fees/receipts/${reversing.id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason: reversing.reason }) }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      const body = (await res?.json().catch(() => null)) ?? {};
      toast.show(t(body.code === 'given_back' ? 'adv.refused.given_back' : 'fee.failed'), 'danger');
      return;
    }
    toast.show(t('pay.reversed'), 'success');
    setReversing(null);
    void loadDues();
    void loadSummary();
    feesChanged();
  }

  if (classes.length === 0) return null;
  const dueLabel = (d: Due) => [scope === 'family' ? d.student_name : null, d.head_name ?? t(d.is_late_fee ? 'pay.lateFee' : 'rcp.fee'), d.period_key && d.period_key !== 'once' ? d.period_key : null].filter(Boolean).join(' · ');

  return (
    <section lang={lang} className="flex flex-col gap-6">
      {part === 'collect' && (
      <div data-collect className="flex flex-col gap-3 rounded-lg border border-slate/10 bg-white p-4">
        <h2 className="text-base font-bold text-slate">{t('pay.title')}</h2>
        <Input id="pay-find" type="search" autoComplete="off" label={t('c688.fee.find')} value={q} onChange={(e) => setQ(e.target.value)} />
        {findFailed && <p role="alert" data-find-failed className="text-sm font-semibold text-slate">{t('c688.fee.find.failed')}</p>}
        {found && found.length === 0 && <p role="status" data-find-none className="text-sm text-slate">{t('c688.fee.find.none')}</p>}
        {found && found.length > 0 && (
          <ul data-find-list aria-label={t('c688.fee.find')} className="flex flex-col divide-y divide-slate/10 rounded-md border border-slate/10">
            {found.map((s) => (
              <li key={s.student_id}>
                <button type="button" data-find-child={s.student_id} onClick={() => pickChild(s)} className="flex min-h-[44px] w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm font-semibold text-slate hover:bg-off-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal">
                  <span className="min-w-0">{s.name}</span>
                  {s.class_label && <span className="shrink-0 font-normal text-slate/70">{s.class_label}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="text-sm text-slate/70">{t('c688.fee.orClass')}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Select id="pay-class" label={t('fee.class')} value={classId} onChange={(e) => setClassId(e.target.value)}>
            <option value="">{t('fee.class.choose')}</option>
            {classes.map((c) => (
              <option key={c.class_id} value={c.class_id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Select id="pay-student" label={t('con.student')} value={studentId} onChange={(e) => (setStudentId(e.target.value), setScope('student'))} disabled={!classId}>
            <option value="">{t('con.student.choose')}</option>
            {students.map((s) => (
              <option key={s.student_id} value={s.student_id}>
                {s.name}
              </option>
            ))}
          </Select>
        </div>
        {studentId && inFamily && (
          <Checkbox id="pay-family-scope" data-family-scope label={t('pay.family')} checked={scope === 'family'} onChange={(e) => setScope(e.target.checked ? 'family' : 'student')} />
        )}

        {studentId && <FeeClearance studentId={studentId} refreshKey={dues} />}
        {loadFailed && <p role="alert" className="text-sm font-semibold text-slate">{t('fee.failed')}</p>}
        {studentId && advance && <FeeAdvance key={`${studentId}|${scope}`} advance={advance} mayGiveBack={mayGiveBack} onChanged={() => void loadDues()} />}

        {dues !== null && dues.length === 0 && (
          <div role="status" data-nothing-owed className="flex flex-wrap items-center gap-x-1 rounded-md bg-off-white px-3 py-1 text-sm text-slate">
            {t('pay.nothingOwed')}
            <InfoTip tone="white">{t('pay.nothingOwed.hint')}</InfoTip>
          </div>
        )}
        {dues !== null && dues.length > 0 && (
          <>
            <ul className="flex flex-col gap-1">
              {dues.map((d) => (
                <li key={d.fee_id} data-open-due className="grid items-center gap-2 rounded-md bg-off-white px-3 py-2 text-sm text-slate sm:grid-cols-[1fr_auto_10rem]">
                  <span>
                    <span className="font-semibold">{dueLabel(d)}</span>
                    <span className="block text-xs text-slate/70">
                      {t('pay.dueOn', { date: d.due_date })}
                      {d.overdue && <span data-due-overdue className="ml-2 font-semibold text-red-800">{t('pay.due.overdue')}</span>}
                    </span>
                  </span>
                  <span className="font-semibold">{`₹${minorToRupees(d.balance_minor)}`}</span>
                  {choose && <Input id={`pick-${d.fee_id}`} label={t('pay.pick.amount')} inputMode="decimal" value={picked[d.fee_id] ?? ''} onChange={(e) => setPicked((p) => ({ ...p, [d.fee_id]: e.target.value }))} />}
                </li>
              ))}
            </ul>
            {scope === 'family' && (
              <div data-family-dues className="rounded-md border border-slate/10 px-3 py-2 text-sm text-slate">
                <p className="font-semibold">{t('fam.title')}</p>
                <ul>
                  {[...new Map(dues.map((d) => [d.student_id, d.student_name])).entries()].map(([id, name]) => (
                    <li key={id} data-family-child>
                      {t('fam.child', { name, amount: minorToRupees(dues.filter((d) => d.student_id === id).reduce((sum, d) => sum + d.balance_minor, 0)) })}
                    </li>
                  ))}
                </ul>
                <p data-family-total className="font-semibold">
                  {t('fam.total', { amount: minorToRupees(owed) })}
                </p>
              </div>
            )}
            <p data-owed className="text-sm font-semibold text-slate">
              {t('pay.owed', { amount: minorToRupees(owed) })}
            </p>
            <div data-pay-link className="flex flex-col gap-2 rounded-md border border-slate/10 px-3 py-2 text-sm text-slate">
              <div className="flex flex-wrap items-center gap-x-1">
                <p className="font-semibold">{t('link.title')}</p>
                {online && !link && <InfoTip tone="white">{t('link.how')}</InfoTip>}
              </div>
              {!online && <p className="text-slate/70">{t('link.notOn')}</p>}
              {online && !link && (
                <>
                  <button type="button" data-make-link disabled={busy} className={`${TAP} self-start`} onClick={() => void makeLink()}>
                    {t('link.make', { amount: minorToRupees(familyOwed ?? owed) })}
                  </button>
                </>
              )}
              {online && link && (
                <>
                  <p>{t('link.open', { amount: minorToRupees(link.amountMinor) })}</p>
                  <code data-pay-url className="break-all rounded bg-off-white px-2 py-1 text-xs">{`${typeof window === 'undefined' ? '' : window.location.origin}/pay/${link.token}`}</code>
                  <span className="flex flex-wrap gap-2">
                    <button type="button" className={TAP} onClick={() => void navigator.clipboard?.writeText(`${window.location.origin}/pay/${link.token}`).then(() => toast.show(t('link.copied'), 'success'))}>
                      {t('link.copy')}
                    </button>
                    <button type="button" data-cancel-link disabled={busy} className={TAP} onClick={() => void cancelLink()}>
                      {t('link.cancel')}
                    </button>
                  </span>
                </>
              )}
            </div>
            <Checkbox id="pay-choose" data-choose label={t('pay.pick')} checked={choose} onChange={(e) => setChoose(e.target.checked)} />
          </>
        )}
        {dues !== null && (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              {choose ? (
                <p className="self-end text-sm font-semibold text-slate">{t('pay.pick.total', { amount: minorToRupees(pickedTotal) })}</p>
              ) : (
                <Input id="pay-amount" label={t('pay.amount')} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} error={amount.trim() !== '' && rupeesToMinor(amount) === null ? t('fee.amount.bad') : undefined} />
              )}
              <Select id="pay-method" label={t('pay.method')} value={method} onChange={(e) => setMethod(e.target.value as (typeof METHODS)[number])}>
                {METHODS.map((m) => (
                  <option key={m} value={m}>
                    {t(`pay.method.${m}` as MessageKey)}
                  </option>
                ))}
              </Select>
              <Input id="pay-reference" label={t('pay.reference')} maxLength={80} value={reference} onChange={(e) => setReference(e.target.value)} />
            </div>
            {extra > 0 && <Checkbox id="pay-keep" data-keep label={t('adv.keep', { amount: minorToRupees(extra) })} checked={keep} onChange={(e) => setKeep(e.target.checked)} />}
            <button type="button" data-take disabled={busy} className={`${PRIMARY} self-start`} onClick={() => void take()}>
              {t('pay.take')}
            </button>
          </>
        )}
        {last && (
          <p role="status" data-last-receipt className="flex flex-wrap items-center gap-3 rounded-md border border-slate/10 p-3 text-sm text-slate">
            <span className="font-semibold">{t('pay.taken', { number: last.receiptNo })}</span>
            <Link href={`/app/fees/receipts/${last.receiptId}`} className="inline-flex min-h-[44px] items-center font-semibold text-sapphire underline">
              {t('pay.openReceipt')}
            </Link>
          </p>
        )}
      </div>
      )}

      {part === 'receipts' && receipts.length === 0 && <p data-receipts-empty className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t('c578h.fee.noReceipts')}</p>}
      {part === 'receipts' && receipts.length > 0 && (
        <div data-receipts className="flex flex-col gap-2 rounded-lg border border-slate/10 bg-white p-4">
          <h2 className="text-base font-bold text-slate">{t('pay.receipts')}</h2>
          {receipts.map((r) => (
            <div key={r.receipt_id} className="flex flex-col gap-2 border-t border-slate/10 pt-2 text-sm text-slate">
              <span className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  <Link href={`/app/fees/receipts/${r.receipt_id}`} className="inline-flex min-h-[44px] items-center font-semibold text-sapphire underline">
                    {r.receipt_no}
                  </Link>{' '}
                  · {r.student_name} · {`₹${minorToRupees(r.total_minor)}`} · {t(`pay.method.${r.method}` as MessageKey)}
                </span>
                <span className="flex items-center gap-2">
                  {r.reversed_at && <Badge variant="danger">{t('pay.reversedBadge')}</Badge>}
                  {mayReverse && !r.reversed_at && (
                    <button type="button" className={TAP} onClick={() => setReversing(reversing?.id === r.receipt_id ? null : { id: r.receipt_id, reason: '' })}>
                      {t('pay.reverse')}
                    </button>
                  )}
                </span>
              </span>
              {reversing?.id === r.receipt_id && (
                <span className="grid items-end gap-2 sm:grid-cols-[1fr_auto]">
                  <Input id={`reverse-${r.receipt_id}`} label={t('pay.reverse.reason')} maxLength={300} value={reversing.reason} onChange={(e) => setReversing({ id: r.receipt_id, reason: e.target.value })} />
                  <button type="button" data-reverse-go disabled={busy || !reversing.reason.trim()} className={PRIMARY} onClick={() => void reverse()}>
                    {t('pay.reverse.go')}
                  </button>
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
