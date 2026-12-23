import { attendanceColors, type DayMark } from '@/lib/design-tokens';

// The one attendance calendar (C640): a month as a grid, each day in its mark's tint with its short code, a legend and
// the month's counts. Pure markup, no state, so a server page or a client view can draw it. Days after today, and
// days with no mark, are left plain.

export type CalendarWords = {
  // Sunday first, as the school week is read here.
  weekdays: readonly string[];
  mark: Record<DayMark, string>;
  code: Record<DayMark, string>;
  legend: string;
  counts: string;
};

const SHOWN: DayMark[] = ['present', 'absent', 'late', 'leave', 'holiday'];
const COUNTED: DayMark[] = ['present', 'absent', 'late', 'leave'];

export function AttendanceCalendar({ month, marks, today, words, lang, label }: { month: string; marks: Readonly<Record<string, DayMark>>; today?: string; words: CalendarWords; lang: 'en' | 'hi'; label: string }) {
  const first = new Date(`${month}-01T00:00:00Z`);
  const lead = first.getUTCDay();
  const days = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const num = new Intl.NumberFormat(lang === 'hi' ? 'hi-IN' : 'en-IN');
  const cells: ({ n: number; date: string; mark: DayMark | null } | null)[] = [...Array(lead).fill(null)];
  for (let n = 1; n <= days; n++) {
    const date = `${month}-${String(n).padStart(2, '0')}`;
    cells.push({ n, date, mark: marks[date] ?? null });
  }
  const count = (m: DayMark) => Object.entries(marks).filter(([d, v]) => d.startsWith(month) && v === m).length;

  return (
    <div data-attendance-calendar={month} className="flex flex-col gap-3">
      <div role="grid" aria-label={label} className="grid grid-cols-7 gap-1.5">
        <div role="row" className="contents">
          {words.weekdays.map((w) => (
            <span key={w} role="columnheader" className="text-center text-xs font-bold text-slate/80">{w}</span>
          ))}
        </div>
        {cells.map((c, i) =>
          c === null ? (
            <span key={`x${i}`} aria-hidden="true" />
          ) : (
            <span
              key={c.date}
              role="gridcell"
              data-day={c.date}
              data-mark={c.mark ?? 'none'}
              aria-label={c.mark ? `${num.format(c.n)}: ${words.mark[c.mark]}` : num.format(c.n)}
              aria-current={c.date === today ? 'date' : undefined}
              className={`flex h-11 flex-col items-center justify-center rounded-xl leading-none ${c.date === today ? 'ring-2 ring-slate' : ''} ${c.mark ? '' : 'border border-slate/15 bg-white text-slate/80'}`}
              style={c.mark ? { background: attendanceColors[c.mark].tint, color: attendanceColors[c.mark].ink } : undefined}
            >
              <span className="text-[15px] font-extrabold">{num.format(c.n)}</span>
              {c.mark && c.mark !== 'unmarked' && <span className="mt-0.5 text-[10px] font-extrabold">{words.code[c.mark]}</span>}
            </span>
          )
        )}
      </div>
      <ul aria-label={words.legend} className="flex flex-wrap gap-x-3.5 gap-y-2 text-xs font-bold text-slate">
        {SHOWN.map((m) => (
          <li key={m} className="flex items-center gap-1.5">
            <span aria-hidden="true" className="flex h-[18px] min-w-[20px] items-center justify-center rounded-md px-0.5 text-[10px] font-extrabold" style={{ background: attendanceColors[m].tint, color: attendanceColors[m].ink }}>
              {words.code[m]}
            </span>
            {words.mark[m]}
          </li>
        ))}
      </ul>
      <dl aria-label={words.counts} className="grid grid-cols-4 overflow-hidden rounded-xl">
        {COUNTED.map((m) => (
          <div key={m} data-count={m} className="flex flex-col-reverse items-center py-3" style={{ background: attendanceColors[m].tint }}>
            <dt className="text-xs font-bold text-slate">{words.mark[m]}</dt>
            <dd className="text-2xl font-extrabold tabular-nums" style={{ color: attendanceColors[m].ink }}>{num.format(count(m))}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
