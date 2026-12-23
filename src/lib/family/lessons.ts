import { BOOKS, bookChapter, bookFor, type Book } from './books';
import { syllabusBoardOf } from './children';
import { lessonParts } from './lesson-link';

// The written lessons of the child's books (C648), from the books' registry alone: no chapter file is read. A book's
// lessons are numbered in order (t01, t02, …; test/family/lessons.test.ts checks every chapter file), so a lesson's key
// and title come from its place in the chapter.

export type Lesson = { topicKey: string; chapterKey: string; topicId: string; title: { en: string; hi: string } };
export type LessonChild = { board: string; stateCode: string; classLevel: number; schoolBooks?: readonly string[] };

const lessonId = (at: number) => `t${String(at + 1).padStart(2, '0')}`;

export function bookLessons(book: Book): Lesson[] {
  return [...book.chapters]
    .sort((a, b) => a.number - b.number)
    .flatMap((c) => (c.topicTitles ?? []).map((title, i) => ({ topicKey: `${c.key}.${lessonId(i)}`, chapterKey: c.key, topicId: lessonId(i), title })));
}

// The book this child reads for a subject: their school's when it adopted one (C561), else their board's.
export const childBook = (child: LessonChild, subject: string, books: readonly Book[] = BOOKS): Book | null =>
  bookFor({ board: syllabusBoardOf(child), classLevel: child.classLevel, subject, schoolBooks: child.schoolBooks }, books);

// Whether a topic can be opened by this child today: a lesson only from the book they read now (a child who changed class,
// or whose school took up a book of its own, keeps the answers but is never sent back to the old book). Any other topic: yes.
export function opensFor(child: LessonChild, topicKey: string): boolean {
  const parts = lessonParts(topicKey);
  if (!parts) return true;
  const found = bookChapter(parts.chapterKey);
  return !!found && found.book.classLevel === child.classLevel && childBook(child, found.book.subject)?.id === found.book.id;
}

// A lesson by its topic key, with its title in the child's language (English where there is no Hindi title) and its
// minutes, its chapter's shared out over the chapter's lessons. null: not a lesson of any book.
export function lessonOf(topicKey: string, lang: 'en' | 'hi'): { title: string; classLevel: number; subject: string; minutes: number } | null {
  const parts = lessonParts(topicKey);
  const found = parts && bookChapter(parts.chapterKey);
  const title = found && found.chapter.topicTitles?.[Number(parts.topicId.slice(1)) - 1];
  return found && title ? { title: (lang === 'hi' ? title.hi : '') || title.en, classLevel: found.book.classLevel, subject: found.book.subject, minutes: Math.max(1, Math.round(found.chapter.minutes / found.chapter.topics)) } : null;
}
