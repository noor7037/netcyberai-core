import type { PoolClient } from 'pg';
import { boardNameOf, listChildren, syllabusBoardOf, type FamilyChild } from './children';
import { safeLine } from './daily-brain';
import { familyClaims, withFamilyContext } from './db';
import { requestStudyBrain } from './school';
import { readerTopicTitle } from './assistant-curriculum';
import { listPriorities } from './study-priorities';

// The books (C666) come through this file too, so the parent MCP has one door into the Family module.
export { assistantAnswers, assistantChapter, assistantChapterProgress, assistantQuestions, assistantSyllabus, MAX_QUESTIONS, QUESTION_TYPES } from './assistant-curriculum';

// What a parent's connected assistant reads (docs/51 §8; C615, C633, C635), inside the family's own row-level-security
// context, for the one child of the grant. The child is always [CHILD]: no name, no date of birth, no school name, no
// ids, no other child. The parent MCP (src/lib/mcp/family-server.ts) calls these and nothing else in the family module.
export const CHILD_TOKEN = '[CHILD]';
export type AssistantReader = { accountId: string; tokenVersion: number; childId: string; origin: string };

const IST_MS = 19_800_000;
export const indiaDay = (now = Date.now()) => new Date(now + IST_MS).toISOString().slice(0, 10);

// The grant's child as the tools may name it: class, board and language, never the name.
function childOf(c: FamilyChild) {
  return { child: CHILD_TOKEN, classLevel: c.classLevel, board: boardNameOf(c), syllabusBoard: syllabusBoardOf(c), language: c.language };
}

async function readChild(ctx: AssistantReader, fn: (db: PoolClient, child: FamilyChild) => Promise<unknown>): Promise<unknown> {
  return withFamilyContext(familyClaims({ accountId: ctx.accountId, tokenVersion: ctx.tokenVersion }), async (db) => {
    const child = (await listChildren(db, ctx.accountId)).find((c) => c.childId === ctx.childId);
    if (!child) throw new Error('child gone');
    return fn(db, child);
  });
}

export async function assistantContext(ctx: AssistantReader): Promise<unknown> {
  return readChild(ctx, async (_db, child) => ({
    today: indiaDay(),
    ...childOf(child),
    youMay: [
      'read the child’s learning snapshot (progress, topics to practise, revision due, the parent’s study priorities, the school day when it is shared)',
      'read the child’s own books: syllabus, chapters, checked questions and their answer keys, and the coming exam days when they are shared',
    ],
    youMayNot: ['change anything or save practice done in this conversation', 'see the child’s name, school name or messages', 'see any other child'],
    familyApp: `${ctx.origin}/family/parent`,
  }));
}

const titleOf = async (db: PoolClient, keys: string[]): Promise<Map<string, string>> => {
  if (keys.length === 0) return new Map();
  const { rows } = await db.query(`select distinct on (topic_key) topic_key, title_en from content.topics where topic_key = any($1::text[]) order by topic_key`, [keys]);
  return new Map(rows.map((r) => [String(r.topic_key), safeLine(String(r.title_en), 120)]));
};

export async function assistantSnapshot(ctx: AssistantReader): Promise<unknown> {
  const today = indiaDay();
  const data = await readChild(ctx, async (db, child) => {
    const accountId = ctx.accountId;
    const childId = child.childId;
    const subjects = (await db.query(
      `select subject, count(*)::int topics, coalesce(sum(answered), 0)::int answered, coalesce(sum(correct), 0)::int correct, count(mastered_on)::int mastered
         from family.topic_progress where account_id = $1 and child_id = $2 group by subject order by subject`,
      [accountId, childId]
    )).rows.map((r) => ({ subject: String(r.subject), topics: r.topics, answered: r.answered, correct: r.correct, mastered: r.mastered }));
    // Topics with enough answers to judge and the lowest share right: what to practise next, never a label.
    const practise = (await db.query(
      `select topic_key, subject, answered, correct from family.topic_progress
        where account_id = $1 and child_id = $2 and answered >= 3 and mastered_on is null and correct::float / answered < 0.7
        order by correct::float / answered, answered desc limit 10`,
      [accountId, childId]
    )).rows;
    const revisits = (await db.query(
      `select topic_key, subject, due_on from family.revisits where account_id = $1 and child_id = $2 and done_on is null and due_on <= ($3::date + 7) order by due_on limit 10`,
      [accountId, childId, today]
    )).rows;
    const week = (await db.query(
      `select count(*)::int answers, count(distinct answered_on)::int days from family.attempts where account_id = $1 and child_id = $2 and answered_on > ($3::date - 7)`,
      [accountId, childId, today]
    )).rows[0];
    const priorities = (await listPriorities(db, accountId, childId)).map((p) => ({ subject: p.subject, topicKey: p.topicKey, skill: p.skill }));
    const titles = await titleOf(db, [...new Set([...practise, ...revisits].map((r) => String(r.topic_key)).concat(priorities.flatMap((p) => (p.topicKey ? [p.topicKey] : []))))]);
    // A topic of a book has its title in the reader's registry, not in the catalog (C666).
    const topic = (key: string) => {
      const inBook = readerTopicTitle(key, child.language === 'hi' ? 'hi' : 'en');
      return { topicKey: key, title: titles.get(key) ?? inBook?.topic ?? null, ...(inBook ? { chapter: inBook.chapter } : {}) };
    };
    return {
      ...childOf(child),
      today,
      lastSevenDays: { answers: Number(week?.answers ?? 0), daysPractised: Number(week?.days ?? 0) },
      subjects,
      practiseNext: practise.map((r) => ({ ...topic(String(r.topic_key)), subject: String(r.subject), answered: Number(r.answered), correct: Number(r.correct) })),
      revisionDue: revisits.map((r) => ({ ...topic(String(r.topic_key)), subject: String(r.subject), dueOn: new Date(r.due_on).toISOString().slice(0, 10) })),
      parentPriorities: priorities.map((p) => ({ subject: p.subject, skill: p.skill, ...(p.topicKey ? topic(p.topicKey) : {}) })),
    };
  });
  // The school day, read as the guardian, only with the school's consent and the parent's yes to school_link (C617):
  // subjects, topics, dates and a percent; every text cut to a safe line.
  const brain = await requestStudyBrain(familyClaims({ accountId: ctx.accountId, tokenVersion: ctx.tokenVersion }), ctx.childId).catch(() => null);
  const school = brain
    ? {
        today: { date: brain.today.date, mark: brain.today.mark, taught: brain.today.taught.slice(0, 10).map((x) => JSON.parse(JSON.stringify(x), (_k, v) => (typeof v === 'string' ? safeLine(v, 120) : v))) },
        missedWhileAbsent: brain.missed.slice(0, 10).map((x) => JSON.parse(JSON.stringify(x), (_k, v) => (typeof v === 'string' ? safeLine(v, 120) : v))),
        needsWork: brain.needsWork.slice(0, 5).map((n) => ({ subject: safeLine(n.subject, 60), percent: n.percent, publishedOn: n.publishedOn })),
      }
    : null;
  return { ...(data as object), school: school ?? { available: false, say: `No school day is shared. If the child is linked to a school, the parent can turn on "Study help from school" in the parent area: ${ctx.origin}/family/parent` } };
}
