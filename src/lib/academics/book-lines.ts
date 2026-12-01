import type { Book } from '@/lib/contracts/reader-books';

// A school book's lessons as syllabus lines (C561), shared by Control's "write into the syllabus map" and the school's own
// "Use the NetCyberAI syllabus" (syllabus-library.ts), which follows an adopted book before the board's library.
export type BookLine = { chapter: string; topic: string; bookKey: string; chapterNo: number };

// A book's syllabus lines, in its order: one per topic of each built lesson ("Lesson 16: Who Will Eat The Bread?",
// "Read the story"), and one line for a lesson whose NetCyberAI lessons are not built yet (its title twice), so the map
// lists every lesson the children read. Cut to the table's limits (chapter 120, topic 200).
export function bookLines(book: Book, lessonTitles: readonly { number: number; title: string }[] = []): BookLine[] {
  const out: BookLine[] = [];
  const numbers = new Set<number>([...book.chapters.map((c) => c.number), ...lessonTitles.map((l) => l.number)]);
  for (const n of [...numbers].sort((a, b) => a - b)) {
    const built = book.chapters.find((c) => c.number === n);
    const title = built?.title.en ?? lessonTitles.find((l) => l.number === n)?.title ?? `Lesson ${n}`;
    const chapter = `Lesson ${n}: ${title}`.slice(0, 120);
    const bookKey = built?.key ?? `u.c${String(book.classLevel).padStart(2, '0')}.${book.subject}.${book.id.split('.')[1]}.ch${String(n).padStart(2, '0')}`;
    const topics = built?.topicTitles?.map((t) => t.en).filter((t) => t.trim()) ?? [];
    if (topics.length === 0) out.push({ chapter, topic: title.slice(0, 200), bookKey, chapterNo: n });
    else for (const t of topics) out.push({ chapter, topic: t.slice(0, 200), bookKey, chapterNo: n });
  }
  return out;
}
