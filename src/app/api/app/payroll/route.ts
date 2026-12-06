import { NextRequest, NextResponse } from 'next/server';
import { withPlatformService } from '@/lib/auth/db';
import { appRoute } from '@/lib/frameworks/route';
import { bankMeta } from '@/lib/payroll/bank';
import { officeGate } from '@/lib/payroll/route-help';
import { listPayees, listRuns, loadRules, loadSettings, unsyncedCount } from '@/lib/payroll/store';

// GET: the payroll office's whole picture (C573): the people with their heads and flags, the months, the rules in force, the
// setting, and for each person only the LAST FOUR characters of a bank account and PAN (never the numbers). The accountant,
// the principal and the school admin only; a member of staff reads their own payslip on /payslip.
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    const denied = await officeGate(db, claims, false);
    if (denied) return denied;
    const [payees, runs, rules, settings, unsynced] = await Promise.all([listPayees(db, claims.schoolId), listRuns(db, claims.schoolId), loadRules(db), loadSettings(db, claims.schoolId), unsyncedCount(db, claims.schoolId)]);
    const bank = await withPlatformService((p) => bankMeta(p, claims.schoolId));
    const own = payees.find((p) => p.userId === claims.sub)?.payeeId ?? null;
    return NextResponse.json({ payees, runs, rules: rules.rules, slabs: rules.slabs.filter((s) => s.schoolId === null || s.schoolId === claims.schoolId), settings, unsynced, bank, ownPayeeId: own, role: claims.role, me: claims.sub }, { headers: { 'Cache-Control': 'no-store' } });
  });
}
