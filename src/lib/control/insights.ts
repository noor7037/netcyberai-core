import type { Sql } from '@/lib/jobs/types';

// The founder's decision view (C576, docs/43): how children are learning, how each school is doing, where money and
// growth stand, read from the records the schools already keep. Live schools only, like every Control total (C132):
// a test-fixture school is never counted. Children are counted, never named: names stay in the school's own app.
// Every figure is null when there is nothing to compute it from, so the screen says "No data yet", never a made-up 0.
// Runs as nca_super. Weeks and days are India's.

const LIVE = `school_id in (select school_id from schools where not is_test_fixture)`;
const TODAY = `(now() at time zone 'Asia/Kolkata')::date`;

export type ClassSignal = { schoolId: string; school: string; classId: string; className: string; children: number; atRisk: number; reason: string | null; mastery: number | null; masteryChange: number | null; attendance: number | null };
export type SchoolInsight = { schoolId: string; name: string; students: number; teachers: number; health: number | null; healthDate: string | null; attendance: number | null; mastery: number | null; homework: number | null; feesCollected: number | null; atRisk: number; consent: number | null };

export type ControlInsights = {
  attendanceWeeks: (number | null)[]; // share of marks that were present or late, last 8 India weeks, oldest first
  attendance: number | null; // last 7 days
  attendancePrev: number | null; // the 7 days before
  mastery: number | null; // average mark as a share of the maximum, last 90 days
  masteryPrev: number | null; // the 90 days before
  masteryWeeks: (number | null)[];
  heat: { rows: string[]; cols: string[]; cells: { value: number | null; change: number | null }[][] };
  atRisk: { open: number; newThisWeek: number; staffNotified: number; parentNotified: number };
  homework: { done: number; checked: number }; // last 14 days
  feesOverdueMinor: number;
  feesOverdueChildren: number;
  feesCollectedShare: number | null;
  classes: ClassSignal[];
  schools: SchoolInsight[];
  leads: Record<string, number>; // last 90 days, by status
  applications: Record<string, number>; // every application, by status
  stalled: { schoolId: string; name: string; stage: string; days: number }[]; // onboarding, no stage change for 7+ days
  aiThisMonth: number; // teacher-copilot requests this month
  aiLastMonth: number;
};

const pct = (v: unknown): number | null => (v === null || v === undefined ? null : Math.round(Number(v)));

export async function loadControlInsights(db: Sql): Promise<ControlInsights> {
  const [attWeeks, attNow, marksNow, marksWeeks, heat, risk, hw, fees, classes, schools, leads, apps, stalled, ai] = await Promise.all([
    db.query(
      `select w, round(100.0 * count(*) filter (where status in ('present','late')) / nullif(count(*), 0)) as rate
       from (select status, (${TODAY} - date) / 7 as w from attendance where ${LIVE} and date > ${TODAY} - 56) a
       group by w order by w desc`
    ),
    db.query(
      `select round(100.0 * count(*) filter (where status in ('present','late') and date > ${TODAY} - 7) / nullif(count(*) filter (where date > ${TODAY} - 7), 0)) as now,
              round(100.0 * count(*) filter (where status in ('present','late') and date <= ${TODAY} - 7) / nullif(count(*) filter (where date <= ${TODAY} - 7), 0)) as prev
       from attendance where ${LIVE} and date > ${TODAY} - 14`
    ),
    db.query(
      `select round(avg(100.0 * score / nullif(max_score, 0)) filter (where created_at > now() - interval '90 days')) as now,
              round(avg(100.0 * score / nullif(max_score, 0)) filter (where created_at <= now() - interval '90 days')) as prev
       from marks where ${LIVE} and created_at > now() - interval '180 days'`
    ),
    db.query(
      `select ((${TODAY} - (created_at at time zone 'Asia/Kolkata')::date) / 7) as w, round(avg(100.0 * score / nullif(max_score, 0))) as v
       from marks where ${LIVE} and created_at > now() - interval '56 days' group by 1 order by 1 desc`
    ),
    // Mastery by class level and subject: the five subjects with the most marks, the class levels that have marks.
    db.query(
      `with m as (
         select coalesce(nullif(c.grade, ''), c.name) as lvl, sb.name as subject,
                100.0 * mk.score / nullif(mk.max_score, 0) as p, mk.created_at > now() - interval '90 days' as recent
         from marks mk join students st on st.student_id = mk.student_id join classes c on c.class_id = st.class_id join subjects sb on sb.subject_id = mk.subject_id
         where mk.${LIVE.replace('school_id', 'school_id')} and mk.created_at > now() - interval '180 days'
       ), top as (select subject from m group by subject order by count(*) desc limit 5)
       select lvl, subject, round(avg(p) filter (where recent)) as now, round(avg(p) filter (where not recent)) as prev
       from m where subject in (select subject from top) group by lvl, subject order by lvl, subject`
    ),
    db.query(
      `select count(*) filter (where resolved_at is null) as open,
              count(*) filter (where resolved_at is null and detected_at > now() - interval '7 days') as fresh,
              count(*) filter (where resolved_at is null and notified_staff) as staff,
              count(*) filter (where resolved_at is null and notified_parent) as parent
       from at_risk_flags where ${LIVE}`
    ),
    db.query(`select count(*) filter (where done) as done, count(*) as checked from homework_status where ${LIVE} and checked_at > now() - interval '14 days'`),
    db.query(
      `select coalesce(sum(amount_minor) filter (where status = 'overdue'), 0) as overdue,
              count(distinct student_id) filter (where status = 'overdue') as children,
              round(100.0 * sum(amount_minor) filter (where status = 'paid') / nullif(sum(amount_minor) filter (where status in ('paid','pending','overdue')), 0)) as collected
       from fees_ledger where ${LIVE}`
    ),
    // Each class of a live school: its children, the open at-risk flags and their usual reason, mastery now and the
    // change from the 90 days before, and attendance over the last 30 days.
    db.query(
      `select s.school_id, s.name as school, c.class_id, c.name as class_name,
              (select count(*) from students st where st.class_id = c.class_id and st.status = 'active') as children,
              (select count(*) from at_risk_flags f join students st on st.student_id = f.student_id where st.class_id = c.class_id and f.resolved_at is null) as at_risk,
              (select f.reason from at_risk_flags f join students st on st.student_id = f.student_id where st.class_id = c.class_id and f.resolved_at is null group by f.reason order by count(*) desc limit 1) as reason,
              (select round(avg(100.0 * mk.score / nullif(mk.max_score, 0))) from marks mk join students st on st.student_id = mk.student_id where st.class_id = c.class_id and mk.created_at > now() - interval '90 days') as mastery,
              (select round(avg(100.0 * mk.score / nullif(mk.max_score, 0))) from marks mk join students st on st.student_id = mk.student_id where st.class_id = c.class_id and mk.created_at <= now() - interval '90 days' and mk.created_at > now() - interval '180 days') as mastery_prev,
              (select round(100.0 * count(*) filter (where a.status in ('present','late')) / nullif(count(*), 0)) from attendance a where a.class_id = c.class_id and a.date > ${TODAY} - 30) as attendance
       from classes c join schools s on s.school_id = c.school_id
       where not s.is_test_fixture`
    ),
    db.query(
      `select s.school_id, s.name,
              (select count(*) from students st where st.school_id = s.school_id and st.status = 'active') as students,
              (select count(*) from teachers tc where tc.school_id = s.school_id) as teachers,
              (select round(100.0 * h.passed / nullif(h.applicable, 0)) from school_health_runs h where h.school_id = s.school_id order by h.run_date desc limit 1) as health,
              (select h.run_date::text from school_health_runs h where h.school_id = s.school_id order by h.run_date desc limit 1) as health_date,
              (select round(100.0 * count(*) filter (where a.status in ('present','late')) / nullif(count(*), 0)) from attendance a where a.school_id = s.school_id and a.date > ${TODAY} - 30) as attendance,
              (select round(avg(100.0 * mk.score / nullif(mk.max_score, 0))) from marks mk where mk.school_id = s.school_id and mk.created_at > now() - interval '90 days') as mastery,
              (select round(100.0 * count(*) filter (where hs.done) / nullif(count(*), 0)) from homework_status hs where hs.school_id = s.school_id and hs.checked_at > now() - interval '14 days') as homework,
              (select round(100.0 * sum(fl.amount_minor) filter (where fl.status = 'paid') / nullif(sum(fl.amount_minor) filter (where fl.status in ('paid','pending','overdue')), 0)) from fees_ledger fl where fl.school_id = s.school_id) as fees,
              (select count(*) from at_risk_flags f where f.school_id = s.school_id and f.resolved_at is null) as at_risk,
              (select round(100.0 * count(*) filter (where st.status = 'active') / nullif(count(*) filter (where st.status in ('active','pending_consent')), 0)) from students st where st.school_id = s.school_id) as consent
       from schools s where not s.is_test_fixture order by s.name`
    ),
    db.query(`select status, count(*) from leads where created_at > now() - interval '90 days' group by status`),
    db.query(`select status, count(*) from school_applications group by status`),
    db.query(
      `select school_id, name, onboarding_stage::text as stage, (${TODAY} - (onboarding_stage_updated_at at time zone 'Asia/Kolkata')::date) as days
       from schools where onboarding_stage <> 'go_live' and onboarding_stage_updated_at < now() - interval '7 days' order by onboarding_stage_updated_at`
    ),
    db.query(
      `select count(*) filter (where created_at >= date_trunc('month', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata') as now,
              count(*) filter (where created_at < date_trunc('month', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata') as prev
       from ai_usage where ${LIVE} and created_at >= (date_trunc('month', now() at time zone 'Asia/Kolkata') - interval '1 month') at time zone 'Asia/Kolkata'`
    ),
  ]);

  const weeks = (rows: { w: unknown; [k: string]: unknown }[], key: string): (number | null)[] => {
    const by = new Map(rows.map((r) => [Number(r.w), pct(r[key])]));
    return Array.from({ length: 8 }, (_, i) => by.get(7 - i) ?? null);
  };

  const lvls = [...new Set(heat.rows.map((r) => String(r.lvl)))].sort((a, b) => (parseInt(a, 10) || 0) - (parseInt(b, 10) || 0) || a.localeCompare(b));
  const subs = [...new Set(heat.rows.map((r) => String(r.subject)))].sort();
  const cell = new Map(heat.rows.map((r) => [`${r.lvl}|${r.subject}`, r]));
  const byStatus = (rows: { status: string; count: unknown }[]) => Object.fromEntries(rows.map((r) => [r.status, Number(r.count)]));

  return {
    attendanceWeeks: weeks(attWeeks.rows, 'rate'),
    attendance: pct(attNow.rows[0]?.now),
    attendancePrev: pct(attNow.rows[0]?.prev),
    mastery: pct(marksNow.rows[0]?.now),
    masteryPrev: pct(marksNow.rows[0]?.prev),
    masteryWeeks: weeks(marksWeeks.rows, 'v'),
    heat: {
      rows: lvls,
      cols: subs,
      cells: lvls.map((l) =>
        subs.map((s) => {
          const r = cell.get(`${l}|${s}`);
          const now = r ? pct(r.now) : null;
          const prev = r ? pct(r.prev) : null;
          return { value: now, change: now !== null && prev !== null ? now - prev : null };
        })
      ),
    },
    atRisk: { open: Number(risk.rows[0]?.open ?? 0), newThisWeek: Number(risk.rows[0]?.fresh ?? 0), staffNotified: Number(risk.rows[0]?.staff ?? 0), parentNotified: Number(risk.rows[0]?.parent ?? 0) },
    homework: { done: Number(hw.rows[0]?.done ?? 0), checked: Number(hw.rows[0]?.checked ?? 0) },
    feesOverdueMinor: Number(fees.rows[0]?.overdue ?? 0),
    feesOverdueChildren: Number(fees.rows[0]?.children ?? 0),
    feesCollectedShare: pct(fees.rows[0]?.collected),
    classes: classes.rows.map((r) => ({
      schoolId: r.school_id,
      school: r.school,
      classId: r.class_id,
      className: r.class_name,
      children: Number(r.children),
      atRisk: Number(r.at_risk),
      reason: r.reason ?? null,
      mastery: pct(r.mastery),
      masteryChange: r.mastery !== null && r.mastery_prev !== null ? Math.round(Number(r.mastery) - Number(r.mastery_prev)) : null,
      attendance: pct(r.attendance),
    })),
    schools: schools.rows.map((r) => ({
      schoolId: r.school_id,
      name: r.name,
      students: Number(r.students),
      teachers: Number(r.teachers),
      health: pct(r.health),
      healthDate: r.health_date ?? null,
      attendance: pct(r.attendance),
      mastery: pct(r.mastery),
      homework: pct(r.homework),
      feesCollected: pct(r.fees),
      atRisk: Number(r.at_risk),
      consent: pct(r.consent),
    })),
    leads: byStatus(leads.rows),
    applications: byStatus(apps.rows),
    stalled: stalled.rows.map((r) => ({ schoolId: r.school_id, name: r.name, stage: r.stage, days: Number(r.days) })),
    aiThisMonth: Number(ai.rows[0]?.now ?? 0),
    aiLastMonth: Number(ai.rows[0]?.prev ?? 0),
  };
}
