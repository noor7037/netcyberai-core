// The questions of a chapter kept for a school's second test (C679), chosen from the chapter file itself, so the school's
// side (improvement/tests.ts) and the app (family/held-back.ts) always agree and no list is stored. Plain rules, no database.

export type Words = { en: string; hi: string };
// The part of a reader chapter's file this needs.
export type BankItem = { id?: string; type: string; bloom?: string; comp?: unknown; q?: unknown; options?: unknown[]; answer?: number };
export type BankChapter = { chapter_key: string; topics: { id: string; check?: { items?: BankItem[] } }[] };

export const words = (v: unknown): Words | null => {
  if (typeof v === 'string') return v.trim() ? { en: v.trim(), hi: v.trim() } : null;
  const o = (v ?? {}) as { en?: unknown; hi?: unknown };
  const en = typeof o.en === 'string' ? o.en.trim() : '';
  const hi = typeof o.hi === 'string' ? o.hi.trim() : '';
  return en || hi ? { en: en || hi, hi: hi || en } : null;
};
// A printed paper carries no picture, passage or lab, so a question that points at one is left out.
export const NEEDS_MORE = /\b(picture|figure|diagram|image|graph|map|passage|shown|above|below|lab)\b|चित्र|आरेख|ग्राफ|गद्यांश|नक्श/i;
export const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();

// The question as a printed paper can ask it, or null when it cannot.
export function printable(item: BankItem): { q: Words; options: Words[]; answer: number } | null {
  if (item.type !== 'mcq' || item.comp) return null;
  const q = words(item.q);
  const options = (item.options ?? []).map(words);
  const answer = item.answer;
  if (!q || options.length < 2 || options.length > 4 || options.some((o) => !o) || typeof answer !== 'number' || !options[answer]) return null;
  const all = options as Words[];
  if ([q, ...all].some((w) => NEEDS_MORE.test(w.en) || NEEDS_MORE.test(w.hi))) return null;
  return { q, options: all, answer };
}

type Sort = { options: unknown[]; kind: string };
// How two questions are alike, closest first: as many options and the same kind of thinking, then as many options.
export const ALIKE = [(p: Sort) => `${p.options.length}|${p.kind}`, (p: Sort) => `${p.options.length}`];

function pairsOf<P extends Sort>(items: P[]): [P, P][] {
  const pairs: [P, P][] = [];
  let left = items;
  for (const same of ALIKE) {
    const groups = new Map<string, P[]>();
    for (const p of left) groups.set(same(p), [...(groups.get(same(p)) ?? []), p]);
    left = [];
    for (const g of groups.values()) {
      while (g.length > 1) pairs.push([g.pop()!, g.pop()!]);
      left.push(...g);
    }
  }
  return pairs;
}

const KEEP = 3;
// A fixed order that has nothing to do with the order in the book: the same on every server, so no list is stored.
const rank = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};
// How often each sentence stands anywhere in the chapter: as a question of its lessons, checks or chapter test, or as
// part of a lesson's own words.
function timesSaid(node: unknown, count = new Map<string, number>()): Map<string, number> {
  const said = Array.isArray(node) ? null : words(node);
  if (said) count.set(plain(said.en), (count.get(plain(said.en)) ?? 0) + 1);
  else if (node && typeof node === 'object') for (const x of Object.values(node)) timesSaid(x, count);
  return count;
}
export const itemRef = (topicId: string, itemId: string) => `${topicId}:${itemId}`;

// The chapter's kept questions, as `<topic>:<item>`. Each has a partner in its topic that is not kept, and a check of
// eight still has the five it draws. One whose words also stand elsewhere in the chapter is never kept: the child
// would meet it there.
export function keptForSecondTest(chapter: BankChapter): Set<string> {
  const said = timesSaid(chapter);
  const out = new Set<string>();
  for (const topic of chapter.topics) {
    const items = topic.check?.items ?? [];
    const fit = items
      .flatMap((i) => {
        const p = i.id ? printable(i) : null;
        return p ? [{ id: i.id!, kind: i.bloom ?? '', options: p.options, only: said.get(plain(p.q.en)) === 1 }] : [];
      })
      .sort((a, b) => rank(a.id) - rank(b.id) || (a.id < b.id ? -1 : 1));
    const most = Math.min(KEEP, Math.floor(items.length / 2));
    pairsOf(fit)
      .flatMap(([a, b]) => (b.only ? [b.id] : a.only ? [a.id] : []))
      .slice(0, most)
      .forEach((id) => out.add(itemRef(topic.id, id)));
  }
  return out;
}

// The chapter as the app shows it while a group on it runs. The file itself is not changed.
export function withoutKept<C extends BankChapter>(chapter: C): C {
  const kept = keptForSecondTest(chapter);
  if (!kept.size) return chapter;
  return {
    ...chapter,
    topics: chapter.topics.map((t) => (t.check?.items ? { ...t, check: { ...t.check, items: t.check.items.filter((i) => !i.id || !kept.has(itemRef(t.id, i.id))) } } : t)),
  };
}
