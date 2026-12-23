'use client';

import Link from 'next/link';
import { useT } from '@/components/app-shell/LangContext';
import type { ShownState } from '@/lib/staff/presence-rules';
import { DAY_KEY, DAY_LETTER, DAY_SQUARE, DAY_WORD, dayKind } from './presence-view';

// The month as squares (C578): one row per person, one square per day, with the key above and the totals at the end
// of each row. Shared by the Today tab's Month view (everyone) and a person's Presence tab (one row). A day that has
// not come yet, or that the school did not track, is drawn quiet. Each square says its date and state aloud.

export type GridPerson = { userId: string; name: string; role?: string; days: ShownState[]; present: number; late: number; absent: number; onLeave: number };

export function DayKey() {
  const { t } = useT();
  return (
    <ul data-presence-key aria-label={t('c578d.key')} className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-slate">
      {DAY_KEY.map((k) => (
        <li key={k} className="flex items-center gap-2">
          <span aria-hidden="true" className={`flex h-6 w-6 items-center justify-center rounded border text-[11px] font-bold ${DAY_SQUARE[k]}`}>{DAY_LETTER[k]}</span>
          {t(DAY_WORD[k])}
        </li>
      ))}
    </ul>
  );
}

export function PresenceMonthGrid({ dates, closed, people, link = true }: { dates: string[]; closed: ('weekend' | 'holiday' | null)[]; people: GridPerson[]; link?: boolean }) {
  const { t, lang } = useT();
  const locale = lang === 'hi' ? 'hi-IN' : 'en-IN';
  const long = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' });
  return (
    <ul data-presence-grid className="flex flex-col divide-y divide-slate/10">
      {people.map((p) => (
        <li key={p.userId} data-presence-month-person={p.userId} className={`flex flex-col gap-2 py-3 xl:grid xl:items-center xl:gap-4 ${p.name ? 'xl:grid-cols-[11rem_minmax(0,1fr)_15rem]' : 'xl:grid-cols-[minmax(0,1fr)_15rem]'}`}>
          {p.name && (
            <p className="min-w-0 truncate text-sm font-bold text-slate">
              {link ? <Link href={`/app/staff/${p.userId}?tab=presence`} className="underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal">{p.name}</Link> : p.name}
            </p>
          )}
          {/* Two rows of sixteen on a phone; the whole month in one row on a wide screen. */}
          <ol className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-1 xl:[grid-template-columns:var(--cols)]" style={{ ['--cols' as string]: `repeat(${dates.length}, minmax(0, 1fr))` }}>
            {p.days.map((s, i) => {
              const kind = dayKind(s, closed[i] ?? null);
              const label = `${long.format(new Date(`${dates[i]}T00:00:00Z`))}: ${t(DAY_WORD[kind])}`;
              return (
                <li key={dates[i]} title={label} aria-label={label} className={`flex aspect-square min-h-[20px] items-center justify-center rounded border text-[11px] font-bold ${DAY_SQUARE[kind]}`}>
                  <span aria-hidden="true">{DAY_LETTER[kind] || <span className="text-[9px] font-normal">{Number(dates[i].slice(8))}</span>}</span>
                </li>
              );
            })}
          </ol>
          <p className="flex flex-wrap gap-x-3 text-sm text-slate">
            <span>{t('c578d.tot.present', { n: p.present })}</span>
            <span>{t('c578d.tot.late', { n: p.late })}</span>
            <span>{t('c578d.tot.absent', { n: p.absent })}</span>
            <span>{t('c578d.tot.leave', { n: p.onLeave })}</span>
          </p>
        </li>
      ))}
    </ul>
  );
}
