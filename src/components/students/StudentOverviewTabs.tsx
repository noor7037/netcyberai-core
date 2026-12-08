'use client';

import Link from 'next/link';
import { useT } from '@/components/app-shell/LangContext';
import { formatValue } from '@/components/app-ui/format';
import type { AttendanceSummary, FeesSummaryOfStudent, MarkLine } from '@/lib/students/overview';

// The Attendance, Marks and Fees tabs of the student page (C578): read-only figures from the school's own records, with
// the link to the screen where the work is done. A part that could not be read says so; it never shows a made-up zero.
const BOX = 'flex flex-col gap-3 rounded-lg border border-slate/10 bg-white p-4 text-sm text-slate';
const LINK = 'inline-flex min-h-[44px] items-center font-semibold text-sapphire underline';

function Unread() {
  const { t } = useT();
  return <p role="status" className="rounded-md bg-off-white px-3 py-2">{t('c578g.sd.unread')}</p>;
}

export function AttendanceTab({ data }: { data: AttendanceSummary | null }) {
  const { t, tCount } = useT();
  return (
    <section data-student-attendance className={BOX}>
      <h2 className="text-base font-bold">{t('c578g.sd.att.title', { days: 30 })}</h2>
      {data === null ? (
        <Unread />
      ) : data.days === 0 ? (
        <p className="rounded-md bg-off-white px-3 py-2">{t('c578g.sd.att.none')}</p>
      ) : (
        <>
          <p>{tCount('c578g.sd.att.marked', data.days)}</p>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(['present', 'late', 'absent', 'leave'] as const).map((k) => (
              <div key={k} className="rounded-md border border-slate/10 p-3">
                <dd className="text-2xl font-extrabold tabular-nums">{data[k]}</dd>
                <dt className="text-slate/70">{t(`c578g.sd.att.${k}`)}</dt>
              </div>
            ))}
          </dl>
        </>
      )}
      <Link href="/app/attendance" className={LINK}>{t('c578g.sd.att.open')}</Link>
    </section>
  );
}

export function MarksTab({ data }: { data: MarkLine[] | null }) {
  const { t } = useT();
  return (
    <section data-student-marks className={BOX}>
      <h2 className="text-base font-bold">{t('c578g.sd.marks.title')}</h2>
      {data === null ? (
        <Unread />
      ) : data.length === 0 ? (
        <p className="rounded-md bg-off-white px-3 py-2">{t('c578g.sd.marks.none')}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-slate/10">
          {data.map((m, i) => (
            <li key={i} className="flex flex-wrap items-center justify-between gap-x-3 py-2">
              <span className="min-w-0"><span className="font-semibold">{m.subject}</span> <span className="text-slate/70">· {m.exam}</span></span>
              <span className="font-semibold tabular-nums">{m.kind === 'score' ? `${m.score} / ${m.max}` : t(m.kind === 'absent' ? 'c578g.sd.marks.absent' : 'c578g.sd.marks.exempt')}</span>
            </li>
          ))}
        </ul>
      )}
      <Link href="/app/exams" className={LINK}>{t('c578g.sd.marks.open')}</Link>
    </section>
  );
}

export function FeesTab({ data }: { data: FeesSummaryOfStudent | null }) {
  const { t } = useT();
  return (
    <section data-student-fees className={BOX}>
      <h2 className="text-base font-bold">{t('c578g.sd.fees.title')}</h2>
      {data === null ? (
        <Unread />
      ) : data.entries === 0 ? (
        <p className="rounded-md bg-off-white px-3 py-2">{t('c578g.sd.fees.none')}</p>
      ) : (
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {([['billed', data.billedMinor], ['paid', data.paidMinor], ['overdue', data.overdueMinor]] as const).map(([k, v]) => (
            <div key={k} className="rounded-md border border-slate/10 p-3">
              <dd className="text-2xl font-extrabold tabular-nums">{formatValue(v, 'inr_paise')}</dd>
              <dt className="text-slate/70">{t(`c578g.sd.fees.${k}`)}</dt>
            </div>
          ))}
        </dl>
      )}
      <Link href="/app/fees" className={LINK}>{t('c578g.sd.fees.open')}</Link>
    </section>
  );
}
