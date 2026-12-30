import { NextRequest, NextResponse } from 'next/server';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { appRoute, jsonError, readJson, ruleError } from '@/lib/frameworks/route';
import { classChoices, IMPROVEMENT_MAKERS, IMPROVEMENT_READERS, listGroups, makeGroup } from '@/lib/improvement/groups';
import { indiaDate } from '@/lib/time/india';

// Improvement groups (C668).
//   GET   the groups the person may see, and (for the office) the classes a group can be made for
//   POST  make a group: both tests are written now and never change
export async function GET(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    if (!IMPROVEMENT_READERS.includes(claims.role)) return ruleError(403, 'not_allowed');
    const actor = { schoolId: claims.schoolId, userId: claims.sub, role: claims.role };
    const mayMake = IMPROVEMENT_MAKERS.includes(claims.role);
    return NextResponse.json({ today: indiaDate(), groups: await listGroups(db, actor, indiaDate()), mayMake, classes: mayMake ? await classChoices(db, actor) : [] });
  });
}

export async function POST(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    if (!IMPROVEMENT_MAKERS.includes(claims.role)) return ruleError(403, 'not_allowed');
    const body = await readJson(req);
    const texts = (v: unknown, max: number): string[] | null => (Array.isArray(v) && v.length <= max && v.every((x) => typeof x === 'string') ? (v as string[]) : null);
    const chapterKeys = texts(body?.chapterKeys, 6);
    const studentIds = texts(body?.studentIds, 40);
    if (!isUuid(body?.classId) || typeof body?.subject !== 'string' || !chapterKeys || !studentIds || !studentIds.every(isUuid) || typeof body?.targetPoints !== 'number' || typeof body?.minChildren !== 'number' || typeof body?.startsOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(body.startsOn) || Number.isNaN(Date.parse(body.startsOn)))
      return ruleError(400, 'not_sent_properly');
    const made = await makeGroup(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role }, { classId: body.classId as string, subject: body.subject, chapterKeys, studentIds, startsOn: body.startsOn, targetPoints: body.targetPoints, minChildren: body.minChildren }, indiaDate());
    if (made.ok) return NextResponse.json({ groupId: made.groupId }, { status: 201 });
    return made.reason === 'not_allowed' ? ruleError(403, 'not_allowed') : jsonError(made.reason === 'not_found' ? 404 : 400, 'the group was not made', { code: made.reason });
  });
}
