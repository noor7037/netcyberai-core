import { NextRequest, NextResponse } from 'next/server';
import { appRoute, jsonError, ruleError } from '@/lib/frameworks/route';
import { actorOf, isId, staffGate } from '@/lib/payroll/route-help';
import { myPayslips, payslip } from '@/lib/payroll/store';

// GET (no query): the months the signed-in person has a payslip in. GET ?runId=…: their own payslip for it (C573). The payroll
// office may add &payeeId=… for anyone's. Every role may read its OWN: the database shows a person only their own lines,
// and only once the month is approved.
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    const denied = await staffGate(db, claims);
    if (denied) return denied;
    const actor = actorOf(claims);
    const runId = req.nextUrl.searchParams.get('runId');
    const headers = { 'Cache-Control': 'no-store' };
    if (runId === null) return NextResponse.json({ months: await myPayslips(db, actor) }, { headers });
    const payeeId = req.nextUrl.searchParams.get('payeeId');
    if (!isId(runId) || (payeeId !== null && !isId(payeeId))) return ruleError(400, 'not_sent_properly');
    const slip = await payslip(db, actor, runId, payeeId);
    return slip ? NextResponse.json(slip, { headers }) : jsonError(404, 'not found', { code: 'not_found' });
  });
}
