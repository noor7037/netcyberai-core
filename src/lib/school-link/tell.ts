import { withGuardianContext, withPlatformService, type FamilyClaims } from '@/lib/auth/db';
import { COMPLAINT_ESCALATE_JOB } from '@/lib/complaints/complaints';
import type { EventAnswer, LeaveReason, TellSchool } from '@/lib/contracts/school-link';
import { jobQueue } from '@/lib/jobs/pg-queue';

// School Link, what a parent tells the school (C689): a child's leave, a complaint, and coming or not to an event. As
// the guardian the connect code was made for; the database decides and writes each one (c689_one_parent_app.sql), so
// nothing here can write a school's row by itself.

type Claims = FamilyClaims;

// The child's leave notes not over yet and the complaints raised from the app; null for a part the school has off.
export async function readTold(claims: Claims, linkId: string, studentId: string): Promise<TellSchool> {
  return withGuardianContext(claims, linkId, async (db) => {
    const on = (await db.query(`select public.guardian_self('attendance') is not null as leave, public.guardian_self('complaints') is not null as complaints,
                                       $1::uuid = any (public.guardian_student_ids()) as mine`, [studentId])).rows[0] as { leave: boolean; complaints: boolean; mine: boolean };
    const leave = on.leave && on.mine ? (await db.query(`select leave_id, from_day::text, to_day::text, reason from public.guardian_leave_notes($1)`, [studentId])).rows : null;
    const complaints = on.complaints && on.mine ? (await db.query(`select complaint_id, summary, status, opened_on::text, closed_on::text, closing_note from public.guardian_complaints($1)`, [studentId])).rows : null;
    return {
      leave: leave && (leave as { leave_id: string; from_day: string; to_day: string; reason: LeaveReason }[]).map((r) => ({ leaveId: r.leave_id, from: r.from_day, to: r.to_day, reason: r.reason })),
      complaints:
        complaints &&
        (complaints as { complaint_id: string; summary: string; status: 'open' | 'closed'; opened_on: string; closed_on: string | null; closing_note: string | null }[]).map((r) => ({
          complaintId: r.complaint_id,
          text: r.summary,
          status: r.status,
          openedOn: r.opened_on,
          closedOn: r.closed_on,
          answer: r.closing_note,
        })),
    };
  });
}

export type LeaveResult = 'recorded' | 'already' | 'bad_days' | 'not_found';
export async function tellLeave(claims: Claims, linkId: string, input: { studentId: string; from: string; to: string; reason: LeaveReason }): Promise<LeaveResult> {
  return withGuardianContext(claims, linkId, async (db) => (await db.query(`select public.guardian_leave_tell($1, $2, $3, $4) as r`, [input.studentId, input.from, input.to, input.reason])).rows[0].r as LeaveResult);
}

export async function takeBackLeave(claims: Claims, linkId: string, leaveId: string): Promise<'withdrawn' | 'not_found'> {
  return withGuardianContext(claims, linkId, async (db) => (await db.query(`select public.guardian_leave_withdraw($1) as r`, [leaveId])).rows[0].r as 'withdrawn' | 'not_found');
}

export async function answerEvent(claims: Claims, linkId: string, input: { studentId: string; eventId: string; answer: EventAnswer }): Promise<'recorded' | 'not_found'> {
  return withGuardianContext(claims, linkId, async (db) => (await db.query(`select public.guardian_event_answer($1, $2, $3) as r`, [input.eventId, input.studentId, input.answer])).rows[0].r as 'recorded' | 'not_found');
}

export type ComplaintResult = 'recorded' | 'already' | 'too_many' | 'words' | 'not_found';
// Once the complaint is saved, the same reminder the office's own complaints have is set for the time it is due by. Sent
// again, it is set again: its key keeps it to one, and a first try that stopped half way is made whole.
export async function raiseComplaint(claims: Claims, linkId: string, input: { studentId: string; text: string }, queue: Pick<typeof jobQueue, 'enqueue'> = jobQueue): Promise<ComplaintResult> {
  const made = await withGuardianContext(claims, linkId, async (db, link) => ({
    schoolId: link.schoolId,
    ...((await db.query(`select result, complaint_id, due_at from public.guardian_complaint_open($1, $2)`, [input.studentId, input.text])).rows[0] as { result: ComplaintResult; complaint_id: string | null; due_at: Date | null }),
  }));
  if (made.complaint_id && made.due_at) {
    const complaintId = made.complaint_id;
    const runAt = new Date(made.due_at);
    await withPlatformService((db) => queue.enqueue(db, { type: COMPLAINT_ESCALATE_JOB, payload: { complaintId }, idempotencyKey: `complaint.escalate:${complaintId}`, schoolId: made.schoolId, runAt }));
  }
  return made.result;
}
