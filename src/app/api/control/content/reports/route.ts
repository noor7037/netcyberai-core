import { NextRequest, NextResponse } from 'next/server';
import { NO_STORE, requireContentStaff } from '@/lib/content/route';
import { asLiveStaff } from '@/lib/control/billing-route';
import { closeContentReport, readCloseTarget } from '@/lib/control/content-reports';

// What children marked wrong (C649): POST { reportId } or { topicKey } once a teacher has dealt with it. NetCyberAI
// staff with their authenticator; each one writes an audit row.
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const guard = await requireContentStaff(req);
  if ('error' in guard) return guard.error;
  const target = readCloseTarget(await req.json().catch(() => null));
  if (!target) return NextResponse.json({ error: 'not sent properly' }, { status: 400 });
  const run = await asLiveStaff(guard.claims, (db) => closeContentReport(db, { userId: guard.claims.sub, role: guard.claims.role }, target));
  if ('refused' in run) return run.refused;
  if (!run.value) return NextResponse.json({ error: 'not found', code: 'not_found' }, { status: 404, headers: NO_STORE });
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
