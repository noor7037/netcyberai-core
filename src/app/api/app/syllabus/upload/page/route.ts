import { NextRequest, NextResponse } from 'next/server';
import { canWriteSyllabus, requireAppSession } from '@/lib/auth/require-app-session';
import { withTenantContext } from '@/lib/auth/db';
import { sessionErrorResponse } from '@/lib/auth/session-error-response';
import { CHAPTER_MAX, PAGES_MAX } from '@/lib/academics/syllabus-upload';
import { prepareSyllabusPage, sendSyllabusPage } from '@/lib/academics/syllabus-upload-store';
import { cleanTitle } from '@/lib/contracts/syllabus-draft';
import { PAGE_MAX_BYTES } from '@/lib/contracts/marking';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { jsonError, ruleError, type AppClaims } from '@/lib/frameworks/route';
import { checkPage } from '@/lib/marking/upload';

// Reading one page of a school's syllabus (C722): a photo of a book's contents page, or a page of a PDF the browser
// turned into a picture.
//   POST multipart: page (a JPEG), pageNo, pages, classId, subjectId, carry (the chapter the page before ended in)
//        → { chapters: [{ title, topics }] }, a draft for the person to check. Nothing is saved and the picture is not
//        kept. No database connection is held while the AI reads.
export const dynamic = 'force-dynamic';
// The reader's chain may take up to its callMs (90 s, src/lib/ai/platform.ts) while the person waits.
export const maxDuration = 120;

const REFUSALS = { not_allowed: 403, day_limit: 429, ai_off: 503 } as const;

export async function POST(req: NextRequest) {
  const guard = await requireAppSession(req);
  if ('error' in guard) return guard.error;
  const claims = guard.claims as AppClaims;
  if (!canWriteSyllabus(claims.role)) return ruleError(403, 'not_allowed');
  const declared = Number(req.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > PAGE_MAX_BYTES + 64 * 1024) return jsonError(413, 'the picture is too large', { code: 'too_large' });
  const form = await req.formData().catch(() => null);
  const file = form?.get('page');
  const [page, pages] = [Number(form?.get('pageNo')), Number(form?.get('pages'))];
  const [classId, subjectId] = [form?.get('classId'), form?.get('subjectId')];
  if (!file || typeof file === 'string' || !isUuid(classId) || !isUuid(subjectId)) return ruleError(400, 'not_sent_properly');
  if (!Number.isInteger(page) || !Number.isInteger(pages) || page < 1 || page > pages || pages > PAGES_MAX) return ruleError(400, 'not_sent_properly');
  const checked = checkPage({ fileNo: 1, pageNo: page, bytes: new Uint8Array(await file.arrayBuffer()), childId: null });
  if (!checked.ok) return jsonError(422, 'the picture cannot be read', { code: checked.reason });

  const actor = { schoolId: claims.schoolId, userId: claims.sub, role: claims.role };
  const ask = { classId, subjectId, page, pages, carry: cleanTitle(form?.get('carry'), CHAPTER_MAX) };
  try {
    const asked = await withTenantContext(claims, (db) => prepareSyllabusPage(db, actor, ask, checked.page.bytes));
    if (!asked.ok) return asked.reason === 'not_allowed' ? ruleError(403, 'not_allowed') : jsonError(REFUSALS[asked.reason], 'the page cannot be read now', { code: asked.reason });
    const chapters = await sendSyllabusPage(asked.text, (save) => withTenantContext(claims, save), actor, ask);
    if (!chapters) return jsonError(502, 'the page could not be read', { code: 'unread' });
    return NextResponse.json({ chapters }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    const resp = sessionErrorResponse(err);
    if (resp) return resp;
    throw err;
  }
}
