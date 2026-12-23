import { NextRequest, NextResponse } from 'next/server';
import { bookChapter } from '@/lib/family/books';
import { activeChild, isPrePrimary, listChildren } from '@/lib/family/children';
import { consentState } from '@/lib/family/consent';
import { markWrong, readTarget } from '@/lib/family/content-reports';
import { familyClaims } from '@/lib/family/db';
import { lessonParts } from '@/lib/family/lesson-link';
import { familyRun, jsonBody, requireFamily } from '@/lib/family/request';
import { requestSchoolBooks } from '@/lib/family/school';
import { FAMILY_CHILD_COOKIE } from '@/lib/family/session';

// "This is wrong" (C649). Body: { messageId } for a tutor's answer, or { chapterKey, topicId } for a written lesson. The
// child is the one this phone chose, never one the body names. Needs the parent's study consent, as every answer does.
export const dynamic = 'force-dynamic';

const STATUS = { not_found: 404, report_limit: 429 } as const;

export async function POST(req: NextRequest) {
  const g = await requireFamily(req);
  if (g.error) return g.error;
  const target = readTarget(await jsonBody(req));
  if (!target) return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  const chosen = req.cookies.get(FAMILY_CHILD_COOKIE)?.value;
  // C561: a school book's lesson is the child's only if the child's school adopted that book.
  const lesson = 'topicKey' in target ? lessonParts(target.topicKey) : null;
  const ofSchool = !!lesson && bookChapter(lesson.chapterKey)?.book.audience === 'school';
  const schoolBooks = ofSchool ? await requestSchoolBooks(familyClaims(g.session), chosen).catch(() => []) : [];
  return familyRun(g.session, async (db) => {
    const child = activeChild(await listChildren(db, g.session.accountId), chosen);
    if (!child || isPrePrimary(child.classLevel)) return NextResponse.json({ error: 'not_found' }, { status: 404 });
    if (!(await consentState(db, g.session.accountId)).study_core) return NextResponse.json({ error: 'consent_required' }, { status: 403 });
    const done = await markWrong(db, { accountId: g.session.accountId, childId: child.childId, child: { ...child, schoolBooks }, lang: child.language === 'hi' ? 'hi' : 'en' }, target);
    if (done !== 'sent') return NextResponse.json({ error: done }, { status: STATUS[done] });
    return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  });
}
