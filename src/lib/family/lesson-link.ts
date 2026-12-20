// Where a topic opens (C648: one tap opens the written lesson). A topic key is one of two kinds: a lesson of the child's
// book (`<book chapter key>.<topic id>`, u.c10.science.jesc1.ch09.t01, as reader-library.ts keeps it) or a line of the
// board's syllabus (cbse.…). A lesson opens in the chapter reader at that lesson; a syllabus line opens Understand.
// Pure rules only, no book list, so a screen may use it without carrying the books.

const LESSON = /^(u\.[a-z0-9][a-z0-9._-]*)\.(t\d{2})$/;
export const LESSON_ID = /^t\d{2}$/;

export function lessonParts(topicKey: string): { chapterKey: string; topicId: string } | null {
  const m = LESSON.exec(topicKey);
  return m ? { chapterKey: m[1], topicId: m[2] } : null;
}

export const lessonHref = (chapterKey: string, topicId: string) => `/family/study/book/${encodeURIComponent(chapterKey)}?topic=${encodeURIComponent(topicId)}`;

export function topicHref(topicKey: string): string {
  const lesson = lessonParts(topicKey);
  if (lesson) return lessonHref(lesson.chapterKey, lesson.topicId);
  return `/family/understand?kind=${/\.t\d+$/.test(topicKey) ? 'topic' : 'chapter'}&key=${encodeURIComponent(topicKey)}`;
}
