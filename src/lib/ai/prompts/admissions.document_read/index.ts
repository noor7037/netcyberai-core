import * as v1 from './v1';

// The admissions.document_read prompt versions in this repository (C566). Control chooses the active version; a
// version the code does not have falls back to the latest.
export type DocumentReadPrompt = { version: string; system: () => string; user: () => string };

const PROMPTS: readonly DocumentReadPrompt[] = [{ version: v1.DOCUMENT_READ_PROMPT_VERSION, system: v1.documentReadSystem, user: v1.documentReadUser }];

export function documentReadPrompt(chosen: string | null): DocumentReadPrompt {
  return PROMPTS.find((p) => p.version === chosen) ?? PROMPTS[PROMPTS.length - 1];
}
