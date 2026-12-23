import { classesOnDay, dayTotals } from '@/lib/attendance/day';
import { examsScreen, type Actor } from '@/lib/exams/exams';
import { isPublishedExam } from '@/lib/exams/journey';
import { countAssignmentsIn } from '@/lib/homework/homework';
import { coverWork } from '@/lib/proxy/proxy';
import { findCandidates } from '@/lib/recovery/recovery';
import { coverageTable } from '@/lib/academics/coverage';
import type { Sql } from '@/lib/jobs/types';
import type { PoolClient } from 'pg';

// What each area of Academics says today (C578): one real figure from the records for each card of the hub. A figure that
// cannot be read, or has nothing to count, is null and the card says so in words; there is never a made-up zero. Every
// query runs in the reader's own tenant transaction (the same loaders the area's own page uses), so a teacher is counted
// over their own classes only.
export type HubFigures = {
  attendance: { classes: number; marked: number } | null;
  timetable: { periods: number; classes: number } | null;
  proxy: { needCover: number } | null;
  homework: { set: number; due: number; unchecked: number } | null;
  syllabus: { percent: number | null; behind: number; classSubjects: number } | null;
  recovery: { children: number } | null;
  exams: { inProgress: number; waiting: number; published: number } | null;
};

async function safe<T>(what: string, fn: () => Promise<T>): Promise<T | null> {
  try {
    return await fn();
  } catch (err) {
    console.error(`[academics hub] ${what} could not be read`, err instanceof Error ? err.name : 'error');
    return null;
  }
}

export async function academicsHub(db: PoolClient, actor: Actor, today: string): Promise<HubFigures> {
  const sql = db as unknown as Sql;
  const [attendance, timetable, proxy, homework, syllabus, recovery, exams] = await Promise.all([
    safe('attendance', async () => {
      const day = dayTotals(await classesOnDay(sql, actor.schoolId, today));
      return day.classes ? { classes: day.classes, marked: day.classesMarked } : null;
    }),
    safe('timetable', async () => {
      const r = (await sql.query(`select count(*)::int as periods, count(distinct class_id)::int as classes from timetable_entries where school_id = $1`, [actor.schoolId])).rows[0];
      return Number(r?.periods) > 0 ? { periods: Number(r.periods), classes: Number(r.classes) } : null;
    }),
    safe('proxy', async () => (['principal', 'school_admin', 'academic_coordinator'].includes(actor.role) ? { needCover: (await coverWork(sql, actor, today)).open.length } : null)),
    safe('homework', async () => {
      const c = await countAssignmentsIn(db, actor.schoolId, today, today);
      return { set: c.set, due: c.due, unchecked: c.unchecked };
    }),
    safe('syllabus', async () => {
      const c = await coverageTable(db, actor.schoolId, actor.role, today);
      return c.total.classSubjects ? { percent: c.total.percent, behind: c.total.behind, classSubjects: c.total.classSubjects } : null;
    }),
    safe('recovery', async () => ({ children: (await findCandidates(db, actor.schoolId, today)).candidates.length })),
    safe('exams', async () => {
      const screen = await examsScreen(sql, actor, null);
      if (!screen) return null;
      const published = screen.exams.filter((e) => isPublishedExam(e.papers)).length;
      return { inProgress: screen.exams.length - published, waiting: screen.toEnter.length, published };
    }),
  ]);
  return { attendance, timetable, proxy, homework, syllabus, recovery, exams };
}
