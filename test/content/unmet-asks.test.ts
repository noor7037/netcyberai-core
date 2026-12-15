import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { countUnmetAsk } from '@/lib/family/resolver';
import type { FamilyChild } from '@/lib/family/children';

// Unmet demand (migration 20261215120000_unmet_topic_asks.sql, docs/50, C634): a refusal for want of a lesson is
// counted per board, class, subject, topic, language and day, with nothing about the child. Made-up data only.
type Q = (s: string, p?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
const A = 'f6200000-0000-4000-8000-0000000000a1';
const B = 'f6200000-0000-4000-8000-0000000000b1';
const asFamily = <T>(account: string, fn: (q: Q) => Promise<T>): Promise<T> =>
  db.pg.transaction(async (tx: { query: Q }) => {
    await tx.query(`select set_config('app.current_account_id', $1, true)`, [account]);
    await tx.query('set local role family_app');
    return fn((s, p) => tx.query(s, p));
  });
const child = (over: Partial<FamilyChild> = {}) => ({ childId: 'c', classLevel: 7, board: 'CBSE', stateCode: 'IN-KA', language: 'en', ...over }) as unknown as FamilyChild;

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  await db.pg.exec(`
    insert into family.accounts (account_id, email) values ('${A}', 'asks-a@example.org'), ('${B}', 'asks-b@example.org');
    insert into family.children (child_id, account_id, first_name, class_level, board_id, language, style, state_code)
      values ('f6200000-0000-4000-8000-0000000000c1', '${A}', 'Ira', 7, 'CBSE', 'en', 'en', 'IN-KA'),
             ('f6200000-0000-4000-8000-0000000000c2', '${B}', 'Dev', 9, 'STATE', 'hi', 'hi', 'IN-KA');
  `);
}, 90_000);
afterAll(async () => {
  await db.stop();
});

describe('content.topic_asks', () => {
  it('holds no child, account, device or words: only what was wanted and how often', async () => {
    const cols = (await db.pg.query(`select column_name from information_schema.columns where table_schema = 'content' and table_name = 'topic_asks' order by ordinal_position`)).rows.map((r: { column_name: string }) => r.column_name);
    expect(cols).toEqual(['board_id', 'class_level', 'subject', 'topic_key', 'language', 'day', 'asks']);
  });

  it('a family cannot read, write or change it directly; only the platform reads it', async () => {
    const t = (await db.pg.query(`select relrowsecurity rls, relforcerowsecurity forced from pg_class where oid = 'content.topic_asks'::regclass`)).rows;
    expect(t).toEqual([{ rls: true, forced: true }]);
    const grants = (await db.pg.query(`select grantee, string_agg(privilege_type, ',' order by privilege_type) p from information_schema.role_table_grants where table_schema = 'content' and table_name = 'topic_asks' and grantee <> 'postgres' group by 1 order by 1`)).rows;
    expect(grants).toEqual([{ grantee: 'nca_super', p: 'SELECT' }]);
    await expect(asFamily(A, (q) => q(`select * from content.topic_asks`))).rejects.toThrow(/permission denied/);
    await expect(asFamily(A, (q) => q(`insert into content.topic_asks (board_id, class_level, subject, topic_key, language, day) values ('CBSE', 7, 'science', '*', 'en', current_date)`))).rejects.toThrow(/permission denied/);
    const fn = (await db.pg.query(`select p.prosecdef, has_function_privilege('family_app', p.oid, 'execute') fam, has_function_privilege('app_user', p.oid, 'execute') school, has_function_privilege('anon', p.oid, 'execute') anon from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'content' and p.proname = 'count_unmet_ask'`)).rows;
    expect(fn).toEqual([{ prosecdef: true, fam: true, school: false, anon: false }]);
  });

  it('counts each refusal for the family\'s own class, per topic and day; another class is not raised', async () => {
    for (let i = 0; i < 3; i++) await asFamily(A, (q) => countUnmetAsk({ query: q }, child(), 'science', 'cbse.c7.science.u1.ch02.t01'));
    await asFamily(A, (q) => countUnmetAsk({ query: q }, child(), 'science', null));
    // Class 9 is not this family's: nothing is added.
    await asFamily(A, (q) => countUnmetAsk({ query: q }, child({ classLevel: 9 }), 'science', 'cbse.c9.science.u1.ch01.t01'));
    // Nor is another board for this family's class.
    await asFamily(A, (q) => countUnmetAsk({ query: q }, child({ board: 'CISCE' }), 'science', 'cisce.c7.science.u1.ch01.t01'));
    // A state-board child counts under the state's own board, in Hindi.
    await asFamily(B, (q) => countUnmetAsk({ query: q }, child({ classLevel: 9, board: 'STATE', language: 'hi' }), 'mathematics', 'st-ka.c9.mathematics.u1.ch01.t01'));
    const rows = (await db.pg.query(`select board_id, class_level, subject, topic_key, language, asks, day = (now() at time zone 'Asia/Kolkata')::date today from content.topic_asks order by board_id, topic_key`)).rows;
    expect(rows).toEqual([
      { board_id: 'CBSE', class_level: 7, subject: 'science', topic_key: '*', language: 'en', asks: 1, today: true },
      { board_id: 'CBSE', class_level: 7, subject: 'science', topic_key: 'cbse.c7.science.u1.ch02.t01', language: 'en', asks: 3, today: true },
      { board_id: 'ST-KA', class_level: 9, subject: 'mathematics', topic_key: 'st-ka.c9.mathematics.u1.ch01.t01', language: 'hi', asks: 1, today: true },
    ]);
  });

  it('a count that cannot be made never breaks the answer the child is being given', async () => {
    const out = await asFamily(A, async (q) => {
      await countUnmetAsk({ query: q }, child(), 'science', 'NOT A KEY!');
      return (await q(`select 1 as ok`)).rows;
    });
    expect(out).toEqual([{ ok: 1 }]);
  });
});
