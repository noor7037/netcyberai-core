import { BOOKS, bookChapter, bookFor, isBorrowed, type Book, type BookChapter } from './books';
import { boardNameOf, isPrePrimary, listChildren, syllabusBoardOf, type FamilyChild } from './children';
import { consentState } from './consent';
import { safeLine } from './daily-brain';
import { familyClaims, withFamilyContext } from './db';
import { heldBack } from './held-back';
import { withoutKept } from '@/lib/contracts/kept-questions';
import { readerChapter, readerTopicKey } from './reader-library';
import { activeLinks, appSubjectFor, examDatesFor, matchedStudent, schoolBooksFor, schoolSyllabusFor } from './school';
import { CHILD_TOKEN, indiaDay, type AssistantReader } from './assistant-read';

// The books behind a parent's connected assistant (C666): the child's own syllabus, chapters, questions, answer keys and
// practice, read only. There is no second store: the chapters are the reader's own files (reader/content), the ones the
// child opens in Study, and a chapter is given only when the app itself would open it for this child (bookFor: the book
// the school set, else the board's book for the board, class and subject). What is not there is said plainly, with the
// reason, so an assistant has no gap to fill by guessing.
//
// The school's part (its exam days and its own chapter list) needs the parent's yes to school_link (C617), as the
// snapshot does. Which book the school set needs only the link, as in the app: it is a textbook, not a record.

type Lang = 'en' | 'hi';
type Json = Record<string, unknown>;
const no = (reason: string, say: string, extra: Json = {}) => ({ available: false, reason, say, ...extra });

type Mine = {
  child: FamilyChild;
  schoolBooks: string[];
  school: { linked: boolean; allowed: boolean; link: { linkId: string; studentId: string } | null };
};

// The grant's child and the books they read. A child who is gone is an error, never another child of the account.
async function mineOf(ctx: AssistantReader): Promise<Mine | null> {
  const claims = familyClaims({ accountId: ctx.accountId, tokenVersion: ctx.tokenVersion });
  const got = await withFamilyContext(claims, async (db) => {
    const child = (await listChildren(db, ctx.accountId)).find((c) => c.childId === ctx.childId);
    if (!child) throw new Error('child gone');
    const yes = await consentState(db, ctx.accountId);
    return { child, study: yes.study_core === true, allowed: yes.school_link === true, links: await activeLinks(db, ctx.accountId) };
  });
  if (!got.study) return null;
  const link = matchedStudent(got.links, ctx.childId);
  const schoolBooks = link ? await schoolBooksFor(claims, got.links, ctx.childId) : [];
  return { child: got.child, schoolBooks, school: { linked: link !== null, allowed: got.allowed, link } };
}
const NO_STUDY = no('study_not_agreed', 'The parent has not yet agreed to study in the Family app, so nothing can be read. They can do it in the parent area.');

const bookOf = (m: Mine, subject: string): Book | null =>
  isPrePrimary(m.child.classLevel) ? null : bookFor({ board: syllabusBoardOf(m.child), classLevel: m.child.classLevel, subject, schoolBooks: m.schoolBooks });

function booksOfChild(m: Mine): Book[] {
  const subjects = [...new Set(BOOKS.filter((b) => b.classLevel === m.child.classLevel).map((b) => b.subject))];
  return subjects.map((s) => bookOf(m, s)).filter((b): b is Book => !!b && b.chapters.length > 0);
}

// ---- words --------------------------------------------------------------------------------------------------------

const langOf = (m: Mine, asked: Lang | undefined): Lang => asked ?? (m.child.language === 'hi' ? 'hi' : 'en');
// A text of the chapter file in one language, English when the other is missing.
const say = (v: unknown, lang: Lang): string => {
  if (typeof v === 'string') return v.trim();
  const o = (v ?? {}) as { en?: unknown; hi?: unknown };
  const s = o[lang] || o.en || o.hi;
  return typeof s === 'string' ? s.trim() : '';
};
const list = (v: unknown, lang: Lang): string[] => (Array.isArray(v) ? v.map((x) => say(x, lang)).filter(Boolean) : []);
const letter = (n: number) => String.fromCharCode(65 + n);
const lettered = (options: unknown, lang: Lang) => (Array.isArray(options) ? options.map((o, i) => `${letter(i)}. ${say(o, lang)}`) : []);

// The four fixed choices of an assertion and reason question, as the chapter reader shows them (reader/reader.js, arOpts).
const AR_OPTIONS = [
  { en: 'Both A and R are true, and R explains A.', hi: 'A और R दोनों सही हैं, और R, A की सही व्याख्या करता है।' },
  { en: 'Both A and R are true, but R does not explain A.', hi: 'A और R दोनों सही हैं, पर R, A की सही व्याख्या नहीं करता।' },
  { en: 'A is true, but R is false.', hi: 'A सही है, पर R ग़लत है।' },
  { en: 'A is false, but R is true.', hi: 'A ग़लत है, पर R सही है।' },
];

// ---- syllabus -----------------------------------------------------------------------------------------------------

export async function assistantSyllabus(ctx: AssistantReader, q: { subject?: string } = {}): Promise<unknown> {
  const m = await mineOf(ctx);
  if (!m) return NO_STUDY;
  const lang = langOf(m, undefined);
  const wants = (s: string | null) => !q.subject || s === q.subject;
  const books = booksOfChild(m);
  const claims = familyClaims({ accountId: ctx.accountId, tokenVersion: ctx.tokenVersion });
  const link = m.school.allowed ? m.school.link : null;
  const [theirs, exams] = link ? [await schoolSyllabusFor(claims, link.linkId, link.studentId), await examDatesFor(claims, link, indiaDay())] : [null, null];
  const shown = books.filter((b) => wants(b.subject));
  const notShared = no(
    m.school.linked ? 'parent_has_not_allowed' : 'no_school_link',
    m.school.linked
      ? `The school is linked, but the parent has not turned on "Study help from school". They can turn it on in the parent area: ${ctx.origin}/family/parent`
      : 'This child is not linked to a school in the Family app, so there are no school dates or school chapter list.'
  );
  return {
    child: CHILD_TOKEN,
    today: indiaDay(),
    classLevel: m.child.classLevel,
    board: boardNameOf(m.child),
    subjectsWithABook: books.map((b) => b.subject),
    ...(shown.length === 0 ? no('no_book', `TopperRoot has no book for this child${q.subject ? ' in this subject' : ''} yet. Say so; do not teach from another book as if it were theirs.`) : { available: true }),
    books: shown.map((b) => ({
      subject: b.subject,
      title: b.title,
      chosenBy: b.audience === 'school' ? 'the child’s school' : isBorrowed(b, syllabusBoardOf(m.child)) ? 'TopperRoot: the NCERT book CBSE schools read, because it has no book of this child’s own board yet. Say so; the school’s book may be different.' : 'the board',
      chapters: [...b.chapters]
        .sort((x, y) => x.number - y.number)
        .map((c) => ({ chapterKey: c.key, number: c.number, title: say(c.title, lang), topics: c.topics, minutes: c.minutes })),
    })),
    // Every subject's exams, whatever was asked: a school's own subject name ("English Grammar") may not match ours.
    exams: exams
      ? {
          available: true,
          coming: exams.map((e) => ({ subject: safeLine(e.subject, 60), date: e.date })),
          ...(exams.length === 0 ? { note: 'The school has entered no coming exam day here. That does not mean there is no exam: ask the parent.' } : {}),
        }
      : notShared,
    schoolChapters: theirs
      ? {
          available: true,
          subjects: theirs.subjects
            .filter((s) => appSubjectFor(s.name) === null || wants(appSubjectFor(s.name)))
            // Topics only when one subject is asked for, so the whole list stays short.
            .map((s) => ({
              subject: safeLine(s.name, 60),
              chapters: s.chapters.slice(0, 60).map((c) => ({ title: safeLine(c.title, 120), ...(q.subject ? { topics: c.topics.slice(0, 40).map((t) => safeLine(t, 120)) } : {}) })),
            })),
          ...(theirs.subjects.length === 0 ? { note: 'The school has entered no chapter list for this class.' } : {}),
        }
      : notShared,
  };
}

// ---- one chapter --------------------------------------------------------------------------------------------------

type Step = Json & { type: string };
type RawItem = Json & { id: string; type: string };
type RawTopic = Json & { id: string; steps?: Step[]; check?: { items?: RawItem[] } };
type RawChapter = Json & { topics: RawTopic[]; test?: { items?: RawItem[] }; written?: { items?: RawItem[] } };
type Opened = { m: Mine; book: Book; chapter: BookChapter; raw: RawChapter };

// A chapter of the child's own book, or the plain reason it cannot be read. Another class's or another school's chapter
// has the same answer as one that does not exist.
async function open(ctx: AssistantReader, chapterKey: string): Promise<Opened | ReturnType<typeof no>> {
  const m = await mineOf(ctx);
  if (!m) return NO_STUDY;
  const found = bookChapter(chapterKey);
  if (!found || bookOf(m, found.book.subject)?.id !== found.book.id) {
    return no('not_this_childs_chapter', 'This is not a chapter of this child’s books. Call syllabus and use a chapterKey from it.');
  }
  const raw = await readerChapter(found.book, found.chapter);
  // A registered chapter whose file is not there is our fault, not an empty chapter: the call fails and is logged so.
  if (!raw) throw new Error('chapter file missing');
  // C679: while an improvement group runs on this chapter, its second test's questions are not given here either.
  const shown = (await heldBack(familyClaims({ accountId: ctx.accountId, tokenVersion: ctx.tokenVersion }), found.chapter.key)) ? withoutKept(raw) : raw;
  return { m, ...found, raw: shown as unknown as RawChapter };
}
const isOpen = (o: Opened | ReturnType<typeof no>): o is Opened => 'raw' in o;
const headOf = (o: Opened, lang: Lang) => ({ child: CHILD_TOKEN, available: true, subject: o.book.subject, book: o.book.title, chapterKey: o.chapter.key, number: o.chapter.number, title: say(o.chapter.title, lang), language: lang });
const noTopic = (o: Opened) => no('no_such_topic', 'This chapter has no such topic.', { topicIds: o.raw.topics.map((t) => t.id) });

// A lesson step in words. A drawing is told by its caption and description; the lab is only named, as it runs in the app.
function stepOf(s: Step, lang: Lang): Json | null {
  const t = (k: string) => say(s[k], lang);
  switch (s.type) {
    case 'hook':
      return { step: 'opening question', scene: t('scene'), question: t('question') };
    case 'explain':
      return { step: 'explain', title: t('title'), inShort: t('plain'), body: list(s.body, lang), ...(s.points ? { points: list(s.points, lang) } : {}), ...(s.board ? { forTheExam: t('board') } : {}) };
    case 'diagram':
    case 'figure':
      return { step: 'picture (in the app)', title: t('title'), caption: t('caption'), shows: t('alt'), notice: list(s.notice, lang) };
    case 'worked':
      return { step: 'worked example', problem: t('problem'), steps: list(s.steps, lang), answer: t('answer') };
    case 'misconception':
      return { step: 'common mix-up', wrong: t('wrong'), right: t('right'), why: t('why') };
    case 'keypoints':
      return { step: 'key points', points: list(s.points, lang) };
    case 'examtip':
      return { step: 'how the exam asks it', tip: t('tip') };
    case 'table':
      return { step: 'table', caption: t('caption'), head: list(s.head, lang), rows: Array.isArray(s.rows) ? s.rows.map((r) => list(r, lang)) : [] };
    case 'activity':
      return { step: 'activity', title: t('title'), materials: list(s.materials, lang), steps: list(s.steps, lang), observe: t('observe'), explain: t('explain'), ...(s.safety ? { safety: t('safety') } : {}) };
    case 'equation':
      return { step: 'equation', equation: String(s.eq ?? ''), say: t('say') };
    case 'lab':
      return { step: 'lab (in the app)', before: t('before'), after: t('after') };
    case 'close':
      return { step: 'answer to the opening question', text: t('text') };
    default:
      return null; // retrieve and guided are questions
  }
}

export async function assistantChapter(ctx: AssistantReader, q: { chapterKey: string; topicId?: string; language?: Lang }): Promise<unknown> {
  const o = await open(ctx, q.chapterKey);
  if (!isOpen(o)) return o;
  const lang = langOf(o.m, q.language);
  if (!q.topicId) {
    return {
      ...headOf(o, lang),
      bigIdea: say(o.raw.big_idea, lang),
      learningObjectives: list(o.raw.outcomes, lang),
      topics: o.raw.topics.map((t) => ({ topicId: t.id, title: say(t.title, lang), learningObjectives: list(t.outcomes, lang) })),
      next: 'Call chapter again with a topicId for that lesson in full.',
    };
  }
  const topic = o.raw.topics.find((t) => t.id === q.topicId);
  if (!topic) return noTopic(o);
  return {
    ...headOf(o, lang),
    topicId: topic.id,
    topic: say(topic.title, lang),
    learningObjectives: list(topic.outcomes, lang),
    words: (Array.isArray(topic.terms) ? (topic.terms as Json[]) : []).map((w) => ({ en: say(w, 'en'), hi: say(w, 'hi'), meaning: say(w.gloss, lang) })),
    lesson: (topic.steps ?? []).map((s) => stepOf(s, lang)).filter((s) => s !== null),
  };
}

// ---- questions and answers ----------------------------------------------------------------------------------------

export const QUESTION_TYPES = ['mcq', 'short', 'long', 'case', 'assertion_reason'] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];
export const MAX_QUESTIONS = 20;
const typeOf = (t: string): string => (t === 'ar' ? 'assertion_reason' : t);

// Every checked question of the chapter: its topics' checks, then the chapter test, then the short and long questions of Classes 3–5
// (C670). An id is unique only in its own set, so a question is named "<set>:<id>", the set being the topic's id, "test"
// or "written".
function bank(raw: RawChapter): { ref: string; set: string; item: RawItem }[] {
  const of = (set: string, items: RawItem[] | undefined) => (items ?? []).map((item) => ({ ref: `${set}:${item.id}`, set, item }));
  return [...raw.topics.flatMap((t) => of(t.id, t.check?.items)), ...of('test', raw.test?.items), ...of('written', raw.written?.items)];
}

function asked(item: RawItem, lang: Lang): Json {
  switch (item.type) {
    case 'ar':
      return { assertion: say(item.assertion, lang), reason: say(item.reason, lang), options: lettered(AR_OPTIONS, lang) };
    case 'case':
      return {
        passage: say(item.stem, lang),
        ...(item.image ? { needsPicture: 'This one has a picture that shows only in the app.' } : {}),
        parts: (item.parts as Json[]).map((p, i) => ({ part: i + 1, question: say(p.q, lang), options: lettered(p.options, lang) })),
      };
    case 'mcq':
      return { question: say(item.q, lang), options: lettered(item.options, lang) };
    default:
      return { question: say(item.q, lang), ...(item.marks ? { marks: item.marks } : {}) };
  }
}

const key = (x: Json, options: unknown, lang: Lang): Json => {
  const n = x.answer as number;
  return { answer: `${letter(n)}. ${say((options as unknown[])[n], lang)}`, whyEachOption: lettered(x.why, lang) };
};
function answered(item: RawItem, lang: Lang): Json {
  switch (item.type) {
    case 'ar':
      return key(item, AR_OPTIONS, lang);
    case 'case':
      return { parts: (item.parts as Json[]).map((p, i) => ({ part: i + 1, ...key(p, p.options, lang) })) };
    case 'mcq':
      return key(item, item.options, lang);
    default:
      return { modelAnswer: say(item.model, lang), markingPoints: list(item.rubric, lang), ...(item.marks ? { marks: item.marks } : {}) };
  }
}

// A chapter's whole bank as an assistant would get it, each question checked: it has words, and its answer is one of the
// options shown (or a model answer with marking points). The test runs this over every chapter of every book.
export function bankOf(raw: unknown, lang: Lang): { questionId: string; ok: boolean }[] {
  return bank(raw as RawChapter).map(({ ref, item }) => {
    const q = asked(item, lang);
    const a = answered(item, lang);
    const inOptions = (x: Json, y: Json) => (x.options as string[]).includes(y.answer as string) && !!x.question;
    const ok =
      item.type === 'case'
        ? !!q.passage && (q.parts as Json[]).every((p, i) => inOptions(p, (a.parts as Json[])[i]))
        : item.type === 'ar'
          ? !!q.assertion && !!q.reason && (q.options as string[]).includes(a.answer as string)
          : item.type === 'mcq'
            ? inOptions(q, a)
            : !!q.question && !!a.modelAnswer && (a.markingPoints as string[]).length > 0;
    return { questionId: ref, ok };
  });
}

export type QuestionAsk = { chapterKey: string; set?: string; type?: QuestionType; from?: number; count?: number; language?: Lang };
export async function assistantQuestions(ctx: AssistantReader, q: QuestionAsk): Promise<unknown> {
  const o = await open(ctx, q.chapterKey);
  if (!isOpen(o)) return o;
  const lang = langOf(o.m, q.language);
  if (q.set && q.set !== 'test' && q.set !== 'written' && !o.raw.topics.some((t) => t.id === q.set)) return noTopic(o);
  const inSet = bank(o.raw).filter((b) => !q.set || b.set === q.set);
  const byType: Record<string, number> = {};
  for (const b of inSet) byType[typeOf(b.item.type)] = (byType[typeOf(b.item.type)] ?? 0) + 1;
  const all = inSet.filter((b) => !q.type || typeOf(b.item.type) === q.type);
  const from = q.from ?? 0;
  const page = all.slice(from, from + (q.count ?? 10));
  return {
    ...headOf(o, lang),
    ...(all.length === 0 ? no('no_such_questions', 'This chapter has no checked question of this kind. Say so. If you write your own, tell the parent it is yours and not from the book.') : {}),
    availableByType: byType,
    total: all.length,
    from,
    nextFrom: from + page.length < all.length ? from + page.length : null,
    questions: page.map((b) => ({ questionId: b.ref, type: typeOf(b.item.type), ...asked(b.item, lang) })),
    note: 'Ask one at a time and wait for the child’s answer. Call answers only after they have tried.',
  };
}

export async function assistantAnswers(ctx: AssistantReader, q: { chapterKey: string; questionIds: string[]; language?: Lang }): Promise<unknown> {
  const o = await open(ctx, q.chapterKey);
  if (!isOpen(o)) return o;
  const lang = langOf(o.m, q.language);
  const byRef = new Map(bank(o.raw).map((b) => [b.ref, b.item]));
  const ids = [...new Set(q.questionIds)];
  return {
    ...headOf(o, lang),
    source: 'TopperRoot’s own checked answer key for this chapter',
    answers: ids.flatMap((id) => {
      const item = byRef.get(id);
      return item ? [{ questionId: id, type: typeOf(item.type), ...answered(item, lang) }] : [];
    }),
    notFound: ids.filter((id) => !byRef.has(id)),
  };
}

// ---- what the child has done ----------------------------------------------------------------------------------------

// The title of a reader topic from its key (`<chapter key>.<topic id>`), out of the registry: no file is read.
export function readerTopicTitle(topicKey: string, lang: Lang): { chapter: string; topic: string } | null {
  const at = topicKey.lastIndexOf('.');
  const found = at > 0 ? bookChapter(topicKey.slice(0, at)) : null;
  const n = Number(/^t(\d{2})$/.exec(topicKey.slice(at + 1))?.[1] ?? 0);
  const title = found?.chapter.topicTitles?.[n - 1];
  return found && title ? { chapter: say(found.chapter.title, lang), topic: say(title, lang) } : null;
}

export async function assistantChapterProgress(ctx: AssistantReader, q: { chapterKey: string }): Promise<unknown> {
  const o = await open(ctx, q.chapterKey);
  if (!isOpen(o)) return o;
  const lang = langOf(o.m, undefined);
  const keys = o.raw.topics.map((t) => readerTopicKey(o.chapter.key, t.id)).filter((k): k is string => !!k);
  const rows = await withFamilyContext(familyClaims({ accountId: ctx.accountId, tokenVersion: ctx.tokenVersion }), async (db) =>
    (await db.query(`select topic_key, answered, correct, mastered_on from family.topic_progress where account_id = $1 and child_id = $2 and topic_key = any($3::text[])`, [ctx.accountId, ctx.childId, keys])).rows
  );
  const done = new Map(rows.map((r) => [String(r.topic_key), r]));
  return {
    ...headOf(o, lang),
    topics: o.raw.topics.map((t) => {
      const r = done.get(`${o.chapter.key}.${t.id}`);
      return { topicId: t.id, title: say(t.title, lang), started: !!r, answered: Number(r?.answered ?? 0), correct: Number(r?.correct ?? 0), mastered: !!r?.mastered_on };
    }),
    note: 'Only checks finished in the TopperRoot app are counted. Practice in this conversation is not saved; for it to count, the child does the topic’s check in the app.',
  };
}
