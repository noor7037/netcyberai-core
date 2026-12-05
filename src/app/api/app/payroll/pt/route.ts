import { NextRequest, NextResponse } from 'next/server';
import { appRoute, readJson, ruleError } from '@/lib/frameworks/route';
import { officeGate, refused } from '@/lib/payroll/route-help';
import { addPtTable } from '@/lib/payroll/store';

// POST { state, effectiveFrom, source, slabs: [{ fromMinor, toMinor | null, amountMinor }] } (C573): the school's own professional
// tax table for a state, with the Act or schedule it is read from. It never overwrites an earlier table: it applies from its date.
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    const denied = await officeGate(db, claims, true);
    if (denied) return denied;
    const b = await readJson(req);
    if (!b || typeof b.state !== 'string' || typeof b.effectiveFrom !== 'string' || typeof b.source !== 'string' || !Array.isArray(b.slabs)) return ruleError(400, 'not_sent_properly');
    const slabs = (b.slabs as Record<string, unknown>[]).map((s) => ({ fromMinor: s?.fromMinor as number, toMinor: (s?.toMinor ?? null) as number | null, amountMinor: s?.amountMinor as number }));
    const done = await addPtTable(db, { userId: claims.sub, schoolId: claims.schoolId, role: claims.role }, { state: b.state, effectiveFrom: b.effectiveFrom, source: b.source, slabs });
    return done.ok ? NextResponse.json({ ok: true }, { status: 201 }) : refused(done.reason);
  });
}
