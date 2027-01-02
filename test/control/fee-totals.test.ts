import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { loadControlDashboard } from '@/lib/control/dashboard';
import { loadControlInsights } from '@/lib/control/insights';
import { loadLearningPatterns } from '@/lib/control/learning-patterns';
import { loadFeesSummary } from '@/lib/fees/overdue';

// C714: Control's fee totals follow the fee screens' own rule. Before, a part-paid fee was in neither total, and a fee
// past its date was not overdue until the nightly job had run. Real Postgres, every migration; everything is made up.

const u = (n: number) => `c7140000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [A, B, TRIAL] = [u(1), u(2), u(3)];
const TODAY = `(now() at time zone 'Asia/Kolkata')::date`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const platform = <T,>(fn: (tx: any) => Promise<T>): Promise<T> =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db.pg.transaction(async (tx: any) => {
    await tx.query('set local role nca_super');
    return fn(tx);
  });

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  await db.pg.exec(`insert into schools (school_id, name, jurisdiction, is_test_fixture) values ('${A}', 'School A', 'IN-HR', false), ('${B}', 'School B', 'IN-DL', false), ('${TRIAL}', 'Trial School', 'IN-HR', true)`);
  for (const [n, school] of [[21, A], [22, A], [23, A], [24, B], [25, TRIAL]] as const) await db.pg.query(`insert into students (student_id, school_id, admission_no, name, status) values ($1, $2, $3, 'A Child', 'active')`, [u(n), school, `N-${n}`]);
  const fee = async (school: string, student: number, rupees: number, due: string, status: string, paid = 0) => {
    const { rows } = await db.pg.query(`insert into fees_ledger (school_id, student_id, amount_minor, due_date, status) values ($1, $2, $3, ${due}, $4) returning fee_id`, [school, u(student), rupees * 100, status]);
    if (paid) await db.pg.query(`insert into payments (school_id, fee_id, amount_minor, method) values ($1, $2, $3, 'cash')`, [school, rows[0].fee_id, paid * 100]);
  };
  await fee(A, 21, 10_000, `${TODAY} - 9`, 'partial', 4_000); // 6,000 overdue
  await fee(A, 22, 2_000, `${TODAY} - 40`, 'pending'); // overdue by its date; the nightly job has not run
  await fee(A, 23, 3_000, `${TODAY} + 5`, 'pending'); // not due yet
  await fee(A, 23, 5_000, `${TODAY} - 60`, 'paid'); // recorded before payments were kept
  await fee(A, 23, 1_000, `${TODAY} - 5`, 'waived');
  await fee(B, 24, 1_000, `${TODAY} - 5`, 'paid', 1_000);
  await fee(TRIAL, 25, 900_000, `${TODAY} - 5`, 'partial', 400_000); // a trial school is never counted
}, 120_000);
afterAll(async () => {
  await db?.stop();
});

describe('Control’s fee totals', () => {
  it('a part payment is received, and only the rest is due', async () => {
    const d = await platform(loadControlDashboard);
    expect([d.feesCollectedMinor, d.feesDueMinor]).toEqual([10_000_00, 11_000_00]);
  });

  it('are the sum of what each school sees on its own fee screen', async () => {
    const [d, a, b] = await platform(async (tx) => [await loadControlDashboard(tx), await loadFeesSummary(tx, A), await loadFeesSummary(tx, B)] as const);
    expect(d.feesCollectedMinor).toBe(a.collectedMinor + b.collectedMinor);
    expect(d.feesDueMinor).toBe(a.pendingMinor + a.overdueMinor + b.pendingMinor + b.overdueMinor);
  });

  it('a fee is overdue by its date, by what is left of it, and a waived fee is not asked for', async () => {
    const i = await platform(loadControlInsights);
    expect([i.feesOverdueMinor, i.feesOverdueChildren]).toEqual([8_000_00, 2]);
    expect(i.feesCollectedShare).toBe(48); // 10,000 of 21,000
    expect(Object.fromEntries(i.schools.map((s) => [s.name, s.feesCollected]))).toEqual({ 'School A': 45, 'School B': 100 });
  });

  it('overdue fees by age add up to the same overdue total', async () => {
    const p = await platform(loadLearningPatterns);
    expect(p.feesAge.map((x) => x.amountMinor)).toEqual([6_000_00, 2_000_00, 0, 0]);
  });
});
