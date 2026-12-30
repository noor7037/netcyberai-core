// The two tests of an improvement group (C668). Both are made together, from the choice questions of the same chapters,
// in pairs: each question of the first test has a partner in the second from the same topic, of the same kind of thinking
// where there is one, and with as many options. So the second test asks the same learning, and never repeats a question.

export type Words = { en: string; hi: string };
// The part of a reader chapter's file this needs.
type BankItem = { type: string; bloom?: string; comp?: unknown; q?: unknown; options?: unknown[]; answer?: number };
export type BankChapter = { chapter_key: string; topics: { id: string; check?: { items?: BankItem[] } }[] };
export type TestQuestion = { chapterKey: string; topicId: string; q: Words; options: Words[]; answer: number };
export const TEST_LENGTH = 20;
export const TEST_MIN = 10;

type Pick = TestQuestion & { kind: string };
export const words = (v: unknown): Words | null => {
  if (typeof v === 'string') return v.trim() ? { en: v.trim(), hi: v.trim() } : null;
  const o = (v ?? {}) as { en?: unknown; hi?: unknown };
  const en = typeof o.en === 'string' ? o.en.trim() : '';
  const hi = typeof o.hi === 'string' ? o.hi.trim() : '';
  return en || hi ? { en: en || hi, hi: hi || en } : null;
};
// A printed paper carries no picture, passage or lab, so a question that points at one is left out.
export const NEEDS_MORE = /\b(picture|figure|diagram|image|graph|map|passage|shown|above|below|lab)\b|चित्र|आरेख|ग्राफ|गद्यांश|नक्श/i;
// Options that speak of the other options keep their places.
const FIXED_ORDER = /\b(all|none|both|neither|above)\b|सभी|दोनों|कोई नहीं|इनमें से/i;
const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();

function shuffled<T>(list: readonly T[], random: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function usable(chapterKey: string, topicId: string, item: BankItem, random: () => number): Pick | null {
  if (item.type !== 'mcq' || item.comp) return null;
  const q = words(item.q);
  const options = (item.options ?? []).map(words);
  const answer = item.answer;
  if (!q || options.length < 2 || options.length > 4 || options.some((o) => !o) || typeof answer !== 'number' || !options[answer]) return null;
  const all = options as Words[];
  if ([q, ...all].some((w) => NEEDS_MORE.test(w.en) || NEEDS_MORE.test(w.hi))) return null;
  const order = all.some((w) => FIXED_ORDER.test(w.en) || FIXED_ORDER.test(w.hi)) ? all.map((_, i) => i) : shuffled(all.map((_, i) => i), random);
  return { chapterKey, topicId, q, options: order.map((i) => all[i]), answer: order.indexOf(answer), kind: item.bloom ?? '' };
}

function pairsOf(items: Pick[]): [Pick, Pick][] {
  const pairs: [Pick, Pick][] = [];
  let left = items;
  for (const same of [(p: Pick) => `${p.options.length}|${p.kind}`, (p: Pick) => `${p.options.length}`]) {
    const groups = new Map<string, Pick[]>();
    for (const p of left) groups.set(same(p), [...(groups.get(same(p)) ?? []), p]);
    left = [];
    for (const g of groups.values()) {
      while (g.length > 1) pairs.push([g.pop()!, g.pop()!]);
      left.push(...g);
    }
  }
  return pairs;
}

export type MadeTests = { ok: true; start: TestQuestion[]; end: TestQuestion[] } | { ok: false; reason: 'too_few_questions' };

export function makeTests(chapters: readonly BankChapter[], random: () => number = Math.random): MadeTests {
  const seen = new Set<string>();
  const byTopic: [Pick, Pick][][] = [];
  for (const chapter of chapters) {
    for (const topic of chapter.topics) {
      const items: Pick[] = [];
      for (const item of shuffled(topic.check?.items ?? [], random)) {
        const p = usable(chapter.chapter_key, topic.id, item, random);
        // The same words with the same options are one question, wherever they stand.
        const key = p ? [p.q.en, ...p.options.map((o) => o.en).sort()].map(plain).join('|') : '';
        if (!p || seen.has(key)) continue;
        seen.add(key);
        items.push(p);
      }
      byTopic.push(pairsOf(items));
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

// `here`: still an active child of the class. One who left cannot hold the result up; everyone else must sit both tests.
export type ChildResult = { start: number | null; end: number | null; here: boolean };
export type GroupResult = { both: number; children: number; startPercent: number | null; endPercent: number | null; points: number | null; rose: number; same: number; fell: number; met: boolean | null };
const tenth = (n: number) => Math.round(n * 10) / 10;

// The group's result: only the children who sat both tests count, and how many that is stays beside it. `met` needs
// both tests from every child still in the class, so a part result never reads as the promise kept or broken.
export function groupResult(children: readonly ChildResult[], questions: number, targetPoints: number): GroupResult {
  const both = children.filter((c): c is { start: number; end: number; here: boolean } => c.start !== null && c.end !== null);
  const waiting = children.some((c) => c.here && (c.start === null || c.end === null));
  const percent = (sum: number) => tenth((sum / (both.length * questions)) * 100);
  const before = both.reduce((n, c) => n + c.start, 0);
  const after = both.reduce((n, c) => n + c.end, 0);
  const points = both.length ? tenth(((after - before) / (both.length * questions)) * 100) : null;
  return {
    both: both.length,
    children: children.length,
    startPercent: both.length ? percent(before) : null,
    endPercent: both.length ? percent(after) : null,
    points,
    rose: both.filter((c) => c.end > c.start).length,
    same: both.filter((c) => c.end === c.start).length,
    fell: both.filter((c) => c.end < c.start).length,
    met: points !== null && !waiting ? points >= targetPoints : null,
  };
}
