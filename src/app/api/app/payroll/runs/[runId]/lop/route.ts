import { NextRequest, NextResponse } from 'next/server';
import { appRoute, readJson, ruleError } from '@/lib/frameworks/route';
import { actorOf, isId, officeGate, refused } from '@/lib/payroll/route-help';
import { setLopDays } from '@/lib/payroll/store';

// POST { payeeId, days: number | null, reason } (C573): the days of loss of pay typed for one person of a draft month, for a person
// staff attendance does not cover (attendance is off, or the person has no login). A reason is required and audited; days null takes it back.
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest, { params }: { params: { runId: string } }) {
  return appRoute(req, async ({ claims, db }) => {
    const denied = await officeGate(db, claims, true);
    if (denied) return denied;
    const b = await readJson(req);
    if (!b || !isId(b.payeeId) || (b.days !== null && typeof b.days !== 'number')) return ruleError(400, 'not_sent_properly');
    const done = await setLopDays(db, actorOf(claims), params.runId, b.payeeId, b.days as number | null, typeof b.reason === 'string' ? b.reason : '');
    return done.ok ? NextResponse.json({ ok: true }) : refused(done.reason);
  });
}
