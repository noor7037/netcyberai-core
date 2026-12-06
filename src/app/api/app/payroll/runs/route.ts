import { NextRequest, NextResponse } from 'next/server';
import { appRoute, readJson, ruleError } from '@/lib/frameworks/route';
import { actorOf, officeGate, refused } from '@/lib/payroll/route-help';
import { draftRun, listRuns } from '@/lib/payroll/store';

// GET: the school's months, newest first. POST { month: 'YYYY-MM' }: draft the month (its people are brought in from the staff
// list first), or work a draft out again; a checked month goes back to a draft with its history kept (C573). An approved or paid
// month is refused: a correction is a one-off line in the next month.
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    const denied = await officeGate(db, claims, false);
    if (denied) return denied;
    return NextResponse.json({ runs: await listRuns(db, claims.schoolId) }, { headers: { 'Cache-Control': 'no-store' } });
  });
}

export async function POST(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    const denied = await officeGate(db, claims, true);
    if (denied) return denied;
    const b = await readJson(req);
    if (!b || typeof b.month !== 'string') return ruleError(400, 'not_sent_properly');
    const done = await draftRun(db, actorOf(claims), b.month);
    return done.ok ? NextResponse.json({ ok: true, runId: done.runId, created: done.created, backToDraft: done.backToDraft }, { status: done.created ? 201 : 200 }) : refused(done.reason);
  });
}
