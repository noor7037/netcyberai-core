import { NextRequest, NextResponse } from 'next/server';
import { appRoute, readJson, ruleError } from '@/lib/frameworks/route';
import { hasConsent, PRESENCE_ROLES, recordConsent } from '@/lib/staff/presence';

// The notice a member of staff accepts before the first check-in (C572): the school keeps who is at school, never
// where a person is. POST { granted: boolean } records the answer (a withdrawal is a new row); GET says where it stands.
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => NextResponse.json({ granted: await hasConsent(db, claims.schoolId, claims.sub) }, { headers: { 'Cache-Control': 'no-store' } }));
}

export async function POST(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    const b = await readJson(req);
    if (typeof b?.granted !== 'boolean') return ruleError(400, 'not_sent_properly');
    if (!PRESENCE_ROLES.includes(claims.role)) return ruleError(403, 'not_allowed');
    await recordConsent(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role }, b.granted);
    return NextResponse.json({ ok: true, granted: b.granted }, { status: 201 });
  });
}
