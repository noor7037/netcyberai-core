import type { PoolClient } from 'pg';
import { writeAuditLog } from '@/lib/audit/log';
import type { StaffRole } from '@/lib/auth/types';
import { monthRaisedFor } from './dues';
import { FINANCE } from './structures';

// Who uses an optional head such as transport or hostel (C696). A row is one child on one head from a month; it is
// ended, never changed or deleted, so a month already raised can still be explained. Every function runs in the
// caller's own tenant transaction; row level security lets only the finance roles read or write.

type Actor = { schoolId: string; userId: string; role: StaffRole };
const ON_ROLL = `('active', 'pending_consent')`;

// `on`: ticked now (a row that has not been ended). `from_month` is "2026-07" for a ticked child.
export type HeadStudent = { student_id: string; name: string; on: boolean; from_month: string | null };

// The children of a class, through the billing function so the accountant also sees those waiting for consent.
export async function studentsOnHead(db: PoolClient, schoolId: string, headId: string, classId: string): Promise<HeadStudent[]> {
  const { rows } = await db.query(
    `select s.student_id, s.name, u.use_id is not null as "on", to_char(u.from_month, 'YYYY-MM') as from_month
       from fee_billing_students() s
       left join fee_head_students u on u.school_id = s.school_id and u.student_id = s.student_id and u.head_id = $3 and u.to_month is null
      where s.school_id = $1 and s.class_id = $2 and s.status in ${ON_ROLL}
      order by s.name, s.student_id`,
    [schoolId, classId, headId]
  );
  return rows;
}

// How many children of the school use each head now.
export async function headUseCounts(db: PoolClient, schoolId: string): Promise<Record<string, number>> {
  const { rows } = await db.query(
    `select u.head_id, count(*)::int as n from fee_head_students u
       join fee_billing_students() s on s.school_id = u.school_id and s.student_id = u.student_id and s.status in ${ON_ROLL}
      where u.school_id = $1 and u.to_month is null group by u.head_id`,
    [schoolId]
  );
  return Object.fromEntries((rows as { head_id: string; n: number }[]).map((r) => [r.head_id, r.n]));
}

export type SetHeadStudentsResult = { ok: true; added: number; ended: number; monthRaised: boolean } | { ok: false; reason: 'not_allowed' | 'unknown_head' | 'unknown_class' | 'unknown_student' | 'month' };

// The ticks of one class, as saved: a newly ticked child starts from `fromMonth`; an unticked one is charged up to the
// month before it. A child already ticked keeps the month they started, unless an earlier month is chosen for a child
// whose start is still later than it. `monthRaised`: that month's dues are on the ledger already, so it must be raised or
// checked again for the change to reach it.
export async function setHeadStudents(db: PoolClient, actor: Actor, input: { headId: string; classId: string; studentIds: readonly string[]; fromMonth: string }): Promise<SetHeadStudentsResult> {
  if (!FINANCE.includes(actor.role)) return { ok: false, reason: 'not_allowed' };
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(input.fromMonth)) return { ok: false, reason: 'month' };
  // Two people saving the same head wait for each other.
  await db.query(`select pg_advisory_xact_lock(hashtext($1))`, [`head-students:${actor.schoolId}:${input.headId}`]);
  // A head every child pays has no list.
  if (!(await db.query(`select 1 from fee_heads where school_id = $1 and head_id = $2 and not is_mandatory and is_active`, [actor.schoolId, input.headId])).rows[0]) return { ok: false, reason: 'unknown_head' };
  if (!(await db.query(`select 1 from classes where school_id = $1 and class_id = $2`, [actor.schoolId, input.classId])).rows[0]) return { ok: false, reason: 'unknown_class' };
  const now = await studentsOnHead(db, actor.schoolId, input.headId, input.classId);
  const ticked = new Set(input.studentIds);
  const known = new Set(now.map((s) => s.student_id));
  if ([...ticked].some((id) => !known.has(id))) return { ok: false, reason: 'unknown_student' };

  const later = (s: HeadStudent) => s.on && s.from_month !== null && s.from_month > input.fromMonth;
  const add = now.filter((s) => ticked.has(s.student_id) && (!s.on || later(s))).map((s) => s.student_id);
  const unticked = now.filter((s) => s.on && !ticked.has(s.student_id)).map((s) => s.student_id);
  // A later start that is moved earlier is ended as never charged, then started again.
  const moved = now.filter((s) => ticked.has(s.student_id) && later(s)).map((s) => s.student_id);
  if (moved.length) await db.query(`update fee_head_students set to_month = (from_month - interval '1 month')::date, ended_by = $4, ended_at = now() where school_id = $1 and head_id = $2 and student_id = any($3::uuid[]) and to_month is null`, [actor.schoolId, input.headId, moved, actor.userId]);
  if (unticked.length) await db.query(`update fee_head_students set to_month = ($4::date - interval '1 month')::date, ended_by = $5, ended_at = now() where school_id = $1 and head_id = $2 and student_id = any($3::uuid[]) and to_month is null`, [actor.schoolId, input.headId, unticked, `${input.fromMonth}-01`, actor.userId]);
  if (add.length) await db.query(`insert into fee_head_students (school_id, head_id, student_id, from_month, added_by) select $1, $2, n, $3, $4 from unnest($5::uuid[]) as n`, [actor.schoolId, input.headId, `${input.fromMonth}-01`, actor.userId, add]);
  if (add.length || unticked.length) await writeAuditLog(db, { schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'fees.head_students_set', targetType: 'fee_heads', targetId: input.headId, beforeState: undefined, afterState: { classId: input.classId, fromMonth: input.fromMonth, added: add.length, ended: unticked.length } });
  const changed = [...add, ...unticked];
  return { ok: true, added: add.length, ended: unticked.length, monthRaised: changed.length > 0 && (await monthRaisedFor(db, actor.schoolId, now.map((s) => s.student_id), input.fromMonth)) };
}
