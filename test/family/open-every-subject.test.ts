import { readFileSync, readdirSync } from 'node:fs';
import { afterAll, beforeAll, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { SUBJECT_IDS } from '@/lib/contracts/subjects';

// C720: where Control opens the main subjects, the migration opens every subject the app knows; a short list is left alone.
const DIR = 'supabase/migrations';
const SQL = readFileSync(`${DIR}/${readdirSync(DIR).find((f) => f.endsWith('_c720_open_every_subject.sql'))}`, 'utf8');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
}, 120_000);
afterAll(() => db?.stop());

const after = async (list: readonly string[]) => {
  await db.pg.query(`update control.settings set value = $1::jsonb where key = 'family.open_subjects'`, [JSON.stringify(list)]);
  await db.pg.exec(SQL);
  await db.pg.exec(SQL); // a second run adds nothing
  return (await db.pg.query(`select value from control.settings where key = 'family.open_subjects'`)).rows[0].value as string[];
};

it('opens every subject where the main ones are open, each once', async () => {
  const main = SUBJECT_IDS.slice(0, 20);
  const got = await after([...main, 'mathematics', 'physics', 'accountancy'].filter((s, i, a) => a.indexOf(s) === i));
  expect([...got].sort()).toEqual([...SUBJECT_IDS].sort());
});

it('leaves a short or empty list as Control set it', async () => {
  expect(await after(['science'])).toEqual(['science']);
  expect(await after([])).toEqual([]);
});
