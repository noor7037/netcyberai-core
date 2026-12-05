import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bankCsv, openBank } from '@/lib/payroll/bank';
import { paiseFromRupees } from '@/lib/payroll/rules';
import { addAdjustment, approveRun, bankNets, checkRun, draftRun, getRun, markPaid, payslip, sendBack, setLopDays, syncPayees } from '@/lib/payroll/store';
import { A, ENV, NITA, PRINCIPAL, TARA, TARUN, accountant, actor, admin, as, bank, flags, head, payeeOf, platform, principal, sql, start, tara, typeRules, type Db } from './harness';

// The monthly run on the whole schema as the app's own database role: the state machine, the maker-checker rule, a paid month
// that never changes, a checked month sent back with its history kept, the acceptance test of docs/29 item 21 (three staff, a
// provident fund rule, a professional tax table and a typed TDS line; the payslips equal the bank file to the paisa), arrears,
// loss of pay from attendance and typed.

const NOW = new Date('2026-12-05T06:00:00Z');
let db: Db;
let tara_p: string;
let tarun_p: string;
let nita_p: string;
let octRun: string;
let novRun: string;

const draft = (month: string, who = accountant) => as(db, who, (c) => draftRun(c, actor(who), month, NOW));
const view = (runId: string, who = accountant) => as(db, who, (c) => getRun(c, actor(who), runId));
const step = (fn: typeof checkRun, runId: string, who: typeof accountant) => as(db, who, (c) => fn(c, actor(who), runId));

describe('payroll runs', () => {
  beforeAll(async () => {
    db = await start();
    await as(db, accountant, (c) => syncPayees(c, actor(accountant)));
    [tara_p, tarun_p, nita_p] = [await payeeOf(db, TARA), await payeeOf(db, TARUN), await payeeOf(db, NITA)];
    // Three staff. Tara: basic, a percent allowance, a fixed one, provident fund, professional tax, a typed tax amount.
    await head(db, accountant, tara_p, { headName: 'Basic', amountMinor: 3_000_000, countsForStatutory: true });
    await head(db, accountant, tara_p, { headName: 'HRA', calc: 'percent', percentBp: 4000, ofHeads: ['Basic'] });
    await head(db, accountant, tara_p, { headName: 'Transport', amountMinor: 150_000 });
    await head(db, accountant, tarun_p, { headName: 'Basic', amountMinor: 2_500_000, countsForStatutory: true });
    await head(db, accountant, nita_p, { headName: 'Basic', amountMinor: 2_000_000, countsForStatutory: true });
    await flags(db, accountant, tara_p, { pfApplicable: true, ptApplicable: true, ptState: 'Testland', tdsMinor: 250_000 });
    for (const [i, p] of [tara_p, tarun_p, nita_p].entries()) await bank(db, accountant, p, i + 1, i === 0 ? 'ABCDE1234F' : null);
    await typeRules(db);
  }, 120_000);
  afterAll(async () => db?.stop());

  it('every staff account is a payee, once, and the office adds a person with no login', async () => {
    const rows = await sql(db, `select count(*)::int as n from payroll_payees where school_id = $1`, [A]);
    expect(rows[0].n).toBe(6); // principal, admin, accountant and the three teachers
    expect(await as(db, accountant, (c) => syncPayees(c, actor(accountant)))).toBe(0);
  });

  it('a month with a rule missing is blocked with a plain reason, and is not checked; unflagged, it goes through', async () => {
    await flags(db, accountant, nita_p, { esiApplicable: true });
    const made = await draft('2026-10');
    if (!made.ok) throw new Error(JSON.stringify(made));
    octRun = made.runId;
    const v = await view(octRun);
    expect(v?.people.find((p) => p.payeeId === nita_p)?.notes.blockers).toEqual([{ code: 'esi_rule_missing' }]);
    expect(await step(checkRun, octRun, accountant)).toEqual({ ok: false, reason: 'blocked' });
    expect((await view(octRun))?.run.state).toBe('draft');
    await flags(db, accountant, nita_p, { esiApplicable: false });
    expect((await draft('2026-10')).ok).toBe(true);
    // The people with no heads are named, not silently left out.
    expect((await view(octRun))?.skipped.length).toBe(3);
  });

  it('the step by role: the accountant checks, the principal approves, the accountant pays', async () => {
    expect(await step(approveRun, octRun, principal)).toEqual({ ok: false, reason: 'wrong_state' });
    expect(await step(checkRun, octRun, principal)).toEqual({ ok: false, reason: 'not_allowed' });
    expect(await step(checkRun, octRun, accountant)).toEqual({ ok: true });
    expect(await step(approveRun, octRun, accountant)).toEqual({ ok: false, reason: 'not_allowed' });
    expect(await as(db, accountant, (c) => markPaid(c, actor(accountant), octRun, 'UTR0'))).toEqual({ ok: false, reason: 'wrong_state' });
  });

  it('a checked month is sent back to draft by drafting it again, and its history is kept', async () => {
    const again = await draft('2026-10');
    expect(again).toMatchObject({ ok: true, created: false, backToDraft: true });
    const v = await view(octRun);
    expect(v?.run).toMatchObject({ state: 'draft', redrafts: 1, checkedBy: null });
    expect(v?.history.map((h) => h.action)).toEqual(['drafted', 'recomputed', 'checked', 'redrafted', 'recomputed']);
    expect(await step(checkRun, octRun, accountant)).toEqual({ ok: true });
    expect(await as(db, accountant, (c) => sendBack(c, actor(accountant), octRun))).toEqual({ ok: true });
    expect(await step(checkRun, octRun, accountant)).toEqual({ ok: true });
  });

  it('maker-checker: the person who checked never approves, whatever their role; the school admin may do either step, never both', async () => {
    // The school admin checks, so the school admin cannot approve; the principal can.
    expect(await as(db, accountant, (c) => sendBack(c, actor(accountant), octRun))).toEqual({ ok: true });
    expect(await step(checkRun, octRun, admin)).toEqual({ ok: true });
    expect(await step(approveRun, octRun, admin)).toEqual({ ok: false, reason: 'same_person' });
    // The same rule is held by the database itself, not only by the app.
    await expect(as(db, admin, (c) => c.query(`update payroll_runs set state = 'approved' where run_id = $1`, [octRun]))).rejects.toThrow(/did not check|checked a month/i);
    expect(await step(approveRun, octRun, principal)).toEqual({ ok: true });
    expect((await view(octRun))?.run).toMatchObject({ state: 'approved', checkedBy: expect.any(String), approvedBy: PRINCIPAL });
  });

  it('the database refuses a step the roles do not allow, a skipped step and a month that is deleted', async () => {
    // A teacher can change nothing of a month: the row is not theirs to update.
    expect((await as(db, tara, (c) => c.query(`update payroll_runs set state = 'paid', paid_ref = 'x' where run_id = $1`, [octRun]))).rowCount).toBe(0);
    expect((await view(octRun))?.run.state).toBe('approved');
    await expect(as(db, principal, (c) => c.query(`update payroll_runs set state = 'paid', paid_ref = 'x' where run_id = $1`, [octRun]))).rejects.toThrow(/marked paid by/);
    await expect(as(db, accountant, (c) => c.query(`delete from payroll_runs where run_id = $1`, [octRun]))).rejects.toThrow();
    const sneak = await draft('2026-10');
    expect(sneak).toEqual({ ok: false, reason: 'locked' });
  });

  it('paid needs the bank’s reference, and a paid month and its lines never change again', async () => {
    expect(await as(db, accountant, (c) => markPaid(c, actor(accountant), octRun, '   '))).toEqual({ ok: false, reason: 'reference' });
    expect(await as(db, accountant, (c) => markPaid(c, actor(accountant), octRun, 'UTR-OCT-1'))).toEqual({ ok: true });
    expect((await view(octRun))?.run).toMatchObject({ state: 'paid', paidRef: 'UTR-OCT-1' });
    const lines = (await sql(db, `select count(*)::int as n from payroll_run_lines where run_id = $1`, [octRun]))[0].n;
    expect(lines).toBeGreaterThan(0);
    for (const who of [accountant, principal, admin]) {
      await expect(as(db, who, (c) => c.query(`update payroll_runs set paid_ref = 'changed' where run_id = $1`, [octRun]))).rejects.toThrow(/paid month never changes/);
      // The rows of a month that is not a draft are not the office's to delete or change: nothing is touched.
      expect((await as(db, who, (c) => c.query(`delete from payroll_run_lines where run_id = $1`, [octRun]))).rowCount).toBe(0);
      await expect(as(db, who, (c) => c.query(`update payroll_run_lines set amount_minor = 1 where run_id = $1`, [octRun]))).rejects.toThrow();
      await expect(as(db, who, (c) => c.query(`insert into payroll_run_lines (school_id, run_id, payee_id, head_name, kind, source, amount_minor) values ($1, $2, $3, 'Extra', 'earning', 'adjustment', 5)`, [A, octRun, tara_p]))).rejects.toThrow();
    }
    expect((await sql(db, `select count(*)::int as n from payroll_run_lines where run_id = $1`, [octRun]))[0].n).toBe(lines);
    // Even the database owner's own session meets the triggers.
    await expect(db.pg.query(`update payroll_runs set paid_ref = 'owner' where run_id = $1`, [octRun])).rejects.toThrow(/paid month never changes/);
    await expect(db.pg.query(`delete from payroll_run_lines where run_id = $1`, [octRun])).rejects.toThrow(/not a draft/);
    await expect(db.pg.query(`update payroll_run_lines set amount_minor = 1 where run_id = $1`, [octRun])).rejects.toThrow(/not a draft/);
    expect(await as(db, accountant, (c) => addAdjustment(c, actor(accountant), octRun, { payeeId: tara_p, headName: 'Late', kind: 'earning', amountMinor: 100, reason: 'a try' }))).toEqual({ ok: false, reason: 'wrong_state' });
  });

  it('a raise typed late for a paid month comes as an arrears line next month, once; a correction is a one-off line', async () => {
    // Tarun's basic was 25,000.00 in October; it is typed now as 26,000.00 from 1 October.
    await head(db, accountant, tarun_p, { headName: 'Basic', amountMinor: 2_600_000, effectiveFrom: '2026-10-01', countsForStatutory: true });
    const made = await draft('2026-11');
    if (!made.ok) throw new Error(JSON.stringify(made));
    novRun = made.runId;
    let v = await view(novRun);
    const tarun = v?.people.find((p) => p.payeeId === tarun_p);
    expect(tarun?.lines.map((l) => [l.headName, l.kind, l.amountMinor, l.forMonth])).toEqual([['Basic', 'earning', 2_600_000, null], ['Arrears', 'earning', 100_000, '2026-10-01']]);
    expect(tarun?.netMinor).toBe(2_700_000);
    // A one-off line in this month corrects the October of someone else.
    expect(await as(db, accountant, (c) => addAdjustment(c, actor(accountant), novRun, { payeeId: nita_p, headName: 'Correction for October', kind: 'earning', amountMinor: 50_000, reason: 'October was short' }))).toEqual({ ok: true });
    v = await view(novRun);
    expect(v?.people.find((p) => p.payeeId === nita_p)?.netMinor).toBe(2_050_000);
    expect(v?.adjustments).toHaveLength(1);
  });

  it('loss of pay with attendance off is typed per person with a reason, audited, and never taken from nothing', async () => {
    const v = await view(novRun);
    expect(v?.run.presenceMode).toBe('not_tracked');
    expect(v?.people.every((p) => p.lines.every((l) => l.source !== 'lop'))).toBe(true);
    expect(await as(db, accountant, (c) => setLopDays(c, actor(accountant), novRun, nita_p, 3, 'x'))).toEqual({ ok: false, reason: 'reason' });
    expect(await as(db, accountant, (c) => setLopDays(c, actor(accountant), novRun, nita_p, 3, 'Three days without leave'))).toEqual({ ok: true });
    const nita = (await view(novRun))?.people.find((p) => p.payeeId === nita_p);
    expect(nita?.lines.find((l) => l.source === 'lop')).toMatchObject({ amountMinor: 200_000, lopDays: 3, basisDays: 30 });
    expect(nita?.notes).toMatchObject({ lopSource: 'typed', lopReason: 'Three days without leave' });
    expect(nita?.netMinor).toBe(2_000_000 + 50_000 - 200_000);
    expect((await sql(db, `select count(*)::int as n from audit_log where event_action = 'payroll.lop_typed' and after_state->>'reason' = 'Three days without leave'`))[0].n).toBe(1);
    // The setting: a working-day basis changes what a day is.
    await sql(db, `insert into payroll_settings (school_id, lop_basis) values ($1, 'working_days')`, [A]);
    await draft('2026-11');
    expect((await view(novRun))?.people.find((p) => p.payeeId === nita_p)?.lines.find((l) => l.source === 'lop')?.basisDays).toBeGreaterThan(20);
    await sql(db, `delete from payroll_settings where school_id = $1`, [A]);
    await draft('2026-11');
  });

  it('acceptance (docs/29 item 21): three staff, a PF rule, a PT table and a TDS line; drafted, approved, paid; each payslip equals the bank file to the paisa', async () => {
    const v = await view(novRun);
    const tara = v?.people.find((p) => p.payeeId === tara_p);
    // Basic 30,000.00 + HRA 40% 12,000.00 + Transport 1,500.00 = 43,500.00. PF 12% of the 15,000.00 ceiling = 1,800.00;
    // professional tax 200.00; the typed tax 2,500.00.
    expect(tara?.lines.map((l) => [l.headName, l.kind, l.amountMinor])).toEqual([
      ['Basic', 'earning', 3_000_000], ['HRA', 'earning', 1_200_000], ['Transport', 'earning', 150_000],
      ['Provident fund', 'deduction', 180_000], ['Professional tax', 'deduction', 20_000], ['Tax deducted at source', 'deduction', 250_000], ['Provident fund (employer)', 'employer', 180_000],
    ]);
    expect(tara).toMatchObject({ grossMinor: 4_350_000, deductionsMinor: 450_000, netMinor: 3_900_000, employerMinor: 180_000 });
    expect(v?.totals.bySource).toMatchObject({ pf: 180_000, pt: 20_000, tds: 250_000 });
    expect(v?.totals.employerBySource).toEqual({ pf: 180_000 });
    expect(await step(checkRun, novRun, accountant)).toEqual({ ok: true });
    // Approval works the month out again: a change after it was checked is refused as stale, not approved unseen.
    await head(db, accountant, tara_p, { headName: 'Transport', amountMinor: 160_000, effectiveFrom: '2026-11-01' });
    expect(await step(approveRun, novRun, principal)).toEqual({ ok: false, reason: 'stale' });
    expect((await draft('2026-11'))).toMatchObject({ ok: true, backToDraft: true });
    expect(await step(checkRun, novRun, accountant)).toEqual({ ok: true });
    expect(await step(approveRun, novRun, principal)).toEqual({ ok: true });

    // Each payslip, from the lines the person would read.
    const slips = await Promise.all([tara_p, tarun_p, nita_p].map((p) => as(db, accountant, (c) => payslip(c, actor(accountant), novRun, p))));
    const total = slips.reduce((s, p) => s + (p?.netMinor ?? 0), 0);
    expect(slips.map((p) => p?.netMinor)).toEqual([3_910_000, 2_700_000, 1_850_000]);
    expect(slips.map((p) => p && p.grossMinor - p.deductionsMinor)).toEqual(slips.map((p) => p?.netMinor));

    // The bank file: the same nets, from the platform role opening the sealed numbers.
    const nets = await as(db, accountant, (c) => bankNets(c, actor(accountant), novRun));
    if (!nets) throw new Error('no nets');
    const banks = await platform(db, (c) => openBank(c, A, nets.rows.map((r) => r.payeeId), ENV));
    const file = bankCsv(nets.run.month, nets.rows, banks ?? []);
    if (!file.ok) throw new Error(JSON.stringify(file));
    const rows = file.csv.trim().split('\r\n').slice(1).map((r) => r.split(','));
    expect(rows.map((r) => paiseFromRupees(r[3])).reduce((s: number, n) => s + (n ?? 0), 0)).toBe(total);
    expect(file.totalMinor).toBe(total);
    expect(rows).toHaveLength(3);
    expect(rows.map((r) => r[1]).sort()).toEqual(['100000000001', '100000000002', '100000000003']);
    // Each person's row is that person's payslip.
    for (const [i, name] of ['Tara Teacher', 'Tarun Teacher', 'Nita Teacher'].entries()) {
      const slip = slips[i];
      const row = rows.find((r) => r[0] === `Holder ${i + 1}`);
      expect(slip?.name).toBe(name);
      expect(paiseFromRupees(row?.[3] ?? '')).toBe(slip?.netMinor);
    }
    expect(await as(db, accountant, (c) => markPaid(c, actor(accountant), novRun, 'UTR-NOV-1'))).toEqual({ ok: true });
  });

  it('what was paid is not owed again: December has no arrears for October or November', async () => {
    const made = await draft('2026-12');
    if (!made.ok) throw new Error(JSON.stringify(made));
    const v = await view(made.runId);
    expect(v?.people.every((p) => p.lines.every((l) => l.source !== 'arrears'))).toBe(true);
    // A month that has not begun cannot be drafted.
    expect(await draft('2027-01')).toEqual({ ok: false, reason: 'future' });
  });

  it('loss of pay from attendance: absent days on working days from the day tracking began; leave is paid; earlier days are not absences; open days block', async () => {
    await sql(db, `insert into staff_presence_config (school_id, enabled, point_lat, point_lng, tracking_from, closed_through) values ($1, true, 28.6, 77.2, '2026-09-10', '2026-09-20')`, [A]);
    // 8 Sep is before tracking; 14 and 21 Sep are Mondays; 20 Sep is a Sunday; 22 Sep is leave.
    for (const [d, s] of [['2026-09-08', 'absent'], ['2026-09-14', 'absent'], ['2026-09-20', 'absent'], ['2026-09-21', 'absent'], ['2026-09-22', 'on_leave'], ['2026-09-23', 'late']]) {
      await sql(db, `insert into staff_presence_days (school_id, user_id, on_date, status, source) values ($1, $2, $3, $4, $5)`, [A, TARA, d, s, s === 'on_leave' ? 'leave' : s === 'late' ? 'self' : 'system']);
    }
    const made = await draft('2026-09');
    if (!made.ok) throw new Error(JSON.stringify(made));
    let v = await view(made.runId);
    expect(v?.run).toMatchObject({ presenceMode: 'tracked', trackingFrom: '2026-09-10' });
    // Attendance is closed only through the 20th, so the month is blocked rather than guessed.
    expect(v?.runBlockers).toEqual([{ code: 'attendance_open', closedThrough: '2026-09-20' }]);
    expect(await step(checkRun, made.runId, accountant)).toEqual({ ok: false, reason: 'blocked' });
    await sql(db, `update staff_presence_config set closed_through = '2026-09-30' where school_id = $1`, [A]);
    await draft('2026-09');
    v = await view(made.runId);
    expect(v?.runBlockers).toEqual([]);
    const t = v?.people.find((p) => p.payeeId === tara_p);
    expect(t?.lines.find((l) => l.source === 'lop')).toMatchObject({ lopDays: 2, basisDays: 30, amountMinor: 290_000 }); // 43,500.00 x 2 / 30
    expect(t?.notes.lopSource).toBe('presence');
    // Attendance covers a person with a login: typed days are refused for them.
    expect(await as(db, accountant, (c) => setLopDays(c, actor(accountant), made.runId, tara_p, 5, 'A different number'))).toEqual({ ok: false, reason: 'covered' });
    await sql(db, `delete from staff_presence_days where school_id = $1`, [A]);
    await sql(db, `delete from staff_presence_config where school_id = $1`, [A]);
  });

  it('every write is audited with who, and no audit row holds a bank number or a PAN', async () => {
    const actions = (await sql(db, `select distinct event_action from audit_log where event_action like 'payroll.%'`)).map((r: { event_action: string }) => r.event_action);
    for (const a of ['payroll.run_drafted', 'payroll.run_checked', 'payroll.run_approved', 'payroll.run_paid', 'payroll.run_redrafted', 'payroll.salary_line_added', 'payroll.flags_saved', 'payroll.bank_saved', 'payroll.rule_added', 'payroll.pt_table_added', 'payroll.adjustment_added']) {
      expect(actions, a).toContain(a);
    }
    const dump = JSON.stringify(await sql(db, `select event_action, before_state, after_state from audit_log where event_action like 'payroll.%'`));
    for (const secret of ['100000000001', '100000000002', '100000000003', 'ABCDE1234F']) expect(dump, secret).not.toContain(secret);
  });
});
