import { NextRequest, NextResponse } from 'next/server';
import { darkRefusal, listSuggestions } from '@/lib/career/career';
import { checkModuleAccess } from '@/lib/frameworks/entitlements';
import { accessDenied, appRoute } from '@/lib/frameworks/route';

// Career Graph scaffold (C574). GET the suggestions this person may read: the office, every one; the database lets a
// teacher see only an approved one of a child in their own classes. 409 blocked_pending_decision while career.enabled is false.
export async function GET(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    const access = await checkModuleAccess(db, claims, 'career', { write: false });
    if (!access.ok) return accessDenied(access);
    const blocked = await darkRefusal(db);
    if (blocked) return blocked;
    return NextResponse.json({ suggestions: await listSuggestions(db) }, { headers: { 'Cache-Control': 'no-store' } });
  });
}
