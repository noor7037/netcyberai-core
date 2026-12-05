import { NextRequest, NextResponse } from 'next/server';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { appRoute, jsonError, readJson, ruleError } from '@/lib/frameworks/route';
import { correctDay, localParts, schoolTimezone } from '@/lib/staff/presence';

// POST { userId, date, status, reason }: the office corrects one day of one person (C572), with a reason, audited.
// The correction stands over the person's own mark and over the nightly close.
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    const b = await readJson(req);
    if (!b || !isUuid(b.userId) || typeof b.date !== 'string' || typeof b.status !== 'string' || typeof b.reason !== 'string' || b.reason.length > 2000) return ruleError(400, 'not_sent_properly');
    const today = localParts(new Date(), await schoolTimezone(db, claims.schoolId)).date;
    const done = await correctDay(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role }, { userId: b.userId as string, date: b.date, status: b.status, reason: b.reason }, today);
    if (done.ok) return NextResponse.json({ ok: true });
    return done.reason === 'not_allowed' ? ruleError(403, 'not_allowed') : jsonError(400, 'the day was not changed', { code: done.reason });
  });
}
