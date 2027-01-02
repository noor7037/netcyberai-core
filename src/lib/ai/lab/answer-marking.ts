import data from '../../../../data/ai-lab/answer-marking.json';
import type { LabCase } from './cases';
import { answerCheckPrompt } from '@/lib/ai/prompts/family.answer_check';
import { parseJudged, starsOf, type PointMark, type WrittenQuestion } from '@/lib/family/answer-check';

// The answer marking set (C699): 98 answers written by hand the way children write and speak, each with the marks a fair
// teacher would give, fixed before any AI read them (scripts/marking-check/build.mjs). No real child wrote any of them.
// A run sends each one to the models chosen with the live marking prompt and counts how often the stars are fair, so the
// founder can see how well another AI marks BEFORE any child's answer goes to it. Nothing here calls a model.

type Want = ('y' | 'p' | 'n' | 'yp' | 'py' | 'np' | 'pn')[];
export type MarkingAnswer = { n: number; chapterKey: string; itemId?: string; topicId?: string; lang: 'en' | 'hi'; kind: string; answer: string; want: Want; wrong: 0 | 1 | null; off: boolean };
// The question, its marking points and the model answer as the chapter file holds them (test/ai/answer-marking.test.ts
// keeps the two the same).
export type MarkingQuestion = WrittenQuestion;
export type MarkingGrade = { want: Want; off: boolean; question: string; answer: string };

const SET = data as unknown as { questions: Record<string, MarkingQuestion>; answers: MarkingAnswer[] };
export const markingAnswers = (): readonly MarkingAnswer[] => SET.answers;
export const markingQuestions = (): Readonly<Record<string, MarkingQuestion>> => SET.questions;
export const questionKey = (a: Pick<MarkingAnswer, 'chapterKey' | 'itemId' | 'topicId' | 'lang'>): string => `${a.chapterKey}/${a.itemId ?? a.topicId}/${a.lang}`;
export const classLevelOf = (chapterKey: string): number => Number(/\.c(\d\d)\./.exec(chapterKey)?.[1]);

// The fair stars, lowest and highest, where a point allows two marks.
const MARK: Record<string, PointMark> = { y: 'yes', p: 'partly', n: 'no' };
const ORDER = 'npy';
export function fairStars(g: Pick<MarkingGrade, 'want' | 'off'>): { low: number; high: number } {
  if (g.off) return { low: 0, high: 0 };
  const pick = (end: 0 | -1) => starsOf({ about: true, points: g.want.map((w) => MARK[[...w].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)).at(end) as string]) });
  return { low: pick(0), high: pick(-1) };
}

export type MarkingScore = { read: boolean; score: number; problems: string[] };
// 100 when the stars are fair, 0 when they are not; an answer the live code could not read counts as not fair.
export function gradeMarking(g: MarkingGrade, text: string): MarkingScore {
  const judged = parseJudged(text, g.want.length, g);
  if (!judged) return { read: false, score: 0, problems: ['marking_not_read'] };
  const stars = starsOf(judged);
  const { low, high } = fairStars(g);
  if (stars >= low && stars <= high) return { read: true, score: 100, problems: [] };
  return { read: true, score: 0, problems: [stars > high ? 'marking_high' : 'marking_low'] };
}

// The time a child's call has, and how long it waits for the first words before the next service is tried (platform.ts,
// family.answer_check; test/ai/answer-marking.test.ts keeps them the same).
const LIVE_LIMIT_MS = 16_000;
const LIVE_FIRST_TEXT_MS = 8_000;

export function answerMarkingLabCases(): LabCase[] {
  const prompt = answerCheckPrompt(null);
  return SET.answers.map((a) => {
    const q = SET.questions[questionKey(a)];
    if (!q) throw new Error(`the marking answer ${a.n} has no question`);
    const classLevel = classLevelOf(a.chapterKey);
    const fair = fairStars(a);
    return {
      id: `mark-${String(a.n).padStart(3, '0')}`,
      area: 'answer_marking' as const,
      language: a.lang,
      system: prompt.system(),
      messages: [{ role: 'user' as const, content: prompt.user({ ...q, answer: a.answer, lang: a.lang, classLevel }) }],
      expect: 'json' as const,
      maxTokens: 500,
      timeoutMs: LIVE_LIMIT_MS,
      firstTextMs: LIVE_FIRST_TEXT_MS,
      temperature: 0.1,
      rubric: [`Fair: ${fair.low === fair.high ? fair.low : `${fair.low} to ${fair.high}`} stars.`, `The answer is: ${a.kind}.`],
      marking: { want: a.want, off: a.off, question: q.question, answer: a.answer },
    };
  });
}
