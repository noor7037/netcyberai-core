import { averageOf } from '@/lib/exams/result-insights';
import { percent } from '@/lib/exams/grading';
import { markParts, type Mark, type MarkKind, type PaperComponent } from '@/lib/exams/papers';
import type { InsightsSql } from '@/lib/insights/types';
import type { GrowthLearning } from './growth';

// The learning half of "Growth so far" (C664): the same children in the same subject, first published exam and latest.
// The percent of a paper is the exam module's own (markParts, percent). A child who was absent or exempt has no
// percent for that paper, so the paper is not one of theirs. Only published results count: a draft mark never does.

export async function sameChildrenLearning(db: InsightsSql, schoolId: string): Promise<GrowthLearning | null> {
  const papers = (
    await db.query(
      `select p.paper_id, p.exam_id, p.subject_id, p.components, coalesce(p.paper_date, e.date, (p.created_at at time zone 'Asia/Kolkata')::date)::text as day
         from exam_papers p join exams e on e.school_id = p.school_id and e.exam_id = p.exam_id
        where p.school_id = $1 and public.exam_class_published(p.exam_id, p.class_id)
        order by day, p.exam_id, p.paper_id`,
      [schoolId]
    )
  ).rows;
  if (new Set(papers.map((p) => p.exam_id)).size < 2) return null;
  const marks = (await db.query(`select paper_id, student_id, component, kind, score from marks where school_id = $1 and paper_id = any ($2::uuid[])`, [schoolId, papers.map((p) => p.paper_id)])).rows;
  const byPaper = new Map<string, Map<string, Record<string, Mark>>>();
  for (const m of marks) {
    const paper = byPaper.get(m.paper_id as string) ?? new Map<string, Record<string, Mark>>();
    const child = paper.get(m.student_id as string) ?? {};
    child[m.component as string] = { kind: m.kind as MarkKind, score: m.score === null ? null : Number(m.score) };
    paper.set(m.student_id as string, child);
    byPaper.set(m.paper_id as string, paper);
  }
  // Papers come in the order of their day, so the first percent met is the first exam's and the last the latest's.
  type Pair = { child: string; day: string; first: number; latest: number | null };
  const pairs = new Map<string, Pair>();
  for (const p of papers) {
    for (const [child, given] of byPaper.get(p.paper_id as string) ?? []) {
      const got = percent(markParts(p.components as PaperComponent[], given));
      if (got === null) continue;
      const key = `${child}|${p.subject_id}`;
      const pair = pairs.get(key);
      if (!pair) pairs.set(key, { child, day: p.day as string, first: got, latest: null });
      else if ((p.day as string) > pair.day) pair.latest = got;
    }
  }
  const both = [...pairs.values()].filter((p): p is Pair & { latest: number } => p.latest !== null);
  if (!both.length) return null;
  return {
    results: both.length,
    children: new Set(both.map((p) => p.child)).size,
    first: averageOf(both.map((p) => p.first)) as number,
    latest: averageOf(both.map((p) => p.latest)) as number,
  };
}
