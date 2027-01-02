import registry from '../../../reader/content/books.json';

// The chapter reader's book registry (reader/content/books.json, written by reader/scripts/index.mjs), as both apps read
// it: the Family app teaches from it (src/lib/family/books.ts), and the school side reads a school book's lessons for its
// syllabus map and marking (src/lib/academics/school-books.ts, C561). Data and pure rules only: no database, no session.

export type BookChapter = { key: string; number: number; title: { en: string; hi: string }; topics: number; minutes: number; catalogKey: string | null; topicTitles?: readonly { en: string; hi: string }[] };
// audience 'school' (C561): a publisher's book a school reads in place of the board's; it reaches only the children of a
// school that adopted it (school_books), never a board's children. folder: where its files are (c03/english.eau3).
export type Book = {
  id: string;
  boards: readonly string[];
  classLevel: number;
  subject: string;
  chapters: readonly BookChapter[];
  folder: string;
  audience: 'board' | 'school';
  title: string | null;
};

// One book's index as reader/scripts/index.mjs writes it (reader/content/<class>/<subject>/index.json), listed in the
// registry reader/content/books.json. Adding a book is adding its files and running that script: nothing here changes.
export type ReaderIndex = {
  id: string;
  class: number;
  subject_id: string;
  boards: string[];
  folder?: string;
  audience?: 'school';
  title?: string;
  chapters: { key: string; number: number; title: { en: string; hi: string }; file?: string | null; topics: number; minutes: number; topic_titles?: { en: string; hi: string }[]; catalog_key?: string | null }[];
};

export function booksFromRegistry(registry: { books: readonly ReaderIndex[] }): Book[] {
  return registry.books.map((index) => ({
    id: index.id,
    boards: index.boards,
    classLevel: index.class,
    subject: index.subject_id,
    folder: index.folder ?? `c${String(index.class).padStart(2, '0')}/${index.subject_id}`,
    audience: index.audience === 'school' ? 'school' : 'board',
    title: index.title ?? null,
    // Only a chapter the reader has a file for: a planned one is not offered.
    chapters: index.chapters
      .filter((c) => !!c.file)
      .map((c) => ({ key: c.key, number: c.number, title: c.title, topics: c.topics, minutes: c.minutes, catalogKey: c.catalog_key ?? null, topicTitles: c.topic_titles ?? [] })),
  }));
}

export const BOOKS: readonly Book[] = booksFromRegistry(registry as { books: ReaderIndex[] });

// The book this child reads for a subject: the book their school adopted for their class and subject (schoolBooks: the
// ids from school_books, C561), else the board's book for their board, class and subject. null: none yet.
export type BookAsk = { board: string; classLevel: number; subject: string; schoolBooks?: readonly string[] };
export function bookFor(q: BookAsk, books: readonly Book[] = BOOKS): Book | null {
  const fits = (b: Book) => b.classLevel === q.classLevel && b.subject === q.subject;
  const school = q.schoolBooks?.length ? books.find((b) => fits(b) && b.audience === 'school' && q.schoolBooks!.includes(b.id)) : undefined;
  return school ?? boardBook(books, fits, q.board) ?? null;
}

// Every other board's child reads the NCERT book of their class and subject until the app has a book of that board's own
// (state boards: founder, 23 Dec 2026; ICSE/ISC, NIOS, IB and Cambridge: C718), and the screen says whose book it is
// (isBorrowed). CBSE's own courses stay with CBSE and the state boards: another board does not teach them.
const NCERT_BOARD = 'CBSE';
export const CBSE_COURSES: readonly string[] = ['hindi_b', 'artificial_intelligence', 'information_technology', 'computer_applications'];
const isStateBoard = (board: string) => board.startsWith('ST-');
function boardBook(books: readonly Book[], fits: (b: Book) => boolean, board: string): Book | undefined {
  const own = (on: string) => books.find((b) => fits(b) && b.audience === 'board' && b.boards.includes(on));
  const mine = own(board);
  if (mine) return mine;
  const ncert = own(NCERT_BOARD);
  return ncert && (isStateBoard(board) || !CBSE_COURSES.includes(ncert.subject)) ? ncert : undefined;
}

// Whether a child of this board reads this book only because their own board has none in the app. A school's own book is
// never borrowed.
export const isBorrowed = (book: Pick<Book, 'audience' | 'boards'>, board: string): boolean => book.audience === 'board' && !book.boards.includes(board);

// The subjects this board and class have a board book for (not a school's own book): a subject a book teaches gets its
// tab in Study even when the catalog and the stage's school subjects do not list it (Sanskrit, Classes 6 to 9), and a
// child of another board gets the subjects of the NCERT books they read.
export function bookSubjects(board: string, classLevel: number, books: readonly Book[] = BOOKS): string[] {
  const out: string[] = [];
  for (const b of books) {
    if (b.audience !== 'board' || b.classLevel !== classLevel || out.includes(b.subject)) continue;
    const mine = boardBook(books, (x) => x.classLevel === classLevel && x.subject === b.subject, board);
    if (mine && mine.chapters.length > 0) out.push(b.subject);
  }
  return out;
}
