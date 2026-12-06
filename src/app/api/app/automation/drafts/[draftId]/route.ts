import { NextRequest, NextResponse } from 'next/server';
import { decideDraft } from '@/lib/automation/approval';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { checkModuleAccess } from '@/lib/frameworks/entitlements';
import { accessDenied, appRoute, jsonError, readJson, ruleError } from '@/lib/frameworks/route';
import { jobQueue } from '@/lib/jobs/pg-queue';

// POST { decision: 'approve' | 'reject' }: the principal decides one waiting draft to a family (C570). Rejecting ends it.
// Approving hands the words to the WhatsApp send-gate for each guardian (as "Tell the family" does), so consent, STOP, quiet
// hours, the pilot rule and the budget still apply; the answer carries the gate's own reason for every message it held back.
export async function POST(req: NextRequest, { params }: { params: { draftId: string } }) {
  return appRoute(req, async ({ claims, db }) => {
    const access = await checkModuleAccess(db, claims, 'automation', { write: true, roles: ['principal'] });
    if (!access.ok) return accessDenied(access);
    const body = await readJson(req);
    if (!body || !isUuid(params.draftId) || (body.decision !== 'approve' && body.decision !== 'reject')) return ruleError(400, 'not_sent_properly');
    const done = await decideDraft(db, jobQueue, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role }, params.draftId, body.decision);
    if (done.ok) return NextResponse.json({ state: done.state, result: done.result });
    if (done.reason === 'not_allowed') return ruleError(403, 'not_allowed');
    if (done.reason === 'not_found') return ruleError(404, 'not_found');
    return jsonError(409, 'this draft was already decided', { code: done.reason });
  });
}
