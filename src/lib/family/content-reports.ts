import type { PoolClient } from 'pg';
import { LESSON_ID, lessonParts } from './lesson-link';
import { lessonOf, opensFor, type LessonChild } from './lessons';

// "This is wrong" (C649): one tap marks a tutor's answer or a written lesson for a NetCyberAI teacher to read. The child
// writes nothing, and nothing is copied: the mark only points at the answer or the lesson (family.content_reports).

type Db = Pick<PoolClient, 'query'>;

// Marks a child may add in a day: enough for a real look through a chapter, too few to bury the teacher's list.
export const MARKS_A_DAY = 30;

export type ReportTarget = { messageId: string } | { topicKey: string };
export type ReportResult = 'sent' | 'not_found' | 'report_limit';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The request's body: { messageId } or { chapterKey, topicId }, one of them and nothing else counts.
export function readTarget(body: Record<string, unknown>): ReportTarget | null {
  if (typeof body.messageId === 'string') return body.chapterKey === undefined && UUID.test(body.messageId) ? { messageId: body.messageId } : null;
  if (typeof body.chapterKey !== 'string' || typeof body.topicId !== 'string' || !LESSON_ID.test(body.topicId)) return null;
  const topicKey = `${body.chapterKey}.${body.topicId}`;
  return lessonParts(topicKey) ? { topicKey } : null;
}

// Marks it once for this child: a second tap changes nothing. An answer must be a tutor's, in this child's own chat; a
// lesson must be one of the book this child reads now.
export async function markWrong(db: Db, c: { accountId: string; childId: string; child: LessonChild; lang: 'en' | 'hi' }, target: ReportTarget): Promise<ReportResult> {
  if ('topicKey' in target) {
    if (!lessonOf(target.topicKey, 'en') || !opensFor(c.child, target.topicKey)) return 'not_found';
  } else {
    const { rows } = await db.query(`select 1 from family.tutor_messages where message_id = $1 and account_id = $2 and child_id = $3 and role = 'tutor'`, [target.messageId, c.accountId, c.childId]);
    if (rows.length === 0) return 'not_found';
  }
  const today = await db.query(`select count(*)::int as n from family.content_reports where account_id = $1 and child_id = $2 and created_at > now() - interval '1 day'`, [c.accountId, c.childId]);
  if (Number(today.rows[0]?.n) >= MARKS_A_DAY) return 'report_limit';
  await db.query(`insert into family.content_reports (account_id, child_id, message_id, topic_key, lang) values ($1, $2, $3, $4, $5) on conflict do nothing`, [
    c.accountId,
    c.childId,
    'messageId' in target ? target.messageId : null,
    'topicKey' in target ? target.topicKey : null,
    c.lang,
  ]);
  return 'sent';
}
