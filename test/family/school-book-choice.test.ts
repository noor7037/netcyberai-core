import { describe, expect, it } from 'vitest';
import { bookFor, booksFromRegistry, readerSrc, type Book } from '@/lib/family/books';
import { childBooks } from '@/lib/family/book-search';

// Which book a child reads (C561): the book their school adopted for their class and subject, else the board's. A
// school's book never reaches a child of another school, or a child with no school link.
const BOARD: Book = { id: 'ncert.brd3', boards: ['CBSE'], classLevel: 3, subject: 'english', chapters: [], folder: 'c03/english', audience: 'board', title: null };
const SCHOOL: Book = { id: 'pub.tst3', boards: [], classLevel: 3, subject: 'english', chapters: [], folder: 'c03/english.tst3', audience: 'school', title: 'Test Reader 3' };
const BOOKS = [BOARD, SCHOOL];

describe('the book a child reads', () => {
  it("is the board's book for a child with no school book", () => {
    expect(bookFor({ board: 'CBSE', classLevel: 3, subject: 'english' }, BOOKS)?.id).toBe('ncert.brd3');
    expect(bookFor({ board: 'CBSE', classLevel: 3, subject: 'english', schoolBooks: [] }, BOOKS)?.id).toBe('ncert.brd3');
  });
  it("is the school's book when their school adopted it for their class", () => {
    expect(bookFor({ board: 'CBSE', classLevel: 3, subject: 'english', schoolBooks: ['pub.tst3'] }, BOOKS)?.id).toBe('pub.tst3');
    // A board with no book of its own still gets the school's.
    expect(bookFor({ board: 'CISCE', classLevel: 3, subject: 'english', schoolBooks: ['pub.tst3'] }, BOOKS)?.id).toBe('pub.tst3');
  });
  it("never gives a school book by board alone, nor for another class", () => {
    // Another board with no book here reads the NCERT book (C718), never a school's.
    expect(bookFor({ board: 'CISCE', classLevel: 3, subject: 'english' }, BOOKS)?.id).toBe('ncert.brd3');
    expect(bookFor({ board: 'CISCE', classLevel: 3, subject: 'english' }, [SCHOOL])).toBeNull();
    expect(bookFor({ board: 'CBSE', classLevel: 4, subject: 'english', schoolBooks: ['pub.tst3'] }, BOOKS)).toBeNull();
  });
  it("the tutor's book list follows the same choice", () => {
    expect(childBooks({ classLevel: 3, board: 'CBSE', subject: null, subjects: ['english'], schoolBooks: ['pub.tst3'] }, BOOKS).map((b) => b.id)).toEqual(['pub.tst3']);
    expect(childBooks({ classLevel: 3, board: 'CBSE', subject: null, subjects: ['english'] }, BOOKS).map((b) => b.id)).toEqual(['ncert.brd3']);
  });
  it("opens a school book's chapter from its own folder", () => {
    const ch = { key: 'u.c03.english.tst3.ch01', number: 1, title: { en: 'A', hi: 'अ' }, topics: 1, minutes: 5, catalogKey: null };
    expect(readerSrc(SCHOOL, ch, 'en')).toBe('/family/learn/reader/index.html?lang=en#c03/english.tst3/u.c03.english.tst3.ch01');
    expect(readerSrc(BOARD, ch, 'hi')).toBe('/family/learn/reader/index.html?lang=hi#c03/english/u.c03.english.tst3.ch01');
  });
  it('reads the folder, audience and title from the registry', () => {
    const [b] = booksFromRegistry({ books: [{ id: 'pub.tst3', class: 3, subject_id: 'english', boards: [], folder: 'c03/english.tst3', audience: 'school', title: 'Test Reader 3', chapters: [] }] });
    expect(b).toMatchObject({ folder: 'c03/english.tst3', audience: 'school', title: 'Test Reader 3' });
    const [n] = booksFromRegistry({ books: [{ id: 'ncert.x', class: 10, subject_id: 'science', boards: ['CBSE'], chapters: [] }] });
    expect(n).toMatchObject({ folder: 'c10/science', audience: 'board', title: null });
  });
});
