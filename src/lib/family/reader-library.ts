import { BOOKS, bookChapter, bookFor, type Book, type BookChapter } from './books';
import { syllabusBoardOf } from './children';
import { recomputeTopic } from './account';
import { noteRevisits } from './plan';
import { diskFiles, type Files } from './tutor-context';

// The library link (docs/50 §1a, as corrected 2026-12-16). The library is the chapter reader's books (reader/content,
// C491): one format, approved by the PR that merges it, served to signed-in families only. This file joins that library
// to the rest of the Family app, with no second store:
//   - a reader topic has a key, `<chapter key>.<topic id>` (u.c10.science.jesc1.ch09.t01), which family.attempts,
//     family.topic_progress and family.revisits already accept;
//   - a child's answers to a topic check are scored here, on the server, from the chapter file (never the phone's score),
//     and kept as checked answers, so progress, mastery and returns move exactly as for every other checked answer;
//   - every topic of a book the child reads is approved content for the coach (pick.ts), and its check items are the
//     approved items a wrap-up may ask (docs/51 slice C3).
// Nothing here reads or keeps a word the child typed: a check answer is an option's number.

type Db = { query: (sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> };

// The subjects family.attempts and family.topic_progress keep (their check constraint).
export const PROGRESS_SUBJECTS = ['mathematics', 'science'] as const;
const KEY = /^[a-z0-9][a-z0-9._-]{2,119}$/;
const TOPIC_ID = /^t\d{2}$/;

export function readerTopicKey(chapterKey: string, topicId: string): string | null {
  const key = `${chapterKey}.${topicId}`;
  return TOPIC_ID.test(topicId) && KEY.test(key) ? key : null;
}

// ---- the chapter files (read once per server instance; they change only with a deploy) ----------------------------

type Text = { en?: string; hi?: string } | string | undefined;
export type ReaderItem = { id: string; type: string; answer?: number; q?: Text; assertion?: Text; options?: Text[]; parts?: { answer: number; q?: Text; options?: Text[] }[] };
export type ReaderTopic = { id: string; title?: Text; check?: { draw?: number; pass?: number; items?: ReaderItem[] } };
export type ReaderChapter = { chapter_key: string; subject_id: string; class: number; topics: ReaderTopic[] };

const cache = new Map<string, ReaderChapter | null>();
export async function readerChapter(book: Book, chapter: BookChapter, files: Files = diskFiles): Promise<ReaderChapter | null> {
  const rel = `reader/content/${book.folder}/${chapter.key}.json`;
  if (files === diskFiles && cache.has(rel)) return cache.get(rel)!;
  const raw = await files.read(rel);
  let out: ReaderChapter | null = null;
  try {
    const j = raw ? JSON.parse(raw) : null;
    if (j && j.chapter_key === chapter.key && Array.isArray(j.topics)) out = j as ReaderChapter;
  } catch {
    out = null;
  }
  if (files === diskFiles) cache.set(rel, out);
  return out;
}

// ---- which books a child reads ----------------------------------------------------------------------------------

type LibraryChild = { board: string; stateCode: string; classLevel: number; schoolBooks?: readonly string[] };

// The child's book for each subject that keeps progress (mathematics, science).
export function booksOf(child: LibraryChild, books: readonly Book[] = BOOKS): Book[] {
  return PROGRESS_SUBJECTS.map((subject) => bookFor({ board: syllabusBoardOf(child), classLevel: child.classLevel, subject, schoolBooks: child.schoolBooks }, books)).filter((b): b is Book => !!b);
}

// Every topic of the child's books in book order: its key and subject. Approved content for the coach.
export async function readerTopics(child: LibraryChild, files: Files = diskFiles, books: readonly Book[] = BOOKS): Promise<{ topicKey: string; subject: string }[]> {
  const out: { topicKey: string; subject: string }[] = [];
  for (const book of booksOf(child, books)) {
    for (const chapter of [...book.chapters].sort((a, b) => a.number - b.number)) {
      const ch = await readerChapter(book, chapter, files);
      for (const t of ch?.topics ?? []) {
        const key = readerTopicKey(chapter.key, t.id);
        if (key) out.push({ topicKey: key, subject: book.subject });
      }
    }
  }
  return out;
}

// ---- scoring a topic check --------------------------------------------------------------------------------------

export type CheckAnswer = { id: string; choice: number };
export type ScoredAnswer = { itemKey: string; correct: boolean; shown: string };

const say = (v: Text, lang: 'en' | 'hi'): string => (typeof v === 'string' ? v : (v?.[lang] || v?.en || '')).replace(/\s+/g, ' ').trim();

// The answers to one topic's check, scored against the chapter file. Only items of that topic's check count, each at
// most once; a multiple-choice or assertion–reason item by its id, a case item's part as `<id>#<n>`. Written answers are
// marked by the child against the model on the phone and are not counted here. Null when nothing could be scored.
export function scoreCheck(ch: ReaderChapter, topicId: string, answers: readonly CheckAnswer[], lang: 'en' | 'hi'): ScoredAnswer[] | null {
  const topic = ch.topics.find((t) => t.id === topicId);
  const items = topic?.check?.items ?? [];
  if (!topic || items.length === 0) return null;
  const seen = new Set<string>();
  const out: ScoredAnswer[] = [];
  for (const a of answers.slice(0, 40)) {
    if (typeof a?.id !== 'string' || !Number.isInteger(a.choice) || a.choice < 0 || seen.has(a.id)) continue;
    const [itemId, partText] = a.id.split('#');
    const item = items.find((i) => i.id === itemId);
    if (!item) continue;
    let answer: number | undefined;
    let question: Text;
    let options: Text[] | undefined;
    if ((item.type === 'mcq' || item.type === 'ar') && partText === undefined) {
      answer = item.answer;
      question = item.q ?? item.assertion;
      options = item.options;
    } else if (item.type === 'case' && partText !== undefined && /^\d{1,2}$/.test(partText)) {
      const part = item.parts?.[Number(partText)];
      answer = part?.answer;
      question = part?.q;
      options = part?.options;
    }
    if (!Number.isInteger(answer)) continue;
    if (options && a.choice >= options.length) continue;
    seen.add(a.id);
    const picked = options?.[a.choice];
    out.push({ itemKey: `${itemId}${partText !== undefined ? `#${partText}` : ''}`, correct: a.choice === answer, shown: `${say(question, lang)} → ${say(picked, lang)}`.slice(0, 500) });
  }
  return out.length > 0 ? out : null;
}

// ---- keeping the answers ----------------------------------------------------------------------------------------

export type CheckFor = { accountId: string; childId: string; child: LibraryChild & { language: 'en' | 'hi' }; chapterKey: string; topicId: string; answers: readonly CheckAnswer[]; day: string };
export type CheckResult = { ok: true; topicKey: string; answered: number; correct: number } | { ok: false; reason: 'not_found' | 'bad_request' };

// A check the child finished in the reader: the chapter must be one of the child's books (the book page's own rule), the
// subject one that keeps progress. Each scored answer is a checked answer (family.attempts, kind 'check'); the topic's
// returns are noted once with the check's outcome, and its progress is recomputed from the answers.
export async function recordCheck(db: Db, c: CheckFor, files: Files = diskFiles): Promise<CheckResult> {
  const found = bookChapter(c.chapterKey);
  if (!found) return { ok: false, reason: 'not_found' };
  const mine = bookFor({ board: syllabusBoardOf(c.child), classLevel: c.child.classLevel, subject: found.book.subject, schoolBooks: c.child.schoolBooks });
  if (!mine || mine.id !== found.book.id || !(PROGRESS_SUBJECTS as readonly string[]).includes(found.book.subject)) return { ok: false, reason: 'not_found' };
  const topicKey = readerTopicKey(found.chapter.key, c.topicId);
  const ch = topicKey ? await readerChapter(found.book, found.chapter, files) : null;
  const scored = ch ? scoreCheck(ch, c.topicId, c.answers, c.child.language) : null;
  if (!topicKey || !scored) return { ok: false, reason: 'bad_request' };
  for (const s of scored) {
    await db.query(
      `insert into family.attempts (account_id, child_id, subject, topic_key, item_key, kind, answer, correct, hint_used, answered_on)
       values ($1, $2, $3, $4, $5, 'check', $6, $7, false, $8)`,
      [c.accountId, c.childId, found.book.subject, topicKey, `${topicKey}#${s.itemKey}`.slice(0, 120), s.shown, s.correct, c.day]
    );
  }
  const correct = scored.filter((s) => s.correct).length;
  const topic = ch!.topics.find((t) => t.id === c.topicId)!;
  const pass = topic.check?.pass ?? Math.ceil(scored.length * 0.8);
  await noteRevisits(db, { accountId: c.accountId, childId: c.childId, topicKey, subject: found.book.subject, day: c.day, correct: correct >= pass });
  await recomputeTopic(db, c.accountId, c.childId, topicKey);
  return { ok: true, topicKey, answered: scored.length, correct };
}
