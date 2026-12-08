import type { Sql } from '@/lib/jobs/types';

// Two facts about each paper that the exams list shows beside its entry progress (C578): whether it is also sat online
// (the paper's online test, AQ-4) and how its scanned answer sheets stand (AQ-1: waiting for the teacher's check, or
// approved). Counted in the reader's own tenant transaction; a paper with neither has no entry, never a made-up zero.

export type OnlineState = 'planned' | 'open' | 'closed';
export type PaperExtras = { online: OnlineState | null; sheets: { total: number; toCheck: number; approved: number } | null };

export async function paperExtras(db: Sql, schoolId: string): Promise<Record<string, PaperExtras>> {
  const out: Record<string, PaperExtras> = {};
  const at = (id: string): PaperExtras => (out[id] ??= { online: null, sheets: null });
  const tests = (await db.query(`select paper_id, opened_at, closed_at from online_tests where school_id = $1`, [schoolId])).rows;
  for (const r of tests) at(r.paper_id as string).online = r.closed_at ? 'closed' : r.opened_at ? 'open' : 'planned';
  const sheets = (
    await db.query(
      `select paper_id, count(*)::int as total, count(*) filter (where state = 'marked')::int as to_check, count(*) filter (where state = 'approved')::int as approved
         from marking_sheets where school_id = $1 and state <> 'set_aside' group by paper_id`,
      [schoolId]
    )
  ).rows;
  for (const r of sheets) at(r.paper_id as string).sheets = { total: Number(r.total), toCheck: Number(r.to_check), approved: Number(r.approved) };
  return out;
}
