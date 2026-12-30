import { NextRequest, NextResponse } from 'next/server';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { appRoute, jsonError, readJson, ruleError } from '@/lib/frameworks/route';
import { IMPROVEMENT_MAKERS, IMPROVEMENT_READERS, readGroup, stopGroup } from '@/lib/improvement/groups';
import { readWeeks } from '@/lib/improvement/weeks';
import { indiaDate } from '@/lib/time/india';

// One improvement group (C668).
//   GET    the children, their two results, the papers that are open (never the answers), and each week so far (C669)
//   PATCH  {stop: true}: the office stops it; what was recorded stays
type Ctx = { params: { groupId: string } };

export async function GET(req: NextRequest, { params }: Ctx) {
  return appRoute(req, async ({ claims, db }) => {
    if (!IMPROVEMENT_READERS.includes(claims.role)) return ruleError(403, 'not_allowed');
    const actor = { schoolId: claims.schoolId, userId: claims.sub, role: claims.role };
    const group = isUuid(params.groupId) ? await readGroup(db, actor, params.groupId, indiaDate()) : null;
    return group ? NextResponse.json({ group, weeks: await readWeeks(db, actor, group.groupId, indiaDate()) }) : jsonError(404, 'the group was not found', { code: 'not_found' });
  });
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  return appRoute(req, async ({ claims, db }) => {
    if (!IMPROVEMENT_MAKERS.includes(claims.role)) return ruleError(403, 'not_allowed');
    const body = await readJson(req);
    if (body?.stop !== true) return ruleError(400, 'not_sent_properly');
    const done = isUuid(params.groupId) && (await stopGroup(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role }, params.groupId, indiaDate()));
    return done ? NextResponse.json({ ok: true }) : jsonError(404, 'the group was not found', { code: 'not_found' });
  });
}
