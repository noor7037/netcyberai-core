'use client';

import { useEffect } from 'react';
import { VOICE_KEYS } from '@/lib/family/voice-words';
import type { Words } from '@/lib/family/fill';
import { useVoiceRecorder } from '../voice/useVoiceRecorder';
import { micProblem } from './messages';

// C673: the microphone of the chapter reader's answer boxes. The reader is a frame of plain files, so this page listens
// for it: a tap in the frame starts or stops the shared recorder (the same limits, consent and server as the tutor's
// microphone) and only the words go back to the box. The recorder is given its message keys as its words, so what it
// reports is a key; the reader says it in its own words.

const KEYS = Object.fromEntries(VOICE_KEYS.map((k) => [k, k])) as Words;

export type MicAsk = { n: number; id: string; lang: 'en' | 'hi'; on: boolean };

export function ReaderMic({ ask, secondsLeft, to }: { ask: MicAsk; secondsLeft: number; to: (m: Record<string, unknown>) => void }) {
  const mic = useVoiceRecorder({ w: KEYS, onText: (text) => to({ type: 'heard', id: ask.id, text }), secondsLeft, lang: ask.lang, answer: true });
  useEffect(() => {
    if (ask.on) void mic.start();
    else mic.stop();
    // One tap is one start or stop: only the tap's own number starts this again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ask.n]);
  useEffect(() => {
    to({ type: 'mic', id: ask.id, state: mic.state, seconds: mic.elapsed, problem: mic.error ? micProblem(mic.error) : null });
  }, [to, ask.id, ask.n, mic.state, mic.elapsed, mic.error]);
  return null;
}
