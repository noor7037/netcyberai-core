import { NextRequest, NextResponse } from 'next/server';
import { listChildren } from '@/lib/family/children';
import { consentState } from '@/lib/family/consent';
import { familyRun, jsonBody, requireParent } from '@/lib/family/request';
import { addPriority, listPriorities, parsePriority, removePriority } from '@/lib/family/study-priorities';

// A parent's study priorities for a child (Slice 3, docs/48): the tutor gives them extra time in the child's next typed
// questions. Parent mode only (never a child's phone). Body: { action, childId, ... }:
//   list    the child's priorities
//   add     { subject, skill, topicKey? }  at most 5 a child; the same one is not added twice
//   remove  { priorityId }
export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: NextRequest) {
  const g = await requireParent(req);
  if (g.error) return g.error;
  const body = await jsonBody(req);
  const action = body.action === 'list' || body.action === 'add' || body.action === 'remove' ? body.action : null;
  if (!action || typeof body.childId !== 'string' || !UUID.test(body.childId)) return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  const childId = body.childId;
  const accountId = g.session.accountId;
  const asked = action === 'add' ? parsePriority(body) : null;
  if (action === 'add' && !asked) return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  if (action === 'remove' && (typeof body.priorityId !== 'string' || !UUID.test(body.priorityId))) return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  return familyRun(g.session, async (db) => {
    if (!(await consentState(db, accountId)).study_core) return NextResponse.json({ error: 'consent_required' }, { status: 409 });
    if (!(await listChildren(db, accountId)).some((c) => c.childId === childId)) return NextResponse.json({ error: 'not_found' }, { status: 404 });
    if (action === 'add') {
      const r = await addPriority(db, accountId, childId, asked!);
      if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.error === 'not_found' ? 404 : 409 });
    } else if (action === 'remove') {
      if (!(await removePriority(db, accountId, childId, body.priorityId as string))) return NextResponse.json({ error: 'not_found' }, { status: 404 });
    }
    return NextResponse.json({ priorities: await listPriorities(db, accountId, childId) });
  });
}
