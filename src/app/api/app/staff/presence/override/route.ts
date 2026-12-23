import { NextRequest, NextResponse } from 'next/server';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { appRoute, jsonError, readJson, ruleError } from '@/lib/frameworks/route';
import { makeOverride } from '@/lib/staff/presence';

// POST { userId, minutes, reason }: the principal or school admin lets a named person sign in or check in off the
// site for a stated window (5 minutes to 72 hours), with a reason (C572). Audited; the person's tries in the window
// carry who allowed it. A reading marked as a spoofed location is still refused.
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    const b = await readJson(req);
    if (!b || !isUuid(b.userId) || typeof b.minutes !== 'number' || typeof b.reason !== 'string' || b.reason.length > 2000) return ruleError(400, 'not_sent_properly');
    const done = await makeOverride(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role }, { userId: b.userId as string, minutes: b.minutes, reason: b.reason });
    if (done.ok) return NextResponse.json({ ok: true, until: done.until }, { status: 201 });
    return done.reason === 'not_allowed' ? ruleError(403, 'not_allowed') : jsonError(400, 'the permission was not made', { code: done.reason });
  });
}
