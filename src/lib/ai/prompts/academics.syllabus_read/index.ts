import * as v1 from './v1';

// The academics.syllabus_read prompt versions in this repository (docs/family-app/08 §7). Control chooses the active
// version; a version the code does not have falls back to the latest.
export type { SyllabusReadAsk } from './v1';
export type SyllabusReadPrompt = { version: string; system: (a: v1.SyllabusReadAsk) => string; user: (a: v1.SyllabusReadAsk) => string };

const PROMPTS: readonly SyllabusReadPrompt[] = [{ version: v1.SYLLABUS_READ_PROMPT_VERSION, system: v1.syllabusReadSystem, user: v1.syllabusReadUser }];

export function syllabusReadPrompt(chosen: string | null): SyllabusReadPrompt {
  return PROMPTS.find((p) => p.version === chosen) ?? PROMPTS[PROMPTS.length - 1];
}
