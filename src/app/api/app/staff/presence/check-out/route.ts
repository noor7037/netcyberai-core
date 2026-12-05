import { NextRequest, NextResponse } from 'next/server';
import { appRoute, jsonError, readJson, ruleError } from '@/lib/frameworks/route';
import { checkOut, parseGeo, type Marked } from '@/lib/staff/presence';

// POST: check out (C572). The body is { geo: { lat, lng, accuracyM, spoofed? } }: the phone's place, sent once at the tap.
// The server measures the distance to the school's point, checks the accuracy and decides; the place itself is never
// stored (only the distance, the accuracy, inside or not, and the time). A refusal is a 403 with the reason and the
// distance; the try is kept as a failed event. A reading marked as a spoofed location is refused and audited (a hint
// only: a browser cannot see that flag).
export const dynamic = 'force-dynamic';

const STATUS: Record<string, number> = { outside: 403, accuracy: 403, spoofed: 403, not_staff: 403, not_active: 409, no_consent: 409, on_leave: 409, already_in: 409, already_done: 409, not_in: 409, office_recorded: 409 };

export async function POST(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    const b = await readJson(req);
    const geo = parseGeo(b?.geo);
    if (!geo) return ruleError(400, 'not_sent_properly');
    const done: Marked = await checkOut(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role }, geo);
    if (done.ok) return NextResponse.json({ ok: true, status: done.status, at: done.at, distanceM: done.distanceM, accuracyM: done.accuracyM, overridden: done.overridden });
    return jsonError(STATUS[done.reason] ?? 409, 'that was not done', { code: done.reason, distanceM: done.distanceM, accuracyM: done.accuracyM, radiusM: done.radiusM });
  });
}
