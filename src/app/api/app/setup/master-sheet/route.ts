import { NextRequest, NextResponse } from 'next/server';
import { canWriteMasterData, requireAppSession } from '@/lib/auth/require-app-session';
import { withTenantContext } from '@/lib/auth/db';
import { sessionErrorResponse } from '@/lib/auth/session-error-response';
import { appRoute, ruleError } from '@/lib/frameworks/route';
import { kickJobs } from '@/lib/jobs/handlers';
import { jobQueue } from '@/lib/jobs/pg-queue';
import { sendStates } from '@/lib/onboarding/invitations';
import { buildMasterTemplate, XLSX_TYPE } from '@/lib/onboarding/master-sheet-file';
import { applyMasterSheet, readAndParse, readSheetForm, SheetDryRun, sheetResponse, studentProblemsOf, type SheetAnswer } from '@/lib/onboarding/master-sheet-run';
import { ProvisionRefused } from '@/lib/onboarding/provision';
import { indiaDate } from '@/lib/time/india';

// Setup → Set up from one sheet (Decision Log C568): the master sheet for the school's own principal and school admin.
// The school is the session's, never the file's. The School tab may only rename the school (the branding path); its
// board, plan and state are never changed from here, and there is no principal to invite. Classes, subjects, staff
// invitations and students are added through provision.ts as Control's are, in one transaction; uploading again adds
// only what is new and never changes or deletes anything.
//   GET   the blank .xlsx template for a school
//   POST  multipart: files (one .xlsx, or a CSV a tab), dryRun ("1": check and undo). 200 checked, 201 added,
//         400 problems (tab, row and column).
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  return appRoute(req, async ({ claims }) => {
    if (!canWriteMasterData(claims.role)) return ruleError(403, 'not_allowed');
    const file = await buildMasterTemplate({ scope: 'school', boards: [] });
    return new NextResponse(file, { status: 200, headers: { 'Content-Type': XLSX_TYPE, 'Content-Disposition': 'attachment; filename="school-master-sheet.xlsx"', 'Cache-Control': 'no-store' } });
  });
}

export async function POST(req: NextRequest) {
  // The session, its role and the setup module first; then the upload is read, before a connection is taken.
  const guard = await requireAppSession(req);
  if ('error' in guard) return guard.error;
  const claims = guard.claims;
  if (!canWriteMasterData(claims.role)) return ruleError(403, 'not_allowed');
  const form = await readSheetForm(req);
  if ('problems' in form) return NextResponse.json({ error: 'problems', problems: form.problems, counts: null }, { status: 400 });
  const actor = { userId: claims.sub, role: claims.role as 'principal' | 'school_admin' };

  // Anything but a finished run is undone with the transaction (thrown), so nothing half-made is kept.
  let answer: Extract<SheetAnswer, { kind: 'done' }>;
  try {
    answer = await withTenantContext(claims, async (db) => {
      const undo = (a: SheetAnswer): never => {
        throw new SheetDryRun(a);
      };
      const knownClasses = (await db.query(`select name from classes where school_id = $1`, [claims.schoolId])).rows.map((r) => r.name as string);
      const read = await readAndParse(form.files, { scope: 'school', today: indiaDate(), knownClasses, actorRole: actor.role });
      if ('problems' in read) return undo({ kind: 'problems', problems: read.problems, counts: null });
      if (read.parsed.problems.length > 0) return undo({ kind: 'problems', problems: read.parsed.problems, counts: read.parsed.counts });
      try {
        const done = await applyMasterSheet(db, jobQueue, actor, read.parsed, { scope: 'school', existingSchoolId: claims.schoolId, knownClasses, origin: req.nextUrl.origin, dryRun: form.dryRun });
        return done.kind === 'done' ? done : undo(done);
      } catch (err) {
        if (err instanceof ProvisionRefused && !err.outcome.ok && err.outcome.reason === 'students') {
          return undo({ kind: 'problems', problems: studentProblemsOf(err.outcome.errors, read.parsed), counts: read.parsed.counts });
        }
        throw err;
      }
    });
  } catch (err) {
    if (err instanceof SheetDryRun) return sheetResponse(err.answer, form.dryRun);
    const resp = sessionErrorResponse(err);
    if (resp) return resp;
    throw err;
  }

  // After the commit, as Control's route: the invitations' jobs run now, then their state is read back.
  await kickJobs(answer.result.jobKeys);
  const ids = answer.result.invitations.flatMap((i) => (i.invitationId ? [i.invitationId] : []));
  const byId = await withTenantContext(claims, (db) => sendStates(db, ids)).catch(() => new Map<string, { state: string; setting: string | null }>());
  const invitations = answer.result.invitations.map((i) => {
    const s = i.invitationId ? byId.get(i.invitationId) : undefined;
    return { ...i, sendStatus: i.invitationId ? (s?.state ?? 'waiting') : null, setting: s?.setting ?? null };
  });
  return sheetResponse(answer, false, invitations);
}
