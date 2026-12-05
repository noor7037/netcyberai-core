import type { PoolClient } from 'pg';
import { NextResponse } from 'next/server';
import { writeAuditLog } from '@/lib/audit/log';
import type { SessionRole } from '@/lib/auth/types';
import { jsonError } from '@/lib/frameworks/route';
import { DECIDERS, NOTE_MAX } from './rules';

// Career Graph scaffold (C574). Dark: the platform switch career.enabled is false until the founder's decisions
// are made (docs/17 row 30), and every route answers 409 blocked_pending_decision while it is. No model is called.

export const BLOCKED = 'blocked_pending_decision';

export async function careerEnabled(db: Pick<PoolClient, 'query'>): Promise<boolean> {
  return (await db.query(`select public.career_enabled() as on`)).rows[0]?.on === true;
}

// The platform switch, after the route's own checkModuleAccess (role and the school's module): 409 while it is off.
export async function darkRefusal(db: Pick<PoolClient, 'query'>): Promise<NextResponse | null> {
  return (await careerEnabled(db)) ? null : jsonError(409, BLOCKED, { code: BLOCKED });
}

export type SuggestionRow = {
  suggestionId: string;
  studentId: string;
  studentName: string;
  clusterName: string;
  ruleVersion: number;
  evidence: unknown;
  state: 'draft' | 'approved' | 'rejected';
  decisionNote: string | null;
  decidedAt: string | null;
};

export const SUGGESTIONS_MAX = 500;

// What the database lets this person read: the office, every suggestion; a teacher, an approved one of a child in
// their own classes. Never ordered by anything that ranks a child: by class, then name.
export async function listSuggestions(db: Pick<PoolClient, 'query'>): Promise<SuggestionRow[]> {
  const { rows } = await db.query(
    `select g.suggestion_id, g.student_id, s.name as student_name, c.name as cluster_name, g.rule_version, g.evidence, g.state, g.decision_note, g.decided_at
       from career_suggestions g
       join students s on s.school_id = g.school_id and s.student_id = g.student_id
       join career_clusters c on c.framework_id = g.framework_id and c.cluster_id = g.cluster_id
      order by (g.state <> 'draft'), s.name, g.suggestion_id
      limit ${SUGGESTIONS_MAX}`
  );
  return rows.map((r) => ({
    suggestionId: r.suggestion_id,
    studentId: r.student_id,
    studentName: r.student_name,
    clusterName: r.cluster_name,
    ruleVersion: r.rule_version,
    evidence: r.evidence,
    state: r.state,
    decisionNote: r.decision_note,
    decidedAt: r.decided_at ? new Date(r.decided_at).toISOString() : null,
  }));
}

type Actor = { schoolId: string; userId: string; role: SessionRole };
export type Decided = { ok: true } | { ok: false; reason: 'not_allowed' | 'note_needed' | 'not_found' | 'already_decided' };

// A person's decision on a draft, with the reason in words. The audit row names the suggestion and the decision,
// never the child or the words.
export async function decideSuggestion(db: PoolClient, actor: Actor, input: { suggestionId: string; decision: string; note: unknown }): Promise<Decided> {
  if (!DECIDERS.includes(actor.role)) return { ok: false, reason: 'not_allowed' };
  const note = typeof input.note === 'string' ? input.note.trim() : '';
  if (!note || note.length > NOTE_MAX || (input.decision !== 'approved' && input.decision !== 'rejected')) return { ok: false, reason: 'note_needed' };
  const found = await db.query(`select state from career_suggestions where suggestion_id = $1 for update`, [input.suggestionId]);
  if (found.rows.length === 0) return { ok: false, reason: 'not_found' };
  if (found.rows[0].state !== 'draft') return { ok: false, reason: 'already_decided' };
  await db.query(`update career_suggestions set state = $2, decided_by = $3, decided_at = now(), decision_note = $4 where suggestion_id = $1`, [input.suggestionId, input.decision, actor.userId, note]);
  await writeAuditLog(db, { schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'career.suggestion_decided', targetType: 'career_suggestions', targetId: input.suggestionId, afterState: { decision: input.decision } });
  return { ok: true };
}

export type NoteAdded = { ok: true; noteId: string } | { ok: false; reason: 'not_allowed' | 'say_what' | 'not_found' };

export async function addCounsellorNote(db: PoolClient, actor: Actor, input: { studentId: string; body: unknown }): Promise<NoteAdded> {
  if (!DECIDERS.includes(actor.role)) return { ok: false, reason: 'not_allowed' };
  const body = typeof input.body === 'string' ? input.body.trim() : '';
  if (!body || body.length > NOTE_MAX) return { ok: false, reason: 'say_what' };
  const student = await db.query(`select 1 from students where student_id = $1`, [input.studentId]);
  if (student.rows.length === 0) return { ok: false, reason: 'not_found' };
  const noteId = (await db.query(`insert into career_counsellor_notes (school_id, student_id, author_user_id, body) values ($1, $2, $3, $4) returning note_id`, [actor.schoolId, input.studentId, actor.userId, body])).rows[0].note_id as string;
  // That a note was added, for which child: never the words.
  await writeAuditLog(db, { schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'career.note_added', targetType: 'career_counsellor_notes', targetId: noteId, afterState: { studentId: input.studentId } });
  return { ok: true, noteId };
}
