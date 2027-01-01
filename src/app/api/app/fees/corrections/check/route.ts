import { NextRequest, NextResponse } from 'next/server';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { appRoute, jsonError, ruleError } from '@/lib/frameworks/route';
import { checkMonthAgain } from '@/lib/fees/corrections';

// GET ?classId=&sessionId=&month=YYYY-MM: a raised month beside today's rules; only what differs (C695). It changes nothing.
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

export async function GET(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    const q = req.nextUrl.searchParams;
    const classId = q.get('classId');
    const sessionId = q.get('sessionId');
    const month = q.get('month') ?? '';
    if (!isUuid(classId) || !isUuid(sessionId) || !MONTH.test(month)) return ruleError(400, 'not_sent_properly');
    const result = await checkMonthAgain(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role }, { classId, sessionId, month });
    if (result.ok) return NextResponse.json({ differences: result.differences, leftAlone: result.leftAlone, missing: result.missing });
    if (result.reason === 'not_allowed') return ruleError(403, 'not_allowed');
    return jsonError(400, 'the month was not checked', { code: result.reason });
  });
}
