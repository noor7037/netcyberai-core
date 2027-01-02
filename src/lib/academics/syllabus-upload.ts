import { cleanTitle, draftFromReply } from '@/lib/contracts/syllabus-draft';
import { subjectNamed } from '@/lib/contracts/subject-names';

// A school's own syllabus (C722), the pure part: what was read from photos, a PDF or one spreadsheet becomes lists of
// chapters and topics a person checks, and the checked lists become lines of the syllabus map. No database here
// (syllabus-upload-store.ts) and no file (syllabus-sheet-file.ts).

// The limits of public.syllabus_units, and of one upload.
export const CHAPTER_MAX = 120;
export const TOPIC_MAX = 200;
export const LINES_MAX = 400; // topics of one class and subject
export const SETS_MAX = 400; // class-and-subject lists in one save (a spreadsheet of a whole school)
export const PAGES_MAX = 12; // pages read into one list, one request each
export const SHEET_ROWS_MAX = 8_000;

export type UploadChapter = { title: string; topics: string[] };
export type UploadClass = { classId: string; name: string; units: number };
// The classes of one level in which one subject is taught: "6" and Science, in 6-A and 6-B. `level` is the grade, or the
// class's own name where it has none.
export type UploadGroup = { level: string; subjectId: string; subjectName: string; classes: UploadClass[] };
export type UploadSet = { subjectId: string; classIds: string[]; chapters: UploadChapter[] };
export type Line = { chapter: string; topic: string };
export type UploadMode = 'add' | 'replace';

// ---- one page, and several ---------------------------------------------------------------------------------------

const same = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: 'accent' }) === 0;
const cut = (s: string, max: number) => (s.length <= max ? s : s.slice(0, max).trim());

// What the model read on one page. null when it did not answer with a list at all.
export function chaptersOfReply(text: string): UploadChapter[] | null {
  const draft = draftFromReply(text);
  return draft && draft.map((c) => ({ title: cut(c.title, CHAPTER_MAX), topics: c.topics.map((t) => t.title) }));
}

// The pages in order. A page that goes on with the chapter the one before ended in adds its topics to that chapter.
export function joinPages(pages: readonly (readonly UploadChapter[])[]): UploadChapter[] {
  const out: UploadChapter[] = [];
  for (const page of pages) {
    page.forEach((c, i) => {
      const last = out[out.length - 1];
      if (i === 0 && last && same(last.title, c.title)) out[out.length - 1] = { title: last.title, topics: [...last.topics, ...c.topics.filter((t) => !last.topics.some((x) => same(x, t)))] };
      else out.push({ title: c.title, topics: [...c.topics] });
    });
  }
  return out;
}

// ---- the checked list ----------------------------------------------------------------------------------------------

// The lines of the map: a chapter with no topics is one line named for the chapter, as a typed line with no bar is.
export const linesOf = (chapters: readonly UploadChapter[]): Line[] =>
  chapters.flatMap((c) => (c.topics.length ? c.topics.map((topic) => ({ chapter: c.title, topic })) : [{ chapter: c.title, topic: c.title }]));
export const lineKey = (l: Line) => `${l.chapter}\n${l.topic}`.toLowerCase();

export type SetsProblem = 'not_sent_properly' | 'empty' | 'too_many' | 'title_bad';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isId = (v: unknown): v is string => typeof v === 'string' && UUID.test(v);

// What a save may hold. A title that is empty or too long is refused, never dropped or cut: nothing the person typed
// disappears without a word.
export function checkSets(raw: unknown): { ok: true; sets: UploadSet[] } | { ok: false; reason: SetsProblem } {
  if (!Array.isArray(raw)) return { ok: false, reason: 'not_sent_properly' };
  if (raw.length === 0) return { ok: false, reason: 'empty' };
  if (raw.length > SETS_MAX) return { ok: false, reason: 'too_many' };
  const sets: UploadSet[] = [];
  for (const r of raw as { subjectId?: unknown; classIds?: unknown; chapters?: unknown }[]) {
    if (!isId(r?.subjectId) || !Array.isArray(r.classIds) || r.classIds.length === 0 || r.classIds.length > 60 || !r.classIds.every(isId) || !Array.isArray(r.chapters)) return { ok: false, reason: 'not_sent_properly' };
    if (r.chapters.length === 0) return { ok: false, reason: 'empty' };
    const chapters: UploadChapter[] = [];
    for (const c of r.chapters as { title?: unknown; topics?: unknown }[]) {
      if (!Array.isArray(c?.topics)) return { ok: false, reason: 'not_sent_properly' };
      const title = cleanTitle(c.title, CHAPTER_MAX);
      const topics = c.topics.map((t) => cleanTitle(t, TOPIC_MAX));
      if (title === null || topics.includes(null)) return { ok: false, reason: 'title_bad' };
      chapters.push({ title, topics: topics as string[] });
    }
    if (linesOf(chapters).length > LINES_MAX) return { ok: false, reason: 'too_many' };
    sets.push({ subjectId: r.subjectId, classIds: [...new Set(r.classIds as string[])], chapters });
  }
  return { ok: true, sets };
}

// ---- one spreadsheet for every class --------------------------------------------------------------------------------

export type SheetColumnKey = 'class' | 'subject' | 'chapter' | 'topic';
// The names a school writes at the top of a column, the likeliest first: a sheet may number its chapters in one column
// ("Chapter") and name them in the next. "प्रकरण" is a chapter, or the topics beside a "धडा" or "पाठ" column.
const HEADERS: Record<SheetColumnKey, string[]> = {
  class: ['class', 'classname', 'grade', 'standard', 'std', 'कक्षा', 'क्लास', 'इयत्ता', 'वर्ग'],
  subject: ['subject', 'subjectname', 'विषय', 'सब्जेक्ट'],
  chapter: ['chaptername', 'chaptertitle', 'nameofchapter', 'nameofthechapter', 'lessonname', 'अध्यायकानाम', 'पाठकानाम', 'chapter', 'chapters', 'lesson', 'unit', 'अध्याय', 'पाठ', 'धड़ा', 'धडा', 'प्रकरण'],
  topic: ['topic', 'topics', 'topicname', 'subtopic', 'subtopics', 'टॉपिक', 'उपविषय', 'विषयवस्तु', 'प्रकरण'],
};
const headerWord = (s: string) => s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');

export type SheetProblemCode = 'class_unknown' | 'subject_unknown' | 'no_class' | 'no_chapter' | 'too_long' | 'too_many';
export type SheetTab = { name: string; rows: string[][] };
// `row` is the row as the spreadsheet numbers it, `tab` its tab when the file has several; `value` is the cell that was
// not understood.
export type SheetProblem = { tab: string | null; row: number; code: SheetProblemCode; value: string };
export type SheetList = { level: string; subjectId: string; subjectName: string; classes: UploadClass[]; chapters: UploadChapter[] };
export type SheetRead = { ok: true; lists: SheetList[]; problems: SheetProblem[] } | { ok: false; reason: 'no_header' | 'no_rows' | 'too_many_rows' };

const ROMAN: Record<string, string> = { i: '1', ii: '2', iii: '3', iv: '4', v: '5', vi: '6', vii: '7', viii: '8', ix: '9', x: '10', xi: '11', xii: '12' };
// "Class VI - A", "6th A", "कक्षा ६-अ" and "6-A" as one short key: the words for class dropped, the number as digits.
// Two numbers stay apart: "1-1" is a section of Class 1, never Class 11.
export function classKey(s: string): string {
  const t = s
    .normalize('NFC')
    .toLowerCase()
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966))
    .replace(/(^|[^\p{L}])(class|grade|standard|std|section|sec|कक्षा|क्लास)(?=[^\p{L}]|$|\d)/gu, (_, lead: string) => `${lead} `)
    .trim();
  const m = /^([ivx]+)(?=[^\p{L}]|$)/u.exec(t);
  const numbered = m && ROMAN[m[1]] ? ROMAN[m[1]] + t.slice(m[1].length) : t;
  return numbered.replace(/^(\d+)(st|nd|rd|th)(?=[^\p{L}]|$)/u, (_, n: string) => n).replace(/(\d)[^\p{L}\p{M}\p{N}]+(?=\d)/gu, (_, n: string) => `${n}-`).replace(/[^\p{L}\p{M}\p{N}-]|(?<!\d)-|-(?!\d)/gu, '');
}

const headerAt = (rows: readonly (readonly string[])[]) =>
  rows.slice(0, 15).findIndex((r) => (['class', 'subject', 'chapter'] as const).every((k) => r.some((c) => HEADERS[k].includes(headerWord(c)))));

// Every tab that has the columns is read (a school may keep one tab a class); a tab without them is notes.
export function readSheetTabs(tabs: readonly SheetTab[], groups: readonly UploadGroup[]): SheetRead {
  const read = tabs.flatMap((t) => (headerAt(t.rows) < 0 ? [] : [{ ...t, at: headerAt(t.rows) }]));
  if (read.length === 0) return { ok: false, reason: 'no_header' };
  if (read.reduce((n, t) => n + t.rows.length - t.at - 1, 0) > SHEET_ROWS_MAX) return { ok: false, reason: 'too_many_rows' };
  const lists = new Map<string, SheetList>();
  const problems: SheetProblem[] = [];
  const told = new Set<string>();
  for (const t of read) {
    const say = (row: number, code: SheetProblemCode, value: string) => {
      if (told.has(`${code}:${value}`)) return;
      told.add(`${code}:${value}`);
      problems.push({ tab: read.length > 1 ? t.name : null, row, code, value: cut(value, 80) });
    };
    readTab(t.rows, t.at, groups, lists, say);
  }
  for (const [key, l] of lists) {
    if (linesOf(l.chapters).length <= LINES_MAX) continue;
    problems.push({ tab: null, row: 0, code: 'too_many', value: `${l.level} · ${l.subjectName}` });
    lists.delete(key);
  }
  if (lists.size === 0 && problems.length === 0) return { ok: false, reason: 'no_rows' };
  return { ok: true, lists: [...lists.values()], problems };
}

function readTab(rows: readonly (readonly string[])[], at: number, groups: readonly UploadGroup[], lists: Map<string, SheetList>, say: (row: number, code: SheetProblemCode, value: string) => void): void {
  const head = rows[at].map(headerWord);
  const column = (k: SheetColumnKey) => HEADERS[k].map((w) => head.indexOf(w)).find((i) => i >= 0) ?? -1;
  const chapterAt = column('chapter');
  const topicAt = HEADERS.topic.map((w) => head.indexOf(w)).find((i) => i >= 0 && i !== chapterAt) ?? -1;
  const col = { class: column('class'), subject: column('subject'), chapter: chapterAt, topic: topicAt };
  // A blank class, subject or chapter is the one above it, as in a sheet with merged cells.
  let [cls, subject, chapter] = ['', '', ''];
  rows.slice(at + 1).forEach((r, i) => {
    const row = at + 2 + i;
    const cell = (k: SheetColumnKey) => (col[k] < 0 ? '' : (r[col[k]] ?? '').replace(/\s+/g, ' ').trim());
    const [c, s, ch, topic] = [cell('class'), cell('subject'), cell('chapter'), cell('topic')];
    if (/^e\.?g\b/i.test(c)) return; // an example of the blank sheet: its own row only
    if (c) {
      if (c !== cls) [subject, chapter] = ['', ''];
      cls = c;
    }
    if (s) {
      if (s !== subject) chapter = '';
      subject = s;
    }
    if (ch) chapter = ch;
    if (!ch && !topic) return;
    if (!cls || !subject) return say(row, 'no_class', cut(ch || topic, 80));
    if (!chapter) return say(row, 'no_chapter', topic);
    if (chapter.length > CHAPTER_MAX) return say(row, 'too_long', chapter);
    if (topic.length > TOPIC_MAX) return say(row, 'too_long', topic);

    const wanted = classKey(cls);
    const ofLevel = groups.filter((g) => classKey(g.level) === wanted);
    const inClass = ofLevel.length
      ? ofLevel
      : groups.flatMap((g) => {
          const classes = g.classes.filter((x) => classKey(x.name) === wanted);
          return classes.length ? [{ ...g, classes }] : [];
        });
    if (inClass.length === 0) return say(row, 'class_unknown', cls);
    const id = subjectNamed(subject);
    const group = inClass.find((g) => same(g.subjectName.trim(), subject)) ?? inClass.find((g) => id !== null && subjectNamed(g.subjectName) === id);
    if (!group) return say(row, 'subject_unknown', `${cls} · ${subject}`);

    const key = `${group.subjectId}:${group.classes.map((x) => x.classId).join()}`;
    const list = lists.get(key) ?? { level: group.level, subjectId: group.subjectId, subjectName: group.subjectName, classes: group.classes, chapters: [] };
    lists.set(key, list);
    let into = list.chapters.find((x) => same(x.title, chapter));
    if (!into) list.chapters.push((into = { title: chapter, topics: [] }));
    if (topic && !into.topics.some((t) => same(t, topic))) into.topics.push(topic);
  });
}
