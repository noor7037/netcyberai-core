import { NextRequest, NextResponse } from 'next/server';
import { checkModuleAccess } from '@/lib/frameworks/entitlements';
import { accessDenied, appRoute } from '@/lib/frameworks/route';
import { recentRuns, twinOptions } from '@/lib/twin';

// Digital Twin v1 (C571). GET the last twenty questions this school asked, newest first, each with its range,
// assumptions and data window, and the names the question forms offer (fee heads, classes, subjects). The principal
// and the school admin only.
export async function GET(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    const access = await checkModuleAccess(db, claims, 'twin');
    if (!access.ok) return accessDenied(access);
    const who = { schoolId: claims.schoolId, userId: claims.sub, role: claims.role };
    return NextResponse.json({ runs: await recentRuns(db, who), options: await twinOptions(db, who) }, { headers: { 'Cache-Control': 'no-store' } });
  });
}
