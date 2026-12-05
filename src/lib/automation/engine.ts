import type { PoolClient } from 'pg';
import { writeAuditLog } from '@/lib/audit/log';
import { entitlementsIfOn } from '@/lib/jobs/school-context';
import { indiaDate } from '@/lib/time/india';
import { AUTOMATION_NIGHTLY_JOB, isRuleKey, type RuleCounts, type RuleKey, type RuleSettings, type RunOutcome } from './catalog';
import { runAbsent3Days } from './rules/absent-3-days';

// Automation OS v1 (C570): runs the rules a school switched on, for one school, inside that school's own session (the
// job's: the principal's role, no person, app.current_job = 'automation.nightly'). Nothing here sends anything.
//   - A school whose module is off (or whose records cannot be changed) is left as it is.
//   - One automation_runs row a rule, and one audit row, each run. A rule runs once a day: a second run the same day
//     finds the day's row and changes nothing. A rule that fails writes a failed run (no student named) and the other rules
//     still run; the next night tries again.
//   - Rules only. No language model.

type RuleFn = (db: PoolClient, ctx: { schoolId: string; today: string; settings: RuleSettings }) => Promise<RuleCounts>;
export const RULES: Record<RuleKey, RuleFn> = { absent_3_days: runAbsent3Days };

export type RuleRun = { rule: RuleKey; outcome: RunOutcome | 'already'; counts: RuleCounts };
export type AutomationResult = { status: 'off' } | { status: 'ran'; runs: RuleRun[] };

export async function runAutomation(db: PoolClient, schoolId: string, now: Date = new Date()): Promise<AutomationResult> {
  if (!(await entitlementsIfOn(db, schoolId, 'automation'))) return { status: 'off' };
  const today = indiaDate(now);
  // One run of a school at a time.
  await db.query(`select pg_advisory_xact_lock(hashtext($1))`, [`automation:${schoolId}`]);
  const enabled = (await db.query(`select key, settings from automation_rules where school_id = $1 and enabled order by key`, [schoolId])).rows as { key: string; settings: RuleSettings }[];
  const runs: RuleRun[] = [];
  for (const rule of enabled) {
    if (!isRuleKey(rule.key)) continue;
    const key = rule.key;
    if ((await db.query(`select 1 from automation_runs where school_id = $1 and rule_key = $2 and run_date = $3::date and outcome <> 'failed'`, [schoolId, key, today])).rows[0]) {
      runs.push({ rule: key, outcome: 'already', counts: {} });
      continue;
    }
    const startedAt = new Date();
    let outcome: RunOutcome;
    let counts: RuleCounts = {};
    let error: string | null = null;
    await db.query('savepoint automation_rule');
    try {
      counts = await RULES[key](db, { schoolId, today, settings: rule.settings ?? {} });
      await db.query('release savepoint automation_rule');
      outcome = counts.cardsOpened + counts.draftsWritten + counts.cardsClosed > 0 ? 'done' : 'nothing';
    } catch (err) {
      await db.query('rollback to savepoint automation_rule');
      outcome = 'failed';
      counts = {};
      // The kind of error and the database's code only: never a message, which could name a child.
      const code = (err as { code?: unknown } | null)?.code;
      error = `${err instanceof Error ? err.name : 'Error'}${typeof code === 'string' ? ` ${code}` : ''}`.slice(0, 300);
    }
    const finishedAt = new Date(Math.max(startedAt.getTime(), Date.now()));
    const runId = (await db.query(
      `insert into automation_runs (school_id, rule_key, run_date, started_at, finished_at, outcome, counts, error) values ($1, $2, $3::date, $4, $5, $6, $7::jsonb, $8) returning run_id`,
      [schoolId, key, today, startedAt.toISOString(), finishedAt.toISOString(), outcome, JSON.stringify(counts), error]
    )).rows[0].run_id as string;
    await writeAuditLog(db, { schoolId, actorUserId: null, actorRole: null, eventAction: 'automation.ran', targetType: 'automation_runs', targetId: runId, afterState: { rule: key, date: today, outcome, counts, by: AUTOMATION_NIGHTLY_JOB } });
    runs.push({ rule: key, outcome, counts });
  }
  return { status: 'ran', runs };
}
