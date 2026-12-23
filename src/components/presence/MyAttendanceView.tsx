'use client';

import { useCallback, useEffect, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { MyLeavePanel } from '@/components/account/MyLeavePanel';
import { BOX, TAP } from '@/components/staff/leave-parts';
import { Badge } from '@/components/ui/Badge';
import { AttendanceCalendar, type CalendarWords } from '@/components/app-ui/AttendanceCalendar';
import type { DayMark } from '@/lib/design-tokens';
import type { MessageKey } from '@/lib/i18n';
import type { MyMonth } from '@/lib/staff/presence';

// My attendance (C572, FEAT-TCH-01): a member of staff's own month. Each day's state, the first check-in and last
// check-out, and for each try its result as the server measured it (inside or outside the radius, the distance in
// metres, where the mark came from). Approved leave shows as on leave and a waiting request as "Waiting", from the
// same leave the account page keeps: "Apply for leave" opens that same form, there is no second one. The person's place
// is not kept and not shown: only the distance.

const STATE_BADGE: Record<string, 'success' | 'warning' | 'danger' | 'neutral'> = { present: 'success', late: 'warning', absent: 'danger', on_leave: 'neutral', not_marked: 'neutral', not_working: 'neutral', not_tracked: 'neutral' };

// The shared calendar's mark for a staff day (C640). A day the person does not work is grey like a holiday; a day not
// yet marked, or where presence is not tracked, is left plain.
const DAY_MARK: Record<string, DayMark | null> = { present: 'present', late: 'late', absent: 'absent', on_leave: 'leave', not_working: 'holiday', not_marked: null, not_tracked: null };

const shiftMonth = (month: string, by: number) => {
  const d = new Date(Date.parse(`${month}-01T00:00:00Z`));
  d.setUTCMonth(d.getUTCMonth() + by);
  return d.toISOString().slice(0, 7);
};

export function MyAttendanceView({ showLeave }: { showLeave: boolean }) {
  const { t, lang } = useT();
  const [month, setMonth] = useState<string | null>(null);
  const [data, setData] = useState<MyMonth | null>(null);
  const [failed, setFailed] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);

  const load = useCallback(async (m: string | null) => {
    const res = await fetch(`/api/app/staff/presence/month${m ? `?month=${m}` : ''}`).catch(() => null);
    const got = res?.ok ? ((await res.json().catch(() => null)) as MyMonth | null) : null;
    setFailed(!got);
    if (got) {
      setData(got);
      setMonth(got.month);
    }
  }, []);
  useEffect(() => {
    void load(null);
  }, [load]);

  const locale = lang === 'hi' ? 'hi-IN' : 'en-IN';
  const dayWords = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' });
  const monthWords = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', month: 'long', year: 'numeric' });
  const time = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : '');

  if (failed) return <p role="alert" className={`${BOX} max-w-2xl text-sm text-slate`}>{t('pres.my.failed')}</p>;
  if (!data || !month) return null;
  const today = data.days.find((d) => d.date === data.today) ?? null;
  const shown = data.days.filter((d) => d.date <= data.today || d.leave !== null);
  const marks: Record<string, DayMark> = {};
  for (const d of data.days) {
    const m = d.date <= data.today ? DAY_MARK[d.state] : d.leave === 'approved' ? 'leave' : null;
    if (m) marks[d.date] = m;
  }
  const marksOf = (k: 'mark' | 'code') => Object.fromEntries((['present', 'absent', 'late', 'leave', 'holiday', 'unmarked'] as const).map((m) => [m, t(`att.${k}.${m}` as MessageKey)])) as Record<DayMark, string>;
  const sunday = Date.UTC(2026, 0, 4);
  const calWords: CalendarWords = {
    weekdays: Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(locale, { timeZone: 'UTC', weekday: 'short' }).format(new Date(sunday + i * 86400000))),
    mark: marksOf('mark'),
    code: marksOf('code'),
    legend: t('att.legend'),
    counts: t('att.counts'),
  };

  return (
    <div data-my-attendance className="flex w-full max-w-2xl flex-col gap-4 text-sm text-slate">
      {!data.active && <p role="status" data-my-attendance-off className={BOX}>{t('pres.my.off')}</p>}
      {data.active && today && (
        <section className={BOX} data-my-attendance-today>
          <h2 className="text-base font-bold">{t('pres.my.today')}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={STATE_BADGE[today.state] ?? 'neutral'}>{t(`pres.state.${today.state}` as MessageKey)}</Badge>
            {today.firstInAt && <span>{t('pres.my.in', { time: time(today.firstInAt) })}</span>}
            {today.lastOutAt && <span>{t('pres.my.out', { time: time(today.lastOutAt) })}</span>}
          </div>
        </section>
      )}

      <section className={BOX}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold">{monthWords.format(new Date(`${month}-01T00:00:00Z`))}</h2>
          <div className="flex gap-2">
            <button type="button" className={TAP} onClick={() => load(shiftMonth(month, -1))}>{t('pres.my.prev')}</button>
            <button type="button" className={TAP} disabled={month >= data.today.slice(0, 7)} onClick={() => load(shiftMonth(month, 1))}>{t('pres.my.next')}</button>
          </div>
        </div>
        {data.active && <AttendanceCalendar month={month} marks={marks} today={data.today} words={calWords} lang={lang === 'hi' ? 'hi' : 'en'} label={monthWords.format(new Date(`${month}-01T00:00:00Z`))} />}
        {shown.length === 0 && <p>{t('pres.my.none')}</p>}
        <ul className="flex flex-col divide-y divide-slate/10">
          {[...shown].reverse().map((d) => (
            <li key={d.date} data-my-attendance-day={d.date} className="flex flex-col gap-1 py-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="min-w-[7rem] font-bold">{dayWords.format(new Date(`${d.date}T00:00:00Z`))}</span>
                <Badge variant={STATE_BADGE[d.state] ?? 'neutral'}>{t(`pres.state.${d.state}` as MessageKey)}</Badge>
                {d.leave === 'waiting' && <Badge variant="warning">{t('pres.my.waiting')}</Badge>}
                {d.leave === 'approved' && d.state !== 'on_leave' && <Badge variant="neutral">{t('pres.state.on_leave')}</Badge>}
                {d.source && <span className="text-slate/70">{t(`pres.source.${d.source}` as MessageKey)}</span>}
              </div>
              {(d.firstInAt || d.lastOutAt) && (
                <p>
                  {d.firstInAt && t('pres.my.in', { time: time(d.firstInAt) })} {d.lastOutAt && t('pres.my.out', { time: time(d.lastOutAt) })}
                </p>
              )}
              {d.checks.map((c, i) => (
                <p key={i} data-my-attendance-check={c.kind} className="text-slate/70">
                  {t(`pres.check.${c.kind}` as MessageKey)} {time(c.at)}:{' '}
                  {c.outcome === 'fail' ? t(c.reason === 'outside' ? 'pres.my.refusedOutside' : c.reason === 'accuracy' ? 'pres.my.refusedAccuracy' : 'pres.my.refusedSpoofed', { distance: c.distanceM }) : c.inside ? t('pres.my.inside', { distance: c.distanceM }) : t('pres.my.allowedOff', { distance: c.distanceM })}
                  {c.overridden && c.outcome === 'pass' ? ` · ${t('pres.my.overridden')}` : ''}
                </p>
              ))}
            </li>
          ))}
        </ul>
      </section>

      {showLeave && (
        <section className="flex flex-col gap-3">
          <div>
            <button type="button" className={TAP} aria-expanded={leaveOpen} onClick={() => setLeaveOpen((o) => !o)}>{t('pres.my.apply')}</button>
          </div>
          {leaveOpen && <MyLeavePanel />}
        </section>
      )}
    </div>
  );
}
