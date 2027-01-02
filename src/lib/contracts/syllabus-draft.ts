// A list of chapters read from a photo of a book's contents page or a syllabus page, as a draft a person checks: a
// parent's own syllabus (C230-AB) and a school's (C722). Pure, and shared by both apps.

export const SYLLABUS_TITLE_MAX = 200;
export const MAX_CHAPTERS = 60;
export const MAX_TOPICS = 40; // in one chapter

// A list as the parent edits it, and as the model's answer becomes a draft: titles only.
export type SyllabusChapter = { title: string; topics: { title: string }[] };

// One line of text, its spaces tidied, no control characters; null when empty or longer than the limit.
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/g;
export function cleanTitle(v: unknown, max = SYLLABUS_TITLE_MAX): string | null {
  if (typeof v !== 'string') return null;
  const t = v.replace(CONTROL, ' ').replace(/\s+/g, ' ').trim();
  return t.length >= 1 && t.length <= max ? t : null;
}

// The model's answer for one photo, as a draft: {"chapters": [{"title", "topics": [{"title"}]}]}, chapters inside
// "units" taken in order. A line without a usable title is dropped with the topics under it; nothing is made up or
// corrected here (the person checks every line). null when the answer is not that JSON at all.
export function draftFromReply(modelText: string): SyllabusChapter[] | null {
  let parsed: unknown;
  try {
    const start = modelText.indexOf('{');
    const end = modelText.lastIndexOf('}');
    parsed = start >= 0 && end > start ? JSON.parse(modelText.slice(start, end + 1)) : null;
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
  const root = parsed as { units?: unknown; chapters?: unknown };
  const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
  const raw = [...list(root.units).flatMap((u) => list((u as { chapters?: unknown } | null)?.chapters)), ...list(root.chapters)];
  const chapters: SyllabusChapter[] = [];
  for (const c of raw) {
    if (chapters.length >= MAX_CHAPTERS) break;
    const title = cleanTitle((c as { title?: unknown } | null)?.title);
    if (!title) continue;
    const topics = list((c as { topics?: unknown } | null)?.topics)
      .map((t) => cleanTitle((t as { title?: unknown } | null)?.title))
      .filter((t): t is string => t !== null)
      .slice(0, MAX_TOPICS)
      .map((t) => ({ title: t }));
    chapters.push({ title, topics });
  }
  return chapters;
}
