// The NetCyberAI chapter reader's books in the Family app (founder, 9 Nov 2026). The reader (`reader/`, with its labs
// in `labs/`) teaches one NCERT book chapter by chapter, with diagrams, labs inside the lessons, topic checks and a
// board-pattern test, in English and Hindi. A book reaches the child whose board, class and subject read that book, and
// the children of a board that has no book here yet (isBorrowed: the screen says it is the NCERT book);
// its chapters open inside the Family app at /family/study/book/<key>, which frames the reader served to signed-in
// families only (/family/learn/..., src/app/(family)/family/learn/[...path]/route.ts).
//
// `catalog_key`, set per chapter in the book's book.json, names, for each book chapter, the chapter of the board's own syllabus (the catalog Control releases) that
// it teaches, so one row in Study carries both: the reader and the catalog's Explain, topics and offline pack. A book
// chapter with no catalog chapter still shows; a catalog chapter the book does not have shows after the book's.

export { BOOKS, bookFor, booksFromRegistry, isBorrowed, type Book, type BookAsk, type BookChapter, type ReaderIndex } from '@/lib/contracts/reader-books';
import { BOOKS, type Book, type BookChapter } from '@/lib/contracts/reader-books';

// A chapter of any book, by its reader key.
export function bookChapter(key: string): { book: Book; chapter: BookChapter } | null {
  for (const book of BOOKS) {
    const chapter = book.chapters.find((c) => c.key === key);
    if (chapter) return { book, chapter };
  }
  return null;
}

// Where the reader opens a chapter: its own page under the signed-in route, in the child's language. The reader's
// address after the # is the chapter's file without .json (reader/reader.js, "start").
export function readerSrc(book: Book, chapter: BookChapter, lang: string): string {
  return `/family/learn/reader/index.html?lang=${lang === 'hi' ? 'hi' : 'en'}#${book.folder}/${chapter.key}`;
}

export const bookHref = (key: string) => `/family/study/book/${encodeURIComponent(key)}`;
