import { NextRequest, NextResponse } from 'next/server';
import { listChildren } from '@/lib/family/children';
import { forgetLearningMemory, listLearningMemory } from '@/lib/family/learning-memory';
import { familyRun, jsonBody, requireParent } from '@/lib/family/request';
import { isSubject } from '@/lib/family/subjects';

// The parent's Delete on what the tutor remembers of a child in one subject (C655). Parent mode only (never a child's
// phone). Body: { childId, subject }.
export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: NextRequest) {
  const g = await requireParent(req);
  if (g.error) return g.error;
  const body = await jsonBody(req);
  if (typeof body.childId !== 'string' || !UUID.test(body.childId) || !isSubject(body.subject)) return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  const childId = body.childId;
  const subject = body.subject;
  const accountId = g.session.accountId;
  return familyRun(g.session, async (db) => {
    if (!(await listChildren(db, accountId)).some((c) => c.childId === childId)) return NextResponse.json({ error: 'not_found' }, { status: 404 });
    if (!(await forgetLearningMemory(db, accountId, childId, subject))) return NextResponse.json({ error: 'not_found' }, { status: 404 });
    return NextResponse.json({ notes: await listLearningMemory(db, accountId, childId) });
  });
}
