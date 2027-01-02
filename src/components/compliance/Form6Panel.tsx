'use client';

import { useCallback, useEffect, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { InfoTip } from '@/components/app-ui/InfoTip';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Switch } from '@/components/ui/Switch';
import type { ClassRise, Figure, Form6Advisory } from '@/lib/compliance/form6';
import { minorToRupees } from '@/lib/fees/money';
import type { MessageKey } from '@/lib/i18n';
import { CARD, dayFormat, PRIMARY, refusal, send, TAP } from './desk-client';

// Form 6 fee data (C227): exactly what src/lib/compliance/form6.ts's computeForm6Advisory works out from the school's
// fee structures, read from its own route (/api/app/compliance/form6), or handed in by the page (`initial`). Nothing
// is worked out again here: each class's recurring fee this year and the year before, its rise, and the CPI and filing
// deadline with where they come from.
//
// On the compliance desk the office ENTERS the CPI and the filing deadline (C230-A, C232 part B): each with the https
// address of its source and the day it was read, never a default number; who entered it and when are the database's.
// On the Fees page (`place="fees"`) the accountant reads the same advisory, read-only, and nothing when Form 6 does not
// apply to the school.

// A percent as a person writes it: at most two places, no floating-point tail (4.31 + 5 shows 9.31).
const pct = (x: number | null) => (x === null ? '' : String(Number(x.toFixed(2))));
// A source as a link shows its site; the whole address is the link itself.
const siteOf = (url: string) => {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' ? u.hostname : null;
  } catch {
    return null;
  }
};
type Form = { value: string; source: string; readOn: string };
const ERRORS: Record<string, MessageKey> = {
  percent: 'cdk.f6.err.percent',
  deadline: 'cdk.f6.err.deadline',
  source: 'cdk.f6.err.source',
  read_on: 'cdk.f6.err.read_on',
  future: 'cdk.f6.err.future',
  not_haryana: 'cdk.f6.notHaryana',
  aadhaar: 'cdk.err.aadhaar',
  unchanged: 'cdk.err.unchanged',
  no_year: 'cdk.f6.none',
};

// A figure's own form as it stands: what was entered before, or empty.
const formOf = (data: Form6Advisory, figure: Figure): Form =>
  figure === 'cpi'
    ? { value: data.cpiPercent === null ? '' : pct(data.cpiPercent), source: data.cpiSource ?? '', readOn: data.cpiReadOn ?? '' }
    : { value: data.filingDeadline ?? '', source: data.filingDeadlineSource ?? '', readOn: data.filingDeadlineReadOn ?? '' };

const VERDICT: Record<Form6Advisory['cpiState'], { tone: 'warning' | 'danger' | 'success'; words: MessageKey }> = {
  unknown: { tone: 'warning', words: 'cdk.f6.noCpi' },
  no_comparison: { tone: 'warning', words: 'cdk.f6.cannotTell' },
  within_advisory: { tone: 'success', words: 'cdk.f6.within' },
  above_advisory: { tone: 'danger', words: 'cdk.f6.above' },
};

// Each class's yearly fee, the year before's, and the rise (C715): the largest rise first, the first few in sight. A
// class with no fee for the year before has nothing to be compared with, and says so.
const ROWS_IN_SIGHT = 5;
function Rises({ data }: { data: Form6Advisory }) {
  const { t } = useT();
  if (data.classes.length === 0) return <p data-cdk-f6="none" className="rounded-md bg-off-white px-3 py-2">{t('cdk.f6.none')}</p>;
  const rows = [...data.classes].sort((a, b) => (b.risePercent ?? -Infinity) - (a.risePercent ?? -Infinity));
  const limit = data.permissibleIncreasePercent;
  const line = (c: ClassRise) => {
    const above = limit !== null && c.risePercent !== null && c.risePercent > limit;
    return (
      <li key={c.classId} data-cdk-f6-class={above ? 'above' : c.risePercent === null ? 'none' : 'ok'} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-3 py-2">
        <span className="font-semibold">{c.className}</span>
        <span className="flex flex-wrap items-baseline gap-x-3 tabular-nums">
          <span className="text-slate/70">{c.lastYearMinor === null ? t('cdk.f6.newFee', { now: `₹${minorToRupees(c.thisYearMinor)}` }) : t('cdk.f6.fromTo', { before: `₹${minorToRupees(c.lastYearMinor)}`, now: `₹${minorToRupees(c.thisYearMinor)}` })}</span>
          {c.risePercent !== null && <span className={`font-bold ${above ? 'text-red-800' : ''}`}>{c.risePercent > 0 ? '+' : ''}{pct(Math.round(c.risePercent * 10) / 10)}%{above && <> · {t('cdk.f6.overLimit')}</>}</span>}
        </span>
      </li>
    );
  };
  const list = 'divide-y divide-slate/10 rounded-md bg-off-white';
  return (
    <div className="flex flex-col gap-2">
      <p className="text-slate/70">{t('cdk.f6.perClass', { year: data.year ?? '' })}</p>
      <ul className={list}>{rows.slice(0, ROWS_IN_SIGHT).map(line)}</ul>
      {rows.length > ROWS_IN_SIGHT && (
        <details>
          <summary className="inline-flex min-h-[44px] cursor-pointer items-center font-semibold text-sapphire">{t('cdk.f6.moreClasses', { n: rows.length - ROWS_IN_SIGHT })}</summary>
          <ul className={list}>{rows.slice(ROWS_IN_SIGHT).map(line)}</ul>
        </details>
      )}
    </div>
  );
}

// `only`: one figure's own form, opened from the desk's list (C691); saved or cancelled, `onDone` goes back to it.
export function Form6Panel({ initial, canEnter = false, place = 'desk', only, onDone, onSaved }: { initial?: Form6Advisory; canEnter?: boolean; place?: 'desk' | 'fees'; only?: Figure; onDone?: (saved: string) => void; onSaved?: () => void }) {
  const { t, lang } = useT();
  const [data, setData] = useState<Form6Advisory | null>(initial ?? null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState<{ figure: Figure; form: Form } | null>(() => (only && initial ? { figure: only, form: formOf(initial, only) } : null));
  const [clearing, setClearing] = useState<Figure | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch('/api/app/compliance/form6').catch(() => null);
    const got = res?.ok ? ((await res.json().catch(() => null)) as Form6Advisory | null) : null;
    setFailed(!got);
    if (got) setData(got);
  }, []);
  useEffect(() => {
    if (!initial) void load();
  }, [initial, load]);
  const date = dayFormat(lang);

  if (place === 'fees' && (!data || !data.jurisdictionApplies)) return null;

  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  const open = (figure: Figure) => {
    setNote(null);
    setClearing(null);
    if (!data) return;
    setEditing({ figure, form: formOf(data, figure) });
  };
  const save = async (payload: Record<string, unknown>, done: MessageKey) => {
    setBusy(true);
    const reply = await send('/api/app/compliance/form6/figures', 'POST', payload);
    setBusy(false);
    if (!reply.ok) return setNote({ ok: false, text: t(ERRORS[String(reply.body.code ?? '')] ?? refusal(reply)) });
    setEditing(null);
    setClearing(null);
    setNote({ ok: true, text: t(done) });
    await load();
    onSaved?.();
    onDone?.(t(done));
  };
  const submit = () => {
    if (!editing) return;
    const { figure, form } = editing;
    const payload = figure === 'cpi' ? { figure, percent: form.value, source: form.source, readOn: form.readOn } : { figure, deadline: form.value, source: form.source, readOn: form.readOn };
    void save(payload, figure === 'cpi' ? 'cdk.f6.savedCpi' : 'cdk.f6.savedDeadline');
  };

  // Where a figure comes from: its site as a link (or the text kept before the desk could enter it), the day it was
  // read, and who entered it and when.
  const sourceLine = (source: string | null, readOn: string | null, by: string | null, at: string | null, id: Figure) => {
    if (!source) return null;
    const site = siteOf(source);
    return (
      <p data-cdk-f6-source={id} className="break-words text-slate/70">
        {t('cdk.f6.sourceLabel')}{' '}
        {site ? (
          <a href={source} target="_blank" rel="noopener noreferrer" className="text-sapphire underline">
            {site}
          </a>
        ) : (
          source
        )}
        {readOn && <> · {t('cdk.f6.readOn', { date: date(readOn) })}</>}
        {by && at && <> · {t('cdk.f6.enteredBy', { name: by, date: date(at) })}</>}
      </p>
    );
  };

  const entry = (figure: Figure, isSet: boolean) => {
    if (!canEnter) return null;
    if (editing?.figure === figure) {
      const f = editing.form;
      const set = (k: keyof Form, v: string) => setEditing({ figure, form: { ...f, [k]: v } });
      return (
        <div data-cdk-f6-form={figure} className="flex flex-col gap-3 rounded-md bg-off-white p-3">
          <div className="grid gap-3 sm:grid-cols-3">
            {figure === 'cpi' ? (
              <Input id="cdk-f6-percent" label={t('cdk.f6.f.percent')} helperText={t('cdk.f6.f.percentHelp')} inputMode="decimal" maxLength={6} value={f.value} onChange={(e) => set('value', e.target.value)} />
            ) : (
              <Input id="cdk-f6-deadline" type="date" label={t('cdk.f6.f.deadline')} value={f.value} onChange={(e) => set('value', e.target.value)} />
            )}
            <Input id={`cdk-f6-${figure}-source`} type="url" inputMode="url" label={t('cdk.f6.f.source')} helperText={t('cdk.f6.f.sourceHelp')} maxLength={500} value={f.source} onChange={(e) => set('source', e.target.value)} />
            <Input id={`cdk-f6-${figure}-read`} type="date" label={t('cdk.f6.f.readOn')} max={today} value={f.readOn} onChange={(e) => set('readOn', e.target.value)} />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" data-cdk-f6-save={figure} disabled={busy} className={PRIMARY} onClick={submit}>{t('cdk.f6.save')}</button>
            <button type="button" className={TAP} onClick={() => (onDone ? onDone('') : setEditing(null))}>{t('cdk.cancel')}</button>
          </div>
        </div>
      );
    }
    return (
      <div className="flex flex-wrap gap-2">
        <button type="button" data-cdk-f6-enter={figure} className={TAP} onClick={() => open(figure)}>
          {t(figure === 'cpi' ? (isSet ? 'cdk.f6.changeCpi' : 'cdk.f6.enterCpi') : isSet ? 'cdk.f6.changeDeadline' : 'cdk.f6.enterDeadline')}
        </button>
        {isSet &&
          (clearing === figure ? (
            <button type="button" data-cdk-f6-clear-yes={figure} disabled={busy} className={TAP} onClick={() => void save({ figure, clear: true }, 'cdk.f6.cleared')}>
              {t(figure === 'cpi' ? 'cdk.f6.clearCpiYes' : 'cdk.f6.clearDeadlineYes')}
            </button>
          ) : (
            <button type="button" data-cdk-f6-clear={figure} className={TAP} onClick={() => setClearing(figure)}>{t('cdk.f6.clear')}</button>
          ))}
      </div>
    );
  };

  return (
    <section data-cdk-form6={place} className={CARD}>
      <div className="flex flex-wrap items-center gap-x-1">
        <h2 className="text-base font-bold">{t('cdk.f6.title')}</h2>
        <InfoTip>
          <p>{t('cdk.f6.how')}</p>
          {place === 'fees' && <p>{t('cdk.f6.feesHow')}</p>}
          {canEnter && <p>{t('cdk.f6.howEnter')}</p>}
        </InfoTip>
      </div>
      {note && <p role="status" data-cdk-f6-note={note.ok ? 'ok' : 'refused'} className={`rounded-md px-3 py-2 font-semibold ${note.ok ? 'bg-off-white text-slate' : 'border border-red-800/30 text-red-800'}`}>{note.text}</p>}
      {failed && !data ? (
        <p role="alert" className="rounded-md bg-off-white px-3 py-2">{t('cdk.f6.failed')}</p>
      ) : !data ? null : !data.jurisdictionApplies ? (
        <p data-cdk-form6-state="not-haryana" className="rounded-md bg-off-white px-3 py-2">{t('cdk.f6.notHaryana')}</p>
      ) : (
        <div data-cdk-form6-state="haryana" className="flex flex-col gap-3">
          {!only && (
          <Rises data={data} />
          )}
          {only !== 'deadline' && (
          <div data-cdk-f6-figure="cpi" className="flex flex-col gap-2">
            {data.cpiState === 'unknown' ? (
              <Badge variant="warning" className="self-start">{t('cdk.f6.noCpi')}</Badge>
            ) : (
              <div className="flex flex-col gap-1">
                <p className="break-words">{t('cdk.f6.cpi', { cpi: pct(data.cpiPercent), limit: pct(data.permissibleIncreasePercent) })}</p>
                {sourceLine(data.cpiSource, data.cpiReadOn, data.cpiRecordedBy, data.cpiRecordedAt, 'cpi')}
                {/* A verdict only when there is an increase to judge (review of C227): one year of fees is no comparison. */}
                <Badge variant={VERDICT[data.cpiState].tone} className="self-start">{t(VERDICT[data.cpiState].words)}</Badge>
              </div>
            )}
            {entry('cpi', data.cpiPercent !== null)}
          </div>
          )}
          {/* One tap, saved at once; the year is the newest one with fees, and the next year starts off again (C715). */}
          {!only && data.year && (canEnter || data.payCommission) && (
            <div data-cdk-f6-figure="pay-commission" className="flex flex-col">
              {canEnter ? (
                <Switch id="cdk-f6-pay" label={t('cdk.f6.pay', { year: data.year })} stateText={t(data.payCommission ? 'cdk.f6.payOn' : 'cdk.f6.payOff')} checked={data.payCommission} disabled={busy} onChange={(e) => void save({ figure: 'pay_commission', on: e.target.checked }, 'cdk.f6.savedPay')} />
              ) : (
                <p>{t('cdk.f6.pay', { year: data.year })}: {t('cdk.f6.payOn')}</p>
              )}
              <p className="text-slate/70">{t('cdk.f6.payHelp')}</p>
            </div>
          )}
          {only !== 'cpi' && (
          <div data-cdk-f6-figure="deadline" className="flex flex-col gap-2">
            {data.deadlineState === 'unknown' || !data.filingDeadline ? (
              <Badge variant="warning" className="self-start">{t('cdk.f6.noDeadline')}</Badge>
            ) : (
              <div className="flex flex-col gap-1">
                <p className="break-words">{t(data.deadlineState === 'past_deadline' ? 'cdk.f6.deadlinePassed' : 'cdk.f6.deadline', { date: date(String(data.filingDeadline)) })}</p>
                {sourceLine(data.filingDeadlineSource, data.filingDeadlineReadOn, data.filingDeadlineRecordedBy, data.filingDeadlineRecordedAt, 'deadline')}
              </div>
            )}
            {entry('deadline', data.filingDeadline !== null)}
          </div>
          )}
          <p className="text-slate/70">{t('cdk.f6.advisory')}</p>
        </div>
      )}
    </section>
  );
}
