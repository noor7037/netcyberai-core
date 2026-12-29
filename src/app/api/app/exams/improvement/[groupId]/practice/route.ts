import { NextRequest, NextResponse } from 'next/server';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { appRoute, jsonError, ruleError } from '@/lib/frameworks/route';
import { IMPROVEMENT_READERS, practiceFor } from '@/lib/improvement/groups';

// GET ?chapter=<key>: the written practice of one of the group's chapters, with its model answers (C670). Nothing is saved.
export async function GET(req: NextRequest, { params }: { params: { groupId: string } }) {
  return appRoute(req, async ({ claims, db }) => {
    if (!IMPROVEMENT_READERS.includes(claims.role)) return ruleError(403, 'not_allowed');
    const chapter = req.nextUrl.searchParams.get('chapter') ?? '';
    const questions = isUuid(params.groupId) ? await practiceFor(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role }, params.groupId, chapter) : null;
    return questions ? NextResponse.json({ questions }) : jsonError(404, 'the group was not found', { code: 'not_found' });
  });
}
