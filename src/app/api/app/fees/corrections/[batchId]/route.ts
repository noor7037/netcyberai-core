import { NextRequest, NextResponse } from 'next/server';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { appRoute, jsonError, readJson, ruleError } from '@/lib/frameworks/route';
import { decideCorrections } from '@/lib/fees/corrections';

// POST: approve or reject a batch of fee corrections (C695).
export async function POST(req: NextRequest, { params }: { params: { batchId: string } }) {
  return appRoute(req, async ({ claims, db }) => {
    const body = await readJson(req);
    if (!isUuid(params.batchId) || typeof body?.approve !== 'boolean') return ruleError(400, 'not_sent_properly');
    const result = await decideCorrections(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role }, { batchId: params.batchId, approve: body.approve });
    if (result.ok) return NextResponse.json({ applied: result.applied, keptMinor: result.keptMinor, notApplied: result.notApplied });
    if (result.reason === 'not_allowed') return ruleError(403, 'not_allowed');
    return jsonError(result.reason === 'not_found' ? 404 : 409, 'the correction was not decided', { code: result.reason });
  });
}
