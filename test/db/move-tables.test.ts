import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';

// The move to the new production database (docs/56, C723) copies a fixed list of tables: scripts/cutover/tables.json.
//
//   - A new table that belongs to no single school must be put in one of its two lists: 'copy' (the product's own
//     content and settings) or 'left' (people, sign-ins, caches, logs, counts), with the reason. Otherwise production
//     would start without it and nobody would know.
//   - Nothing about a person or a school may ever be in 'copy'.
//   - A new scheduled job goes into the list in scripts/cutover/readiness.sql.

const ROOT = path.join(__dirname, '..', '..');
const lists = JSON.parse(readFileSync(path.join(ROOT, 'scripts/cutover/tables.json'), 'utf8')) as {
  copy: { table: string; where?: string }[];
  left: Record<string, string>;
};
const copied = lists.copy.map((e) => e.table);
const readiness = readFileSync(path.join(ROOT, 'scripts/cutover/readiness.sql'), 'utf8');

type Harness = { pg: { query: <T>(sql: string) => Promise<{ rows: T[] }> }; stop: () => Promise<void> };
let db: Harness;
beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
}, 120_000);
afterAll(async () => {
  await db?.stop();
});

const rows = async <T,>(sql: string) => (await db.pg.query<T>(sql)).rows;

describe('what the move to production copies', () => {
  it('decides about every table that belongs to no single school', async () => {
    const tables = await rows<{ t: string }>(`
      select n.nspname || '.' || c.relname as t from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where c.relkind in ('r', 'p') and (n.nspname in ('content', 'control') or n.nspname = 'public'
        and not exists (select 1 from pg_attribute a where a.attrelid = c.oid and a.attname = 'school_id' and not a.attisdropped))`);
    const decided = [...copied, ...Object.keys(lists.left)];
    expect(tables.map((r) => r.t).filter((t) => !decided.includes(t))).toEqual([]);
    expect(new Set(decided).size).toBe(decided.length);
    const all = await rows<{ t: string }>(`select n.nspname || '.' || c.relname as t from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind in ('r', 'p')`);
    expect(decided.filter((t) => !all.some((r) => r.t === t))).toEqual([]);
  });

  it('copies nothing of a school or a family', async () => {
    expect(copied.filter((t) => t.startsWith('family.') || t.startsWith('auth.') || t.startsWith('storage.'))).toEqual([]);
    const withSchool = await rows<{ t: string }>(`
      select n.nspname || '.' || c.relname as t from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
      where a.attname in ('school_id', 'account_id', 'child_id', 'student_id', 'owner_account_id') and not a.attisdropped and c.relkind = 'r'`);
    const mixed = lists.copy.filter((e) => withSchool.some((r) => r.t === e.table));
    // Two tables hold both kinds of row: only the product's own go.
    expect(mixed).toEqual([
      { table: 'content.chapter_contents', where: 'owner_account_id is null and child_id is null' },
      { table: 'public.whatsapp_templates', where: 'school_id is null' },
    ]);
  });

  it('copies parents before the rows that point at them, and needs nothing that stays behind', async () => {
    const links = await rows<{ child: string; parent: string; needed: boolean }>(`
      select cn.nspname || '.' || c.relname as child, pn.nspname || '.' || p.relname as parent,
             (select bool_and(a.attnotnull) from pg_attribute a where a.attrelid = k.conrelid and a.attnum = any(k.conkey)) as needed
      from pg_constraint k join pg_class c on c.oid = k.conrelid join pg_namespace cn on cn.oid = c.relnamespace
        join pg_class p on p.oid = k.confrelid join pg_namespace pn on pn.oid = p.relnamespace where k.contype = 'f'`);
    const ours = links.filter((l) => copied.includes(l.child) && l.child !== l.parent);
    expect(ours.filter((l) => copied.includes(l.parent) && copied.indexOf(l.parent) > copied.indexOf(l.child))).toEqual([]);
    expect(ours.filter((l) => !copied.includes(l.parent) && l.needed)).toEqual([]);
  });

  it('the readiness check knows every scheduled job and file store the migrations make', async () => {
    const jobs = new Set<string>();
    const folder = path.join(ROOT, 'supabase/migrations');
    for (const file of readdirSync(folder).sort()) {
      const sql = readFileSync(path.join(folder, file), 'utf8').replace(/--[^\n]*/g, '');
      for (const [, off, name] of sql.matchAll(/cron\.(un)?schedule\(\s*'([^']+)'/g)) {
        if (off) jobs.delete(name);
        else jobs.add(name);
      }
    }
    // The names between "want_job(name) as (values" and the next line that starts at the margin.
    const named = (list: string) =>
      [...(readiness.match(new RegExp(`${list}\\(name\\) as \\(values([\\s\\S]*?)\\n\\S`))?.[1] ?? '').matchAll(/\('([^']+)'\)/g)].map((m) => m[1]).sort();
    expect(named('want_job')).toEqual([...jobs].sort());
    expect(named('want_bucket')).toEqual((await rows<{ id: string }>('select id from storage.buckets order by id')).map((r) => r.id));
  });
});
