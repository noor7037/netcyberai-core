import { NextRequest, NextResponse } from 'next/server';
import { requireAppSession, canWriteMasterData } from '@/lib/auth/require-app-session';
import { withTenantContext } from '@/lib/auth/db';
import { sessionErrorResponse } from '@/lib/auth/session-error-response';
import { validationError } from '@/lib/errors/catalogue';
import { ruleError } from '@/lib/frameworks/route';
import { bringBack } from '@/lib/students/departures';
import { isRollClashViolation, ROLL_RACE_TEXT } from '@/lib/students/roll-clash';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// POST { studentId, classId, rollNo }: a child who left is on the roll again (C700), in this class with this roll number.
// The principal and the school admin only.
export async function POST(req: NextRequest) {
  const guard = await requireAppSession(req);
  if ('error' in guard) return guard.error;
  if (!canWriteMasterData(guard.claims.role)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const body = await req.json().catch(() => null);
  const studentId = typeof body?.studentId === 'string' && UUID.test(body.studentId) ? body.studentId : null;
  const classId = typeof body?.classId === 'string' && UUID.test(body.classId) ? body.classId : null;
  const rollNo = typeof body?.rollNo === 'string' && body.rollNo.length <= 20 ? body.rollNo : null;
  if (!studentId || !classId) return ruleError(400, 'not_sent_properly');
  try {
    const result = await withTenantContext(guard.claims, (client) => bringBack(client, { schoolId: guard.claims.schoolId, userId: guard.claims.sub, role: guard.claims.role }, { studentId, classId, rollNo }));
    if (result.ok) return NextResponse.json({ status: result.status });
    if (result.reason === 'roll_taken') return NextResponse.json({ error: `The child was not brought back: ${result.clash}.` }, { status: 409 });
    if (result.reason === 'unknown_student') return NextResponse.json({ error: 'not found' }, { status: 404 });
    if (result.reason === 'unknown_class') return NextResponse.json(validationError('class_not_in_school'), { status: 400 });
    if (result.reason === 'not_left') return NextResponse.json({ error: 'This child is already on the roll.' }, { status: 409 });
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  } catch (err) {
    if (isRollClashViolation(err)) return NextResponse.json({ error: ROLL_RACE_TEXT }, { status: 409 });
    const resp = sessionErrorResponse(err);
    if (resp) return resp;
    throw err;
  }
}
