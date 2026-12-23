import type { PoolClient } from 'pg';
import { ENTRIES_WITH_PAID, INDIA_TODAY_SQL, feeIsOverdueSql } from '@/lib/fees/overdue';

// What the student page's Attendance, Marks and Fees tabs show (C578): read from the rows that exist, in the reader's own
// session, so row level security decides what a role sees (a teacher reads only the children of her own classes, and the
// fees only the finance roles). A part that cannot be read is `null` ("could not be read"), never a zero.
type Sql = Pick<PoolClient, 'query'>;

export type AttendanceSummary = { days: number; present: number; absent: number; late: number; leave: number; since: string };
export type MarkLine = { exam: string; subject: string; kind: 'score' | 'absent' | 'exempt'; score: number | null; max: number };
export type FeesSummaryOfStudent = { entries: number; billedMinor: number; paidMinor: number; overdueMinor: number };
export type StudentOverview = { attendance: AttendanceSummary | null; marks: MarkLine[] | null; fees: FeesSummaryOfStudent | null | 'hidden' };

export const OVERVIEW_DAYS = 30;
// The roles that open the fee desk: only they are shown a child's fees here.
export const FEES_ROLES: readonly string[] = ['principal', 'school_admin', 'accountant'];

const quiet = async <T,>(label: string, run: () => Promise<T>): Promise<T | null> => {
  try {
    return await run();
  } catch (err) {
    console.error(`[student-overview] ${label} could not be read`, err instanceof Error ? err.name : 'error');
    return null;
  }
};

export async function studentOverview(db: Sql, schoolId: string, studentId: string, role: string): Promise<StudentOverview> {
  const attendance = await quiet('attendance', async () => {
    const { rows } = await db.query(
      `select (${INDIA_TODAY_SQL} - ${OVERVIEW_DAYS})::text as since,
              count(*) filter (where status = 'present')::int as present, count(*) filter (where status = 'absent')::int as absent,
              count(*) filter (where status = 'late')::int as late, count(*) filter (where status = 'leave')::int as leave, count(*)::int as days
         from attendance where school_id = $1 and student_id = $2 and date > ${INDIA_TODAY_SQL} - ${OVERVIEW_DAYS}`,
      [schoolId, studentId]
    );
    const r = rows[0];
    return { days: Number(r.days), present: Number(r.present), absent: Number(r.absent), late: Number(r.late), leave: Number(r.leave), since: String(r.since) } as AttendanceSummary;
  });
  const marks = await quiet('marks', async () => {
    const { rows } = await db.query(
      `select e.name as exam, s.name as subject, m.kind, m.score::float8 as score, m.max_score::float8 as max
         from marks m join exams e on e.school_id = m.school_id and e.exam_id = m.exam_id join subjects s on s.school_id = m.school_id and s.subject_id = m.subject_id
        where m.school_id = $1 and m.student_id = $2 order by e.date desc nulls last, e.name, s.name limit 40`,
      [schoolId, studentId]
    );
    return rows as MarkLine[];
  });
  let fees: StudentOverview['fees'] = 'hidden';
  if (FEES_ROLES.includes(role)) {
    fees = await quiet('fees', async () => {
      const { rows } = await db.query(
        `select count(*)::int as entries, coalesce(sum(x.amount_minor), 0)::bigint as billed, coalesce(sum(x.paid), 0)::bigint as paid,
                coalesce(sum(x.amount_minor - x.paid) filter (where ${feeIsOverdueSql('x.')}), 0)::bigint as overdue
           from (${ENTRIES_WITH_PAID} and l.student_id = $2) x where x.status::text <> 'waived'`,
        [schoolId, studentId]
      );
      const r = rows[0];
      return { entries: Number(r.entries), billedMinor: Number(r.billed), paidMinor: Number(r.paid), overdueMinor: Number(r.overdue) } as FeesSummaryOfStudent;
    });
  }
  return { attendance, marks, fees };
}
