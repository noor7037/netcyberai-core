import { MONTH_NAMES } from '@/lib/certificates/words';

// The fee table a school gives parents: any columns it likes, with the year worked out from what each heading says.

export interface FeeTable {
  columns: string[]; // the first names the class
  rows: string[][];
}

export const amountOf = (s: string): number => {
  const t = s.replace(/[,\s]|\/-$/g, '').replace(/^(₹|rs\.?|inr)/i, '').replace(/\/-$/, '');
  return t === '' ? NaN : Number(t);
};

const ONCE = /\bonce\b|one.?time|admission|registration|caution|security|एक बार|प्रवेश/i;
// How many times a year a column is paid, by its heading; 0 when the heading does not say enough (a term fee).
export function timesAYear(heading: string): number {
  const h = heading.toLowerCase();
  if (/month|मासिक|प्रति माह|महीन/.test(h)) return 12;
  if (/quarter|तिमाही/.test(h)) return 4;
  if (/half.?year|छमाही|six.?month/.test(h)) return 2;
  if (/term|instal|kist|किस्त/.test(h)) return 0;
  return 1;
}
export const isOnce = (heading: string) => ONCE.test(heading) && timesAYear(heading) === 1;

export interface FeeRow {
  name: string;
  cells: string[]; // as printed: an amount with commas, or the words typed
  total: number; // NaN when it cannot be worked out
}
export interface FeeSheet {
  columns: string[];
  rows: FeeRow[];
  hasTotal: boolean;
  totalLabel: string;
  note: string; // how the total was worked out, in one line
  problems: string[];
}

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

export function feeSheet(t: FeeTable, wantTotal: boolean): FeeSheet {
  const used = t.columns.map((c, i) => ({ c: c.trim(), i })).filter(({ c, i }) => i === 0 || c || t.rows.some((r) => (r[i] ?? '').trim()));
  const cols = used.slice(1);
  // A total the school already has in its table is printed as it is, never added in again.
  const own = cols.some(({ c }) => /^(grand )?total|कुल/i.test(c));
  const times = cols.map(({ c }) => timesAYear(c));
  const problems: string[] = [];
  const rows = t.rows
    .filter((r) => r.some((x) => (x ?? '').trim()))
    .map((r) => {
      const name = (r[0] ?? '').trim();
      const raw = cols.map(({ i }) => (r[i] ?? '').trim());
      const nums = raw.map(amountOf);
      raw.forEach((x, i) => {
        if (/^[₹\d]/.test(x) && !Number.isFinite(nums[i])) problems.push(`${name || 'A row'}, ${cols[i].c || 'a column'}: “${x}” is not an amount.`);
      });
      const total = nums.reduce((a, n, i) => a + (Number.isFinite(n) ? n * times[i] : 0), 0);
      return { name, cells: raw.map((x, i) => (Number.isFinite(nums[i]) ? inr.format(nums[i]) : x)), total };
    });
  const hasTotal = wantTotal && !own && cols.length > 1 && times.every(Boolean) && rows.some((r) => r.total > 0);
  const once = cols.some(({ c }) => isOnce(c));
  const many = cols.filter((_, i) => times[i] > 1).map(({ c }, _i, a) => `${a.length > 1 ? c : 'it'} ${timesAYear(c)} times`);
  return {
    columns: [used[0]?.c || 'Class', ...cols.map(({ c }) => c)],
    rows,
    hasTotal,
    totalLabel: once ? 'Total, first year' : 'Total for the year',
    note: hasTotal && many.length ? `The total counts the ${cols.find((_, i) => times[i] === 12) ? 'monthly fee 12 times' : many.join(', ')}${once ? ', and the admission fee once' : ''}.` : '',
    problems,
  };
}

export const PLANS = { '': 0, Monthly: 12, Quarterly: 4, 'Half-yearly': 2, 'Once a year': 1 } as const;
export type Plan = keyof typeof PLANS;

// "10 April", "10 July" ...: the days fees are due, from the month the session starts.
export function payDays(plan: Plan, day: number, startMonth = 3): string[] {
  const n = PLANS[plan];
  if (!n) return [];
  return Array.from({ length: n }, (_, i) => `${day} ${MONTH_NAMES[(startMonth + (i * 12) / n) % 12]}`);
}
