// What the chapter reader (reader/reader.js) and its framing page say to each other (W22-S2). Pure: no React, no
// browser. Everything from the reader is data to check, never trusted: sentences are counted and cut, the language is
// one of two, the context is short plain text.

export type FromReader = {
  source: 'nca-reader';
  type: 'ready' | 'where' | 'stop' | 'speak' | 'ask' | 'tap' | 'state' | 'chrome' | 'checked' | 'wrong' | 'mic' | 'answer';
  hidden?: unknown; // 'chrome': the reader's bars stepped aside while reading down (or came back)
  id?: unknown;
  lang?: unknown;
  sentences?: unknown;
  offset?: unknown;
  chapter?: unknown;
  topic?: unknown;
  topicId?: unknown;
  lab?: unknown;
  question?: unknown;
  context?: unknown;
  // W23-A: a tap on a word or a selection (text, context, rect in the frame, the step and sentence it fell in), and the
  // reader's reading state for the bar (playing, percent, whether the screen can read).
  text?: unknown;
  rect?: unknown;
  step?: unknown;
  sent?: unknown;
  playing?: unknown;
  percent?: unknown;
  can?: unknown;
  // C673: the microphone of an answer box ('mic', on or off) and an answer to check ('answer', its words in `text`).
  on?: unknown;
  // 'checked' (docs/50 §1a): a finished topic check's chosen options.
  answers?: unknown;
};

export const MAX_SENTENCES = 120;
export const MAX_SENTENCE_CHARS = 600;

// The sentences to say, or null when the message is not a well formed request to speak.
export function cleanSpeak(m: Pick<FromReader, 'id' | 'lang' | 'sentences' | 'offset'>): { id: number; lang: 'en' | 'hi'; sentences: string[]; offset: number } | null {
  if (typeof m.id !== 'number' || !Number.isInteger(m.id)) return null;
  if (m.lang !== 'en' && m.lang !== 'hi') return null;
  if (!Array.isArray(m.sentences) || m.sentences.length === 0 || m.sentences.length > MAX_SENTENCES) return null;
  const sentences = m.sentences.map((s) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, MAX_SENTENCE_CHARS) : ''));
  if (sentences.some((s) => !s)) return null;
  const offset = typeof m.offset === 'number' && Number.isInteger(m.offset) && m.offset >= 0 && m.offset < 10000 ? m.offset : 0;
  return { id: m.id, lang: m.lang, sentences, offset };
}

// The word that starts at (or holds) a character of the sentence, as the reader highlights it; null between words.
export function wordAt(text: string, charIndex: number): { start: number; end: number } | null {
  let a = Math.min(Math.max(charIndex, 0), text.length);
  while (a > 0 && !/\s/.test(text[a - 1])) a--;
  let b = Math.min(Math.max(charIndex, 0), text.length);
  while (b < text.length && !/\s/.test(text[b])) b++;
  return b > a ? { start: a, end: b } : null;
}

// The line the tutor is given about where the child is: the chapter and, when there is one, the topic.
export function aboutLine(chapter: string, topic: string): string {
  const c = chapter.replace(/\s+/g, ' ').trim();
  const t = topic.replace(/\s+/g, ' ').trim();
  return (t ? `${c} / ${t}` : c).slice(0, 120);
}

// W23-A: a tap or selection in the reader, checked: the words (1 to 200 characters), the sentence they came from (up to
// 400), where they sit in the frame, and, when the screen can read from there, the step and sentence to start at.
export type ReaderTap = { text: string; context: string; lang: 'en' | 'hi'; rect: { left: number; top: number; width: number; height: number }; at: { step: number; sent: number } | null };
const num = (v: unknown, lo: number, hi: number): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : null);
export function cleanTap(m: Pick<FromReader, 'text' | 'context' | 'lang' | 'rect' | 'step' | 'sent'>): ReaderTap | null {
  if (typeof m.text !== 'string' || (m.lang !== 'en' && m.lang !== 'hi')) return null;
  const text = m.text.replace(/\s+/g, ' ').trim().slice(0, 200);
  if (!text || !/[\p{L}\p{N}]/u.test(text)) return null;
  const context = typeof m.context === 'string' ? m.context.replace(/\s+/g, ' ').trim().slice(0, 400) : '';
  const r = (m.rect ?? {}) as Record<string, unknown>;
  const left = num(r.left, -10000, 20000);
  const top = num(r.top, -10000, 20000);
  const width = num(r.width, 0, 20000);
  const height = num(r.height, 0, 20000);
  if (left === null || top === null || width === null || height === null) return null;
  const step = num(m.step, 0, 999);
  const sent = num(m.sent, 0, 9999);
  return { text, context, lang: m.lang, rect: { left, top, width, height }, at: step !== null && sent !== null && Number.isInteger(step) && Number.isInteger(sent) ? { step, sent } : null };
}

// The reader's reading state for the bar: playing or not, how much of the topic is read (0 to 100), and whether this screen reads.
export function cleanState(m: Pick<FromReader, 'playing' | 'percent' | 'can'>): { playing: boolean; percent: number; can: boolean } {
  return { playing: m.playing === true, percent: Math.round(num(m.percent, 0, 100) ?? 0), can: m.can === true };
}

// 'checked' (the library link, docs/50 §1a): a finished topic check from the reader, for the server to score. Only the
// shape is checked here: the chapter key, a topic id like t03, and up to 40 item ids with a whole-number choice. The
// server scores it from the chapter file and decides whether the chapter is the child's.
export type ReaderCheck = { chapterKey: string; topicId: string; answers: { id: string; choice: number }[] };
export function cleanChecked(m: Pick<FromReader, 'chapter' | 'topic' | 'answers'>): ReaderCheck | null {
  if (typeof m.chapter !== 'string' || !/^[a-z0-9][a-z0-9._-]{2,119}$/.test(m.chapter)) return null;
  if (typeof m.topic !== 'string' || !/^t\d{2}$/.test(m.topic)) return null;
  if (!Array.isArray(m.answers)) return null;
  const answers = m.answers
    .slice(0, 40)
    .filter((a): a is { id: string; choice: number } => !!a && typeof a.id === 'string' && /^[A-Za-z0-9_-]{1,60}(#\d{1,2})?$/.test(a.id) && Number.isInteger(a.choice) && a.choice >= 0 && a.choice < 10)
    .map((a) => ({ id: a.id, choice: a.choice }));
  return answers.length > 0 ? { chapterKey: m.chapter, topicId: m.topic, answers } : null;
}

// 'wrong' (C649): the child marked the lesson they are on. The shape only; the server decides whether it is theirs.
export function cleanWrong(m: Pick<FromReader, 'chapter' | 'topic'>): { chapterKey: string; topicId: string } | null {
  if (typeof m.chapter !== 'string' || !/^[a-z0-9][a-z0-9._-]{2,119}$/.test(m.chapter)) return null;
  return typeof m.topic === 'string' && /^t\d{2}$/.test(m.topic) ? { chapterKey: m.chapter, topicId: m.topic } : null;
}

// C673: an answer box in the reader, `<where>:<question id>`, or `own:t03` for "tell it in your own words".
const BOX = /^([A-Za-z0-9_.-]{1,40}):([A-Za-z0-9_-]{1,60})$/;

// 'mic': a tap on the microphone of an answer box.
export function cleanMic(m: Pick<FromReader, 'id' | 'lang' | 'on'>): { id: string; lang: 'en' | 'hi'; on: boolean } | null {
  return typeof m.id === 'string' && BOX.test(m.id) && (m.lang === 'en' || m.lang === 'hi') ? { id: m.id, lang: m.lang, on: m.on === true } : null;
}

// 'answer': the child asks for their answer to be checked. The shape only; the server reads the question and its marking
// points from the chapter file and decides whether the chapter is the child's.
export type ReaderAnswer = { id: string; body: { chapterKey: string; itemId?: string; topicId?: string; answer: string; lang: 'en' | 'hi' } };
export function cleanAnswer(m: Pick<FromReader, 'id' | 'chapter' | 'text' | 'lang'>): ReaderAnswer | null {
  const at = typeof m.id === 'string' ? BOX.exec(m.id) : null;
  if (!at || (m.lang !== 'en' && m.lang !== 'hi') || typeof m.text !== 'string') return null;
  if (typeof m.chapter !== 'string' || !/^[a-z0-9][a-z0-9._-]{2,119}$/.test(m.chapter)) return null;
  const answer = m.text.replace(/\s+/g, ' ').trim().slice(0, 1500);
  if (!answer) return null;
  return { id: at[0], body: { chapterKey: m.chapter, ...(at[1] === 'own' ? { topicId: at[2] } : { itemId: at[2] }), answer, lang: m.lang } };
}

// What went wrong with the microphone, as the few things the reader can say about it.
export type MicProblem = 'denied' | 'used_up' | 'nothing' | 'parent' | 'failed';
export function micProblem(key: string): MicProblem {
  if (key === 'fam.voice.err.denied' || key === 'fam.voice.err.unsupported') return 'denied';
  if (key === 'fam.voice.err.voice_cap') return 'used_up';
  if (key === 'fam.voice.nothingHeard' || key === 'fam.voice.err.not_heard') return 'nothing';
  return key === 'fam.voice.err.consent_required' ? 'parent' : 'failed';
}
