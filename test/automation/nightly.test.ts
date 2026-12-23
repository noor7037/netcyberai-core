import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AUTOMATION_NIGHTLY_JOB, automationNightlyHandler } from '@/lib/automation/job';
import type { AutomationResult } from '@/lib/automation/engine';
import { PermanentJobError, type ClaimedJob, type Sql } from '@/lib/jobs/types';
import { A, B, NOON, TODAY, reset, rows, seed, sessions, u, type Db } from './fixture';

// automation.nightly (C570), modeled on the Early Warning nightly test: the database's own enqueue function (a job a school
// whose module is on and whose records can be changed, only once the deployed runner says it handles the type), the
// deployed runner with its production handlers, and the handler's own rules. The session helpers of src/lib/auth/db.ts are
// pointed at the test database; nothing else is replaced. Every name is made up.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
vi.mock('@/lib/auth/db', async (original) => {
  const real = await original<typeof import('@/lib/auth/db')>();
  return {
    ...real,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    withPlatformService: (fn: any) =>
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      db.pg.transaction(async (tx: any) => {
        await tx.query('set local role nca_super');
        return fn(tx);
      }),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    withSchoolJobContext: (schoolId: string, job: any, fn: any) =>
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      db.pg.transaction(async (tx: any) => {
        for (const s of real.schoolJobContextStatements(schoolId, job)) await tx.query(s.sql, s.params);
        return fn(tx);
      }),
  };
});

import { withPlatformService } from '@/lib/auth/db';
import { HANDLED_TYPES_KEY, recordHandledTypes } from '@/lib/jobs/handled-types';
import { productionHandlers, runDueJobs } from '@/lib/jobs/handlers';

const [C, D, E] = [u(3), u(4), u(5)];
const platform = withPlatformService as unknown as <T>(fn: (c: Sql) => Promise<T>) => Promise<T>;
const jobs = () => rows(db, `select school_id, idempotency_key, payload, status, max_attempts from jobs where type = $1 order by school_id`, [AUTOMATION_NIGHTLY_JOB]) as Promise<{ school_id: string; idempotency_key: string; payload: Record<string, string>; status: string; max_attempts: number }[]>;
const handlersList = async () => (await rows(db, `select value from platform_settings where key = $1`, [HANDLED_TYPES_KEY]))[0]?.value;
const claimed = (schoolId: string | null, payload: Record<string, unknown> = { date: TODAY }): ClaimedJob => ({ jobId: u(900), type: AUTOMATION_NIGHTLY_JOB, payload, attempts: 1, maxAttempts: 5, schoolId, idempotencyKey: `${AUTOMATION_NIGHTLY_JOB}:${schoolId}:${TODAY}` });

beforeAll(async () => {
  db = await seed();
  await reset(db);
  // C: module off. D: read-only. E: suspended. (A and B: module on, full use.)
  await db.pg.exec(`
    set session_replication_role = replica;
    insert into schools (school_id, name, jurisdiction) values ('${C}', 'School C', 'IN-HR'), ('${D}', 'School D', 'IN-HR'), ('${E}', 'School E', 'IN-HR');
    insert into school_entitlements (school_id, plan, access_mode) values ('${C}', 'standard', 'full'), ('${D}', 'standard', 'read_only'), ('${E}', 'standard', 'suspended') on conflict (school_id) do update set access_mode = excluded.access_mode;
    insert into school_module_entitlements (school_id, module_id, enabled, source) values ('${C}', 'automation', false, 'plan'), ('${D}', 'automation', true, 'plan'), ('${E}', 'automation', true, 'plan')
      on conflict (school_id, module_id) do update set enabled = excluded.enabled;
    set session_replication_role = origin;`);
}, 120_000);
afterAll(async () => db?.stop());

describe('nothing is queued before the deployed code can run it', () => {
  it('the migration leaves the list of job types empty, so the scheduler queues nothing', async () => {
    expect(await handlersList()).toEqual([]);
    await db.pg.exec(`select public.automation_nightly_enqueue();`);
    expect(await jobs()).toEqual([]);
  });

  it('the deployed runner handles automation.nightly and writes it down; then one job a school with the module on and records that can be changed, once a night', async () => {
    expect(Object.keys(productionHandlers())).toContain(AUTOMATION_NIGHTLY_JOB);
    expect(await runDueJobs()).toMatchObject({ claimed: 0 });
    expect(await handlersList()).toContain(AUTOMATION_NIGHTLY_JOB);
    await db.pg.exec(`select public.automation_nightly_enqueue(); select public.automation_nightly_enqueue();`);
    const queued = await jobs();
    // A and B; not C (module off), D (read-only) or E (suspended).
    expect(queued.map((j) => j.school_id)).toEqual([A, B]);
    for (const j of queued) expect(j).toMatchObject({ idempotency_key: `${AUTOMATION_NIGHTLY_JOB}:${j.school_id}:${TODAY}`, payload: { date: TODAY }, status: 'pending', max_attempts: 5 });
  });

  it('the runner runs them in each school’s own session: the rule the school switched on makes its card and draft, by no person', async () => {
    expect(await runDueJobs()).toMatchObject({ claimed: 2, succeeded: 2, dead: 0, retried: 0 });
    expect((await jobs()).map((j) => j.status)).toEqual(['succeeded', 'succeeded']);
    // School A switched the rule on; B did not.
    expect(await rows(db, `select school_id, outcome from automation_runs order by school_id`)).toEqual([{ school_id: A, outcome: 'done' }]);
    expect((await rows(db, `select count(*)::int as n from automation_cards where school_id = $1`, [A]))[0].n).toBe(2);
    expect((await rows(db, `select count(*)::int as n from automation_drafts where school_id = $1 and state = 'waiting'`, [A]))[0].n).toBe(2);
    expect(await rows(db, `select 1 from automation_cards where school_id = $1`, [B])).toEqual([]);
    expect(await rows(db, `select actor_user_id, actor_role from audit_log where event_action = 'automation.ran'`)).toEqual([{ actor_user_id: null, actor_role: null }]);
    // Nothing reached a family.
    expect(await rows(db, `select 1 from communication_log`)).toEqual([]);
  });

  it('a second run the same night changes nothing', async () => {
    const results: AutomationResult[] = [];
    const nightly = automationNightlyHandler({ asSchool: sessions(db).asSchool, now: () => NOON, onDone: (_s, r) => results.push(r) });
    await nightly(claimed(A));
    expect(results).toMatchObject([{ status: 'ran', runs: [{ rule: 'absent_3_days', outcome: 'already' }] }]);
    expect((await rows(db, `select count(*)::int as n from automation_runs`))[0].n).toBe(1);
    expect((await rows(db, `select count(*)::int as n from automation_drafts`))[0].n).toBe(2);
  });
});

describe('the handler’s own rules', () => {
  const asSchool = () => sessions(db).asSchool;
  it('a school whose module was switched off after the job was queued is left as it is, and the job succeeds', async () => {
    const results: AutomationResult[] = [];
    await automationNightlyHandler({ asSchool: asSchool(), now: () => NOON, onDone: (_s, r) => results.push(r) })(claimed(C));
    expect(results).toEqual([{ status: 'off' }]);
  });

  it('a job with no school, a bad date, or a day that has not begun in India is refused', async () => {
    const nightly = automationNightlyHandler({ asSchool: asSchool(), now: () => NOON });
    await expect(nightly(claimed(null))).rejects.toBeInstanceOf(PermanentJobError);
    await expect(nightly(claimed(A, { date: 'tomorrow' }))).rejects.toBeInstanceOf(PermanentJobError);
    await expect(nightly(claimed(A, { date: '2999-01-01' }))).rejects.toThrow(/has not begun/);
  });

  it('no school session can run the enqueue function or queue the job; only the owner’s scheduler does', async () => {
    const asApp = (sql: string, params: unknown[] = []) =>
      sessions(db).as({ role: 'principal', user: u(11) }, (tx) => tx.query(sql, params));
    await expect(asApp(`select public.automation_nightly_enqueue()`)).rejects.toThrow(/permission denied/);
    await expect(asApp(`insert into jobs (type, payload, idempotency_key, school_id) values ('automation.nightly', '{}', 'x-automation', $1)`, [A])).rejects.toThrow(/row-level security/);
  });
});
