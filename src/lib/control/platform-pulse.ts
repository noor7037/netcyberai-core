import type { Sql } from '@/lib/jobs/types';
import { alertsOf, type Alert, type ProfileHealth } from '@/lib/control/health';
import { loadHistory } from '@/lib/control/messaging-cost';
import { failureReason } from '@/lib/control/monitoring';
import { indiaDate } from '@/lib/time/india';
import { shiftMonth } from '@/lib/whatsapp/cost';

// The platform and infrastructure pulse for the Control dashboard (C577): every service the schools depend on, read
// from the records the platform already keeps, as the founder role (nca_super). Totals only: no person is named, and
// no message or error text is read beyond the plain cause failureReason() names. Live schools only where a school is
// involved (C132). Days are India's. A figure with nothing to compute it from is null, so the screen says "No data
// yet" and never a made-up 0. Costs are only those the database records: the AI ledger (US dollars, where a price is
// set) and WhatsApp sends (rupees); the two are never added, as no exchange rate is recorded.

const LIVE = `school_id in (select school_id from schools where not is_test_fixture)`;
export const COST_RISE_SHARE = 30; // per cent month over month that is worth a look
export const AI_DAYS = 30;
export const USAGE_DAYS = 14;
export const WEEK_DAYS = 7;
const EMAIL_JOBS = ['email.send', 'invite.send'];
const DEFAULT_THRESHOLDS = { aiFailureShare: 0.2, aiMinRequests: 10, videoQuotaShare: 0.8 };

export type JobTypeWeek = { type: string; ran: number; failed: number; retrying: number; failureShare: number | null };
export type NightlyRun = { type: string; lastRanDay: string | null; deadWeek: number };
export type JobsPulse = { queued: number; running: number; retrying: number; dead: number; oldestQueuedSeconds: number | null; week: JobTypeWeek[]; nightly: NightlyRun[] };
export type EmailPulse = { failedJobs: number; byReason: { reason: string; count: number }[]; needsFounder: number; sent7d: number };
export type ChannelId = 'whatsapp' | 'sms' | 'email';
export type ChannelPulse = { channel: ChannelId; attempted: number; delivered: number; failed: number; held: number; queued: number; deliveryShare: number | null };
export type CategoryPulse = { channel: string; category: string; total: number; delivered: number; failed: number; held: number };
export type MessagesPulse = { channels: ChannelPulse[]; byCategory: CategoryPulse[]; heldForUs: number; overLimitSchools: number };
export type ProviderPulse = { providerId: string; state: 'ok' | 'watch' | 'down'; models: number; openModels: number };
export type AiUsageRow = { id: string; requests: number; tokens: number; failures: number; failureShare: number | null; costUsd: number | null };
export type AiMonth = { month: string; requests: number; tokens: number; failures: number; costUsd: number | null };
export type AiPulse = {
  providers: ProviderPulse[];
  byModel: AiUsageRow[];
  byFeature: AiUsageRow[];
  daily: { day: string; requests: number; failures: number }[];
  thisMonth: AiMonth;
  lastMonth: AiMonth;
  alerts: Alert[]; // profiles whose failures today pass Control's own threshold (health.ts)
  eval: { passed: number; total: number; share: number } | null;
  qc: { passed: number; total: number; share: number } | null;
};
export type CostsPulse = { months: string[]; aiUsd: (number | null)[]; messagingPaise: (number | null)[]; liveSchools: number; activeStudents: number };
export type PaymentsPulse = { events7d: number; failed7d: number };
export type WebhooksPulse = { received7d: number; refused7d: number; unprocessed: number };
export type TicketsPulse = { open: number; inProgress: number; oldestOpenDays: number | null };
export type UsagePulse = { daily: { day: string; accounts: number }[]; byRole: { role: string; days: { day: string; accounts: number }[] }[]; weekNow: number | null; weekPrev: number | null };
export type PlatformPulse = { month: string; jobs: JobsPulse; email: EmailPulse; messages: MessagesPulse; ai: AiPulse; costs: CostsPulse; payments: PaymentsPulse; webhooks: WebhooksPulse; tickets: TicketsPulse; usage: UsagePulse };

const num = (v: unknown) => {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
};
const numOrNull = (v: unknown): number | null => (v === null || v === undefined ? null : num(v));
type Row = Record<string, unknown>;

// ---- Pure rules (tested) -----------------------------------------------------------------------------------

// A share in whole per cent, or null when nothing was counted.
export const sharePct = (part: number, whole: number): number | null => (whole > 0 ? Math.round((100 * part) / whole) : null);

// Month over month change in whole per cent. Null when either month has nothing recorded or the earlier one is zero.
export function changePct(now: number | null, prev: number | null): number | null {
  if (now === null || prev === null || prev <= 0) return null;
  return Math.round((100 * (now - prev)) / prev);
}

// A cost divided by a count, or null when either is missing or the count is zero.
export function perUnit(total: number | null, count: number): number | null {
  return total === null || count <= 0 ? null : total / count;
}

// Cost in dollars rounded to 4 places, null when no attempt had a price (the ledger leaves the cost null then).
export const usd = (v: unknown): number | null => (v === null || v === undefined ? null : Math.round(num(v) * 10_000) / 10_000);

// A provider's state from its models' circuit breakers: any model open is down for that model; half open or a failed
// probe is a watch; nothing wrong is ok.
export function providerState(m: { open: number; half: number; probeFailed: number }): ProviderPulse['state'] {
  return m.open > 0 ? 'down' : m.half > 0 || m.probeFailed > 0 ? 'watch' : 'ok';
}

export function rowShare(failures: number, requests: number): number | null {
  return sharePct(failures, requests);
}

// ---- Loader ------------------------------------------------------------------------------------------------

async function thresholds(db: Sql) {
  const { rows } = await db.query(`select key, value from control.settings where key in ('control.alert.ai_failure_share', 'control.alert.ai_min_requests', 'control.alert.video_quota_share')`);
  const get = (key: string, fallback: number) => {
    const v = Number((rows as Row[]).find((r) => r.key === key)?.value);
    return Number.isFinite(v) && v >= 0 ? v : fallback;
  };
  return { aiFailureShare: get('control.alert.ai_failure_share', DEFAULT_THRESHOLDS.aiFailureShare), aiMinRequests: get('control.alert.ai_min_requests', DEFAULT_THRESHOLDS.aiMinRequests), videoQuotaShare: DEFAULT_THRESHOLDS.videoQuotaShare };
}

const usageRows = (rows: Row[], key: string): AiUsageRow[] =>
  rows.map((r) => {
    const requests = num(r.requests);
    const failures = num(r.failures);
    return { id: String(r[key]), requests, tokens: num(r.tokens), failures, failureShare: rowShare(failures, requests), costUsd: usd(r.cost) };
  });

const monthOf = (rows: Row[], month: string): AiMonth => {
  const r = rows.find((x) => x.m === month);
  return { month, requests: num(r?.requests), tokens: num(r?.tokens), failures: num(r?.failures), costUsd: usd(r?.cost) };
};

export async function loadPlatformPulse(db: Sql): Promise<PlatformPulse> {
  const today = indiaDate();
  const month = today.slice(0, 7);
  const first = `${shiftMonth(month, -5)}-01`;
  const q = (sql: string, params: unknown[] = []) => db.query(sql, params).then((r) => r.rows as Row[]);

  const [jobNow, jobWeek, nightly, emailJobs, needsFounder, comms, overLimit, providers, aiModels, aiFeatures, aiDaily, aiMonths, profilesToday, evalRow, qcRow, payments, webhooks, tickets, schoolsStudents, usage, usageWeeks] = await Promise.all([
    q(`select count(*) filter (where status = 'pending' and attempts = 0)::int as queued, count(*) filter (where status = 'running')::int as running,
              count(*) filter (where status = 'pending' and attempts > 0)::int as retrying, count(*) filter (where status = 'dead')::int as dead,
              extract(epoch from now() - min(next_run_at) filter (where status = 'pending' and next_run_at <= now()))::float8 as oldest
         from jobs`),
    q(`select type, count(*) filter (where status = 'succeeded')::int as ran, count(*) filter (where status = 'dead')::int as failed, count(*) filter (where status = 'pending' and attempts > 0)::int as retrying
         from jobs where created_at > now() - interval '7 days' group by type order by count(*) desc, type limit 40`),
    q(`select type, (max(completed_at) filter (where status = 'succeeded') at time zone 'Asia/Kolkata')::date::text as last_day, count(*) filter (where status = 'dead' and created_at > now() - interval '7 days')::int as dead_week
         from jobs where type like '%.nightly' or type = 'auditor.weekly' group by type order by type`),
    q(`select type, last_error from jobs where type = any($1::text[]) and (status = 'dead' or (status = 'pending' and attempts > 0)) and updated_at > now() - interval '7 days' limit 500`, [EMAIL_JOBS]),
    q(`select count(*)::int as n from staff_invitations i join schools s on s.school_id = i.school_id where i.status = 'needs_founder' and not s.is_test_fixture`),
    q(`select l.channel::text as channel, coalesce(l.billing_category, 'other') as category,
              count(*)::int as total, count(*) filter (where l.status::text in ('delivered', 'read'))::int as delivered, count(*) filter (where l.status::text = 'sent')::int as sent,
              count(*) filter (where l.status::text in ('failed', 'uncertain'))::int as failed, count(*) filter (where left(l.status::text, 8) = 'blocked_')::int as held,
              count(*) filter (where l.status::text = 'queued')::int as queued, count(*) filter (where l.status::text in ('blocked_pilot', 'blocked_budget', 'blocked_no_template'))::int as held_for_us
         from communication_log l join schools s on s.school_id = l.school_id
        where not s.is_test_fixture and l.created_at > now() - interval '7 days' group by 1, 2 order by 1, 2`),
    q(`select count(distinct l.school_id)::int as n from communication_log l join schools s on s.school_id = l.school_id
        where not s.is_test_fixture and l.status::text = 'blocked_budget' and (l.created_at at time zone 'Asia/Kolkata')::date >= date_trunc('month', $1::date)::date`, [today]),
    q(`select provider_id, count(*)::int as models, count(*) filter (where state = 'open')::int as open, count(*) filter (where state = 'half_open')::int as half, count(*) filter (where last_probe_ok = false)::int as probe_failed
         from control.ai_provider_health group by provider_id order by provider_id`),
    q(`select provider_id || ' / ' || model as id, count(*)::int as requests, coalesce(sum(tokens_in + tokens_out), 0)::float8 as tokens, count(*) filter (where outcome <> 'ok')::int as failures, sum(cost_usd)::float8 as cost
         from control.ai_usage_ledger where day > $1::date - ${AI_DAYS} group by 1 order by 2 desc, 1 limit 12`, [today]),
    q(`select profile_id as id, count(*)::int as requests, coalesce(sum(tokens_in + tokens_out), 0)::float8 as tokens, count(*) filter (where outcome <> 'ok')::int as failures, sum(cost_usd)::float8 as cost
         from control.ai_usage_ledger where day > $1::date - ${AI_DAYS} group by 1 order by 2 desc, 1 limit 12`, [today]),
    q(`select day::text as day, count(*)::int as requests, count(*) filter (where outcome <> 'ok')::int as failures
         from control.ai_usage_ledger where day > $1::date - ${AI_DAYS} group by day order by day`, [today]),
    q(`select to_char(day, 'YYYY-MM') as m, count(*)::int as requests, coalesce(sum(tokens_in + tokens_out), 0)::float8 as tokens, count(*) filter (where outcome <> 'ok')::int as failures, sum(cost_usd)::float8 as cost
         from control.ai_usage_ledger where day >= $1::date group by 1 order by 1`, [first]),
    q(`select profile_id, sum(requests) filter (where day = $1::date)::int as requests_today, sum(failures) filter (where day = $1::date)::int as failures_today,
              sum(cap_refusals) filter (where day = $1::date)::int as cap_today
         from control.ai_usage where day = $1::date group by profile_id`, [today]),
    q(`select count(*) filter (where check_passed)::int as passed, count(*)::int as total from control.ai_eval_results where check_passed is not null and created_at > now() - interval '30 days'`),
    q(`select count(*) filter (where ok)::int as passed, count(*)::int as total from control.ai_qc_results where day > $1::date - ${AI_DAYS}`, [today]),
    q(`select count(*)::int as events, count(*) filter (where kind in ('failed', 'unreadable') or outcome in ('refused', 'not_applied'))::int as failed from payment_events where received_at > now() - interval '7 days'`),
    q(`select count(*)::int as received, count(*) filter (where signature_ok = false)::int as refused, count(*) filter (where processed_at is null and signature_ok is not false and created_at < now() - interval '1 hour')::int as unprocessed
         from webhook_events where created_at > now() - interval '7 days'`),
    q(`select count(*) filter (where status = 'open')::int as open, count(*) filter (where status = 'in_progress')::int as in_progress,
              floor(extract(epoch from now() - min(created_at) filter (where status = 'open')) / 86400)::int as oldest
         from support_tickets where ${LIVE}`),
    q(`select (select count(*)::int from schools where not is_test_fixture) as schools, (select count(*)::int from students st join schools s on s.school_id = st.school_id where not s.is_test_fixture and st.status = 'active') as students`),
    q(`select day, role, grouping(role)::int as is_total, count(distinct who)::int as accounts
         from (select (occurred_at at time zone 'Asia/Kolkata')::date::text as day, actor_role::text as role, actor_user_id as who
                 from audit_log where occurred_at >= ($1::date - ${USAGE_DAYS - 1})::timestamp at time zone 'Asia/Kolkata' and actor_user_id is not null and ${LIVE}) a
        group by grouping sets ((day, role), (day)) order by day, role`, [today]),
    q(`select count(distinct actor_user_id) filter (where (occurred_at at time zone 'Asia/Kolkata')::date > $1::date - ${WEEK_DAYS})::int as now,
              count(distinct actor_user_id) filter (where (occurred_at at time zone 'Asia/Kolkata')::date <= $1::date - ${WEEK_DAYS} and (occurred_at at time zone 'Asia/Kolkata')::date > $1::date - ${2 * WEEK_DAYS})::int as prev
         from audit_log where occurred_at >= ($1::date - ${2 * WEEK_DAYS - 1})::timestamp at time zone 'Asia/Kolkata' and actor_user_id is not null and ${LIVE}`, [today]),
  ]);
  const history = await loadHistory(db, month, 6);

  // Jobs
  const j = jobNow[0] ?? {};
  const jobs: JobsPulse = {
    queued: num(j.queued),
    running: num(j.running),
    retrying: num(j.retrying),
    dead: num(j.dead),
    oldestQueuedSeconds: numOrNull(j.oldest) === null ? null : Math.max(0, Math.floor(num(j.oldest))),
    week: jobWeek.map((r) => ({ type: String(r.type), ran: num(r.ran), failed: num(r.failed), retrying: num(r.retrying), failureShare: sharePct(num(r.failed), num(r.ran) + num(r.failed)) })),
    nightly: nightly.map((r) => ({ type: String(r.type), lastRanDay: r.last_day ? String(r.last_day) : null, deadWeek: num(r.dead_week) })),
  };

  // Email: failed jobs by plain cause, invitations waiting on the founder, and email messages sent.
  const reasons = new Map<string, number>();
  for (const r of emailJobs) {
    const reason = failureReason(String(r.type), r.last_error as string | null) ?? 'unknown';
    reasons.set(reason, (reasons.get(reason) ?? 0) + 1);
  }
  const email: EmailPulse = {
    failedJobs: emailJobs.length,
    byReason: [...reasons].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason)),
    needsFounder: num(needsFounder[0]?.n),
    sent7d: comms.filter((r) => r.channel === 'email').reduce((a, r) => a + num(r.total) - num(r.held), 0),
  };

  // Messages, by channel and by category.
  const channelIds: ChannelId[] = ['whatsapp', 'sms', 'email'];
  const channels: ChannelPulse[] = channelIds.map((channel) => {
    const rs = comms.filter((r) => r.channel === channel);
    const sum = (k: string) => rs.reduce((a, r) => a + num(r[k]), 0);
    const delivered = sum('delivered');
    const failed = sum('failed');
    // The delivery share is of messages that left us: delivered or read, out of those and the ones that failed or are still only sent.
    const attempted = delivered + failed + sum('sent');
    return { channel, attempted, delivered, failed, held: sum('held'), queued: sum('queued'), deliveryShare: sharePct(delivered, attempted) };
  });
  const messages: MessagesPulse = {
    channels,
    byCategory: comms.map((r) => ({ channel: String(r.channel), category: String(r.category), total: num(r.total), delivered: num(r.delivered), failed: num(r.failed), held: num(r.held) })),
    heldForUs: comms.reduce((a, r) => a + num(r.held_for_us), 0),
    overLimitSchools: num(overLimit[0]?.n),
  };

  // AI
  const alertProfiles: ProfileHealth[] = profilesToday.map((r) => ({ profileId: String(r.profile_id), requestsToday: num(r.requests_today), failuresToday: num(r.failures_today), capRefusalsToday: num(r.cap_today), requestsMonth: 0, tokensMonth: 0 }));
  const alerts = alertsOf({ profiles: alertProfiles, failedKeys: [], video: { used: 0, limit: 0 } }, await thresholds(db)).filter((a) => a.kind === 'ai_failures');
  const score = (r: Row | undefined) => (r && num(r.total) > 0 ? { passed: num(r.passed), total: num(r.total), share: Math.round((100 * num(r.passed)) / num(r.total)) } : null);
  const ai: AiPulse = {
    providers: providers.map((r) => ({ providerId: String(r.provider_id), models: num(r.models), openModels: num(r.open), state: providerState({ open: num(r.open), half: num(r.half), probeFailed: num(r.probe_failed) }) })),
    byModel: usageRows(aiModels, 'id'),
    byFeature: usageRows(aiFeatures, 'id'),
    daily: aiDaily.map((r) => ({ day: String(r.day), requests: num(r.requests), failures: num(r.failures) })),
    thisMonth: monthOf(aiMonths, month),
    lastMonth: monthOf(aiMonths, shiftMonth(month, -1)),
    alerts,
    eval: score(evalRow[0]),
    qc: score(qcRow[0]),
  };

  // Costs: what the database records, six months to this one.
  const schoolsNow = num(schoolsStudents[0]?.schools);
  const messagingPaise = history.months.map((_, i) => {
    const total = history.schools.reduce((a, s) => a + (s.spentPaise[i] ?? 0), 0);
    return total > 0 ? total : null;
  });
  const costs: CostsPulse = {
    months: history.months,
    aiUsd: history.months.map((m) => monthOf(aiMonths, m).costUsd),
    messagingPaise,
    liveSchools: schoolsNow,
    activeStudents: num(schoolsStudents[0]?.students),
  };

  // Usage: accounts that did something in a live school (the audit trail), per India day and role.
  const dayRows = usage.filter((r) => num(r.is_total) === 1);
  const roleNames = [...new Set(usage.filter((r) => num(r.is_total) === 0).map((r) => String(r.role ?? 'unknown')))].sort();
  const uw = usageWeeks[0];
  const usagePulse: UsagePulse = {
    daily: dayRows.map((r) => ({ day: String(r.day), accounts: num(r.accounts) })),
    byRole: roleNames.map((role) => ({ role, days: usage.filter((r) => num(r.is_total) === 0 && String(r.role ?? 'unknown') === role).map((r) => ({ day: String(r.day), accounts: num(r.accounts) })) })),
    weekNow: dayRows.length > 0 && uw ? num(uw.now) : null,
    weekPrev: dayRows.length > 0 && uw ? num(uw.prev) : null,
  };

  return {
    month,
    jobs,
    email,
    messages,
    ai,
    costs,
    payments: { events7d: num(payments[0]?.events), failed7d: num(payments[0]?.failed) },
    webhooks: { received7d: num(webhooks[0]?.received), refused7d: num(webhooks[0]?.refused), unprocessed: num(webhooks[0]?.unprocessed) },
    tickets: { open: num(tickets[0]?.open), inProgress: num(tickets[0]?.in_progress), oldestOpenDays: numOrNull(tickets[0]?.oldest) },
    usage: usagePulse,
  };
}
