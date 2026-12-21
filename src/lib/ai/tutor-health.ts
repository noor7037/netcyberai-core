import type { Sql } from '@/lib/jobs/types';
import { indiaDate } from '@/lib/time/india';
import { monthBounds, paidLimitUsd } from '@/lib/ai/gateway/upkeep';
import { tutorTotals } from '@/lib/ai/tutor-use';

// Control → AI → Tutor health. Only what is already stored, as the platform role reads it; every number is a count, a
// measured time or a known cost from those rows. Nothing a child said, no name, no account.
//   - control.ai_usage_ledger: the tutor's attempts (profile family.resolver, live requests): answers, failed and cut ones,
//     the whole time; and the day's cost across every service.
//   - control.ai_qc_results: the first-words time and the quality check of each checked tutor answer.
//   - control.ai_usage: refusals for the daily cap.
//   - control.ai_ops_daily: the text turns of a finished day (family.tutor_day_totals for today).
//   - control.ai_provider_health: each service and model's state now.
//   - content.topic_asks and content.responses: topics asked with no answer, and checked against AI-made answers.
// Not stored (so not shown): the cut-off or failed answer as the child saw it (family.tutor.save_failed goes only to the
// logs), the cost of one family or school, and a price for any attempt whose model has none.

export const TUTOR_PROFILE = 'family.resolver';
export const WINDOWS = [7, 30] as const;
const TOP_TOPICS = 15;
// An attempt that never ran (the service's circuit was open, or no time was left) is neither an answer nor a failure.
const SKIPPED = ['skipped_open_circuit', 'skipped_deadline'];

export type Spread = { p50: number; p95: number; n: number };
export type DayHealth = {
  day: string;
  answers: number;
  failed: number;
  cut: number;
  capRefusals: number;
  textTurns: number | null;
  checked: number;
  flagged: number;
  firstText: Spread | null;
  whole: Spread | null;
  costUsd: number | null;
  unpriced: number;
};
export type WindowHealth = Omit<DayHealth, 'day' | 'textTurns'> & { days: number; textTurns: number | null };
export type UnmetTopic = { boardId: string; classLevel: number; subject: string; topicKey: string; language: string; asks: number };
export type PaidHealth = { month: string; limitUsd: number | null; spentUsd: number; heldUsd: number; customers: { kind: string; label: string | null }[] };
export type HealthCircuit = { providerId: string; model: string; state: string; consecutiveFailures: number; lastOutcome: string | null; lastAt: string | null };
export type ResponseMix = { checked: number; aiMade: number; withdrawn: number; madeInWindow: { days: number; checked: number; aiMade: number }[] };
export type TutorHealth = { today: string; days: DayHealth[]; windows: Record<number, WindowHealth>; paid: PaidHealth; unmet: Record<number, UnmetTopic[]>; responses: ResponseMix; circuits: HealthCircuit[] };

const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : v ? String(v) : null);
const round2 = (x: number) => Math.round(x * 100) / 100;
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const spread = (n: unknown, p50: unknown, p95: unknown): Spread | null => (num(n) > 0 && p50 !== null && p50 !== undefined ? { n: num(n), p50: Math.round(num(p50)), p95: Math.round(num(p95)) } : null);

type Row = Record<string, unknown>;

// The tutor's attempts and the cost, for each day from `from` to `to`, or for the whole span when `perDay` is false.
async function ledgerRows(db: Sql, from: string, to: string, perDay: boolean): Promise<Row[]> {
  const key = perDay ? 'day::text' : `'all'`;
  const group = perDay ? 'group by day' : '';
  const { rows } = await db.query(
    `select ${key} as k,
            count(*) filter (where profile_id = $3 and outcome = 'ok' and source = 'live')::int as answers,
            count(*) filter (where profile_id = $3 and source = 'live' and outcome <> 'ok' and outcome <> 'cut_short' and outcome <> all ($4::text[]))::int as failed,
            count(*) filter (where profile_id = $3 and source = 'live' and outcome = 'cut_short')::int as cut,
            count(latency_ms) filter (where profile_id = $3 and source = 'live' and outcome = 'ok')::int as whole_n,
            percentile_cont(0.5) within group (order by latency_ms) filter (where profile_id = $3 and source = 'live' and outcome = 'ok') as whole_p50,
            percentile_cont(0.95) within group (order by latency_ms) filter (where profile_id = $3 and source = 'live' and outcome = 'ok') as whole_p95,
            sum(cost_usd)::float8 as usd, count(cost_usd)::int as priced,
            count(*) filter (where cost_usd is null and outcome = 'ok')::int as unpriced
       from control.ai_usage_ledger where day >= $1::date and day <= $2::date ${group}`,
    [from, to, TUTOR_PROFILE, SKIPPED]
  );
  return rows;
}

async function qcRows(db: Sql, from: string, to: string, perDay: boolean): Promise<Row[]> {
  const key = perDay ? 'day::text' : `'all'`;
  const group = perDay ? 'group by day' : '';
  const { rows } = await db.query(
    `select ${key} as k, count(*)::int as checked, count(*) filter (where not ok)::int as flagged,
            count(first_text_ms)::int as first_n,
            percentile_cont(0.5) within group (order by first_text_ms) as first_p50, percentile_cont(0.95) within group (order by first_text_ms) as first_p95
       from control.ai_qc_results where profile_id = $3 and day >= $1::date and day <= $2::date ${group}`,
    [from, to, TUTOR_PROFILE]
  );
  return rows;
}

async function capRows(db: Sql, from: string, to: string, perDay: boolean): Promise<Row[]> {
  const key = perDay ? 'day::text' : `'all'`;
  const group = perDay ? 'group by day' : '';
  const { rows } = await db.query(`select ${key} as k, coalesce(sum(cap_refusals), 0)::int as n from control.ai_usage where profile_id = $3 and day >= $1::date and day <= $2::date ${group}`, [from, to, TUTOR_PROFILE]);
  return rows;
}

function merge(k: string, ledger: Row[], qc: Row[], cap: Row[]): Omit<DayHealth, 'day' | 'textTurns'> {
  const l = ledger.find((r) => r.k === k);
  const q = qc.find((r) => r.k === k);
  const c = cap.find((r) => r.k === k);
  const priced = num(l?.priced);
  return {
    answers: num(l?.answers),
    failed: num(l?.failed),
    cut: num(l?.cut),
    capRefusals: num(c?.n),
    checked: num(q?.checked),
    flagged: num(q?.flagged),
    firstText: spread(q?.first_n, q?.first_p50, q?.first_p95),
    whole: spread(l?.whole_n, l?.whole_p50, l?.whole_p95),
    // Null when no attempt in the span had a price: the cost is then unknown, never nought.
    costUsd: priced > 0 ? round2(num(l?.usd)) : null,
    unpriced: num(l?.unpriced),
  };
}

export async function loadTutorHealth(db: Sql, today: string = indiaDate()): Promise<TutorHealth> {
  const longest = Math.max(...WINDOWS);
  const first = addDays(today, -(longest - 1));
  const [ledger, qc, cap] = [await ledgerRows(db, first, today, true), await qcRows(db, first, today, true), await capRows(db, first, today, true)];
  const turns = new Map<string, number>();
  for (const r of (await db.query(`select day::text as day, text_turns from control.ai_ops_daily where day >= $1::date and day <= $2::date`, [first, today])).rows) turns.set(String(r.day), num(r.text_turns));
  // Today is not in the daily row yet: the same totals the dashboard shows.
  turns.set(today, (await tutorTotals(db, today)).textTurns);
  const days: DayHealth[] = [];
  for (let i = 0; i < longest; i++) {
    const day = addDays(today, -i);
    days.push({ day, ...merge(day, ledger, qc, cap), textTurns: turns.get(day) ?? null });
  }
  const windows: Record<number, WindowHealth> = {};
  const unmet: Record<number, UnmetTopic[]> = {};
  const made: ResponseMix['madeInWindow'] = [];
  for (const w of WINDOWS) {
    const from = addDays(today, -(w - 1));
    const [l, q, c] = [await ledgerRows(db, from, today, false), await qcRows(db, from, today, false), await capRows(db, from, today, false)];
    const known = days.filter((d) => d.day >= from && d.textTurns !== null);
    windows[w] = { days: w, ...merge('all', l, q, c), textTurns: known.length ? known.reduce((a, d) => a + (d.textTurns ?? 0), 0) : null };
    unmet[w] = (
      await db.query(
        `select board_id, class_level, subject, topic_key, language, sum(asks)::int as asks
           from content.topic_asks where day >= $1::date and day <= $2::date
          group by board_id, class_level, subject, topic_key, language order by asks desc, board_id, class_level, subject, topic_key, language limit $3`,
        [from, today, TOP_TOPICS]
      )
    ).rows.map((r) => ({ boardId: String(r.board_id), classLevel: num(r.class_level), subject: String(r.subject), topicKey: String(r.topic_key), language: String(r.language), asks: num(r.asks) }));
    const m = (await db.query(`select count(*) filter (where status = 'checked')::int as checked, count(*) filter (where status = 'ai_made')::int as ai from content.responses where (created_at at time zone 'Asia/Kolkata')::date >= $1::date`, [from])).rows[0];
    made.push({ days: w, checked: num(m?.checked), aiMade: num(m?.ai) });
  }
  const mix = (await db.query(`select count(*) filter (where status = 'checked')::int as checked, count(*) filter (where status = 'ai_made')::int as ai, count(*) filter (where status = 'withdrawn')::int as withdrawn from content.responses`)).rows[0];
  const { month } = monthBounds(today);
  const spent = (await db.query(`select coalesce(sum(cost_usd), 0)::float8 as usd from control.ai_usage_ledger where paid and day >= $1::date and day < $2::date`, [monthBounds(today).from, monthBounds(today).to])).rows[0];
  const held = (await db.query(`select coalesce(sum(usd), 0)::float8 as usd from control.ai_paid_holds where at > now() - interval '15 minutes'`)).rows[0];
  const customers = (await db.query(`select kind, label from control.ai_paid_customer_list()`)).rows.map((r) => ({ kind: String(r.kind), label: r.label === null || r.label === undefined ? null : String(r.label) }));
  const circuits = (await db.query(`select provider_id, model, state, consecutive_failures, last_outcome, last_at from control.ai_provider_health order by provider_id, model`)).rows.map((r) => ({
    providerId: String(r.provider_id),
    model: String(r.model),
    state: String(r.state),
    consecutiveFailures: num(r.consecutive_failures),
    lastOutcome: r.last_outcome ? String(r.last_outcome) : null,
    lastAt: iso(r.last_at),
  }));
  return {
    today,
    days,
    windows,
    paid: { month, limitUsd: await paidLimitUsd(db), spentUsd: round2(num(spent?.usd)), heldUsd: round2(num(held?.usd)), customers },
    unmet,
    responses: { checked: num(mix?.checked), aiMade: num(mix?.ai), withdrawn: num(mix?.withdrawn), madeInWindow: made },
    circuits,
  };
}
