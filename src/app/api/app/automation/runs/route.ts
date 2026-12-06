import { NextRequest, NextResponse } from 'next/server';
import { RULE_ROLES } from '@/lib/automation/catalog';
import { listRuns } from '@/lib/automation/store';
import { checkModuleAccess } from '@/lib/frameworks/entitlements';
import { accessDenied, appRoute, ruleError } from '@/lib/frameworks/route';

// GET the audit list of runs (C570): when, which rule, the outcome and the counts. The principal and the school admin.
export async function GET(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    const access = await checkModuleAccess(db, claims, 'automation');
    if (!access.ok) return accessDenied(access);
    if (!RULE_ROLES.includes(claims.role)) return ruleError(403, 'not_allowed');
    return NextResponse.json({ runs: await listRuns(db, claims.schoolId) }, { headers: { 'Cache-Control': 'no-store' } });
  });
}
