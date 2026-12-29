import { NextRequest, NextResponse } from 'next/server';
import { consentState } from '@/lib/family/consent';
import { familyClaims } from '@/lib/family/db';
import { checkPractice } from '@/lib/family/practice-share';
import { familyRead, familyRun, jsonBody, requireParent } from '@/lib/family/request';
import { activeLinks, practiceGroupsFor } from '@/lib/family/school';
import { indiaDate } from '@/lib/time/india';

// The parent's weekly tap, "I have checked" (C669), for a child in a running improvement group. Parent mode only, and only
// with the parent's yes to practice_share. Body: { childId, groupId }. The week is the server's, never the browser's.
export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: NextRequest) {
  const g = await requireParent(req);
  if (g.error) return g.error;
  const { childId, groupId } = await jsonBody(req);
  if (typeof childId !== 'string' || !UUID.test(childId) || typeof groupId !== 'string' || !UUID.test(groupId)) return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  const accountId = g.session.accountId;
  // The school is read in its own transaction, before the family's: one connection at a time.
  const links = await familyRead(g.session, (db) => activeLinks(db, accountId));
  const groups = await practiceGroupsFor(familyClaims(g.session), links ?? []);
  return familyRun(g.session, async (db) => {
    if (!(await consentState(db, accountId)).practice_share) return NextResponse.json({ error: 'consent_required' }, { status: 409 });
    const done = await checkPractice(db, accountId, groups, childId, groupId, indiaDate());
    return done ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'not_found' }, { status: 404 });
  });
}
