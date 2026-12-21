import type { PoolClient } from 'pg';
import { writeAuditLog } from '@/lib/audit/log';
import type { SessionRole } from '@/lib/auth/types';
import { lessonOf } from '@/lib/family/lessons';

// Control → Content → What children marked wrong (C649): the lessons and the tutor answers children marked, for a
// NetCyberAI teacher to read. Read through family.control_content_reports(), the one door to them (the platform role
// holds no right on a family table), which returns no name, email, account or child and never the child's own question.
// Every look at the marked answers is audited with which reports were shown, and so is every one dealt with.

type Sql = Pick<PoolClient, 'query'>;
type Actor = { userId: string; role: SessionRole };

export const REPORTS_VIEWED_ACTION = 'family.content_reports_viewed';
export const REPORT_CLOSED_ACTION = 'family.content_report_closed';

export type MarkedLesson = { topicKey: string; title: string | null; classLevel: number | null; subject: string | null; children: number; lastAt: string };
export type MarkedAnswer = { reportId: string; subject: string; classLevel: number; lang: 'en' | 'hi'; at: string; blocks: Record<string, unknown>[] };
export type ContentReports = { lessons: MarkedLesson[]; answers: MarkedAnswer[]; answersTotal: number };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOPIC = /^u\.[a-z0-9][a-z0-9._-]{2,119}\.t\d{2}$/;
const obj = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const when = (v: unknown): string | null => {
  const d = typeof v === 'string' ? new Date(v) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toISOString() : null;
};

// Only the fields named here, each of the right type, so nothing else the function might one day return reaches the screen.
export function readContentReports(raw: unknown, lang: 'en' | 'hi'): ContentReports {
  const r = obj(raw);
  const lessons = arr(r.lessons).flatMap((x): MarkedLesson[] => {
    const l = obj(x);
    const lastAt = when(l.last_at);
    if (typeof l.topic_key !== 'string' || !TOPIC.test(l.topic_key) || !lastAt) return [];
    const lesson = lessonOf(l.topic_key, lang);
    return [{ topicKey: l.topic_key, title: lesson?.title ?? null, classLevel: lesson?.classLevel ?? null, subject: lesson?.subject ?? null, children: Math.max(1, Math.floor(Number(l.children) || 1)), lastAt }];
  });
  const answers = arr(r.answers).flatMap((x): MarkedAnswer[] => {
    const a = obj(x);
    const at = when(a.created_at);
    if (typeof a.report_id !== 'string' || !UUID.test(a.report_id) || typeof a.subject !== 'string' || !at) return [];
    return [{ reportId: a.report_id, subject: a.subject, classLevel: Number(a.class_level), lang: a.lang === 'hi' ? 'hi' : 'en', at, blocks: arr(a.blocks).map(obj) }];
  });
  return { lessons, answers, answersTotal: Math.max(answers.length, Math.floor(Number(r.answers_total) || 0)) };
}

export async function loadContentReports(db: Sql, actor: Actor, lang: 'en' | 'hi'): Promise<ContentReports> {
  const { rows } = await db.query(`select family.control_content_reports() as reports`);
  const reports = readContentReports(rows[0]?.reports, lang);
  await writeAuditLog(db, {
    schoolId: null,
    actorUserId: actor.userId,
    actorRole: actor.role,
    eventAction: REPORTS_VIEWED_ACTION,
    targetType: 'family.content_reports',
    afterState: { lessons: reports.lessons.length, answers: reports.answers.map((a) => a.reportId) },
  });
  return reports;
}

export type CloseTarget = { reportId: string } | { topicKey: string };
export function readCloseTarget(body: unknown): CloseTarget | null {
  const b = obj(body);
  if (typeof b.reportId === 'string') return b.topicKey === undefined && UUID.test(b.reportId) ? { reportId: b.reportId } : null;
  return typeof b.topicKey === 'string' && TOPIC.test(b.topicKey) ? { topicKey: b.topicKey } : null;
}

// Dealt with: the marks go. false: there was none (another teacher got there first, or the chat is gone).
export async function closeContentReport(db: Sql, actor: Actor, target: CloseTarget): Promise<boolean> {
  const report = 'reportId' in target ? target.reportId : null;
  const topic = 'topicKey' in target ? target.topicKey : null;
  const { rows } = await db.query(`select family.control_close_content_report($1, $2) as gone`, [report, topic]);
  const gone = Number(rows[0]?.gone) || 0;
  if (gone === 0) return false;
  await writeAuditLog(db, {
    schoolId: null,
    actorUserId: actor.userId,
    actorRole: actor.role,
    eventAction: REPORT_CLOSED_ACTION,
    targetType: 'family.content_reports',
    afterState: { report, topic_key: topic, marks: gone },
  });
  return true;
}
