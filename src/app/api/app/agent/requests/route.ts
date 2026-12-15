import { NextRequest, NextResponse } from 'next/server';
import { requireAppSession } from '@/lib/auth/require-app-session';
import { sessionErrorResponse } from '@/lib/auth/session-error-response';
import { listRequests } from '@/lib/agent/requests';

// The school's change requests this person may see (C546): their own, or every one for the principal and the office.
// ?waiting=1 (C623): only how many wait for this person to check and make live, for the notice in the app's top bar.
export async function GET(req: NextRequest) {
  const guard = await requireAppSession(req);
  if ('error' in guard) return guard.error;
  try {
    const requests = await listRequests(guard.claims);
    if (req.nextUrl.searchParams.get('waiting') === '1') return NextResponse.json({ waiting: requests.filter((r) => r.mayGoLive).length }, { headers: { 'Cache-Control': 'no-store' } });
    return NextResponse.json({ requests });
  } catch (err) {
    const resp = sessionErrorResponse(err);
    if (resp) return resp;
    throw err;
  }
}
