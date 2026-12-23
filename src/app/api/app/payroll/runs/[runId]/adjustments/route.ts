import { NextRequest, NextResponse } from 'next/server';
import { appRoute, readJson, ruleError } from '@/lib/frameworks/route';
import { actorOf, isId, officeGate, refused } from '@/lib/payroll/route-help';
import { addAdjustment, removeAdjustment } from '@/lib/payroll/store';

// POST { payeeId, headName, kind, amountMinor, reason }: a one-off line on a draft month (a bonus, an advance recovery, a correction
// of a paid month). DELETE { adjustmentId }: take it off (C573). Audited; the month is worked out again.
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest, { params }: { params: { runId: string } }) {
  return appRoute(req, async ({ claims, db }) => {
    const denied = await officeGate(db, claims, true);
    if (denied) return denied;
    const b = await readJson(req);
    if (!b || !isId(b.payeeId) || typeof b.headName !== 'string' || typeof b.kind !== 'string' || typeof b.amountMinor !== 'number' || typeof b.reason !== 'string') return ruleError(400, 'not_sent_properly');
    const done = await addAdjustment(db, actorOf(claims), params.runId, { payeeId: b.payeeId, headName: b.headName, kind: b.kind, amountMinor: b.amountMinor, reason: b.reason });
    return done.ok ? NextResponse.json({ ok: true }, { status: 201 }) : refused(done.reason);
  });
}

export async function DELETE(req: NextRequest, { params }: { params: { runId: string } }) {
  return appRoute(req, async ({ claims, db }) => {
    const denied = await officeGate(db, claims, true);
    if (denied) return denied;
    const b = await readJson(req);
    if (!b || !isId(b.adjustmentId)) return ruleError(400, 'not_sent_properly');
    const done = await removeAdjustment(db, actorOf(claims), params.runId, b.adjustmentId);
    return done.ok ? NextResponse.json({ ok: true }) : refused(done.reason);
  });
}
