import { NextRequest, NextResponse } from 'next/server';
import { bookChapter } from '@/lib/family/books';
import { activeChild, isPrePrimary, listChildren } from '@/lib/family/children';
import { consentState } from '@/lib/family/consent';
import { familyClaims } from '@/lib/family/db';
import { recordCheck, type CheckAnswer } from '@/lib/family/reader-library';
import { familyRun, jsonBody, requireFamily } from '@/lib/family/request';
import { requestSchoolBooks } from '@/lib/family/school';
import { FAMILY_CHILD_COOKIE } from '@/lib/family/session';
import { indiaDate } from '@/lib/time/india';

// A topic check the child finished in the chapter reader (docs/50 §1a, the library link). Body: { chapterKey, topicId,
// answers: [{ id, choice }] }. The child is the one this phone chose, never one the body names; the chapter must be one
// of that child's books. The server scores the answers from the chapter file and keeps them as checked answers, so the
// child's progress, mastery and returns move, and the coach knows a weak reader topic. Needs the parent's study consent.
export const dynamic = 'force-dynamic';

const STATUS = { not_found: 404, bad_request: 400 } as const;

export async function POST(req: NextRequest) {
  const g = await requireFamily(req);
  if (g.error) return g.error;
  const body = await jsonBody(req);
  const answers = Array.isArray(body.answers) ? (body.answers as CheckAnswer[]) : null;
  if (typeof body.chapterKey !== 'string' || typeof body.topicId !== 'string' || !answers || answers.length === 0 || answers.length > 40) {
    return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  }
  const found = bookChapter(body.chapterKey);
  if (!found) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  const chosen = req.cookies.get(FAMILY_CHILD_COOKIE)?.value;
  // C561: a school book's chapter is the child's only if the child's school adopted that book.
  const schoolBooks = found.book.audience === 'school' ? await requestSchoolBooks(familyClaims(g.session), chosen).catch(() => []) : [];
  return familyRun(g.session, async (db) => {
    const child = activeChild(await listChildren(db, g.session.accountId), chosen);
    if (!child || isPrePrimary(child.classLevel)) return NextResponse.json({ error: 'not_found' }, { status: 404 });
    if (!(await consentState(db, g.session.accountId)).study_core) return NextResponse.json({ error: 'consent_required' }, { status: 403 });
    const done = await recordCheck(db, {
      accountId: g.session.accountId,
      childId: child.childId,
      child: { ...child, schoolBooks, language: child.language === 'hi' ? 'hi' : 'en' },
      chapterKey: body.chapterKey as string,
      topicId: body.topicId as string,
      answers,
      day: indiaDate(),
    });
    if (!done.ok) return NextResponse.json({ error: done.reason }, { status: STATUS[done.reason] });
    return NextResponse.json({ answered: done.answered, correct: done.correct }, { headers: { 'Cache-Control': 'no-store' } });
  });
}
