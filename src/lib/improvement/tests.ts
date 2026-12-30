// The two tests of an improvement group (C668). Both are made together, from the choice questions of the same chapters,
// in pairs: each question of the first test has a partner in the second from the same topic, of the same kind of thinking
// where there is one, and with as many options. So the second test asks the same learning, and never repeats a question.
// Up to three questions of each topic are kept for second tests (C679): the second test asks only those, the first never
// does, and the app leaves them out while a group on the chapter runs (contracts/kept-questions.ts), so nobody practises them.

import { ALIKE, itemRef, keptForSecondTest, plain, printable, type BankChapter, type BankItem, type Words } from '@/lib/contracts/kept-questions';

export type { Words };
export type TestQuestion = { chapterKey: string; topicId: string; q: Words; options: Words[]; answer: number };
export const TEST_LENGTH = 20;
export const TEST_MIN = 10;

type Pick = TestQuestion & { kind: string };
// Options that speak of the other options keep their places.
const FIXED_ORDER = /\b(all|none|both|neither|above)\b|सभी|दोनों|कोई नहीं|इनमें से/i;

function shuffled<T>(list: readonly T[], random: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function usable(chapterKey: string, topicId: string, item: BankItem, random: () => number): Pick | null {
  const p = printable(item);
  if (!p) return null;
  const { q, options: all, answer } = p;
  const order = all.some((w) => FIXED_ORDER.test(w.en) || FIXED_ORDER.test(w.hi)) ? all.map((_, i) => i) : shuffled(all.map((_, i) => i), random);
  return { chapterKey, topicId, q, options: order.map((i) => all[i]), answer: order.indexOf(answer), kind: item.bloom ?? '' };
}

// ---- making the two tests -----------------------------------------------------------------------------------------

// Each kept question with a partner for the first test: the same kind of thinking first, then any with as many options.
function matched(first: Pick[], kept: Pick[]): [Pick, Pick][] {
  const pairs: [Pick, Pick][] = [];
  const left = [...first];
  let waiting = kept;
  for (const same of ALIKE) {
    waiting = waiting.filter((k) => {
      const at = left.findIndex((p) => same(p) === same(k));
      if (at < 0) return true;
      pairs.push([left.splice(at, 1)[0], k]);
      return false;
    });
  }
  return pairs;
}

export type MadeTests = { ok: true; start: TestQuestion[]; end: TestQuestion[] } | { ok: false; reason: 'too_few_questions' };

export function makeTests(chapters: readonly BankChapter[], random: () => number = Math.random): MadeTests {
  const seen = new Set<string>();
  const byTopic: [Pick, Pick][][] = [];
  for (const chapter of chapters) {
    const kept = keptForSecondTest(chapter);
    for (const topic of chapter.topics) {
      const first: Pick[] = [];
      const second: Pick[] = [];
      for (const item of shuffled(topic.check?.items ?? [], random)) {
        const p = usable(chapter.chapter_key, topic.id, item, random);
        // The same words with the same options are one question, wherever they stand.
        const key = p ? [p.q.en, ...p.options.map((o) => o.en).sort()].map(plain).join('|') : '';
        if (!p || seen.has(key)) continue;
        seen.add(key);
        (item.id && kept.has(itemRef(topic.id, item.id)) ? second : first).push(p);
      }
      byTopic.push(matched(first, second));
    }
  }
  // A pair from each topic in turn, so a long topic never crowds out a short one.
  const chosen: [Pick, Pick][] = [];
  const order = shuffled(byTopic, random);
  while (chosen.length < TEST_LENGTH && order.some((t) => t.length)) {
    for (const t of order) if (chosen.length < TEST_LENGTH && t.length) chosen.push(t.shift()!);
  }
  if (chosen.length < TEST_MIN) return { ok: false, reason: 'too_few_questions' };
  const clean = ({ chapterKey, topicId, q, options, answer }: Pick): TestQuestion => ({ chapterKey, topicId, q, options, answer });
  return { ok: true, start: chosen.map((p) => clean(p[0])), end: shuffled(chosen, random).map((p) => clean(p[1])) };
}

export const countRight = (test: readonly TestQuestion[], answers: readonly number[]): number => test.filter((q, i) => answers[i] === q.answer).length;

export type ChildResult = { start: number | null; end: number | null };
export type GroupResult = { both: number; children: number; enough: boolean; startPercent: number | null; endPercent: number | null; points: number | null; rose: number; same: number; fell: number; met: boolean | null };
const tenth = (n: number) => Math.round(n * 10) / 10;

// The group's result: only the children who sat both tests count, and how many that is stays beside it. `met` is judged
// once, when the answers are closed for good (C679), so a part result never reads as the promise kept or broken, a
// result once given never changes, and a child who misses a test cannot hold it up. When
// fewer than the agreed number sat both tests (C680), the points are not judged at all: a handful is not the group.
export function groupResult(children: readonly ChildResult[], questions: number, targetPoints: number, final: boolean, minChildren: number): GroupResult {
  const both = children.filter((c): c is { start: number; end: number } => c.start !== null && c.end !== null);
  const percent = (sum: number) => tenth((sum / (both.length * questions)) * 100);
  const before = both.reduce((n, c) => n + c.start, 0);
  const after = both.reduce((n, c) => n + c.end, 0);
  const points = both.length ? tenth(((after - before) / (both.length * questions)) * 100) : null;
  return {
    both: both.length,
    children: children.length,
    enough: both.length >= minChildren,
    startPercent: both.length ? percent(before) : null,
    endPercent: both.length ? percent(after) : null,
    points,
    rose: both.filter((c) => c.end > c.start).length,
    same: both.filter((c) => c.end === c.start).length,
    fell: both.filter((c) => c.end < c.start).length,
    met: points !== null && final && both.length >= minChildren ? points >= targetPoints : null,
  };
}
