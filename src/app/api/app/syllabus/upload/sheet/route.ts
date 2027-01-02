import { NextRequest, NextResponse } from 'next/server';
import { canWriteSyllabus } from '@/lib/auth/require-app-session';
import { buildSyllabusTemplate, readSyllabusFile } from '@/lib/academics/syllabus-sheet-file';
import { readSheetTabs } from '@/lib/academics/syllabus-upload';
import { uploadGroups } from '@/lib/academics/syllabus-upload-store';
import { appRoute, appRouteAfter, jsonError, ruleError } from '@/lib/frameworks/route';
import { MAX_SHEET_BYTES } from '@/lib/onboarding/master-sheet';
import { XLSX_TYPE } from '@/lib/onboarding/master-sheet-file';

// One spreadsheet with every class's syllabus (C722). No AI reads it.
//   GET   the blank sheet, with the school's own classes and subjects to pick from
//   POST  multipart: file (.xlsx or .csv: Class, Subject, Chapter, Topic) → { lists, problems }: what it holds for each
//         class and subject, and the rows not understood. Nothing is saved: the person checks it, then POST
//         /api/app/syllabus/upload.
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    if (!canWriteSyllabus(claims.role)) return ruleError(403, 'not_allowed');
    const file = await buildSyllabusTemplate(await uploadGroups(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role }));
    return new NextResponse(file, { status: 200, headers: { 'Content-Type': XLSX_TYPE, 'Content-Disposition': 'attachment; filename="school-syllabus.xlsx"', 'Cache-Control': 'no-store' } });
  });
}

export async function POST(req: NextRequest) {
  return appRouteAfter(
    req,
    async (claims) => {
      if (!canWriteSyllabus(claims.role)) return ruleError(403, 'not_allowed');
      const declared = Number(req.headers.get('content-length'));
      if (Number.isFinite(declared) && declared > MAX_SHEET_BYTES + 64 * 1024) return jsonError(413, 'the file is too large', { code: 'file_too_big' });
      const file = (await req.formData().catch(() => null))?.get('file');
      if (!file || typeof file === 'string') return ruleError(400, 'not_sent_properly');
      const read = await readSyllabusFile({ name: file.name, bytes: Buffer.from(await file.arrayBuffer()) });
      return read.ok ? read.tabs : jsonError(422, 'the file cannot be read', { code: read.reason });
    },
    async ({ claims, db, prepared }) => {
      const read = readSheetTabs(prepared, await uploadGroups(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role }));
      if (!read.ok) return jsonError(422, 'the sheet cannot be read', { code: read.reason });
      return NextResponse.json({ lists: read.lists, problems: read.problems });
    }
  );
}
