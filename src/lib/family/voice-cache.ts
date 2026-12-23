import { createHash } from 'crypto';
import { familyVoiceCacheStorage } from '@/lib/storage/supabase-file-storage';
import { VOICE_PROFILE } from './voice-out';

// C654: the server voice's audio for PUBLISHED lesson text (voice-out.ts marks which lines are), in a private bucket.
// The same words are the same for every child, so they are made once: a hit is returned with no provider call and no
// voice turn taken from the family's day. An object is named only by what made the sound (provider, model with its voice,
// language, the words), so it holds nothing about anyone. A child's or a tutor's own words never come here: the speak
// route asks only for a published line. The store being away, or not set up, is a miss and never an error.

export type VoiceLink = { provider: string; model: string };
export type CachedVoice = { audio: Uint8Array; mediaType: 'audio/mpeg' | 'audio/wav' };

// A slow store never holds a child's reading up: past this it counts as a miss, or the save is left.
const READ_WAIT_MS = 1500;
const WRITE_WAIT_MS = 1500;

type Db = { query: (sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> };

// The provider and model Control has set first for the voice; null when none is set.
export async function voiceCacheLink(db: Db): Promise<VoiceLink | null> {
  const { rows } = await db.query(`select provider_id, model from control.ai_profiles where profile_id = $1`, [VOICE_PROFILE]);
  const provider = rows[0]?.provider_id;
  const model = rows[0]?.model;
  return typeof provider === 'string' && typeof model === 'string' && provider && model ? { provider, model } : null;
}

export function voiceCacheKey(link: VoiceLink, language: 'en' | 'hi', text: string): string {
  const words = text.normalize('NFC').replace(/\s+/g, ' ').trim();
  return createHash('sha256').update(JSON.stringify([link.provider, link.model, language, words])).digest('hex');
}

// A line holding a first name of this family would be spoken with the name taken out (the platform's scrub), so that
// audio is this family's alone and is never saved for others. Any match inside a word counts: skipping a save costs
// little.
export function safeToKeep(text: string, childFirstNames: readonly string[]): boolean {
  const low = text.toLowerCase();
  return childFirstNames.every((n) => !n.trim() || !low.includes(n.trim().toLowerCase()));
}

async function within<T>(ms: number, work: Promise<T>): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([work.catch(() => null), new Promise<null>((resolve) => (timer = setTimeout(() => resolve(null), ms)))]);
  } finally {
    clearTimeout(timer);
  }
}

export async function readCachedVoice(key: string): Promise<CachedVoice | null> {
  const audio = await within(READ_WAIT_MS, (async () => familyVoiceCacheStorage.get(key))());
  if (!audio?.length) return null;
  const wav = audio[0] === 0x52 && audio[1] === 0x49 && audio[2] === 0x46 && audio[3] === 0x46;
  return { audio, mediaType: wav ? 'audio/wav' : 'audio/mpeg' };
}

// Waited for, briefly: a serverless function may be stopped once it has answered. A second save of the same key is
// refused by the store, which is fine.
export async function saveCachedVoice(key: string, audio: Uint8Array, mediaType: string): Promise<void> {
  await within(WRITE_WAIT_MS, (async () => familyVoiceCacheStorage.put(key, audio, mediaType))());
}
