import { NextRequest, NextResponse } from 'next/server';
import { appRoute, readJson, ruleError } from '@/lib/frameworks/route';
import { actorOf, officeGate, refused } from '@/lib/payroll/route-help';
import { saveSettings } from '@/lib/payroll/store';

// POST { lopBasis: 'calendar_days' | 'working_days' } (C573): what a day of loss of pay is a share of.
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    const denied = await officeGate(db, claims, true);
    if (denied) return denied;
    const b = await readJson(req);
    if (!b || typeof b.lopBasis !== 'string') return ruleError(400, 'not_sent_properly');
    const done = await saveSettings(db, actorOf(claims), { lopBasis: b.lopBasis });
    return done.ok ? NextResponse.json({ ok: true }) : refused(done.reason);
  });
}
