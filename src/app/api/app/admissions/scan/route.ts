import { NextRequest, NextResponse } from 'next/server';
import { requireAppSession } from '@/lib/auth/require-app-session';
import { withTenantContext } from '@/lib/auth/db';
import { sessionErrorResponse } from '@/lib/auth/session-error-response';
import { ADMISSIONS_OFFICE } from '@/lib/admissions/admissions';
import { readAdmissionDocument, SCAN_MAX_BYTES } from '@/lib/admissions/document-read';
import { registerPages } from '@/lib/students/register-read';
import { sniffImageType } from '@/lib/storage/file-storage';

// POST /api/app/admissions/scan (C566): "Scan a document" on the admission form. A photo of a child's document is read
// into the form's fields; nothing is written and the photo is not kept (src/lib/admissions/document-read.ts). The
// office only (the admissions pipeline's own roles), in its own school (withTenantContext).
//
// multipart: `photo` (one JPEG or PNG, by its own first bytes; at most SCAN_MAX_BYTES). 200 { fields, document,
// source: 'ai' | 'ocr', aadhaarNotCopied }; 400 { error } for a file that is not a photo; 403 forbidden; 409
// { error: 'read_only' }; 422 { error: 'unreadable' } when nothing could be read; 429 { error: 'daily_limit' }.

// The reader's chain may take up to its callMs (60 s), after the OCR's first look.
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  const guard = await requireAppSession(req);
  if ('error' in guard) return guard.error;
  const { claims } = guard;
  if (!ADMISSIONS_OFFICE.includes(claims.role)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const length = Number(req.headers.get('content-length') ?? 0);
  if (length > SCAN_MAX_BYTES + 64_000) return NextResponse.json({ error: 'too_large' }, { status: 400 });

  const form = await req.formData().catch(() => null);
  const parts = (form?.getAll('photo') ?? []).filter((p): p is File => typeof p !== 'string');
  if (parts.length === 0) return NextResponse.json({ error: 'no_file' }, { status: 400 });
  if (parts.length > 1) return NextResponse.json({ error: 'too_many' }, { status: 400 });
  if (parts[0].size > SCAN_MAX_BYTES) return NextResponse.json({ error: 'too_large' }, { status: 400 });
  const bytes = new Uint8Array(await parts[0].arrayBuffer());
  // A photo only, by its own first bytes (never its name or the type the browser claims).
  const type = sniffImageType(bytes);
  if (type !== 'image/jpeg' && type !== 'image/png') return NextResponse.json({ error: 'not_a_page' }, { status: 400 });
  // The register reader's own check: the camera's metadata stripped, a size that can be read.
  const pages = registerPages([{ bytes }]);
  if (!pages.ok) return NextResponse.json({ error: pages.reason }, { status: 400 });

  const actor = { schoolId: claims.schoolId, userId: claims.sub, role: claims.role };
  try {
    const read = await readAdmissionDocument((fn) => withTenantContext(claims, fn), actor, pages.images[0]);
    if (!read.ok) {
      const status = read.reason === 'not_allowed' ? 403 : read.reason === 'read_only' ? 409 : read.reason === 'daily_limit' ? 429 : 422;
      return NextResponse.json({ error: read.reason }, { status, headers: { 'Cache-Control': 'no-store' } });
    }
    return NextResponse.json(
      { fields: read.fields, document: read.document, source: read.source, aadhaarNotCopied: read.aadhaarNotCopied },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    const resp = sessionErrorResponse(err);
    if (resp) return resp;
    throw err;
  }
}
