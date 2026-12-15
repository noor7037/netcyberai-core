import { NextRequest, NextResponse } from 'next/server';
import { requireSession } from '@/lib/auth/require-session';
import { ownEveningSummary, setOwnEveningSummary } from '@/lib/auth/db';
import { validationError } from '@/lib/errors/catalogue';

// The signed-in person's own switch for the evening summary email (C626). It lives on their own account (users.evening_summary_email).
// Only the principal receives the email; the switch is theirs alone. During an impersonation nothing is changed.

export async function GET(req: NextRequest) {
  const claims = await requireSession(req);
  if (!claims) return NextResponse.json({ error: 'session_expired' }, { status: 401 });
  return NextResponse.json({ on: await ownEveningSummary(claims.sub) }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(req: NextRequest) {
  const claims = await requireSession(req);
  if (!claims) return NextResponse.json({ error: 'session_expired' }, { status: 401 });
  if (claims.role !== 'principal') return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const body = await req.json().catch(() => null);
  if (typeof body?.on !== 'boolean') return NextResponse.json(validationError('choose_one', { field: 'on' }), { status: 400 });
  if (!claims.impersonation) {
    try {
      await setOwnEveningSummary(claims.sub, body.on);
    } catch (err) {
      console.error('[summary] could not save the switch', err instanceof Error ? err.name : 'error');
      return NextResponse.json(validationError('not_saved'), { status: 503 });
    }
  }
  return NextResponse.json({ status: 'saved', on: body.on }, { headers: { 'Cache-Control': 'no-store' } });
}
