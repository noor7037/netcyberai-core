import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';

// Slice 0: a family reads a stored response only once a person has checked it (migration 20261211060000), whatever
// code asks, and the platform's own role still sees and queues the AI-made ones. Made-up data only.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
const STAFF = 'f6000000-0000-4000-8000-0000000000f1';
const family = <T>(fn: (q: (sql: string) => Promise<{ rows: Record<string, unknown>[] }>) => Promise<T>): Promise<T> =>
  db.pg.transaction(async (tx: { query: (s: string) => Promise<{ rows: Record<string, unknown>[] }> }) => {
    await tx.query('set local role family_app');
    return fn((s) => tx.query(s));
  });
beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  await db.pg.query(`insert into content.boards (board_id, name_en) values ('CBSE', 'CBSE') on conflict do nothing`);
}, 90_000);
afterAll(async () => {
  await db.stop();
});

describe('content.responses as a family reads it', () => {
  it('shows nothing AI-made, only what a person checked, and never a withdrawn one', async () => {
    const row = (topic: string, status: string, checked: string) =>
      `insert into content.responses (board_id, class_level, subject, topic_key, language, style, prompt_version, schema_version, blocks, status, provider, model ${checked})`;
    await db.pg.query(`${row('cbse.c7.science.u1.ch01.t01', 'ai_made', '')} values ('CBSE', 7, 'science', 'cbse.c7.science.u1.ch01.t01', 'en', 'en', 'v1', 1, '[]', 'ai_made', 'x', 'y')`);
    await db.pg.query(`${row('cbse.c7.science.u1.ch01.t02', 'checked', ', checked_by, checked_at')} values ('CBSE', 7, 'science', 'cbse.c7.science.u1.ch01.t02', 'en', 'en', 'v1', 1, '[]', 'checked', 'x', 'y', '${STAFF}', now())`);
    const seen = await family((q) => q(`select topic_key from content.responses order by topic_key`));
    expect(seen.rows).toEqual([{ topic_key: 'cbse.c7.science.u1.ch01.t02' }]);
    const staff = (await db.pg.query(`select topic_key from content.responses order by topic_key`)).rows;
    expect(staff).toEqual([{ topic_key: 'cbse.c7.science.u1.ch01.t01' }, { topic_key: 'cbse.c7.science.u1.ch01.t02' }]);
  });

  it('no other permissive read policy can show a family an AI-made or withdrawn row (pg_policies)', async () => {
    // Every permissive policy that can apply to a SELECT by family_app: its own, PUBLIC's, or a role it is a member of.
    const { rows } = await db.pg.query(`
      select policyname, cmd, qual from pg_policies
       where schemaname = 'content' and tablename = 'responses' and permissive = 'PERMISSIVE' and cmd in ('SELECT', 'ALL')
         and exists (select 1 from unnest(roles) r where r = 'public' or pg_has_role('family_app', r, 'MEMBER'))
       order by policyname`);
    expect(rows).toEqual([{ policyname: 'responses_family_read', cmd: 'SELECT', qual: "(status = 'checked'::text)" }]);
    // And the policies bind: row security is on, the table is not family_app's own, and family_app does not bypass it.
    const t = (await db.pg.query(`
      select c.relrowsecurity as rls, pg_has_role('family_app', c.relowner, 'MEMBER') as owns, r.rolbypassrls as bypass
        from pg_class c join pg_namespace n on n.oid = c.relnamespace, pg_roles r
       where n.nspname = 'content' and c.relname = 'responses' and r.rolname = 'family_app'`)).rows;
    expect(t).toEqual([{ rls: true, owns: false, bypass: false }]);
  });

  it('still lets the family add an AI-made one, which only staff can then see and queue', async () => {
    await family((q) => q(`insert into content.responses (board_id, class_level, subject, topic_key, language, style, prompt_version, schema_version, blocks, status, provider, model) values ('CBSE', 7, 'science', 'cbse.c7.science.u1.ch01.t03', 'en', 'en', 'v1', 1, '[]', 'ai_made', 'x', 'y') on conflict do nothing`));
    expect((await family((q) => q(`select topic_key from content.responses where topic_key = 'cbse.c7.science.u1.ch01.t03'`))).rows).toEqual([]);
    expect((await db.pg.query(`select status from content.responses where topic_key = 'cbse.c7.science.u1.ch01.t03'`)).rows).toEqual([{ status: 'ai_made' }]);
  });
});

describe('content.count_waiting_ask (the review queue)', () => {
  it('counts an ask only for a class the calling family has a child in', async () => {
    const A = 'f6000000-0000-4000-8000-0000000000a1';
    await db.pg.exec(`
      insert into family.accounts (account_id, email) values ('${A}', 'queue@example.org');
      insert into family.children (child_id, account_id, first_name, class_level, board_id, language, style, state_code) values ('f6000000-0000-4000-8000-0000000000c1', '${A}', 'Ira', 7, 'CBSE', 'en', 'en', 'IN-KA');
      insert into content.responses (board_id, class_level, subject, topic_key, language, style, prompt_version, schema_version, blocks, status, provider, model, created_at)
        values ('CBSE', 7, 'science', 'cbse.c7.science.q.t01', 'en', 'en', 'v1', 1, '[]', 'ai_made', 'x', 'y', now() - interval '1 day'),
               ('CBSE', 9, 'science', 'cbse.c9.science.q.t01', 'en', 'en', 'v1', 1, '[]', 'ai_made', 'x', 'y', now() - interval '1 day');
    `);
    const ask = (cls: number, topic: string) =>
      db.pg.transaction(async (tx: { query: (s: string, p?: unknown[]) => Promise<unknown> }) => {
        await tx.query(`select set_config('app.current_account_id', $1, true)`, [A]);
        await tx.query('set local role family_app');
        await tx.query(`select content.count_waiting_ask('CBSE', $1, 'science', $2, 'en', 'en', 'v1')`, [cls, topic]);
      });
    await ask(7, 'cbse.c7.science.q.t01');
    await ask(9, 'cbse.c9.science.q.t01');
    expect((await db.pg.query(`select class_level, asks from content.responses where topic_key like 'cbse.c_.science.q.t01' order by class_level`)).rows).toEqual([
      { class_level: 7, asks: 1 },
      { class_level: 9, asks: 0 },
    ]);
  });
});

