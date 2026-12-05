import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/auth/require-super-admin';
import { withTenantContext } from '@/lib/auth/db';
import { sessionErrorResponse } from '@/lib/auth/session-error-response';
import { kickJobs } from '@/lib/jobs/handlers';
import { jobQueue } from '@/lib/jobs/pg-queue';
import { sendStates } from '@/lib/onboarding/invitations';
import { UUID_RE } from '@/lib/onboarding/public-http';
import { buildMasterTemplate, XLSX_TYPE } from '@/lib/onboarding/master-sheet-file';
import { applyMasterSheet, readAndParse, readSheetForm, SheetDryRun, sheetResponse, studentProblemsOf, type SheetAnswer } from '@/lib/onboarding/master-sheet-run';
import { ProvisionRefused } from '@/lib/onboarding/provision';
import { indiaDate } from '@/lib/time/india';

// Control → Onboarding → Provision a school → Upload master sheet (Decision Log C568). NetCyberAI staff only.
//   GET   the blank .xlsx template, its board list from the boards table.
//   POST  multipart: files (one .xlsx, or a CSV a tab), dryRun ("1": check and undo), existingSchoolId (after "a
//         school of this name exists": add to it). The tabs are read and checked, then provisioned in one transaction
//         by provision.ts, as the form is. 200 checked, 201 made, 400 problems (tab, row, column), 409 a school of
//         this name. Uploading the sheet again adds only what is new (master-sheet-run.ts).
export const dynamic = 'force-dynamic';

const boardsOf = (db: Parameters<Parameters<typeof withTenantContext>[1]>[0]) =>
  db.query(`select board_id, name from boards order by lower(name), board_id`).then((r) => r.rows.map((b) => ({ boardId: b.board_id as string, name: b.name as string })));

export async function GET(req: NextRequest) {
  const guard = await requireSuperAdmin(req);
  if ('error' in guard) return guard.error;
  try {
    const boards = await withTenantContext(guard.claims, boardsOf);
    const file = await buildMasterTemplate({ scope: 'control', boards });
    return new NextResponse(file, { status: 200, headers: { 'Content-Type': XLSX_TYPE, 'Content-Disposition': 'attachment; filename="netcyberai-master-sheet.xlsx"', 'Cache-Control': 'no-store' } });
  } catch (err) {
    const resp = sessionErrorResponse(err);
    if (resp) return resp;
    throw err;
  }
}

export async function POST(req: NextRequest) {
  const guard = await requireSuperAdmin(req);
  if ('error' in guard) return guard.error;
  const form = await readSheetForm(req);
  if ('problems' in form) return NextResponse.json({ error: 'problems', problems: form.problems, counts: null }, { status: 400 });
  if (form.existingSchoolId !== null && !UUID_RE.test(form.existingSchoolId)) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  const actor = { userId: guard.claims.sub, role: 'super_admin' as const };

  // Anything but a finished run is undone (a problem, a refusal, a check), so a half-made school is never kept.
  let answer: Extract<SheetAnswer, { kind: 'done' }>;
  try {
    answer = await withTenantContext(guard.claims, async (db) => {
      const undo = (a: SheetAnswer): never => {
        throw new SheetDryRun(a);
      };
      const read = await readAndParse(form.files, { scope: 'control', today: indiaDate(), boards: await boardsOf(db), actorRole: actor.role });
      if ('problems' in read) return undo({ kind: 'problems', problems: read.problems, counts: null });
      if (read.parsed.problems.length > 0) return undo({ kind: 'problems', problems: read.parsed.problems, counts: read.parsed.counts });
      try {
        const done = await applyMasterSheet(db, jobQueue, actor, read.parsed, { scope: 'control', existingSchoolId: form.existingSchoolId, origin: req.nextUrl.origin, dryRun: form.dryRun });
        return done.kind === 'done' ? done : undo(done);
      } catch (err) {
        // The students list was refused: everything is undone, and its rows are said at the Students tab.
        if (err instanceof ProvisionRefused && !err.outcome.ok && err.outcome.reason === 'students') {
          throw new SheetDryRun({ kind: 'problems', problems: studentProblemsOf(err.outcome.errors, read.parsed), counts: read.parsed.counts });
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
  // As the form's route: the invitations' jobs run now, then their state is read back.
  await kickJobs(answer.result.jobKeys);
  const ids = answer.result.invitations.flatMap((i) => (i.invitationId ? [i.invitationId] : []));
  const byId = await withTenantContext(guard.claims, (db) => sendStates(db, ids)).catch(() => new Map<string, { state: string; setting: string | null }>());
  const invitations = answer.result.invitations.map((i) => {
    const s = i.invitationId ? byId.get(i.invitationId) : undefined;
    return { ...i, sendStatus: i.invitationId ? (s?.state ?? 'waiting') : null, setting: s?.setting ?? null };
  });
  for (const path of ['/control', '/control/schools', `/control/schools/${answer.result.schoolId}`]) revalidatePath(path);
  return sheetResponse(answer, false, invitations);
}
