import { NextRequest, NextResponse } from 'next/server';
import { appRoute, ruleError } from '@/lib/frameworks/route';
import { isMonth, localParts, myMonth, PRESENCE_ROLES, schoolTimezone } from '@/lib/staff/presence';

// GET ?month=YYYY-MM: the person's own month (C572): each day's state, the first check-in and last check-out, each
// try's result (inside or not, the distance in metres, the source), and the person's own leave in the same view
// (approved is on leave, waiting is waiting). Their own rows only: row level security holds it.
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    if (!PRESENCE_ROLES.includes(claims.role)) return ruleError(403, 'not_allowed');
    const asked = req.nextUrl.searchParams.get('month');
    const month = asked ?? localParts(new Date(), await schoolTimezone(db, claims.schoolId)).date.slice(0, 7);
    if (!isMonth(month)) return ruleError(400, 'not_sent_properly');
    return NextResponse.json(await myMonth(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role }, month), { headers: { 'Cache-Control': 'no-store' } });
  });
}
