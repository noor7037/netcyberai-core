import { NextRequest, NextResponse } from 'next/server';
import { familyClaims } from '@/lib/family/db';
import { familyRead, jsonBody, requireParentPhone } from '@/lib/family/request';
import { activeLinks, raiseSchoolComplaint } from '@/lib/family/school';
import { COMPLAINT_MAX } from '@/lib/contracts/school-link';

// The parent raises a complaint about one child's school life (C689), without the PIN: { linkId, studentId, text }. It
// goes to the school's principal with a time to answer by. At most three stay open at once (too_many).
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uuid = (v: unknown) => (typeof v === 'string' && UUID.test(v) ? v : null);

export async function POST(req: NextRequest) {
  const g = await requireParentPhone(req);
  if (g.error) return g.error;
  const body = await jsonBody(req);
  const linkId = uuid(body.linkId);
  const studentId = uuid(body.studentId);
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if (!linkId || !studentId || !text || text.length > COMPLAINT_MAX) return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  const links = await familyRead(g.session, (db) => activeLinks(db, g.session.accountId));
  if (!links) return NextResponse.json({ error: 'not_signed_in' }, { status: 401 });
  if (!links.some((l) => l.linkId === linkId)) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  const r = await raiseSchoolComplaint(familyClaims(g.session), linkId, { studentId, text });
  return r === 'recorded' ? NextResponse.json({ ok: true }) : NextResponse.json({ error: r }, { status: r === 'not_found' ? 404 : r === 'words' ? 400 : 409 });
}
