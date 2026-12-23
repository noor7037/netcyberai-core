import { NextRequest, NextResponse } from 'next/server';
import { withPlatformService } from '@/lib/auth/db';
import { appRoute, jsonError, readJson, ruleError } from '@/lib/frameworks/route';
import { saveBankDetails } from '@/lib/payroll/bank';
import { actorOf, isId, officeGate, refused } from '@/lib/payroll/route-help';

// POST { payeeId, holderName, ifsc, accountNumber, pan? } (C573): a person's bank details, WRITE-ONLY. The account number and PAN are
// sealed and never come back: the answer carries nothing of them (the screen reads the last four from the overview). The
// person is looked up in the caller's own school first, then the sealed row is written as the platform role (as payment keys).
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    const denied = await officeGate(db, claims, true);
    if (denied) return denied;
    const b = await readJson(req);
    if (!b || !isId(b.payeeId) || typeof b.holderName !== 'string' || typeof b.ifsc !== 'string' || typeof b.accountNumber !== 'string' || (b.pan !== undefined && b.pan !== null && typeof b.pan !== 'string')) return ruleError(400, 'not_sent_properly');
    const found = await db.query(`select 1 from payroll_payees where school_id = $1 and payee_id = $2`, [claims.schoolId, b.payeeId]);
    if (!found.rowCount) return jsonError(404, 'not found', { code: 'not_found' });
    const actor = actorOf(claims);
    const done = await withPlatformService((p) => saveBankDetails(p, actor, b.payeeId as string, { holderName: b.holderName as string, ifsc: b.ifsc as string, accountNumber: b.accountNumber as string, pan: (b.pan as string | null | undefined) ?? null }));
    return done.ok ? NextResponse.json({ ok: true }) : refused(done.reason);
  });
}
