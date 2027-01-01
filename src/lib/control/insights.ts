import { COLLECTED_SHARE_SQL, entriesWithPaidSql, feeIsOverdueSql } from '@/lib/fees/overdue';
import type { Sql } from '@/lib/jobs/types';

// The founder's decision view (C576, docs/43): how children are attending and keeping up, how each school is doing,
// and where money and growth stand, read from the records the schools already keep. Live schools only, like every
// Control total (C132): a test-fixture school is never counted. Children are counted by class, never named.
//
// What Control may read is fixed by the database, not by this file: children's marks, exams, the Early Warning flags
// and the schools' own health runs are closed to nca_super on purpose (their migrations revoke it), so none of them is
// read here. Learning is seen through attendance, homework and the lessons teachers log as taught. A figure is null
// when there is nothing to compute it from, so the screen says "No data yet", never a made-up 0. Days are India's.

const LIVE = `school_id in (select school_id from schools where not is_test_fixture)`;
const TODAY = `(now() at time zone 'Asia/Kolkata')::date`;
const PRESENT = `status in ('present','late')`;
// A child with at least this many attendance marks in 30 days and fewer present than LOW_ATTENDANCE per cent.
export const LOW_ATTENDANCE = 75;
const MIN_MARKS = 5;

export type ClassSignal = { schoolId: string; school: string; classId: string; className: string; children: number; lowAttendance: number; attendance: number | null; attendancePrev: number | null; homework: number | null };
export type SchoolInsight = { schoolId: string; name: string; students: number; teachers: number; score: number | null; attendance: number | null; homework: number | null; lessons: number; feesCollected: number | null; lowAttendance: number; consent: number | null };

export type ControlInsights = {
  attendanceWeeks: (number | null)[]; // share present or late, last 8 India weeks, oldest first
  attendance: number | null; // last 7 days
  attendancePrev: number | null; // the 7 days before
  lowAttendance: number; // children under LOW_ATTENDANCE per cent over 30 days
  heat: { rows: string[]; rowIds: string[]; cols: number[]; cells: (number | null)[][] }; // attendance by class and week, last 6 weeks
  homework: { done: number; checked: number }; // last 14 days
  lessons: { now: number; prev: number; delayed: number }; // lessons logged as taught, last 14 days and the 14 before
  lessonWeeks: number[];
  feesOverdueMinor: number;
  feesOverdueChildren: number;
  feesCollectedShare: number | null;
  classes: ClassSignal[];
  schools: SchoolInsight[];
  leads: Record<string, number>; // last 90 days, by status
  applications: Record<string, number>; // by status
  stalled: { schoolId: string; name: string; stage: string; days: number }[]; // onboarding, no stage change for 7+ days
  aiThisMonth: number; // teacher-copilot requests this month
  aiLastMonth: number;
};

const pct = (v: unknown): number | null => (v === null || v === undefined ? null : Math.round(Number(v)));

// Our own score for a school, out of 100: the plain average of the shares we can see (attendance, homework done, fees
// collected, consent recorded). Whatever has no data yet is left out of the average, not counted as 0.
export function schoolScore(parts: readonly (number | null)[]): number | null {
  const seen = parts.filter((p): p is number => p !== null);
  return seen.length === 0 ? null : Math.round(seen.reduce((a, b) => a + b, 0) / seen.length);
}

export async function loadControlInsights(db: Sql): Promise<ControlInsights> {
  const [attWeeks, attNow, low, heat, hw, lessons, lessonWeeks, fees, classes, schools, leads, apps, stalled, ai] = await Promise.all([
    db.query(
      `select w, round(100.0 * count(*) filter (where ${PRESENT}) / nullif(count(*), 0)) as rate
       from (select status, (${TODAY} - date) / 7 as w from attendance where ${LIVE} and date > ${TODAY} - 56) a
       group by w`
    ),
    db.query(
      `select round(100.0 * count(*) filter (where ${PRESENT} and date > ${TODAY} - 7) / nullif(count(*) filter (where date > ${TODAY} - 7), 0)) as now,
              round(100.0 * count(*) filter (where ${PRESENT} and date <= ${TODAY} - 7) / nullif(count(*) filter (where date <= ${TODAY} - 7), 0)) as prev
       from attendance where ${LIVE} and date > ${TODAY} - 14`
    ),
    db.query(
      `select count(*) as n from (
         select student_id from attendance where ${LIVE} and date > ${TODAY} - 30
         group by student_id having count(*) >= ${MIN_MARKS} and 100.0 * count(*) filter (where ${PRESENT}) / count(*) < ${LOW_ATTENDANCE}) x`
    ),
    db.query(
      `select c.class_id, s.name as school, c.name as class_name, (${TODAY} - a.date) / 7 as w,
              round(100.0 * count(*) filter (where a.status in ('present','late')) / nullif(count(*), 0)) as rate
       from attendance a join classes c on c.class_id = a.class_id join schools s on s.school_id = a.school_id
       where not s.is_test_fixture and a.date > ${TODAY} - 42
       group by c.class_id, s.name, c.name, w`
    ),
    db.query(`select count(*) filter (where done) as done, count(*) as checked from homework_status where ${LIVE} and checked_at > now() - interval '14 days'`),
    db.query(
      `select count(*) filter (where date > ${TODAY} - 14) as now, count(*) filter (where date <= ${TODAY} - 14) as prev,
              count(*) filter (where date > ${TODAY} - 14 and status = 'delayed') as delayed
       from syllabus_progress where ${LIVE} and date > ${TODAY} - 28`
    ),
    db.query(`select (${TODAY} - date) / 7 as w, count(*) as n from syllabus_progress where ${LIVE} and date > ${TODAY} - 56 group by 1`),
    db.query(
      // The fee screens' own rule (C714): part payments count, and a fee is overdue by its date.
      `select coalesce(sum(x.amount_minor - x.paid) filter (where ${feeIsOverdueSql('x.')}), 0) as overdue,
              count(distinct x.student_id) filter (where ${feeIsOverdueSql('x.')} and x.amount_minor > x.paid) as children,
              ${COLLECTED_SHARE_SQL} as collected
       from (${entriesWithPaidSql(`where l.${LIVE}`)}) x`
    ),
    // Each class of a live school: its children, how many attend under the line, its attendance over the last 30 days
    // and the 30 before, and homework done over 14 days.
    db.query(
      `select s.school_id, s.name as school, c.class_id, c.name as class_name,
              (select count(*) from students st where st.class_id = c.class_id and st.status = 'active') as children,
              (select count(*) from (select a.student_id from attendance a where a.class_id = c.class_id and a.date > ${TODAY} - 30
                 group by a.student_id having count(*) >= ${MIN_MARKS} and 100.0 * count(*) filter (where a.status in ('present','late')) / count(*) < ${LOW_ATTENDANCE}) x) as low,
              (select round(100.0 * count(*) filter (where a.status in ('present','late')) / nullif(count(*), 0)) from attendance a where a.class_id = c.class_id and a.date > ${TODAY} - 30) as att,
              (select round(100.0 * count(*) filter (where a.status in ('present','late')) / nullif(count(*), 0)) from attendance a where a.class_id = c.class_id and a.date <= ${TODAY} - 30 and a.date > ${TODAY} - 60) as att_prev,
              (select round(100.0 * count(*) filter (where hs.done) / nullif(count(*), 0)) from homework_status hs where hs.class_id = c.class_id and hs.checked_at > now() - interval '14 days') as homework
       from classes c join schools s on s.school_id = c.school_id
       where not s.is_test_fixture`
    ),
    db.query(
      `select s.school_id, s.name,
              (select count(*) from students st where st.school_id = s.school_id and st.status = 'active') as students,
              (select count(*) from teachers tc where tc.school_id = s.school_id) as teachers,
              (select round(100.0 * count(*) filter (where a.status in ('present','late')) / nullif(count(*), 0)) from attendance a where a.school_id = s.school_id and a.date > ${TODAY} - 30) as attendance,
              (select round(100.0 * count(*) filter (where hs.done) / nullif(count(*), 0)) from homework_status hs where hs.school_id = s.school_id and hs.checked_at > now() - interval '14 days') as homework,
              (select count(*) from syllabus_progress sp where sp.school_id = s.school_id and sp.date > ${TODAY} - 14) as lessons,
              (select ${COLLECTED_SHARE_SQL} from (${entriesWithPaidSql('where l.school_id = s.school_id')}) x) as fees,
              (select count(*) from (select a.student_id from attendance a where a.school_id = s.school_id and a.date > ${TODAY} - 30
                 group by a.student_id having count(*) >= ${MIN_MARKS} and 100.0 * count(*) filter (where a.status in ('present','late')) / count(*) < ${LOW_ATTENDANCE}) x) as low,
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

  const weeks = <T,>(rows: { w: unknown; [k: string]: unknown }[], key: string, n: number, read: (v: unknown) => T, none: T): T[] => {
    const by = new Map(rows.map((r) => [Number(r.w), read(r[key])]));
    return Array.from({ length: n }, (_, i) => by.get(n - 1 - i) ?? none);
  };

  // Attendance by class and week: the classes with any attendance in the last six weeks, by school and class name.
  const ids = [...new Map(heat.rows.map((r) => [String(r.class_id), `${r.school}, ${r.class_name}`])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
  const cell = new Map(heat.rows.map((r) => [`${r.class_id}|${Number(r.w)}`, pct(r.rate)]));
  const byStatus = (rows: { status: string; count: unknown }[]) => Object.fromEntries(rows.map((r) => [r.status, Number(r.count)]));

  return {
    attendanceWeeks: weeks(attWeeks.rows, 'rate', 8, pct, null),
    attendance: pct(attNow.rows[0]?.now),
    attendancePrev: pct(attNow.rows[0]?.prev),
    lowAttendance: Number(low.rows[0]?.n ?? 0),
    heat: { rowIds: ids.map(([id]) => id), rows: ids.map(([, name]) => name), cols: [5, 4, 3, 2, 1, 0], cells: ids.map(([id]) => [5, 4, 3, 2, 1, 0].map((w) => cell.get(`${id}|${w}`) ?? null)) },
    homework: { done: Number(hw.rows[0]?.done ?? 0), checked: Number(hw.rows[0]?.checked ?? 0) },
    lessons: { now: Number(lessons.rows[0]?.now ?? 0), prev: Number(lessons.rows[0]?.prev ?? 0), delayed: Number(lessons.rows[0]?.delayed ?? 0) },
    lessonWeeks: weeks(lessonWeeks.rows, 'n', 8, Number, 0),
    feesOverdueMinor: Number(fees.rows[0]?.overdue ?? 0),
    feesOverdueChildren: Number(fees.rows[0]?.children ?? 0),
    feesCollectedShare: pct(fees.rows[0]?.collected),
    classes: classes.rows.map((r) => ({
      schoolId: r.school_id,
      school: r.school,
      classId: r.class_id,
      className: r.class_name,
      children: Number(r.children),
      lowAttendance: Number(r.low),
      attendance: pct(r.att),
      attendancePrev: pct(r.att_prev),
      homework: pct(r.homework),
    })),
    schools: schools.rows.map((r) => {
      const attendance = pct(r.attendance);
      const homework = pct(r.homework);
      const feesCollected = pct(r.fees);
      const consent = pct(r.consent);
      return { schoolId: r.school_id, name: r.name, students: Number(r.students), teachers: Number(r.teachers), score: schoolScore([attendance, homework, feesCollected, consent]), attendance, homework, lessons: Number(r.lessons), feesCollected, lowAttendance: Number(r.low), consent };
    }),
    leads: byStatus(leads.rows),
    applications: byStatus(apps.rows),
    stalled: stalled.rows.map((r) => ({ schoolId: r.school_id, name: r.name, stage: r.stage, days: Number(r.days) })),
    aiThisMonth: Number(ai.rows[0]?.now ?? 0),
    aiLastMonth: Number(ai.rows[0]?.prev ?? 0),
  };
}
