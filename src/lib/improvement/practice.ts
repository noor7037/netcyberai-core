import { NEEDS_MORE, words, type Words } from '@/lib/contracts/kept-questions';

// Written practice for an improvement group (C670): the short and long questions of one of its chapters, with the model
// answer and one marking point per mark, for the teacher to print. Practice only: neither test asks them and no mark is
// kept (groups.ts, practiceFor, says who may read them). Classes 3–5 have their own set beside the Chapter Check; from
// Class 6 they come from the chapter test.

export type WrittenQuestion = { long: boolean; marks: number; q: Words; model: Words; points: Words[] };
type Raw = { type?: string; marks?: number; q?: unknown; model?: unknown; rubric?: unknown[] };

export function writtenOf(chapter: unknown): WrittenQuestion[] {
  const c = chapter as { written?: { items?: Raw[] }; test?: { items?: Raw[] } };
  return (c.written?.items ?? c.test?.items ?? []).flatMap((i) => {
    if (i.type !== 'short' && i.type !== 'long') return [];
    const q = words(i.q);
    const model = words(i.model);
    const points = (i.rubric ?? []).map(words).filter((p): p is Words => !!p);
    if (!q || !model || !points.length) return [];
    // A sheet carries no picture, so a chapter-test question that points at one is left out. The written set is made for
    // paper (reader/scripts/check.mjs), and there "map" or "graph" is only a word.
    if (!c.written && (NEEDS_MORE.test(q.en) || NEEDS_MORE.test(q.hi))) return [];
    return [{ long: i.type === 'long', marks: i.marks ?? points.length, q, model, points }];
  });
}
