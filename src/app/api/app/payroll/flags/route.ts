import { NextRequest, NextResponse } from 'next/server';
import { appRoute, readJson, ruleError } from '@/lib/frameworks/route';
import { actorOf, isId, officeGate, refused } from '@/lib/payroll/route-help';
import { saveFlags, type Flags } from '@/lib/payroll/store';

// POST { payeeId, pfApplicable?, esiApplicable?, ptApplicable?, ptState?, tdsMinor? } (C573): which statutory rules apply to a
// person, their professional tax state, and the tax deducted at source each month (carried forward until it is changed).
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    const denied = await officeGate(db, claims, true);
    if (denied) return denied;
    const b = await readJson(req);
    if (!b || !isId(b.payeeId)) return ruleError(400, 'not_sent_properly');
    const input: Partial<Flags> = {};
    for (const k of ['pfApplicable', 'esiApplicable', 'ptApplicable'] as const) {
      if (b[k] === undefined) continue;
      if (typeof b[k] !== 'boolean') return ruleError(400, 'not_sent_properly');
      input[k] = b[k] as boolean;
    }
    if (b.ptState !== undefined) {
      if (b.ptState !== null && typeof b.ptState !== 'string') return ruleError(400, 'not_sent_properly');
      input.ptState = b.ptState as string | null;
    }
    if (b.tdsMinor !== undefined) {
      if (typeof b.tdsMinor !== 'number') return ruleError(400, 'not_sent_properly');
      input.tdsMinor = b.tdsMinor;
    }
    const done = await saveFlags(db, actorOf(claims), b.payeeId, input);
    return done.ok ? NextResponse.json({ ok: true }) : refused(done.reason);
  });
}
