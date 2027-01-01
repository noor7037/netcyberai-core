import { familyClaims } from '@/lib/family/db';
import { NextRequest, NextResponse } from 'next/server';
import { familyRead, requireParentPhone } from '@/lib/family/request';
import { activeLinks, schoolPtmFor } from '@/lib/family/school';

// The parent-teacher meetings a school child's class holds (W20-E, H5). GET ?linkId&studentId. On the parent's phone,
// without the PIN (C685), for one of the account's own open links; read as that link's guardian, so the school's parent
// rules decide (the guardian's own child, an invited meeting, the teachers they may meet, taken times without names).
export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(req: NextRequest) {
  const g = await requireParentPhone(req);
  if (g.error) return g.error;
  const linkId = req.nextUrl.searchParams.get('linkId') ?? '';
  const studentId = req.nextUrl.searchParams.get('studentId') ?? '';
  if (!UUID.test(linkId) || !UUID.test(studentId)) return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  const links = await familyRead(g.session, (db) => activeLinks(db, g.session.accountId));
  if (!links) return NextResponse.json({ error: 'not_signed_in' }, { status: 401 });
  if (!links.some((l) => l.linkId === linkId)) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  const meetings = await schoolPtmFor(familyClaims(g.session), linkId, studentId);
  if (!meetings) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  return NextResponse.json({ meetings }, { headers: { 'Cache-Control': 'no-store' } });
}
