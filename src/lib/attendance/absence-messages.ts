import type { PoolClient } from 'pg';
import type { SendWhatsAppMessageParams } from '@/lib/whatsapp/gate';

// What a parent is told on WhatsApp about today's mark, and how a wrong tap is kept from reaching them (C713).
//
//   - An absence message waits as long as a mark may be corrected freely, and the mark is read again when it goes
//     (markMessageStop, called by the send-gate). A mark put right by then: nothing leaves.
//   - If "absent" may already have reached the parent and the mark becomes present or late, a second message says the
//     child was at school. If the child is then marked absent after all, the parent is told that too: the last message
//     a parent holds must match the mark.
//   - Changing absent to leave sends nothing: the child was not at school either way.
//
// The messages about one mark and one parent are numbered 1, 2, 3 in their dedupe keys. Nothing here sends: the gate
// imports this file, so this file takes only its types.

export const FREE_EDIT_WINDOW_MINUTES = 10;
export const ABSENT_TEMPLATE = 'attendance_absence_notification';
export const WAS_HERE_TEMPLATE = 'attendance_absence_corrected';
// After this many messages about one mark the parent hears no more by WhatsApp, however often it is changed.
export const MAX_MARK_MESSAGES = 6;

type Db = Pick<PoolClient, 'query'>;
type Kind = 'absence' | 'corrected';
type Mark = { schoolId: string; attendanceId: string; studentId: string };
type Guardian = { parent_id: string; phone: string };
type QueuedMessage = Omit<SendWhatsAppMessageParams, 'queuedLogId'>;

const AT_SCHOOL: readonly string[] = ['present', 'late'];
export const MAY_HAVE_REACHED: readonly string[] = ['uncertain', 'sent', 'delivered', 'read'];
const TEMPLATE: Record<Kind, string> = { absence: ABSENT_TEMPLATE, corrected: WAS_HERE_TEMPLATE };
// The first message keeps the key it has always had.
const keyOf = (kind: Kind, attendanceId: string, parentId: string, n: number) => `attendance_${kind}:${attendanceId}:${parentId}${n === 1 ? '' : `:${n}`}`;
const KEY = /^attendance_(absence|corrected):([0-9a-f-]{36}):([0-9a-f-]{36})(?::\d+)?$/;

// What this parent has been told about this mark so far, oldest first, and the next free number.
async function toldSoFar(db: Db, schoolId: string, attendanceId: string, parentId: string): Promise<{ last: { kind: Kind; status: string } | null; next: number }> {
  const asked = Array.from({ length: MAX_MARK_MESSAGES }, (_, i) => i + 1).flatMap((n) => (['absence', 'corrected'] as const).map((kind) => ({ n, kind, key: keyOf(kind, attendanceId, parentId, n) })));
  // A message the office sent again after a failure is a row of its own (retry.ts): where that one got to counts.
  const { rows } = await db.query(
    `select a.n, a.kind, coalesce(again.status, d.status) as status
       from unnest($2::int[], $3::text[], $4::text[]) as a(n, kind, key)
       cross join lateral public.communication_log_dedupe($1, a.key) d
       left join lateral public.communication_log_dedupe($1, 'retry:' || d.log_id::text || ':1') again on true
      order by a.n`,
    [schoolId, asked.map((a) => a.n), asked.map((a) => a.kind), asked.map((a) => a.key)]
  );
  // A message that was stopped or that failed told the parent nothing.
  const told = (rows as { kind: Kind; status: string }[]).filter((r) => r.status === 'queued' || MAY_HAVE_REACHED.includes(r.status));
  return { last: told.at(-1) ?? null, next: rows.length === 0 ? 1 : Number(rows[rows.length - 1].n) + 1 };
}

const message = (kind: Kind, mark: Mark, guardian: Guardian, about: { child: string; day: string }, n: number, now: Date): QueuedMessage => ({
  schoolId: mark.schoolId,
  studentId: mark.studentId,
  purpose: 'operational_communication',
  toPhone: guardian.phone,
  templateName: TEMPLATE[kind],
  templateParams: { child: about.child, date: about.day },
  dedupeKey: keyOf(kind, mark.attendanceId, guardian.parent_id, n),
  parentId: guardian.parent_id,
  // "Absent" waits out the free correction window. The message that puts it right goes at once.
  ...(kind === 'absence' ? { notBefore: new Date(now.getTime() + FREE_EDIT_WINDOW_MINUTES * 60_000) } : {}),
});

// The messages a mark calls for, now that it is saved as `status`. `isNew`: the mark was made just now, so no earlier
// message about it can exist. One per guardian whose link to the child still
// stands: consent is the child's, read by the gate.
export async function messagesForMark(db: Db, mark: Mark, status: string, isNew: boolean, now: Date = new Date()): Promise<QueuedMessage[]> {
  const kind: Kind | null = status === 'absent' ? 'absence' : AT_SCHOOL.includes(status) && !isNew ? 'corrected' : null;
  if (!kind) return [];
  const guardians = (await db.query(
    `select p.parent_id, p.phone from parent_student_map psm
     join parents p on p.school_id = psm.school_id and p.parent_id = psm.parent_id
     where psm.school_id = $1 and psm.student_id = $2 and p.merged_into is null
       and psm.verification_status::text not in ('tombstoned', 'withdrawn', 'expired')`,
    [mark.schoolId, mark.studentId]
  )).rows as Guardian[];
  if (guardians.length === 0) return [];
  // What the message says (C184): the child's first name and the day, nothing more.
  const about = (await db.query(
    `select split_part(btrim(s.name), ' ', 1) as child, to_char(a.date, 'DD-MM-YYYY') as day from attendance a join students s on s.school_id = a.school_id and s.student_id = a.student_id where a.school_id = $1 and a.attendance_id = $2`,
    [mark.schoolId, mark.attendanceId]
  )).rows[0] as { child: string; day: string } | undefined;
  const out: QueuedMessage[] = [];
  for (const g of guardians) {
    const told = isNew ? { last: null, next: 1 } : await toldSoFar(db, mark.schoolId, mark.attendanceId, g.parent_id);
    if (told.next > MAX_MARK_MESSAGES) continue;
    const needed = kind === 'absence' ? told.last?.kind !== 'absence' : told.last?.kind === 'absence' && MAY_HAVE_REACHED.includes(told.last.status);
    if (needed) out.push(message(kind, mark, g, { child: about?.child ?? '', day: about?.day ?? '' }, told.next, now));
  }
  return out;
}

// --- For the send-gate, as the platform role ---------------------------

type LoggedMessage = { schoolId: string; templateName: string | null; dedupeKey: string | null };
type MarkNow = { kind: Kind; parentId: string; attendanceId: string; studentId: string | null; status: string | null };

// The mark a queued message speaks of, as it stands now; null for a message about anything else. The mark is held
// until this step commits, so that a correction and a send cannot cross: one of them always sees the other.
async function markOf(db: Db, m: LoggedMessage): Promise<MarkNow | null> {
  if (m.templateName !== ABSENT_TEMPLATE && m.templateName !== WAS_HERE_TEMPLATE) return null;
  let key = m.dedupeKey;
  for (let i = 0; i < 5 && key?.startsWith('retry:'); i += 1) {
    key = (await db.query(`select dedupe_key from communication_log where school_id = $1 and log_id::text = $2`, [m.schoolId, key.split(':')[1]])).rows[0]?.dedupe_key ?? null;
  }
  const parts = KEY.exec(key ?? '');
  if (!parts) return null;
  const row = (await db.query(`select student_id, status from attendance where school_id = $1 and attendance_id = $2::uuid for share`, [m.schoolId, parts[2]])).rows[0];
  return { kind: parts[1] as Kind, attendanceId: parts[2], parentId: parts[3], studentId: row?.student_id ?? null, status: row?.status ?? null };
}

// Why a message about a mark must not go any more, or null.
export async function markMessageStop(db: Db, m: LoggedMessage): Promise<string | null> {
  const mark = await markOf(db, m);
  if (!mark) return null;
  const still = mark.kind === 'absence' ? mark.status === 'absent' : mark.status !== null && AT_SCHOOL.includes(mark.status);
  return still ? null : 'the attendance mark was changed before this message went, so it was not sent';
}

// An absence message has just gone, or may have: if the mark was put right while it was on its way, what to send now.
export async function afterAbsenceMessage(db: Db, m: LoggedMessage): Promise<QueuedMessage[]> {
  const mark = await markOf(db, m);
  if (!mark || mark.kind !== 'absence' || !mark.studentId || !mark.status || !AT_SCHOOL.includes(mark.status)) return [];
  const all = await messagesForMark(db, { schoolId: m.schoolId, attendanceId: mark.attendanceId, studentId: mark.studentId }, mark.status, false);
  return all.filter((x) => x.parentId === mark.parentId);
}
