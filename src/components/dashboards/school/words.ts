import { t, type Lang, type MessageKey } from '@/lib/i18n';
import { sayDay, sayNumber } from '@/lib/insights/dashboard';
import type { Change } from '@/lib/insights/range';
import type { FactRange, FactUnit } from '@/lib/insights/types';

// The words of the dashboard's change lines and ranges (C578 school b). Every word is a message; the numbers are
// written the way the rest of the dashboard writes them.

// "8 Oct to 14 Oct", or "8 Oct" for one day.
export const sayDays = (lang: Lang, range: FactRange): string => (range.from === range.to ? sayDay(lang, range.from) : t(lang, 'dash.period.range', { from: sayDay(lang, range.from), to: sayDay(lang, range.to) }));

const oneDecimal = (v: number) => v.toLocaleString('en-IN', { maximumFractionDigits: 1 });
// A percent change for a count or an amount, a change in points for a rate.
export const sayAmount = (lang: Lang, change: Pick<Change, 'amount' | 'kind'>): string => (change.kind === 'points' ? t(lang, 'c578b.change.points', { n: oneDecimal(change.amount) }) : `${oneDecimal(change.amount)}%`);

// "Up (the change) on (the earlier days)".
export const sayChange = (lang: Lang, change: Change, previous: FactRange): string =>
  t(lang, `c578b.change.${change.direction}` as MessageKey, { amount: sayAmount(lang, change), period: sayDays(lang, previous) });

export const sayWas = (lang: Lang, change: Pick<Change, 'before' | 'now'>, unit: FactUnit) => ({ before: sayNumber(change.before, unit), now: sayNumber(change.now, unit) });
