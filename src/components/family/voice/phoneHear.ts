'use client';

import { Capacitor, registerPlugin } from '@capacitor/core';
import type { SpeechRecognitionPlugin } from '@capgo/capacitor-speech-recognition';

// Slice 3 (docs/48): the Android voice benchmark. The phone's own speech recognizer (@capgo/capacitor-speech-recognition,
// pinned to 7.2.x for Capacitor 7) hears the child's question in the app shell, so no recording is uploaded to us. It
// runs only while Control's `phone_hear` switch is on, which is off by default: 7.2.x has no on-device-only option, so
// the phone's recognizer may use the phone maker's service, and the founder decides when to run it. Only in the Android
// shell with the plugin present; anything else, or any failure, returns null and the caller records and sends as before
// (POST /api/family/voice, src/lib/family/voice-hear.ts). The words then go through the tutor's own checks like typed
// words. The timings stay on the phone for the benchmark (phoneHearTimings), never the words.

const PLUGIN = 'SpeechRecognition';
const Native = registerPlugin<SpeechRecognitionPlugin>(PLUGIN);

// The benchmark's measures, on the phone only: how long the recognizer took and whether it heard words.
export type PhoneHearTiming = { ms: number; heard: boolean; lang: 'en' | 'hi' };
export const phoneHearTimings: PhoneHearTiming[] = [];
const TIMINGS_MAX = 50;

export const phoneHearPresent = (): boolean => typeof window !== 'undefined' && Capacitor.isNativePlatform() && Capacitor.isPluginAvailable(PLUGIN);

// The language the recognizer listens for: Hindi (India) for a Hindi-speaking child, which also hears the English words
// children mix in; Indian English otherwise.
export const recognizerLanguage = (lang: 'en' | 'hi') => (lang === 'hi' ? 'hi-IN' : 'en-IN');

// The words heard, or null to fall back to the server.
export async function hearOnPhone(lang: 'en' | 'hi'): Promise<string | null> {
  if (!phoneHearPresent()) return null;
  const began = Date.now();
  try {
    if (!(await Native.available()).available) return null;
    let perm = (await Native.checkPermissions()).speechRecognition;
    if (perm !== 'granted') perm = (await Native.requestPermissions()).speechRecognition;
    if (perm !== 'granted') return null;
    const { matches } = await Native.start({ language: recognizerLanguage(lang), maxResults: 1, partialResults: false, popup: false });
    const text = (matches?.[0] ?? '').replace(/\s+/g, ' ').trim().slice(0, 500);
    record({ ms: Date.now() - began, heard: text.length > 0, lang });
    return text.length > 0 ? text : null;
  } catch {
    record({ ms: Date.now() - began, heard: false, lang });
    return null;
  }
}

export async function stopHearing(): Promise<void> {
  if (phoneHearPresent()) await Native.stop().catch(() => undefined);
}

function record(t: PhoneHearTiming) {
  phoneHearTimings.push(t);
  if (phoneHearTimings.length > TIMINGS_MAX) phoneHearTimings.shift();
}
