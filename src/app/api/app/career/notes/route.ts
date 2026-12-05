import { NextRequest, NextResponse } from 'next/server';
import { addCounsellorNote, darkRefusal } from '@/lib/career/career';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { checkModuleAccess } from '@/lib/frameworks/entitlements';
import { accessDenied, appRoute, jsonError, readJson, ruleError } from '@/lib/frameworks/route';

// POST { studentId, body }: a counsellor note, in the person's own name, never edited (principal and school admin
// only). Audited as career.note_added. 409 blocked_pending_decision while career.enabled is false.
export async function POST(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    const access = await checkModuleAccess(db, claims, 'career', { write: true });
    if (!access.ok) return accessDenied(access);
    const blocked = await darkRefusal(db);
    if (blocked) return blocked;
    const b = await readJson(req);
    if (!b || !isUuid(b.studentId)) return ruleError(400, 'not_sent_properly');
    const done = await addCounsellorNote(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role }, { studentId: b.studentId, body: b.body });
    if (done.ok) return NextResponse.json({ noteId: done.noteId }, { status: 201 });
    if (done.reason === 'not_allowed') return ruleError(403, 'not_allowed');
    if (done.reason === 'not_found') return ruleError(404, 'not_found');
    return jsonError(400, 'the note was not saved', { code: done.reason });
  });
}
