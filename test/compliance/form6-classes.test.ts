import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { Form6Panel } from '@/components/compliance/Form6Panel';
import { buildChecklist } from '@/lib/compliance/checklist';
import { computeForm6Advisory, saveForm6Figure, type Form6Advisory } from '@/lib/compliance/form6';

// C715: Haryana's fee check compares class by class, on what every child pays, and never says "within the limit" when
// it has compared nothing. Real Postgres, every migration; everything here is made up.

const u = (n: number) => `c7150000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [A, PRINCIPAL, ACCOUNTANT, Y0, Y1, Y2, C1, C2, C2B, TUITION, BUS, ADMISSION] = [1, 11, 12, 60, 61, 62, 51, 52, 53, 81, 82, 83].map(u);
const YEARS = { '2025-26': { id: Y0, from: '2025-04-01' }, '2026-27': { id: Y1, from: '2026-04-01' }, '2027-28': { id: Y2, from: '2027-04-01' } } as const;
const SOURCE = 'https://statistics.example.invalid/cpi';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const as = <T,>(role: string, user: string, fn: (c: any) => Promise<T>): Promise<T> =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db.pg.transaction(async (tx: any) => {
    await tx.query('set local role app_user');
    for (const [k, v] of [['app.current_tenant_id', A], ['app.current_role', role], ['app.current_user_id', user]]) await tx.query(`select set_config($1, $2, true)`, [k, v]);
    return fn(tx);
  });
const read = (role = 'principal', user = PRINCIPAL): Promise<Form6Advisory> => as(role, user, (c) => computeForm6Advisory(c, A, 'IN-HR'));
const save = (input: Record<string, unknown>, role: 'principal' | 'accountant' = 'principal', user = PRINCIPAL) => as(role, user, (c) => saveForm6Figure(c, { schoolId: A, userId: user, role }, 'IN-HR', input));

type Item = [head: string, rupees: number, frequency: string];
let at = 0;
// Saved one after another, as the office does.
const fee = async (classId: string, year: keyof typeof YEARS, items: Item[], from: string = YEARS[year].from) => {
  const { rows } = await db.pg.query(`insert into fee_structures (school_id, class_id, academic_year, session_id, effective_from, created_by, created_at) values ($1, $2, $3, $4, $5, $6, now() + ($7 || ' seconds')::interval) returning structure_id`, [A, classId, year, YEARS[year].id, from, PRINCIPAL, String((at += 1))]);
  for (const [head, rupees, frequency] of items) await db.pg.query(`insert into fee_structure_items (school_id, structure_id, head_id, amount_minor, frequency) values ($1, $2, $3, $4, $5)`, [A, rows[0].structure_id, head, rupees * 100, frequency]);
};
const rises = (a: Form6Advisory) => Object.fromEntries(a.classes.map((c) => [c.className, c.risePercent]));
const row = (a: Form6Advisory) => buildChecklist({ register: null, disclosureCount: null, sqaaf: null, form6: a })[0];

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  await db.pg.exec(`
    insert into schools (school_id, name, jurisdiction) values ('${A}', 'School A', 'IN-HR');
    insert into users (user_id, school_id, email, role, display_name) values ('${PRINCIPAL}', '${A}', 'p@a.invalid', 'principal', 'Priya Principal'), ('${ACCOUNTANT}', '${A}', 'acc@a.invalid', 'accountant', 'Anil Accountant');
    insert into academic_sessions (session_id, school_id, label, start_date, end_date, is_current) values
      ('${Y0}', '${A}', '2025-26', '2025-04-01', '2026-03-31', false), ('${Y1}', '${A}', '2026-27', '2026-04-01', '2027-03-31', true), ('${Y2}', '${A}', '2027-28', '2027-04-01', '2028-03-31', false);
    insert into classes (class_id, school_id, name, session_id) values ('${C1}', '${A}', 'Class 1', '${Y1}'), ('${C2}', '${A}', 'Class 2', '${Y1}'), ('${C2B}', '${A}', 'class 2 ', '${Y2}');
    insert into fee_heads (head_id, school_id, name, is_mandatory) values ('${TUITION}', '${A}', 'Tuition', true), ('${BUS}', '${A}', 'Transport', false), ('${ADMISSION}', '${A}', 'Admission', true);
  `);
}, 120_000);
beforeEach(async () => {
  await db.pg.exec(`delete from fee_structure_items; delete from fee_structures; delete from compliance_config;`);
  await save({ figure: 'cpi', percent: '4', source: SOURCE, readOn: '2026-12-01' });
  await save({ figure: 'deadline', deadline: '2099-02-01', source: SOURCE, readOn: '2026-12-01' });
});
afterAll(async () => {
  await db?.stop();
});

describe('nothing to compare', () => {
  it.each([['no fee structure', []], ['one year of fees', ['2026-27']]] as const)('%s: "cannot tell yet", on the panel and in the checklist', async (_, years) => {
    for (const y of years) await fee(C1, y, [[TUITION, 1000, 'monthly']]);
    const a = await read();
    expect(a).toMatchObject({ cpiState: 'no_comparison', proposedIncreasePercent: null, permissibleIncreasePercent: 9 });
    expect(row(a)).toMatchObject({ state: 'unknown', detail: { key: 'c578h.cl.form6.noCompare' } });
    const html = renderToStaticMarkup(createElement(Form6Panel, { initial: a, canEnter: true }));
    expect(html).toContain('Cannot tell yet');
    expect(html).not.toContain('Within the limit');
  });
});

describe('class by class', () => {
  it('a large rise in one class is not hidden behind the others', async () => {
    for (const [c, now] of [[C1, 1300], [C2, 1000]] as const) {
      await fee(c, '2026-27', [[TUITION, 1000, 'monthly']]);
      await fee(c, '2027-28', [[TUITION, now, 'monthly']]);
    }
    const a = await read();
    expect(rises(a)).toEqual({ 'Class 1': 30, 'Class 2': 0 });
    expect(a).toMatchObject({ year: '2027-28', cpiState: 'above_advisory', worstClass: 'Class 1', proposedIncreasePercent: 30, lastYearTotalMinor: 12_000_00, thisYearTotalMinor: 15_600_00 });
    expect(row(a)).toMatchObject({ state: 'attn', detail: { key: 'c578h.cl.form6.above' } });
    const html = renderToStaticMarkup(createElement(Form6Panel, { initial: a }));
    expect(html.match(/data-cdk-f6-class="above"/g)).toHaveLength(1);
  });

  it('a revised fee counts once: the version in force last, and of two from one day the one saved last', async () => {
    await fee(C1, '2026-27', [[TUITION, 900, 'monthly']]);
    await fee(C1, '2026-27', [[TUITION, 1000, 'monthly']], '2026-10-01');
    await fee(C1, '2027-28', [[TUITION, 5000, 'monthly']]); // typed wrong
    await fee(C1, '2027-28', [[TUITION, 1080, 'monthly']]);
    expect(await read()).toMatchObject({ cpiState: 'within_advisory', proposedIncreasePercent: 8 });
  });

  it('transport and a one-time fee are not a rise for every child; quarterly and yearly fees are', async () => {
    await fee(C1, '2026-27', [[TUITION, 1000, 'monthly']]);
    await fee(C1, '2027-28', [[TUITION, 3150, 'quarterly'], [BUS, 2000, 'monthly'], [ADMISSION, 9000, 'one_time']]);
    expect(await read()).toMatchObject({ cpiState: 'within_advisory', proposedIncreasePercent: 5 });
  });

  it('a class that is new has nothing to compare with; one made again under the same name does', async () => {
    await fee(C2, '2026-27', [[TUITION, 1000, 'monthly']]);
    await fee(C2B, '2027-28', [[TUITION, 1090, 'monthly']]);
    await fee(C1, '2027-28', [[TUITION, 4000, 'monthly']]);
    const a = await read('accountant', ACCOUNTANT);
    expect(rises(a)).toEqual({ 'Class 1': null, 'class 2 ': 9 });
    expect(a.cpiState).toBe('within_advisory'); // exactly the limit
  });

  it('only the two newest years are read', async () => {
    await fee(C1, '2025-26', [[TUITION, 100, 'monthly']]);
    await fee(C1, '2026-27', [[TUITION, 1000, 'monthly']]);
    await fee(C1, '2027-28', [[TUITION, 1000, 'monthly']]);
    expect((await read()).proposedIncreasePercent).toBe(0);
  });
});

describe('a new pay commission', () => {
  it('raises the limit for that year only, by the principal, with an audit row', async () => {
    expect(await save({ figure: 'pay_commission', on: true })).toEqual({ ok: false, reason: 'no_year' });
    await fee(C1, '2025-26', [[TUITION, 1000, 'monthly']]);
    await fee(C1, '2026-27', [[TUITION, 1140, 'monthly']]);
    expect((await read()).cpiState).toBe('above_advisory');
    expect(await save({ figure: 'pay_commission', on: true }, 'accountant', ACCOUNTANT)).toEqual({ ok: false, reason: 'not_allowed' });
    expect(await save({ figure: 'pay_commission', on: 'yes' })).toEqual({ ok: false, reason: 'figure' });
    expect(await save({ figure: 'pay_commission', on: true })).toEqual({ ok: true, figure: 'pay_commission', cleared: false });
    expect(await save({ figure: 'pay_commission', on: true })).toEqual({ ok: false, reason: 'unchanged' });
    const on = await read();
    expect(on).toMatchObject({ payCommission: true, permissibleIncreasePercent: 14, cpiState: 'within_advisory', cpiPercent: 4 });
    expect(renderToStaticMarkup(createElement(Form6Panel, { initial: on, canEnter: true }))).toMatch(/role="switch"[^>]*checked=""/);
    // The next year starts off again.
    await fee(C1, '2027-28', [[TUITION, 1290, 'monthly']]);
    expect(await read()).toMatchObject({ year: '2027-28', payCommission: false, permissibleIncreasePercent: 9, cpiState: 'above_advisory' });
    const { rows } = await db.pg.query(`select after_state from audit_log where event_action = 'compliance_desk.form6_figure_saved' and after_state->>'figure' = 'pay_commission'`);
    expect(rows).toEqual([{ after_state: { figure: 'pay_commission', on: true, year: '2026-27' } }]);
  });

  it('is saved for the year on the screen, while the next year has only an optional fee', async () => {
    await fee(C1, '2026-27', [[TUITION, 1000, 'monthly']]);
    await fee(C1, '2027-28', [[BUS, 500, 'monthly']]);
    expect((await read()).year).toBe('2026-27');
    expect(await save({ figure: 'pay_commission', on: true })).toMatchObject({ ok: true });
    expect(await read()).toMatchObject({ year: '2026-27', payCommission: true, permissibleIncreasePercent: 14 });
  });

  it('takes a year name as long as a session may have', async () => {
    const long = 'Academic session 2027-28 (new)';
    expect(long).toHaveLength(30);
    await fee(C1, '2026-27', [[TUITION, 1000, 'monthly']]);
    await db.pg.query(`update fee_structures set academic_year = $1`, [long]);
    expect(await save({ figure: 'pay_commission', on: true })).toMatchObject({ ok: true });
    expect(await read()).toMatchObject({ year: long, payCommission: true });
  });

  it('can be switched off again', async () => {
    await fee(C1, '2026-27', [[TUITION, 1000, 'monthly']]);
    await save({ figure: 'pay_commission', on: true });
    expect(await save({ figure: 'pay_commission', on: false })).toEqual({ ok: true, figure: 'pay_commission', cleared: true });
    expect(await read()).toMatchObject({ payCommission: false, permissibleIncreasePercent: 9 });
  });
});
