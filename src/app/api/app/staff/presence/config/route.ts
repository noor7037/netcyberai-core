import { NextRequest, NextResponse } from 'next/server';
import { appRoute, jsonError, readJson, ruleError } from '@/lib/frameworks/route';
import { loadConfig, localParts, PRESENCE_MODES, PRESENCE_OFFICE, saveConfig, schoolTimezone, type PresenceMode } from '@/lib/staff/presence';

// The school's staff presence switch (C572). GET: every staff role reads whether it is live and the radius; the
// school's point is read by the office only. PUT { lat?, lng?, radiusM?, enabled?, loginGate? }: the principal or
// school admin chooses the mode (C578: 'location' or 'register'), pins the school's point (from the device's location, then adjusted), sets the radius (20 to 1000
// metres, 100 by default) and turns it on. It cannot be on without a point. The sign-in gate is off by default.
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    const cfg = await loadConfig(db, claims.schoolId);
    const office = PRESENCE_OFFICE.includes(claims.role);
    return NextResponse.json({ enabled: cfg.enabled, mode: cfg.mode, loginGate: cfg.loginGate, pinned: cfg.pinned, radiusM: cfg.radiusM, office, point: office ? cfg.point : null, trackingFrom: cfg.trackingFrom }, { headers: { 'Cache-Control': 'no-store' } });
  });
}

export async function PUT(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    const b = await readJson(req);
    const has = (k: string) => b !== null && b[k] !== undefined;
    const numberOk = (k: string) => !has(k) || (typeof b![k] === 'number' && Number.isFinite(b![k] as number));
    const boolOk = (k: string) => !has(k) || typeof b![k] === 'boolean';
    if (!b || !numberOk('lat') || !numberOk('lng') || !numberOk('radiusM') || !boolOk('enabled') || !boolOk('loginGate') || (has('mode') && !PRESENCE_MODES.includes(b!.mode as never)) || has('lat') !== has('lng')) return ruleError(400, 'not_sent_properly');
    const today = localParts(new Date(), await schoolTimezone(db, claims.schoolId)).date;
    const done = await saveConfig(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role }, {
      ...(has('lat') ? { lat: b.lat as number, lng: b.lng as number } : {}), ...(has('radiusM') ? { radiusM: b.radiusM as number } : {}),
      ...(has('enabled') ? { enabled: b.enabled as boolean } : {}), ...(has('loginGate') ? { loginGate: b.loginGate as boolean } : {}), ...(has('mode') ? { mode: b.mode as PresenceMode } : {}),
    }, today);
    if (done.ok) return NextResponse.json({ ok: true });
    return done.reason === 'not_allowed' ? ruleError(403, 'not_allowed') : jsonError(400, 'that was not saved', { code: done.reason });
  });
}
