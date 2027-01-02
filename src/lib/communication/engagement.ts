import type { InsightsSql } from '@/lib/insights/types';
import { classOrderSql } from '@/lib/classes/class-order';
import { classLabel } from '@/lib/frameworks/class-label';

// What the Parent engagement pages say at their top and in the Insights tab (C578 school f). Every figure is
// counted from the school's own rows in the reader's own tenant transaction (row level security decides what a
// teacher sees; every query still names the school). A figure with nothing behind it is null: the screen says
// "No data yet", never a made-up zero.

const n = (v: unknown) => Number(v ?? 0);

export type CommunicationStrip = {
  unanswered: number; // conversations whose last word is the parent's, older than 24 hours
  failedOrHeld: number | null; // WhatsApp messages written in the last 7 days that failed or were held back
  read: number | null; // of the messages delivered or read in the last 7 days, how many were read
  reached: number | null; // delivered or read in the last 7 days
};

export async function communicationStrip(db: InsightsSql, schoolId: string, office: boolean): Promise<CommunicationStrip> {
  const un = await db.query(
    `select count(*)::int as c from message_threads where school_id = $1 and last_inbound_at < now() - interval '24 hours' and (last_outbound_at is null or last_outbound_at < last_inbound_at)`,
    [schoolId]
  );
  const out: CommunicationStrip = { unanswered: n(un.rows[0]?.c), failedOrHeld: null, read: null, reached: null };
  if (!office) return out;
  const { rows } = await db.query(
    `select count(*) filter (where status::text = 'failed' or status::text like 'blocked_%')::int as bad,
            count(*) filter (where status::text in ('delivered', 'read'))::int as reached,
            count(*) filter (where status::text = 'read')::int as "read",
            count(*)::int as total
       from communication_log where school_id = $1 and created_at > now() - interval '7 days'`,
    [schoolId]
  );
  const r = rows[0] ?? {};
  if (n(r.total) > 0) out.failedOrHeld = n(r.bad);
  if (n(r.reached) > 0) {
    out.reached = n(r.reached);
    out.read = n(r.read);
  }
  return out;
}

// ---- Insights (the office) ----------------------------------------------------------------------------------------

export type ReplyTime = { answered: number; waiting: number; medianMinutes: number | null };
export type ClassShare = { className: string; of: number; part: number };
export type CommunicationInsights = { replyTime: ReplyTime | null; noRead: ClassShare[]; pulse: ClassShare[]; failed: number };

const label = (name: unknown, section: unknown) => classLabel(name as string, (section as string | null) ?? null) ?? String(name);

// How long the school takes to answer a parent: from each message a parent wrote in the last 30 days to the first
// free-text reply a person sent in that conversation after it. A message with no reply yet is counted as waiting.
async function replyTime(db: InsightsSql, schoolId: string): Promise<ReplyTime | null> {
  const { rows } = await db.query(
    `select count(*) filter (where x.replied_at is not null)::int as answered, count(*) filter (where x.replied_at is null)::int as waiting,
            percentile_cont(0.5) within group (order by extract(epoch from (x.replied_at - x.received_at)) / 60) as median
       from (select i.received_at,
                    (select min(l.created_at) from communication_log l where l.school_id = i.school_id and l.thread_id = i.thread_id and l.body is not null and l.sent_by is not null and l.created_at > i.received_at) as replied_at
               from inbound_messages i
              where i.school_id = $1 and i.thread_id is not null and not i.is_stop and i.received_at > now() - interval '30 days') x`,
    [schoolId]
  );
  const r = rows[0] ?? {};
  const answered = n(r.answered);
  const waiting = n(r.waiting);
  if (answered + waiting === 0) return null;
  return { answered, waiting, medianMinutes: answered > 0 && r.median !== null && r.median !== undefined ? Math.round(Number(r.median)) : null };
}

// Guardians who were sent a WhatsApp message in the last 30 days and read none of them, class by class (a guardian
// with children in two classes is counted in both).
async function noRead(db: InsightsSql, schoolId: string): Promise<ClassShare[]> {
  const { rows } = await db.query(
    `select c.name, c.section, count(distinct m.parent_id)::int as sent_to,
            count(distinct m.parent_id) filter (where not exists (select 1 from communication_log l where l.school_id = m.school_id and l.parent_id = m.parent_id and l.status::text = 'read' and l.created_at > now() - interval '30 days'))::int as read_none
       from parent_student_map m
       join students st on st.school_id = m.school_id and st.student_id = m.student_id and st.status = 'active'
       join classes c on c.school_id = st.school_id and c.class_id = st.class_id
      where m.school_id = $1
        and exists (select 1 from communication_log l where l.school_id = m.school_id and l.parent_id = m.parent_id and l.created_at > now() - interval '30 days' and l.status::text not in ('queued', 'failed', 'withdrawn') and l.status::text not like 'blocked_%')
      group by c.class_id, c.name, c.section
      order by ${classOrderSql('c')}, c.class_id`,
    [schoolId]
  );
  return rows.map((r) => ({ className: label(r.name, r.section), of: n(r.sent_to), part: n(r.read_none) }));
}

// Of the children whose parents were delivered a Daily Pulse message in the last 30 days, those whose parent
// answered one, class by class.
async function pulseReplies(db: InsightsSql, schoolId: string): Promise<ClassShare[]> {
  const { rows } = await db.query(
    `select c.name, c.section, count(distinct l.student_id)::int as reached,
            count(distinct l.student_id) filter (where exists (select 1 from pulse_response_log r where r.school_id = l.school_id and r.student_id = l.student_id and r.responded_at > now() - interval '30 days'))::int as replied
       from communication_log l
       join students st on st.school_id = l.school_id and st.student_id = l.student_id
       join classes c on c.school_id = st.school_id and c.class_id = st.class_id
      where l.school_id = $1 and l.purpose = 'daily_pulse' and l.status::text in ('delivered', 'read') and l.created_at > now() - interval '30 days'
      group by c.class_id, c.name, c.section
      order by ${classOrderSql('c')}, c.class_id`,
    [schoolId]
  );
  return rows.map((r) => ({ className: label(r.name, r.section), of: n(r.reached), part: n(r.replied) }));
}

// Each read behind its own savepoint: one that cannot be read is left out and counted, never drawn as a zero.
export async function communicationInsights(db: InsightsSql, schoolId: string): Promise<CommunicationInsights> {
  const out: CommunicationInsights = { replyTime: null, noRead: [], pulse: [], failed: 0 };
  const run = async <T>(name: string, read: () => Promise<T>, put: (v: T) => void) => {
    await db.query(`savepoint ${name}`);
    try {
      put(await read());
      await db.query(`release savepoint ${name}`);
    } catch {
      await db.query(`rollback to savepoint ${name}`);
      out.failed += 1;
    }
  };
  await run('c578f_reply', () => replyTime(db, schoolId), (v) => (out.replyTime = v));
  await run('c578f_noread', () => noRead(db, schoolId), (v) => (out.noRead = v));
  await run('c578f_pulse', () => pulseReplies(db, schoolId), (v) => (out.pulse = v));
  return out;
}

// ---- Daily Pulse ----------------------------------------------------------------------------------------------------

export type PulseStrip = { toSend: number; sentToday: number; open: number; replies: number | null; sentWeek: number };

// Today's messages still to send (draft or ready), those sent today, the follow-ups open, and what parents
// answered the messages sent in the last 7 days (null when none were sent).
export async function pulseStrip(db: InsightsSql, schoolId: string, today: string, weekFrom: string): Promise<PulseStrip> {
  const m = (
    await db.query(
      `select count(*) filter (where status in ('draft', 'ready') and sent_on = $2::date)::int as to_send, count(*) filter (where status = 'sent' and sent_on = $2::date)::int as sent_today,
              count(*) filter (where status = 'sent' and sent_on between $3::date and $2::date)::int as sent_week
         from pulse_messages where school_id = $1`,
      [schoolId, today, weekFrom]
    )
  ).rows[0] ?? {};
  const f = (await db.query(`select count(*)::int as c from pulse_followups where school_id = $1 and status = 'open'`, [schoolId])).rows[0];
  const r = (
    await db.query(
      `select count(*)::int as c from pulse_response_log r join pulse_messages p on p.school_id = r.school_id and p.pulse_id = r.pulse_id where r.school_id = $1 and p.status = 'sent' and p.sent_on between $3::date and $2::date`,
      [schoolId, today, weekFrom]
    )
  ).rows[0];
  return { toSend: n(m.to_send), sentToday: n(m.sent_today), open: n(f?.c), replies: n(m.sent_week) > 0 ? n(r?.c) : null, sentWeek: n(m.sent_week) };
}
