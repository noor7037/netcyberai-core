import { NextRequest, NextResponse } from 'next/server';
import { appRoute, ruleError } from '@/lib/frameworks/route';
import { isIsoDate } from '@/lib/time/india';
import { isMonth, localParts, plusDays, PRESENCE_OFFICE, registerMonth, registerOn, schoolTimezone } from '@/lib/staff/presence';

// The office's register (C572). GET ?date=YYYY-MM-DD: one day for everyone on the staff list (a stored day, or the
// state worked out while the day is open: not marked, absent after the cut-off, on leave, or a day the school is
// closed). GET ?month=YYYY-MM: the month, each person's day by day with the counts. The principal and school admin only.
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    if (!PRESENCE_OFFICE.includes(claims.role)) return ruleError(403, 'not_allowed');
    const today = localParts(new Date(), await schoolTimezone(db, claims.schoolId)).date;
    const month = req.nextUrl.searchParams.get('month');
    const headers = { 'Cache-Control': 'no-store' };
    if (month !== null) {
      if (!isMonth(month)) return ruleError(400, 'not_sent_properly');
      return NextResponse.json({ today, ...(await registerMonth(db, claims.schoolId, month)) }, { headers });
    }
    const date = req.nextUrl.searchParams.get('date') ?? today;
    if (!isIsoDate(date) || plusDays(date, 0) !== date || date > today) return ruleError(400, 'not_sent_properly');
    return NextResponse.json({ today, ...(await registerOn(db, claims.schoolId, date)) }, { headers });
  });
}
