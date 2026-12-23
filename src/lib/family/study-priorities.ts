import { SUBJECT_IDS, type Subject } from '@/lib/contracts/subjects';

// A parent's study priorities for a child (Slice 3, docs/48; family.study_priorities): a subject, perhaps one topic of the
// child's own syllabus, and a skill from a fixed list. No free text, so nothing personal reaches the tutor through them.
// The parent sets and removes them; on a child's own phone the tutor reads that one child's, and nothing is written
// (the table's own policies). Named "study priorities", never "focus": family.focus_* is the Focus Lock's.

export const STUDY_SKILLS = ['understanding', 'practice', 'revision', 'reading', 'writing', 'speaking', 'exam_prep'] as const;
export type StudySkill = (typeof STUDY_SKILLS)[number];
export type StudyPriority = { priorityId: string; subject: Subject; topicKey: string | null; skill: StudySkill; createdAt: string };

// The app's limit for one child (the table refuses a ninth row whatever happens).
export const PRIORITIES_MAX = 5;
const TOPIC_KEY = /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,159}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Db = { query: (sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> };

export type PriorityInput = { subject: Subject; topicKey: string | null; skill: StudySkill };

// A priority as the parent sent it, or null: a known subject and skill, and a topic key of the catalog's shape or none.
export function parsePriority(body: unknown): PriorityInput | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const b = body as Record<string, unknown>;
  if (typeof b.subject !== 'string' || !(SUBJECT_IDS as readonly string[]).includes(b.subject)) return null;
  if (typeof b.skill !== 'string' || !(STUDY_SKILLS as readonly string[]).includes(b.skill)) return null;
  const topicKey = b.topicKey === undefined || b.topicKey === null || b.topicKey === '' ? null : b.topicKey;
  if (topicKey !== null && (typeof topicKey !== 'string' || !TOPIC_KEY.test(topicKey))) return null;
  return { subject: b.subject as Subject, topicKey: topicKey as string | null, skill: b.skill as StudySkill };
}

const row = (r: Record<string, unknown>): StudyPriority => ({
  priorityId: String(r.priority_id),
  subject: r.subject as Subject,
  topicKey: (r.topic_key as string | null) ?? null,
  skill: r.skill as StudySkill,
  createdAt: new Date(r.created_at as string).toISOString(),
});

export async function listPriorities(db: Db, accountId: string, childId: string): Promise<StudyPriority[]> {
  const { rows } = await db.query(
    `select priority_id, subject, topic_key, skill, created_at from family.study_priorities
      where account_id = $1 and child_id = $2 order by created_at, priority_id`,
    [accountId, childId]
  );
  return rows.map(row);
}

export type AddResult = { ok: true; priority: StudyPriority } | { ok: false; error: 'too_many' | 'already' | 'not_found' };

// Adds one for the parent's own child; at most PRIORITIES_MAX a child, and the same one is not added twice.
export async function addPriority(db: Db, accountId: string, childId: string, p: PriorityInput): Promise<AddResult> {
  if (!UUID.test(childId)) return { ok: false, error: 'not_found' };
  const child = (await db.query(`select 1 from family.children where account_id = $1 and child_id = $2`, [accountId, childId])).rows[0];
  if (!child) return { ok: false, error: 'not_found' };
  const have = await listPriorities(db, accountId, childId);
  if (have.some((h) => h.subject === p.subject && h.topicKey === p.topicKey && h.skill === p.skill)) return { ok: false, error: 'already' };
  if (have.length >= PRIORITIES_MAX) return { ok: false, error: 'too_many' };
  const { rows } = await db.query(
    `insert into family.study_priorities (account_id, child_id, subject, topic_key, skill) values ($1, $2, $3, $4, $5)
     on conflict do nothing returning priority_id, subject, topic_key, skill, created_at`,
    [accountId, childId, p.subject, p.topicKey, p.skill]
  );
  return rows[0] ? { ok: true, priority: row(rows[0]) } : { ok: false, error: 'already' };
}

export async function removePriority(db: Db, accountId: string, childId: string, priorityId: string): Promise<boolean> {
  if (!UUID.test(childId) || !UUID.test(priorityId)) return false;
  const { rows } = await db.query(`delete from family.study_priorities where account_id = $1 and child_id = $2 and priority_id = $3 returning 1`, [accountId, childId, priorityId]);
  return rows.length > 0;
}
