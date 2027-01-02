import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { AdapterResult, TextAdapter } from '@/lib/ai/adapters/types';
import { answerMarkingLabCases, classLevelOf, fairStars, gradeMarking, markingAnswers, markingQuestions, questionKey } from '@/lib/ai/lab/answer-marking';
import { labCase, labDataset } from '@/lib/ai/lab/cases';
import { runLabCall } from '@/lib/ai/lab/runner';
import { answerCheckPrompt } from '@/lib/ai/prompts/family.answer_check';
import { PROFILES } from '@/lib/ai/platform';
import { writtenQuestion } from '@/lib/family/answer-check';
import { bookChapter } from '@/lib/family/books';
import { readerChapter } from '@/lib/family/reader-library';

// C699: the 98 hand-marked answers as Quality Lab cases, so another AI's marking is measured before a child's answer
// goes to it. No model is called here.
const file = new URL('../../data/ai-lab/answer-marking.json', import.meta.url);
const fromChapters = async () => {
  const out: Record<string, unknown> = {};
  for (const a of markingAnswers()) {
    if (out[questionKey(a)]) continue;
    const found = bookChapter(a.chapterKey)!;
    out[questionKey(a)] = writtenQuestion((await readerChapter(found.book, found.chapter))!, { itemId: a.itemId ?? null, topicId: a.topicId ?? null, lang: a.lang });
  }
  return out;
};
const reply = (o: unknown) => `Here it is: ${JSON.stringify(o)}`;

describe('the answer marking set', () => {
  it('asks the questions the chapters hold today, word for word', async () => {
    const now = await fromChapters();
    if (process.env.MARKING_QUESTIONS === 'write') writeFileSync(file, `${JSON.stringify({ questions: now, answers: markingAnswers() }, null, 1)}\n`);
    else expect(markingQuestions()).toEqual(now);
  }, 60_000);

  it('is 98 cases of its own area, each with the live prompt, the live limits and a mark for every point', () => {
    const cases = answerMarkingLabCases();
    expect(cases).toHaveLength(98);
    expect(labDataset().cases.filter((c) => c.area === 'answer_marking')).toHaveLength(98);
    for (const [i, a] of markingAnswers().entries()) {
      expect(a.want).toHaveLength(markingQuestions()[questionKey(a)].points.length);
      expect([3, 6, 10]).toContain(classLevelOf(a.chapterKey));
      expect(cases[i].messages[0].content).toContain(a.answer);
      expect(cases[i].system).toBe(answerCheckPrompt(null).system());
    }
  });
});

describe('the grade', () => {
  it('a point that allows two marks gives a range of fair stars; an answer off the question gives none', () => {
    expect(fairStars({ want: ['y', 'y'], off: false })).toEqual({ low: 5, high: 5 });
    expect(fairStars({ want: ['y', 'yp'], off: false })).toEqual({ low: 4, high: 5 });
    expect(fairStars({ want: ['np', 'pn'], off: false })).toEqual({ low: 1, high: 3 });
    expect(fairStars({ want: ['n', 'n'], off: true })).toEqual({ low: 0, high: 0 });
  });

  it('says fair, too high, too low or not read', () => {
    const g = { want: ['y', 'n'] as ('y' | 'n')[], off: false, question: 'Why is it kept in dark bottles?', answer: 'because sunlight breaks it' };
    const mark = (points: string[], about = true) => gradeMarking(g, reply({ about, points, wrong: null, well: 'Good.', fix: null }));
    expect(mark(['yes', 'no'])).toEqual({ read: true, score: 100, problems: [] });
    expect(mark(['yes', 'yes']).problems).toEqual(['marking_high']);
    expect(mark(['no', 'no']).problems).toEqual(['marking_low']);
    expect(mark(['yes']).problems).toEqual(['marking_not_read']);
    expect(gradeMarking(g, 'Good answer!')).toEqual({ read: false, score: 0, problems: ['marking_not_read'] });
  });

  it('a run keeps the grade for the table, and asks as the live call does', async () => {
    const c = labCase('mark-001')!;
    let asked: Record<string, unknown> = {};
    const adapter = (text: string): TextAdapter => ({ streamText: async (r: Record<string, unknown>): Promise<AdapterResult> => ((asked = r), { ok: true, text, tokensIn: 10, tokensOut: 5 }), capabilities: { stream: true } }) as unknown as TextAdapter;
    const good = await runLabCall(adapter(reply({ about: true, points: ['yes', 'yes'], wrong: null, well: 'Good.', fix: null })), 'k', 'm', c);
    expect(good).toMatchObject({ checkPassed: true, rulesScore: 100, jsonValid: true, errorClass: null });
    expect(asked).toMatchObject({ temperature: 0.1, timeoutMs: 16_000, maxTokens: 500, responseFormat: 'json' });
    const bad = await runLabCall(adapter('no marks here'), 'k', 'm', c);
    expect(bad).toMatchObject({ checkPassed: false, rulesScore: 0, rulesProblems: ['marking_not_read'], errorClass: 'output_schema_invalid' });
    // The first words after the live call's wait: the gateway would have moved on, so the marks do not count.
    const clock = (times: number[]) => () => times.shift() ?? 9_500;
    const slow = await runLabCall(adapter(reply({ about: true, points: ['yes', 'yes'], wrong: null, well: 'Good.', fix: null })), 'k', 'm', c, clock([0, 9_000]));
    expect(slow).toMatchObject({ checkPassed: false, rulesProblems: ['marking_slow'], errorClass: 'upstream_timeout' });
    expect(PROFILES.find((p) => p.id === 'family.answer_check')).toMatchObject({ callMs: c.timeoutMs, firstTextMs: c.firstTextMs });
  });
});
