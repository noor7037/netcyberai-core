import type { PoolClient } from 'pg';
import type { StaffRole } from '@/lib/auth/types';
import { canWriteMasterData } from '@/lib/auth/require-app-session';
import { writeAuditLog, writeAuditLogs } from '@/lib/audit/log';
import { openDues } from '@/lib/fees/payments';
import { indiaDate, isIsoDate } from '@/lib/time/india';
import { findRollClash } from './roll-clash';
import { isLeaveReason, type LeaveReason } from './leave-reasons';

// The office marks a child as left, and brings back a child who returns (C700). A child who left keeps their class and
// roll number on the record, as a promotion leaves them; their past (marks, attendance, fees) stays as it was. Runs in
// the office's own session: row level security decides the rest.

export type DepartureActor = { schoolId: string; userId: string; role: StaffRole };
export const MARK_LEFT_MAX = 100;

export type LeavingChild = {
  studentId: string;
  name: string;
  status: string;
  onRoll: boolean;
  owedMinor: number; // open dues of this child, paise
  leftOn: string | null;
  reason: LeaveReason | null; // null: still here, or marked by a promotion
  classId: string | null;
  rollNo: string | null;
};

const ON_ROLL = ['active', 'pending_consent'];

export async function leavingPreview(db: PoolClient, schoolId: string, studentIds: readonly string[]): Promise<LeavingChild[]> {
  const { rows } = await db.query(
    `select s.student_id, s.name, s.status::text as status, s.left_on::text as left_on, s.class_id, s.roll_no, d.reason
       from students s left join student_departures d on d.school_id = s.school_id and d.student_id = s.student_id and d.back_at is null
      where s.school_id = $1 and s.student_id = any($2::uuid[])
      order by s.name, s.student_id`,
    [schoolId, studentIds]
  );
  const out: LeavingChild[] = [];
  for (const r of rows) {
    const onRoll = ON_ROLL.includes(r.status);
    const dues = await openDues(db, schoolId, r.student_id, 'student');
    out.push({
      studentId: r.student_id,
      name: r.name,
      status: r.status,
      onRoll,
      owedMinor: dues.reduce((sum, d) => sum + d.balance_minor, 0),
      leftOn: onRoll ? null : r.left_on,
      reason: onRoll ? null : r.reason,
      classId: r.class_id,
      rollNo: r.roll_no,
    });
  }
  return out;
}

export type MarkLeftResult =
  | { ok: true; left: string[]; already: string[] }
  | { ok: false; reason: 'not_allowed' | 'no_children' | 'too_many' | 'bad_date' | 'future' | 'before_joined' | 'reason' | 'unknown_student' };

export async function markLeft(db: PoolClient, actor: DepartureActor, input: { studentIds: readonly string[]; leftOn: string; reason: string }): Promise<MarkLeftResult> {
  if (!canWriteMasterData(actor.role)) return { ok: false, reason: 'not_allowed' };
  const ids = [...new Set(input.studentIds)];
  if (ids.length === 0) return { ok: false, reason: 'no_children' };
  if (ids.length > MARK_LEFT_MAX) return { ok: false, reason: 'too_many' };
  if (!isIsoDate(input.leftOn)) return { ok: false, reason: 'bad_date' };
  if (input.leftOn > indiaDate()) return { ok: false, reason: 'future' };
  if (!isLeaveReason(input.reason)) return { ok: false, reason: 'reason' };

  // The lock a promotion takes first, so the two never move the same child at once.
  await db.query(`select pg_advisory_xact_lock(hashtext($1))`, [`sessions:${actor.schoolId}`]);
  const { rows } = await db.query(
    `select student_id, status::text as status, class_id, roll_no, joined_on::text as joined_on from students
      where school_id = $1 and student_id = any($2::uuid[]) order by student_id for update`,
    [actor.schoolId, ids]
  );
  if (rows.length !== ids.length) return { ok: false, reason: 'unknown_student' };
  const leaving = rows.filter((r) => ON_ROLL.includes(r.status));
  const already = rows.filter((r) => !ON_ROLL.includes(r.status)).map((r) => r.student_id as string);
  if (leaving.some((r) => r.joined_on && input.leftOn < r.joined_on)) return { ok: false, reason: 'before_joined' };
  if (leaving.length === 0) return { ok: true, left: [], already };

  const leavingIds = leaving.map((r) => r.student_id as string);
  await db.query(
    `insert into student_departures (school_id, student_id, left_on, reason, from_status, from_class_id, from_roll_no, recorded_by)
     select school_id, student_id, $3, $4, status, class_id, roll_no, $5 from students where school_id = $1 and student_id = any($2::uuid[])`,
    [actor.schoolId, leavingIds, input.leftOn, input.reason, actor.userId]
  );
  const status = input.reason === 'another_school' ? 'transferred' : 'inactive';
  await db.query(`update students set status = $3, left_on = $4, updated_at = now() where school_id = $1 and student_id = any($2::uuid[])`, [actor.schoolId, leavingIds, status, input.leftOn]);
  // Ids, the date and the reason's code, never a name (C224).
  await writeAuditLogs(
    db,
    leaving.map((r) => ({
      schoolId: actor.schoolId,
      actorUserId: actor.userId,
      actorRole: actor.role,
      eventAction: 'student.left',
      targetType: 'students',
      targetId: r.student_id,
      beforeState: { status: r.status },
      afterState: { status, left_on: input.leftOn, reason: input.reason },
    }))
  );
  return { ok: true, left: leavingIds, already };
}

export type BringBackResult =
  | { ok: true; status: 'active' | 'pending_consent' }
  | { ok: false; reason: 'not_allowed' | 'unknown_student' | 'not_left' | 'unknown_class' }
  | { ok: false; reason: 'roll_taken'; clash: string };

export async function bringBack(db: PoolClient, actor: DepartureActor, input: { studentId: string; classId: string; rollNo: string | null }): Promise<BringBackResult> {
  if (!canWriteMasterData(actor.role)) return { ok: false, reason: 'not_allowed' };
  await db.query(`select pg_advisory_xact_lock(hashtext($1))`, [`sessions:${actor.schoolId}`]);
  const child = (await db.query(`select status::text as status from students where school_id = $1 and student_id = $2 for update`, [actor.schoolId, input.studentId])).rows[0];
  if (!child) return { ok: false, reason: 'unknown_student' };
  if (ON_ROLL.includes(child.status)) return { ok: false, reason: 'not_left' };
  if (!(await db.query(`select 1 from classes where school_id = $1 and class_id = $2`, [actor.schoolId, input.classId])).rows[0]) return { ok: false, reason: 'unknown_class' };
  const rollNo = input.rollNo?.trim() || null;
  const clash = await findRollClash(db, actor.schoolId, input.classId, rollNo, input.studentId);
  if (clash) return { ok: false, reason: 'roll_taken', clash };
  const granted = (await db.query(`select public.student_required_consents_granted($1, $2) as yes`, [actor.schoolId, input.studentId])).rows[0]?.yes === true;
  const status = granted ? 'active' : 'pending_consent';
  await db.query(`update students set status = $3, left_on = null, class_id = $4, roll_no = $5, updated_at = now() where school_id = $1 and student_id = $2`, [actor.schoolId, input.studentId, status, input.classId, rollNo]);
  // A child marked by a promotion has no record here to close.
  await db.query(`update student_departures set back_at = now(), back_by = $3 where school_id = $1 and student_id = $2 and back_at is null`, [actor.schoolId, input.studentId, actor.userId]);
  await writeAuditLog(db, {
    schoolId: actor.schoolId,
    actorUserId: actor.userId,
    actorRole: actor.role,
    eventAction: 'student.back',
    targetType: 'students',
    targetId: input.studentId,
    beforeState: { status: child.status },
    afterState: { status, classId: input.classId },
  });
  return { ok: true, status };
}
