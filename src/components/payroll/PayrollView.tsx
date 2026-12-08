'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { BOX, FIELD, PRIMARY, TAP } from '@/components/staff/leave-parts';
import { Badge } from '@/components/ui/Badge';
import type { MessageKey } from '@/lib/i18n';
import type { PayTab } from '@/lib/payroll/tabs';
import { paiseFromRupees, rupeesText } from '@/lib/payroll/rules';
import type { PayeeCard, RuleRow, RunHeader, RunView, SlabRow } from '@/lib/payroll/store';

// Payroll (C573), for the accountant, the principal and the school admin. Run: draft a month, see what blocks it, check,
// approve, mark paid, the bank file. People and salary: each person's dated heads, which rules apply, the tax carried
// forward, bank details (write-only). Rules: what NetCyberAI has typed, the school's own professional tax table, the loss of
// pay basis. Money is whole paise inside; here it is shown as rupees and paise, and typed the same way.

type Overview = {
  payees: PayeeCard[]; runs: RunHeader[]; rules: RuleRow[]; slabs: SlabRow[]; settings: { lopBasis: string }; unsynced: number;
  bank: { payeeId: string; holderName: string; ifsc: string; accountLast4: string; panLast4: string | null }[]; ownPayeeId: string | null; role: string; me: string;
};
type Note = { ok: boolean; text: string } | null;
const STATE_BADGE: Record<string, 'neutral' | 'warning' | 'success'> = { draft: 'neutral', checked: 'warning', approved: 'success', paid: 'success' };

export const inr = (minor: number) => {
  const [whole, paise] = rupeesText(Math.abs(minor)).split('.');
  return `${minor < 0 ? '-' : ''}₹${Number(whole).toLocaleString('en-IN')}.${paise}`;
};
const bpText = (bp: number) => `${(bp / 100).toFixed(2)}%`;
const monthNow = () => new Date().toISOString().slice(0, 7);

export function PayrollView({ initialTab = 'run' }: { initialTab?: PayTab }) {
  const { t, lang } = useT();
  const [tab, setTabState] = useState<PayTab>(initialTab);
  // The tab is carried in the address (?tab=), kept without a page load.
  const setTab = (next: PayTab) => {
    setTabState(next);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', next);
    window.history.replaceState(null, '', url.toString());
  };
  const [data, setData] = useState<Overview | null>(null);
  const [failed, setFailed] = useState(false);
  const [note, setNote] = useState<Note>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [run, setRun] = useState<RunView | null>(null);

  const load = useCallback(async () => {
    const res = await fetch('/api/app/payroll').catch(() => null);
    const got = res?.ok ? ((await res.json().catch(() => null)) as Overview | null) : null;
    setFailed(!got);
    if (got) setData(got);
  }, []);
  const loadRun = useCallback(async (id: string | null) => {
    if (!id) return setRun(null);
    const res = await fetch(`/api/app/payroll/runs/${id}`).catch(() => null);
    setRun(res?.ok ? ((await res.json().catch(() => null)) as RunView | null) : null);
  }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { void loadRun(open); }, [open, loadRun]);
  // The current month first: its run opens by itself, else the latest one.
  const autoOpened = useRef(false);
  useEffect(() => {
    if (autoOpened.current || !data || data.runs.length === 0) return;
    autoOpened.current = true;
    const latest = [...data.runs].sort((a, b) => b.month.localeCompare(a.month))[0];
    setOpen((data.runs.find((r) => r.month === monthNow()) ?? latest).runId);
  }, [data]);

  const words = (code: string) => {
    const key = `pay.err.${code}` as MessageKey;
    const text = t(key);
    return text === key ? t('pay.err.generic') : text;
  };
  // One call, one plain answer. A refusal says why in words, never a code.
  const send = async (url: string, body: unknown, method = 'POST'): Promise<boolean> => {
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    const ok = Boolean(res?.ok);
    const j = (await res?.json().catch(() => null)) as { code?: string; runId?: string } | null;
    setNote({ ok, text: ok ? t('pay.saved') : words(j?.code ?? (res?.status === 403 ? 'not_allowed' : 'generic')) });
    if (ok) {
      await load();
      if (open) await loadRun(open);
      if (j?.runId) setOpen(j.runId);
    }
    return ok;
  };

  if (failed) return <p role="alert" className={`${BOX} max-w-2xl text-sm text-slate`}>{t('pay.failed')}</p>;
  if (!data) return null;
  const tabs = [['run', 'c578h.pay.tab.month'], ['history', 'c578h.pay.tab.history'], ['people', 'pay.tab.people'], ['rules', 'pay.tab.rules']] as const;

  return (
    <div data-payroll className="flex w-full max-w-6xl flex-col gap-4 text-sm text-slate">
      <div role="tablist" aria-label={t('c578h.pay.tabs')} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {tabs.map(([id, key]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`shrink-0 whitespace-nowrap ${tab === id ? PRIMARY : TAP}`}>{t(key)}</button>
        ))}
      </div>
      {note && <p role="status" data-payroll-note className={`${BOX} ${note.ok ? '' : 'text-coral-deep'}`}>{note.text}</p>}
      {(tab === 'run' || tab === 'history') && <RunTab mode={tab} data={data} run={run} open={open} setOpen={setOpen} send={send} t={t} lang={lang} />}
      {tab === 'people' && <PeopleTab data={data} send={send} t={t} />}
      {tab === 'rules' && <RulesTab data={data} send={send} t={t} />}
    </div>
  );
}

type Send = (url: string, body: unknown, method?: string) => Promise<boolean>;
type Tr = (key: MessageKey, params?: Record<string, string | number>) => string;

function blockerText(t: Tr, b: { code: string; head?: string }) {
  return t(`pay.blocker.${b.code}` as MessageKey, { head: b.head ?? '' });
}

function RunTab({ mode, data, run, open, setOpen, send, t, lang }: { mode: 'run' | 'history'; data: Overview; run: RunView | null; open: string | null; setOpen: (id: string | null) => void; send: Send; t: Tr; lang: string }) {
  const [month, setMonth] = useState(monthNow());
  const [reference, setReference] = useState('');
  const monthWords = (m: string) => new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(new Date(`${m}-01T00:00:00Z`));
  const can = (roles: string[]) => roles.includes(data.role);
  const blocked = run ? run.runBlockers.length > 0 || run.people.some((p) => p.notes.blockers.length > 0) : false;
  const sourceName = (s: string) => t(`pay.source.${s}` as MessageKey);

  return (
    <div className={mode === 'history' ? 'grid gap-4 lg:grid-cols-[18rem_minmax(0,1fr)] lg:items-start' : 'flex flex-col gap-4'}>
      {mode === 'history' && (
        <div className="flex flex-col gap-4">
          <section className={BOX} data-payroll-months>
            <h2 className="text-base font-bold">{t('pay.run.months')}</h2>
            {data.runs.length === 0 && <p>{t('pay.run.none')}</p>}
            <ul className="flex flex-col gap-2">
              {data.runs.map((r) => (
                <li key={r.runId} className="flex flex-wrap items-center gap-2">
                  <button className={TAP} aria-pressed={open === r.runId} onClick={() => setOpen(open === r.runId ? null : r.runId)}>{monthWords(r.month)}</button>
                  <Badge variant={STATE_BADGE[r.state]}>{t(`pay.state.${r.state}` as MessageKey)}</Badge>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
      <div className="flex min-w-0 flex-col gap-4">
        {mode === 'run' && (
          <details open={!run} data-payroll-draft className="rounded-lg border border-slate/10 bg-white">
            <summary className="flex min-h-[44px] cursor-pointer items-center px-4 text-base font-bold">{t('pay.run.draftTitle')}</summary>
            <div className="flex flex-col gap-2 px-4 pb-4">
              <p>{t('pay.run.draftHelp')}</p>
              <div className="flex flex-wrap items-end gap-2">
                <label className="flex flex-col gap-1">{t('pay.run.month')}<input type="month" className={FIELD} value={month} max={monthNow()} onChange={(e) => setMonth(e.target.value)} /></label>
                <button className={PRIMARY} onClick={() => void send('/api/app/payroll/runs', { month })}>{t('pay.run.draft')}</button>
              </div>
            </div>
          </details>
        )}
        {run && <RunSteps run={run} t={t} />}
        {!run && <p data-payroll-no-run className={BOX}>{t('c578h.pay.noRun')}</p>}
      {run && (
        <section className={BOX} data-payroll-run>
          <h2 className="text-base font-bold">{monthWords(run.run.month)} <Badge variant={STATE_BADGE[run.run.state]}>{t(`pay.state.${run.run.state}` as MessageKey)}</Badge></h2>
          <p>{run.run.presenceMode === 'tracked' ? t('pay.run.tracked', { from: run.run.trackingFrom ?? '' }) : t('pay.run.notTracked')}</p>
          <p>{t(run.run.lopBasis === 'working_days' ? 'pay.run.basisWorking' : 'pay.run.basisCalendar')}</p>
          {run.runBlockers.map((b) => <p key={b.code} role="alert" className="text-coral-deep">{t('pay.blocker.attendance_open', { date: 'closedThrough' in b ? (b.closedThrough ?? '') : '' })}</p>)}
          {run.skipped.length > 0 && <p data-payroll-skipped>{t('pay.run.skipped', { names: run.skipped.map((s) => s.name).join(', ') })}</p>}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left">
              <thead><tr><th>{t('pay.col.person')}</th><th>{t('pay.col.gross')}</th><th>{t('pay.col.deductions')}</th><th>{t('pay.col.net')}</th><th /></tr></thead>
              <tbody>
                {run.people.map((p) => (
                  <tr key={p.payeeId} className="border-t border-slate/10 align-top">
                    <td className="py-2">
                      <strong>{p.name}</strong>
                      {p.notes.blockers.map((b, i) => <div key={i} role="alert" className="text-coral-deep">{blockerText(t, b)}</div>)}
                      {p.notes.warnings.map((w, i) => <div key={i}>{t('pay.warn.starts_mid_month', { head: w.head, date: w.date })}</div>)}
                      {p.lines.filter((l) => l.source === 'lop').map((l, i) => <div key={i}>{t('pay.run.lopLine', { days: l.lopDays ?? 0, basis: l.basisDays ?? 0 })}{p.notes.lopSource === 'typed' && p.notes.lopReason ? ` (${p.notes.lopReason})` : ''}</div>)}
                      {p.lines.filter((l) => l.note === 'above_ceiling').map((l, i) => <div key={i}>{t('pay.run.aboveCeiling', { head: l.headName })}</div>)}
                    </td>
                    <td className="py-2">{inr(p.grossMinor)}</td><td className="py-2">{inr(p.deductionsMinor)}</td><td className="py-2 font-semibold">{inr(p.netMinor)}</td>
                    <td className="py-2">{(run.run.state === 'approved' || run.run.state === 'paid') && <a className={TAP + ' inline-flex items-center'} href={`/app/payroll/payslip?run=${run.run.runId}&person=${p.payeeId}`}>{t('pay.run.payslip')}</a>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p data-payroll-totals><strong>{t('pay.col.gross')}</strong> {inr(run.totals.grossMinor)} · <strong>{t('pay.col.deductions')}</strong> {inr(run.totals.deductionsMinor)} · <strong>{t('pay.col.net')}</strong> {inr(run.totals.netMinor)}</p>
          {Object.keys(run.totals.bySource).length > 0 && (
            <p data-payroll-rules>{Object.entries(run.totals.bySource).map(([s, v]) => `${sourceName(s)} ${inr(v)}${run.totals.employerBySource[s] ? ` (${t('pay.run.employer')} ${inr(run.totals.employerBySource[s])})` : ''}`).join(' · ')}</p>
          )}
          {run.run.state === 'draft' && <DraftTools run={run} send={send} t={t} />}
          <div className="flex flex-wrap gap-2">
            {run.run.state === 'draft' && <button className={TAP} onClick={() => void send('/api/app/payroll/runs', { month: run.run.month })}>{t('pay.run.again')}</button>}
            {run.run.state === 'draft' && can(['accountant', 'school_admin']) && <button className={PRIMARY} disabled={blocked} onClick={() => void send(`/api/app/payroll/runs/${run.run.runId}/step`, { action: 'check' })}>{t('pay.run.check')}</button>}
            {run.run.state === 'checked' && <button className={TAP} onClick={() => void send(`/api/app/payroll/runs/${run.run.runId}/step`, { action: 'send_back' })}>{t('pay.run.sendBack')}</button>}
            {run.run.state === 'checked' && can(['principal', 'school_admin']) && (
              <button className={PRIMARY} disabled={blocked || run.run.checkedBy === data.me} onClick={() => void send(`/api/app/payroll/runs/${run.run.runId}/step`, { action: 'approve' })}>{t('pay.run.approve')}</button>
            )}
          </div>
          {run.run.state === 'checked' && run.run.checkedBy === data.me && <p>{t('pay.run.samePerson')}</p>}
          {blocked && (run.run.state === 'draft' || run.run.state === 'checked') && <p role="alert" className="text-coral-deep">{t('pay.run.blockedNote')}</p>}
          {run.run.state === 'approved' && can(['accountant', 'school_admin']) && (
            <div className="flex flex-wrap items-end gap-2">
              <label className="flex flex-col gap-1">{t('pay.run.reference')}<input className={FIELD} value={reference} maxLength={100} onChange={(e) => setReference(e.target.value)} /></label>
              <button className={PRIMARY} disabled={reference.trim() === ''} onClick={() => void send(`/api/app/payroll/runs/${run.run.runId}/step`, { action: 'paid', reference })}>{t('pay.run.markPaid')}</button>
            </div>
          )}
          {run.run.state === 'paid' && <p>{t('pay.run.paidOn', { ref: run.run.paidRef ?? '' })}</p>}
          {(run.run.state === 'approved' || run.run.state === 'paid') && can(['accountant', 'school_admin']) && (
            <div className="flex flex-col gap-1">
              <a className={`${TAP} inline-flex w-fit items-center`} href={`/api/app/payroll/runs/${run.run.runId}/bank-file`} data-payroll-bank-file>{t('pay.run.bankFile')}</a>
              <p>{t('pay.run.bankNote')}</p>
              <a className="underline" href={`/api/app/payroll/runs/${run.run.runId}/bank-file?skipMissing=1`}>{t('pay.run.bankSkip')}</a>
            </div>
          )}
          <details>
            <summary>{t('pay.run.history')}</summary>
            <ul>{run.history.map((h, i) => <li key={i}>{`${new Date(h.at).toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN')} · ${t(`pay.hist.${h.action}` as MessageKey)} · ${t(`role.${h.role}` as MessageKey)}${h.note ? ` · ${h.note}` : ''}`}</li>)}</ul>
          </details>
        </section>
      )}
      </div>
    </div>
  );
}

// The month's steps, taken from its state and its blockers: where this month stands and what comes next.
function RunSteps({ run, t }: { run: RunView; t: Tr }) {
  const state = run.run.state;
  const rank = { draft: 0, checked: 1, approved: 2, paid: 3 }[state] ?? 0;
  const attendanceOpen = run.runBlockers.length > 0;
  const steps: { id: string; label: MessageKey; done: boolean }[] = [
    { id: 'attendance', label: 'c578h.pay.step.attendance', done: !attendanceOpen },
    { id: 'sheet', label: 'c578h.pay.step.sheet', done: true },
    { id: 'review', label: 'c578h.pay.step.review', done: rank >= 1 },
    { id: 'approve', label: 'c578h.pay.step.approve', done: rank >= 2 },
    { id: 'paid', label: 'c578h.pay.step.paid', done: rank >= 3 },
  ];
  const current = steps.findIndex((s) => !s.done);
  return (
    <ol aria-label={t('c578h.pay.steps')} data-payroll-steps className="flex gap-2 overflow-x-auto pb-1 lg:grid lg:grid-cols-5 lg:overflow-visible">
      {steps.map((s, i) => (
        <li key={s.id} data-step={s.id} aria-current={i === current ? 'step' : undefined} className={`flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold lg:shrink ${s.done ? 'border-emerald/40 bg-emerald/10 text-slate' : i === current ? 'border-royal bg-royal/10 text-royal-deep' : 'border-slate/20 bg-white text-slate/80'}`}>
          <span aria-hidden className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-xs">{s.done ? '✓' : i + 1}</span>
          <span className="whitespace-nowrap">{t(s.label)}</span>
          <span className="sr-only">{t(s.done ? 'c578h.pay.step.done' : i === current ? 'c578h.pay.step.now' : 'c578h.pay.step.later')}</span>
        </li>
      ))}
    </ol>
  );
}

// Typed loss-of-pay days (for a person attendance does not cover) and one-off lines, while a month is a draft.
function DraftTools({ run, send, t }: { run: RunView; send: Send; t: Tr }) {
  const [lop, setLop] = useState({ payeeId: '', days: '', reason: '' });
  const [adj, setAdj] = useState({ payeeId: '', headName: '', kind: 'earning', amount: '', reason: '' });
  const people = run.people;
  const amount = paiseFromRupees(adj.amount);
  return (
    <div className="flex flex-col gap-3" data-payroll-draft-tools>
      <details>
        <summary className="font-semibold">{t('pay.lop.title')}</summary>
        <p>{run.run.presenceMode === 'tracked' ? t('pay.lop.trackedHelp') : t('pay.lop.help')}</p>
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1">{t('pay.col.person')}<select className={FIELD} value={lop.payeeId} onChange={(e) => setLop({ ...lop, payeeId: e.target.value })}><option value="" />{people.map((p) => <option key={p.payeeId} value={p.payeeId}>{p.name}</option>)}</select></label>
          <label className="flex flex-col gap-1">{t('pay.lop.days')}<input className={`${FIELD} w-24`} inputMode="numeric" value={lop.days} onChange={(e) => setLop({ ...lop, days: e.target.value })} /></label>
          <label className="flex flex-col gap-1">{t('pay.lop.reason')}<input className={FIELD} value={lop.reason} maxLength={300} onChange={(e) => setLop({ ...lop, reason: e.target.value })} /></label>
          <button className={TAP} disabled={!lop.payeeId || !/^\d{1,2}$/.test(lop.days)} onClick={() => void send(`/api/app/payroll/runs/${run.run.runId}/lop`, { payeeId: lop.payeeId, days: Number(lop.days), reason: lop.reason })}>{t('pay.lop.save')}</button>
          <button className={TAP} disabled={!lop.payeeId} onClick={() => void send(`/api/app/payroll/runs/${run.run.runId}/lop`, { payeeId: lop.payeeId, days: null, reason: '' })}>{t('pay.lop.remove')}</button>
        </div>
      </details>
      <details>
        <summary className="font-semibold">{t('pay.adj.title')}</summary>
        <p>{t('pay.adj.help')}</p>
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1">{t('pay.col.person')}<select className={FIELD} value={adj.payeeId} onChange={(e) => setAdj({ ...adj, payeeId: e.target.value })}><option value="" />{people.map((p) => <option key={p.payeeId} value={p.payeeId}>{p.name}</option>)}</select></label>
          <label className="flex flex-col gap-1">{t('pay.head.name')}<input className={FIELD} value={adj.headName} maxLength={60} onChange={(e) => setAdj({ ...adj, headName: e.target.value })} /></label>
          <label className="flex flex-col gap-1">{t('pay.head.kind')}<select className={FIELD} value={adj.kind} onChange={(e) => setAdj({ ...adj, kind: e.target.value })}><option value="earning">{t('pay.kind.earning')}</option><option value="deduction">{t('pay.kind.deduction')}</option></select></label>
          <label className="flex flex-col gap-1">{t('pay.head.amount')}<input className={`${FIELD} w-32`} inputMode="decimal" value={adj.amount} onChange={(e) => setAdj({ ...adj, amount: e.target.value })} /></label>
          <label className="flex flex-col gap-1">{t('pay.lop.reason')}<input className={FIELD} value={adj.reason} maxLength={300} onChange={(e) => setAdj({ ...adj, reason: e.target.value })} /></label>
          <button className={TAP} disabled={!adj.payeeId || !adj.headName.trim() || !amount || amount < 1} onClick={() => void send(`/api/app/payroll/runs/${run.run.runId}/adjustments`, { payeeId: adj.payeeId, headName: adj.headName, kind: adj.kind, amountMinor: amount, reason: adj.reason }).then((ok) => ok && setAdj({ ...adj, headName: '', amount: '', reason: '' }))}>{t('pay.adj.add')}</button>
        </div>
        <ul>
          {run.adjustments.map((a) => (
            <li key={a.adjustmentId}>{`${people.find((p) => p.payeeId === a.payeeId)?.name ?? ''} · ${a.headName} · ${t(`pay.kind.${a.kind}` as MessageKey)} ${inr(a.amountMinor)} · ${a.reason}`}{' '}
              <button className="underline" onClick={() => void send(`/api/app/payroll/runs/${run.run.runId}/adjustments`, { adjustmentId: a.adjustmentId }, 'DELETE')}>{t('pay.adj.remove')}</button></li>
          ))}
        </ul>
      </details>
    </div>
  );
}

function PeopleTab({ data, send, t }: { data: Overview; send: Send; t: Tr }) {
  const [name, setName] = useState('');
  const [designation, setDesignation] = useState('');
  useEffect(() => {
    if (data.unsynced > 0) void send('/api/app/payroll/payees', { action: 'sync' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.unsynced]);
  return (
    <div className="flex flex-col gap-4">
      <section className={BOX}>
        <h2 className="text-base font-bold">{t('pay.people.addTitle')}</h2>
        <p>{t('pay.people.addHelp')}</p>
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1">{t('pay.people.name')}<input className={FIELD} value={name} maxLength={120} onChange={(e) => setName(e.target.value)} /></label>
          <label className="flex flex-col gap-1">{t('pay.people.designation')}<input className={FIELD} value={designation} maxLength={80} onChange={(e) => setDesignation(e.target.value)} /></label>
          <button className={TAP} disabled={!name.trim()} onClick={() => void send('/api/app/payroll/payees', { action: 'add', name, designation }).then((ok) => ok && (setName(''), setDesignation('')))}>{t('pay.people.add')}</button>
        </div>
      </section>
      {data.payees.map((p) => <PersonCard key={p.payeeId} p={p} data={data} send={send} t={t} />)}
    </div>
  );
}

function PersonCard({ p, data, send, t }: { p: PayeeCard; data: Overview; send: Send; t: Tr }) {
  const own = p.payeeId === data.ownPayeeId;
  const bank = data.bank.find((b) => b.payeeId === p.payeeId);
  const [head, setHead] = useState({ headName: '', kind: 'earning', calc: 'fixed', amount: '', percent: '', of: '', counts: false, from: new Date().toISOString().slice(0, 10) });
  const [tds, setTds] = useState(rupeesText(p.flags.tdsMinor));
  const [ptState, setPtState] = useState(p.flags.ptState ?? '');
  const [bk, setBk] = useState({ holderName: p.name, ifsc: '', accountNumber: '', pan: '' });
  const amount = paiseFromRupees(head.amount);
  const percent = /^\d{1,3}(\.\d{1,2})?$/.test(head.percent) ? Math.round(Number(head.percent) * 100) : null;
  const flag = (k: 'pfApplicable' | 'esiApplicable' | 'ptApplicable', v: boolean) => void send('/api/app/payroll/flags', { payeeId: p.payeeId, [k]: v });
  return (
    <section className={BOX} data-payee={p.payeeId}>
      <h2 className="text-base font-bold">{p.name} {!p.active && <Badge>{t('pay.people.inactive')}</Badge>}</h2>
      <p>{p.role ? t(`role.${p.role}` as MessageKey) : (p.designation ?? t('pay.people.noLogin'))}</p>
      <button className={`${TAP} w-fit`} onClick={() => void send('/api/app/payroll/payees', { action: 'active', payeeId: p.payeeId, active: !p.active })}>{p.active ? t('pay.people.makeInactive') : t('pay.people.makeActive')}</button>
      {own && <p data-payroll-own>{t('pay.people.own')}</p>}
      <h3 className="font-semibold">{t('pay.head.title')}</h3>
      {p.heads.length === 0 && <p>{t('pay.head.none')}</p>}
      <ul>{p.heads.map((h) => <li key={h.lineId}>{`${h.headName} · ${t(`pay.kind.${h.kind}` as MessageKey)} · ${h.calc === 'fixed' ? inr(h.amountMinor ?? 0) : `${bpText(h.percentBp ?? 0)} ${t('pay.head.of')} ${(h.ofHeads ?? []).join(', ')}`} · ${t('pay.head.from')} ${h.effectiveFrom}${h.countsForStatutory ? ` · ${t('pay.head.counts')}` : ''}`}</li>)}</ul>
      {!own && (
        <details>
          <summary className="font-semibold">{t('pay.head.add')}</summary>
          <div className="flex flex-wrap items-end gap-2">
            <label className="flex flex-col gap-1">{t('pay.head.name')}<input className={FIELD} value={head.headName} maxLength={60} onChange={(e) => setHead({ ...head, headName: e.target.value })} /></label>
            <label className="flex flex-col gap-1">{t('pay.head.kind')}<select className={FIELD} value={head.kind} onChange={(e) => setHead({ ...head, kind: e.target.value })}><option value="earning">{t('pay.kind.earning')}</option><option value="deduction">{t('pay.kind.deduction')}</option></select></label>
            <label className="flex flex-col gap-1">{t('pay.head.calc')}<select className={FIELD} value={head.calc} onChange={(e) => setHead({ ...head, calc: e.target.value })}><option value="fixed">{t('pay.head.fixed')}</option><option value="percent">{t('pay.head.percent')}</option></select></label>
            {head.calc === 'fixed' ? (
              <label className="flex flex-col gap-1">{t('pay.head.amount')}<input className={`${FIELD} w-32`} inputMode="decimal" value={head.amount} onChange={(e) => setHead({ ...head, amount: e.target.value })} /></label>
            ) : (
              <>
                <label className="flex flex-col gap-1">{t('pay.head.percentValue')}<input className={`${FIELD} w-24`} inputMode="decimal" value={head.percent} onChange={(e) => setHead({ ...head, percent: e.target.value })} /></label>
                <label className="flex flex-col gap-1">{t('pay.head.ofHeads')}<input className={FIELD} value={head.of} onChange={(e) => setHead({ ...head, of: e.target.value })} /></label>
              </>
            )}
            <label className="flex flex-col gap-1">{t('pay.head.from')}<input type="date" className={FIELD} value={head.from} onChange={(e) => setHead({ ...head, from: e.target.value })} /></label>
            {head.kind === 'earning' && <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" checked={head.counts} onChange={(e) => setHead({ ...head, counts: e.target.checked })} />{t('pay.head.countsHelp')}</label>}
            <button className={TAP} disabled={!head.headName.trim() || (head.calc === 'fixed' ? amount === null : percent === null || !head.of.trim())}
              onClick={() => void send('/api/app/payroll/salary-lines', { payeeId: p.payeeId, headName: head.headName, kind: head.kind, calc: head.calc, effectiveFrom: head.from, countsForStatutory: head.counts, ...(head.calc === 'fixed' ? { amountMinor: amount } : { percentBp: percent, ofHeads: head.of.split(',').map((x) => x.trim()).filter(Boolean) }) }).then((ok) => ok && setHead({ ...head, headName: '', amount: '', percent: '', of: '' }))}>{t('pay.head.save')}</button>
          </div>
        </details>
      )}
      {!own && (
        <details>
          <summary className="font-semibold">{t('pay.flags.title')}</summary>
          <div className="flex flex-col gap-2">
            <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" checked={p.flags.pfApplicable} onChange={(e) => flag('pfApplicable', e.target.checked)} />{t('pay.flags.pf')}</label>
            <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" checked={p.flags.esiApplicable} onChange={(e) => flag('esiApplicable', e.target.checked)} />{t('pay.flags.esi')}</label>
            <div className="flex flex-wrap items-end gap-2">
              <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" checked={p.flags.ptApplicable} disabled={!p.flags.ptState && ptState.trim().length < 2} onChange={(e) => void send('/api/app/payroll/flags', { payeeId: p.payeeId, ptApplicable: e.target.checked, ptState })} />{t('pay.flags.pt')}</label>
              <label className="flex flex-col gap-1">{t('pay.flags.ptState')}<input className={FIELD} value={ptState} maxLength={60} onChange={(e) => setPtState(e.target.value)} /></label>
              <button className={TAP} onClick={() => void send('/api/app/payroll/flags', { payeeId: p.payeeId, ptState: ptState.trim() || null })}>{t('pay.flags.saveState')}</button>
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <label className="flex flex-col gap-1">{t('pay.flags.tds')}<input className={`${FIELD} w-32`} inputMode="decimal" value={tds} onChange={(e) => setTds(e.target.value)} /></label>
              <button className={TAP} disabled={paiseFromRupees(tds) === null} onClick={() => void send('/api/app/payroll/flags', { payeeId: p.payeeId, tdsMinor: paiseFromRupees(tds) })}>{t('pay.flags.saveTds')}</button>
            </div>
            <p>{t('pay.flags.help')}</p>
          </div>
        </details>
      )}
      <details>
        <summary className="font-semibold">{t('pay.bank.title')}</summary>
        <p data-payroll-bank-saved>{bank ? t('pay.bank.saved', { last4: bank.accountLast4, ifsc: bank.ifsc }) + (bank.panLast4 ? ` · ${t('pay.bank.pan', { last4: bank.panLast4 })}` : '') : t('pay.bank.none')}</p>
        <p>{t('pay.bank.help')}</p>
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1">{t('pay.bank.holder')}<input className={FIELD} value={bk.holderName} maxLength={120} onChange={(e) => setBk({ ...bk, holderName: e.target.value })} /></label>
          <label className="flex flex-col gap-1">{t('pay.bank.ifsc')}<input className={FIELD} value={bk.ifsc} maxLength={11} autoComplete="off" onChange={(e) => setBk({ ...bk, ifsc: e.target.value.toUpperCase() })} /></label>
          <label className="flex flex-col gap-1">{t('pay.bank.account')}<input className={FIELD} value={bk.accountNumber} inputMode="numeric" autoComplete="off" onChange={(e) => setBk({ ...bk, accountNumber: e.target.value })} /></label>
          <label className="flex flex-col gap-1">{t('pay.bank.panField')}<input className={FIELD} value={bk.pan} maxLength={10} autoComplete="off" onChange={(e) => setBk({ ...bk, pan: e.target.value.toUpperCase() })} /></label>
          <button className={TAP} disabled={!bk.holderName.trim() || !bk.ifsc || !bk.accountNumber}
            onClick={() => void send('/api/app/payroll/bank', { payeeId: p.payeeId, holderName: bk.holderName, ifsc: bk.ifsc, accountNumber: bk.accountNumber, pan: bk.pan || null }).then((ok) => ok && setBk({ ...bk, ifsc: '', accountNumber: '', pan: '' }))}>{t('pay.bank.save')}</button>
        </div>
      </details>
    </section>
  );
}

function RulesTab({ data, send, t }: { data: Overview; send: Send; t: Tr }) {
  const [pt, setPt] = useState({ state: '', from: new Date().toISOString().slice(0, 10), source: '', rows: [{ from: '', to: '', amount: '' }] });
  const sourceLine = (r: { source: string; effectiveFrom: string }) => `${t('pay.head.from')} ${r.effectiveFrom} · ${r.source}`;
  const parsed = pt.rows.map((r) => ({ fromMinor: paiseFromRupees(r.from), toMinor: r.to.trim() === '' ? null : paiseFromRupees(r.to), amountMinor: paiseFromRupees(r.amount), badTo: r.to.trim() !== '' && paiseFromRupees(r.to) === null }));
  const okRows = parsed.every((r) => r.fromMinor !== null && r.amountMinor !== null && !r.badTo);
  const states = Array.from(new Set(data.slabs.map((s) => `${s.state}|${s.effectiveFrom}|${s.schoolId ?? ''}`)));
  return (
    <div className="flex flex-col gap-4">
      <section className={BOX}>
        <h2 className="text-base font-bold">{t('pay.settings.title')}</h2>
        <label className="flex flex-col gap-1">{t('pay.settings.basis')}
          <select className={FIELD} value={data.settings.lopBasis} onChange={(e) => void send('/api/app/payroll/settings', { lopBasis: e.target.value })}>
            <option value="calendar_days">{t('pay.settings.calendar')}</option><option value="working_days">{t('pay.settings.working')}</option>
          </select>
        </label>
      </section>
      <section className={BOX} data-payroll-rules-list>
        <h2 className="text-base font-bold">{t('pay.rules.title')}</h2>
        <p>{t('pay.rules.help')}</p>
        {(['pf', 'esi'] as const).map((kind) => {
          const list = data.rules.filter((r) => r.kind === kind);
          return (
            <div key={kind}>
              <h3 className="font-semibold">{t(`pay.rules.${kind}` as MessageKey)}</h3>
              {list.length === 0 && <p role="status" className="text-coral-deep">{t('pay.rules.missing')}</p>}
              <ul>{list.map((r) => <li key={r.ruleId}>{`${t('pay.rules.employee')} ${bpText(r.employeeBp)} · ${t('pay.rules.employer')} ${bpText(r.employerBp)} · ${r.wageCeilingMinor === null ? t('pay.rules.noCeiling') : `${t(r.ceilingMode === 'cap' ? 'pay.rules.cap' : 'pay.rules.cutoff')} ${inr(r.wageCeilingMinor)}`} · ${sourceLine(r)}`}</li>)}</ul>
            </div>
          );
        })}
        <h3 className="font-semibold">{t('pay.rules.pt')}</h3>
        {states.length === 0 && <p role="status" className="text-coral-deep">{t('pay.rules.ptMissing')}</p>}
        {states.map((key) => {
          const [state, from, scope] = key.split('|');
          const rows = data.slabs.filter((s) => s.state === state && s.effectiveFrom === from && (s.schoolId ?? '') === scope);
          return (
            <div key={key}>
              <strong>{state}</strong> · {scope ? t('pay.rules.ownTable') : t('pay.rules.platformTable')} · {sourceLine(rows[0])}
              <ul>{rows.map((s) => <li key={s.slabId}>{`${inr(s.fromMinor)} – ${s.toMinor === null ? t('pay.rules.andAbove') : inr(s.toMinor)} : ${inr(s.amountMinor)}`}</li>)}</ul>
            </div>
          );
        })}
      </section>
      <section className={BOX}>
        <h2 className="text-base font-bold">{t('pay.pt.addTitle')}</h2>
        <p>{t('pay.pt.addHelp')}</p>
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1">{t('pay.flags.ptState')}<input className={FIELD} value={pt.state} maxLength={60} onChange={(e) => setPt({ ...pt, state: e.target.value })} /></label>
          <label className="flex flex-col gap-1">{t('pay.head.from')}<input type="date" className={FIELD} value={pt.from} onChange={(e) => setPt({ ...pt, from: e.target.value })} /></label>
          <label className="flex flex-col gap-1">{t('pay.pt.source')}<input className={FIELD} value={pt.source} maxLength={500} onChange={(e) => setPt({ ...pt, source: e.target.value })} /></label>
        </div>
        {pt.rows.map((r, i) => (
          <div key={i} className="flex flex-wrap items-end gap-2">
            <label className="flex flex-col gap-1">{t('pay.pt.from')}<input className={`${FIELD} w-32`} inputMode="decimal" value={r.from} onChange={(e) => setPt({ ...pt, rows: pt.rows.map((x, j) => (j === i ? { ...x, from: e.target.value } : x)) })} /></label>
            <label className="flex flex-col gap-1">{t('pay.pt.to')}<input className={`${FIELD} w-32`} inputMode="decimal" value={r.to} onChange={(e) => setPt({ ...pt, rows: pt.rows.map((x, j) => (j === i ? { ...x, to: e.target.value } : x)) })} /></label>
            <label className="flex flex-col gap-1">{t('pay.pt.amount')}<input className={`${FIELD} w-32`} inputMode="decimal" value={r.amount} onChange={(e) => setPt({ ...pt, rows: pt.rows.map((x, j) => (j === i ? { ...x, amount: e.target.value } : x)) })} /></label>
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <button className={TAP} onClick={() => setPt({ ...pt, rows: [...pt.rows, { from: '', to: '', amount: '' }] })}>{t('pay.pt.addRow')}</button>
          <button className={PRIMARY} disabled={!okRows || pt.state.trim().length < 2 || pt.source.trim().length < 10}
            onClick={() => void send('/api/app/payroll/pt', { state: pt.state, effectiveFrom: pt.from, source: pt.source, slabs: parsed.map((r) => ({ fromMinor: r.fromMinor, toMinor: r.toMinor, amountMinor: r.amountMinor })) })}>{t('pay.pt.save')}</button>
        </div>
      </section>
    </div>
  );
}
