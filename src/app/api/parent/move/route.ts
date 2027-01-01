import { NextRequest, NextResponse } from 'next/server';
import { withTenantContext } from '@/lib/auth/db';
import { canAccessFamily } from '@/lib/auth/guards';
import { requireSession } from '@/lib/auth/require-session';
import { sessionErrorResponse } from '@/lib/auth/session-error-response';
import { hashConnectCode, makeConnectCode, normalizeConnectCode } from '@/lib/school-link';

// An old parent login moves itself to TopperRoot (C689): the connect code the school's office would make, for this
// login's own guardian record only, good for one day and one use. The page opens /family/join with it at once. The old
// login goes on working until the family has connected (retire_moved_parent_login).
export async function POST(req: NextRequest) {
  const claims = await requireSession(req);
  if (!claims || !canAccessFamily(claims)) return NextResponse.json({ error: 'not authenticated' }, { status: 401 });
  const code = makeConnectCode();
  try {
    const made = await withTenantContext(claims, async (db) => (await db.query(`select public.parent_own_connect_code($1) as made`, [hashConnectCode(normalizeConnectCode(code) as string)])).rows[0]?.made === true);
    if (!made) return NextResponse.json({ error: 'not_found' }, { status: 404 });
    return NextResponse.json({ code }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    const resp = sessionErrorResponse(err);
    if (resp) return resp;
    throw err;
  }
}
