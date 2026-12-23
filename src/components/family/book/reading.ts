import type { LineSource, Spoken, VoiceMode } from '../voice/lineVoice';
import { wordAt } from './messages';

// C654: the lines the framed book reader asks to have said, one after the other. The server voice (when the family has
// it) is asked for a line by its chapter, topic and words, and the line after it is asked for at the same time (two ahead
// as a reading starts), so there is no silence between them. A reading keeps one voice: after the server voice fails the
// phone's voice reads the rest of it. A line the server will not read (not in the published book) is the phone's alone.

// The phone's own voice takes no server source.
const NONE: LineSource = { kind: 'chapter', chapterKey: '', blockId: '', sentence: 0 };

export type BookReading = {
  visit: VoiceMode; // the voice a new reading starts with
  fell: boolean; // the server voice failed in this reading
  on: boolean; // a reading is going: its steps follow one another without a stop
};

export type BookLines = { id: number; lang: 'en' | 'hi'; sentences: string[]; offset: number };

export async function sayBookLines(
  say: BookLines,
  deps: {
    chapterKey: string;
    topicId: () => string;
    reading: BookReading;
    alive: () => boolean;
    speakLine: (mode: VoiceMode, source: LineSource, phone: { text: string; lang: 'en' | 'hi'; rate: number; onWord?: (charIndex: number) => void }) => Promise<Spoken>;
    prefetchLine: (source: LineSource) => void;
    now: (i: number, word: { start: number; end: number } | null) => void;
    fell: (fell: boolean) => void;
    blocked: () => void;
  }
): Promise<'done' | 'left'> {
  const { reading } = deps;
  const starting = !reading.on;
  if (starting) {
    reading.on = true;
    reading.fell = false;
    deps.fell(false);
  }
  const source = (text: string): LineSource => ({ kind: 'book', chapterKey: deps.chapterKey, topicId: deps.topicId(), lang: say.lang, text });
  for (let k = 0; k < say.sentences.length; k++) {
    if (!deps.alive()) return 'left';
    const text = say.sentences[k];
    const i = say.offset + k;
    deps.now(i, null);
    const using: VoiceMode = reading.fell ? 'phone' : reading.visit;
    const server = using === 'server';
    const asked = deps.speakLine(using, server ? source(text) : NONE, {
      text,
      lang: say.lang,
      rate: 0.95,
      // The server voice reports no words: the sentence alone is marked.
      onWord: (c) => {
        if (deps.alive()) deps.now(i, wordAt(text, c));
      },
    });
    if (server) for (const next of say.sentences.slice(k + 1, k + (starting && k === 0 ? 3 : 2))) deps.prefetchLine(source(next));
    const spoken = await asked;
    if (!deps.alive() || spoken.cancelled) return 'left';
    if (spoken.blocked) {
      deps.blocked();
      return 'left';
    }
    if (spoken.temporary) {
      reading.fell = true;
      deps.fell(true);
    } else if (server && spoken.mode === 'phone') reading.visit = 'phone';
  }
  return 'done';
}
