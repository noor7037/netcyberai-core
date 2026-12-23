import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bankMeta, openBank } from '@/lib/payroll/bank';
import { addSalaryLine, approveRun, checkRun, draftRun, getRun, listPayees, myPayslips, payslip, saveFlags, syncPayees } from '@/lib/payroll/store';
import { A, B, ENV, TARA, TARUN, accountant, actor, admin, as, bPrincipal, bank, head, payeeOf, platform, principal, sql, start, tara, tarun, typeRules, type Db, type Who } from './harness';

// Who sees what of payroll, on the whole schema as the app's own database role: a teacher sees nothing of others' pay, a member of
// staff reads only their own payslip and only once the month is approved, another school sees nothing, the platform role holds
// no school's pay, a parent's session reads nothing, and a bank account number and a PAN never come back in full.

const NOW = new Date('2026-12-05T06:00:00Z');
let db: Db;
let taraP: string;
let tarunP: string;
let run: string;
let bRun: string;

const parent: Who = { role: 'parent', user: 'c5730000-0000-4000-8000-0000000000aa' };
const count = (who: Who, table: string) => as(db, who, async (c) => (await c.query(`select count(*)::int as n from ${table}`)).rows[0].n as number);

describe('payroll access', () => {
  beforeAll(async () => {
    db = await start();
    await as(db, accountant, (c) => syncPayees(c, actor(accountant)));
    taraP = await payeeOf(db, TARA);
    tarunP = await payeeOf(db, TARUN);
    await head(db, accountant, taraP, { headName: 'Basic', amountMinor: 3_000_000, countsForStatutory: true });
    await head(db, accountant, tarunP, { headName: 'Basic', amountMinor: 2_500_000, countsForStatutory: true });
    await typeRules(db);
    await bank(db, accountant, taraP, 1, 'ABCDE1234F');
    await bank(db, accountant, tarunP, 2);
    const made = await as(db, accountant, (c) => draftRun(c, actor(accountant), '2026-10', NOW));
    if (!made.ok) throw new Error(JSON.stringify(made));
    run = made.runId;
    // School B has its own people and month.
    await as(db, bPrincipal, (c) => syncPayees(c, actor(bPrincipal)));
    const bMade = await as(db, bPrincipal, (c) => draftRun(c, actor(bPrincipal), '2026-10', NOW));
    if (!bMade.ok) throw new Error(JSON.stringify(bMade));
    bRun = bMade.runId;
  }, 120_000);
  afterAll(async () => db?.stop());

  it('a teacher sees nothing of payroll but their own name, and a month that is only a draft shows them no figure', async () => {
    for (const table of ['payroll_salary_lines', 'payroll_payee_flags', 'payroll_settings', 'payroll_run_events', 'payroll_run_inputs', 'payroll_run_adjustments', 'payroll_run_lines', 'payroll_run_payees', 'payroll_runs', 'payroll_statutory_rules', 'payroll_pt_slabs']) {
      expect(await count(tara, table), table).toBe(0);
    }
    expect(await count(tara, 'payroll_payees')).toBe(1);
    expect((await as(db, tara, (c) => c.query(`select user_id from payroll_payees`))).rows).toEqual([{ user_id: TARA }]);
    expect(await as(db, tara, (c) => getRun(c, actor(tara), run))).toBeNull();
    expect(await as(db, tara, (c) => payslip(c, actor(tara), run, null))).toBeNull();
    expect(await as(db, tara, (c) => myPayslips(c, actor(tara)))).toEqual([]);
  });

  it('a teacher cannot write: not a head, not a flag, not a month, not a payee', async () => {
    expect(await as(db, tara, (c) => addSalaryLine(c, actor(tara), taraP, { headName: 'Basic', kind: 'earning', calc: 'fixed', amountMinor: 99_999_999, effectiveFrom: '2026-01-01' }))).toEqual({ ok: false, reason: 'not_allowed' });
    expect(await as(db, tara, (c) => saveFlags(c, actor(tara), taraP, { tdsMinor: 0 }))).toEqual({ ok: false, reason: 'not_allowed' });
    expect(await as(db, tara, (c) => draftRun(c, actor(tara), '2026-09', NOW))).toEqual({ ok: false, reason: 'not_allowed' });
    // The database itself, past the app's own check.
    await expect(as(db, tara, (c) => c.query(`insert into payroll_salary_lines (school_id, payee_id, head_name, kind, calc, amount_minor, effective_from, created_by) values ($1, $2, 'Basic', 'earning', 'fixed', 99999999, '2026-01-01', $3)`, [A, taraP, TARA]))).rejects.toThrow();
    await expect(as(db, tara, (c) => c.query(`insert into payroll_runs (school_id, month, lop_basis, presence_mode, prepared_by) values ($1, '2026-09-01', 'calendar_days', 'not_tracked', $2)`, [A, TARA]))).rejects.toThrow();
    await expect(as(db, tara, (c) => c.query(`update payroll_payees set display_name = 'Someone' where payee_id = $1`, [taraP]))).resolves.toMatchObject({ rowCount: 0 });
  });

  it('nobody sets their own pay or their own tax: the principal’s own heads are another’s to add', async () => {
    const own = await as(db, principal, async (c) => (await c.query(`select payee_id from payroll_payees where user_id = $1`, [principal.user])).rows[0].payee_id as string);
    expect(await as(db, principal, (c) => addSalaryLine(c, actor(principal), own, { headName: 'Basic', kind: 'earning', calc: 'fixed', amountMinor: 1, effectiveFrom: '2026-01-01' }))).toEqual({ ok: false, reason: 'own' });
    expect(await as(db, principal, (c) => saveFlags(c, actor(principal), own, { tdsMinor: 1 }))).toEqual({ ok: false, reason: 'own' });
    expect(await as(db, admin, (c) => addSalaryLine(c, actor(admin), own, { headName: 'Basic', kind: 'earning', calc: 'fixed', amountMinor: 1, effectiveFrom: '2026-01-01' }))).toEqual({ ok: true });
  });

  it('the payroll office reads everything of its school', async () => {
    for (const who of [accountant, principal, admin]) {
      expect(await count(who, 'payroll_payees'), who.role).toBe(6);
      expect(await count(who, 'payroll_runs')).toBe(1);
      expect((await as(db, who, (c) => listPayees(c, A))).find((p) => p.payeeId === taraP)?.heads).toHaveLength(1);
      expect(await count(who, 'payroll_statutory_rules')).toBe(1);
    }
  });

  it('a member of staff reads their own payslip, only once the month is approved, and never another person’s or the employer’s share', async () => {
    expect(await as(db, tara, (c) => payslip(c, actor(tara), run, null))).toBeNull(); // still a draft
    expect(await as(db, accountant, (c) => checkRun(c, actor(accountant), run))).toEqual({ ok: true });
    expect(await as(db, tara, (c) => payslip(c, actor(tara), run, null))).toBeNull(); // checked is not released
    expect(await count(tara, 'payroll_run_lines')).toBe(0);
    expect(await as(db, principal, (c) => approveRun(c, actor(principal), run))).toEqual({ ok: true });

    const mine = await as(db, tara, (c) => payslip(c, actor(tara), run, null));
    expect(mine).toMatchObject({ name: 'Tara Teacher', netMinor: 3_000_000, month: '2026-10' });
    // Asking for another person's, by their id, gives nothing.
    expect(await as(db, tara, (c) => payslip(c, actor(tara), run, tarunP))).toBeNull();
    expect(await as(db, tarun, (c) => payslip(c, actor(tarun), run, taraP))).toBeNull();
    expect(await as(db, tara, (c) => myPayslips(c, actor(tara)))).toEqual([{ runId: run, month: '2026-10', state: 'approved', netMinor: mine?.netMinor }]);
    // The rows the database shows them: their own, and none of the employer's.
    const rows = (await as(db, tara, (c) => c.query(`select payee_user_id, kind from payroll_run_lines`))).rows as { payee_user_id: string; kind: string }[];
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.payee_user_id === TARA && r.kind !== 'employer')).toBe(true);
    expect(await count(tara, 'payroll_run_payees')).toBe(1);
    // And still not their salary structure, their flags, the rules or anyone else's bank.
    for (const table of ['payroll_salary_lines', 'payroll_payee_flags', 'payroll_statutory_rules', 'payroll_run_events']) expect(await count(tara, table), table).toBe(0);
    // The office, though, opens any payslip.
    expect((await as(db, accountant, (c) => payslip(c, actor(accountant), run, tarunP)))?.name).toBe('Tarun Teacher');
  });

  it('another school sees nothing of this one, and this one nothing of it', async () => {
    for (const table of ['payroll_payees', 'payroll_salary_lines', 'payroll_payee_flags', 'payroll_run_lines', 'payroll_run_payees', 'payroll_run_events']) {
      const own = await count(bPrincipal, table);
      const rows = (await as(db, bPrincipal, (c) => c.query(`select school_id from ${table}`))).rows as { school_id: string }[];
      expect(rows.every((r) => r.school_id === B), table).toBe(true);
      expect(own).toBe(rows.length);
    }
    expect(await as(db, bPrincipal, (c) => getRun(c, actor(bPrincipal), run))).toBeNull();
    expect(await as(db, principal, (c) => getRun(c, actor(principal), bRun))).toBeNull();
    expect(await as(db, bPrincipal, (c) => payslip(c, actor(bPrincipal), run, taraP))).toBeNull();
    // A person of another school cannot be given a head, a flag or a month line of this school.
    expect(await as(db, bPrincipal, (c) => addSalaryLine(c, actor(bPrincipal), taraP, { headName: 'Basic', kind: 'earning', calc: 'fixed', amountMinor: 1, effectiveFrom: '2026-01-01' }))).toEqual({ ok: false, reason: 'person' });
    await expect(as(db, bPrincipal, (c) => c.query(`insert into payroll_salary_lines (school_id, payee_id, head_name, kind, calc, amount_minor, effective_from, created_by) values ($1, $2, 'Basic', 'earning', 'fixed', 1, '2026-01-01', $3)`, [A, taraP, bPrincipal.user]))).rejects.toThrow();
    expect((await as(db, bPrincipal, (c) => c.query(`update payroll_runs set state = 'draft' where run_id = $1`, [run]))).rowCount).toBe(0);
  });

  it('the platform role holds nothing of a school’s pay, and a parent’s session reads and writes nothing', async () => {
    for (const table of ['payroll_payees', 'payroll_salary_lines', 'payroll_payee_flags', 'payroll_runs', 'payroll_run_lines', 'payroll_run_payees', 'payroll_settings']) {
      await expect(platform(db, (c) => c.query(`select 1 from ${table} limit 1`)), table).rejects.toThrow(/permission denied/);
    }
    for (const table of ['payroll_payees', 'payroll_runs', 'payroll_run_lines', 'payroll_run_payees', 'payroll_settings', 'payroll_statutory_rules', 'payroll_pt_slabs']) {
      expect(await count(parent, table), table).toBe(0);
    }
    await expect(as(db, parent, (c) => c.query(`insert into payroll_settings (school_id, lop_basis) values ($1, 'calendar_days')`, [A]))).rejects.toThrow();
  });

  it('statutory rules are NetCyberAI’s: a school role cannot write one, and the school’s table only for itself', async () => {
    await expect(as(db, accountant, (c) => c.query(`insert into payroll_statutory_rules (kind, employee_bp, employer_bp, ceiling_mode, source, effective_from, typed_by) values ('pf', 1, 1, 'cap', 'A source of some length', '2026-01-01', $1)`, [accountant.user]))).rejects.toThrow(/permission denied/);
    await expect(as(db, accountant, (c) => c.query(`insert into payroll_pt_slabs (school_id, state, from_minor, amount_minor, source, effective_from, typed_by) values (null, 'Testland', 0, 1, 'A source of some length', '2026-01-01', $1)`, [accountant.user]))).rejects.toThrow();
    await expect(as(db, accountant, (c) => c.query(`insert into payroll_pt_slabs (school_id, state, from_minor, amount_minor, source, effective_from, typed_by) values ($1, 'Otherland', 0, 1, 'A source of some length', '2026-01-01', $2)`, [B, accountant.user]))).rejects.toThrow();
    // Never overwritten: no update, no delete.
    await expect(as(db, accountant, (c) => c.query(`update payroll_pt_slabs set amount_minor = 0`))).rejects.toThrow(/permission denied/);
    await expect(as(db, accountant, (c) => c.query(`delete from payroll_salary_lines`))).rejects.toThrow(/permission denied/);
  });

  it('bank details: the school’s role holds no right on them, the screen gets the last four, nothing opens off its own person, and no number is in an audit row', async () => {
    await expect(as(db, accountant, (c) => c.query(`select * from payroll_bank_details`))).rejects.toThrow(/permission denied/);
    await expect(as(db, tara, (c) => c.query(`select account_last4 from payroll_bank_details`))).rejects.toThrow(/permission denied/);
    const meta = await platform(db, (c) => bankMeta(c, A));
    expect(meta.find((m) => m.payeeId === taraP)).toMatchObject({ accountLast4: '0001', panLast4: '234F', holderName: 'Holder 1', ifsc: 'TEST0001234' });
    expect(JSON.stringify(meta)).not.toContain('100000000001');
    expect(JSON.stringify(meta)).not.toContain('ABCDE1234F');
    // At rest, sealed: not the digits, not the letters.
    const raw = JSON.stringify(await sql(db, `select * from payroll_bank_details`));
    expect(raw).not.toContain('100000000001');
    expect(raw).not.toContain('ABCDE1234F');
    // Another school's id opens nothing of this school's.
    expect(await platform(db, (c) => openBank(c, B, [taraP], ENV))).toEqual([]);
    // A sealed row moved onto another person does not open.
    await sql(db, `update payroll_bank_details set account_ciphertext = (select account_ciphertext from payroll_bank_details where payee_id = $1), account_iv = (select account_iv from payroll_bank_details where payee_id = $1), account_tag = (select account_tag from payroll_bank_details where payee_id = $1) where payee_id = $2`, [taraP, tarunP]);
    await expect(platform(db, (c) => openBank(c, A, [tarunP], ENV))).rejects.toThrow();
    // A key that is not the server's does not open it either.
    await expect(platform(db, (c) => openBank(c, A, [taraP], { PAYMENT_CREDENTIALS_KEY: Buffer.alloc(32, 9).toString('base64'), PAYMENT_CREDENTIALS_KEY_VERSION: '1' }))).rejects.toThrow();
    // A PAN is a PAN: an Aadhaar-shaped number is refused, and so is a bank number that is not digits.
    expect(await bank(db, accountant, taraP, 3, '123456789012')).toEqual({ ok: false, reason: 'pan' });
    expect(await platform(db, (c) => import('@/lib/payroll/bank').then((m) => m.saveBankDetails(c, actor(accountant), taraP, { holderName: 'H', ifsc: 'TEST0001234', accountNumber: '12AB', pan: null }, ENV)))).toEqual({ ok: false, reason: 'account' });
    // A teacher cannot save one either.
    expect(await platform(db, (c) => import('@/lib/payroll/bank').then((m) => m.saveBankDetails(c, actor(tara), taraP, { holderName: 'H', ifsc: 'TEST0001234', accountNumber: '100000000009', pan: null }, ENV)))).toEqual({ ok: false, reason: 'not_allowed' });
    // A person of another school cannot be given bank details by this one: the database holds the pair.
    await expect(platform(db, (c) => import('@/lib/payroll/bank').then((m) => m.saveBankDetails(c, actor(bPrincipal), taraP, { holderName: 'H', ifsc: 'TEST0001234', accountNumber: '100000000009', pan: null }, ENV)))).rejects.toThrow();
    const audit = JSON.stringify(await sql(db, `select event_action, before_state, after_state from audit_log where event_action like 'payroll.%'`));
    for (const secret of ['100000000001', '100000000002', 'ABCDE1234F']) expect(audit, secret).not.toContain(secret);
    expect(audit).toContain('payroll.bank_saved');
  });

  it('the audit rows of payroll are the office’s to read, not a teacher’s', async () => {
    expect((await as(db, accountant, (c) => c.query(`select count(*)::int as n from audit_log where event_action like 'payroll.%'`))).rows[0].n).toBeGreaterThan(5);
    expect((await as(db, tara, (c) => c.query(`select count(*)::int as n from audit_log where event_action like 'payroll.%'`))).rows[0].n).toBe(0);
  });
});
