import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { STUDY_CLASSES, STUDY_CLASSES_TEXT } from './study-coverage';

// A class counts as covered once it has a real shelf of chapters, not one trial chapter.
const ENOUGH = 30;

describe('the classes the website says Study covers', () => {
  it('are exactly the classes with a real shelf of chapters', () => {
    const { books } = JSON.parse(readFileSync('reader/content/books.json', 'utf8')) as { books: { class: number; chapters: unknown[] }[] };
    const count = new Map<number, number>();
    for (const b of books) count.set(b.class, (count.get(b.class) ?? 0) + b.chapters.length);
    const covered = [...count].filter(([, n]) => n >= ENOUGH).map(([c]) => c).sort((a, b) => a - b);
    expect(covered).toEqual([...STUDY_CLASSES]);
  });
  it('are written out the way the list stands', () => {
    expect(STUDY_CLASSES).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12]);
    expect(STUDY_CLASSES_TEXT).toBe('Classes 1 to 10 and Class 12');
  });
});
