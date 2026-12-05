import { NextRequest, NextResponse } from 'next/server';
import { isRuleKey } from '@/lib/automation/catalog';
import { setRule } from '@/lib/automation/store';
import { checkModuleAccess } from '@/lib/frameworks/entitlements';
import { accessDenied, appRoute, readJson, ruleError } from '@/lib/frameworks/route';

// PATCH { enabled?, settings? }: the principal or the school admin switches one prebuilt rule on or off, or changes what its
// settings allow (C570). Audited as automation.rule_set. A rule that is on runs each night after midnight in India.
export async function PATCH(req: NextRequest, { params }: { params: { key: string } }) {
  return appRoute(req, async ({ claims, db }) => {
    const access = await checkModuleAccess(db, claims, 'automation', { write: true });
    if (!access.ok) return accessDenied(access);
    const body = await readJson(req);
    if (!body || !isRuleKey(params.key)) return ruleError(400, 'not_sent_properly');
    const done = await setRule(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role }, params.key, { enabled: body.enabled, settings: body.settings });
    if (done.ok) return NextResponse.json({ rule: done.rule });
    return done.reason === 'not_allowed' ? ruleError(403, 'not_allowed') : ruleError(400, 'not_sent_properly');
  });
}
