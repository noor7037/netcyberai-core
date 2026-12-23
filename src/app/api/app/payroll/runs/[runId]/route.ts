import { NextRequest, NextResponse } from 'next/server';
import { appRoute, jsonError } from '@/lib/frameworks/route';
import { actorOf, officeGate } from '@/lib/payroll/route-help';
import { getRun } from '@/lib/payroll/store';

// GET: one month in full for the payroll office (C573): each person's lines and totals, what blocks it, the one-off lines, the
// month's totals per rule, and its history.
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, { params }: { params: { runId: string } }) {
  return appRoute(req, async ({ claims, db }) => {
    const denied = await officeGate(db, claims, false);
    if (denied) return denied;
    const view = await getRun(db, actorOf(claims), params.runId);
    return view ? NextResponse.json(view, { headers: { 'Cache-Control': 'no-store' } }) : jsonError(404, 'not found', { code: 'not_found' });
  });
}
