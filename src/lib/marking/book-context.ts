import { classLevelOf, librarySubjectOf } from '@/lib/academics/syllabus-library';
import { readBookRefs } from '@/lib/academics/school-books';
import { chaptersForQuestions, matchBookItem, refForMarking, type BookRef } from '@/lib/content/book-ref';
import type { Sql } from '@/lib/jobs/types';

// What AI marking knows of the class's own book (C562). When the school reads its own book for the paper's class and
// subject (school_books, C561), the marker is given the lessons the paper's questions come from (their text, word list,
// exercises and answer key), and nothing else of the book: the chapter a question's syllabus unit names, else the
// chapter whose exercise the question matches (a teacher copies a book question), at most three. A question the teacher
// left without an answer key gets the book's, when it matches a book exercise. Runs in the marking job's own school
// session (as its office), so public.school_book_ref() decides what is read.

export type BookContext = {
  bookId: string;
  chapters: number[];
  text: string; // the chapters' references, as the prompt carries them
  keys: Map<string, string>; // question label -> the book's answer key, for a question with none of its own
};

const BOOK_CHARS = 9000; // per chapter; three chapters stay well inside one request
const CHAPTER_OF_KEY = /\.ch(\d\d)$/;

export async function bookContextFor(
  db: Sql,
  schoolId: string,
  paper: { classId: string; className: string; subjectName: string },
  grade: string,
  questions: readonly { label: string; prompt: string; answerKey: string; unitId: string | null }[]
): Promise<BookContext | null> {
  const level = classLevelOf(grade || null, paper.className);
  const subject = librarySubjectOf(paper.subjectName);
  if (level === null || !subject) return null;
  const bookId = (await db.query(`select book_id from school_books where school_id = $1 and class_level = $2 and subject = $3`, [schoolId, level, subject])).rows[0]?.book_id as string | undefined;
  if (!bookId) return null;
  const refs = await readBookRefs(db, bookId);
  if (refs.length === 0) return null;

  const unitIds = [...new Set(questions.map((q) => q.unitId).filter((u): u is string => !!u))];
  const keyOfUnit = new Map<string, string>();
  if (unitIds.length) {
    const { rows } = await db.query(`select unit_id, book_key from syllabus_units where school_id = $1 and unit_id = any ($2::uuid[]) and book_key is not null`, [schoolId, unitIds]);
    for (const r of rows) keyOfUnit.set(String(r.unit_id), String(r.book_key));
  }
  const chapterOfUnit = (unitId: string | null): number | null => {
    const key = unitId ? keyOfUnit.get(unitId) : undefined;
    const m = key ? CHAPTER_OF_KEY.exec(key) : null;
    return m ? Number(m[1]) : null;
  };
  const chapters = chaptersForQuestions(
    questions.map((q) => ({ prompt: q.prompt, bookChapter: chapterOfUnit(q.unitId) })),
    refs
  ).filter((n) => refs.some((r) => r.chapter_no === n));
  if (chapters.length === 0) return null;
  const chosen = chapters.map((n) => refs.find((r) => r.chapter_no === n) as BookRef);

  const keys = new Map<string, string>();
  for (const q of questions) {
    if (q.answerKey.trim()) continue;
    const m = matchBookItem(q.prompt, chosen);
    if (!m) continue;
    const also = m.item.accept.length ? ` (also right: ${m.item.accept.join(' | ')})` : '';
    keys.set(q.label, m.item.open ? `Any correct sentence that uses: ${m.item.key_words.join(', ') || m.item.answer}. For example: ${m.item.answer}` : `${m.item.answer}${also}`);
  }
  return { bookId, chapters, text: chosen.map((r) => refForMarking(r, BOOK_CHARS)).join('\n\n'), keys };
}
