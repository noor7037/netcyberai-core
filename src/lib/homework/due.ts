import type { PoolClient } from 'pg';

// The day homework is due unless the teacher says otherwise (C686): the next day the school is open, so not a Sunday and
// not one of the school's own holidays. Days are written YYYY-MM-DD.
const LOOK_AHEAD = 30;
const plus = (iso: string, days: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

export function nextSchoolDay(today: string, holidays: ReadonlySet<string> = new Set()): string {
  for (let i = 1; i <= LOOK_AHEAD; i++) {
    const day = plus(today, i);
    if (new Date(`${day}T00:00:00Z`).getUTCDay() !== 0 && !holidays.has(day)) return day;
  }
  return plus(today, 1); // a month of holidays: the teacher picks the day
}

export async function nextSchoolDayFor(db: { query: PoolClient['query'] }, schoolId: string, today: string): Promise<string> {
  const { rows } = await db.query(`select distinct holiday_date::text as day from school_holidays where school_id = $1 and holiday_date > $2::date and holiday_date <= $2::date + ${LOOK_AHEAD}`, [schoolId, today]);
  return nextSchoolDay(today, new Set(rows.map((r) => r.day as string)));
}
