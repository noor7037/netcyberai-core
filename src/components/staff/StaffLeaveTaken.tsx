'use client';

import { useT } from '@/components/app-shell/LangContext';
import type { LeaveTaken } from '@/lib/staff/people';

// Leave taken this school year (C578), for the office: the whole school's approved days that have come, by month.
// Never by person (the leave rule in test/staff/leave.test.ts). Counted the same way a person's own profile counts days.
// It is for running the school, never a ranking (docs/26 section 3 rule 4): nobody is sorted or marked by it.

export function StaffLeaveTaken({ taken }: { taken: LeaveTaken }) {
  const { t, tCount, lang } = useT();
  const monthWords = new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { timeZone: 'UTC', month: 'short', year: 'numeric' });
  const most = Math.max(1, ...taken.byMonth.map((m) => m.days));
  const none = taken.byMonth.length === 0;
  return (
    <section data-leave-taken className="flex flex-col gap-3 rounded-xl border border-slate/10 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-base font-bold text-slate">{t('c578d.taken.title')}</h2>
        <p className="text-sm text-slate/70">{taken.session ? t('sprof.leave.session', { session: taken.session }) : t('sprof.leave.allRecord')}</p>
      </div>
      {none ? (
        <p className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t('c578d.taken.none')}</p>
      ) : (
        <>
          <div className="flex flex-col gap-1">
            <h3 className="text-sm font-semibold text-slate">{t('c578d.taken.byMonth')}</h3>
            <ul className="flex flex-col gap-1.5" data-leave-by-month>
              {taken.byMonth.map((m) => (
                <li key={m.month} className="grid grid-cols-[5.5rem_minmax(0,1fr)_4.5rem] items-center gap-2 text-sm text-slate">
                  <span>{monthWords.format(new Date(`${m.month}-01T00:00:00Z`))}</span>
                  <span aria-hidden="true" className="h-3 rounded-full bg-slate/10"><span className="block h-3 rounded-full bg-azure" style={{ width: `${Math.max(4, Math.round((m.days / most) * 100))}%` }} /></span>
                  <span className="text-right tabular-nums">{tCount('leave.days', m.days)}</span>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </section>
  );
}
