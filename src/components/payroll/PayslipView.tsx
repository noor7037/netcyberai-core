'use client';

import { useEffect, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { BOX, PRIMARY } from '@/components/staff/leave-parts';
import type { MessageKey } from '@/lib/i18n';
import type { Payslip, RunLine } from '@/lib/payroll/store';
import { inr } from './PayrollView';

// One payslip (C573), on screen and printable: every earning and deduction as the month was worked out, the loss of pay
// with its days, the arrears with the month they are for, and the net. A member of staff opens only their own; the office
// may open anyone's from the month. It is the same figures the bank file is written from.

const headWords = (t: (k: MessageKey, p?: Record<string, string | number>) => string, l: RunLine) => {
  if (l.source === 'salary' || l.source === 'adjustment') return l.headName;
  const base = t(`pay.source.${l.source}` as MessageKey);
  if (l.source === 'lop') return `${base} (${l.lopDays ?? 0} / ${l.basisDays ?? 0})`;
  if (l.source === 'arrears' && l.forMonth) return `${base} ${l.forMonth.slice(0, 7)}`;
  return base;
};

export function PayslipView({ runId, payeeId }: { runId: string; payeeId: string | null }) {
  const { t, lang } = useT();
  const [slip, setSlip] = useState<Payslip | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    void (async () => {
      const res = await fetch(`/api/app/payroll/payslip?runId=${runId}${payeeId ? `&payeeId=${payeeId}` : ''}`).catch(() => null);
      const got = res?.ok ? ((await res.json().catch(() => null)) as Payslip | null) : null;
      setFailed(!got);
      if (got) setSlip(got);
    })();
  }, [runId, payeeId]);
  if (failed) return <p role="alert" className={`${BOX} max-w-2xl`}>{t('pay.slip.failed')}</p>;
  if (!slip) return null;
  const month = new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(new Date(`${slip.month}-01T00:00:00Z`));
  const rows = (lines: RunLine[]) => lines.map((l, i) => <tr key={i} className="border-t border-slate/10"><td className="py-1">{headWords(t, l)}</td><td className="py-1 text-right">{inr(l.amountMinor)}</td></tr>);
  return (
    <article data-payslip className="flex w-full max-w-2xl flex-col gap-3 rounded-lg border border-slate/10 bg-white p-4 text-sm text-slate print:border-0">
      <header>
        <h2 className="text-lg font-bold">{slip.schoolName}</h2>
        <p>{t('pay.slip.for', { month })}</p>
        <p><strong>{slip.name}</strong>{slip.designation ? ` · ${slip.designation}` : ''}</p>
      </header>
      <table className="w-full"><caption className="text-left font-semibold">{t('pay.slip.earnings')}</caption><tbody>{rows(slip.earnings)}</tbody></table>
      <table className="w-full"><caption className="text-left font-semibold">{t('pay.slip.deductions')}</caption><tbody>{slip.deductions.length ? rows(slip.deductions) : <tr><td className="py-1">{t('pay.slip.noDeductions')}</td><td /></tr>}</tbody></table>
      <p data-payslip-totals className="flex flex-wrap gap-4"><span>{t('pay.col.gross')} {inr(slip.grossMinor)}</span><span>{t('pay.col.deductions')} {inr(slip.deductionsMinor)}</span><strong>{t('pay.col.net')} {inr(slip.netMinor)}</strong></p>
      <p>{slip.state === 'paid' ? t('pay.slip.paid') : t('pay.slip.approved')}</p>
      <button className={`${PRIMARY} w-fit print:hidden`} onClick={() => window.print()}>{t('pay.slip.print')}</button>
    </article>
  );
}

// "My payslips" on My account: the approved and paid months, each opening its payslip.
export function MyPayslipsPanel() {
  const { t, lang } = useT();
  const [months, setMonths] = useState<{ runId: string; month: string; state: string; netMinor: number }[] | null>(null);
  useEffect(() => {
    void (async () => {
      const res = await fetch('/api/app/payroll/payslip').catch(() => null);
      const got = res?.ok ? ((await res.json().catch(() => null)) as { months: { runId: string; month: string; state: string; netMinor: number }[] } | null) : null;
      setMonths(got?.months ?? []);
    })();
  }, []);
  if (!months || months.length === 0) return null;
  return (
    <section data-my-payslips className={`${BOX} max-w-2xl text-sm text-slate`}>
      <h2 className="text-base font-bold">{t('pay.my.title')}</h2>
      <ul className="flex flex-col gap-2">
        {months.map((m) => (
          <li key={m.runId}><a className="inline-flex min-h-[44px] items-center underline" href={`/app/payroll/payslip?run=${m.runId}`}>{new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(new Date(`${m.month}-01T00:00:00Z`))}</a> · {inr(m.netMinor)}</li>
        ))}
      </ul>
    </section>
  );
}
