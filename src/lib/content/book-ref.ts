// A school book's chapter reference (C561): the book's own words for one lesson (its text, its Hindi, its word list, its
// exercises) with NetCyberAI's answer key, as content.book_refs keeps it. It is the publisher's text, so it lives only in
// the database (never in this public repository, never in a child's lesson) and reaches a school's staff only through
// public.school_book_ref(). AI marking reads it to know what each question asks and what a right answer says; a person
// loads it from Control with scripts/content/book_refs_sql.ts. Pure: the shape and its checks, no database.

export const EXERCISE_TYPES = ['short_answer', 'fill_blank', 'true_false', 'match', 'make_sentence', 'opposite', 'rewrite', 'spelling', 'other'] as const;
export type ExerciseType = (typeof EXERCISE_TYPES)[number];

export type BookRefItem = {
  label: string; // "a"
  text: string; // the item as printed, a blank as ____
  hint: string | null; // a word printed beside it, "(find)"
  answer: string; // the model answer
  accept: string[]; // other answers that earn full marks
  key_words: string[]; // the words that carry the mark
  open: boolean; // free writing (make a sentence): any correct answer that uses the key word
};
export type BookRefExercise = {
  number: string; // "1"
  instruction: string;
  instruction_hi: string | null;
  type: ExerciseType;
  word_box: string[] | null;
  items: BookRefItem[];
};
export type BookRef = {
  chapter_no: number;
  title: string;
  title_hi: string | null;
  kind: 'story' | 'poem' | 'prose' | 'letter';
  pages: number[];
  text_en: string[];
  text_hi: string[];
  vocabulary: { en: string; hi: string }[];
  exercises: BookRefExercise[];
  notes: string[];
};

// Limits: a Class 3 to 8 lesson is far below these; they only keep a wrong file out.
const LIMITS = { title: 200, para: 4000, paras: 80, words: 200, word: 120, exercises: 30, items: 40, text: 600, answer: 600, accept: 12, notes: 30, note: 600 };
const KINDS = ['story', 'poem', 'prose', 'letter'] as const;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, max: number, empty = false): v is string => typeof v === 'string' && (empty || v.trim().length > 0) && v.length <= max;
const strOrNull = (v: unknown, max: number): v is string | null => v === null || str(v, max);
const strs = (v: unknown, maxLen: number, maxCount: number, empty = false): v is string[] => Array.isArray(v) && v.length <= maxCount && v.every((x) => str(x, maxLen, empty));

// Every problem in a reference, as plain lines; none means it may be loaded.
export function bookRefProblems(raw: unknown, expectChapter?: number): string[] {
  const p: string[] = [];
  if (!isObj(raw)) return ['not an object'];
  const r = raw;
  if (!Number.isInteger(r.chapter_no) || (r.chapter_no as number) < 1 || (r.chapter_no as number) > 60) p.push('chapter_no: a whole number from 1 to 60');
  if (expectChapter !== undefined && r.chapter_no !== expectChapter) p.push(`chapter_no: ${String(r.chapter_no)}, expected ${expectChapter}`);
  if (!str(r.title, LIMITS.title)) p.push('title: required');
  if (!strOrNull(r.title_hi, LIMITS.title)) p.push('title_hi: text or null');
  if (!KINDS.includes(r.kind as (typeof KINDS)[number])) p.push(`kind: one of ${KINDS.join(', ')}`);
  if (!Array.isArray(r.pages) || !r.pages.every((n) => Number.isInteger(n) && n >= 1 && n <= 999)) p.push('pages: page numbers');
  if (!strs(r.text_en, LIMITS.para, LIMITS.paras) || (r.text_en as string[]).length === 0) p.push('text_en: the lesson text, paragraph by paragraph');
  if (!strs(r.text_hi, LIMITS.para, LIMITS.paras)) p.push('text_hi: paragraphs (may be empty)');
  if (!Array.isArray(r.vocabulary) || r.vocabulary.length > LIMITS.words || !r.vocabulary.every((w) => isObj(w) && str(w.en, LIMITS.word) && str(w.hi, LIMITS.word))) p.push('vocabulary: {en, hi} pairs');
  if (!strs(r.notes, LIMITS.note, LIMITS.notes)) p.push('notes: lines of text');
  if (!Array.isArray(r.exercises) || r.exercises.length === 0 || r.exercises.length > LIMITS.exercises) {
    p.push('exercises: 1 to 30');
    return p;
  }
  const numbers = new Set<string>();
  r.exercises.forEach((e, i) => {
    const at = `exercises[${i}]`;
    if (!isObj(e)) return void p.push(`${at}: not an object`);
    if (!str(e.number, 8)) p.push(`${at}.number: required`);
    else if (numbers.has(e.number)) p.push(`${at}.number: ${e.number} twice`);
    else numbers.add(e.number);
    if (!str(e.instruction, LIMITS.text)) p.push(`${at}.instruction: required`);
    if (!strOrNull(e.instruction_hi, LIMITS.text)) p.push(`${at}.instruction_hi: text or null`);
    if (!EXERCISE_TYPES.includes(e.type as ExerciseType)) p.push(`${at}.type: one of ${EXERCISE_TYPES.join(', ')}`);
    if (!(e.word_box === null || strs(e.word_box, LIMITS.word, 40))) p.push(`${at}.word_box: words or null`);
    if (!Array.isArray(e.items) || e.items.length === 0 || e.items.length > LIMITS.items) return void p.push(`${at}.items: 1 to 40`);
    const labels = new Set<string>();
    e.items.forEach((it, j) => {
      const iat = `${at}.items[${j}]`;
      if (!isObj(it)) return void p.push(`${iat}: not an object`);
      if (!str(it.label, 8)) p.push(`${iat}.label: required`);
      else if (labels.has(it.label)) p.push(`${iat}.label: ${it.label} twice`);
      else labels.add(it.label);
      if (!str(it.text, LIMITS.text, true)) p.push(`${iat}.text: text`);
      if (!strOrNull(it.hint, LIMITS.word)) p.push(`${iat}.hint: text or null`);
      if (!str(it.answer, LIMITS.answer)) p.push(`${iat}.answer: required`);
      if (!strs(it.accept, LIMITS.answer, LIMITS.accept)) p.push(`${iat}.accept: answers`);
      if (!strs(it.key_words, LIMITS.word, 12)) p.push(`${iat}.key_words: words`);
      if (typeof it.open !== 'boolean') p.push(`${iat}.open: true or false`);
      if (e.type === 'true_false' && typeof it.answer === 'string' && !/^(T|F)$/.test(it.answer)) p.push(`${iat}.answer: T or F`);
    });
  });
  return p;
}

export function asBookRef(raw: unknown, expectChapter?: number): BookRef | null {
  return bookRefProblems(raw, expectChapter).length === 0 ? (raw as BookRef) : null;
}

// ---- what AI marking reads -------------------------------------------------------------------------------------------

// A chapter's reference as the marking prompt carries it: the lesson text, the word list and every exercise with its key,
// in a compact plain form (no Hindi translation: the marker reads the child's English against the English text). Cut to
// `max` characters at a line, so one long chapter cannot crowd the others out.
export function refForMarking(ref: BookRef, max = 9000): string {
  const lines: string[] = [`Lesson ${ref.chapter_no}: ${ref.title}`, 'The lesson text:', ...ref.text_en.map((t) => t.replace(/\s+/g, ' ').trim())];
  if (ref.vocabulary.length) lines.push(`Word list: ${ref.vocabulary.map((w) => w.en).join(', ')}`);
  lines.push('The exercises and their answer key:');
  for (const e of ref.exercises) {
    lines.push(`Exercise ${e.number} (${e.type.replace(/_/g, ' ')}): ${e.instruction}${e.word_box?.length ? ` [words: ${e.word_box.join(', ')}]` : ''}`);
    for (const it of e.items) {
      const accept = it.accept.length ? `; also right: ${it.accept.join(' | ')}` : '';
      const open = it.open ? ' (free writing: any correct sentence that uses the word)' : '';
      lines.push(`  ${e.number}(${it.label}) ${it.text.replace(/\s+/g, ' ').trim()}${it.hint ? ` ${it.hint}` : ''} => ${it.answer}${accept}${open}`);
    }
  }
  if (ref.notes.length) lines.push(`Notes on the key: ${ref.notes.join(' ')}`);
  let out = '';
  for (const l of lines) {
    if (out.length + l.length + 1 > max) break;
    out += (out ? '\n' : '') + l;
  }
  return out;
}

// ---- which chapter a question is from ---------------------------------------------------------------------------------

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/_+/g, ' ')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const STOP = new Set(['the', 'a', 'an', 'of', 'to', 'in', 'is', 'was', 'and', 'or', 'for', 'on', 'at', 'with', 'what', 'who', 'did', 'do', 'does', 'how', 'why', 'which', 'where', 'when', 'it', 'he', 'she', 'they', 'we', 'you', 'i', 'his', 'her', 'their']);
const words = (s: string) => norm(s).split(' ').filter((w) => w.length > 1 && !STOP.has(w));

export type ItemMatch = { chapterNo: number; exercise: string; label: string; score: number; item: BookRefItem; exerciseType: ExerciseType };

// The exercise item a question most likely is (a teacher copies a book question into a paper, often shortened or with a
// typo), by the share of the question's own words found in the item: 1 when every word is there. Below `min`: null, so
// a question the book does not have is never forced onto one.
export function matchBookItem(question: string, refs: readonly BookRef[], min = 0.6): ItemMatch | null {
  const q = [...new Set(words(question))];
  if (q.length < 2) return null;
  let best: ItemMatch | null = null;
  for (const ref of refs) {
    for (const e of ref.exercises) {
      for (const it of e.items) {
        const have = new Set(words(`${it.text} ${it.hint ?? ''}`));
        if (have.size === 0) continue;
        const hit = q.filter((w) => have.has(w)).length / q.length;
        // A tie goes to the item whose own length is closest to the question's.
        const score = hit - Math.abs(have.size - q.length) * 0.001;
        if (hit >= min && (!best || score > best.score)) best = { chapterNo: ref.chapter_no, exercise: e.number, label: it.label, score, item: it, exerciseType: e.type };
      }
    }
  }
  return best;
}

// The chapters a paper's questions come from: the units' own book chapters first, then those whose exercises the
// questions match, at most `max`, in the order first named.
export function chaptersForQuestions(questions: readonly { prompt: string; bookChapter: number | null }[], refs: readonly BookRef[], max = 3): number[] {
  const out: number[] = [];
  const add = (n: number) => {
    if (!out.includes(n) && out.length < max) out.push(n);
  };
  for (const q of questions) if (q.bookChapter !== null) add(q.bookChapter);
  for (const q of questions) {
    if (q.bookChapter !== null || !q.prompt.trim()) continue;
    const m = matchBookItem(q.prompt, refs);
    if (m) add(m.chapterNo);
  }
  return out;
}
