import type { Sql } from '@/lib/jobs/types';

// The numbers on top of Control → Support (the console, C576): the tickets in each status, and how long the oldest open
// one has waited. Counts only, read inside the platform transaction (support_tickets, which the queue already lists).
export type TicketCounts = { open: number; inProgress: number; waiting: number; resolved: number; oldestOpenDays: number | null };

export async function ticketCounts(db: Sql): Promise<TicketCounts> {
  const { rows } = await db.query(
    `select count(*) filter (where status = 'open')::int as open,
            count(*) filter (where status = 'in_progress')::int as in_progress,
            count(*) filter (where status = 'waiting_on_school')::int as waiting,
            count(*) filter (where status = 'resolved')::int as resolved,
            floor(extract(epoch from now() - min(created_at) filter (where status = 'open')) / 86400)::int as oldest_open_days
       from support_tickets`
  );
  const r = rows[0] ?? {};
  return {
    open: Number(r.open ?? 0),
    inProgress: Number(r.in_progress ?? 0),
    waiting: Number(r.waiting ?? 0),
    resolved: Number(r.resolved ?? 0),
    oldestOpenDays: r.oldest_open_days === null || r.oldest_open_days === undefined ? null : Math.max(0, Number(r.oldest_open_days)),
  };
}
