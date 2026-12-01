import type { PoolClient } from 'pg';
import { writeAuditLog } from '@/lib/audit/log';
import type { SessionRole } from '@/lib/auth/types';
import { asBookRef, type BookRef } from '@/lib/content/book-ref';
import { BOOKS, type Book } from '@/lib/contracts/reader-books';
import { bookLines } from './book-lines';
import { classLevelOf, librarySubjectOf } from './syllabus-library';

// School books (C561): a school that teaches a class and subject from a publisher's book (not the board's NCERT book)
// adopts that book once, and the product follows it: the Family app's Study gives the school's children NetCyberAI's
// lessons for that book, the school's syllabus map lists the book's lessons, and AI marking reads the book's own exercises
// and answer key. A book is one reusable entry (reader/content/c<NN>/<subject>.<code>/, audience "school"); any number of
// schools adopt it, so the second school that uses a book gets it with no new work.
//
// school_books rows are written by Control (nca_super) or the school's office (row level security holds that); the
// book's private reference (content.book_refs) is read only through public.school_book_ref().

type Sql = Pick<PoolClient, 'query'>;
export type Adoption = { classLevel: number; subject: string; bookId: string; setAt: string };
export type BookChoice = { id: string; title: string; classLevel: number; subject: string; chapters: number; publisher: string | null };

// The school books on offer: every book whose audience is "school", with its lessons built so far.
export function schoolBookChoices(books: readonly Book[] = BOOKS): BookChoice[] {
  return books
    .filter((b) => b.audience === 'school')
    .map((b) => ({ id: b.id, title: b.title ?? b.id, classLevel: b.classLevel, subject: b.subject, chapters: b.chapters.length, publisher: null }));
}

export const schoolBook = (id: string, books: readonly Book[] = BOOKS): Book | null => books.find((b) => b.id === id && b.audience === 'school') ?? null;

export async function readAdoptions(db: Sql, schoolId: string): Promise<Adoption[]> {
  const { rows } = await db.query(`select class_level, subject, book_id, set_at from school_books where school_id = $1 order by class_level, subject`, [schoolId]);
  return rows.map((r) => ({ classLevel: Number(r.class_level), subject: String(r.subject), bookId: String(r.book_id), setAt: new Date(r.set_at as string).toISOString() }));
}

export type AdoptResult = { ok: true } | { ok: false; reason: 'no_book' | 'class_mismatch' };

// Adopts a book for its own class level and subject (one book per pair; a new one replaces the old). Audited.
export async function adoptBook(db: Sql, actor: { schoolId: string; userId: string | null; role: SessionRole }, bookId: string, books: readonly Book[] = BOOKS): Promise<AdoptResult> {
  const book = schoolBook(bookId, books);
  if (!book) return { ok: false, reason: 'no_book' };
  const before = (await db.query(`select book_id from school_books where school_id = $1 and class_level = $2 and subject = $3`, [actor.schoolId, book.classLevel, book.subject])).rows[0]?.book_id ?? null;
  await db.query(
    `insert into school_books (school_id, class_level, subject, book_id, set_by) values ($1, $2, $3, $4, $5)
       on conflict (school_id, class_level, subject) do update set book_id = excluded.book_id, set_by = excluded.set_by, set_at = now()`,
    [actor.schoolId, book.classLevel, book.subject, book.id, actor.userId]
  );
  await writeAuditLog(db as PoolClient, {
    schoolId: actor.schoolId,
    actorUserId: actor.userId,
    actorRole: actor.role,
    eventAction: 'school_books.adopted',
    targetType: 'school_books',
    beforeState: { book_id: before },
    afterState: { class_level: book.classLevel, subject: book.subject, book_id: book.id },
  });
  return { ok: true };
}

export async function removeAdoption(db: Sql, actor: { schoolId: string; userId: string | null; role: SessionRole }, classLevel: number, subject: string): Promise<boolean> {
  const { rows } = await db.query(`delete from school_books where school_id = $1 and class_level = $2 and subject = $3 returning book_id`, [actor.schoolId, classLevel, subject]);
  if (!rows[0]) return false;
  await writeAuditLog(db as PoolClient, {
    schoolId: actor.schoolId,
    actorUserId: actor.userId,
    actorRole: actor.role,
    eventAction: 'school_books.removed',
    targetType: 'school_books',
    beforeState: { class_level: classLevel, subject, book_id: rows[0].book_id },
  });
  return true;
}

// ---- the book's lessons as syllabus units ------------------------------------------------------------------------------

export type ApplyRun = { classes: { classId: string; className: string; units: number; left: boolean }[]; subjectMade: boolean; subjectName: string | null };

// Writes the adopted book into the syllabus map of every class of its level (sections A, B, C ...), for the school's
// subject that is the book's subject (made when the school has none, so a new school is not stuck). A class that already
// has units for that subject keeps them (left: true). Runs as Control or the school's office.
export async function applyBookToSyllabus(db: Sql, actor: { schoolId: string; userId: string | null; role: SessionRole }, bookId: string, lessonTitles: readonly { number: number; title: string }[] = [], books: readonly Book[] = BOOKS): Promise<ApplyRun | null> {
  const book = schoolBook(bookId, books);
  if (!book) return null;
  const subjects = (await db.query(`select subject_id, name from subjects where school_id = $1 and retired_at is null order by name`, [actor.schoolId])).rows as { subject_id: string; name: string }[];
  let subject = subjects.find((s) => librarySubjectOf(s.name) === book.subject) ?? null;
  let subjectMade = false;
  if (!subject) {
    const name = book.subject.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    subject = (await db.query(`insert into subjects (school_id, name) values ($1, $2) returning subject_id, name`, [actor.schoolId, name])).rows[0] as { subject_id: string; name: string };
    subjectMade = true;
  }
  const classes = (await db.query(`select class_id, name, grade from classes where school_id = $1 order by name`, [actor.schoolId])).rows as { class_id: string; name: string; grade: string | null }[];
  const mine = classes.filter((c) => classLevelOf(c.grade, c.name) === book.classLevel);
  const lines = bookLines(book, lessonTitles);
  const run: ApplyRun = { classes: [], subjectMade, subjectName: subject.name };
  for (const c of mine) {
    const has = Number((await db.query(`select count(*)::int as n from syllabus_units where school_id = $1 and class_id = $2 and subject_id = $3`, [actor.schoolId, c.class_id, subject.subject_id])).rows[0]?.n ?? 0);
    if (has > 0) {
      run.classes.push({ classId: c.class_id, className: c.name, units: has, left: true });
      continue;
    }
    await db.query(
      `insert into syllabus_units (school_id, class_id, subject_id, position, chapter, topic, created_by, source, book_key)
       select $1, $2, $3, n.position, n.chapter, n.topic, $4, 'book', n.book_key
         from unnest($5::int[], $6::text[], $7::text[], $8::text[]) as n(position, chapter, topic, book_key)`,
      // created_by names a user of the school (a foreign key): NetCyberAI staff writing from Control are not one.
      [actor.schoolId, c.class_id, subject.subject_id, actor.role === 'super_admin' ? null : actor.userId, lines.map((_, i) => i + 1), lines.map((l) => l.chapter), lines.map((l) => l.topic), lines.map((l) => l.bookKey)]
    );
    run.classes.push({ classId: c.class_id, className: c.name, units: lines.length, left: false });
  }
  await writeAuditLog(db as PoolClient, {
    schoolId: actor.schoolId,
    actorUserId: actor.userId,
    actorRole: actor.role,
    eventAction: 'syllabus.copied_from_book',
    targetType: 'syllabus_units',
    afterState: { book_id: book.id, subject_made: subjectMade, classes_written: run.classes.filter((x) => !x.left).length, classes_left: run.classes.filter((x) => x.left).length, units_each: lines.length },
  });
  return run;
}

// ---- the book's private reference, for a school's own session -----------------------------------------------------------

// Every chapter reference of a book the school adopted, or one chapter's (public.school_book_ref decides who may read).
export async function readBookRefs(db: Sql, bookId: string, chapterNo: number | null = null): Promise<BookRef[]> {
  const { rows } = await db.query(`select chapter_no, ref from public.school_book_ref($1, $2::smallint)`, [bookId, chapterNo]);
  return rows.map((r) => asBookRef(r.ref, Number(r.chapter_no))).filter((r): r is BookRef => r !== null);
}

// The lesson titles a book's references hold (Control's own read: it may read content.book_refs directly), so the map
// can list a lesson whose NetCyberAI lessons are not built yet.
export async function refLessonTitles(db: Sql, bookId: string): Promise<{ number: number; title: string }[]> {
  const { rows } = await db.query(`select chapter_no, title from content.book_refs where book_id = $1 order by chapter_no`, [bookId]);
  return rows.map((r) => ({ number: Number(r.chapter_no), title: String(r.title) }));
}
