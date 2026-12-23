import { NextRequest, NextResponse } from 'next/server';
import { checkModuleAccess } from '@/lib/frameworks/entitlements';
import { accessDenied, appRoute, jsonError, readJson } from '@/lib/frameworks/route';
import { parseInput, runTwin } from '@/lib/twin';

// Digital Twin v1 (C571). POST asks one what-if: { kind, ...inputs }. The answer is worked out from the school's own
// records as a range with its assumptions and data window, kept in twin_runs, and audited (twin.run). The principal
// and the school admin only. No language model is called.
export async function POST(req: NextRequest) {
  const body = await readJson(req);
  return appRoute(req, async ({ claims, db }) => {
    const access = await checkModuleAccess(db, claims, 'twin', { write: true });
    if (!access.ok) return accessDenied(access);
    const parsed = parseInput(body?.kind, body);
    if (!parsed.ok) return jsonError(400, 'check the question and ask again', { code: 'twin_input', field: parsed.field });
    const run = await runTwin(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role }, parsed.input);
    return NextResponse.json({ run }, { status: 201 });
  });
}
