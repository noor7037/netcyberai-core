import { describe, expect, it } from 'vitest';
import { bookRefProblems, chaptersForQuestions, matchBookItem, refForMarking, type BookRef } from '@/lib/content/book-ref';

// A school book's private reference (C561): its checks, what marking reads, and which chapter a question is from.
// Original test words only.
const ref = (n: number, title: string, items: { text: string; answer: string }[], type: BookRef['exercises'][number]['type'] = 'short_answer'): BookRef => ({
  chapter_no: n,
  title,
  title_hi: null,
  kind: 'story',
  pages: [n * 2],
  text_en: [`${title}: a short story for the test.`],
  text_hi: [],
  vocabulary: [{ en: 'river', hi: 'नदी' }],
  exercises: [{ number: '1', instruction: 'Answer these', instruction_hi: null, type, word_box: null, items: items.map((it, i) => ({ label: 'abcdef'[i], text: it.text, hint: null, answer: it.answer, accept: [], key_words: [], open: false })) }],
  notes: [],
});
const KITE = ref(1, 'The Kite', [
  { text: 'What colour was the kite Meena made?', answer: 'The kite was red.' },
  { text: 'Where did the wind take the kite?', answer: 'Over the river.' },
]);
const FARM = ref(2, 'The Farm', [
  { text: 'How many cows did Ravi have on his farm?', answer: 'Ravi had three cows.' },
  { text: 'Why did Ravi wake up early?', answer: 'To milk the cows.' },
]);

describe('the checks', () => {
  it('passes a complete reference and names each problem of a bad one', () => {
    expect(bookRefProblems(KITE, 1)).toEqual([]);
    expect(bookRefProblems(KITE, 2)).toEqual(['chapter_no: 1, expected 2']);
    const bad = structuredClone(KITE) as unknown as { exercises: { items: Record<string, unknown>[] }[] };
    bad.exercises[0].items[0].label = '';
    bad.exercises[0].items[1].label = 'a';
    expect(bookRefProblems(bad)).toEqual(['exercises[0].items[0].label: required']);
    const tf = ref(3, 'TF', [{ text: 'The sky is green.', answer: 'False' }], 'true_false');
    expect(bookRefProblems(tf)).toEqual(['exercises[0].items[0].answer: T or F']);
  });
});

describe('what marking reads', () => {
  it('carries the text, the words and every item with its key, cut at a line', () => {
    const text = refForMarking(KITE);
    expect(text).toContain('Lesson 1: The Kite');
    expect(text).toContain('1(a) What colour was the kite Meena made? => The kite was red.');
    expect(text).toContain('Word list: river');
    const short = refForMarking(KITE, 60);
    expect(short.length).toBeLessThanOrEqual(60);
    expect(short.endsWith('\n')).toBe(false);
  });
});

describe('which chapter a question is from', () => {
  it("finds the item a teacher copied, shortened or with a slip", () => {
    expect(matchBookItem('What colour was the kite Meena made?', [KITE, FARM])).toMatchObject({ chapterNo: 1, exercise: '1', label: 'a' });
    expect(matchBookItem('How many cows did Ravi have', [KITE, FARM])).toMatchObject({ chapterNo: 2, label: 'a' });
    expect(matchBookItem('Why did Ravi wake up erly?', [KITE, FARM])).toMatchObject({ chapterNo: 2, label: 'b' });
  });
  it('never forces a question the book does not have', () => {
    expect(matchBookItem('Write the table of seven.', [KITE, FARM])).toBeNull();
    expect(matchBookItem('Why?', [KITE, FARM])).toBeNull();
  });
  it("lists a paper's chapters: the units' own first, then matched ones, at most three", () => {
    expect(chaptersForQuestions([{ prompt: 'Where did the wind take the kite?', bookChapter: null }, { prompt: 'Anything', bookChapter: 2 }], [KITE, FARM])).toEqual([2, 1]);
    expect(chaptersForQuestions([{ prompt: 'Write the table of seven.', bookChapter: null }], [KITE, FARM])).toEqual([]);
  });
});
