import { callAreas } from '@/lib/mcp/activity';
import type { Sql } from '@/lib/jobs/types';
import type { AssistantDay } from './evening';

// Kept apart from job.ts so the summary page never imports a scheduled job (test/jobs/school-checks.test.ts).
// What the connected assistants looked up in the 24 hours before `now`, from mcp_calls (which only the backend role
// reads): the count, how many were refused, and the areas of the school they touched. Never a question or an answer.
export async function assistantDay(db: Sql, schoolId: string, now: Date): Promise<AssistantDay> {
  const { rows } = await db.query(
    `select c.routes, c.outcome
       from mcp_calls c join mcp_grants g on g.grant_id = c.grant_id
      where c.school_id = $1 and g.school_id = $1 and c.created_at > $2::timestamptz - interval '24 hours' and c.created_at <= $2::timestamptz`,
    [schoolId, now.toISOString()]
  );
  const count = new Map<string, number>();
  for (const r of rows) for (const a of callAreas((r.routes as string[] | null) ?? [])) count.set(a, (count.get(a) ?? 0) + 1);
  return {
    lookups: rows.length,
    refused: rows.filter((r) => r.outcome === 'refused').length,
    areas: [...count.entries()].sort((x, y) => y[1] - x[1]).map(([area, c]) => ({ area: area as AssistantDay['areas'][number]['area'], count: c })),
  };
}
