import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { adoptBook, applyBookToSyllabus, readAdoptions, readBookRefs, removeAdoption } from '@/lib/academics/school-books';
import { bookLines } from '@/lib/academics/book-lines';
import type { Book } from '@/lib/family/books';
import type { BookRef } from '@/lib/content/book-ref';

// School books (C561), on the whole real schema as app_user: a school adopts a publisher's book for a class and subject;
// its lessons go into the syllabus map of every section; its private reference (content.book_refs) reaches only the staff
// of a school that adopted it, and never a guardian or the family app.

const u = (n: number) => `a9000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const A = u(1);
const B = u(2);
const PRINCIPAL = u(0xa1);
const TEACHER = u(0xa2);
const B_PRINCIPAL = u(0xa3);
const C3A = u(0xc1);
const C3B = u(0xc2);
const C4A = u(0xc3);
const ENGLISH_3B = u(0xd9);

// A book of two built lessons and a third not built yet (its title comes from the reference). Original test words only.
const BOOK: Book = {
  id: 'pub.tst3',
  boards: [],
  classLevel: 3,
  subject: 'english',
  folder: 'c03/english.tst3',
  audience: 'school',
  title: 'Test Reader 3',
  chapters: [
    { key: 'u.c03.english.tst3.ch01', number: 1, title: { en: 'The Kite', hi: 'पतंग' }, topics: 2, minutes: 20, catalogKey: null, topicTitles: [{ en: 'Read the story', hi: 'कहानी पढ़ो' }, { en: 'New words', hi: 'नए शब्द' }] },
    { key: 'u.c03.english.tst3.ch02', number: 2, title: { en: 'Rain Song', hi: 'बारिश का गीत' }, topics: 1, minutes: 10, catalogKey: null, topicTitles: [{ en: 'The poem', hi: 'कविता' }] },
  ],
};
const BOARD_BOOK: Book = { ...BOOK, id: 'ncert.brd3', boards: ['CBSE'], folder: 'c03/english', audience: 'board', title: null };
const REF: BookRef = {
  chapter_no: 1,
  title: 'The Kite',
  title_hi: null,
  kind: 'story',
  pages: [3, 4],
  text_en: ['Meena made a red kite. The wind took it over the river.'],
  text_hi: [],
  vocabulary: [{ en: 'kite', hi: 'पतंग' }],
  exercises: [{ number: '1', instruction: 'Answer these', instruction_hi: null, type: 'short_answer', word_box: null, items: [{ label: 'a', text: 'What did Meena make?', hint: null, answer: 'Meena made a red kite.', accept: ['a red kite'], key_words: ['kite'], open: false }] }],
  notes: [],
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
type Who = { role: string; user: string; school: string };
const principal: Who = { role: 'principal', user: PRINCIPAL, school: A };
const teacher: Who = { role: 'teacher', user: TEACHER, school: A };
const bPrincipal: Who = { role: 'principal', user: B_PRINCIPAL, school: B };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const as = <T>(who: Who, fn: (client: any) => Promise<T>): Promise<T> =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db.pg.transaction(async (tx: any) => {
    await tx.query('set local role app_user');
    await tx.query(`select set_config('app.current_tenant_id', $1, true)`, [who.school]);
    await tx.query(`select set_config('app.current_role', $1, true)`, [who.role]);
    await tx.query(`select set_config('app.current_user_id', $1, true)`, [who.user]);
    return fn(tx);
  });
const actor = (who: Who) => ({ schoolId: who.school, userId: who.user, role: who.role as never });
const rows = async (sql: string, params: unknown[] = []) => (await db.pg.query(sql, params)).rows;

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  await db.pg.exec(`
    insert into schools (school_id, name, jurisdiction, board_id) values ('${A}', 'School A', 'IN-HR', 'cbse'), ('${B}', 'School B', 'IN-DL', 'cbse');
    insert into users (user_id, school_id, email, role, display_name) values
      ('${PRINCIPAL}', '${A}', 'p@a.invalid', 'principal', 'Principal A'), ('${TEACHER}', '${A}', 't@a.invalid', 'teacher', 'Teacher A'),
      ('${B_PRINCIPAL}', '${B}', 'p@b.invalid', 'principal', 'Principal B');
    insert into classes (class_id, school_id, name, grade, section) values
      ('${C3A}', '${A}', '3-A', '3', 'A'), ('${C3B}', '${A}', '3-B', '3', 'B'), ('${C4A}', '${A}', '4-A', '4', 'A');
    -- 3-B already has its own English map; it is left as it is.
    insert into subjects (subject_id, school_id, name) values ('${ENGLISH_3B}', '${A}', 'English');
    insert into syllabus_units (school_id, class_id, subject_id, position, chapter, topic) values ('${A}', '${C3B}', '${ENGLISH_3B}', 1, 'Own chapter', 'Own topic');
    insert into content.book_refs (book_id, chapter_no, chapter_key, title, ref) values ('pub.tst3', 1, 'u.c03.english.tst3.ch01', 'The Kite', '${JSON.stringify(REF).replace(/'/g, "''")}'::jsonb);
  `);
}, 120_000);
afterAll(async () => {
  await db?.stop();
});

describe('a book as syllabus lines', () => {
  it('lists each built lesson by topic and a lesson not built yet by its title, in order', () => {
    expect(bookLines(BOOK, [{ number: 3, title: 'Night Sky' }]).map((l) => `${l.chapter} | ${l.topic} | ${l.bookKey}`)).toEqual([
      'Lesson 1: The Kite | Read the story | u.c03.english.tst3.ch01',
      'Lesson 1: The Kite | New words | u.c03.english.tst3.ch01',
      'Lesson 2: Rain Song | The poem | u.c03.english.tst3.ch02',
      'Lesson 3: Night Sky | Night Sky | u.c03.english.tst3.ch03',
    ]);
  });
});

describe('adopting a book', () => {
  it('refuses a board book and a book that does not exist', async () => {
    expect(await as(principal, (c) => adoptBook(c, actor(principal), 'ncert.brd3', [BOOK, BOARD_BOOK]))).toEqual({ ok: false, reason: 'no_book' });
    expect(await as(principal, (c) => adoptBook(c, actor(principal), 'pub.none', [BOOK]))).toEqual({ ok: false, reason: 'no_book' });
  });

  it('a teacher may read the school books but not choose them', async () => {
    await expect(as(teacher, (c) => adoptBook(c, actor(teacher), 'pub.tst3', [BOOK]))).rejects.toThrow(/row-level security|policy/i);
  });

  it('the principal adopts it for its class and subject, audited; one book per class and subject', async () => {
    expect(await as(principal, (c) => adoptBook(c, actor(principal), 'pub.tst3', [BOOK]))).toEqual({ ok: true });
    expect(await as(principal, (c) => adoptBook(c, actor(principal), 'pub.tst3', [BOOK]))).toEqual({ ok: true });
    expect((await as(teacher, (c) => readAdoptions(c, A))).map((a) => `${a.classLevel} ${a.subject} ${a.bookId}`)).toEqual(['3 english pub.tst3']);
    expect(await rows(`select count(*)::int as n from audit_log where school_id = $1 and event_action = 'school_books.adopted'`, [A])).toEqual([{ n: 2 }]);
    // Another school sees nothing of it.
    expect(await as(bPrincipal, (c) => readAdoptions(c, A))).toEqual([]);
  });

  it('writes the book into every section of its class with no map for the subject, and leaves the others', async () => {
    const run = await as(principal, (c) => applyBookToSyllabus(c, actor(principal), 'pub.tst3', [{ number: 3, title: 'Night Sky' }], [BOOK]));
    expect(run?.subjectMade).toBe(false);
    expect(run?.classes.map((x) => `${x.className}: ${x.units}${x.left ? ' (left)' : ''}`)).toEqual(['3-A: 4', '3-B: 1 (left)']);
    expect(await rows(`select position, chapter, topic, source, book_key from syllabus_units where class_id = $1 order by position`, [C3A])).toEqual([
      { position: 1, chapter: 'Lesson 1: The Kite', topic: 'Read the story', source: 'book', book_key: 'u.c03.english.tst3.ch01' },
      { position: 2, chapter: 'Lesson 1: The Kite', topic: 'New words', source: 'book', book_key: 'u.c03.english.tst3.ch01' },
      { position: 3, chapter: 'Lesson 2: Rain Song', topic: 'The poem', source: 'book', book_key: 'u.c03.english.tst3.ch02' },
      { position: 4, chapter: 'Lesson 3: Night Sky', topic: 'Night Sky', source: 'book', book_key: 'u.c03.english.tst3.ch03' },
    ]);
    // Class 4 is not the book's class.
    expect(await rows(`select count(*)::int as n from syllabus_units where class_id = $1`, [C4A])).toEqual([{ n: 0 }]);
  });
});

describe("the book's private reference", () => {
  it("reaches the staff of a school that adopted the book, chapter by chapter", async () => {
    const all = await as(teacher, (c) => readBookRefs(c, 'pub.tst3'));
    expect(all.map((r) => r.title)).toEqual(['The Kite']);
    expect((await as(principal, (c) => readBookRefs(c, 'pub.tst3', 1)))[0].exercises[0].items[0].answer).toBe('Meena made a red kite.');
    expect(await as(principal, (c) => readBookRefs(c, 'pub.tst3', 2))).toEqual([]);
  });

  it('a school that did not adopt it reads nothing, and a guardian reads nothing', async () => {
    expect(await as(bPrincipal, (c) => readBookRefs(c, 'pub.tst3'))).toEqual([]);
    expect(await as({ role: 'parent', user: u(0xee), school: A }, (c) => readBookRefs(c, 'pub.tst3'))).toEqual([]);
  });

  it('no school or family role reads the table itself', async () => {
    await expect(as(principal, (c) => c.query(`select count(*) from content.book_refs`))).rejects.toThrow(/permission denied/i);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await expect(db.pg.transaction(async (tx: any) => {
      await tx.query('set local role family_app');
      return tx.query(`select count(*) from content.book_refs`);
    })).rejects.toThrow(/permission denied/i);
  });

  it('stopping the book keeps the syllabus map, and the reference closes', async () => {
    expect(await as(principal, (c) => removeAdoption(c, actor(principal), 3, 'english'))).toBe(true);
    expect(await as(principal, (c) => readBookRefs(c, 'pub.tst3'))).toEqual([]);
    expect(await rows(`select count(*)::int as n from syllabus_units where class_id = $1`, [C3A])).toEqual([{ n: 4 }]);
  });
});
