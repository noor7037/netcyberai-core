import { describe, expect, it } from 'vitest';
import {
  absentDaysFrom, arrearsDue, basisDaysFor, computePayee, earningsFor, inForce, paiseFromRupees, ruleInForce, rupeesText, shareOf, slabsInForce, slabsProblem, totalsOf,
  type PayeeInput, type PtSlab, type SalaryLine, type StatutoryRule,
} from '@/lib/payroll/rules';
import { bankCsv } from '@/lib/payroll/bank';

// The payroll arithmetic, with no database. The figures are typed here for the tests; the product holds none.

const line = (o: Partial<SalaryLine> & { headName: string }): SalaryLine => ({
  kind: 'earning', calc: 'fixed', amountMinor: 0, percentBp: null, ofHeads: null, countsForStatutory: false, effectiveFrom: '2026-01-01', createdAt: '2026-01-01T00:00:00.000Z', ...o,
});
const PF: StatutoryRule = { kind: 'pf', employeeBp: 1200, employerBp: 1200, wageCeilingMinor: 1_500_000, ceilingMode: 'cap', effectiveFrom: '2026-01-01', createdAt: '2026-01-01T00:00:00.000Z' };
const ESI: StatutoryRule = { kind: 'esi', employeeBp: 75, employerBp: 325, wageCeilingMinor: 2_100_000, ceilingMode: 'cutoff', effectiveFrom: '2026-01-01', createdAt: '2026-01-01T00:00:00.000Z' };
const SLABS: PtSlab[] = [
  { state: 'Testland', fromMinor: 0, toMinor: 1_500_000, amountMinor: 0, effectiveFrom: '2026-01-01', schoolId: 'a', createdAt: '2026-01-01T00:00:00.000Z' },
  { state: 'Testland', fromMinor: 1_500_001, toMinor: null, amountMinor: 20_000, effectiveFrom: '2026-01-01', schoolId: 'a', createdAt: '2026-01-01T00:00:00.000Z' },
];
const base = (o: Partial<PayeeInput> = {}): PayeeInput => ({
  month: '2026-11', basisDays: 30, lines: [line({ headName: 'Basic', amountMinor: 3_000_000, countsForStatutory: true })], lopDays: 0, lopSource: 'none',
  flags: { pf: false, esi: false, pt: false, ptState: null, tdsMinor: 0 }, pf: null, esi: null, ptSlabs: [], adjustments: [], arrears: [], ...o,
});
const amount = (r: ReturnType<typeof computePayee>, source: string, kind?: string) => r.lines.filter((l) => l.source === source && (!kind || l.kind === kind)).reduce((s, l) => s + l.amountMinor, 0);

describe('rounding: one rule, half a paisa up, once', () => {
  it('shares are exact integer arithmetic rounded half up', () => {
    expect(shareOf(1000, 1, 3)).toBe(333);
    expect(shareOf(1000, 2, 3)).toBe(667);
    expect(shareOf(5, 1, 2)).toBe(3); // 2.5 -> 3
    expect(shareOf(4, 1, 8)).toBe(1); // 0.5 -> 1
    expect(shareOf(3, 1, 8)).toBe(0); // 0.375 -> 0
    expect(shareOf(2_500_000, 1200, 10_000)).toBe(300_000);
    // Large amounts stay exact (a float would lose the last paisa).
    expect(shareOf(99_999_999_999, 9_999, 10_000)).toBe(99_989_999_999);
  });
  it('refuses anything that is not a whole, non-negative number', () => {
    expect(() => shareOf(1.5, 1, 2)).toThrow();
    expect(() => shareOf(-1, 1, 2)).toThrow();
    expect(() => shareOf(1, 1, 0)).toThrow();
  });
  it('rupees and paise are text from whole paise and back, never a float', () => {
    expect(rupeesText(123456)).toBe('1234.56');
    expect(rupeesText(5)).toBe('0.05');
    expect(paiseFromRupees('1,234.5')).toBe(123450);
    expect(paiseFromRupees('0.07')).toBe(7);
    expect(paiseFromRupees('1.234')).toBeNull();
    expect(paiseFromRupees('-5')).toBeNull();
    expect(paiseFromRupees('19.99')).toBe(1999); // 19.99 * 100 is 1998.999… as a float
  });
});

describe('heads', () => {
  it('fixed and percent heads, a percent of a percent, in force on the month', () => {
    const lines = [
      line({ headName: 'Basic', amountMinor: 3_000_000, countsForStatutory: true }),
      line({ headName: 'HRA', calc: 'percent', amountMinor: null, percentBp: 4000, ofHeads: ['basic'] }),
      line({ headName: 'Special', calc: 'percent', amountMinor: null, percentBp: 1000, ofHeads: ['Basic', 'HRA'] }),
      line({ headName: 'Fund', kind: 'deduction', calc: 'percent', amountMinor: null, percentBp: 100, ofHeads: ['Basic'] }),
    ];
    const r = computePayee(base({ lines }));
    expect(r.lines.filter((l) => l.source === 'salary').map((l) => [l.headName, l.kind, l.amountMinor])).toEqual([
      ['Basic', 'earning', 3_000_000], ['HRA', 'earning', 1_200_000], ['Special', 'earning', 420_000], ['Fund', 'deduction', 30_000],
    ]);
    expect(r.grossMinor).toBe(4_620_000);
    expect(r.netMinor).toBe(4_590_000);
    expect(r.blockers).toEqual([]);
  });
  it('a later row replaces an earlier one from its date; the same date, the row typed last; zero ends a head', () => {
    const lines = [
      line({ headName: 'Basic', amountMinor: 2_000_000 }),
      line({ headName: 'Basic', amountMinor: 2_200_000, effectiveFrom: '2026-10-01', createdAt: '2026-10-02T00:00:00.000Z' }),
      line({ headName: 'Basic', amountMinor: 2_300_000, effectiveFrom: '2026-10-01', createdAt: '2026-10-03T00:00:00.000Z' }),
      line({ headName: 'Van', amountMinor: 50_000, effectiveFrom: '2026-02-01' }),
      line({ headName: 'Van', amountMinor: 0, effectiveFrom: '2026-09-01', createdAt: '2026-09-01T00:00:00.000Z' }),
    ];
    expect(inForce(lines, '2026-09').map((l) => [l.headName, l.amountMinor])).toEqual([['Basic', 2_000_000]]);
    expect(inForce(lines, '2026-10').map((l) => [l.headName, l.amountMinor])).toEqual([['Basic', 2_300_000]]);
    expect(inForce(lines, '2026-01').map((l) => l.headName)).toEqual(['Basic']);
    expect(inForce(lines, '2026-08').map((l) => l.headName)).toEqual(['Basic', 'Van']);
  });
  it('a head named but not an earning head, or a loop, is a blocker, not a silent zero', () => {
    const unknown = computePayee(base({ lines: [line({ headName: 'HRA', calc: 'percent', amountMinor: null, percentBp: 4000, ofHeads: ['Basic'] })] }));
    expect(unknown.blockers).toContainEqual({ code: 'head_unknown', head: 'Basic' });
    const loop = computePayee(base({ lines: [line({ headName: 'A', calc: 'percent', amountMinor: null, percentBp: 1000, ofHeads: ['B'] }), line({ headName: 'B', calc: 'percent', amountMinor: null, percentBp: 1000, ofHeads: ['A'] })] }));
    expect(loop.blockers.some((b) => b.code === 'head_cycle')).toBe(true);
  });
  it('a head that starts inside the month is paid whole and the screen is told', () => {
    const r = computePayee(base({ lines: [line({ headName: 'Basic', amountMinor: 3_000_000, effectiveFrom: '2026-11-20' })] }));
    expect(r.grossMinor).toBe(3_000_000);
    expect(r.warnings).toEqual([{ code: 'starts_mid_month', head: 'Basic', date: '2026-11-20' }]);
  });
});

describe('loss of pay', () => {
  const day = (d: string, status: string) => ({ date: d, status });
  const working = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay() !== 0; // Sunday is closed
  it('counts absent days on working days from the day tracking began; leave is paid; earlier days are not absences', () => {
    const days = [day('2026-11-02', 'absent'), day('2026-11-16', 'absent'), day('2026-11-22', 'absent'), day('2026-11-17', 'on_leave'), day('2026-11-18', 'late'), day('2026-11-19', 'absent')];
    // 22 Nov is a Sunday; 2 Nov is before tracking; 17 is leave.
    expect(absentDaysFrom(days, '2026-11-15', working)).toBe(2);
    expect(absentDaysFrom(days, null, working)).toBe(0);
  });
  it('a day is a share of the month’s earnings, rounded once; the basis is calendar days or the school’s working days', () => {
    expect(computePayee(base({ lopDays: 2 })).lines.find((l) => l.source === 'lop')).toMatchObject({ amountMinor: 200_000, lopDays: 2, basisDays: 30, kind: 'deduction' });
    expect(basisDaysFor('2026-11', 'calendar_days', () => true)).toBe(30);
    expect(basisDaysFor('2026-11', 'working_days', working)).toBe(25); // 30 days less 5 Sundays
    const r = computePayee(base({ lopDays: 1, basisDays: 26, lines: [line({ headName: 'Basic', amountMinor: 1_000_001 })] }));
    expect(amount(r, 'lop')).toBe(shareOf(1_000_001, 1, 26));
    // Never more than the month.
    expect(amount(computePayee(base({ lopDays: 99 })), 'lop')).toBe(3_000_000);
  });
  it('typed days are shown as typed, attendance days as attendance', () => {
    expect(computePayee(base({ lopDays: 1, lopSource: 'typed' })).lines.find((l) => l.source === 'lop')?.note).toBe('typed');
    expect(computePayee(base({ lopDays: 1, lopSource: 'presence' })).lines.find((l) => l.source === 'lop')?.note).toBe('presence');
  });
});

describe('statutory rules, only from a rule in force', () => {
  const flagged = { pf: true, esi: false, pt: false, ptState: null, tdsMinor: 0 };
  it('provident fund on the wage up to the ceiling, the employer share beside it, never in the net', () => {
    const r = computePayee(base({ flags: flagged, pf: PF }));
    expect(amount(r, 'pf', 'deduction')).toBe(180_000); // 12% of the 15,000.00 ceiling, not of 30,000.00
    expect(amount(r, 'pf', 'employer')).toBe(180_000);
    expect(r.netMinor).toBe(3_000_000 - 180_000);
    expect(r.employerMinor).toBe(180_000);
  });
  it('loss of pay lowers the wage the rule is taken on', () => {
    const r = computePayee(base({ flags: flagged, pf: { ...PF, wageCeilingMinor: null }, lopDays: 3 }));
    expect(amount(r, 'pf', 'deduction')).toBe(shareOf(2_700_000, 1200, 10_000));
  });
  it('a person flagged for a rule that has none in force BLOCKS; unflagged, nothing is asked', () => {
    expect(computePayee(base({ flags: flagged })).blockers).toEqual([{ code: 'pf_rule_missing' }]);
    expect(computePayee(base({ flags: { ...flagged, pf: false, esi: true } })).blockers).toEqual([{ code: 'esi_rule_missing' }]);
    expect(computePayee(base({ pf: PF })).lines.some((l) => l.source === 'pf')).toBe(false);
    expect(computePayee(base()).blockers).toEqual([]);
  });
  it('a rule flagged with no head counting for it blocks, never a zero', () => {
    expect(computePayee(base({ flags: flagged, pf: PF, lines: [line({ headName: 'Basic', amountMinor: 3_000_000 })] })).blockers).toEqual([{ code: 'no_wage_base' }]);
  });
  it('a cutoff rule takes nothing above its ceiling and says so', () => {
    const above = computePayee(base({ flags: { ...flagged, pf: false, esi: true }, esi: ESI }));
    expect(amount(above, 'esi')).toBe(0);
    expect(above.lines.find((l) => l.source === 'esi')?.note).toBe('above_ceiling');
    const below = computePayee(base({ flags: { ...flagged, pf: false, esi: true }, esi: ESI, lines: [line({ headName: 'Basic', amountMinor: 2_000_000, countsForStatutory: true })] }));
    expect(amount(below, 'esi', 'deduction')).toBe(15_000);
    expect(amount(below, 'esi', 'employer')).toBe(65_000);
  });
  it('the rule in force is the latest dated on or before the month', () => {
    const later: StatutoryRule = { ...PF, employeeBp: 1000, effectiveFrom: '2026-12-01', createdAt: '2026-11-20T00:00:00.000Z' };
    expect(ruleInForce([PF, later], 'pf', '2026-11')).toBe(PF);
    expect(ruleInForce([PF, later], 'pf', '2026-12')).toBe(later);
    expect(ruleInForce([PF], 'esi', '2026-11')).toBeNull();
    expect(ruleInForce([later], 'pf', '2026-11')).toBeNull();
  });
  it('professional tax from the state’s table; no state, no table, or no slab for the wage all block', () => {
    const pt = { pf: false, esi: false, pt: true, ptState: 'Testland', tdsMinor: 0 };
    expect(amount(computePayee(base({ flags: pt, ptSlabs: SLABS })), 'pt')).toBe(20_000);
    expect(computePayee(base({ flags: pt, ptSlabs: SLABS, lines: [line({ headName: 'Basic', amountMinor: 1_000_000 })] })).lines.some((l) => l.source === 'pt')).toBe(false);
    expect(computePayee(base({ flags: { ...pt, ptState: null } })).blockers).toEqual([{ code: 'pt_state_missing' }]);
    expect(computePayee(base({ flags: pt })).blockers).toEqual([{ code: 'pt_slabs_missing' }]);
    expect(computePayee(base({ flags: pt, ptSlabs: [SLABS[1]], lines: [line({ headName: 'Basic', amountMinor: 1_000_000 })] })).blockers).toEqual([{ code: 'pt_slab_gap' }]);
  });
  it('the school’s own table wins over NetCyberAI’s for a state; the latest date in force', () => {
    const platformRow: PtSlab = { ...SLABS[1], schoolId: null, amountMinor: 99 };
    expect(slabsInForce([platformRow, ...SLABS], 'testland', '2026-11', 'a').every((s) => s.schoolId === 'a')).toBe(true);
    expect(slabsInForce([platformRow], ' TESTLAND ', '2026-11', 'a')).toEqual([platformRow]);
    expect(slabsInForce([{ ...SLABS[0], effectiveFrom: '2026-12-01' }], 'Testland', '2026-11', 'a')).toEqual([]);
  });
  it('a table of slabs is checked: ordered, no overlap, only the last open', () => {
    expect(slabsProblem([{ fromMinor: 0, toMinor: 10, amountMinor: 0 }, { fromMinor: 11, toMinor: null, amountMinor: 5 }])).toBeNull();
    expect(slabsProblem([{ fromMinor: 0, toMinor: 10, amountMinor: 0 }, { fromMinor: 10, toMinor: null, amountMinor: 5 }])).toBe('overlap');
    expect(slabsProblem([{ fromMinor: 0, toMinor: null, amountMinor: 0 }, { fromMinor: 11, toMinor: null, amountMinor: 5 }])).toBe('open_end');
    expect(slabsProblem([{ fromMinor: 5, toMinor: 2, amountMinor: 0 }])).toBe('order');
    expect(slabsProblem([])).toBe('empty');
  });
  it('tax carried forward is a deduction every month; deductions above earnings block', () => {
    expect(amount(computePayee(base({ flags: { ...flagged, pf: false, tdsMinor: 250_000 } })), 'tds')).toBe(250_000);
    expect(computePayee(base({ flags: { ...flagged, pf: false, tdsMinor: 3_500_000 } })).blockers).toEqual([{ code: 'negative_net' }]);
  });
});

describe('arrears and one-off lines', () => {
  const lines = [line({ headName: 'Basic', amountMinor: 2_500_000 }), line({ headName: 'Basic', amountMinor: 2_600_000, effectiveFrom: '2026-10-01', createdAt: '2026-12-01T00:00:00.000Z' })];
  it('an increment dated in a month already paid at the old rate leaves arrears for that month, once', () => {
    const paid = [{ month: '2026-10', paidBaseMinor: 2_500_000, arrearsPaidMinor: 0 }, { month: '2026-09', paidBaseMinor: 2_500_000, arrearsPaidMinor: 0 }];
    expect(arrearsDue(lines, paid, '2026-11')).toEqual([{ forMonth: '2026-10', amountMinor: 100_000 }]);
    // Once paid, it is not owed again; a month not before the run is not looked at.
    expect(arrearsDue(lines, [{ month: '2026-10', paidBaseMinor: 2_500_000, arrearsPaidMinor: 100_000 }], '2026-11')).toEqual([]);
    expect(arrearsDue(lines, paid, '2026-10')).toEqual([]);
  });
  it('a higher rate paid than is now in force is recovered as a deduction line', () => {
    const r = computePayee(base({ arrears: [{ forMonth: '2026-10', amountMinor: 100_000 }, { forMonth: '2026-09', amountMinor: -40_000 }] }));
    expect(r.lines.filter((l) => l.source === 'arrears').map((l) => [l.kind, l.amountMinor, l.forMonth])).toEqual([['earning', 100_000, '2026-10-01'], ['deduction', 40_000, '2026-09-01']]);
    expect(r.netMinor).toBe(3_000_000 + 100_000 - 40_000);
  });
  it('earnings of a month are measured without loss of pay or statutory shares', () => {
    expect(earningsFor(lines, '2026-10').totalMinor).toBe(2_600_000);
    expect(earningsFor(lines, '2026-09').totalMinor).toBe(2_500_000);
  });
  it('one-off lines go into the totals', () => {
    const r = computePayee(base({ adjustments: [{ headName: 'Bonus', kind: 'earning', amountMinor: 100_000 }, { headName: 'Advance', kind: 'deduction', amountMinor: 30_000 }] }));
    expect(r.grossMinor).toBe(3_100_000);
    expect(r.deductionsMinor).toBe(30_000);
    expect(r.netMinor).toBe(3_070_000);
  });
});

describe('totals and the bank list', () => {
  it('payslip totals and the bank file are the same figures to the paisa', () => {
    const people = [
      computePayee(base({ flags: { pf: true, esi: false, pt: true, ptState: 'Testland', tdsMinor: 250_000 }, pf: PF, ptSlabs: SLABS, lopDays: 1, lines: [line({ headName: 'Basic', amountMinor: 3_333_333, countsForStatutory: true }), line({ headName: 'HRA', calc: 'percent', amountMinor: null, percentBp: 4000, ofHeads: ['Basic'] })] })),
      computePayee(base({ lines: [line({ headName: 'Basic', amountMinor: 2_500_001 })] })),
    ];
    for (const p of people) {
      expect(totalsOf(p.lines).netMinor).toBe(p.netMinor);
      expect(p.netMinor).toBe(p.grossMinor - p.deductionsMinor);
    }
    const nets = people.map((p, i) => ({ payeeId: `0000000${i}-0000-4000-8000-000000000000`, name: `P${i}`, netMinor: p.netMinor }));
    const banks = nets.map((n, i) => ({ payeeId: n.payeeId, holderName: n.name, ifsc: 'TEST0001234', accountNumber: `10000000000${i}` }));
    const file = bankCsv('2026-11', nets, banks);
    if (!file.ok) throw new Error('no file');
    const amounts = file.csv.trim().split('\r\n').slice(1).map((row) => row.split(',')[3]);
    expect(amounts.map((a) => paiseFromRupees(a))).toEqual(nets.map((n) => n.netMinor));
    expect(file.totalMinor).toBe(nets.reduce((s, n) => s + n.netMinor, 0));
  });
  it('a person with no bank details stops the file unless left out; nobody with nothing to be paid is listed', () => {
    const nets = [{ payeeId: 'a', name: 'Has bank', netMinor: 100 }, { payeeId: 'b', name: 'No bank', netMinor: 200 }, { payeeId: 'c', name: 'Zero', netMinor: 0 }];
    const banks = [{ payeeId: 'a', holderName: 'Has bank', ifsc: 'TEST0001234', accountNumber: '100000000001' }];
    expect(bankCsv('2026-11', nets, banks)).toEqual({ ok: false, reason: 'bank_missing', names: ['No bank'] });
    const file = bankCsv('2026-11', nets, banks, true);
    expect(file).toMatchObject({ ok: true, count: 1, totalMinor: 100, skipped: ['No bank'] });
  });
  it('a name that starts like a formula is neutralised in the file', () => {
    const file = bankCsv('2026-11', [{ payeeId: 'a', name: 'x', netMinor: 100 }], [{ payeeId: 'a', holderName: '=HYPERLINK("x")', ifsc: 'TEST0001234', accountNumber: '100000000001' }]);
    expect(file.ok && file.csv).toContain(`"'=HYPERLINK(""x"")"`);
  });
});
