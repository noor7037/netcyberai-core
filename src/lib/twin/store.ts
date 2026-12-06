import type { PoolClient } from 'pg';
import { writeAuditLog } from '@/lib/audit/log';
import { INDIA_TODAY_SQL } from '@/lib/time/india';
import { ATTENDANCE_WEEKS, RUNS_LISTED, TWIN_ROLES, isTwinKind, type DataWindow, type TwinInput, type TwinKind, type TwinResult } from './rules';
import { attendanceTarget, feeChange, hiring, type AttendanceHistory, type FeeHistory, type HiringHistory } from './scenarios';

// Reading the school's own records for a what-if, running it, and keeping the run (C571). `db` is the person's own
// tenant transaction: row level security applies, and twin_runs is the principal's and the school admin's only.
// Dates are cast to text in SQL so a school's day never moves with a time zone.

type Sql = Pick<PoolClient, 'query'>;
export type Who = { schoolId: string; userId: string; role: string };

export type StoredRun = { runId: string; kind: TwinKind; inputs: Record<string, unknown>; result: TwinResult; window: DataWindow; createdAt: string };

const today = async (db: Sql) => String((await db.query(`select ${INDIA_TODAY_SQL}::text as d`)).rows[0].d);

async function feeHistory(db: Sql, who: Who, input: Extract<TwinInput, { kind: 'fee_change' }>): Promise<FeeHistory> {
  const now = await today(db);
  const sessions = (
    await db.query(
      `select s.label, s.start_date::text as start_date, s.end_date::text as end_date,
              (select count(*)::int from students st where st.school_id = s.school_id and st.created_at::date < s.start_date and (st.left_on is null or st.left_on >= s.start_date)) as opening,
              (select count(*)::int from students st where st.school_id = s.school_id and st.left_on between s.start_date and s.end_date) as leavers
         from academic_sessions s
        where s.school_id = $1 and s.end_date < ${INDIA_TODAY_SQL}
        order by s.start_date`,
      [who.schoolId]
    )
  ).rows;
  const last = sessions[sessions.length - 1] as { label: string; start_date: string; end_date: string } | undefined;
  let billed = 0;
  let collected = 0;
  if (last) {
    // What was billed for the fee asked about in the last complete session: its own dues, never a late fee, never a waived one.
    const sums = (
      await db.query(
        `select coalesce(sum(f.amount_minor), 0)::bigint as billed, coalesce(sum(f.amount_minor) filter (where f.status = 'paid'), 0)::bigint as collected
           from fees_ledger f
           join students st on st.school_id = f.school_id and st.student_id = f.student_id
          where f.school_id = $1 and f.due_date between $2::date and $3::date
            and f.head_id is not null and f.status <> 'waived'
            and ($4::uuid is null or f.head_id = $4) and ($5::uuid is null or st.class_id = $5)`,
        [who.schoolId, last.start_date, last.end_date, input.headId ?? null, input.classId ?? null]
      )
    ).rows[0];
    billed = Number(sums.billed);
    collected = Number(sums.collected);
  }
  const roll = Number((await db.query(`select count(*)::int as n from students where school_id = $1 and status = 'active' and left_on is null`, [who.schoolId])).rows[0].n);
  return {
    billedMinor: billed,
    collectedMinor: collected,
    years: sessions.map((s: { label: string; opening: number; leavers: number }) => ({ label: s.label, openingRoll: Number(s.opening), leavers: Number(s.leavers) })),
    currentRoll: roll,
    billedSession: last?.label ?? null,
    window: { from: sessions.length ? (sessions[0] as { start_date: string }).start_date : now, to: now },
  };
}

async function hiringHistory(db: Sql, who: Who, input: Extract<TwinInput, { kind: 'hiring' }>): Promise<HiringHistory> {
  const now = await today(db);
  const loads = (
    await db.query(
      `select teacher_user_id, periods_per_week, updated_at::date::text as updated
         from timetable_loads where school_id = $1 and ($2::uuid is null or subject_id = $2)`,
      [who.schoolId, input.subjectId ?? null]
    )
  ).rows as { teacher_user_id: string; periods_per_week: number; updated: string }[];
  const unavailable = Number((await db.query(`select count(distinct teacher_user_id)::int as n from timetable_unavailable where school_id = $1`, [who.schoolId])).rows[0].n);
  const idle = Number(
    (
      await db.query(
        `select count(*)::int as n from teachers t
          where t.school_id = $1
            and not exists (select 1 from timetable_loads l where l.school_id = t.school_id and l.teacher_user_id = t.user_id and ($2::uuid is null or l.subject_id = $2))`,
        [who.schoolId, input.subjectId ?? null]
      )
    ).rows[0].n
  );
  return {
    loads: loads.map((l) => ({ teacherUserId: l.teacher_user_id, periodsPerWeek: Number(l.periods_per_week) })),
    unavailableTeachers: unavailable,
    teachersWithoutLoad: idle,
    window: { from: loads.length ? loads.map((l) => l.updated).sort()[0] : now, to: now },
  };
}

async function attendanceHistory(db: Sql, who: Who): Promise<AttendanceHistory> {
  // The last twelve COMPLETE weeks (Monday to Sunday): this week, still being marked, is left out.
  const span = (await db.query(`select (date_trunc('week', ${INDIA_TODAY_SQL})::date - ${ATTENDANCE_WEEKS * 7})::text as from_day, (date_trunc('week', ${INDIA_TODAY_SQL})::date - 1)::text as to_day`)).rows[0];
  const weeks = (
    await db.query(
      `select date_trunc('week', date)::date::text as week_start, count(*)::int as marked, (count(*) filter (where status in ('present', 'late')))::int as attended
         from attendance where school_id = $1 and date >= $2::date and date <= $3::date
        group by 1 order by 1`,
      [who.schoolId, span.from_day, span.to_day]
    )
  ).rows as { week_start: string; marked: number; attended: number }[];
  return { weeks: weeks.map((w) => ({ weekStart: w.week_start, marked: Number(w.marked), attended: Number(w.attended) })), window: { from: span.from_day, to: span.to_day } };
}

export async function computeTwin(db: Sql, who: Who, input: TwinInput): Promise<TwinResult> {
  if (input.kind === 'fee_change') return feeChange(input, await feeHistory(db, who, input));
  if (input.kind === 'hiring') return hiring(input, await hiringHistory(db, who, input));
  return attendanceTarget(input, await attendanceHistory(db, who));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const shape = (r: any): StoredRun => ({ runId: r.run_id, kind: r.kind, inputs: r.inputs, result: r.result as TwinResult, window: r.data_window, createdAt: new Date(r.created_at).toISOString() });

// Runs a what-if as this person and keeps it, with its assumptions and the dates it rests on. A run that found too
// little history is kept too: the record says what was asked and why there was no figure.
export async function runTwin(db: Sql, who: Who, input: TwinInput): Promise<StoredRun> {
  if (!TWIN_ROLES.includes(who.role as never)) throw new Error('twin runs are for the principal and the school admin');
  const result = await computeTwin(db, who, input);
  const { kind: _kind, ...inputs } = input;
  const row = (
    await db.query(
      `insert into twin_runs (school_id, kind, inputs, assumptions, result, data_window, created_by)
       values ($1, $2, $3::jsonb, $4::jsonb, $5::jsonb, $6::jsonb, $7) returning *`,
      [who.schoolId, input.kind, JSON.stringify(inputs), JSON.stringify(result.assumptions), JSON.stringify(result), JSON.stringify(result.window), who.userId]
    )
  ).rows[0];
  await writeAuditLog(db, {
    schoolId: who.schoolId,
    actorUserId: who.userId,
    actorRole: who.role as never,
    eventAction: 'twin.run',
    targetType: 'twin_run',
    targetId: row.run_id,
    afterState: { kind: input.kind, notEnoughData: result.notEnoughData ? result.notEnoughData.key : null, window: result.window },
  });
  return shape(row);
}

export async function recentRuns(db: Sql, who: Who): Promise<StoredRun[]> {
  if (!TWIN_ROLES.includes(who.role as never)) return [];
  const rows = (await db.query(`select * from twin_runs where school_id = $1 order by created_at desc, run_id limit $2`, [who.schoolId, RUNS_LISTED])).rows;
  return rows.filter((r) => isTwinKind(r.kind)).map(shape);
}

// The names the question forms offer: fee heads, classes and subjects of the school, as the person's own role may read them.
export async function twinOptions(db: Sql, who: Who) {
  const rows = async (sql: string) => (await db.query(sql, [who.schoolId])).rows as { id: string; name: string }[];
  return {
    heads: await rows(`select head_id as id, name from fee_heads where school_id = $1 order by name`),
    classes: await rows(`select class_id as id, name from classes where school_id = $1 order by grade, section`),
    subjects: await rows(`select subject_id as id, name from subjects where school_id = $1 order by name`),
  };
}

