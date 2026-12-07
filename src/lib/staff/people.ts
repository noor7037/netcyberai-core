import type { PoolClient } from 'pg';
import { PRESENCE_ROLES } from './presence-rules';
import { addDays, dayNumber } from './leave-rules';

// The Staff hub's two reads (C578): the people on the staff list, and the leave taken this school year. Both run
// inside the reader's own session (the office), so row level security decides what comes back.

type Sql = Pick<PoolClient, 'query'>;

export type StaffPerson = { userId: string; name: string; role: string; active: boolean; designation: string | null; staffCode: string | null };
export const STAFF_PEOPLE_MAX = 500;

// Everyone on the school's staff list: active people first, by name; a person whose login is off is listed, marked.
export async function loadStaffPeople(db: Sql, schoolId: string): Promise<StaffPerson[]> {
  const { rows } = await db.query(
    `select u.user_id, u.display_name, u.role::text as role, u.is_active, p.designation, p.staff_code
       from users u left join staff_profiles p on p.school_id = u.school_id and p.user_id = u.user_id
      where u.school_id = $1 and u.role::text = any($2::text[])
      order by u.is_active desc, u.display_name, u.user_id limit ${STAFF_PEOPLE_MAX}`,
    [schoolId, [...PRESENCE_ROLES]]
  );
  return rows.map((r) => ({ userId: r.user_id as string, name: r.display_name as string, role: r.role as string, active: Boolean(r.is_active), designation: r.designation ?? null, staffCode: r.staff_code ?? null }));
}

export type LeaveTaken = { session: string | null; from: string | null; today: string; byMonth: { month: string; days: number }[] };

// Approved leave days that have come, from the start of the current school year (or all on record when the school
// has none set), the same days the staff profile counts (calendar days, clipped to the year and to today), for the
// whole school by month only. Never by person (the leave rule in test/staff/leave.test.ts, docs/26 section 3 rule 4).
export async function loadLeaveTaken(db: Sql, schoolId: string, today: string): Promise<LeaveTaken> {
  const session = (await db.query(`select start_date::text as start_date, label from academic_sessions where school_id = $1 and is_current order by start_date desc limit 1`, [schoolId])).rows[0] as { start_date: string; label: string } | undefined;
  const from = session?.start_date ?? null;
  const { rows } = await db.query(
    `select l.from_date::text as from_date, l.to_date::text as to_date
       from staff_leave l
      where l.school_id = $1 and l.status = 'approved' and l.from_date <= $2::date and ($3::date is null or l.to_date >= $3::date)
      order by l.from_date limit 5000`,
    [schoolId, today, from]
  );
  const months = new Map<string, number>();
  for (const r of rows as { from_date: string; to_date: string }[]) {
    const start = from && r.from_date < from ? from : r.from_date;
    const end = r.to_date > today ? today : r.to_date;
    if (end < start) continue;
    const n = dayNumber(end) - dayNumber(start) + 1;
    for (let i = 0; i < n; i += 1) {
      const m = addDays(start, i).slice(0, 7);
      months.set(m, (months.get(m) ?? 0) + 1);
    }
  }
  return {
    session: session?.label ?? null, from, today,
    byMonth: [...months.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, days]) => ({ month, days })),
  };
}
