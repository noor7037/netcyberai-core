import type { Sql } from '@/lib/jobs/types';
import { paperInsights } from '@/lib/marking/insights';
import { percent } from './grading';
import { EXAM_RUNNERS, papersOf, type Actor } from './exams';
import { markParts, type Mark, type MarkKind } from './papers';

// What a published exam's real marks say (C578), for the people who run exams. Every figure is worked out when it is
// read from the marks and the approved answer sheets, in the reader's own tenant transaction; nothing is stored.
//   - NO RANK (docs/27 section 3 rule 2): no child is named or ordered by marks. A class and a subject are shown in the
//     school's own order, never best to worst. The spread is a count of children in four steps of the percent.
//   - A child with no mark counted (absent, exempt or nothing entered) is left out of the spread and of the average.
//   - Chapters come only from approved answer sheets (the paper's class view), and only where a question names its
//     chapter. The ones shown are those under the school's own line (Exams settings, support_below), in the order of
//     the class, the subject and the syllabus map: never sorted by marks. An exam without any says so.

export const SPREAD_EDGES = [40, 60, 80] as const; // below 40, 40 to 59, 60 to 79, 80 and above
export type Spread = [number, number, number, number];
export const spreadOf = (percents: readonly number[]): Spread => {
  const s: Spread = [0, 0, 0, 0];
  for (const p of percents) s[p < SPREAD_EDGES[0] ? 0 : p < SPREAD_EDGES[1] ? 1 : p < SPREAD_EDGES[2] ? 2 : 3] += 1;
  return s;
};
export const averageOf = (percents: readonly number[]): number | null => (percents.length ? Math.round((percents.reduce((a, b) => a + b, 0) / percents.length) * 10) / 10 : null);

export type InsightCell = { paperId: string; classId: string; className: string; subjectId: string; subjectName: string; children: number; average: number | null; spread: Spread };
export type InsightClass = { classId: string; className: string; children: number; average: number | null; spread: Spread };
export type WeakChapter = { classId: string; className: string; subjectName: string; chapter: string; percent: number; answers: number };
export type ExamInsights = {
  examId: string;
  classes: InsightClass[]; // in the school's class order
  subjects: { subjectId: string; subjectName: string }[]; // alphabetical
  cells: InsightCell[];
  weakChapters: WeakChapter[]; // chapters under the school's line, in the syllabus map's order; chapters, never children
  line: number | null; // the school's line, percent, as the paper views return it
  approvedPapers: number; // papers of the exam with at least one approved answer sheet
};

export async function examInsights(db: Sql, actor: Actor, examId: string): Promise<ExamInsights | null> {
  if (!EXAM_RUNNERS.includes(actor.role)) return null;
  const papers = (await papersOf(db, actor.schoolId, [examId])).filter((p) => p.published);
  if (!papers.length) return null;
  const rows = (await db.query(`select paper_id, student_id, component, kind, score from marks where school_id = $1 and paper_id = any ($2::uuid[])`, [actor.schoolId, papers.map((p) => p.paperId)])).rows;
  const byChild = new Map<string, Record<string, Mark>>();
  for (const r of rows) {
    const key = `${r.paper_id}|${r.student_id}`;
    const m = byChild.get(key) ?? {};
    m[r.component as string] = { kind: r.kind as MarkKind, score: r.score === null ? null : Number(r.score) };
    byChild.set(key, m);
  }
  const percents = (paperId: string, components: (typeof papers)[number]['components']): number[] => {
    const out: number[] = [];
    for (const [key, marks] of byChild) {
      if (!key.startsWith(`${paperId}|`)) continue;
      const p = percent(markParts(components, marks));
      if (p !== null) out.push(p);
    }
    return out;
  };
  const cells: InsightCell[] = papers.map((p) => {
    const all = percents(p.paperId, p.components);
    return { paperId: p.paperId, classId: p.classId, className: p.className, subjectId: p.subjectId, subjectName: p.subjectName, children: all.length, average: averageOf(all), spread: spreadOf(all) };
  });
  // A class across its subjects: every child's percent in every paper counts once, so a class with more papers is not
  // flattered by an average of averages.
  const classes: InsightClass[] = [];
  for (const p of papers) {
    if (classes.some((c) => c.classId === p.classId)) continue;
    const all = papers.filter((q) => q.classId === p.classId).flatMap((q) => percents(q.paperId, q.components));
    classes.push({ classId: p.classId, className: p.className, children: all.length, average: averageOf(all), spread: spreadOf(all) });
  }
  const subjects = [...new Map(papers.map((p) => [p.subjectId, p.subjectName])).entries()].map(([subjectId, subjectName]) => ({ subjectId, subjectName })).sort((a, b) => a.subjectName.localeCompare(b.subjectName));
  const weak: WeakChapter[] = [];
  let approvedPapers = 0;
  let line: number | null = null;
  for (const p of papers) {
    const ins = await paperInsights(db, actor, p.paperId).catch(() => null);
    if (!ins || !ins.scripts.approved) continue;
    approvedPapers += 1;
    line = ins.supportBelow;
    for (const t of ins.topics) if (t.chapter && t.answers > 0 && t.rounded < ins.supportBelow) weak.push({ classId: p.classId, className: p.className, subjectName: p.subjectName, chapter: t.chapter, percent: t.rounded, answers: t.answers });
  }
  return { examId, classes, subjects, cells, weakChapters: weak, line, approvedPapers };
}

export type ProgressOverview = { papersOpen: number; papersNotBegun: number; sheetsWaiting: number };

// Whole-school marking progress of the exams still open: never per teacher (staff work is not scored or compared,
// docs/26 section 3 rule 4).
export async function markingProgress(db: Sql, actor: Actor, sessionId: string | null): Promise<ProgressOverview | null> {
  if (!EXAM_RUNNERS.includes(actor.role)) return null;
  const open = `from exam_papers p join exams e on e.school_id = p.school_id and e.exam_id = p.exam_id where p.school_id = $1 and e.status = 'open' and e.session_id is not distinct from $2::uuid and not public.exam_class_published(p.exam_id, p.class_id)`;
  const q = (sql: string) => db.query(sql, [actor.schoolId, sessionId]);
  const waiting = Number((await q(`select count(*)::int as n from marking_sheets s join exam_papers p on p.school_id = s.school_id and p.paper_id = s.paper_id join exams e on e.school_id = p.school_id and e.exam_id = p.exam_id where s.school_id = $1 and e.status = 'open' and e.session_id is not distinct from $2::uuid and s.state = 'marked' and not public.exam_class_published(p.exam_id, p.class_id)`)).rows[0]?.n ?? 0);
  const totals = (await q(`select count(*)::int as papers, count(*) filter (where not exists (select 1 from marks m where m.school_id = p.school_id and m.paper_id = p.paper_id) and not exists (select 1 from marking_sheets s where s.school_id = p.school_id and s.paper_id = p.paper_id))::int as not_begun ${open}`)).rows[0];
  return { papersOpen: Number(totals?.papers ?? 0), papersNotBegun: Number(totals?.not_begun ?? 0), sheetsWaiting: waiting };
}
