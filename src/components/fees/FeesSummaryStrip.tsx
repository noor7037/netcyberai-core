'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { StatTile } from '@/components/app-ui/StatTile';
import { minorToRupees } from '@/lib/fees/money';
import { useFeesPart } from './FeesFirstLoad';

// The strip at the top of Fees (C578): what is still owed, what has been collected, what is overdue and how many families
// have fees past their date. The same figures the page already read (the payments part and the follow-up list); each tile
// opens the tab that explains it. It reads again when a part of the page reports a change (event 'fees:changed').
type Totals = { netMinor: number; paidMinor: number; balanceMinor: number; problems: unknown[] };
type LastRun = { runDate: string; markedOverdue: number; lateFeesRaised: number; problems: number };
const LINK = 'block rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal';

export function FeesSummaryStrip() {
  const { t, lang } = useT();
  const getPayments = useFeesPart('payments', '/api/app/fees/payments');
  const getRecovery = useFeesPart('recovery', '/api/app/fees/recovery');
  const [totals, setTotals] = useState<Totals | null>(null);
  const [overdue, setOverdue] = useState<{ minor: number; count: number } | null>(null);
  const [lastRun, setLastRun] = useState<LastRun | null>(null);
  const [families, setFamilies] = useState<number | null>(null);
  const [month, setMonth] = useState<{ minor: number; count: number } | null>(null);

  const load = useCallback(async () => {
    const [p, r] = await Promise.all([getPayments().catch(() => null), getRecovery().catch(() => null)]);
    const pb = p?.ok ? await p.json().catch(() => null) : null;
    const rb = r?.ok ? await r.json().catch(() => null) : null;
    if (pb) {
      setTotals(pb.totals);
      setOverdue(pb.overdue ?? null);
      setLastRun(pb.lastRun ?? null);
      setMonth(pb.dueThisMonth ?? null);
    }
    if (rb) setFamilies(Array.isArray(rb.followUps) ? rb.followUps.length : null);
  }, [getPayments, getRecovery]);
  useEffect(() => {
    void load();
    // A later read goes to the parts' own addresses, so it is fresh.
    const again = () => void load();
    window.addEventListener('fees:changed', again);
    return () => window.removeEventListener('fees:changed', again);
  }, [load]);

  if (!totals) return null;
  const nightly = lastRun ? t(lastRun.problems > 0 ? 'pay.nightly.problem' : 'pay.nightly', { date: lastRun.runDate, count: lastRun.markedOverdue, late: lastRun.lateFeesRaised }) : t('pay.nightly.none');
  return (
    <section lang={lang} data-fee-totals aria-label={t('c578h.fee.strip')} className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Link href="/app/fees?tab=dues" className={LINK}>
          <StatTile className="h-full" icon="chart" tone="amber" label={t('pay.totals.balance')} value={`₹${minorToRupees(totals.balanceMinor)}`} valueAttrs={{ 'data-fee-balance': '' }} />
        </Link>
        <Link href="/app/fees?tab=dues" className={LINK}>
          <StatTile className="h-full" icon="calendar" tone="sapphire" label={t('c578h.fee.month')} value={month ? `₹${minorToRupees(month.minor)}` : '—'} valueAttrs={{ 'data-fee-month': '' }} note={month ? t('c578h.fee.monthCount', { count: month.count }) : undefined} />
        </Link>
        <Link href="/app/fees?tab=payments" className={LINK}>
          <StatTile className="h-full" icon="check" tone="emerald" label={t('pay.totals.paid')} value={`₹${minorToRupees(totals.paidMinor)}`} note={t('c578h.fee.ofTotal', { amount: minorToRupees(totals.netMinor) })} />
        </Link>
        <Link href="/app/fees?tab=dues" className={LINK}>
          <StatTile className="h-full" icon="alert" tone="coral" label={t('pay.totals.overdue')} value={`₹${minorToRupees(overdue?.minor ?? 0)}`} valueAttrs={{ 'data-fee-overdue': '' }} note={t('pay.totals.overdueCount', { count: overdue?.count ?? 0 })} />
        </Link>
        <Link href="/app/fees?tab=dues" className={LINK}>
          <StatTile className="h-full" icon="users" tone="royal" label={t('c578h.fee.families')} value={families === null ? '—' : String(families)} valueAttrs={{ 'data-fee-families': '' }} />
        </Link>
      </div>
      <p data-fee-nightly className={`text-sm ${lastRun && lastRun.problems > 0 ? 'font-semibold text-red-800' : 'text-slate/70'}`}>{nightly}</p>
      {totals.problems.length > 0 && (
        <p role="alert" className="text-sm font-semibold text-red-800">
          {t('pay.totals.problem', { count: totals.problems.length })}
        </p>
      )}
    </section>
  );
}
