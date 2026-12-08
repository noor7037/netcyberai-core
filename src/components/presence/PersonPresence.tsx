'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { TAP, FIELD } from '@/components/staff/leave-parts';
import type { MonthRegister } from '@/lib/staff/presence';
import type { MyMonth } from '@/lib/staff/presence';
import { DayKey, PresenceMonthGrid, type GridPerson } from './PresenceMonthGrid';

// A person's month on their page (C578), the Presence tab: the same squares, key and totals as the Month view of the
// Today tab, for one person. The office reads it from the school's month register (their row); a member of staff
// reading their own page reads their own month. Nothing here shows where a person was.

type Month = { month: string; today: string; dates: string[]; closed: ('weekend' | 'holiday' | null)[]; person: GridPerson | null };

const shiftMonth = (month: string, by: number) => {
  const d = new Date(Date.parse(`${month}-01T00:00:00Z`));
  d.setUTCMonth(d.getUTCMonth() + by);
  return d.toISOString().slice(0, 7);
};

export function PersonPresence({ userId, office, presenceOn, initialMonth }: { userId: string; office: boolean; presenceOn: boolean; initialMonth: string | null }) {
  const { t, lang } = useT();
  const [data, setData] = useState<Month | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async (m: string | null) => {
    const url = office ? `/api/app/staff/presence/register?month=${m ?? new Date().toISOString().slice(0, 7)}` : `/api/app/staff/presence/month${m ? `?month=${m}` : ''}`;
    const res = await fetch(url).catch(() => null);
    const got = res?.ok ? await res.json().catch(() => null) : null;
    setFailed(!got);
    if (!got) return;
    if (office) {
      const reg = got as MonthRegister & { today: string };
      setData({ month: reg.month, today: reg.today, dates: reg.dates, closed: reg.closed ?? [], person: reg.people.find((p) => p.userId === userId) ?? null });
      return;
    }
    const mine = got as MyMonth;
    const n = (s: string) => mine.days.filter((d) => d.state === s).length;
    setData({
      month: mine.month, today: mine.today, dates: mine.days.map((d) => d.date), closed: mine.days.map(() => null),
      person: { userId, name: '', days: mine.days.map((d) => d.state), present: n('present'), late: n('late'), absent: n('absent'), onLeave: n('on_leave') },
    });
  }, [office, userId]);
  useEffect(() => {
    if (presenceOn) void load(initialMonth);
  }, [presenceOn, initialMonth, load]);

  if (!presenceOn) {
    return (
      <div data-staff-presence className="flex flex-col items-start gap-2 rounded-xl border border-slate/10 bg-white p-4 text-sm text-slate shadow-sm">
        <p>{t('c578d.prof.presenceOff')}</p>
        {office && <Link href="/app/staff?tab=today" className="inline-flex min-h-[44px] items-center rounded-md bg-sapphire px-5 font-semibold text-white">{t('c578d.prof.presenceOffGo')}</Link>}
      </div>
    );
  }
  if (failed) return <p role="alert" className="rounded-xl border border-slate/10 bg-white p-4 text-sm text-slate shadow-sm">{t('pres.reg.failed')}</p>;
  if (!data) return <p role="status" className="text-sm text-slate/70">{t('c578d.ins.loading')}</p>;
  const monthWords = new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { timeZone: 'UTC', month: 'long', year: 'numeric' });
  const p = data.person;
  const cards: [string, number, string][] = p ? [['present', p.present, 'border-l-emerald'], ['late', p.late, 'border-l-amber'], ['absent', p.absent, 'border-l-coral'], ['leave', p.onLeave, 'border-l-azure']] : [];
  const label: Record<string, 'c578d.card.in' | 'c578d.card.late' | 'c578d.chip.absent' | 'c578d.card.leave'> = { present: 'c578d.card.in', late: 'c578d.card.late', absent: 'c578d.chip.absent', leave: 'c578d.card.leave' };
  return (
    <div data-staff-presence data-presence-month={data.month} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-lg font-bold text-slate">{monthWords.format(new Date(`${data.month}-01T00:00:00Z`))}</h2>
        <div className="flex flex-wrap items-end gap-2 text-sm text-slate">
          <button type="button" className={TAP} onClick={() => load(shiftMonth(data.month, -1))}>{t('pres.my.prev')}</button>
          <label className="flex flex-col gap-1 font-semibold">
            {t('pres.reg.month')}
            <input type="month" className={FIELD} value={data.month} max={data.today.slice(0, 7)} onChange={(e) => e.target.value && load(e.target.value)} />
          </label>
          <button type="button" className={TAP} disabled={data.month >= data.today.slice(0, 7)} onClick={() => load(shiftMonth(data.month, 1))}>{t('pres.my.next')}</button>
        </div>
      </div>
      {p ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {cards.map(([k, n, edge]) => (
              <div key={k} className={`flex min-h-[80px] flex-col justify-between rounded-xl border border-l-4 border-slate/10 bg-white p-3 shadow-sm ${edge}`}>
                <span className="text-3xl font-extrabold tabular-nums text-slate">{n}</span>
                <span className="text-sm font-semibold text-slate">{t(label[k])}</span>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-3 rounded-xl border border-slate/10 bg-white p-4 shadow-sm">
            <DayKey />
            <PresenceMonthGrid dates={data.dates} closed={data.closed} people={[{ ...p, name: p.name || '' }]} link={false} />
          </div>
        </>
      ) : (
        <p className="rounded-xl border border-slate/10 bg-white p-4 text-sm text-slate shadow-sm">{t('c578d.prof.notOnRegister')}</p>
      )}
      {office && <Link href={`/app/staff?tab=today&view=month&month=${data.month}`} className="min-h-[44px] content-center text-sm font-semibold text-royal underline">{t('sprof.presence.register')}</Link>}
    </div>
  );
}
