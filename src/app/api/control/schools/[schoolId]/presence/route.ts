import { NextRequest, NextResponse } from 'next/server';
import { withPlatformService } from '@/lib/auth/db';
import { requireSuperAdmin } from '@/lib/auth/require-super-admin';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { loadConfig, localParts, saveConfig, schoolTimezone } from '@/lib/staff/presence';

// One school's staff presence point, radius and switch, for NetCyberAI staff (C572): the same row the principal edits on
// the Staff presence screen, kept by the platform role (the audit row says so). GET reads it; POST { lat?, lng?,
// radiusM?, enabled?, loginGate? } changes it. It is the SCHOOL'S place, never a person's. A switch needs a point.
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, { params }: { params: { schoolId: string } }) {
  const guard = await requireSuperAdmin(req);
  if ('error' in guard) return guard.error;
  if (!isUuid(params.schoolId)) return NextResponse.json({ error: 'not sent properly' }, { status: 400 });
  const cfg = await withPlatformService((db) => loadConfig(db, params.schoolId));
  return NextResponse.json(cfg, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(req: NextRequest, { params }: { params: { schoolId: string } }) {
  const guard = await requireSuperAdmin(req);
  if ('error' in guard) return guard.error;
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const num = (k: string) => b?.[k] === undefined || (typeof b[k] === 'number' && Number.isFinite(b[k] as number));
  const bool = (k: string) => b?.[k] === undefined || typeof b[k] === 'boolean';
  if (!b || !isUuid(params.schoolId) || !num('lat') || !num('lng') || !num('radiusM') || !bool('enabled') || !bool('loginGate') || (b.lat === undefined) !== (b.lng === undefined)) {
    return NextResponse.json({ error: 'not sent properly' }, { status: 400 });
  }
  const done = await withPlatformService(async (db) => {
    const today = localParts(new Date(), await schoolTimezone(db, params.schoolId)).date;
    return saveConfig(db, { schoolId: params.schoolId, userId: guard.claims.sub, role: 'platform' }, {
      ...(b.lat !== undefined ? { lat: b.lat as number, lng: b.lng as number } : {}), ...(b.radiusM !== undefined ? { radiusM: b.radiusM as number } : {}),
      ...(b.enabled !== undefined ? { enabled: b.enabled as boolean } : {}), ...(b.loginGate !== undefined ? { loginGate: b.loginGate as boolean } : {}),
    }, today);
  });
  return done.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'the point was not changed', code: done.reason }, { status: 400 });
}
