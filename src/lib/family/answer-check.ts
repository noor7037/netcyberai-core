import { activePromptVersion, prepareModeration, prepareText, type AiContext, type PreparedModeration, type PreparedText } from '@/lib/ai/platform';
import { answerCheckPrompt } from '@/lib/ai/prompts/family.answer_check';
import type { ReaderChapter } from './reader-library';

// C673: a child says or types an answer to a written question of the book (or tells a topic in their own words) and sees
// at once which points it has, what to add, and one to five stars. The question, its marking points and the model answer
// are read from our own chapter file, never from the phone. The AI only says yes, partly or no for each point; the stars
// are counted here. Practice only: the answer is not stored, and nothing goes to the school or the parent. The words
// leave the server only through the gateway, to a provider cleared for minors, with the family's names taken out.

type Db = { query: (sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[]; rowCount?: number | null }> };

export const ANSWER_MAX = 1500;
export const LINE_MAX = 240;
// How many answers one family account may have checked in an India day, Control's setting; its own count, beside the
// tutor's day. Used when the setting is missing or not a whole number.
export const ANSWER_CHECK_SETTING = 'family.answer_check.daily_requests';
export const ANSWER_CHECK_DEFAULT_DAILY = 100;

export type AnswerCheckInput = { chapterKey: string; itemId: string | null; topicId: string | null; answer: string; lang: 'en' | 'hi' };
export type PointMark = 'yes' | 'partly' | 'no';
export type AnswerReview = { stars: number; points: PointMark[]; well: string | null; fix: string | null };

const clean = (s: string) => s.replace(/[\u0000-\u001f\u007f-\u009f\u200b\u2060\ufeff]/g, ' ').replace(/\s+/g, ' ').trim();

// The body, checked: a chapter, exactly one of a question's id or a topic's id, and an answer with something in it.
export function checkAnswerBody(b: Record<string, unknown>): AnswerCheckInput | null {
  if (typeof b.chapterKey !== 'string' || typeof b.answer !== 'string' || (b.lang !== 'en' && b.lang !== 'hi')) return null;
  const itemId = typeof b.itemId === 'string' && /^[A-Za-z0-9_-]{1,60}$/.test(b.itemId) ? b.itemId : null;
  const topicId = typeof b.topicId === 'string' && /^t\d{2}$/.test(b.topicId) ? b.topicId : null;
  if ((itemId === null) === (topicId === null)) return null;
  const answer = clean(b.answer);
  if (answer.length > ANSWER_MAX || !/[\p{L}\p{N}]/u.test(answer)) return null;
  return { chapterKey: b.chapterKey, itemId, topicId, answer, lang: b.lang };
}

// ---- the question, from the chapter file ----------------------------------------------------------------------------

type Text = { en?: string; hi?: string } | string | undefined;
type WrittenItem = { id: string; type: string; q?: Text; model?: Text; rubric?: Text[] };
type WithWritten = Omit<ReaderChapter, 'topics'> & {
  test?: { items?: WrittenItem[] };
  written?: { items?: WrittenItem[] };
  topics: (ReaderChapter['topics'][number] & { steps?: { type: string; points?: Text[] }[] })[];
};
export type WrittenQuestion = { question: string; points: string[]; model: string | null };

export function writtenQuestion(chapter: ReaderChapter, at: Pick<AnswerCheckInput, 'itemId' | 'topicId' | 'lang'>): WrittenQuestion | null {
  const ch = chapter as WithWritten;
  const say = (t: Text) => (t === undefined ? '' : typeof t === 'string' ? t : (t[at.lang] ?? t.en ?? ''));
  if (at.itemId !== null) {
    const item = [...(ch.test?.items ?? []), ...(ch.written?.items ?? [])].find((i) => i.id === at.itemId && (i.type === 'short' || i.type === 'long'));
    const points = (item?.rubric ?? []).map(say);
    return item && points.length > 0 ? { question: say(item.q), points, model: say(item.model) || null } : null;
  }
  const topic = ch.topics.find((t) => t.id === at.topicId);
  const points = (topic?.steps ?? []).filter((s) => s.type === 'keypoints').flatMap((s) => s.points ?? []).map(say);
  return topic && points.length > 0 ? { question: `Tell in your own words what you understood about: ${say(topic.title)}`, points, model: null } : null;
}

// ---- reading the model's answer, and the stars ----------------------------------------------------------------------

export type Judged = { about: boolean; points: PointMark[]; well: string | null; fix: string | null };

// The words of a text, for comparing: letters, their vowel signs and digits only.
const wordsOf = (s: string): string[] => s.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];

// Whether the child really said the words the model calls wrong: most of them are in the answer (it may tidy a spelling).
function saidIn(quote: unknown, answer: string): boolean {
  const quoted = typeof quote === 'string' ? wordsOf(quote) : [];
  const said = new Set(wordsOf(answer));
  return quoted.length > 0 && quoted.filter((w) => said.has(w)).length / quoted.length >= 0.6;
}

// The question said back and nothing more: four words or more, all in the question's own order.
const repeats = (answer: string, question: string): boolean => {
  const a = wordsOf(answer);
  return a.length >= 4 && ` ${wordsOf(question).join(' ')} `.includes(` ${a.join(' ')} `);
};

// Read strictly: one mark for every point, in order, and two short plain lines. Anything else is null (the route says
// it could not check, and the child compares with the model answer as before).
// From prompt v2 a correction must name the child's own wrong words (C676); one that does not is dropped, so a right
// answer is not told to fix something.
export function parseJudged(raw: string, points: number, asked: { question: string; answer: string }): Judged | null {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  let o: Record<string, unknown>;
  try {
    o = JSON.parse(raw.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (typeof o.about !== 'boolean' || !Array.isArray(o.points) || o.points.length !== points) return null;
  if (!o.points.every((p): p is PointMark => p === 'yes' || p === 'partly' || p === 'no')) return null;
  const line = (v: unknown): string | null => {
    if (typeof v !== 'string') return null;
    const s = clean(v.replace(/<[^>]*>/g, ' ').replace(/[*_\u0060#]+/g, '').replace(/https?:\S+/gi, ''));
    return s === '' || s.toLowerCase() === 'null' ? null : s.length > LINE_MAX ? `${s.slice(0, LINE_MAX - 1).trimEnd()}…` : s;
  };
  const about = o.about && !(o.points.every((p) => p === 'no') && repeats(asked.answer, asked.question));
  const fix = !('wrong' in o) || saidIn(o.wrong, asked.answer) ? line(o.fix) : null;
  return { about, points: o.points, well: line(o.well), fix };
}

// One to five stars from the points: a real try always earns one, five when every point is there (C677: a
// correction beside them is shown but takes no star, since most were of right answers said in other words). An answer
// that is not about the question earns none and the child is asked to try again.
export function starsOf(j: Pick<Judged, 'about' | 'points'>): number {
  if (!j.about || j.points.length === 0) return 0;
  const credit = j.points.reduce((a, p) => a + (p === 'yes' ? 1 : p === 'partly' ? 0.5 : 0), 0);
  if (credit === j.points.length) return 5;
  return Math.min(4, 1 + Math.round((4 * credit) / j.points.length));
}

// ---- the daily allowance --------------------------------------------------------------------------------------------

async function answerCheckLimit(db: Db): Promise<number> {
  const { rows } = await db.query(`select value from control.settings where key = $1`, [ANSWER_CHECK_SETTING]);
  const v = rows[0]?.value;
  const n = typeof v === 'number' ? v : typeof v === 'string' && /^\d+$/.test(v) ? Number(v) : NaN;
  return Number.isInteger(n) && n >= 0 ? n : ANSWER_CHECK_DEFAULT_DAILY;
}

// One statement, so two taps at once cannot both take the last place.
async function takeAnswerCheck(db: Db, accountId: string, day: string, limit: number): Promise<boolean> {
  if (limit < 1) return false;
  const { rows } = await db.query(
    `insert into family.ai_daily as d (account_id, day, answer_checks) values ($1::uuid, $2::date, 1)
     on conflict (account_id, day) do update set answer_checks = d.answer_checks + 1 where d.answer_checks < $3::int
     returning answer_checks`,
    [accountId, day, limit]
  );
  return rows.length === 1;
}

async function giveBackAnswerCheck(db: Db, accountId: string, day: string) {
  await db.query(`update family.ai_daily set answer_checks = greatest(answer_checks - 1, 0) where account_id = $1::uuid and day = $2::date`, [accountId, day]);
}

// ---- the check: two short transactions with the AI between them (F1-3: no connection is held while it reads) ----------

export type AnswerCheckError = 'daily_limit' | 'failed' | 'not_suitable';
export type ReadyCheck = { ai: AiContext; answer: string; question: string; points: number; text: PreparedText; moderation: PreparedModeration };

// 1. In the family's transaction: a place from the day, and the gateway's own checks.
export async function prepareAnswerCheck(db: Db, ai: AiContext, classLevel: number | null, q: WrittenQuestion, input: AnswerCheckInput): Promise<{ ok: true; ready: ReadyCheck } | { ok: false; error: AnswerCheckError }> {
  if (!(await takeAnswerCheck(db, ai.accountId, ai.day, await answerCheckLimit(db)))) return { ok: false, error: 'daily_limit' };
  const safety = await prepareModeration(db as never, ai, 'family.answer_check');
  const prompt = answerCheckPrompt(await activePromptVersion(db as never, 'family.answer_check'));
  const out = safety.ok
    ? await prepareText(db as never, ai, 'family.answer_check', {
        system: prompt.system(),
        messages: [{ role: 'user', content: prompt.user({ ...q, answer: input.answer, lang: input.lang, classLevel }) }],
        responseFormat: 'json',
        maxTokens: 500,
        temperature: 0.1,
      })
    : null;
  if (!safety.ok || !out?.ok) {
    await giveBackAnswerCheck(db, ai.accountId, ai.day);
    return { ok: false, error: 'failed' };
  }
  return { ok: true, ready: { ai, answer: input.answer, question: q.question, points: q.points.length, text: out.text, moderation: safety.moderation } };
}

// 2. With no transaction open: the reading, then the safety check on the child's words and the lines together.
// 3. `finish`, in the next transaction: the metering, and the place given back when nothing could be said.
export async function runAnswerCheck(r: ReadyCheck): Promise<{ result: { ok: true; review: AnswerReview } | { ok: false; error: AnswerCheckError }; finish: (db: Db) => Promise<void> }> {
  const sent = await r.text.send().catch(() => null);
  const judged = sent?.result.ok ? parseJudged(sent.result.text, r.points, r) : null;
  const verdict = judged ? await r.moderation.check({ user: r.answer, assistant: [judged.well, judged.fix].filter(Boolean).join('\n') || undefined }).catch(() => null) : null;
  const result =
    !judged || !verdict
      ? ({ ok: false, error: 'failed' } as const)
      : !verdict.safe
        ? ({ ok: false, error: 'not_suitable' } as const)
        : ({ ok: true, review: { stars: starsOf(judged), points: judged.points, well: judged.about ? judged.well : null, fix: judged.about ? judged.fix : null } } as const);
  return {
    result,
    finish: async (db) => {
      await sent?.record(db as never);
      await r.moderation.record(db as never);
      if (!result.ok && result.error === 'failed') await giveBackAnswerCheck(db, r.ai.accountId, r.ai.day);
    },
  };
}
