import { readFileSync } from 'node:fs';
import { readPackedSync } from './packed-files';
import path from 'node:path';
import type { Book, BookChapter } from './books';

// C654: what the server voice may read of a book chapter. The framed reader (reader/reader.js) says the words of the
// screen; the speak route reads them aloud only when they are the app's own published words: a string of that chapter's
// file (the topic on screen, and the chapter's own opening), or one of the reader's fixed lines (the teacher's lines and
// labels, read from reader.js itself so they cannot drift). What is spoken is cut from the published text, never the
// phone's copy of it. Anything else is refused, and the phone's voice reads that one line.

export type BookLineAsk = { book: Book; chapter: BookChapter; topicId: string; lang: 'en' | 'hi'; text: string; childName: string };

// A published string, and the same without spaces: the reader's markup (equations, subscripts) changes only spacing.
type Piece = { text: string; bare: string; at: number[] };
const one = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim();
// An equation as it looks on screen: the braces go, the arrow is drawn, a condition sits above it.
const shown = (s: string) => s.replace(/\{\{eq:([^}]+)\}\}/g, (_, eq: string) => eq.replace(/-\[([^\]]+)\]->/g, (_all: string, cond: string) => `${cond}→`).replace(/->/g, '→'));
function piece(raw: string): Piece {
  const text = one(shown(raw));
  const at: number[] = [];
  let bare = '';
  for (let i = 0; i < text.length; i++) {
    if (text[i] === ' ') continue;
    bare += text[i];
    at.push(i);
  }
  return { text, bare, at };
}
// Whole words only: a match may not begin or end inside a word.
const WORD = /[\p{L}\p{M}\p{N}]/u;
const whole = (t: string, from: number, to: number) => !(WORD.test(t[from]) && WORD.test(t[from - 1] ?? ' ')) && !(WORD.test(t[to]) && WORD.test(t[to + 1] ?? ' '));

function find(line: string, pieces: readonly Piece[]): string | null {
  const bare = one(line).replace(/ /g, '');
  if (!bare) return null;
  for (const p of pieces) {
    for (let i = p.bare.indexOf(bare); i >= 0; i = p.bare.indexOf(bare, i + 1)) {
      const from = p.at[i];
      const to = p.at[i + bare.length - 1];
      if (whole(p.text, from, to)) return p.text.slice(from, to + 1);
    }
  }
  return null;
}

// Every string of a part of the chapter in one language ({ en, hi } pairs give the asked one, or English).
function strings(v: unknown, lang: 'en' | 'hi', out: string[] = []): string[] {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) for (const x of v) strings(x, lang, out);
  else if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    if (typeof o.en === 'string' || typeof o.hi === 'string') strings(o[lang] || o.en, lang, out);
    else for (const x of Object.values(o)) strings(x, lang, out);
  }
  return out;
}

const root = () => path.join(process.cwd(), 'reader');
type Title = { en?: string; hi?: string };
type ChapterFile = Record<string, unknown> & { title?: Title; topics?: (Record<string, unknown> & { id: string; title?: Title })[] };
const files = new Map<string, ChapterFile | null>();
function chapterFile(book: Book, chapter: BookChapter): ChapterFile | null {
  const name = `${book.folder}/${chapter.key}.json`;
  if (!files.has(name)) {
    try {
      files.set(name, JSON.parse(readPackedSync(path.join(root(), 'content', name)).toString('utf8')) as ChapterFile);
    } catch {
      return null;
    }
  }
  return files.get(name) ?? null;
}

// The reader's fixed words: every { en: '...', hi: '...' } literal of reader.js.
let fixed: { en: string[]; hi: string[] } | null = null;
function readerLines(lang: 'en' | 'hi'): string[] {
  if (!fixed) {
    let source = '';
    try {
      source = readFileSync(path.join(root(), 'reader.js'), 'utf8');
    } catch {
      return [];
    }
    fixed = { en: [], hi: [] };
    for (const m of source.matchAll(/\b(en|hi):\s*(?:'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)")/g)) fixed[m[1] as 'en' | 'hi'].push((m[2] ?? m[3]).replace(/\\(.)/g, (_all, c: string) => c));
  }
  return fixed[lang];
}

// A teacher's line with no name in it, as reader.js writes it when it has none ("Well done, {n}!" is "Well done!").
const nameless = (line: string, mark: string) =>
  line
    .replace(new RegExp(`,\\s*${mark}(?=[\\s.!?।])`, 'g'), '')
    .replace(new RegExp(`${mark}\\s*[,!]?\\s*`, 'g'), '')
    .replace(new RegExp(`\\s+${mark}`, 'g'), '');
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
// The name as the reader shows it (reader.js cleanName).
const readerName = (name: string) => name.replace(/[^\p{L}\p{M} .'-]/gu, '').trim().split(/\s+/)[0]?.slice(0, 24) ?? '';

// The published words for a line of the screen, or null.
export function publishedBookLine(ask: BookLineAsk): string | null {
  const file = chapterFile(ask.book, ask.chapter);
  if (!file) return null;
  const topics = file.topics ?? [];
  const topic = topics.find((t) => t.id === ask.topicId);
  const { topics: _topics, test: _test, written: _written, ...opening } = file;
  // No topic named (the chapter's opening screen, or a topic the screen has just left): the whole chapter.
  const content = strings(topic ? [opening, topic] : file, ask.lang);
  const titles = [file.title, ...topics.map((t) => t.title)].map((t) => t?.[ask.lang] || t?.en || '').filter(Boolean);
  const lines = readerLines(ask.lang);
  // Teacher's lines: without the name, and with each title of this chapter where one goes.
  const said = lines.flatMap((l) => {
    const bare = upper(nameless(l, '\\{n\\}'));
    return bare.includes('{t}') ? titles.map((t) => bare.replace('{t}', t)) : [bare];
  });
  const pieces = [...content, ...said].map(piece);
  const name = readerName(ask.childName);
  const line = one(ask.text);
  const forms = [line];
  if (name && line.includes(name)) forms.push(upper(nameless(line, name.replace(/[.*+?^${}()|[\]\\]/g, (c) => `\\${c}`))));
  for (const form of forms) {
    const direct = find(form, pieces);
    if (direct) return direct;
    // A label and what follows it ("Answer: ...", "Your pick (B): ...").
    const colon = form.indexOf(':');
    if (colon > 0) {
      const label = find(form.slice(0, colon).replace(/\s*\([A-D]\)$/, ''), lines.map(piece));
      const rest = find(form.slice(colon + 1), pieces);
      if (label && rest) return `${form.slice(0, colon)}: ${rest}`;
    }
  }
  // A number on its own (a list's "one.").
  return /^[\d\s.,()%:-]{1,12}$/.test(line) && /\d/.test(line) ? line : null;
}
