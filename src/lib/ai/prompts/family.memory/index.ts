import * as v1 from './v1';

// The family.memory prompt versions in this repository (docs/family-app/08 §7). Control chooses the active version; a
// version the code does not have falls back to the latest.
export type { MemoryAsk } from './v1';
export { MEMORY_MAX } from './v1';
export type MemoryPrompt = { version: string; system: (language: 'en' | 'hi') => string; user: (a: v1.MemoryAsk) => string };

const PROMPTS: readonly MemoryPrompt[] = [{ version: v1.MEMORY_PROMPT_VERSION, system: v1.memorySystem, user: v1.memoryUser }];

export function memoryPrompt(chosen: string | null): MemoryPrompt {
  return PROMPTS.find((p) => p.version === chosen) ?? PROMPTS[PROMPTS.length - 1];
}
