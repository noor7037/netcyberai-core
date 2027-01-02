import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BOOKS, bookFor } from '@/lib/family/books';
import { lessonHref, lessonParts, topicHref } from '@/lib/family/lesson-link';
import { bookLessons, lessonOf, opensFor } from '@/lib/family/lessons';

// C648: one tap opens the written lesson. A lesson's key and title come from its place in the book's registry, so every
// chapter file must number its lessons in order and name them as the registry does.

const child = { board: 'CBSE', stateCode: 'IN-KA', classLevel: 10 };

describe('the lessons of the books', () => {
  it('every chapter file numbers its lessons t01, t02, … in order, and the registry has the same titles', () => {
    for (const book of BOOKS) {
      for (const c of book.chapters) {
        const file = JSON.parse(readFileSync(path.join(process.cwd(), 'reader/content', book.folder, `${c.key}.json`), 'utf8')) as { topics: { id: string; title: { en: string; hi: string } }[] };
        const lessons = bookLessons({ ...book, chapters: [c] });
        expect(lessons.map((l) => l.topicId), c.key).toEqual(file.topics.map((t) => t.id));
        expect(lessons.map((l) => l.title.en), c.key).toEqual(file.topics.map((t) => t.title.en));
        for (const l of lessons) expect(lessonParts(l.topicKey), l.topicKey).toEqual({ chapterKey: c.key, topicId: l.topicId });
      }
    }
  });

  it('names a lesson in the child’s language, and nothing that is not a lesson', () => {
    const en = lessonOf('u.c10.science.jesc1.ch09.t01', 'en');
    expect(en).toMatchObject({ classLevel: 10, subject: 'science' });
    expect(lessonOf('u.c10.science.jesc1.ch09.t01', 'hi')!.title).toMatch(/[ऀ-ॿ]/);
    for (const k of ['u.c10.science.jesc1.ch09.t99', 'u.c10.science.jesc1.ch09.t00', 'u.c10.science.jesc1.ch99.t01', 'cbse.c10.science.u1.ch01.t01', '']) expect(lessonOf(k, 'en'), k).toBeNull();
  });
});

describe('where a topic opens', () => {
  it('a lesson opens in the book at that lesson; a syllabus line opens Understand', () => {
    expect(topicHref('u.c10.science.jesc1.ch09.t03')).toBe('/family/study/book/u.c10.science.jesc1.ch09?topic=t03');
    expect(topicHref('u.c10.science.jesc1.ch09.t03')).toBe(lessonHref('u.c10.science.jesc1.ch09', 't03'));
    expect(topicHref('cbse.c10.science.u1.ch01.t01')).toBe('/family/understand?kind=topic&key=cbse.c10.science.u1.ch01.t01');
    expect(topicHref('cbse.c10.science.u1.ch01')).toBe('/family/understand?kind=chapter&key=cbse.c10.science.u1.ch01');
  });

  it('a lesson opens only from the book the child reads now', () => {
    const lesson = bookLessons(bookFor({ board: 'CBSE', classLevel: 10, subject: 'science' })!)[0].topicKey;
    expect(opensFor(child, lesson)).toBe(true);
    expect(opensFor({ ...child, classLevel: 9 }, lesson)).toBe(false);
    expect(opensFor({ ...child, board: 'CISCE' }, lesson)).toBe(true); // lent to every board (C718)
    expect(opensFor({ ...child, board: 'CISCE', classLevel: 9 }, lesson)).toBe(false);
    expect(opensFor({ ...child, classLevel: 9 }, 'cbse.c9.science.u1.ch01.t01')).toBe(true);
  });
});
