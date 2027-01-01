import { NextRequest, NextResponse } from 'next/server';
import { familyClaims } from '@/lib/family/db';
import { familyRead, requireParentPhone } from '@/lib/family/request';
import { activeLinks, toldSchool } from '@/lib/family/school';

// What the parent has told the school about one child (C689): leave not over yet, and complaints with the school's
// answer. On the parent's phone, without the PIN. ?linkId= and ?studentId=. A part the school has off is null.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uuid = (v: unknown) => (typeof v === 'string' && UUID.test(v) ? v : null);

export async function GET(req: NextRequest) {
  const g = await requireParentPhone(req);
  if (g.error) return g.error;
  const linkId = uuid(req.nextUrl.searchParams.get('linkId'));
  const studentId = uuid(req.nextUrl.searchParams.get('studentId'));
  if (!linkId || !studentId) return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  const links = await familyRead(g.session, (db) => activeLinks(db, g.session.accountId));
  if (!links) return NextResponse.json({ error: 'not_signed_in' }, { status: 401 });
  if (!links.some((l) => l.linkId === linkId)) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  const told = await toldSchool(familyClaims(g.session), linkId, studentId);
  return told === 'not_found' ? NextResponse.json({ error: 'not_found' }, { status: 404 }) : NextResponse.json(told);
}
