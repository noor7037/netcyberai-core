import { beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'crypto';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createTestDb, type TestDb } from '../db/pglite-harness';
import { OfficeDashboardView, type OfficeDashboardData } from '@/components/dashboards/OfficeDashboardView';
import type { SchoolEntitlements } from '@/lib/contracts/entitlements';
import { MODULE_REGISTRY } from '@/lib/contracts/modules';
import { loadFeesSummary } from '@/lib/fees/overdue';
import { factContext, factDefinition, loadFact, rangeFor, type FactResult } from '@/lib/insights';
import { indiaDate } from '@/lib/time/india';
import { loadMyDay } from '@/lib/today/cards';

// "Fees overdue" (C137, C163): an entry is overdue when its due date has
// passed, by the date in India, and something is still owed on it, part
// paid or not. What counts is the unpaid balance. One rule for the
// dashboard's tile, its attention item and chart, and My Day's card.

let db: TestDb;
const A = randomUUID();
const B = randomUUID();
const principal = randomUUID();
const TODAY = `(now() at time zone 'Asia/Kolkata')::date`;
const as = (school: string) => ({ role: 'principal' as any, sub: principal, schoolId: school });

beforeAll(async () => {
  db = await createTestDb();
  await db.platform(async (q) => {
    await q.query(`insert into schools (school_id, name, jurisdiction) values ($1, 'A', 'IN-HR'), ($2, 'B', 'IN-DL')`, [A, B]);
    const s = randomUUID();
    await q.query(
      `insert into fees_ledger (school_id, student_id, amount_minor, due_date, status) values
         ($1, $2, 100000, ${TODAY} - 1,  'pending'),   -- due yesterday, still pending: OVERDUE
         ($1, $2, 200000, ${TODAY} - 40, 'pending'),   -- long past, never marked: OVERDUE
         ($1, $2, 400000, ${TODAY} - 5,  'overdue'),   -- already stored as overdue: OVERDUE
         ($1, $2, 800000, ${TODAY},      'pending'),   -- due today: not overdue until the day is over
         ($1, $2, 1600000, ${TODAY} + 7, 'pending'),   -- not yet due
         ($1, $2, 3200000, ${TODAY} - 9, 'paid'),      -- paid, though its date has passed
         ($1, $2, 6400000, ${TODAY} - 9, 'waived'),    -- waived
         ($3, $2, 99900000, ${TODAY} - 9, 'pending')   -- another school's
      `,
      [A, s, B]
    );
    // Part paid and past its date: OVERDUE on what is left (128,000 billed, 28,000 paid). Part paid and not yet due: owed, not overdue.
    const late = (await q.query(`insert into fees_ledger (school_id, student_id, amount_minor, due_date, status) values ($1, $2, 12800000, ${TODAY} - 9, 'partial') returning fee_id`, [A, s])).rows[0].fee_id;
    const early = (await q.query(`insert into fees_ledger (school_id, student_id, amount_minor, due_date, status) values ($1, $2, 500000, ${TODAY} + 3, 'partial') returning fee_id`, [A, s])).rows[0].fee_id;
    await q.query(`insert into payments (school_id, fee_id, amount_minor) values ($1, $2, 2800000), ($1, $3, 100000)`, [A, late, early]);
  });
}, 60000);

describe('the rule, counted in the school’s own rows', () => {
  it('overdue = past its date with money still owed, part paid or not, counted on the balance', async () => {
    const f = await db.tenant(as(A), (q) => loadFeesSummary(q, A));
    expect(f.overdueCount).toBe(4);
    expect(f.overdueMinor).toBe(100000 + 200000 + 400000 + (12800000 - 2800000));
  });

  it('due today is not overdue yet; paid and waived never are; received is the money that came in', async () => {
    const f = await db.tenant(as(A), (q) => loadFeesSummary(q, A));
    expect(f.pendingMinor).toBe(800000 + 1600000 + (500000 - 100000)); // still owed and not past its date
    expect(f.collectedMinor).toBe(3200000 + 2800000 + 100000);
    expect(f.waivedMinor).toBe(6400000);
  });

  it('nothing is counted twice: the parts add up to everything the school billed', async () => {
    const f = await db.tenant(as(A), (q) => loadFeesSummary(q, A));
    const total = Number((await db.query(`select sum(amount_minor) as s from fees_ledger where school_id = $1`, [A])).rows[0].s);
    expect(f.collectedMinor + f.pendingMinor + f.overdueMinor + f.waivedMinor).toBe(total);
  });

  it('another school’s fees are never counted', async () => {
    const f = await db.tenant(as(B), (q) => loadFeesSummary(q, B));
    expect(f).toMatchObject({ overdueCount: 1, overdueMinor: 99900000, collectedMinor: 0 });
  });

  it('the school is asked for by its id: the platform role, which row level security does not narrow, still gets one school’s', async () => {
    const [a, b] = await db.platform(async (q) => [await loadFeesSummary(q, A), await loadFeesSummary(q, B)]);
    expect(a).toMatchObject({ overdueCount: 4, overdueMinor: 100000 + 200000 + 400000 + (12800000 - 2800000) });
    expect(b).toMatchObject({ overdueCount: 1, overdueMinor: 99900000, collectedMinor: 0 });
  });

  it('due this month (C578): still owed, not past its date, due by the last day of this month in India', async () => {
    const C = randomUUID();
    const kid = randomUUID();
    const MONTH_END = `((date_trunc('month', ${TODAY}) + interval '1 month')::date - 1)`;
    await db.platform(async (q) => {
      await q.query(`insert into schools (school_id, name, jurisdiction) values ($1, 'C', 'IN-HR')`, [C]);
      await q.query(
        `insert into fees_ledger (school_id, student_id, amount_minor, due_date, status) values
           ($1, $2, 10000, ${TODAY},         'pending'),  -- due today: this month
           ($1, $2, 20000, ${MONTH_END},     'pending'),  -- the month's last day: this month
           ($1, $2, 40000, ${MONTH_END} + 1, 'pending'),  -- next month's first day: not this month
           ($1, $2, 80000, ${TODAY} - 1,     'pending'),  -- past its date: overdue, not due this month
           ($1, $2, 160000, ${TODAY},        'paid')      -- paid: owed nothing
        `,
        [C, kid]
      );
      const part = (await q.query(`insert into fees_ledger (school_id, student_id, amount_minor, due_date, status) values ($1, $2, 300000, ${MONTH_END}, 'partial') returning fee_id`, [C, kid])).rows[0].fee_id;
      await q.query(`insert into payments (school_id, fee_id, amount_minor) values ($1, $2, 100000)`, [C, part]);
    });
    const f = await db.tenant(as(C), (q) => loadFeesSummary(q, C));
    expect(f.dueThisMonthCount).toBe(3);
    expect(f.dueThisMonthMinor).toBe(10000 + 20000 + (300000 - 100000)); // a part-paid entry counts what is left
    expect(f.overdueCount).toBe(1);
  });

  it('a school with no fees has zeros, not an error', async () => {
    const none = randomUUID();
    const f = await db.tenant(as(none), (q) => loadFeesSummary(q, none));
    expect(f).toEqual({ collectedMinor: 0, pendingMinor: 0, overdueMinor: 0, overdueCount: 0, waivedMinor: 0, dueThisMonthMinor: 0, dueThisMonthCount: 0 });
  });
});

describe('every place that says "overdue" agrees', () => {
  it('My Day’s card counts the same four entries as the dashboard', async () => {
    const ents: SchoolEntitlements = { schoolId: A, plan: 'standard', accessMode: 'full', modules: Object.fromEntries(MODULE_REGISTRY.map((m) => [m.id, { enabled: true, source: 'plan' as const }])) };
    const day = await db.tenant(as(A), (q) => loadMyDay(q, { schoolId: A, userId: principal, role: 'principal' }, ents, { sunday: false }));
    expect(day.cards.find((c) => c.type === 'fees-overdue')).toMatchObject({ count: 4 });
  });

  // The dashboard draws school facts (src/lib/insights, C203); the two fee facts are the summary above, read in
  // the same session. So the tile, the attention item, the hero chip and the chart cannot say another number.
  const feeFacts = () =>
    db.tenant(as(A), async (q) => {
      const ctx = factContext({ schoolId: A, userId: principal, role: 'principal' }, indiaDate(), rangeFor(indiaDate(), 'today'));
      return [await loadFact(q, factDefinition('fees.overdue'), ctx), await loadFact(q, factDefinition('fees.owed'), ctx)];
    });
  const dashboard = (facts: FactResult[]) => renderToStaticMarkup(h(OfficeDashboardView, { data: { schoolName: 'A', rangeId: 'today', range: rangeFor(indiaDate(), 'today'), facts, failed: 0 } satisfies OfficeDashboardData }));

  it('the dashboard’s tile, attention item, hero chip and chart all show the worked-out numbers', async () => {
    const f = await db.tenant(as(A), (q) => loadFeesSummary(q, A));
    const [overdue, owed] = await feeFacts();
    expect([overdue.value, overdue.count, owed.value]).toEqual([f.overdueMinor, f.overdueCount, f.pendingMinor]);
    const html = dashboard([overdue, owed]);
    expect(html).toContain('₹1,07,000'); // the tile: 1,000 + 2,000 + 4,000 + the 1,00,000 left on the part-paid fee
    expect(html).toContain('4 fee entries are overdue');
    expect(html).toContain('due date has passed');
    expect(html).toContain('Not yet due');
    expect(html).toContain('href="/app/fees?show=overdue"');
    expect(html).not.toContain('Part paid (full amount billed)');
  });

  it('with nothing overdue the dashboard does not raise it', async () => {
    const [overdue, owed] = await feeFacts();
    expect(dashboard([{ ...overdue, value: 0, count: 0, attention: false }, owed])).not.toMatch(/fee entr(y is|ies are) overdue/);
  });
});
