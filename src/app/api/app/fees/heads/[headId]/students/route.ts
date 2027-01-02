import { NextRequest, NextResponse } from 'next/server';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { appRoute, jsonError, readJson, ruleError } from '@/lib/frameworks/route';
import { setHeadStudents, studentsOnHead } from '@/lib/fees/head-students';
import { FINANCE } from '@/lib/fees/structures';

// Who uses an optional fee head (C696).
//   GET  ?classId=  the children of a class, and who is on the head
//   POST the ticked children of one class, from a month ("2026-07")
export async function GET(req: NextRequest, { params }: { params: { headId: string } }) {
  return appRoute(req, async ({ claims, db }) => {
    if (!FINANCE.includes(claims.role)) return ruleError(403, 'not_allowed');
    const classId = req.nextUrl.searchParams.get('classId');
    if (!isUuid(params.headId) || !isUuid(classId)) return ruleError(400, 'not_sent_properly');
    return NextResponse.json({ students: await studentsOnHead(db, claims.schoolId, params.headId, classId as string) });
  });
}

export async function POST(req: NextRequest, { params }: { params: { headId: string } }) {
  return appRoute(req, async ({ claims, db }) => {
    const body = await readJson(req);
    const ids = body?.studentIds;
    if (!isUuid(params.headId) || !isUuid(body?.classId) || typeof body?.fromMonth !== 'string' || !Array.isArray(ids) || ids.length > 500 || !ids.every((id) => isUuid(id))) return ruleError(400, 'not_sent_properly');
    const result = await setHeadStudents(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role }, { headId: params.headId, classId: body.classId as string, studentIds: ids as string[], fromMonth: body.fromMonth });
    if (result.ok) return NextResponse.json(result);
    if (result.reason === 'not_allowed') return ruleError(403, 'not_allowed');
    return jsonError(400, 'who uses this fee was not saved', { code: result.reason });
  });
}
