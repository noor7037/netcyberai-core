import type { PoolClient } from 'pg';
import { classOrderSql } from '@/lib/classes/class-order';
import { classLabel } from '@/lib/frameworks/class-label';
import { listDrafts } from '@/lib/pulse/drafts';
import type { TaughtStatus } from '@/lib/offline/taught-sender';
import { unitsFor } from './taught';

// "Today's class" (C686): for each lesson a teacher has, what was taught, the homework given today and the day's message
// to parents, read in one go so one screen can show the three together. It only reads. What the teacher writes there is
// saved by the routes that already do each part (/api/app/syllabus, /api/app/homework, /api/app/pulse-drafts), with
// their own rules. Every query runs in the teacher's own tenant transaction, so row level security holds as well.

export const NEXT_TOPICS = 3;

type Db = { query: PoolClient['query'] };
type Who = { schoolId: string; userId: string };

export type LessonMessage = { pulseId: string; status: 'draft' | 'ready' | 'sent'; en: string; hi: string; queued: number; held: number; understood: number; needsHelp: number };
export type TodayLesson = {
  classId: string;
  className: string;
  subjectId: string;
  subjectName: string;
  // On today's timetable. A teacher with no timetable at all has every lesson counted as today's.
  today: boolean;
  periods: number[];
  // What is recorded for today, if anything.
  taught: { topic: string; status: TaughtStatus; unitId: string | null; note: string | null } | null;
  // The next topics of the class's syllabus map that are not taught yet, in order.
  next: { unitId: string; chapter: string; topic: string }[];
  homework: { title: string; dueDate: string }[];
  message: LessonMessage | null;
};

type Row = { class_id: string; class_name: string; section: string | null; subject_id: string; subject_name: string; periods: number[] | null; has_timetable: boolean; topic: string | null; status: TaughtStatus | null; unit_id: string | null; note: string | null };

// The teacher's own class and subject pairs (teacher_subjects, as the database's own rule has it), today's first in the
// order of the day, each with today's line of the classwork log. `date` is a day in India.
async function lessonRows(db: Db, who: Who, date: string): Promise<Row[]> {
  return (
    await db.query(
      `with mine as (
         select distinct ts.class_id, ts.subject_id
           from teacher_subjects ts join teachers t on t.school_id = ts.school_id and t.teacher_id = ts.teacher_id
          where ts.school_id = $1 and t.user_id = $2
       ), day as (
         select e.class_id, e.subject_id, array_agg(e.period::int order by e.period) as periods
           from timetable_entries e
          where e.school_id = $1 and e.teacher_user_id = $2 and e.weekday = extract(isodow from $3::date)::int
          group by e.class_id, e.subject_id
       )
       select m.class_id, c.name as class_name, c.section, m.subject_id, s.name as subject_name, d.periods,
              exists (select 1 from timetable_entries e where e.school_id = $1 and e.teacher_user_id = $2) as has_timetable,
              p.topic, p.status, p.unit_id, p.note
         from mine m
         join classes c on c.school_id = $1 and c.class_id = m.class_id
         join subjects s on s.school_id = $1 and s.subject_id = m.subject_id
         left join day d on d.class_id = m.class_id and d.subject_id = m.subject_id
         left join syllabus_progress p on p.school_id = $1 and p.class_id = m.class_id and p.subject_id = m.subject_id and p.date = $3::date
        order by d.periods[1] nulls last, ${classOrderSql('c')}, s.name, m.class_id, m.subject_id`,
      [who.schoolId, who.userId, date]
    )
  ).rows;
}

// "5-A", also where the school keeps the class as "5" and the section as "A".
const classOf = (r: Row) => classLabel(r.class_name, r.section) ?? r.class_name;
const isToday = (r: Row) => r.periods !== null || !r.has_timetable;

export async function todayLessons(db: PoolClient, who: Who, date: string, parts: { homework: boolean; message: boolean }): Promise<TodayLesson[]> {
  const rows = await lessonRows(db, who, date);
  if (rows.length === 0) return [];
  const classIds = rows.map((r) => r.class_id);
  const subjectIds = rows.map((r) => r.subject_id);
  const units = await unitsFor(db, who.schoolId, rows);
  const homework = parts.homework
    ? ((
        await db.query(
          `select t.class_id, h.subject_id, t.title, t.due_date::text as due_date
             from homework_targets t
             join homework h on h.school_id = t.school_id and h.homework_id = t.homework_id
             join unnest($2::uuid[], $3::uuid[]) as want(class_id, subject_id) on want.class_id = t.class_id and want.subject_id = h.subject_id
            where t.school_id = $1 and (t.assigned_at at time zone 'Asia/Kolkata')::date = $4::date
            order by t.assigned_at, t.target_id`,
          [who.schoolId, classIds, subjectIds, date]
        )
      ).rows as { class_id: string; subject_id: string; title: string; due_date: string }[])
    : [];
  const drafts = parts.message ? await listDrafts(db, who.schoolId, date) : [];
  const of = (r: Row) => (x: { class_id: string; subject_id: string | null }) => x.class_id === r.class_id && x.subject_id === r.subject_id;
  return rows.map((r) => {
    const m = drafts.find(of(r));
    return {
      classId: r.class_id,
      className: classOf(r),
      subjectId: r.subject_id,
      subjectName: r.subject_name,
      today: isToday(r),
      periods: r.periods ?? [],
      taught: r.topic !== null && r.status !== null ? { topic: r.topic, status: r.status, unitId: r.unit_id, note: r.note } : null,
      next: units
        .filter((u) => of(r)(u) && !u.taught && u.unit_id !== r.unit_id)
        .slice(0, NEXT_TOPICS)
        .map((u) => ({ unitId: u.unit_id, chapter: u.chapter, topic: u.topic })),
      homework: homework.filter(of(r)).map((h) => ({ title: h.title, dueDate: h.due_date })),
      message: m ? { pulseId: m.pulse_id, status: m.status, en: m.body_en, hi: m.body_hi, queued: m.queued, held: m.held, understood: m.understood, needsHelp: m.needs_help } : null,
    };
  });
}

// For the My Day card: today's lessons, and the ones with nothing recorded yet, in the order of the day.
export async function lessonsToWrite(db: Db, who: Who, date: string): Promise<{ total: number; left: { classId: string; subjectId: string; name: string }[] }> {
  const today = (await lessonRows(db, who, date)).filter(isToday);
  return { total: today.length, left: today.filter((r) => r.topic === null).map((r) => ({ classId: r.class_id, subjectId: r.subject_id, name: `${classOf(r)} ${r.subject_name}` })) };
}
