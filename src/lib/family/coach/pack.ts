import type { SchoolStudyBrain } from '@/lib/contracts/school-link';
import { syllabusBoardOf, type FamilyChild } from '../children';
import { dailyBrain } from '../daily-brain';
import { syllabusLine } from '../resolver';
import { readerTopics } from '../reader-library';
import { listPriorities, type StudyPriority } from '../study-priorities';
import type { Candidate } from './pick';

// The coach's context pack (docs/51 slice C1): one server-built picture of the child, read the same way for the typed
// tutor and for both voice legs (the chain through the understand route, and the live provider voice), so they all
// know the same day and the picker chooses the same step.
//   brain       the Daily Brain block (daily-brain.ts) the tutor is told: the school's day, with the school-link
//               consent, and the parent's study priorities. Facts only, cut to safe characters, never a name.
//   candidates  the steps the picker (pick.ts) may choose from: topic keys and subjects, never words of the child's.
//   approved    which of those topics have checked library content in the child's board, class and language.
// Read inside the family's own transaction: every table's policies keep rows to the account and the child.

type Db = { query: (sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> };

export type CoachPack = { brain: string | null; candidates: Candidate[]; approved: Set<string> };

// Practised enough to judge (WEAK_MIN_ANSWERS answers), not mastered, and under WEAK_BELOW_SHARE right: what the child finds hard. Never a label.
export const WEAK_MIN_ANSWERS = 3;
export const WEAK_BELOW_SHARE = 0.7;
const LIST_MAX = 10;
// The child's published book, one row a topic with its chapter and topic place (third parameter the board, fourth the class).
const BOOK = `select distinct on (v.subject, t.topic_key) v.subject, t.topic_key, c.position as chapter_at, t.position as topic_at
    from content.topics t join content.chapters c on c.chapter_id = t.chapter_id
    join content.syllabus_versions v on v.version_id = t.version_id
   where v.board_id = $3 and v.class_level = $4 and v.status = 'published' and v.audience = 'everyone'
   order by v.subject, t.topic_key, v.academic_year desc`;

type CoachChild = Pick<FamilyChild, 'childId' | 'classLevel' | 'board' | 'stateCode' | 'language' | 'schoolBooks'>;

// The brain alone: what the typed tutor and both voice legs are told. Until the coach speaks (slice C2) this is all a
// turn needs, so a question does not pay for the candidate reads.
export async function coachBrain(db: Db, accountId: string, child: CoachChild, school: SchoolStudyBrain | null): Promise<{ brain: string | null; priorities: StudyPriority[] }> {
  const priorities = await listPriorities(db, accountId, child.childId);
  const titles = new Map<string, string>();
  for (const p of priorities) {
    if (!p.topicKey || titles.has(p.topicKey)) continue;
    const line = await syllabusLine(db as never, child as FamilyChild, { kind: 'topic', key: p.topicKey }).catch(() => null);
    if (line?.topicEn) titles.set(p.topicKey, line.topicEn);
  }
  return { brain: dailyBrain({ school, priorities, topicTitle: (k) => titles.get(k) ?? null }), priorities };
}

export async function coachPack(db: Db, accountId: string, child: CoachChild, school: SchoolStudyBrain | null, today: string): Promise<CoachPack> {
  const { brain, priorities } = await coachBrain(db, accountId, child, school);

  const weak = (await db.query(
    `select topic_key, subject, correct::float / answered as share from family.topic_progress
      where account_id = $1 and child_id = $2 and answered >= $3 and mastered_on is null and correct::float / answered < $4
      order by correct::float / answered, answered desc limit $5`,
    [accountId, child.childId, WEAK_MIN_ANSWERS, WEAK_BELOW_SHARE, LIST_MAX]
  )).rows.map((r): Candidate => ({ kind: 'weak', topicKey: String(r.topic_key), subject: String(r.subject), share: Number(r.share) }));

  const flags = priorities.filter((p) => p.topicKey).map((p): Candidate => ({ kind: 'flag', topicKey: String(p.topicKey), subject: p.subject, from: 'parent' }));

  // The next topic of the book: in each subject the child has mastered a topic in, the first topic after the last one
  // mastered, in the book's chapter and topic order, that the child has not mastered.
  const next = (await db.query(
    `select distinct on (b.subject) b.subject, b.topic_key
       from (${BOOK}) b
       join (select m.subject, max(array[m.chapter_at, m.topic_at]) as last
               from (${BOOK}) m join family.topic_progress p on p.topic_key = m.topic_key and p.account_id = $1 and p.child_id = $2 and p.mastered_on is not null
              group by m.subject) d on d.subject = b.subject
      where array[b.chapter_at, b.topic_at] > d.last
        and not exists (select 1 from family.topic_progress q where q.account_id = $1 and q.child_id = $2 and q.topic_key = b.topic_key and q.mastered_on is not null)
      order by b.subject, b.chapter_at, b.topic_at`,
    [accountId, child.childId, syllabusBoardOf(child), child.classLevel]
  )).rows.map((r): Candidate => ({ kind: 'next', topicKey: String(r.topic_key), subject: String(r.subject) }));

  const revise = (await db.query(
    `select distinct on (topic_key) topic_key, subject from family.revisits
      where account_id = $1 and child_id = $2 and done_on is null and due_on <= $3::date order by topic_key, due_on limit $4`,
    [accountId, child.childId, today, LIST_MAX]
  )).rows.map((r): Candidate => ({ kind: 'revise', topicKey: String(r.topic_key), subject: String(r.subject) }));

  // 'due' (homework or a test coming) and 'english' have no topic-keyed source yet: the school's record names topics in
  // its own words, and the English course is not tied to book topics. They stay empty until slices T1 and C4.
  // The library (docs/50 §1a): every topic of the child's reader books is approved content, merged by PR (C491). Its
  // next topic follows the book's order, after the last topic the child mastered in that subject.
  const library = await readerTopics(child);
  const mastered = new Set(
    library.length === 0
      ? []
      : (await db.query(`select topic_key from family.topic_progress where account_id = $1 and child_id = $2 and mastered_on is not null and topic_key = any($3::text[])`, [accountId, child.childId, library.map((t) => t.topicKey)])).rows.map((r) => String(r.topic_key))
  );
  const readerNext: Candidate[] = [];
  for (const subject of [...new Set(library.map((t) => t.subject))]) {
    const book = library.filter((t) => t.subject === subject);
    const last = book.map((t) => mastered.has(t.topicKey)).lastIndexOf(true);
    const after = last < 0 ? undefined : book.slice(last + 1).find((t) => !mastered.has(t.topicKey));
    if (after) readerNext.push({ kind: 'next', topicKey: after.topicKey, subject });
  }

  const candidates = [...weak, ...flags, ...next, ...readerNext, ...revise];
  const approved = await approvedTopics(db, child, [...new Set(candidates.map((c) => c.topicKey))]);
  for (const t of library) approved.add(t.topicKey);
  return { brain, candidates, approved };
}

// Topics with at least one checked library response in the child's board, class and language (content.responses; a
// family reads only checked rows). The content library of slice L1 joins this when it exists.
export async function approvedTopics(db: Db, child: CoachChild, keys: readonly string[]): Promise<Set<string>> {
  if (keys.length === 0) return new Set();
  const { rows } = await db.query(
    `select distinct topic_key from content.responses
      where status = 'checked' and board_id = $1 and class_level = $2 and language = $3 and topic_key = any($4::text[])`,
    [syllabusBoardOf(child), child.classLevel, child.language === 'hi' ? 'hi' : 'en', keys]
  );
  return new Set(rows.map((r) => String(r.topic_key)));
}
