import type { PoolClient } from 'pg';
import { writeAuditLog } from '@/lib/audit/log';
import type { StaffRole } from '@/lib/auth/types';
import { classLabel } from '@/lib/frameworks/class-label';
import { queueWhatsAppMessage, type QueueLike } from '@/lib/whatsapp/gate';
import { normalizePhone } from '@/lib/whatsapp/phone';
import { DECIDE_ROLES } from './catalog';
import type { DraftResult, GateReason } from './store';

// Deciding a draft (C570): only the principal. Rejecting ends it. Approving hands the words to the WhatsApp send-gate for
// each guardian of the child, the very way "Tell the family" does (queueWhatsAppMessage with the class notice's words), so
// consent, STOP, quiet hours, the pilot rule and the budget all still apply. The gate's own reason for each message it
// holds back is kept on the draft and shown to the principal; a draft where the gate queued nothing is "approved" and
// says why, never "sent". Nothing here is sent by the app itself.

type Actor = { schoolId: string; userId: string; role: StaffRole };
export type DecideResult =
  | { ok: true; state: 'sent' | 'approved' | 'rejected'; result: DraftResult }
  | { ok: false; reason: 'not_allowed' | 'not_found' | 'already_decided' };

const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim();
const EMPTY: DraftResult = { queued: 0, held: 0, withoutNumber: 0, reasons: [] };

export async function decideDraft(db: PoolClient, queue: QueueLike, actor: Actor, draftId: string, decision: 'approve' | 'reject'): Promise<DecideResult> {
  if (!DECIDE_ROLES.includes(actor.role)) return { ok: false, reason: 'not_allowed' };
  const draft = (await db.query(
    `select d.rule_key, d.student_id, d.class_id, d.body, d.state, c.name as class_name, c.section from automation_drafts d
       join classes c on c.school_id = d.school_id and c.class_id = d.class_id where d.school_id = $1 and d.draft_id = $2 for update of d`,
    [actor.schoolId, draftId]
  )).rows[0];
  if (!draft) return { ok: false, reason: 'not_found' };
  if (draft.state !== 'waiting') return { ok: false, reason: 'already_decided' };

  let state: 'sent' | 'approved' | 'rejected' = 'rejected';
  let result = EMPTY;
  if (decision === 'approve') {
    // One row for each guardian of the child (a parent on two numbers is told once on each number the record holds).
    const guardians = (await db.query(
      `select p.parent_id, p.phone from students s join parent_student_map m on m.school_id = s.school_id and m.student_id = s.student_id
         join parents p on p.school_id = m.school_id and p.parent_id = m.parent_id
        where s.school_id = $1 and s.student_id = $2 and s.status = 'active' order by p.created_at, p.parent_id`,
      [actor.schoolId, draft.student_id]
    )).rows as { parent_id: string; phone: string | null }[];
    const told = new Set<string>();
    const reasons: GateReason[] = [];
    let queued = 0;
    let held = 0;
    let withoutNumber = 0;
    for (const g of guardians) {
      const phone = normalizePhone(String(g.phone ?? ''));
      if (!phone) {
        withoutNumber += 1;
        continue;
      }
      if (told.has(phone)) continue;
      told.add(phone);
      const r = await queueWhatsAppMessage(db, queue, {
        schoolId: actor.schoolId, studentId: draft.student_id, parentId: g.parent_id, purpose: 'operational_communication', toPhone: phone,
        templateName: 'class_notice', templateParams: { class: classLabel(draft.class_name, draft.section) ?? draft.class_name ?? 'All classes', notice: oneLine(draft.body) },
        dedupeKey: `automation:${draftId}:${g.parent_id}`,
      });
      if (r.status === 'queued') queued += 1;
      else {
        held += 1;
        if (!reasons.some((x) => x.status === r.status && x.reason === r.reason)) reasons.push({ status: r.status, reason: r.reason });
      }
    }
    result = { queued, held, withoutNumber, reasons };
    state = queued > 0 ? 'sent' : 'approved';
  }
  await db.query(`update automation_drafts set state = $3, decided_by = $4, decided_at = now(), result = $5::jsonb where school_id = $1 and draft_id = $2`, [actor.schoolId, draftId, state, actor.userId, JSON.stringify(result)]);
  // The decision, the rule and what the gate did: never the words, a name or a number.
  await writeAuditLog(db, {
    schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'automation.draft_decided', targetType: 'automation_drafts', targetId: draftId,
    beforeState: { state: 'waiting' }, afterState: { decision, rule: draft.rule_key, state, queued: result.queued, held: result.held, withoutNumber: result.withoutNumber, gate: result.reasons.map((x) => x.status) },
  });
  return { ok: true, state, result };
}
