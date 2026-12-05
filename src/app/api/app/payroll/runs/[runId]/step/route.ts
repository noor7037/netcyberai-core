import { NextRequest, NextResponse } from 'next/server';
import { appRoute, readJson, ruleError } from '@/lib/frameworks/route';
import { actorOf, officeGate, refused } from '@/lib/payroll/route-help';
import { approveRun, checkRun, markPaid, sendBack } from '@/lib/payroll/store';

// POST { action: 'check' | 'approve' | 'paid' | 'send_back', reference? } (C573): one step of the month. The accountant (or the
// school admin) checks it, the principal (or the school admin, never the person who checked) approves it, the accountant (or the
// school admin) marks it paid with the bank's reference. A month with a blocker is not checked or approved. Re-working a draft is
// POST /api/app/payroll/runs with the month.
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest, { params }: { params: { runId: string } }) {
  return appRoute(req, async ({ claims, db }) => {
    const denied = await officeGate(db, claims, true);
    if (denied) return denied;
    const b = await readJson(req);
    const actor = actorOf(claims);
    const done =
      b?.action === 'check' ? await checkRun(db, actor, params.runId)
      : b?.action === 'approve' ? await approveRun(db, actor, params.runId)
      : b?.action === 'paid' && typeof b.reference === 'string' ? await markPaid(db, actor, params.runId, b.reference)
      : b?.action === 'send_back' ? await sendBack(db, actor, params.runId)
      : null;
    if (!done) return ruleError(400, 'not_sent_properly');
    return done.ok ? NextResponse.json({ ok: true }) : refused(done.reason);
  });
}
