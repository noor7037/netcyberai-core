import { NextRequest, NextResponse } from 'next/server';
import { accountSummary } from '@/lib/family/account';
import { checkAnswerBody, prepareAnswerCheck, runAnswerCheck, writtenQuestion, type ReadyCheck } from '@/lib/family/answer-check';
import { bookChapter, bookFor } from '@/lib/family/books';
import { listChildren, syllabusBoardOf } from '@/lib/family/children';
import { FamilySessionRevokedError, familyClaims, withFamilyContext } from '@/lib/family/db';
import { familyModuleOn } from '@/lib/family/flags';
import { readerChapter } from '@/lib/family/reader-library';
import { jsonBody, requireFamily } from '@/lib/family/request';
import { requestSchoolBooks } from '@/lib/family/school';
import { FAMILY_CHILD_COOKIE } from '@/lib/family/session';
import { tutorChild } from '@/lib/family/tutor';
import { indiaDate } from '@/lib/time/india';

// C673: POST { chapterKey, itemId | topicId, answer, lang } gives { stars, points, well, fix } for a written answer, or
// for a topic told in the child's own words. The child is the one this phone chose; the chapter must be one of that
// child's books; the question and its marking points come from the chapter file. Needs the parent's study consent and
// the tutor's switch. The answer is read once and not stored (src/lib/family/answer-check.ts).
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const STATUS = { daily_limit: 429, failed: 502, not_suitable: 422 } as const;
const refuse = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: NextRequest) {
  const g = await requireFamily(req);
  if (g.error) return g.error;
  const { accountId } = g.session;
  const input = checkAnswerBody(await jsonBody(req));
  if (!input) return refuse('bad_request', 400);
  const found = bookChapter(input.chapterKey);
  if (!found) return refuse('not_found', 404);
  const claims = familyClaims(g.session);
  const chosen = req.cookies.get(FAMILY_CHILD_COOKIE)?.value;
  // C561: a school book's chapter is the child's only if the child's school adopted that book.
  const schoolBooks = found.book.audience === 'school' ? await requestSchoolBooks(claims, chosen).catch(() => []) : [];
  const chapter = await readerChapter(found.book, found.chapter);
  const question = chapter && writtenQuestion(chapter, input);
  if (!question) return refuse('not_found', 404);
  try {
    const first = await withFamilyContext(claims, async (db): Promise<ReadyCheck | NextResponse> => {
      const who = await tutorChild(db, accountId, chosen);
      if (!who.ok) return refuse(who.error, who.status);
      const mine = bookFor({ board: syllabusBoardOf(who.child), classLevel: who.child.classLevel, subject: found.book.subject, schoolBooks });
      if (!mine || mine.id !== found.book.id) return refuse('not_found', 404);
      if (!(await familyModuleOn(db, 'understand', accountId))) return refuse('off', 403);
      const children = await listChildren(db, accountId);
      const ai = { accountId, childFirstNames: children.map((c) => c.firstName), parentEmail: (await accountSummary(db, accountId))?.email ?? '', day: indiaDate() };
      const ready = await prepareAnswerCheck(db, ai, who.child.classLevel, question, input);
      return ready.ok ? ready.ready : refuse(ready.error, STATUS[ready.error]);
    });
    if (first instanceof NextResponse) return first;
    const { result, finish } = await runAnswerCheck(first);
    await withFamilyContext(claims, finish);
    if (!result.ok) return refuse(result.error, STATUS[result.error]);
    return NextResponse.json(result.review, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    if (err instanceof FamilySessionRevokedError) return refuse('not_signed_in', 401);
    throw err;
  }
}
