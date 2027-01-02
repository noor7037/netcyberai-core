import { entriesWithPaidSql, feeIsOverdueSql } from '@/lib/fees/overdue';
import type { Sql } from '@/lib/jobs/types';
import { LOW_ATTENDANCE, type SchoolInsight } from '@/lib/control/insights';

// Patterns in learning, schools and people for the Control dashboard (C577), read from the records Control may see
// (never marks, exams or the Early Warning flags, C209). Live schools only (C132); children, parents and teachers are
// counted, never named, and a group of fewer than MIN_GROUP people is hidden ("too few to show"). A figure with nothing
// to compute it from is null, so the screen says "No data yet", never a made-up 0. Days are India's.

const LIVE = `school_id in (select school_id from schools where not is_test_fixture)`;
const TODAY = `(now() at time zone 'Asia/Kolkata')::date`;
const PRESENT = `status in ('present','late')`;
const MIN_MARKS = 5;

// A group smaller than this is not shown (people can be picked out of it).
export const MIN_GROUP = 5;
// A class needs this many marks in the week to be judged against its own normal, and each normal week this many.
export const DROP_MIN_MARKS = 20;
export const NORMAL_MIN_MARKS = 10;
export const DROP_POINTS = 10;
export const DROP_Z = -2;
// The scatter's lines: a class under both is where to act.
export const ATT_LINE = 80;
export const HW_LINE = 60;
// Fewer live schools than this and "the median school" says nothing.
export const MIN_PEERS = 3;

const num = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v));
const pct1 = (v: unknown): number | null => (v === null || v === undefined ? null : Math.round(Number(v) * 10) / 10);
const pct = (v: unknown): number | null => (v === null || v === undefined ? null : Math.round(Number(v)));

// A count of people that is hidden (null) when it is between 1 and MIN_GROUP - 1. Zero is a real zero.
export function maskSmall(n: number): number | null {
  return n > 0 && n < MIN_GROUP ? null : n;
}

// A whole spread of people: when everyone together is fewer than MIN_GROUP every part is hidden, else small parts are.
export function maskParts(parts: readonly number[]): (number | null)[] {
  const total = parts.reduce((a, b) => a + b, 0);
  return total > 0 && total < MIN_GROUP ? parts.map((p) => (p > 0 ? null : 0)) : parts.map(maskSmall);
}

export function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

// The band of a child's attendance share: 0 under 50, 1 from 50 to 75, 2 from 75 to 90, 3 for 90 and over.
export function attendanceBand(rate: number): 0 | 1 | 2 | 3 {
  return rate < 50 ? 0 : rate < LOW_ATTENDANCE ? 1 : rate < 90 ? 2 : 3;
}

// ---- Unusual drops: a class this week against its own normal -------------------------------------------------------
export type ClassWeek = { rate: number | null; marks: number };
export type DropRow = { classId: string; schoolId: string; school: string; className: string; children: number; weeks: ClassWeek[] }; // weeks[0] = this week, then 1..6 weeks ago
export type ClassDrop = { classId: string; schoolId: string; school: string; className: string; children: number; current: number; usual: number; drop: number; z: number | null; marks: number };

// A class is flagged when this week is 10 points or more under its own usual, or two standard deviations under it
// (and at least 5 points). Needs enough marks this week and at least 3 normal weeks with enough marks.
export function findUnusualDrops(rows: readonly DropRow[]): ClassDrop[] {
  const out: ClassDrop[] = [];
  for (const r of rows) {
    if (r.children < MIN_GROUP) continue;
    const now = r.weeks[0];
    if (!now || now.rate === null || now.marks < DROP_MIN_MARKS) continue;
    const normal = r.weeks.slice(1).filter((w): w is { rate: number; marks: number } => w.rate !== null && w.marks >= NORMAL_MIN_MARKS).map((w) => w.rate);
    if (normal.length < 3) continue;
    const mean = normal.reduce((a, b) => a + b, 0) / normal.length;
    const sd = Math.sqrt(normal.reduce((a, b) => a + (b - mean) ** 2, 0) / (normal.length - 1));
    const drop = mean - now.rate;
    const z = sd > 0 ? (now.rate - mean) / sd : null;
    if (drop >= DROP_POINTS || (z !== null && z <= DROP_Z && drop >= 5)) {
      out.push({ classId: r.classId, schoolId: r.schoolId, school: r.school, className: r.className, children: r.children, current: Math.round(now.rate), usual: Math.round(mean), drop: Math.round(drop), z: z === null ? null : Math.round(z * 10) / 10, marks: now.marks });
    }
  }
  return out.sort((a, b) => b.drop - a.drop);
}

// ---- Peer comparison -----------------------------------------------------------------------------------------------
export const PEER_METRICS = ['attendance', 'homework', 'fees', 'lessons'] as const;
export type PeerMetric = (typeof PEER_METRICS)[number];
export type PeerSchool = { schoolId: string; name: string; value: number | null; gap: number | null };
export type PeerRow = { metric: PeerMetric; median: number | null; best: PeerSchool | null; weakest: PeerSchool | null; schools: PeerSchool[] };

type PeerInput = Pick<SchoolInsight, 'schoolId' | 'name' | 'attendance' | 'homework' | 'feesCollected' | 'lessons' | 'teachers'>;

// Each school against the median of the live schools. Lessons are compared per teacher (a big school logs more lessons
// only because it has more teachers). With fewer than MIN_PEERS schools holding a figure there is no median.
export function peerComparison(schools: readonly PeerInput[]): PeerRow[] {
  const read = (s: PeerInput, m: PeerMetric): number | null =>
    m === 'attendance' ? s.attendance : m === 'homework' ? s.homework : m === 'fees' ? s.feesCollected : s.teachers > 0 ? Math.round((s.lessons / s.teachers) * 10) / 10 : null;
  return PEER_METRICS.map((metric) => {
    const values = schools.map((s) => ({ s, v: read(s, metric) }));
    const have = values.filter((x): x is { s: PeerInput; v: number } => x.v !== null);
    const med = have.length >= MIN_PEERS ? median(have.map((x) => x.v)) : null;
    const rows: PeerSchool[] = values.map(({ s, v }) => ({ schoolId: s.schoolId, name: s.name, value: v, gap: v !== null && med !== null ? Math.round((v - med) * 10) / 10 : null }));
    const ranked = rows.filter((r) => r.value !== null).sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
    const best = med !== null ? ranked[0] ?? null : null;
    const weakest = med !== null && ranked.length > 1 ? ranked[ranked.length - 1] : null;
    return { metric, median: med, best, weakest, schools: rows };
  });
}

// ---- Months ---------------------------------------------------------------------------------------------------------
// The last n India calendar months, oldest first, as 'YYYY-MM'.
export function lastMonths(now: Date, n: number): string[] {
  const ist = new Date(now.getTime() + 5.5 * 3600_000);
  let y = ist.getUTCFullYear();
  let m = ist.getUTCMonth();
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    out.unshift(`${y}-${String(m + 1).padStart(2, '0')}`);
    m -= 1;
    if (m < 0) {
      m = 11;
      y -= 1;
    }
  }
  return out;
}

// ---- The data -------------------------------------------------------------------------------------------------------
export type Weekday = { day: number; rate: number | null; marks: number }; // day 1 = Monday .. 6 = Saturday
export type SubjectHomework = { key: string; name: string; share: number | null; checked: number; set: number };
export type SubjectPace = { key: string; name: string; planned: number; taught: number; delayedShare: number | null; logged: number };
export type TeacherSchool = { schoolId: string; name: string; total: number | null; active: number | null; lessonsNow: number; lessonsBefore: number };

export type LearningPatterns = {
  weekdays: Weekday[];
  bands: { counts: (number | null)[]; total: number }; // children by 30-day attendance band, under 50 / 50-75 / 75-90 / 90+
  chronic: { low: number | null; assessed: number }[]; // children under LOW_ATTENDANCE in the week, last 8 weeks, oldest first
  drops: ClassDrop[];
  subjects: SubjectHomework[];
  homeworkSet: { perClassWeek: number | null; classes: number };
  pace: SubjectPace[];
  feesAge: { amountMinor: number; children: number | null }[]; // overdue by days past due: 0-30, 31-60, 61-90, 90+
  growth: { month: string; added: number }[]; // active students added per month, last 6
  teachers: { schools: TeacherSchool[]; perTeacher: (number | null)[]; teacherTotal: number; activeTotal: number; sameDay: { same: number; total: number } };
  parents: {
    children: number;
    consentGiven: number;
    consentWithdrawn: number;
    parentsTotal: number;
    reached: number | null;
    delivered: number;
    ptmBooked: number;
    ptmAttended: number;
    ptmMarked: number;
    ratings: (number | null)[]; // 1..5 stars, counts of ratings, last 90 days
    ratingsTotal: number;
    eventYes: number | null;
    eventNo: number | null;
    pulseSent: number;
    pulseResponses: number | null;
  };
  support: {
    complaints: { source: string; open: number | null; closed: number | null }[];
    complaintsOpen: number | null; // all open complaints, hidden when fewer than MIN_GROUP
    complaintsLate: number;
    complaintsOpenDays: number | null; // median age of the open ones
    complaintsCloseDays: number | null; // median days to close, closed ones
    tickets: { category: string; total: number; open: number }[];
    ticketReplyHours: number | null; // median time to the first answer from us, last 90 days
    ticketsOpen: number;
  };
};

const SUBJECT_JOIN = `join schools sc on sc.school_id = sub.school_id and not sc.is_test_fixture`;
// One row per teacher with the lessons logged in the last 14 days, the 28 before, and whether they marked attendance.
const TEACHER_ROWS = `(select t.school_id, t.teacher_id,
    (select count(*) from syllabus_progress sp where sp.teacher_id = t.teacher_id and sp.date > ${TODAY} - 14) as l14,
    (select count(*) from syllabus_progress sp where sp.teacher_id = t.teacher_id and sp.date <= ${TODAY} - 14 and sp.date > ${TODAY} - 42) as lprev,
    exists (select 1 from attendance a where a.marked_by = t.user_id and a.date > ${TODAY} - 14) as marked
  from teachers t where t.${LIVE}) x`;

export async function loadLearningPatterns(db: Sql): Promise<LearningPatterns> {
  const [wk, bands, chronic, drops, hwSub, hwSet, pace, feesAge, growth, tSchools, tBands, sameDay, consent, reach, ptm, ratings, events, pulse, complaints, complaintAge, tickets, replyTime] = await Promise.all([
    db.query(
      `select extract(isodow from date)::int as d, count(*) as marks, round(100.0 * count(*) filter (where ${PRESENT}) / nullif(count(*), 0), 1) as rate
       from attendance where ${LIVE} and date > ${TODAY} - 56 group by 1`
    ),
    db.query(
      `select count(*) filter (where rate < 50) as b0, count(*) filter (where rate >= 50 and rate < ${LOW_ATTENDANCE}) as b1,
              count(*) filter (where rate >= ${LOW_ATTENDANCE} and rate < 90) as b2, count(*) filter (where rate >= 90) as b3
       from (select a.student_id, 100.0 * count(*) filter (where a.${PRESENT}) / count(*) as rate
             from attendance a join students st on st.student_id = a.student_id and st.status = 'active'
             where a.${LIVE} and a.date > ${TODAY} - 30 group by a.student_id having count(*) >= ${MIN_MARKS}) x`
    ),
    db.query(
      `select w, count(*) filter (where rate < ${LOW_ATTENDANCE}) as low, count(*) as assessed
       from (select (${TODAY} - a.date) / 7 as w, a.student_id, 100.0 * count(*) filter (where a.${PRESENT}) / count(*) as rate
             from attendance a join students st on st.student_id = a.student_id and st.status = 'active'
             where a.${LIVE} and a.date > ${TODAY} - 56 group by 1, 2 having count(*) >= 3) x group by w`
    ),
    db.query(
      `select c.class_id, s.school_id, s.name as school, c.name as class_name, (${TODAY} - a.date) / 7 as w, count(*) as marks,
              100.0 * count(*) filter (where a.${PRESENT}) / count(*) as rate,
              (select count(*) from students st where st.class_id = c.class_id and st.status = 'active') as children
       from attendance a join classes c on c.class_id = a.class_id join schools s on s.school_id = a.school_id
       where not s.is_test_fixture and a.date > ${TODAY} - 49 group by c.class_id, s.school_id, s.name, c.name, w`
    ),
    db.query(
      `select lower(sub.name) as k, min(sub.name) as name, count(*) as checked, count(*) filter (where hs.done) as done, count(distinct hs.student_id) as children
       from homework_status hs join homework_targets ht on ht.target_id = hs.target_id join homework h on h.homework_id = ht.homework_id
            join subjects sub on sub.subject_id = h.subject_id ${SUBJECT_JOIN}
       where hs.checked_at > now() - interval '30 days' group by 1`
    ),
    db.query(
      `select lower(sub.name) as k, min(sub.name) as name, count(*) as n, count(distinct ht.class_id) as classes
       from homework_targets ht join homework h on h.homework_id = ht.homework_id join subjects sub on sub.subject_id = h.subject_id ${SUBJECT_JOIN}
       where ht.assigned_at > now() - interval '28 days' group by 1`
    ),
    db.query(
      `select k.k, k.name,
              (select count(*) from syllabus_units u join subjects us on us.subject_id = u.subject_id join schools usc on usc.school_id = u.school_id and not usc.is_test_fixture where lower(us.name) = k.k) as planned,
              (select count(distinct (sp.class_id, sp.subject_id, lower(sp.topic))) from syllabus_progress sp join subjects ps on ps.subject_id = sp.subject_id join schools psc on psc.school_id = sp.school_id and not psc.is_test_fixture
                 where lower(ps.name) = k.k and sp.status in ('taught','partial')) as taught,
              (select count(*) from syllabus_progress sp join subjects ps on ps.subject_id = sp.subject_id join schools psc on psc.school_id = sp.school_id and not psc.is_test_fixture
                 where lower(ps.name) = k.k and sp.status <> 'not_taught' and sp.date > ${TODAY} - 30) as logged,
              (select count(*) from syllabus_progress sp join subjects ps on ps.subject_id = sp.subject_id join schools psc on psc.school_id = sp.school_id and not psc.is_test_fixture
                 where lower(ps.name) = k.k and sp.status = 'delayed' and sp.date > ${TODAY} - 30) as delayed
       from (select lower(sub.name) as k, min(sub.name) as name from subjects sub ${SUBJECT_JOIN} group by 1) k`
    ),
    db.query(
      `select case when d <= 30 then 0 when d <= 60 then 1 when d <= 90 then 2 else 3 end as b, sum(owed) as amount, count(distinct student_id) as children
       from (select x.amount_minor - x.paid as owed, x.student_id, greatest(${TODAY} - x.due_date, 0) as d
               from (${entriesWithPaidSql(`where l.${LIVE}`)}) x where ${feeIsOverdueSql('x.')} and x.amount_minor > x.paid) o group by 1`
    ),
    db.query(
      `select to_char(created_at at time zone 'Asia/Kolkata', 'YYYY-MM') as m, count(*) as n from students
       where ${LIVE} and status = 'active' and created_at > now() - interval '7 months' group by 1`
    ),
    db.query(
      `select s.school_id, s.name, count(*) as total, count(*) filter (where x.l14 > 0 or x.marked) as active,
              coalesce(sum(x.l14), 0) as lessons_now, coalesce(sum(x.lprev), 0) as lessons_before
       from schools s join ${TEACHER_ROWS} on x.school_id = s.school_id where not s.is_test_fixture group by s.school_id, s.name order by s.name`
    ),
    db.query(
      `select count(*) filter (where l14 = 0) as b0, count(*) filter (where l14 between 1 and 2) as b1, count(*) filter (where l14 between 3 and 5) as b2, count(*) filter (where l14 > 5) as b3
       from ${TEACHER_ROWS}`
    ),
    db.query(
      `select count(*) filter (where (created_at at time zone 'Asia/Kolkata')::date = date) as same, count(*) as total
       from attendance where ${LIVE} and date > ${TODAY} - 30 and capture_method = 'manual'`
    ),
    db.query(
      `select count(*) filter (where granted) as given, count(*) filter (where not granted) as withdrawn,
              (select count(*) from students where ${LIVE} and status in ('active','pending_consent')) as children
       from (select distinct on (student_id) student_id, granted from consent_ledger where ${LIVE} order by student_id, created_at desc) x`
    ),
    db.query(
      `select count(distinct to_phone) filter (where status in ('delivered','read')) as reached, count(*) filter (where status in ('delivered','read')) as delivered,
              (select count(*) from parents where ${LIVE}) as parents
       from communication_log where ${LIVE} and created_at > now() - interval '30 days'`
    ),
    db.query(
      `select count(*) as booked, count(*) filter (where attended) as attended, count(*) filter (where attended is not null) as marked
       from ptm_bookings where ${LIVE} and created_at > now() - interval '90 days'`
    ),
    db.query(`select rating, count(*) as n from parent_feedback where ${LIVE} and created_at > now() - interval '90 days' group by 1`),
    db.query(`select answer, count(*) as n from event_replies where ${LIVE} and replied_at > now() - interval '90 days' group by 1`),
    db.query(
      `select (select count(*) from pulse_messages where ${LIVE} and sent_on > ${TODAY} - 30) as sent,
              (select count(*) from pulse_response_log where ${LIVE} and responded_at > now() - interval '30 days') as responses`
    ),
    db.query(
      `select source, count(*) filter (where status = 'open') as open, count(*) filter (where status = 'closed') as closed,
              count(*) filter (where status = 'open' and due_at < now()) as late
       from complaints where ${LIVE} group by source order by source`
    ),
    db.query(
      `select percentile_cont(0.5) within group (order by extract(epoch from (now() - created_at)) / 86400) filter (where status = 'open') as open_days,
              percentile_cont(0.5) within group (order by extract(epoch from (closed_at - created_at)) / 86400) filter (where status = 'closed') as close_days
       from complaints where ${LIVE}`
    ),
    db.query(
      `select t.category, count(*) as total, count(*) filter (where t.status in ('open','in_progress','waiting_on_school')) as open
       from support_tickets t
       left join lateral (select min(m.created_at) as at from support_ticket_messages m where m.ticket_id = t.ticket_id and m.school_id = t.school_id and m.author_side = 'platform') fr on true
       where t.${LIVE} and t.created_at > now() - interval '90 days' group by t.category order by t.category`
    ),
    db.query(
      `select percentile_cont(0.5) within group (order by extract(epoch from (fr.at - t.created_at)) / 3600) as reply_hours
       from support_tickets t
       join lateral (select min(m.created_at) as at from support_ticket_messages m where m.ticket_id = t.ticket_id and m.school_id = t.school_id and m.author_side = 'platform') fr on fr.at is not null
       where t.${LIVE} and t.created_at > now() - interval '90 days'`
    ),
  ]);

  // Weekdays: Monday to Saturday.
  const byDay = new Map(wk.rows.map((r) => [Number(r.d), r]));
  const weekdays: Weekday[] = [1, 2, 3, 4, 5, 6].map((d) => ({ day: d, rate: pct1(byDay.get(d)?.rate), marks: Number(byDay.get(d)?.marks ?? 0) }));

  const bandRow = bands.rows[0] ?? {};
  const bandParts = [0, 1, 2, 3].map((i) => Number(bandRow[`b${i}`] ?? 0));
  const bandTotal = bandParts.reduce((a, b) => a + b, 0);

  const chronicBy = new Map(chronic.rows.map((r) => [Number(r.w), r]));
  const chronicWeeks = Array.from({ length: 8 }, (_, i) => {
    const r = chronicBy.get(7 - i);
    const assessed = Number(r?.assessed ?? 0);
    return { low: r && assessed >= MIN_GROUP ? Number(r.low) : null, assessed };
  });

  // Unusual drops: group the weekly rows by class.
  const byClass = new Map<string, DropRow>();
  for (const r of drops.rows) {
    const id = String(r.class_id);
    const row = byClass.get(id) ?? { classId: id, schoolId: String(r.school_id), school: String(r.school), className: String(r.class_name), children: Number(r.children), weeks: Array.from({ length: 7 }, () => ({ rate: null, marks: 0 }) as ClassWeek) };
    const w = Number(r.w);
    if (w >= 0 && w <= 6) row.weeks[w] = { rate: num(r.rate), marks: Number(r.marks) };
    byClass.set(id, row);
  }

  // Homework by subject: done share (hidden when fewer than MIN_GROUP children) and what was set.
  const setBy = new Map(hwSet.rows.map((r) => [String(r.k), r]));
  const subjects: SubjectHomework[] = hwSub.rows
    .map((r) => ({ key: String(r.k), name: String(r.name), share: Number(r.children) >= MIN_GROUP && Number(r.checked) > 0 ? pct(100 * Number(r.done) / Number(r.checked)) : null, checked: Number(r.checked), set: Number(setBy.get(String(r.k))?.n ?? 0) }))
    .sort((a, b) => (a.share ?? 101) - (b.share ?? 101) || a.name.localeCompare(b.name));
  for (const r of hwSet.rows) if (!subjects.some((s) => s.key === String(r.k))) subjects.push({ key: String(r.k), name: String(r.name), share: null, checked: 0, set: Number(r.n) });
  const setTotal = hwSet.rows.reduce((a, r) => a + Number(r.n), 0);
  const setClasses = hwSet.rows.reduce((a, r) => a + Number(r.classes), 0);

  const feesBy = new Map(feesAge.rows.map((r) => [Number(r.b), r]));
  const months = lastMonths(new Date(), 6);
  const growthBy = new Map(growth.rows.map((r) => [String(r.m), Number(r.n)]));

  const tb = tBands.rows[0] ?? {};
  const tParts = [0, 1, 2, 3].map((i) => Number(tb[`b${i}`] ?? 0));
  const c = consent.rows[0] ?? {};
  const rc = reach.rows[0] ?? {};
  const pm = ptm.rows[0] ?? {};
  const ratingBy = new Map(ratings.rows.map((r) => [Number(r.rating), Number(r.n)]));
  const ratingParts = [1, 2, 3, 4, 5].map((s) => ratingBy.get(s) ?? 0);
  const answerBy = new Map(events.rows.map((r) => [String(r.answer), Number(r.n)]));
  const pl = pulse.rows[0] ?? {};
  const ca = complaintAge.rows[0] ?? {};
  const same = sameDay.rows[0] ?? {};
  const days = (v: unknown) => (v === null || v === undefined ? null : Math.round(Number(v) * 10) / 10);

  return {
    weekdays,
    bands: { counts: maskParts(bandParts), total: bandTotal },
    chronic: chronicWeeks,
    drops: findUnusualDrops([...byClass.values()]).slice(0, 12),
    subjects,
    homeworkSet: { perClassWeek: setClasses > 0 ? Math.round((setTotal / setClasses / 4) * 10) / 10 : null, classes: setClasses },
    pace: pace.rows
      .map((r) => ({ key: String(r.k), name: String(r.name), planned: Number(r.planned), taught: Number(r.taught), logged: Number(r.logged), delayedShare: Number(r.logged) > 0 ? pct((100 * Number(r.delayed)) / Number(r.logged)) : null }))
      .filter((r) => r.planned > 0 || r.taught > 0)
      .sort((a, b) => a.name.localeCompare(b.name)),
    feesAge: [0, 1, 2, 3].map((b) => ({ amountMinor: Number(feesBy.get(b)?.amount ?? 0), children: maskSmall(Number(feesBy.get(b)?.children ?? 0)) })),
    growth: months.map((m) => ({ month: m, added: growthBy.get(m) ?? 0 })),
    teachers: {
      schools: tSchools.rows.map((r) => ({ schoolId: String(r.school_id), name: String(r.name), total: Number(r.total) >= MIN_GROUP ? Number(r.total) : null, active: Number(r.total) >= MIN_GROUP ? Number(r.active) : null, lessonsNow: Number(r.lessons_now), lessonsBefore: Number(r.lessons_before) })),
      perTeacher: maskParts(tParts),
      activeTotal: tSchools.rows.reduce((a, r) => a + Number(r.active), 0),
      teacherTotal: tParts.reduce((a, b) => a + b, 0),
      sameDay: { same: Number(same.same ?? 0), total: Number(same.total ?? 0) },
    },
    parents: {
      children: Number(c.children ?? 0),
      consentGiven: Number(c.given ?? 0),
      consentWithdrawn: Number(c.withdrawn ?? 0),
      parentsTotal: Number(rc.parents ?? 0),
      reached: rc.reached === null || rc.reached === undefined ? null : maskSmall(Number(rc.reached)),
      delivered: Number(rc.delivered ?? 0),
      ptmBooked: Number(pm.booked ?? 0),
      ptmAttended: Number(pm.attended ?? 0),
      ptmMarked: Number(pm.marked ?? 0),
      ratings: maskParts(ratingParts),
      ratingsTotal: ratingParts.reduce((a, b) => a + b, 0),
      ...(() => {
        const [yes, no] = maskParts([answerBy.get('yes') ?? 0, answerBy.get('no') ?? 0]);
        return { eventYes: yes, eventNo: no };
      })(),
      pulseSent: Number(pl.sent ?? 0),
      pulseResponses: maskSmall(Number(pl.responses ?? 0)),
    },
    support: {
      complaints: complaints.rows.map((r) => ({ source: String(r.source), open: maskSmall(Number(r.open)), closed: maskSmall(Number(r.closed)) })),
      complaintsOpen: maskSmall(complaints.rows.reduce((a, r) => a + Number(r.open), 0)),
      complaintsLate: complaints.rows.reduce((a, r) => a + Number(r.late), 0),
      complaintsOpenDays: days(ca.open_days),
      complaintsCloseDays: days(ca.close_days),
      tickets: tickets.rows.map((r) => ({ category: String(r.category), total: Number(r.total), open: Number(r.open) })),
      ticketReplyHours: days(replyTime.rows[0]?.reply_hours),
      ticketsOpen: tickets.rows.reduce((a, r) => a + Number(r.open), 0),
    },
  };
}
