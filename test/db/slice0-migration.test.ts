import { describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';

// Slice 0 (migration 20261214153456_slice0_child_safety.sql), on a fresh database and on one that already holds the
// state the testing phase left behind. testingMode 'on' keeps the harness from switching testing mode off itself, so
// what is read is what the migration did. Made-up data only.
const MIGRATION = '20261214153456_slice0_child_safety.sql';
const STAFF = 'f6100000-0000-4000-8000-0000000000f1';
type Db = { pg: { query: (s: string, p?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>; transaction: <T>(fn: (tx: { query: (s: string, p?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> }) => Promise<T>) => Promise<T> }; applied: string[]; stop: () => Promise<void> };
const rows = async (db: Db, sql: string, p: unknown[] = []) => (await db.pg.query(sql, p)).rows;
const asFamily = (db: Db, sql: string) =>
  db.pg.transaction(async (tx) => {
    await tx.query('set local role family_app');
    return (await tx.query(sql)).rows;
  });
const response = (topic: string, status: string) =>
  `insert into content.responses (board_id, class_level, subject, topic_key, language, style, prompt_version, schema_version, blocks, status, provider, model${status === 'checked' ? ', checked_by, checked_at' : status === 'withdrawn' ? ', withdrawn_at' : ''})
   values ('CBSE', 7, 'science', '${topic}', 'en', 'en', 'v1', 1, '[]', '${status}', 'x', 'y'${status === 'checked' ? `, '${STAFF}', now()` : status === 'withdrawn' ? ', now()' : ''});`;

// What every database must read after the migration, fresh or upgraded.
async function shipsSafe(db: Db) {
  expect(db.applied).toContain(MIGRATION);
  expect(await rows(db, `select value from control.settings where key = 'ai.testing_mode'`)).toEqual([{ value: 'off' }]);
  expect(await rows(db, `select qual from pg_policies where schemaname = 'content' and tablename = 'responses' and policyname = 'responses_family_read'`)).toEqual([{ qual: "(status = 'checked'::text)" }]);
  for (const fn of ['ai_profile_minors_check', 'ai_paid_route_minors_check']) {
    const def = String((await rows(db, `select pg_get_functiondef(p.oid) d from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'control' and p.proname = $1`, [fn]))[0].d);
    expect(def).not.toMatch(/testing_mode/);
    expect(def).toMatch(/cleared_for_minors/);
  }
  // The ask counter: definer rights, run by the family role only.
  expect(await rows(db, `select p.prosecdef, has_function_privilege('family_app', p.oid, 'execute') fam, has_function_privilege('app_user', p.oid, 'execute') school from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'content' and p.proname = 'count_waiting_ask'`)).toEqual([{ prosecdef: true, fam: true, school: false }]);
  // Testing mode back on still lets no uncleared provider onto a children's route, its own or its paid one.
  await db.pg.query(`update control.settings set value = '"on"'::jsonb where key = 'ai.testing_mode'`);
  await expect(db.pg.query(`update control.ai_profiles set provider_id = 'nvidia', model = 'made-up-model', fallback = '[]' where profile_id = 'family.resolver'`)).rejects.toThrow(/not cleared for minors/);
  await expect(db.pg.query(`insert into control.ai_paid_routes (profile_id, provider_id, model) values ('family.resolver', 'nvidia', 'made-up-model')`)).rejects.toThrow(/not cleared for minors/);
  await db.pg.query(`update control.settings set value = '"off"'::jsonb where key = 'ai.testing_mode'`);
}

describe('the Slice 0 migration', () => {
  it('on a fresh database', async () => {
    const db: Db = await startHarnessDb({ port: 0, testingMode: 'on' });
    try {
      await shipsSafe(db);
    } finally {
      await db.stop();
    }
  }, 120_000);

  it('on a database the testing phase left behind: switched off, rows kept, nothing AI-made or withdrawn readable', async () => {
    const db: Db = await startHarnessDb({
      port: 0,
      testingMode: 'on',
      before: {
        migration: MIGRATION,
        sql: `
          update control.settings set value = '"on"'::jsonb where key = 'ai.testing_mode';
          insert into content.boards (board_id, name_en) values ('CBSE', 'CBSE') on conflict do nothing;
          ${response('cbse.c7.science.u1.ch01.t01', 'ai_made')}
          ${response('cbse.c7.science.u1.ch01.t02', 'checked')}
          ${response('cbse.c7.science.u1.ch01.t03', 'withdrawn')}
          -- A children's route saved on an uncleared provider while testing mode let it through (the old check).
          update control.ai_profiles set provider_id = 'nvidia', model = 'made-up-model', fallback = '[]' where profile_id = 'family.summary';
        `,
      },
    });
    try {
      // Before the migration ran, the family read everything not withdrawn; after it, only the checked one.
      expect(await asFamily(db, `select topic_key from content.responses order by topic_key`)).toEqual([{ topic_key: 'cbse.c7.science.u1.ch01.t02' }]);
      expect((await rows(db, `select count(*)::int n from content.responses`))[0].n).toBe(3);
      // The migration changes no saved route: the one saved during testing stays, and the call-level check refuses it
      // (test/ai/testing-mode.test.ts). Control must move it to a cleared provider.
      expect(await rows(db, `select provider_id from control.ai_profiles where profile_id = 'family.summary'`)).toEqual([{ provider_id: 'nvidia' }]);
      await shipsSafe(db);
    } finally {
      await db.stop();
    }
  }, 120_000);
});
