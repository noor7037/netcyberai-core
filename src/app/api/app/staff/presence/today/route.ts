import { NextRequest, NextResponse } from 'next/server';
import { appRoute } from '@/lib/frameworks/route';
import { todayFor } from '@/lib/staff/presence';

// The person's own state for today (C572): off, needs the notice, on leave, not in, in, or done. Reading it marks
// nothing: only a tap on the Attendance button does.
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    const view = await todayFor(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role });
    return NextResponse.json(view, { headers: { 'Cache-Control': 'no-store' } });
  });
}
