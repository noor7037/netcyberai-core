import { PermanentJobError, type JobHandler, type JobQueue, type Sql } from '@/lib/jobs/types';
import { appUrl } from '@/lib/site-config';
import { indiaDate } from '@/lib/time/india';

// The AI gateway's upkeep (W5-7, C394; C230-AQ named both gaps), one job each hour (public.ai_upkeep_enqueue):
//   1. The spend alert. The day's known cost (the usage ledger's cost_usd for the India day) against the amount the
//      founder set in Control → AI. At or over it, the founders get one email that day (the email job's key is the
//      day). An attempt with no price set has no cost; the email counts those apart, so no number is invented.
//   2. The paid-limit alert. When this India month's paid-route spend reaches the limit set in Control → AI
//      (ai.paid_limit_usd_per_month), the founders get one email that month (the email job's key is the month): from then
//      on the paying families and schools are on the free route. The take that reserves the spend refuses a call that
//      would pass the limit, so the spend stops just under it; the alert is sent from PAID_LIMIT_REACHED_SHARE of it.
//      The ledger does not say which customer an attempt was for, so the alert is for the pooled limit.
//   3. Ledger retention. Usage ledger and reply-check rows older than LEDGER_KEEP_DAYS are removed, through
//      control.ai_ledger_retention (both tables stay append-only for every session role).

export const AI_UPKEEP_JOB = 'ai.upkeep';
export const SPEND_ALERT_SETTING = 'ai.spend_alert_usd_per_day';
export const SPEND_ALERT_MAX_USD = 10_000;
export const LEDGER_KEEP_DAYS = 90;
export const PAID_LIMIT_SETTING = 'ai.paid_limit_usd_per_month';
// The share of the limit from which it counts as reached (the take refuses before the spend can reach the limit itself).
export const PAID_LIMIT_REACHED_SHARE = 0.95;
const PAID_NAMES_SHOWN = 8;

type Platform = <T>(fn: (db: Sql) => Promise<T>) => Promise<T>;

// The amount as Control set it, in US dollars; null when off (missing, 0, or not a number in range).
export async function spendAlertUsd(db: Sql): Promise<number | null> {
  const v = (await db.query(`select value from control.settings where key = $1`, [SPEND_ALERT_SETTING])).rows[0]?.value;
  return typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= SPEND_ALERT_MAX_USD ? v : null;
}

// One India day's known cost and the answered attempts that had no price.
export async function spentOn(db: Sql, day: string): Promise<{ usd: number; unpriced: number }> {
  const { rows } = await db.query(
    `select coalesce(sum(cost_usd), 0)::float8 as usd, count(*) filter (where cost_usd is null and outcome = 'ok')::int as unpriced
       from control.ai_usage_ledger where day = $1::date`,
    [day]
  );
  return { usd: Math.round(Number(rows[0]?.usd ?? 0) * 100) / 100, unpriced: Number(rows[0]?.unpriced ?? 0) };
}

// The first day of the India month of the given India day, and of the next month.
export function monthBounds(day: string): { month: string; from: string; to: string } {
  const [y, m] = day.split('-').map(Number);
  const next = m === 12 ? [y + 1, 1] : [y, m + 1];
  const pad = (n: number) => String(n).padStart(2, '0');
  return { month: `${y}-${pad(m)}`, from: `${y}-${pad(m)}-01`, to: `${next[0]}-${pad(next[1])}-01` };
}

// The paid-route limit as Control set it, in US dollars; null when off.
export async function paidLimitUsd(db: Sql): Promise<number | null> {
  const v = (await db.query(`select value from control.settings where key = $1`, [PAID_LIMIT_SETTING])).rows[0]?.value;
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null;
}

// The known cost of the attempts that ran on a paid route in the India month the day falls in.
export async function paidSpentInMonth(db: Sql, day: string): Promise<number> {
  const { from, to } = monthBounds(day);
  const { rows } = await db.query(`select coalesce(sum(cost_usd), 0)::float8 as usd from control.ai_usage_ledger where paid and day >= $1::date and day < $2::date`, [from, to]);
  return Math.round(Number(rows[0]?.usd ?? 0) * 100) / 100;
}

async function alertPaidLimit(db: Sql, queue: JobQueue, today: string): Promise<void> {
  const limit = await paidLimitUsd(db);
  if (limit === null) return;
  const spent = await paidSpentInMonth(db, today);
  if (spent < limit * PAID_LIMIT_REACHED_SHARE) return;
  const { month } = monthBounds(today);
  const list = (await db.query(`select kind, label from control.ai_paid_customer_list()`)).rows as { kind: string; label: string | null }[];
  const names = list.slice(0, PAID_NAMES_SHOWN).map((c) => c.label ?? c.kind);
  const more = list.length > PAID_NAMES_SHOWN ? ` and ${list.length - PAID_NAMES_SHOWN} more` : '';
  await queue.enqueue(db, {
    type: 'email.send',
    idempotencyKey: `email.send:ai_paid_limit:${month}`,
    payload: { to: 'founders', template: 'ai_paid_limit', data: { month, spentUsd: spent.toFixed(2), limitUsd: limit.toFixed(2), customers: names.length ? `${names.join(', ')}${more}` : 'none listed', url: `${appUrl}/control/ai` } },
    maxAttempts: 4,
  });
}

export function aiUpkeepHandler(deps: { platform: Platform; queue: JobQueue; now?: () => Date }): JobHandler {
  return async (job) => {
    const at = (job.payload as Record<string, unknown>).at;
    if (at !== undefined && (typeof at !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}$/.test(at))) throw new PermanentJobError('ai.upkeep: bad hour');
    const today = indiaDate((deps.now ?? (() => new Date()))());
    await deps.platform(async (db) => {
      await db.query(`select control.ai_ledger_retention($1::date, $2::int)`, [today, LEDGER_KEEP_DAYS]);
      await alertPaidLimit(db, deps.queue, today);
      const limit = await spendAlertUsd(db);
      if (limit === null) return;
      const spent = await spentOn(db, today);
      if (spent.usd < limit) return;
      await deps.queue.enqueue(db, {
        type: 'email.send',
        idempotencyKey: `email.send:ai_spend_alert:${today}`,
        payload: { to: 'founders', template: 'ai_spend_alert', data: { day: today, spentUsd: spent.usd.toFixed(2), limitUsd: limit.toFixed(2), unpriced: String(spent.unpriced), url: `${appUrl}/control/ai` } },
        maxAttempts: 4,
      });
    });
  };
}
