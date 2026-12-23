import { NextRequest, NextResponse } from 'next/server';
import { jsonBody, requireParent } from '@/lib/family/request';
import { disconnectFamily, familyGrants } from '@/lib/mcp/family-oauth';

// The parent's connected assistants (docs/51 §8): the list and a one-tap disconnect, behind the parent PIN. Only the
// account's own grants; disconnecting ends the grant at once (the next call is refused).
export const dynamic = 'force-dynamic';
const NO_STORE = { 'Cache-Control': 'no-store' };

export async function GET(req: NextRequest) {
  const g = await requireParent(req);
  if (g.error) return g.error;
  return NextResponse.json({ grants: await familyGrants(g.session.accountId) }, { headers: NO_STORE });
}

export async function POST(req: NextRequest) {
  const g = await requireParent(req);
  if (g.error) return g.error;
  const body = await jsonBody(req);
  if (body.action !== 'disconnect' || typeof body.grantId !== 'string') return NextResponse.json({ error: 'bad_request' }, { status: 400, headers: NO_STORE });
  if (!(await disconnectFamily(body.grantId, g.session.accountId))) return NextResponse.json({ error: 'not_found' }, { status: 404, headers: NO_STORE });
  return NextResponse.json({ grants: await familyGrants(g.session.accountId) }, { headers: NO_STORE });
}
