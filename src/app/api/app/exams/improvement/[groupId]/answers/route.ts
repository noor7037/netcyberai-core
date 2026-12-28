import { NextRequest, NextResponse } from 'next/server';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { appRoute, jsonError, readJson, ruleError } from '@/lib/frameworks/route';
import { IMPROVEMENT_READERS, saveAnswers } from '@/lib/improvement/groups';
import { indiaDate } from '@/lib/time/india';

// PUT one child's answers for one test of an improvement group (C668): the option marked for each question, -1 for blank.
// The server counts what is right; no score is accepted.
export async function PUT(req: NextRequest, { params }: { params: { groupId: string } }) {
  return appRoute(req, async ({ claims, db }) => {
    if (!IMPROVEMENT_READERS.includes(claims.role)) return ruleError(403, 'not_allowed');
    const body = await readJson(req);
    const test = body?.test === 'start' || body?.test === 'end' ? body.test : null;
    if (!isUuid(params.groupId) || !isUuid(body?.studentId) || !test || !Array.isArray(body?.answers) || body.answers.length > 30 || !body.answers.every((a: unknown) => typeof a === 'number')) return ruleError(400, 'not_sent_properly');
    const saved = await saveAnswers(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role }, { groupId: params.groupId, studentId: body.studentId as string, test, answers: body.answers as number[] }, indiaDate());
    if (saved.ok) return NextResponse.json({ right: saved.right });
    return saved.reason === 'not_allowed' ? ruleError(403, 'not_allowed') : jsonError(saved.reason === 'not_found' ? 404 : saved.reason === 'answers' ? 400 : 409, 'the answers were not saved', { code: saved.reason });
  });
}
