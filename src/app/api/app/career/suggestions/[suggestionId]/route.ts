import { NextRequest, NextResponse } from 'next/server';
import { darkRefusal, decideSuggestion } from '@/lib/career/career';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { checkModuleAccess } from '@/lib/frameworks/entitlements';
import { accessDenied, appRoute, jsonError, readJson, ruleError } from '@/lib/frameworks/route';

// POST { decision: 'approved' | 'rejected', note }: a person's decision on a draft, with a required note
// (principal and school admin only). Audited as career.suggestion_decided. 409 while career.enabled is false.
export async function POST(req: NextRequest, { params }: { params: { suggestionId: string } }) {
  return appRoute(req, async ({ claims, db }) => {
    const access = await checkModuleAccess(db, claims, 'career', { write: true });
    if (!access.ok) return accessDenied(access);
    const blocked = await darkRefusal(db);
    if (blocked) return blocked;
    const b = await readJson(req);
    if (!b || !isUuid(params.suggestionId) || typeof b.decision !== 'string') return ruleError(400, 'not_sent_properly');
    const done = await decideSuggestion(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role }, { suggestionId: params.suggestionId, decision: b.decision, note: b.note });
    if (done.ok) return NextResponse.json({ ok: true });
    if (done.reason === 'not_allowed') return ruleError(403, 'not_allowed');
    if (done.reason === 'not_found') return ruleError(404, 'not_found');
    return jsonError(done.reason === 'already_decided' ? 409 : 400, 'the decision was not saved', { code: done.reason });
  });
}
