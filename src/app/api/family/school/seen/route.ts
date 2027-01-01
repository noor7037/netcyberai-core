import { NextRequest, NextResponse } from 'next/server';
import { familyRun, jsonBody, requireParentPhone } from '@/lib/family/request';
import { markSchoolSeen, NEWS_KINDS } from '@/lib/family/school';

// The parent has looked at a connected school's part (C338): what was new is now seen. Body: { linkId, kinds? }: the
// kinds the screen showed (homework, notices, results); all of them when left out.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: NextRequest) {
  const g = await requireParentPhone(req);
  if (g.error) return g.error;
  const body = await jsonBody(req);
  if (typeof body.linkId !== 'string' || !UUID.test(body.linkId)) return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  const linkId = body.linkId;
  const asked = body.kinds;
  if (asked !== undefined && !Array.isArray(asked)) return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  const kinds = Array.isArray(asked) ? NEWS_KINDS.filter((k) => asked.includes(k)) : NEWS_KINDS;
  if (kinds.length === 0) return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  return familyRun(g.session, async (db) => ((await markSchoolSeen(db, g.session.accountId, linkId, kinds)) ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'not_found' }, { status: 404 })));
}
