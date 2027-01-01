// "Make an exam" in one go (C691): from the exam's type, its first day and the marks, the papers of every class for the
// subjects its teachers teach. Pure, so the screen and its tests read one rule. The route's own limit is kept here too.

export const MAX_PAPERS = 120; // one POST of /api/app/exams takes no more; the rest are added to the exam afterwards

export type FillInput = {
  classes: readonly { classId: string; name: string }[]; // in the school's class order
  subjects: readonly { subjectId: string; name: string }[]; // by name
  taught: readonly { classId: string; subjectId: string }[];
  removed: ReadonlySet<string>; // paperKey of the chips taken out
  firstDay: string; // YYYY-MM-DD, or '' while it is not chosen
  weekdays: readonly number[]; // the days the school works, 0 Sunday
  holidays: readonly string[];
};
export type FillSubject = { subjectId: string; name: string; on: boolean; date: string | null };
export type FillClass = { classId: string; name: string; subjects: FillSubject[] };
export type FillPaper = { classId: string; subjectId: string; date: string };
export type Filled = { classes: FillClass[]; without: string[]; papers: FillPaper[] };

export const paperKey = (classId: string, subjectId: string): string => `${classId}|${subjectId}`;

// The first `count` days from `first` on which a paper can be sat: never a Sunday, never a day the school does not work,
// never a holiday. A calendar that leaves no day at all gives fewer than asked, never a wrong one.
export function paperDays(first: string, count: number, weekdays: readonly number[], holidays: readonly string[]): string[] {
  const start = Date.parse(`${first}T00:00:00Z`);
  if (!first || Number.isNaN(start)) return [];
  const closed = new Set(holidays);
  const out: string[] = [];
  for (let i = 0; out.length < count && i < 730; i++) {
    const day = new Date(start + i * 86_400_000);
    const iso = day.toISOString().slice(0, 10);
    const weekday = day.getUTCDay();
    if (weekday !== 0 && weekdays.includes(weekday) && !closed.has(iso)) out.push(iso);
  }
  return out;
}

// Every class takes its own papers on its own days in a row, one a day, so a subject taken out leaves no gap.
export function fillExam(input: FillInput): Filled {
  const pairs = new Set(input.taught.map((x) => paperKey(x.classId, x.subjectId)));
  const classes: FillClass[] = [];
  const without: string[] = [];
  const papers: FillPaper[] = [];
  for (const c of input.classes) {
    const here = input.subjects.filter((s) => pairs.has(paperKey(c.classId, s.subjectId)));
    if (!here.length) {
      without.push(c.name);
      continue;
    }
    const on = here.filter((s) => !input.removed.has(paperKey(c.classId, s.subjectId)));
    const days = paperDays(input.firstDay, on.length, input.weekdays, input.holidays);
    const dateOf = new Map(on.map((s, i) => [s.subjectId, days[i] ?? null]));
    classes.push({ classId: c.classId, name: c.name, subjects: here.map((s) => ({ subjectId: s.subjectId, name: s.name, on: dateOf.has(s.subjectId), date: dateOf.get(s.subjectId) ?? null })) });
    for (const s of on) {
      const date = dateOf.get(s.subjectId);
      if (date) papers.push({ classId: c.classId, subjectId: s.subjectId, date });
    }
  }
  return { classes, without, papers };
}

// The exam's name from its type: "Unit test", then "Unit test 2" when the session already has one.
export function examName(typeName: string, taken: readonly string[]): string {
  const used = new Set(taken.map((n) => n.trim().toLowerCase()));
  if (!used.has(typeName.toLowerCase())) return typeName;
  let n = 2;
  while (used.has(`${typeName} ${n}`.toLowerCase())) n += 1;
  return `${typeName} ${n}`;
}
