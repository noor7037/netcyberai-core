import { NextRequest, NextResponse } from 'next/server';
import { familyClaims } from '@/lib/family/db';
import { familyRead, jsonBody, requireParentPhone } from '@/lib/family/request';
import { activeLinks, takeBackSchoolLeave, tellSchoolLeave } from '@/lib/family/school';
import { LEAVE_REASONS, type LeaveReason } from '@/lib/contracts/school-link';
import { isIsoDate } from '@/lib/time/india';

// The parent tells the school their child is on leave (C689), without the PIN: { linkId, studentId, from, to, reason },
// or takes a note back with DELETE { linkId, leaveId }. The database decides: own child, days from today, one note a day.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uuid = (v: unknown) => (typeof v === 'string' && UUID.test(v) ? v : null);

export async function POST(req: NextRequest) {
  const g = await requireParentPhone(req);
  if (g.error) return g.error;
  const body = await jsonBody(req);
  const linkId = uuid(body.linkId);
  const studentId = uuid(body.studentId);
  if (!linkId || !studentId || !isIsoDate(body.from) || !isIsoDate(body.to) || !LEAVE_REASONS.includes(body.reason as LeaveReason)) return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  const links = await familyRead(g.session, (db) => activeLinks(db, g.session.accountId));
  if (!links) return NextResponse.json({ error: 'not_signed_in' }, { status: 401 });
  if (!links.some((l) => l.linkId === linkId)) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  const r = await tellSchoolLeave(familyClaims(g.session), linkId, { studentId, from: body.from, to: body.to, reason: body.reason as LeaveReason });
  return r === 'recorded' ? NextResponse.json({ ok: true }) : NextResponse.json({ error: r }, { status: r === 'not_found' ? 404 : r === 'bad_days' ? 400 : 409 });
}

export async function DELETE(req: NextRequest) {
  const g = await requireParentPhone(req);
  if (g.error) return g.error;
  const body = await jsonBody(req);
  const linkId = uuid(body.linkId);
  const leaveId = uuid(body.leaveId);
  if (!linkId || !leaveId) return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  const links = await familyRead(g.session, (db) => activeLinks(db, g.session.accountId));
  if (!links) return NextResponse.json({ error: 'not_signed_in' }, { status: 401 });
  if (!links.some((l) => l.linkId === linkId)) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  const r = await takeBackSchoolLeave(familyClaims(g.session), linkId, leaveId);
  return r === 'withdrawn' ? NextResponse.json({ ok: true }) : NextResponse.json({ error: r }, { status: 404 });
}
