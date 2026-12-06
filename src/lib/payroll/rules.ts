import { isMonth, monthBounds, plusDays } from '@/lib/staff/presence-rules';

// Payroll arithmetic (C573). PURE: no database, no clock. The same function drafts a run, re-checks it before it is
// approved, and feeds the payslip and the bank file, so a number on one cannot differ from another.
//
//   MONEY IS WHOLE PAISE (integers), everywhere. There is no float in this file. Rates are whole basis points
//   (a basis point is one part in ten thousand). THE ROUNDING RULE, the only one: a share of an amount is worked out as amount x numerator / denominator
//   in exact integer arithmetic and rounded ONCE, half a paisa and above up (`shareOf`). Nothing is rounded twice and no
//   part is rounded before it is added.
//   NO STATUTORY NUMBER IS HERE. A provident fund or ESI rate, a ceiling, a professional tax slab is a row typed with its
//   source (payroll_statutory_rules, payroll_pt_slabs); this file only applies the row that is in force for the month. A
//   person flagged for a rule that has no row in force is a BLOCKER (the run cannot be checked or approved), never a
//   silent zero.

export { isMonth, monthBounds };

export const BP = 10_000;
export const MAX_PAISE = 100_000_000_000; // 1,000 crore rupees: far above any pay, and well inside a safe integer

const isMinor = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= Number.MAX_SAFE_INTEGER;

// round(amount x numerator / denominator), half up, in exact integer arithmetic. The three are whole and not negative.
export function shareOf(amountMinor: number, numerator: number, denominator: number): number {
  if (!isMinor(amountMinor) || !isMinor(numerator) || !Number.isInteger(denominator) || denominator <= 0) throw new RangeError('shareOf: whole numbers only');
  const n = BigInt(amountMinor) * BigInt(numerator);
  const d = BigInt(denominator);
  return Number((BigInt(2) * n + d) / (BigInt(2) * d));
}

// ---- months ------------------------------------------------------------------------------------------------------

export const monthStart = (month: string) => `${month}-01`;
export const monthEnd = (month: string) => monthBounds(month).to;
export const daysInMonth = (month: string) => Number(monthEnd(month).slice(8, 10));
export const monthBefore = (month: string): string => plusDays(monthStart(month), -1).slice(0, 7);
export const nextMonth = (month: string): string => plusDays(monthEnd(month), 1).slice(0, 7);

// The days a month is divided by for a day's pay: every calendar day, or the school's working days (its working-days
// setting, less its holidays).
export function basisDaysFor(month: string, basis: 'calendar_days' | 'working_days', isWorking: (date: string) => boolean): number {
  const { from, to } = monthBounds(month);
  if (basis === 'calendar_days') return daysInMonth(month);
  let n = 0;
  for (let d = from; d <= to; d = plusDays(d, 1)) if (isWorking(d)) n += 1;
  return n;
}

// Loss of pay from staff presence: the days the school marked a person absent, on a day the school works, from the day
// tracking began. A day before that is not an absence (it was never tracked); leave is on_leave and is paid.
export function absentDaysFrom(days: readonly { date: string; status: string }[], trackingFrom: string | null, isWorking: (date: string) => boolean): number {
  if (!trackingFrom) return 0;
  return days.filter((d) => d.status === 'absent' && d.date >= trackingFrom && isWorking(d.date)).length;
}

// ---- salary heads ---------------------------------------------------------------------------------------------------

export type SalaryLine = {
  headName: string;
  kind: 'earning' | 'deduction';
  calc: 'fixed' | 'percent';
  amountMinor: number | null;
  percentBp: number | null;
  ofHeads: readonly string[] | null;
  countsForStatutory: boolean;
  effectiveFrom: string;
  createdAt: string;
};
export const headKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase();

// The row of each head that is in force in a month: the latest effective date on or before the month's last day (a
// head that starts inside the month is paid for the whole month: no proration in v1, the office adds a one-off line),
// and for the same date the row typed last. A head set to nothing (set to nothing) is ended and gives no line.
export function inForce(lines: readonly SalaryLine[], month: string): SalaryLine[] {
  const end = monthEnd(month);
  const best = new Map<string, SalaryLine>();
  const order: string[] = [];
  for (const l of lines) {
    if (l.effectiveFrom > end) continue;
    const k = `${l.kind}:${headKey(l.headName)}`;
    const cur = best.get(k);
    if (!cur) order.push(k);
    if (!cur || l.effectiveFrom > cur.effectiveFrom || (l.effectiveFrom === cur.effectiveFrom && l.createdAt >= cur.createdAt)) best.set(k, l);
  }
  return order.map((k) => best.get(k) as SalaryLine).filter((l) => (l.calc === 'fixed' ? l.amountMinor !== 0 : l.percentBp !== 0));
}

export type Blocker =
  | { code: 'pf_rule_missing' | 'esi_rule_missing' | 'pt_state_missing' | 'pt_slabs_missing' | 'pt_slab_gap' | 'no_wage_base' | 'negative_net' | 'no_basis_days' }
  | { code: 'head_unknown' | 'head_cycle'; head: string };
export type Warning = { code: 'starts_mid_month'; head: string; date: string };

// Each head's amount for the month. A percent head is a share of the named EARNING heads, which may themselves be percent
// heads; a name that is not an earning head, or a loop, is a blocker.
export function headAmounts(active: readonly SalaryLine[]): { amounts: Map<string, number>; blockers: Blocker[] } {
  const earnings = new Map(active.filter((l) => l.kind === 'earning').map((l) => [headKey(l.headName), l]));
  const amounts = new Map<string, number>();
  const blockers: Blocker[] = [];
  const failed = new Set<string>();
  const resolving = new Set<string>();
  const earningAmount = (key: string): number | null => {
    const known = amounts.get(`earning:${key}`);
    if (known !== undefined) return known;
    const line = earnings.get(key);
    if (!line) return null;
    if (resolving.has(key)) {
      if (!failed.has(`cycle:${key}`)) blockers.push({ code: 'head_cycle', head: line.headName });
      failed.add(`cycle:${key}`);
      return null;
    }
    if (line.calc === 'fixed') {
      amounts.set(`earning:${key}`, line.amountMinor as number);
      return line.amountMinor as number;
    }
    resolving.add(key);
    const value = percentOf(line);
    resolving.delete(key);
    if (value !== null) amounts.set(`earning:${key}`, value);
    return value;
  };
  const percentOf = (line: SalaryLine): number | null => {
    let base = 0;
    for (const name of line.ofHeads ?? []) {
      const part = earningAmount(headKey(name));
      if (part === null) {
        if (!earnings.has(headKey(name)) && !failed.has(`unknown:${headKey(name)}`)) {
          failed.add(`unknown:${headKey(name)}`);
          blockers.push({ code: 'head_unknown', head: name });
        }
        return null;
      }
      base += part;
    }
    return shareOf(base, line.percentBp as number, BP);
  };
  for (const l of active) {
    if (l.kind === 'earning') earningAmount(headKey(l.headName));
    else if (l.calc === 'fixed') amounts.set(`deduction:${headKey(l.headName)}`, l.amountMinor as number);
    else {
      const v = percentOf(l);
      if (v !== null) amounts.set(`deduction:${headKey(l.headName)}`, v);
    }
  }
  return { amounts, blockers };
}

// The earnings alone, before any loss of pay or statutory share, for a month: what the arrears are measured against.
export function earningsFor(lines: readonly SalaryLine[], month: string): { totalMinor: number; blockers: Blocker[] } {
  const active = inForce(lines, month);
  const { amounts, blockers } = headAmounts(active);
  let total = 0;
  for (const l of active) if (l.kind === 'earning') total += amounts.get(`earning:${headKey(l.headName)}`) ?? 0;
  return { totalMinor: total, blockers };
}

// ---- arrears ------------------------------------------------------------------------------------------------------

export type PaidMonth = { month: string; paidBaseMinor: number; arrearsPaidMinor: number };
export type ArrearsItem = { forMonth: string; amountMinor: number };

// A month that was already paid at a rate that is not the rate now in force for it (an increment dated in a past month,
// typed late) leaves arrears: what it should have been, less what it was paid, less any arrears already paid for it. A
// positive figure is owed to the person, a negative one is an overpayment to recover. The figure is the earnings alone:
// no loss of pay and no statutory share is worked out again for a month that is closed (the accountant adds a one-off line).
export function arrearsDue(lines: readonly SalaryLine[], paid: readonly PaidMonth[], runMonth: string): ArrearsItem[] {
  const out: ArrearsItem[] = [];
  for (const p of [...paid].sort((a, b) => a.month.localeCompare(b.month))) {
    if (p.month >= runMonth) continue;
    const should = earningsFor(lines, p.month);
    if (should.blockers.length > 0) continue;
    const diff = should.totalMinor - p.paidBaseMinor - p.arrearsPaidMinor;
    if (diff !== 0) out.push({ forMonth: p.month, amountMinor: diff });
  }
  return out;
}

// ---- statutory rules --------------------------------------------------------------------------------------------------

export type StatutoryRule = {
  kind: 'pf' | 'esi';
  employeeBp: number;
  employerBp: number;
  wageCeilingMinor: number | null;
  ceilingMode: 'cap' | 'cutoff';
  effectiveFrom: string;
  createdAt: string;
};
export type PtSlab = { state: string; fromMinor: number; toMinor: number | null; amountMinor: number; effectiveFrom: string; schoolId: string | null; createdAt: string };

export function ruleInForce(rules: readonly StatutoryRule[], kind: 'pf' | 'esi', month: string): StatutoryRule | null {
  const end = monthEnd(month);
  let best: StatutoryRule | null = null;
  for (const r of rules) {
    if (r.kind !== kind || r.effectiveFrom > end) continue;
    if (!best || r.effectiveFrom > best.effectiveFrom || (r.effectiveFrom === best.effectiveFrom && r.createdAt >= best.createdAt)) best = r;
  }
  return best;
}

const stateKey = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();

// The professional tax table of a state that is in force: the school's own table if it has typed one for the state (and
// it is in force), else NetCyberAI's. A table is the rows that share a scope, a state and an effective date; the latest
// date on or before the month's last day wins.
export function slabsInForce(slabs: readonly PtSlab[], state: string, month: string, schoolId: string): PtSlab[] {
  const end = monthEnd(month);
  const mine = slabs.filter((s) => stateKey(s.state) === stateKey(state) && s.effectiveFrom <= end);
  const pick = (scope: (s: PtSlab) => boolean) => {
    const rows = mine.filter(scope);
    if (rows.length === 0) return [];
    const date = rows.reduce((m, s) => (s.effectiveFrom > m ? s.effectiveFrom : m), '');
    const sameDay = rows.filter((s) => s.effectiveFrom === date);
    // Two tables typed for the same day: the one typed last.
    const latest = sameDay.reduce((m, s) => (s.createdAt > m ? s.createdAt : m), '');
    return sameDay.filter((s) => s.createdAt === latest);
  };
  const own = pick((s) => s.schoolId === schoolId);
  return own.length > 0 ? own : pick((s) => s.schoolId === null);
}

// A table of slabs typed in one go: from the lowest, each range after the one before, no overlap; only the last has no top.
export function slabsProblem(slabs: readonly { fromMinor: number; toMinor: number | null; amountMinor: number }[]): 'empty' | 'amount' | 'order' | 'overlap' | 'open_end' | null {
  if (slabs.length === 0 || slabs.length > 40) return 'empty';
  if (!slabs.every((s) => isMinor(s.fromMinor) && isMinor(s.amountMinor) && s.amountMinor <= MAX_PAISE && (s.toMinor === null || isMinor(s.toMinor)))) return 'amount';
  const sorted = [...slabs].sort((a, b) => a.fromMinor - b.fromMinor);
  for (let i = 0; i < sorted.length; i += 1) {
    const s = sorted[i];
    if (s.toMinor !== null && s.toMinor < s.fromMinor) return 'order';
    if (s.toMinor === null && i < sorted.length - 1) return 'open_end';
    if (i > 0 && (sorted[i - 1].toMinor ?? Infinity) >= s.fromMinor) return 'overlap';
  }
  return null;
}

// ---- one person's month -----------------------------------------------------------------------------------------------

export type OutLine = {
  headName: string;
  kind: 'earning' | 'deduction' | 'employer';
  source: 'salary' | 'lop' | 'pf' | 'esi' | 'pt' | 'tds' | 'arrears' | 'adjustment';
  amountMinor: number;
  lopDays?: number;
  basisDays?: number;
  forMonth?: string;
  note?: string;
};

export type PayeeInput = {
  month: string;
  basisDays: number;
  lines: readonly SalaryLine[];
  lopDays: number;
  lopSource: 'presence' | 'typed' | 'none';
  flags: { pf: boolean; esi: boolean; pt: boolean; ptState: string | null; tdsMinor: number };
  pf: StatutoryRule | null;
  esi: StatutoryRule | null;
  ptSlabs: readonly PtSlab[];
  adjustments: readonly { headName: string; kind: 'earning' | 'deduction'; amountMinor: number }[];
  arrears: readonly ArrearsItem[];
};
export type PayeeResult = {
  lines: OutLine[];
  blockers: Blocker[];
  warnings: Warning[];
  grossMinor: number;
  deductionsMinor: number;
  netMinor: number;
  employerMinor: number;
};

export const LABELS = { lop: 'Loss of pay', pf: 'Provident fund', pfEmployer: 'Provident fund (employer)', esi: 'ESI', esiEmployer: 'ESI (employer)', pt: 'Professional tax', tds: 'Tax deducted at source', arrears: 'Arrears', recovery: 'Arrears recovery' } as const;

export function computePayee(input: PayeeInput): PayeeResult {
  const out: OutLine[] = [];
  const blockers: Blocker[] = [];
  const warnings: Warning[] = [];
  const active = inForce(input.lines, input.month);
  const { amounts, blockers: headBlockers } = headAmounts(active);
  blockers.push(...headBlockers);
  if (!Number.isInteger(input.basisDays) || input.basisDays <= 0) blockers.push({ code: 'no_basis_days' });
  const basis = Math.max(1, input.basisDays);
  const start = monthStart(input.month);

  let gross = 0;
  let counted = 0;
  for (const l of active) {
    if (l.effectiveFrom > start) warnings.push({ code: 'starts_mid_month', head: l.headName, date: l.effectiveFrom });
    const amount = amounts.get(`${l.kind}:${headKey(l.headName)}`);
    if (amount === undefined || amount === 0) continue;
    if (l.kind === 'earning') {
      gross += amount;
      if (l.countsForStatutory) counted += amount;
      out.push({ headName: l.headName.trim(), kind: 'earning', source: 'salary', amountMinor: amount });
    }
  }
  const lopDays = Math.min(Math.max(0, input.lopDays), basis);
  const lopAmount = lopDays > 0 ? shareOf(gross, lopDays, basis) : 0;
  const wage = counted - (lopDays > 0 ? shareOf(counted, lopDays, basis) : 0);
  const earnedGross = gross - lopAmount;

  const deductions: OutLine[] = [];
  if (lopDays > 0) deductions.push({ headName: LABELS.lop, kind: 'deduction', source: 'lop', amountMinor: lopAmount, lopDays, basisDays: basis, note: input.lopSource });
  for (const l of active) {
    if (l.kind !== 'deduction') continue;
    const amount = amounts.get(`deduction:${headKey(l.headName)}`);
    if (amount) deductions.push({ headName: l.headName.trim(), kind: 'deduction', source: 'salary', amountMinor: amount });
  }

  const employer: OutLine[] = [];
  const statutory = (kind: 'pf' | 'esi', applicable: boolean, rule: StatutoryRule | null) => {
    if (!applicable) return;
    if (!rule) {
      blockers.push({ code: kind === 'pf' ? 'pf_rule_missing' : 'esi_rule_missing' });
      return;
    }
    if (counted === 0) {
      blockers.push({ code: 'no_wage_base' });
      return;
    }
    const ceiling = rule.wageCeilingMinor;
    const above = ceiling !== null && wage > ceiling;
    const cutOff = rule.ceilingMode === 'cutoff' && above;
    const base = rule.ceilingMode === 'cap' && ceiling !== null ? Math.min(wage, ceiling) : wage;
    const employee = cutOff ? 0 : shareOf(base, rule.employeeBp, BP);
    const employerShare = cutOff ? 0 : shareOf(base, rule.employerBp, BP);
    const note = cutOff ? 'above_ceiling' : undefined;
    const head = kind === 'pf' ? LABELS.pf : LABELS.esi;
    if (employee > 0 || note) deductions.push({ headName: head, kind: 'deduction', source: kind, amountMinor: employee, ...(note ? { note } : {}) });
    if (employerShare > 0 || note) employer.push({ headName: kind === 'pf' ? LABELS.pfEmployer : LABELS.esiEmployer, kind: 'employer', source: kind, amountMinor: employerShare, ...(note ? { note } : {}) });
  };
  statutory('pf', input.flags.pf, input.pf);
  statutory('esi', input.flags.esi, input.esi);

  if (input.flags.pt) {
    if (!input.flags.ptState) blockers.push({ code: 'pt_state_missing' });
    else if (input.ptSlabs.length === 0) blockers.push({ code: 'pt_slabs_missing' });
    else {
      const slab = input.ptSlabs.find((s) => earnedGross >= s.fromMinor && (s.toMinor === null || earnedGross <= s.toMinor));
      if (!slab) blockers.push({ code: 'pt_slab_gap' });
      else if (slab.amountMinor > 0) deductions.push({ headName: LABELS.pt, kind: 'deduction', source: 'pt', amountMinor: slab.amountMinor });
    }
  }
  if (input.flags.tdsMinor > 0) deductions.push({ headName: LABELS.tds, kind: 'deduction', source: 'tds', amountMinor: input.flags.tdsMinor });

  const extra: OutLine[] = [];
  for (const a of input.arrears) {
    if (a.amountMinor === 0) continue;
    const line: OutLine = { headName: a.amountMinor > 0 ? LABELS.arrears : LABELS.recovery, kind: a.amountMinor > 0 ? 'earning' : 'deduction', source: 'arrears', amountMinor: Math.abs(a.amountMinor), forMonth: monthStart(a.forMonth) };
    (a.amountMinor > 0 ? extra : deductions).push(line);
  }
  for (const a of input.adjustments) {
    const line: OutLine = { headName: a.headName.trim(), kind: a.kind, source: 'adjustment', amountMinor: a.amountMinor };
    (a.kind === 'earning' ? extra : deductions).push(line);
  }

  const lines = [...out, ...extra, ...deductions, ...employer];
  const grossMinor = lines.filter((l) => l.kind === 'earning').reduce((s, l) => s + l.amountMinor, 0);
  const deductionsMinor = lines.filter((l) => l.kind === 'deduction').reduce((s, l) => s + l.amountMinor, 0);
  const netMinor = grossMinor - deductionsMinor;
  if (netMinor < 0) blockers.push({ code: 'negative_net' });
  return { lines, blockers, warnings, grossMinor, deductionsMinor, netMinor, employerMinor: employer.reduce((s, l) => s + l.amountMinor, 0) };
}

// Totals of stored lines: the same sums the engine makes, so a payslip, a month's summary and the bank file agree.
export function totalsOf(lines: readonly { kind: string; amountMinor: number }[]): { grossMinor: number; deductionsMinor: number; netMinor: number; employerMinor: number } {
  const sum = (k: string) => lines.filter((l) => l.kind === k).reduce((s, l) => s + l.amountMinor, 0);
  const grossMinor = sum('earning');
  const deductionsMinor = sum('deduction');
  return { grossMinor, deductionsMinor, netMinor: grossMinor - deductionsMinor, employerMinor: sum('employer') };
}

// Rupees and paise as text, from whole paise: 123456 -> "1234.56". Never through a float.
export function rupeesText(minor: number): string {
  if (!Number.isInteger(minor)) throw new RangeError('rupeesText: whole paise only');
  const sign = minor < 0 ? '-' : '';
  const abs = Math.abs(minor);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

// Typed rupees ("1234.5", "1,234.56") to whole paise, or null. At most two decimals; never a float multiplication.
export function paiseFromRupees(text: string): number | null {
  const m = /^(\d{1,12})(?:\.(\d{1,2}))?$/.exec(text.replace(/[,\s]/g, ''));
  if (!m) return null;
  const minor = Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0') || '0');
  return minor <= MAX_PAISE ? minor : null;
}

// ---- the bank file ------------------------------------------------------------------------------------------------------

export const BANK_COLUMNS = ['Beneficiary name', 'Account number', 'IFSC', 'Amount (INR)', 'Narration', 'Reference'] as const;
