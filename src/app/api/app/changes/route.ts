import { NextRequest, NextResponse } from 'next/server';
import { requireAppSession } from '@/lib/auth/require-app-session';
import { sessionErrorResponse } from '@/lib/auth/session-error-response';
import { listChanges } from '@/lib/agent/changes';

// GET ?targetType=&targetId=: the last 20 recorded changes, newest first. Without a filter: the school's for the
// principal and the school admin, a person's own for anyone else. With one: that record's changes, by the same rule.
// Read as the person, under the school's row level security.
const TYPES = new Set(['students', 'classes', 'timetable_entries', 'school_settings', 'schools']);
export async function GET(req: NextRequest) {
  const guard = await requireAppSession(req);
  if ('error' in guard) return guard.error;
  const targetType = req.nextUrl.searchParams.get('targetType') ?? '';
  const targetId = req.nextUrl.searchParams.get('targetId') ?? '';
  if ((targetType || targetId) && (!TYPES.has(targetType) || !/^[A-Za-z0-9_-]{1,80}$/.test(targetId))) return NextResponse.json({ error: 'not found' }, { status: 404 });
  try {
    return NextResponse.json({ changes: await listChanges(guard.claims, targetType ? { targetType, targetId } : {}) });
  } catch (err) {
    const resp = sessionErrorResponse(err);
    if (resp) return resp;
    throw err;
  }
}
