import { trendOf, type Trend } from '@/lib/academics/coverage';
import { classLabel } from '@/lib/frameworks/class-label';

// The rules behind the dashboard's new insights (C578 school b), pure so they are tested without a database. The
// queries that feed them are in office.ts; every rule here says how a figure is worked out. Nothing here ranks
// a child, a class or a teacher: lists keep the school's own order (class order, names), and a share is said
// only where something was counted to say it from.

const pct1 = (part: number, whole: number): number | null => (whole <= 0 ? null : Math.round((part / whole) * 1000) / 10);
export const sharePercent = pct1;

// ---- Children slipping -----------------------------------------------------------------------------------------

// Four windows of seven days ending today (wk 0 is the newest): a child is "slipping" when their share in school
// fell in each of the last three weeks, that is the share of each window is lower than the one before it. The
// share is Early Warning's rule: present or late out of present, late and absent, a day on leave left out of both
// sides. A window with fewer than MIN_DAYS marked days for the child has no share and the child is not listed.
export const SLIP_WINDOWS = 4;
export const MIN_DAYS = 2;
export const SLIP_LISTED_MAX = 10;
export type WeekRow = { student_id: string; name: string; class_name: string | null; class_section: string | null; wk: number; present: number; counted: number };
export type Slipping = { studentId: string; name: string; className: string; rates: number[]; drop: number };

export function slippingChildren(rows: readonly WeekRow[]): { listed: Slipping[]; total: number } {
  const by = new Map<string, { row: WeekRow; weeks: Map<number, WeekRow> }>();
  for (const r of rows) {
    const own = by.get(r.student_id) ?? { row: r, weeks: new Map<number, WeekRow>() };
    own.weeks.set(r.wk, r);
    by.set(r.student_id, own);
  }
  const found: Slipping[] = [];
  for (const { row, weeks } of by.values()) {
    const rates: number[] = []; // oldest first
    for (let wk = SLIP_WINDOWS - 1; wk >= 0; wk--) {
      const w = weeks.get(wk);
      const rate = w && w.counted >= MIN_DAYS ? pct1(w.present, w.counted) : null;
      if (rate === null) break;
      rates.push(rate);
    }
    if (rates.length !== SLIP_WINDOWS) continue;
    if (rates.every((rate, i) => i === 0 || rate < rates[i - 1])) found.push({ studentId: row.student_id, name: row.name, className: classLabel(row.class_name, row.class_section) ?? '', rates, drop: Math.round((rates[0] - rates[rates.length - 1]) * 10) / 10 });
  }
  // The ten to list are those who fell furthest; they are shown in the school's own order (class, then name), not by how far.
  const listed = [...found].sort((a, b) => b.drop - a.drop || a.name.localeCompare(b.name)).slice(0, SLIP_LISTED_MAX);
  return { listed: listed.sort((a, b) => a.className.localeCompare(b.className, 'en', { numeric: true }) || a.name.localeCompare(b.name)), total: found.length };
}

// ---- Weekday pattern -------------------------------------------------------------------------------------------

// Present or late out of every mark saved (the present rate's own rule: a day on leave stays among the marked), by
// the day of the week the mark is for (1 Monday … 7 Sunday).
export type WeekdayRow = { class_id: string; class_name: string; class_section: string | null; weekday: number; present: number; marked: number };
export type WeekdayPattern = { weekdays: number[]; school: { weekday: number; rate: number | null; marks: number }[]; classes: { classId: string; label: string; rates: Record<number, number | null> }[] };

export function weekdayPattern(rows: readonly WeekdayRow[]): WeekdayPattern {
  const days = [...new Set(rows.filter((r) => r.marked > 0).map((r) => r.weekday))].sort((a, b) => a - b);
  const school = days.map((weekday) => {
    const own = rows.filter((r) => r.weekday === weekday);
    const marked = own.reduce((n, r) => n + r.marked, 0);
    return { weekday, rate: pct1(own.reduce((n, r) => n + r.present, 0), marked), marks: marked };
  });
  const order: string[] = [];
  const classes = new Map<string, { classId: string; label: string; rates: Record<number, number | null> }>();
  for (const r of rows) {
    if (!classes.has(r.class_id)) {
      order.push(r.class_id);
      classes.set(r.class_id, { classId: r.class_id, label: classLabel(r.class_name, r.class_section) ?? r.class_name, rates: Object.fromEntries(days.map((d) => [d, null])) });
    }
    classes.get(r.class_id)!.rates[r.weekday] = pct1(r.present, r.marked);
  }
  return { weekdays: days, school, classes: order.map((id) => classes.get(id)!) }; // rows arrive in class order
}

// ---- Fees: the next 30 days, the months, the age of what is overdue -------------------------------------------

export const AGE_BUCKETS = ['0-30', '31-60', '61-90', '90+'] as const;
export type AgeBucket = (typeof AGE_BUCKETS)[number];
// How long a fee has been overdue: whole days from its due date to today, said in these bands.
export function ageBucket(daysOverdue: number): AgeBucket {
  return daysOverdue <= 30 ? '0-30' : daysOverdue <= 60 ? '31-60' : daysOverdue <= 90 ? '61-90' : '90+';
}

// The calendar months a collection rate is worked out for: the last `n`, oldest first, ending with the month of today.
export function lastMonths(today: string, n = 6): { key: string; from: string; to: string }[] {
  const [y, m] = today.split('-').map(Number);
  const out: { key: string; from: string; to: string }[] = [];
  for (let back = n - 1; back >= 0; back--) {
    const start = new Date(Date.UTC(y, m - 1 - back, 1));
    const end = new Date(Date.UTC(y, m - back, 0));
    const iso = (d: Date) => d.toISOString().slice(0, 10);
    out.push({ key: iso(start).slice(0, 7), from: iso(start), to: back === 0 ? today : iso(end) });
  }
  return out;
}

// Collected out of billed for the fees that fell due in a month (waived fees are not billed). Null where nothing fell due.
export const collectionRate = (paid: number, billed: number): number | null => pct1(paid, billed);

// ---- Syllabus pace ---------------------------------------------------------------------------------------------

export type PaceRow = { class_id: string; class_name: string; class_section: string | null; planned: number; taught: number };
export type Pace = { classId: string; label: string; planned: number; taught: number; expected: number | null; trend: Trend | null };

// Units taught against where the class should be by today: the share of the academic session that has passed
// (its start and end dates, set in Setup) of the units planned. With no current session there is no basis for
// "where it should be", so `expected` is null and only taught against planned is said. Summed over a class's subjects.
export function syllabusPace(rows: readonly PaceRow[], elapsedPercent: number | null): Pace[] {
  const by = new Map<string, Pace>();
  for (const r of rows) {
    const own = by.get(r.class_id) ?? { classId: r.class_id, label: classLabel(r.class_name, r.class_section) ?? r.class_name, planned: 0, taught: 0, expected: null, trend: null };
    own.planned += r.planned;
    own.taught += r.taught;
    by.set(r.class_id, own);
  }
  return [...by.values()].map((p) => ({ ...p, expected: elapsedPercent === null ? null : Math.round((p.planned * elapsedPercent) / 100), trend: trendOf(pct1(p.taught, p.planned), elapsedPercent) }));
}

// ---- Homework --------------------------------------------------------------------------------------------------

export type HomeworkRow = { subject_id: string; subject_name: string; teacher_id: string; teacher_name: string; done: number; checked: number };
export type Share = { key: string; name: string; done: number; checked: number; rate: number | null };

const shares = (rows: readonly HomeworkRow[], keyOf: (r: HomeworkRow) => string, nameOf: (r: HomeworkRow) => string): Share[] => {
  const by = new Map<string, Share>();
  for (const r of rows) {
    const own = by.get(keyOf(r)) ?? { key: keyOf(r), name: nameOf(r), done: 0, checked: 0, rate: null };
    own.done += r.done;
    own.checked += r.checked;
    by.set(keyOf(r), own);
  }
  // Alphabetical, never by the share: a list of teachers is not a league table.
  return [...by.values()].filter((s) => s.checked > 0).map((s) => ({ ...s, rate: pct1(s.done, s.checked) })).sort((a, b) => a.name.localeCompare(b.name));
};
// Done out of the marks saved for the assignments due in the days (children on the roll): the school, by subject, by teacher.
export function homeworkShares(rows: readonly HomeworkRow[]): { school: Share; bySubject: Share[]; byTeacher: Share[] } {
  const done = rows.reduce((n, r) => n + r.done, 0);
  const checked = rows.reduce((n, r) => n + r.checked, 0);
  return { school: { key: 'school', name: '', done, checked, rate: pct1(done, checked) }, bySubject: shares(rows, (r) => r.subject_id, (r) => r.subject_name), byTeacher: shares(rows, (r) => r.teacher_id, (r) => r.teacher_name) };
}

// ---- Exam results ------------------------------------------------------------------------------------------------

// A child's percent in a paper (only when every component has a score), in these bands, for a class and subject.
export const EXAM_BANDS = ['under35', '35to49', '50to64', '65to79', '80up'] as const;
export type ExamBand = (typeof EXAM_BANDS)[number];
export const examBand = (percent: number): ExamBand => (percent < 35 ? 'under35' : percent < 50 ? '35to49' : percent < 65 ? '50to64' : percent < 80 ? '65to79' : '80up');

// ---- Teacher load --------------------------------------------------------------------------------------------------

export type LoadRow = { teacher_id: string; name: string; periods: number; covers: number };
