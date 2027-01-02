import { NextRequest, NextResponse } from 'next/server';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { appRoute, jsonError, ruleError } from '@/lib/frameworks/route';
import { undoGiveBack } from '@/lib/fees/advances';

// DELETE: a give-back recorded by mistake is undone, once; the row stays (C697). The principal or the school admin.
export async function DELETE(req: NextRequest, { params }: { params: { receiptId: string; returnId: string } }) {
  return appRoute(req, async ({ claims, db }) => {
    if (!isUuid(params.receiptId) || !isUuid(params.returnId)) return ruleError(400, 'not_sent_properly');
    const result = await undoGiveBack(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role }, params.returnId);
    if (result.ok) return NextResponse.json(result);
    if (result.reason === 'not_allowed') return ruleError(403, 'not_allowed');
    return jsonError(result.reason === 'not_found' ? 404 : 409, 'nothing was changed', { code: result.reason });
  });
}
