'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { BOX, FIELD, PRIMARY, TAP } from '@/components/staff/leave-parts';
import { Badge } from '@/components/ui/Badge';
import type { MessageKey } from '@/lib/i18n';
import { readPlaceOnce } from '@/lib/staff/presence-client';
import { RADIUS_DEFAULT, RADIUS_MAX, RADIUS_MIN, type ShownState } from '@/lib/staff/presence-rules';
import type { MonthRegister, RegisterPerson, TodayCounts } from '@/lib/staff/presence';

// The staff presence register (C572, FEAT-TCH-01 part E), for the principal and the school admin: today, or any day
// of the last two months, for everyone on the staff list, filterable; the month, person by person; the office's
// correction of a day, with a reason; the permission to sign in or check in off the site, for a window and a reason;
// and the school's own switch: pin the school's point (from this device's location, then adjusted), the radius, and
// turn it on. Nothing here shows where a person is: only whether they were inside and the distance.

type Day = { today: string; date: string; people: RegisterPerson[]; counts: TodayCounts; active: boolean; working: boolean; trackingFrom: string | null };
type Month = MonthRegister & { today: string };
type Config = { enabled: boolean; loginGate: boolean; pinned: boolean; radiusM: number; office: boolean; point: { lat: number; lng: number } | null };
type Note = { ok: boolean; text: string } | null;
type Filter = 'all' | 'present' | 'late' | 'absent' | 'on_leave' | 'not_marked';

const BADGE: Record<string, 'success' | 'warning' | 'danger' | 'neutral'> = { present: 'success', late: 'warning', absent: 'danger', on_leave: 'neutral', not_marked: 'neutral', not_working: 'neutral', not_tracked: 'neutral' };
const LETTER: Record<ShownState, string> = { present: 'P', late: 'L', absent: 'A', on_leave: 'V', not_marked: '·', not_working: '–', not_tracked: ' ' };
const CELL: Record<ShownState, string> = { present: 'bg-emerald/20', late: 'bg-amber/25', absent: 'bg-coral/20', on_leave: 'bg-azure/15', not_marked: 'bg-off-white', not_working: 'bg-off-white', not_tracked: 'bg-white' };
const FILTERS: readonly Filter[] = ['all', 'present', 'late', 'absent', 'on_leave', 'not_marked'];

export function PresenceRegister({ initialShow, initialMonth }: { initialShow: 'today' | 'month'; initialMonth: string | null }) {
  const { t, lang } = useT();
  const [view, setView] = useState<'day' | 'month'>(initialShow === 'month' || initialMonth ? 'month' : 'day');
  const [date, setDate] = useState<string | null>(null);
  const [month, setMonth] = useState<string | null>(initialMonth);
  const [day, setDay] = useState<Day | null>(null);
  const [grid, setGrid] = useState<Month | null>(null);
  const [config, setConfig] = useState<Config | null>(null);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [note, setNote] = useState<Note>(null);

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

  const locale = lang === 'hi' ? 'hi-IN' : 'en-IN';
  const time = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : '');
  const shown = useMemo(
    () => (day?.people ?? []).filter((p) => (filter === 'all' || p.state === filter) && (query.trim() === '' || p.name.toLowerCase().includes(query.trim().toLowerCase()))),
    [day, filter, query]
  );

  if (failed && !day && !grid) return <p role="alert" className={`${BOX} max-w-3xl text-sm text-slate`}>{t('pres.reg.failed')}</p>;

  return (
    <div data-presence-register className="flex w-full max-w-4xl flex-col gap-4 text-sm text-slate">
      {config && <SetupPanel config={config} reload={loadConfig} reloadDay={() => loadDay(date)} />}
      {note && <p role={note.ok ? 'status' : 'alert'} className={`${BOX} font-semibold`}>{note.text}</p>}

      <div className="flex flex-wrap gap-2" role="tablist" aria-label={t('pres.reg.views')}>
        {(['day', 'month'] as const).map((v) => (
          <button key={v} type="button" role="tab" aria-selected={view === v} className={`${TAP} ${view === v ? 'bg-royal/10' : ''}`} onClick={() => setView(v)}>{t(v === 'day' ? 'pres.reg.viewDay' : 'pres.reg.viewMonth')}</button>
        ))}
      </div>

      {view === 'day' && day && (
        <section className={BOX} data-presence-day={day.date}>
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 font-semibold">
              {t('pres.reg.date')}
              <input type="date" className={FIELD} value={date ?? day.date} max={day.today} onChange={(e) => e.target.value && loadDay(e.target.value)} />
            </label>
            <label className="flex min-w-[10rem] flex-1 flex-col gap-1 font-semibold">
              {t('pres.reg.search')}
              <input type="search" className={FIELD} value={query} onChange={(e) => setQuery(e.target.value)} />
            </label>
            <a className={`${TAP} inline-flex items-center`} href={`/api/app/reports/download?dataset=presence&from=${day.date.slice(0, 7)}-01&to=${day.date}`} download>{t('pres.reg.download')}</a>
          </div>
          {!day.active && <p role="status">{t('pres.reg.notOn')}</p>}
          {day.active && !day.working && <p role="status">{t('pres.reg.closedDay')}</p>}
          <div className="flex flex-wrap gap-2" role="group" aria-label={t('pres.reg.filter')}>
            {FILTERS.map((f) => {
              const n = f === 'all' ? day.people.length : f === 'present' ? day.counts.present : f === 'late' ? day.counts.late : f === 'absent' ? day.counts.absent : f === 'on_leave' ? day.counts.onLeave : day.counts.notMarked;
              return (
                <button key={f} type="button" aria-pressed={filter === f} className={`${TAP} ${filter === f ? 'bg-royal/10' : ''}`} onClick={() => setFilter(f)}>
                  {t(f === 'all' ? 'pres.reg.all' : (`pres.state.${f}` as MessageKey))} · {n}
                </button>
              );
            })}
          </div>
          <ul className="flex flex-col divide-y divide-slate/10">
            {shown.map((p) => (
              <PersonRow key={p.userId} person={p} date={day.date} time={time} active={day.active} onChanged={() => loadDay(day.date)} setNote={setNote} />
            ))}
            {shown.length === 0 && <li className="py-2">{t('pres.reg.none')}</li>}
          </ul>
        </section>
      )}

      {view === 'month' && grid && (
        <section className={BOX} data-presence-month={grid.month}>
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 font-semibold">
              {t('pres.reg.month')}
              <input type="month" className={FIELD} value={month ?? grid.month} max={grid.today.slice(0, 7)} onChange={(e) => e.target.value && loadMonth(e.target.value)} />
            </label>
            <a className={`${TAP} inline-flex items-center`} href={`/api/app/reports/download?dataset=presence&from=${grid.dates[0]}&to=${grid.dates[grid.dates.length - 1]}`} download>{t('pres.reg.download')}</a>
          </div>
          <p className="text-slate/70">{t('pres.reg.legend')}</p>
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse text-xs">
              <thead>
                <tr>
                  <th scope="col" className="sticky left-0 bg-white p-1 text-left">{t('pres.reg.person')}</th>
                  {grid.dates.map((d) => <th key={d} scope="col" className="p-1 font-normal">{Number(d.slice(8))}</th>)}
                  <th scope="col" className="p-1">{t('pres.state.present')}</th>
                  <th scope="col" className="p-1">{t('pres.state.late')}</th>
                  <th scope="col" className="p-1">{t('pres.state.absent')}</th>
                  <th scope="col" className="p-1">{t('pres.state.on_leave')}</th>
                </tr>
              </thead>
              <tbody>
                {grid.people.map((p) => (
                  <tr key={p.userId}>
                    <th scope="row" className="sticky left-0 whitespace-nowrap bg-white p-1 text-left font-semibold">{p.name}</th>
                    {p.days.map((s, i) => <td key={i} title={t(`pres.state.${s}` as MessageKey)} className={`h-7 w-7 text-center ${CELL[s]}`}>{LETTER[s]}</td>)}
                    <td className="p-1 text-center">{p.present}</td>
                    <td className="p-1 text-center">{p.late}</td>
                    <td className="p-1 text-center">{p.absent}</td>
                    <td className="p-1 text-center">{p.onLeave}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

// One person on the list: their state and times, and the office's two tools for them.
function PersonRow({ person, date, time, active, onChanged, setNote }: { person: RegisterPerson; date: string; time: (iso: string | null) => string; active: boolean; onChanged: () => void; setNote: (n: Note) => void }) {
  const { t } = useT();
  const [open, setOpen] = useState<'correct' | 'override' | null>(null);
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

  return (
    <li data-presence-person={person.userId} className="flex flex-col gap-2 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-[8rem] font-bold">{person.name}</span>
        <Badge variant={BADGE[person.state] ?? 'neutral'}>{t(`pres.state.${person.state}` as MessageKey)}</Badge>
        {person.leaveWaiting && <Badge variant="warning">{t('pres.my.waiting')}</Badge>}
        {person.firstInAt && <span>{t('pres.my.in', { time: time(person.firstInAt) })}</span>}
        {person.lastOutAt && <span>{t('pres.my.out', { time: time(person.lastOutAt) })}</span>}
        {person.source && <span className="text-slate/70">{t(`pres.source.${person.source}` as MessageKey)}</span>}
        {active && !person.consented && <span className="text-slate/70">{t('pres.reg.noConsent')}</span>}
      </div>
      {active && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={TAP} aria-expanded={open === 'correct'} onClick={() => setOpen(open === 'correct' ? null : 'correct')}>{t('pres.reg.correct')}</button>
          <button type="button" className={TAP} aria-expanded={open === 'override'} onClick={() => setOpen(open === 'override' ? null : 'override')}>{t('pres.reg.override')}</button>
        </div>
      )}
      {open === 'correct' && (
        <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); void send('/api/app/staff/presence/correct', { userId: person.userId, date, status, reason }, t('pres.reg.corrected')); }}>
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
        <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); void send('/api/app/staff/presence/override', { userId: person.userId, minutes: Number(minutes), reason }, t('pres.reg.overridden')); }}>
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
  const point = lat !== '' && lng !== '' && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng));
  const radiusOk = Number.isInteger(Number(radius)) && Number(radius) >= RADIUS_MIN && Number(radius) <= RADIUS_MAX;

  return (
    <section className={BOX} data-presence-setup={config.enabled ? 'on' : 'off'}>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-base font-bold">{t('pres.setup.title')}</h2>
        <Badge variant={config.enabled ? 'success' : 'neutral'}>{t(config.enabled ? 'pres.setup.on' : 'pres.setup.off')}</Badge>
      </div>
      <p>{t(config.enabled ? 'pres.setup.helpOn' : config.pinned ? 'pres.setup.helpPinned' : 'pres.setup.helpNew')}</p>
      <div className="flex flex-wrap items-end gap-3">
        <button type="button" className={TAP} disabled={busy} onClick={useHere}>{t('pres.setup.useHere')}</button>
        <label className="flex flex-col gap-1 font-semibold">
          {t('pres.setup.lat')}
          <input className={FIELD} inputMode="decimal" value={lat} onChange={(e) => setLat(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1 font-semibold">
          {t('pres.setup.lng')}
          <input className={FIELD} inputMode="decimal" value={lng} onChange={(e) => setLng(e.target.value)} />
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
        {!config.enabled && <button type="button" className={PRIMARY} disabled={busy || !radiusOk || (!config.pinned && !point)} onClick={() => put({ ...(point ? { lat: Number(lat), lng: Number(lng) } : {}), radiusM: Number(radius), enabled: true }, t('pres.setup.turnedOn'))}>{t('pres.setup.turnOn')}</button>}
        {config.enabled && <button type="button" className={TAP} disabled={busy} onClick={() => put({ enabled: false }, t('pres.setup.turnedOff'))}>{t('pres.setup.turnOff')}</button>}
      </div>
      {config.enabled && (
        <label className="flex min-h-[44px] items-center gap-2 font-semibold">
          <input type="checkbox" className="h-5 w-5" checked={config.loginGate} disabled={busy} onChange={(e) => put({ loginGate: e.target.checked }, t(e.target.checked ? 'pres.setup.gateOn' : 'pres.setup.gateOff'))} />
          {t('pres.setup.gate')}
        </label>
      )}
      {config.enabled && <p className="text-slate/70">{t('pres.setup.gateHelp')}</p>}
      {note && <p role={note.ok ? 'status' : 'alert'} className="font-semibold">{note.text}</p>}
    </section>
  );
}
