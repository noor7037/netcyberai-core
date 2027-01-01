import { readFileSync } from 'node:fs';
import path from 'node:path';
import { t, type MessageKey } from '@/lib/i18n';
import { STUDY_CLASSES } from './study-coverage';

// What is on the shelf of each class in TopperRoot, counted from the chapters themselves (reader/content/books.json)
// while the page is built. Only the classes study-coverage.ts names are shown, so a class with one trial chapter
// (Class 11) never appears. Server only: it reads a file of this repository.
export interface ClassShelf {
  classLevel: number;
  chapters: number;
  subjects: string[];
}

type Books = { books: { class: number; subject_id: string; chapters: unknown[] }[] };

export function classShelves(): ClassShelf[] {
  const { books } = JSON.parse(readFileSync(path.join(process.cwd(), 'reader/content/books.json'), 'utf8')) as Books;
  return STUDY_CLASSES.map((classLevel) => {
    const mine = books.filter((b) => b.class === classLevel);
    const ids = [...new Set(mine.map((b) => b.subject_id))];
    return {
      classLevel,
      chapters: mine.reduce((n, b) => n + b.chapters.length, 0),
      subjects: ids.map((id) => t('en', `fam.subject.${id}` as MessageKey).replace(/^EVS .*/, 'EVS')).sort(),
    };
  });
}
