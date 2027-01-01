import type { Row } from '../engine';

// Reads a timetable the way schools keep it in Excel, so nobody types a row for every period. Four shapes:
//   1. a grid for each class: "5 A | 1 | 2 | 3", then a row for each day;
//   2. one sheet for a day or the week: "Day | Class | 1 | 2 | 3", or a day's name above a grid of classes;
//   3. the same turned round: the days across the top and the periods down the side;
//   4. a plain list: Day, Period, Class, Subject, Teacher.
// A cell holds the subject and the teacher in any of the usual ways: "Maths (Anita)", "Maths - Anita", "Maths / Anita",
// or on two lines.

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_WORDS: RegExp[] = [/^(mon|सोम|som)/i, /^(tue|मंगल|mangal)/i, /^(wed|बुध|budh)/i, /^(thu|गुरु|guru|वीर)/i, /^(fri|शुक्र|shukra)/i, /^(sat|शनि|shani)/i, /^(sun|रवि|ravi)/i];
const ROMAN = ['', 'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii', 'xiii', 'xiv'];

const dayOf = (s: string): string => {
  const i = DAY_WORDS.findIndex((re) => re.test(s.trim()));
  return i >= 0 ? DAYS[i] : '';
};

// "1", "P1", "Period 3", "3rd", "IV" -> its number; 0 when it is not a period.
function periodOf(s: string): number {
  const t = s.trim().toLowerCase().split(/[\n(]/)[0].trim();
  const d = t.match(/^(?:period|per|p|कालांश|घंटा)?[ .-]*(\d{1,2})(?:st|nd|rd|th)?$/);
  if (d) return Number(d[1]) >= 1 && Number(d[1]) <= 14 ? Number(d[1]) : 0;
  return Math.max(0, ROMAN.indexOf(t.replace(/^period\s+/, '')));
}

// A break in the day is not a lesson.
const BREAK = /^(lunch|break|recess|assembly|interval|free|library period|prayer|मध्यावकाश|अवकाश|प्रार्थना|-+|—|x)?$/i;

export function readCell(s: string): { subject: string; teacher: string } | null {
  const t = s.trim();
  if (BREAK.test(t)) return null;
  const m = t.match(/^([^(\n]+?)\s*\(([^)]+)\)$/) ?? t.match(/^([^\n]+?)\s*\n\s*([^\n]+)$/) ?? t.match(/^(.+?)\s*(?:\s[-–—:|]\s|[/|:,–—]|\s-|-\s)\s*(.+)$/);
  return m ? { subject: m[1].trim(), teacher: m[2].trim() } : { subject: t, teacher: '' };
}

const LABEL = /^(days?|class|periods?|time|day ?\/ ?period|s\.? ?no\.?|दिन|वार|कक्षा|कालांश)$/i;
const clean = (s: string) => s.replace(/^(class|कक्षा|time ?table( of| for)?)\s*[:-]?\s*/i, '').trim();

export function readTimetable(table: string[][]): { entries: Row[]; noTeacher: number } {
  const out: Row[] = [];
  let noTeacher = 0;
  const put = (day: string, period: number, cls: string, cell: string) => {
    const c = readCell(cell);
    if (!c || !day || !cls) return;
    if (!c.teacher) noTeacher += 1;
    else out.push({ day, period: String(period), class: cls, subject: c.subject, teacher: c.teacher });
  };

  // A plain list names its own columns.
  const head = (table[0] ?? []).map((h) => h.trim().toLowerCase());
  const at = (re: RegExp) => head.findIndex((h) => re.test(h));
  const [d, p, c, s, t] = [at(/^(day|din|दिन|वार)/), at(/^(period|कालांश)/), at(/^(class|section|कक्षा)/), at(/^(subject|विषय)/), at(/^(teacher|शिक्षक|अध्यापक)/)];
  if (d >= 0 && p >= 0 && c >= 0 && t >= 0) {
    for (const r of table.slice(1)) {
      const day = dayOf(r[d] ?? '');
      const n = periodOf(r[p] ?? '');
      if (day && n && (r[c] ?? '').trim() && (r[t] ?? '').trim()) out.push({ day, period: String(n), class: clean(r[c]), subject: (r[s] ?? '').trim(), teacher: r[t].trim() });
    }
    return { entries: out, noTeacher };
  }

  let cols: { at: number; n: number; day: string }[] = [];
  let first = 0; // where the periods start; the cells before them name the day and the class
  let day = '';
  let cls = '';
  for (const r of table) {
    const filled = r.filter((x) => x.trim());
    const across = r.map((x, i) => ({ at: i, n: 0, day: x.trim().length < 12 ? dayOf(x) : '' })).filter((x) => x.day);
    if (across.length >= 3) {
      cols = across;
      first = across[0].at;
      for (const label of r.slice(0, first)) if (label.trim() && !LABEL.test(label.trim())) cls = clean(label);
      continue;
    }
    const periods = r.map((x, i) => ({ at: i, n: periodOf(x), day: '' })).filter((x) => x.n > 0);
    // A heading row counts its periods up from the left.
    if (periods.length >= 2 && periods.every((x, i) => i === 0 || x.n > periods[i - 1].n) && filled.length - periods.length <= 4) {
      cols = periods;
      first = periods[0].at;
      for (const label of r.slice(0, first)) {
        if (dayOf(label)) day = dayOf(label);
        else if (label.trim() && !LABEL.test(label.trim())) cls = clean(label);
      }
      continue;
    }
    if (filled.length === 1) {
      const only = filled[0];
      if (dayOf(only) && only.trim().length < 12) day = dayOf(only);
      else if (only.trim().length <= 24) cls = clean(only);
      continue;
    }
    if (!cols.length) continue;
    if (cols[0].day) {
      const n = Math.max(0, ...r.slice(0, first).map(periodOf));
      if (n) for (const k of cols) put(k.day, n, cls, r[k.at] ?? '');
      continue;
    }
    for (const label of r.slice(0, first)) {
      const x = label.trim();
      if (!x) continue;
      if (dayOf(x)) day = dayOf(x);
      else if (!/^\d{1,2}[:.]\d{2}/.test(x)) cls = clean(x);
    }
    for (const k of cols) put(day, k.n, cls, r[k.at] ?? '');
  }
  return { entries: out, noTeacher };
}
