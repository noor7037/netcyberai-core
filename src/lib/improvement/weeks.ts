import type { PoolClient } from 'pg';
import { librarySubjectOf } from '@/lib/academics/syllabus-library';
import { IMPROVEMENT_READERS, type Actor } from './groups';
import { plus, weekFrom, weekOf } from '@/lib/contracts/group-weeks';

// Who did their part, week by week (C669): the teacher's recorded lessons (the school's own record), and for each child
// the days of practice at home and the parent's weekly tap. The last two come only through
// public.improvement_home_weeks(), which returns counts, and only for a child whose parent said yes. Nothing here ranks a
// child or a parent, and a child who is not shared is said to be that, never counted as "did not practise".

type Sql = Pick<PoolClient, 'query'>;
// off: the family app is not connected to the school; asked: connected, and the parent has not said yes.
export type HomeState = 'off' | 'asked' | 'shared';
export type WeekChild = { studentId: string; name: string; home: HomeState; days: number; checked: boolean };
export type GroupWeek = {
  week: number;
  from: string;
  to: string;
  // The days a lesson of this subject was recorded for the class; null when the school has no subject by this name.
  lessonDays: number | null;
  shared: number;
  practised: number;
  checked: number;
  children: WeekChild[];
};

// The weeks begun so far, newest first.
export async function readWeeks(db: Sql, actor: Actor, groupId: string, today: string): Promise<GroupWeek[]> {
  if (!IMPROVEMENT_READERS.includes(actor.role)) return [];
  const g = (
    await db.query(
      `select class_id, subject, starts_on::text as starts_on, least(ends_on, coalesce((stopped_at at time zone 'Asia/Kolkata')::date, ends_on))::text as last_day
         from improvement_groups where school_id = $1 and group_id = $2`,
      [actor.schoolId, groupId]
    )
  ).rows[0] as { class_id: string; subject: string; starts_on: string; last_day: string } | undefined;
  if (!g || today < g.starts_on) return [];
  const until = today < g.last_day ? today : g.last_day;
  const last = weekOf(g.starts_on, g.last_day, until);
  if (last === null) return [];

  const names = (await db.query(`select subject_id, name from subjects where school_id = $1`, [actor.schoolId])).rows as { subject_id: string; name: string }[];
  const subjectIds = names.filter((s) => librarySubjectOf(s.name) === g.subject).map((s) => s.subject_id);
  const taught = subjectIds.length
    ? ((
        await db.query(
          `select distinct date::text as day from syllabus_progress
            where school_id = $1 and class_id = $2 and subject_id = any ($3::uuid[]) and status in ('taught', 'partial') and date between $4::date and $5::date`,
          [actor.schoolId, g.class_id, subjectIds, g.starts_on, until]
        )
      ).rows as { day: string }[])
    : null;
  const home = (
    await db.query(
      `select h.student_id, s.name, h.connected, h.shared, h.practice_days, h.checked
         from public.improvement_home_weeks($2) h join students s on s.school_id = $1 and s.student_id = h.student_id order by s.name, s.student_id`,
      [actor.schoolId, groupId]
    )
  ).rows as { student_id: string; name: string; connected: boolean; shared: boolean; practice_days: number[]; checked: boolean[] }[];

  return Array.from({ length: last }, (_, i) => last - i).map((week) => {
    const from = weekFrom(g.starts_on, week);
    const end = plus(from, 6);
    const children = home.map((h): WeekChild => ({
      studentId: h.student_id,
      name: h.name,
      home: h.shared ? 'shared' : h.connected ? 'asked' : 'off',
      days: h.shared ? Number(h.practice_days[week - 1] ?? 0) : 0,
      checked: h.shared && h.checked[week - 1] === true,
    }));
    const shared = children.filter((c) => c.home === 'shared');
    return {
      week,
      from,
      to: end < g.last_day ? end : g.last_day,
      lessonDays: taught ? taught.filter((t) => weekOf(g.starts_on, g.last_day, t.day) === week).length : null,
      shared: shared.length,
      practised: shared.filter((c) => c.days > 0).length,
      checked: shared.filter((c) => c.checked).length,
      children,
    };
  });
}
