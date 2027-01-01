import * as v1 from './v1';

// The exams.read_question_paper prompt versions in this repository (docs/family-app/08 §7). Control chooses the active
// version; a version the code does not have falls back to the latest.
export type { PaperCarry, ReadQuestionPaperAsk } from './v1';
export type ReadQuestionPaperPrompt = { version: string; system: (a: v1.ReadQuestionPaperAsk) => string; user: (a: v1.ReadQuestionPaperAsk) => string };

const PROMPTS: readonly ReadQuestionPaperPrompt[] = [{ version: v1.READ_QUESTION_PAPER_PROMPT_VERSION, system: v1.readQuestionPaperSystem, user: v1.readQuestionPaperUser }];

export function readQuestionPaperPrompt(chosen: string | null): ReadQuestionPaperPrompt {
  return PROMPTS.find((p) => p.version === chosen) ?? PROMPTS[PROMPTS.length - 1];
}
