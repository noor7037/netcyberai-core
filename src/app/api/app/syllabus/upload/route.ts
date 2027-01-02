import { NextRequest, NextResponse } from 'next/server';
import { canWriteSyllabus } from '@/lib/auth/require-app-session';
import { checkSets } from '@/lib/academics/syllabus-upload';
import { saveUpload, uploadGroups } from '@/lib/academics/syllabus-upload-store';
import { isRlsViolation } from '@/lib/db/pg-errors';
import { appRoute, jsonError, readJson, ruleError } from '@/lib/frameworks/route';

// A school's own syllabus (C722).
//   GET   { groups }: the classes and subjects the person may upload for, with how many topics each has
//   POST  { sets: [{ subjectId, classIds, chapters: [{ title, topics }] }], mode: 'add' | 'replace' }, checked by the
//         person → { added, removed, stayed, already, pairs }. 'replace' takes away only the topics that no lesson, test
//         or saved note has used.
// The same roles as the syllabus map; a teacher, their own classes.
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    if (!canWriteSyllabus(claims.role)) return ruleError(403, 'not_allowed');
    return NextResponse.json({ groups: await uploadGroups(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role }) });
  });
}

export async function POST(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    if (!canWriteSyllabus(claims.role)) return ruleError(403, 'not_allowed');
    const body = await readJson(req);
    if (body?.mode !== 'add' && body?.mode !== 'replace') return ruleError(400, 'not_sent_properly');
    const checked = checkSets(body.sets);
    if (!checked.ok) return checked.reason === 'not_sent_properly' ? ruleError(400, 'not_sent_properly') : jsonError(400, 'the list cannot be saved as it is', { code: checked.reason });
    try {
      await db.query('savepoint upload_syllabus');
      const saved = await saveUpload(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role }, checked.sets, body.mode);
      if (!saved.ok) return ruleError(403, 'not_allowed');
      const { ok: _ok, ...counts } = saved;
      return NextResponse.json(counts, { status: 201 });
    } catch (err) {
      if (!isRlsViolation(err)) throw err;
      await db.query('rollback to savepoint upload_syllabus');
      return ruleError(403, 'not_allowed');
    }
  });
}
