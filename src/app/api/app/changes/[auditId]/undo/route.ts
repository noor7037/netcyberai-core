import { NextRequest, NextResponse } from 'next/server';
import { requireAppSession } from '@/lib/auth/require-app-session';
import { sessionErrorResponse } from '@/lib/auth/session-error-response';
import { prepareUndo } from '@/lib/agent/changes';
import { authFrom } from '@/lib/agent/requests';

// POST: prepares the reverse of one recorded change as a change request to preview and make live. Nothing changes
// until the person goes live with it. Not reversible without the assistant, or changed since: said, nothing saved.
export const maxDuration = 60;
export async function POST(req: NextRequest, { params }: { params: { auditId: string } }) {
  const guard = await requireAppSession(req);
  if ('error' in guard) return guard.error;
  try {
    const done = await prepareUndo(guard.claims, authFrom(req), { auditId: params.auditId });
    return done.ok ? NextResponse.json({ request: done.view }) : NextResponse.json({ error: done.error }, { status: done.status });
  } catch (err) {
    const resp = sessionErrorResponse(err);
    if (resp) return resp;
    throw err;
  }
}
