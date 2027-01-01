import { NextRequest, NextResponse } from 'next/server';
import { todayLessons } from '@/lib/academics/today-class';
import { isModuleEnabled } from '@/lib/contracts/entitlements';
import { loadEntitlements } from '@/lib/frameworks/entitlements';
import { appRoute, ruleError } from '@/lib/frameworks/route';
import { nextSchoolDayFor } from '@/lib/homework/due';
import { indiaDate } from '@/lib/time/india';

// GET: the signed-in teacher's own lessons of today, each with what was taught, the homework given today and the day's
// message to parents (C686). `parts` says which of the last two the school has switched on; `dueDate` is the next day the
// school is open, for the homework's due date. Read only: each part is saved by its own route.
export async function GET(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    if (claims.role !== 'teacher') return ruleError(403, 'not_allowed');
    const entitlements = await loadEntitlements(db, claims.schoolId);
    const parts = { homework: isModuleEnabled(entitlements, 'homework'), message: isModuleEnabled(entitlements, 'pulse') };
    const date = indiaDate();
    const lessons = await todayLessons(db, { schoolId: claims.schoolId, userId: claims.sub }, date, parts);
    return NextResponse.json({ date, dueDate: await nextSchoolDayFor(db, claims.schoolId, date), parts, lessons }, { headers: { 'Cache-Control': 'no-store' } });
  });
}
