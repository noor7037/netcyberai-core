import { NextRequest, NextResponse } from 'next/server';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { appRoute, jsonError, readJson, ruleError } from '@/lib/frameworks/route';
import { giveBackAdvance } from '@/lib/fees/advances';

// POST: record money of an advance given back to the family (C697). The principal or the school admin.
export async function POST(req: NextRequest, { params }: { params: { receiptId: string } }) {
  return appRoute(req, async ({ claims, db }) => {
    const body = await readJson(req);
    if (!isUuid(params.receiptId) || typeof body?.amountMinor !== 'number' || typeof body?.how !== 'string' || body.how.length > 1000 || typeof body?.returnedOn !== 'string' || (body.seenLeftMinor !== undefined && typeof body.seenLeftMinor !== 'number')) return ruleError(400, 'not_sent_properly');
    const result = await giveBackAdvance(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role }, { receiptId: params.receiptId, amountMinor: body.amountMinor, how: body.how, returnedOn: body.returnedOn, seenLeftMinor: body.seenLeftMinor as number | undefined });
    if (result.ok) return NextResponse.json(result, { status: 201 });
    if (result.reason === 'not_allowed') return ruleError(403, 'not_allowed');
    return jsonError(result.reason === 'not_found' ? 404 : result.reason === 'changed' || result.reason === 'reversed' ? 409 : 400, 'nothing was recorded', { code: result.reason });
  });
}
