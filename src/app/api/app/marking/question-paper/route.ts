import { NextRequest, NextResponse } from 'next/server';
import { withTenantContext } from '@/lib/auth/db';
import { requireAppSession } from '@/lib/auth/require-app-session';
import { sessionErrorResponse } from '@/lib/auth/session-error-response';
import { PAPER_PAGES_MAX } from '@/lib/contracts/check-copies';
import { PAGE_MAX_BYTES } from '@/lib/contracts/marking';
import { jsonError, type AppClaims } from '@/lib/frameworks/route';
import { actorOf, markingRefusal, mayRead } from '@/lib/marking/http';
import { cleanCarry } from '@/lib/marking/question-paper';
import { preparePaperRead, sendPaperRead } from '@/lib/marking/question-paper-read';
import { checkPage } from '@/lib/marking/upload';

// Reading a photographed question paper (C684), one page a request, for the teacher to correct.
//   POST multipart: page (the JPEG the browser made), pageNo, pages, and carry (JSON: what the page before ended with)
//        → { page } (src/lib/marking/question-paper.ts, PaperPage). Whoever reads exams, while AI marking is on.
// The picture is checked before a connection is taken, goes to the school's reader and is not kept. Nothing is saved:
// the questions are saved with the class test (/api/app/marking/check) or the paper (/papers/[paperId]/setup).
export const dynamic = 'force-dynamic';
// The reader's chain may take up to its callMs (90 s, src/lib/ai/platform.ts) while the teacher waits.
export const maxDuration = 120;

const NUMBER = /^[1-9]$/;

export async function POST(req: NextRequest) {
  const guard = await requireAppSession(req);
  if ('error' in guard) return guard.error;
  const claims = guard.claims as AppClaims;
  if (!mayRead(claims)) return markingRefusal('not_allowed');
  const declared = Number(req.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > PAGE_MAX_BYTES + 64 * 1024) return markingRefusal('too_large');
  const form = await req.formData().catch(() => null);
  const file = form?.get('page');
  const [pageNo, pages, carried] = [form?.get('pageNo'), form?.get('pages'), form?.get('carry')];
  if (!file || typeof file === 'string' || typeof pageNo !== 'string' || typeof pages !== 'string' || !NUMBER.test(pageNo) || !NUMBER.test(pages)) return markingRefusal('not_sent_properly');
  const ask = { page: Number(pageNo), pages: Number(pages), carry: null as ReturnType<typeof cleanCarry> };
  if (ask.pages > PAPER_PAGES_MAX || ask.page > ask.pages) return markingRefusal('not_sent_properly');
  if (typeof carried === 'string' && carried.length < 500) {
    try {
      ask.carry = cleanCarry(JSON.parse(carried));
    } catch {
      return markingRefusal('not_sent_properly');
    }
  }
  const checked = checkPage({ fileNo: 1, pageNo: ask.page, bytes: new Uint8Array(await file.arrayBuffer()), childId: null });
  if (!checked.ok) return markingRefusal(checked.reason);

  const actor = actorOf(claims);
  try {
    const asked = await withTenantContext(claims, (db) => preparePaperRead(db, actor, ask, checked.page.bytes));
    if (!asked.ok) return asked.reason === 'ai_off' ? markingRefusal('ai_off', { why: asked.why }) : jsonError(429, 'too many pages today', { code: 'day_limit' });
    const answer = await sendPaperRead(asked.text, (save) => withTenantContext(claims, save), actor, ask);
    if (!answer.ok) return jsonError(502, 'the page could not be read', { code: 'paper_unread' });
    return NextResponse.json({ page: answer.page }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    const resp = sessionErrorResponse(err);
    if (resp) return resp;
    throw err;
  }
}
