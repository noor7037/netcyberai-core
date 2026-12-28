import { NextRequest, NextResponse } from 'next/server';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { appRoute, jsonError, ruleError } from '@/lib/frameworks/route';
import { groupOptions, IMPROVEMENT_MAKERS } from '@/lib/improvement/groups';

// GET ?classId=: the subjects, chapters and children an improvement group (C668) can be made of, for the office.
export async function GET(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    if (!IMPROVEMENT_MAKERS.includes(claims.role)) return ruleError(403, 'not_allowed');
    const classId = req.nextUrl.searchParams.get('classId');
    if (!isUuid(classId)) return ruleError(400, 'not_sent_properly');
    const options = await groupOptions(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role }, classId as string);
    return options ? NextResponse.json(options) : jsonError(404, 'the class was not found', { code: 'not_found' });
  });
}
