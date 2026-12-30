import { withFamilyContext, type FamilyClaims } from './db';
import { withoutKept, type BankChapter } from '@/lib/contracts/kept-questions';

// C679: a child must not practise the very questions of a school's second test. While an improvement group on a chapter
// runs, anywhere, the app leaves that chapter's kept questions out of its topic checks for every child: a school's
// children are often not connected, so the app cannot tell which children to hide them from. The database says only yes
// or no, never which school. When it cannot be asked they are left out too; a check still has enough questions.

export async function heldBack(claims: FamilyClaims, chapterKey: string): Promise<boolean> {
  try {
    return await withFamilyContext(claims, async (db) => (await db.query(`select family.chapter_in_second_test($1) as held`, [chapterKey])).rows[0]?.held !== false);
  } catch (err) {
    console.error('held-back: could not ask, so the kept questions are left out', (err as Error).name);
    return true;
  }
}

const CHAPTER_FILE = /^reader\/content\/.+\/(u\.[a-z0-9._-]+)\.json$/;
export const chapterOfFile = (rel: string): string | null => CHAPTER_FILE.exec(rel)?.[1] ?? null;

// The chapter file's bytes without its kept questions; the same bytes when it has none.
export function leaveOutKept(raw: Buffer): Buffer {
  const chapter = JSON.parse(raw.toString('utf8')) as BankChapter;
  if (!Array.isArray(chapter.topics)) return raw;
  const shown = withoutKept(chapter);
  return shown === chapter ? raw : Buffer.from(JSON.stringify(shown));
}
