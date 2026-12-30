import * as v1 from './v1';
import * as v2 from './v2';
import * as v3 from './v3';
import * as v4 from './v4';

// The family.answer_check prompt versions in this repository (docs/family-app/08 §7). Control chooses the active version;
// a version the code does not have falls back to the latest.
export type { AnswerCheckAsk } from './v1';
export type AnswerCheckPrompt = { version: string; system: () => string; user: (a: v1.AnswerCheckAsk) => string };

const PROMPTS: readonly AnswerCheckPrompt[] = [
  { version: v1.ANSWER_CHECK_PROMPT_VERSION, system: v1.answerCheckSystem, user: v1.answerCheckUser },
  { version: v2.ANSWER_CHECK_PROMPT_VERSION, system: v2.answerCheckSystem, user: v2.answerCheckUser },
  { version: v3.ANSWER_CHECK_PROMPT_VERSION, system: v3.answerCheckSystem, user: v3.answerCheckUser },
  { version: v4.ANSWER_CHECK_PROMPT_VERSION, system: v4.answerCheckSystem, user: v4.answerCheckUser },
];

export function answerCheckPrompt(chosen: string | null): AnswerCheckPrompt {
  return PROMPTS.find((p) => p.version === chosen) ?? PROMPTS[PROMPTS.length - 1];
}
