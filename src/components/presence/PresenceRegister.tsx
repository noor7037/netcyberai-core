'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { BOX, FIELD, PRIMARY, TAP } from '@/components/staff/leave-parts';
import { Badge } from '@/components/ui/Badge';
import type { MessageKey } from '@/lib/i18n';
import { readPlaceOnce } from '@/lib/staff/presence-client';
import { RADIUS_DEFAULT, RADIUS_MAX, RADIUS_MIN, type ShownState } from '@/lib/staff/presence-rules';
import type { MonthRegister, RegisterPerson, TodayCounts } from '@/lib/staff/presence';
import { DayKey, PresenceMonthGrid } from './PresenceMonthGrid';

// Who is in today, for the principal and the school admin (C572, FEAT-TCH-01; redesigned C578): four big counts
// (in on time, late, not in yet, on leave) that are also the filter, then one row per person with a coloured chip, the
// time they checked in and how. Any day of the last two months can be opened. The Month view is a row of squares per
// person with a key and totals. Insights (people late three times or more this month; periods with no cover) sit
// beside the list. "Presence settings" (the school's point, the distance, the switch) is a clearly named section.
// The office's two tools for a person (correct a day, allow check-in off the site, each with a reason) are kept, under
// "Office tools" on each row. Nothing here shows where a person is: only whether they were inside and the distance.

type Day = { today: string; date: string; people: RegisterPerson[]; counts: TodayCounts; active: boolean; working: boolean; trackingFrom: string | null };
type Month = MonthRegister & { today: string };
type Config = { enabled: boolean; mode: 'location' | 'register'; loginGate: boolean; pinned: boolean; radiusM: number; office: boolean; point: { lat: number; lng: number } | null };
type Note = { ok: boolean; text: string } | null;
type Bucket = 'in' | 'late' | 'notin' | 'leave';
export type CoverSummary = { open: number; total: number } | null;

const CARD = 'rounded-xl border border-slate/10 bg-white p-4 shadow-sm';
const BADGE: Record<string, 'success' | 'warning' | 'danger' | 'neutral'> = { present: 'success', late: 'warning', absent: 'danger', on_leave: 'neutral', not_marked: 'neutral', not_working: 'neutral', not_tracked: 'neutral' };
const CHIP: Record<ShownState, MessageKey> = { present: 'c578d.chip.present', late: 'c578d.chip.late', absent: 'c578d.chip.absent', on_leave: 'c578d.chip.leave', not_marked: 'c578d.chip.notIn', not_working: 'c578d.chip.closed', not_tracked: 'c578d.chip.notTracked' };
const BUCKET_OF: Partial<Record<ShownState, Bucket>> = { present: 'in', late: 'late', not_marked: 'notin', absent: 'notin', on_leave: 'leave' };
const CARD_EDGE: Record<Bucket, string> = { in: 'border-l-emerald', late: 'border-l-amber', notin: 'border-l-coral', leave: 'border-l-azure' };
const HOW: Record<string, MessageKey> = { self: 'c578d.how.self', office: 'c578d.how.office', leave: 'c578d.how.leave', system: 'c578d.how.system' };

const shiftMonth = (month: string, by: number) => {
  const d = new Date(Date.parse(`${month}-01T00:00:00Z`));
  d.setUTCMonth(d.getUTCMonth() + by);
  return d.toISOString().slice(0, 7);
};

export function PresenceRegister({ initialShow, initialMonth, cover }: { initialShow: 'today' | 'month'; initialMonth: string | null; cover: CoverSummary }) {
  const { t, lang } = useT();
  const [view, setView] = useState<'day' | 'month'>(initialShow === 'month' || initialMonth ? 'month' : 'day');
  const [date, setDate] = useState<string | null>(null);
  const [month, setMonth] = useState<string | null>(initialMonth);
  const [day, setDay] = useState<Day | null>(null);
  const [grid, setGrid] = useState<Month | null>(null);
  // This month's register, for the insights, whichever month the Month view shows.
  const [thisMonth, setThisMonth] = useState<Month | null>(null);
  const [config, setConfig] = useState<Config | null>(null);
  const [failed, setFailed] = useState(false);
  const [bucket, setBucket] = useState<Bucket | null>(null);
  const [query, setQuery] = useState('');
  const [note, setNote] = useState<Note>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const loadConfig = useCallback(async () => {
    const res = await fetch('/api/app/staff/presence/config').catch(() => null);
    const got = res?.ok ? ((await res.json().catch(() => null)) as Config | null) : null;
    if (got) setConfig(got);
  }, []);
  const loadDay = useCallback(async (d: string | null) => {
    const res = await fetch(`/api/app/staff/presence/register${d ? `?date=${d}` : ''}`).catch(() => null);
    const got = res?.ok ? ((await res.json().catch(() => null)) as Day | null) : null;
    setFailed(!got);
    if (got) {
      setDay(got);
      setDate(got.date);
    }
  }, []);
  const loadMonth = useCallback(async (m: string | null) => {
    const res = await fetch(`/api/app/staff/presence/register?month=${m ?? new Date().toISOString().slice(0, 7)}`).catch(() => null);
    const got = res?.ok ? ((await res.json().catch(() => null)) as Month | null) : null;
    setFailed(!got);
    if (got) {
      setGrid(got);
      setMonth(got.month);
    }
  }, []);
  useEffect(() => {
    void loadConfig();
    void loadDay(null);
  }, [loadConfig, loadDay]);
  useEffect(() => {
    if (view === 'month' && !grid) void loadMonth(month);
  }, [view, grid, month, loadMonth]);
  // The insights read this month once the register has said which day today is (the school's, not this device's).
  const todayIs = day?.today ?? null;
  useEffect(() => {
    if (!todayIs) return;
    void (async () => {
      const res = await fetch(`/api/app/staff/presence/register?month=${todayIs.slice(0, 7)}`).catch(() => null);
      const got = res?.ok ? ((await res.json().catch(() => null)) as Month | null) : null;
      if (got) setThisMonth(got);
    })();
  }, [todayIs]);

  const locale = lang === 'hi' ? 'hi-IN' : 'en-IN';
  const time = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : '');
  const dayWords = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' });
  const monthWords = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', month: 'long', year: 'numeric' });
  const shown = useMemo(
    () => (day?.people ?? []).filter((p) => (bucket === null || BUCKET_OF[p.state] === bucket) && (query.trim() === '' || p.name.toLowerCase().includes(query.trim().toLowerCase()))),
    [day, bucket, query]
  );

  if (failed && !day && !grid) return <p role="alert" className={`${BOX} max-w-3xl text-sm text-slate`}>{t('pres.reg.failed')}</p>;

  const openSettings = () => {
    setSettingsOpen(true);
    window.setTimeout(() => document.getElementById('presence-settings')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }), 0);
  };
  const late = (thisMonth?.people ?? []).filter((p) => p.late >= 3);
  const insights = (
    <section data-presence-insights className={`${CARD} flex flex-col gap-3`} aria-labelledby="presence-insights-h">
      <h2 id="presence-insights-h" className="text-base font-bold text-slate">{t('c578d.ins.title')}</h2>
      <div className="flex flex-col gap-1">
        <h3 className="text-sm font-semibold text-slate">{t('c578d.ins.late')}</h3>
        {!config?.enabled || !thisMonth ? (
          <p className="text-sm text-slate/70">{config && !config.enabled ? t('c578d.ins.lateOff') : t('c578d.ins.loading')}</p>
        ) : late.length === 0 ? (
          <p className="text-sm text-slate/70">{t('c578d.ins.lateNone')}</p>
        ) : (
          <ul className="flex flex-col">
            {late.map((p) => (
              <li key={p.userId} className="flex items-center justify-between gap-2 border-b border-slate/10 py-1.5 text-sm last:border-0">
                <Link href={`/app/staff/${p.userId}?tab=presence`} className="min-h-[24px] font-semibold text-slate underline-offset-2 hover:underline">{p.name}</Link>
                <span className="text-slate">{t('c578d.ins.lateTimes', { n: p.late })}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {cover && (
        <div className="flex flex-col gap-1 border-t border-slate/10 pt-3" data-presence-cover>
          <h3 className="text-sm font-semibold text-slate">{t('c578d.ins.cover')}</h3>
          <p className="text-sm text-slate">{cover.total === 0 ? t('c578d.ins.coverNone') : cover.open === 0 ? t('c578d.ins.coverAll', { n: cover.total }) : t('c578d.ins.coverOpen', { open: cover.open, total: cover.total })}</p>
          {cover.open > 0 && <Link href="/app/proxy" className={`${PRIMARY} inline-flex items-center self-start`}>{t('c578d.ins.coverGo')}</Link>}
        </div>
      )}
    </section>
  );
  const settings = config && (
    <section id="presence-settings" data-presence-settings className={`${CARD} flex flex-col gap-3`}>
      <button type="button" aria-expanded={settingsOpen} aria-controls="presence-settings-body" className="flex min-h-[44px] w-full items-center justify-between gap-2 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal" onClick={() => setSettingsOpen((o) => !o)}>
        <span className="flex min-w-0 flex-col">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-base font-bold text-slate">{t('c578d.settings.title')}</span>
            <Badge variant={config.enabled ? 'success' : 'neutral'}>{t(config.enabled ? 'pres.setup.on' : 'pres.setup.off')}</Badge>
          </span>
          <span className="text-sm text-slate/70">{t('c578d.settings.hint')}</span>
        </span>
        <span aria-hidden="true" className="shrink-0 text-lg font-bold text-slate">{settingsOpen ? '−' : '+'}</span>
      </button>
      <div id="presence-settings-body" hidden={!settingsOpen}>
        <SetupPanel config={config} reload={loadConfig} reloadDay={() => loadDay(date)} />
      </div>
    </section>
  );

  return (
    <div data-presence-register className="flex w-full flex-col gap-4 text-sm text-slate">
      {config && !config.enabled && (
        <section data-presence-off className={`${CARD} flex flex-col gap-2 border-l-4 border-l-amber sm:flex-row sm:items-center sm:justify-between`}>
          <div className="flex flex-col gap-0.5">
            <h2 className="text-base font-bold text-slate">{t('c578d.off.title')}</h2>
            <p>{t('c578d.off.body')}</p>
          </div>
          <button type="button" className={`${PRIMARY} shrink-0`} onClick={openSettings}>{t('c578d.off.go')}</button>
        </section>
      )}
      {note && <p role={note.ok ? 'status' : 'alert'} className={`${BOX} font-semibold`}>{note.text}</p>}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-slate/20 bg-white p-1" role="tablist" aria-label={t('pres.reg.views')}>
          {(['day', 'month'] as const).map((v) => (
            <button key={v} type="button" role="tab" aria-selected={view === v} className={`min-h-[44px] rounded-md px-5 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal ${view === v ? 'bg-sapphire text-white' : 'text-slate hover:bg-slate/5'}`} onClick={() => setView(v)}>
              {t(v === 'day' ? 'c578d.view.day' : 'c578d.view.month')}
            </button>
          ))}
        </div>
        {view === 'day' && day && <a className={`${TAP} inline-flex items-center`} href={`/api/app/reports/download?dataset=presence&from=${day.date.slice(0, 7)}-01&to=${day.date}`} download>{t('pres.reg.download')}</a>}
        {view === 'month' && grid && <a className={`${TAP} inline-flex items-center`} href={`/api/app/reports/download?dataset=presence&from=${grid.dates[0]}&to=${grid.dates[grid.dates.length - 1]}`} download>{t('pres.reg.download')}</a>}
      </div>

      {view === 'day' && day && (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start" data-presence-day={day.date}>
          <section className="flex min-w-0 flex-col gap-4" aria-label={t('c578d.today.label')}>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate">{day.date === day.today ? t('c578d.today.is', { day: dayWords.format(new Date(`${day.date}T00:00:00Z`)) }) : dayWords.format(new Date(`${day.date}T00:00:00Z`))}</h2>
                {day.active && day.working && <p className="text-slate/70">{t('c578d.today.expected', { n: day.counts.expected })}</p>}
              </div>
              <label className="flex flex-col gap-1 font-semibold">
                {t('pres.reg.date')}
                <input type="date" className={FIELD} value={date ?? day.date} max={day.today} onChange={(e) => e.target.value && loadDay(e.target.value)} />
              </label>
            </div>
            {day.active && !day.working && <p role="status" className={`${CARD}`}>{t('pres.reg.closedDay')}</p>}

            {day.active && day.working && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" role="group" aria-label={t('pres.reg.filter')}>
                {([
                  ['in', day.counts.present, 'c578d.card.in'],
                  ['late', day.counts.late, 'c578d.card.late'],
                  ['notin', day.counts.notMarked + day.counts.absent, day.date === day.today ? 'c578d.card.notIn' : 'c578d.card.notInPast'],
                  ['leave', day.counts.onLeave, 'c578d.card.leave'],
                ] as [Bucket, number, MessageKey][]).map(([b, n, label]) => (
                  <button key={b} type="button" aria-pressed={bucket === b} data-presence-count={b} className={`flex min-h-[88px] flex-col items-start justify-between rounded-xl border border-l-4 bg-white p-3 text-left shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal ${CARD_EDGE[b]} ${bucket === b ? 'border-royal bg-royal/5' : 'border-slate/10'}`} onClick={() => setBucket(bucket === b ? null : b)}>
                    <span className="text-3xl font-extrabold tabular-nums text-slate">{n}</span>
                    <span className="text-sm font-semibold text-slate">{t(label)}</span>
                  </button>
                ))}
              </div>
            )}

            {day.active && (
              <>
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex min-w-[12rem] flex-1 flex-col gap-1 font-semibold">
                {t('pres.reg.search')}
                <input type="search" className={FIELD} value={query} onChange={(e) => setQuery(e.target.value)} />
              </label>
              {bucket && <button type="button" className={TAP} onClick={() => setBucket(null)}>{t('c578d.showAll', { n: day.people.length })}</button>}
            </div>

            <ul className={`${CARD} flex flex-col divide-y divide-slate/10 py-1`}>
              {shown.map((p) => (
                <PersonRow key={p.userId} person={p} date={day.date} time={time} active={day.active} register={config?.mode === 'register'} onChanged={() => loadDay(day.date)} setNote={setNote} />
              ))}
              {shown.length === 0 && <li className="py-3">{t('pres.reg.none')}</li>}
            </ul>
              </>
            )}
          </section>
          <aside className="flex min-w-0 flex-col gap-4">
            {insights}
            {settings}
          </aside>
        </div>
      )}

      {view === 'month' && grid && (
        <>
          <section className={`${CARD} flex flex-col gap-4`} data-presence-month={grid.month}>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="text-lg font-bold text-slate">{monthWords.format(new Date(`${grid.month}-01T00:00:00Z`))}</h2>
              <div className="flex flex-wrap items-end gap-2">
                <button type="button" className={TAP} onClick={() => loadMonth(shiftMonth(grid.month, -1))}>{t('pres.my.prev')}</button>
                <label className="flex flex-col gap-1 font-semibold">
                  {t('pres.reg.month')}
                  <input type="month" className={FIELD} value={month ?? grid.month} max={grid.today.slice(0, 7)} onChange={(e) => e.target.value && loadMonth(e.target.value)} />
                </label>
                <button type="button" className={TAP} disabled={grid.month >= grid.today.slice(0, 7)} onClick={() => loadMonth(shiftMonth(grid.month, 1))}>{t('pres.my.next')}</button>
              </div>
            </div>
            {config && !config.enabled ? (
              <p role="status">{t('c578d.notOn')}</p>
            ) : (
              <>
                <DayKey />
                <PresenceMonthGrid dates={grid.dates} closed={grid.closed ?? []} people={grid.people} />
                {grid.people.length === 0 && <p>{t('pres.reg.none')}</p>}
              </>
            )}
          </section>
          <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
            {insights}
            {settings}
          </div>
        </>
      )}
      {view === 'month' && !grid && !failed && <p role="status">{t('c578d.ins.loading')}</p>}
    </div>
  );
}

// One person on the list: a chip for their state, when they checked in and how, and the office's two tools for them.
function PersonRow({ person, date, time, active, register = false, onChanged, setNote }: { person: RegisterPerson; date: string; time: (iso: string | null) => string; active: boolean; register?: boolean; onChanged: () => void; setNote: (n: Note) => void }) {
  const { t } = useT();
  const [open, setOpen] = useState<'tools' | 'correct' | 'override' | null>(null);
  const [status, setStatus] = useState('present');
  const [reason, setReason] = useState('');
  const [minutes, setMinutes] = useState('120');
  const [busy, setBusy] = useState(false);

  const send = async (url: string, payload: unknown, done: string) => {
    setBusy(true);
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }).catch(() => null);
    const body = res ? await res.json().catch(() => null) : null;
    setBusy(false);
    if (!res?.ok) return setNote({ ok: false, text: t((typeof body?.code === 'string' && ['person', 'own', 'minutes', 'reason', 'date', 'status', 'not_active', 'before_tracking'].includes(body.code) ? `pres.err.${body.code}` : 'pres.err.other') as MessageKey) });
    setNote({ ok: true, text: done });
    setOpen(null);
    setReason('');
    onChanged();
  };

  // What the row says in plain words: when they checked in (and out), or why there is no check-in.
  const detail: ReactNode[] = [];
  if (person.firstInAt) detail.push(t('c578d.in', { time: time(person.firstInAt) }));
  if (person.lastOutAt) detail.push(t('c578d.out', { time: time(person.lastOutAt) }));
  if (!person.firstInAt) detail.push(t(person.state === 'on_leave' ? 'c578d.row.leave' : person.state === 'absent' ? 'c578d.row.absent' : person.state === 'not_marked' ? 'c578d.row.notIn' : person.state === 'not_working' ? 'c578d.row.closed' : 'c578d.row.notTracked'));
  const how = person.source ? t(HOW[person.source] ?? 'c578d.how.self') : null;
  const tools = open !== null;

  return (
    <li data-presence-person={person.userId} className="flex flex-col gap-2 py-3">
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1.3fr)_auto_minmax(0,1.7fr)_auto] sm:items-center sm:gap-4">
        <div className="flex min-w-0 flex-col">
          <Link href={`/app/staff/${person.userId}?tab=presence`} className="min-h-[24px] truncate font-bold text-slate underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal">{person.name}</Link>
          <span className="text-slate/70">{t(`role.${person.role}` as MessageKey)}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={BADGE[person.state] ?? 'neutral'}>{t(CHIP[person.state])}</Badge>
          {person.leaveWaiting && <Badge variant="warning">{t('pres.my.waiting')}</Badge>}
        </div>
        <p className="min-w-0 text-slate">
          {detail.join(' · ')}
          {how && <span className="text-slate/70">{` · ${how}`}</span>}
          {active && !register && !person.consented && <span className="block text-slate/70">{t('pres.reg.noConsent')}</span>}
        </p>
        {active && !register ? (
          <button type="button" className={`${TAP} justify-self-start sm:justify-self-end`} aria-expanded={tools} onClick={() => setOpen(tools ? null : 'tools')}>{t('c578d.tools')}</button>
        ) : (
          <span />
        )}
      </div>
      {active && register && (
        // The office's register (C578): one tap marks the day; the server writes it as an office row, audited.
        <div role="group" aria-label={t('c578d.reg.markFor', { name: person.name })} data-register-marks className="flex flex-wrap gap-2">
          {(['present', 'late', 'absent', 'on_leave'] as const).map((s) => (
            <button key={s} type="button" data-register-mark={s} aria-pressed={person.state === s} disabled={busy} className={`${TAP} ${person.state === s ? 'border-royal bg-royal/10' : ''}`} onClick={() => void send('/api/app/staff/presence/correct', { userId: person.userId, date, status: s, reason: '' }, t('c578d.reg.marked'))}>
              {t(`pres.state.${s}` as MessageKey)}
            </button>
          ))}
        </div>
      )}
      {tools && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={TAP} aria-expanded={open === 'correct'} onClick={() => setOpen('correct')}>{t('pres.reg.correct')}</button>
          <button type="button" className={TAP} aria-expanded={open === 'override'} onClick={() => setOpen('override')}>{t('pres.reg.override')}</button>
        </div>
      )}
      {open === 'correct' && (
        <form className="flex max-w-md flex-col gap-2" onSubmit={(e) => { e.preventDefault(); void send('/api/app/staff/presence/correct', { userId: person.userId, date, status, reason }, t('pres.reg.corrected')); }}>
          <label className="flex flex-col gap-1 font-semibold">
            {t('pres.reg.setTo')}
            <select className={FIELD} value={status} onChange={(e) => setStatus(e.target.value)}>
              {(['present', 'late', 'absent', 'on_leave'] as const).map((s) => <option key={s} value={s}>{t(`pres.state.${s}` as MessageKey)}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1 font-semibold">
            {t('pres.reg.reason')}
            <input className={FIELD} value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} />
          </label>
          <div><button type="submit" className={PRIMARY} disabled={busy || reason.trim() === ''}>{t('pres.reg.save')}</button></div>
        </form>
      )}
      {open === 'override' && (
        <form className="flex max-w-md flex-col gap-2" onSubmit={(e) => { e.preventDefault(); void send('/api/app/staff/presence/override', { userId: person.userId, minutes: Number(minutes), reason }, t('pres.reg.overridden')); }}>
          <p className="text-slate/70">{t('pres.reg.overrideHelp')}</p>
          <label className="flex flex-col gap-1 font-semibold">
            {t('pres.reg.minutes')}
            <input type="number" min={5} max={4320} className={FIELD} value={minutes} onChange={(e) => setMinutes(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 font-semibold">
            {t('pres.reg.reason')}
            <input className={FIELD} value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} />
          </label>
          <div><button type="submit" className={PRIMARY} disabled={busy || reason.trim() === ''}>{t('pres.reg.allow')}</button></div>
        </form>
      )}
    </li>
  );
}

// The school's switch: pin the point from this device's location (read once, at the tap), adjust it, set the radius,
// turn it on. The point is the SCHOOL'S place; it is the only place this feature keeps.
function SetupPanel({ config, reload, reloadDay }: { config: Config; reload: () => Promise<void>; reloadDay: () => Promise<void> }) {
  const { t } = useT();
  const [lat, setLat] = useState(config.point ? String(config.point.lat) : '');
  const [lng, setLng] = useState(config.point ? String(config.point.lng) : '');
  const [radius, setRadius] = useState(String(config.radiusM || RADIUS_DEFAULT));
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<Note>(null);

  const put = async (payload: Record<string, unknown>, done: string) => {
    setBusy(true);
    setNote(null);
    const res = await fetch('/api/app/staff/presence/config', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }).catch(() => null);
    const body = res ? await res.json().catch(() => null) : null;
    setBusy(false);
    if (!res?.ok) return setNote({ ok: false, text: t((typeof body?.code === 'string' && ['point', 'radius', 'needs_point'].includes(body.code) ? `pres.setup.err.${body.code}` : 'pres.err.other') as MessageKey) });
    setNote({ ok: true, text: done });
    await reload();
    await reloadDay();
  };
  const useHere = async () => {
    setBusy(true);
    setNote(null);
    const read = await readPlaceOnce();
    setBusy(false);
    if (!read.ok) return setNote({ ok: false, text: t(read.why === 'denied' ? 'pres.btn.err.denied' : read.why === 'timeout' ? 'pres.btn.err.timeout' : 'pres.btn.err.unavailable') });
    setLat(read.place.lat.toFixed(6));
    setLng(read.place.lng.toFixed(6));
    setNote({ ok: true, text: t('pres.setup.read', { accuracy: Math.round(read.place.accuracyM) }) });
  };
  const nudge = (axis: 'lat' | 'lng', metres: number) => {
    const here = Number(axis === 'lat' ? lat : lng);
    if (!Number.isFinite(here)) return;
    const degrees = metres / (axis === 'lat' ? 111_320 : 111_320 * Math.max(0.2, Math.cos((Number(lat) * Math.PI) / 180)));
    (axis === 'lat' ? setLat : setLng)((here + degrees).toFixed(6));
  };
  const [mode, setMode] = useState<'location' | 'register'>(config.mode);
  const point = lat !== '' && lng !== '' && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng));
  const radiusOk = Number.isInteger(Number(radius)) && Number(radius) >= RADIUS_MIN && Number(radius) <= RADIUS_MAX;

  return (
    <div className="flex flex-col gap-3" data-presence-setup={config.enabled ? 'on' : 'off'}>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 font-semibold">{t('c578d.mode.title')}</legend>
        {(['location', 'register'] as const).map((m) => (
          <label key={m} className="flex min-h-[44px] items-start gap-2">
            <input type="radio" name="presence-mode" className="mt-1 h-5 w-5" value={m} checked={mode === m} disabled={busy} onChange={() => setMode(m)} />
            <span className="flex flex-col">
              <span className="font-semibold">{t(`c578d.mode.${m}` as MessageKey)}</span>
              <span className="text-slate/70">{t(`c578d.mode.${m}.d` as MessageKey)}</span>
            </span>
          </label>
        ))}
      </fieldset>
      {mode === 'register' ? (
        <div className="flex flex-col gap-2" data-presence-register-setup>
          <p>{t(config.enabled && config.mode === 'register' ? 'c578d.mode.registerOn' : 'c578d.mode.registerHelp')}</p>
          <div className="flex flex-wrap gap-2">
            {!(config.enabled && config.mode === 'register') && <button type="button" className={PRIMARY} disabled={busy} onClick={() => put({ mode: 'register', enabled: true }, t('c578d.mode.registerTurnedOn'))}>{t('c578d.mode.registerTurnOn')}</button>}
            {config.enabled && config.mode === 'register' && <button type="button" className={TAP} disabled={busy} onClick={() => put({ enabled: false }, t('pres.setup.turnedOff'))}>{t('pres.setup.turnOff')}</button>}
          </div>
          {note && <p role={note.ok ? 'status' : 'alert'} className="font-semibold">{note.text}</p>}
        </div>
      ) : (
      <>
      <p>{t(config.enabled && config.mode === 'location' ? 'pres.setup.helpOn' : config.pinned ? 'pres.setup.helpPinned' : 'pres.setup.helpNew')}</p>
      <div className="flex flex-wrap items-end gap-3">
        <button type="button" className={TAP} disabled={busy} onClick={useHere}>{t('pres.setup.useHere')}</button>
        <label className="flex flex-col gap-1 font-semibold">
          {t('pres.setup.lat')}
          <input className={`${FIELD} w-36`} inputMode="decimal" value={lat} onChange={(e) => setLat(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1 font-semibold">
          {t('pres.setup.lng')}
          <input className={`${FIELD} w-36`} inputMode="decimal" value={lng} onChange={(e) => setLng(e.target.value)} />
        </label>
      </div>
      {point && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{t('pres.setup.nudge')}</span>
          <button type="button" className={TAP} onClick={() => nudge('lat', 10)}>{t('pres.setup.north')}</button>
          <button type="button" className={TAP} onClick={() => nudge('lat', -10)}>{t('pres.setup.south')}</button>
          <button type="button" className={TAP} onClick={() => nudge('lng', 10)}>{t('pres.setup.east')}</button>
          <button type="button" className={TAP} onClick={() => nudge('lng', -10)}>{t('pres.setup.west')}</button>
          <a className="min-h-[44px] content-center font-semibold text-royal underline" href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=19/${lat}/${lng}`} target="_blank" rel="noreferrer">{t('pres.setup.map')}</a>
        </div>
      )}
      <label className="flex max-w-xs flex-col gap-1 font-semibold">
        {t('pres.setup.radius', { min: RADIUS_MIN, max: RADIUS_MAX })}
        <input type="number" min={RADIUS_MIN} max={RADIUS_MAX} className={FIELD} value={radius} onChange={(e) => setRadius(e.target.value)} />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={PRIMARY} disabled={busy || !point || !radiusOk} onClick={() => put({ lat: Number(lat), lng: Number(lng), radiusM: Number(radius) }, t('pres.setup.saved'))}>{t('pres.setup.save')}</button>
        {!(config.enabled && config.mode === 'location') && <button type="button" className={PRIMARY} disabled={busy || !radiusOk || (!config.pinned && !point)} onClick={() => put({ ...(point ? { lat: Number(lat), lng: Number(lng) } : {}), radiusM: Number(radius), mode: 'location', enabled: true }, t('pres.setup.turnedOn'))}>{t('pres.setup.turnOn')}</button>}
        {config.enabled && config.mode === 'location' && <button type="button" className={TAP} disabled={busy} onClick={() => put({ enabled: false }, t('pres.setup.turnedOff'))}>{t('pres.setup.turnOff')}</button>}
      </div>
      {config.enabled && config.mode === 'location' && (
        <label className="flex min-h-[44px] items-center gap-2 font-semibold">
          <input type="checkbox" className="h-5 w-5" checked={config.loginGate} disabled={busy} onChange={(e) => put({ loginGate: e.target.checked }, t(e.target.checked ? 'pres.setup.gateOn' : 'pres.setup.gateOff'))} />
          {t('pres.setup.gate')}
        </label>
      )}
      {config.enabled && config.mode === 'location' && <p className="text-slate/70">{t('pres.setup.gateHelp')}</p>}
      {note && <p role={note.ok ? 'status' : 'alert'} className="font-semibold">{note.text}</p>}
      </>
      )}
    </div>
  );
}
