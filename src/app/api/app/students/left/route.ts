import { NextRequest, NextResponse } from 'next/server';
import { requireAppSession, canWriteMasterData } from '@/lib/auth/require-app-session';
import { withTenantContext } from '@/lib/auth/db';
import { sessionErrorResponse } from '@/lib/auth/session-error-response';
import { ruleError } from '@/lib/frameworks/route';
import { leavingPreview, markLeft, MARK_LEFT_MAX } from '@/lib/students/departures';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// GET ?studentIds=a,b: for each child, whether they are still on the roll, what is still owed for them, and the day and
// reason they left (C700). The principal and the school admin only.
export async function GET(req: NextRequest) {
  const guard = await requireAppSession(req);
  if ('error' in guard) return guard.error;
  if (!canWriteMasterData(guard.claims.role)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const ids = (req.nextUrl.searchParams.get('studentIds') ?? '').split(',').filter((id) => UUID.test(id));
  if (ids.length === 0 || ids.length > MARK_LEFT_MAX) return ruleError(400, 'not_sent_properly');
  try {
    const children = await withTenantContext(guard.claims, (client) => leavingPreview(client, guard.claims.schoolId, ids));
    return NextResponse.json({ children });
  } catch (err) {
    const resp = sessionErrorResponse(err);
    if (resp) return resp;
    throw err;
  }
}

// POST { studentIds (1 to 100), leftOn, reason }: mark children as left (C700). The principal and the school admin only.
export async function POST(req: NextRequest) {
  const guard = await requireAppSession(req);
  if ('error' in guard) return guard.error;
  if (!canWriteMasterData(guard.claims.role)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const body = await req.json().catch(() => null);
  const studentIds: unknown = body?.studentIds;
  if (!Array.isArray(studentIds) || !studentIds.every((id) => typeof id === 'string' && UUID.test(id)) || typeof body.leftOn !== 'string' || typeof body.reason !== 'string') return ruleError(400, 'not_sent_properly');
  try {
    const result = await withTenantContext(guard.claims, (client) => markLeft(client, { schoolId: guard.claims.schoolId, userId: guard.claims.sub, role: guard.claims.role }, { studentIds, leftOn: body.leftOn, reason: body.reason }));
    if (result.ok) return NextResponse.json({ left: result.left.length, already: result.already.length });
    if (result.reason === 'unknown_student') return NextResponse.json({ error: 'not found' }, { status: 404 });
    if (result.reason === 'future') return NextResponse.json({ error: 'The last day cannot be after today.', reason: 'future' }, { status: 400 });
    if (result.reason === 'before_joined') return NextResponse.json({ error: 'The last day cannot be before the day the child joined.', reason: 'before_joined' }, { status: 400 });
    return ruleError(400, 'not_sent_properly');
  } catch (err) {
    const resp = sessionErrorResponse(err);
    if (resp) return resp;
    throw err;
  }
}
