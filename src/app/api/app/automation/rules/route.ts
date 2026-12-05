import { NextRequest, NextResponse } from 'next/server';
import { RULE_ROLES } from '@/lib/automation/catalog';
import { listDrafts, listRules } from '@/lib/automation/store';
import { checkModuleAccess } from '@/lib/frameworks/entitlements';
import { accessDenied, appRoute, ruleError } from '@/lib/frameworks/route';

// Automation OS v1 (C570): GET the prebuilt rules, each on or off, and the drafts that wait for the principal and the latest
// decided ones. The principal and the school admin read; nothing here writes or sends.
export async function GET(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    const access = await checkModuleAccess(db, claims, 'automation');
    if (!access.ok) return accessDenied(access);
    if (!RULE_ROLES.includes(claims.role)) return ruleError(403, 'not_allowed');
    const [rules, drafts] = await Promise.all([listRules(db, claims.schoolId), listDrafts(db, claims.schoolId)]);
    return NextResponse.json({ rules, drafts, mayDecide: claims.role === 'principal' }, { headers: { 'Cache-Control': 'no-store' } });
  });
}
