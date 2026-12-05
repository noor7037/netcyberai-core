import { NextResponse, type NextRequest } from 'next/server';
import type { JobQueue, Sql } from '@/lib/jobs/types';
import type { RowError } from '@/lib/import/run-import';
import { mayChangeBranding, updateSchoolBranding } from '@/lib/school/branding';
import { supabaseFileStorage } from '@/lib/storage/supabase-file-storage';
import { invitableRoles } from './invitations';
import { MAX_SHEET_BYTES, MAX_SHEET_FILES, SHEET_COLUMNS, parseMasterSheet, type ParsedSheet, type SheetBoard, type SheetProblem, type SheetScope, type SheetTab } from './master-sheet';
import { readSheetUpload, type SheetUpload } from './master-sheet-file';
import { parseProvisionInput, provisionSchool, type Actor, type ProvisionField, type ProvisionOutcome, type ProvisionProblem, type ProvisionResult } from './provision';
import { SHEET_INVITE_ROLES, type SheetInviteRole } from './provision-input';

// The master sheet's upload, as both routes run it (Decision Log C568): Control's (the founder, a new or an existing
// school) and a school's own (its principal or school admin, the session's school only). Read the files, read the
// tabs, check them as provisioning does, then provision in the caller's transaction, every step through provision.ts.
// A dry run ("Check") does all of it and is undone by the caller (SheetDryRun). Every problem is said with its tab,
// row and column.

export type SheetCounts = Record<SheetTab, number>;
export type SheetAnswer =
  | { kind: 'problems'; problems: SheetProblem[]; counts: SheetCounts | null }
  | { kind: 'refused'; outcome: Exclude<ProvisionOutcome, { ok: true }>; counts: SheetCounts }
  | { kind: 'done'; result: ProvisionResult; counts: SheetCounts; renamedFrom: string | null };

// Thrown to undo a dry run's transaction, with what the real run would make.
export class SheetDryRun extends Error {
  constructor(readonly answer: SheetAnswer) {
    super('master sheet dry run: undone');
    this.name = 'SheetDryRun';
  }
}

// The upload form: the files ("files", one or more), "dryRun" ("1") and, in Control, "existingSchoolId". The size is
// checked from the request's own length before a byte is read, and again file by file.
export async function readSheetForm(req: NextRequest): Promise<{ files: SheetUpload[]; dryRun: boolean; existingSchoolId: string | null } | { problems: SheetProblem[] }> {
  const length = Number(req.headers.get('content-length') ?? '0');
  if (length > MAX_SHEET_BYTES + 100_000) return { problems: [{ tab: null, code: 'file_too_big' }] };
  const form = await req.formData().catch(() => null);
  if (!form) return { problems: [{ tab: null, code: 'unreadable' }] };
  const blobs = form.getAll('files').filter((f): f is File => typeof f === 'object' && f !== null && 'arrayBuffer' in f);
  if (blobs.length === 0) return { problems: [{ tab: null, code: 'file_type' }] };
  if (blobs.length > MAX_SHEET_FILES) return { problems: [{ tab: null, code: 'too_many_files' }] };
  if (blobs.reduce((n, f) => n + f.size, 0) > MAX_SHEET_BYTES) return { problems: [{ tab: null, code: 'file_too_big' }] };
  const files = await Promise.all(blobs.map(async (f) => ({ name: (f.name || 'sheet').slice(0, 200), bytes: Buffer.from(await f.arrayBuffer()) })));
  const existing = form.get('existingSchoolId');
  return { files, dryRun: form.get('dryRun') === '1', existingSchoolId: typeof existing === 'string' && existing ? existing : null };
}

// The files read into tabs and checked (no database). For a school's own sheet `knownClasses` are its classes.
export async function readAndParse(files: SheetUpload[], opts: { scope: SheetScope; today: string; boards?: SheetBoard[]; knownClasses?: string[]; actorRole: Actor['role'] }): Promise<{ parsed: ParsedSheet } | { problems: SheetProblem[] }> {
  const read = await readSheetUpload(files);
  if (read.problems.length > 0) return { problems: read.problems };
  const allowed = SHEET_INVITE_ROLES.filter((r) => invitableRoles(opts.actorRole).includes(r)) as SheetInviteRole[];
  return { parsed: parseMasterSheet(read.tabs, { scope: opts.scope, today: opts.today, boards: opts.boards, knownClasses: opts.knownClasses, allowedRoles: allowed }) };
}

const head = (tab: SheetTab, key: string) => SHEET_COLUMNS[tab].find((c) => c.key === key)?.header;
const SCHOOL_COLUMN: Partial<Record<ProvisionField, string>> = {
  school_name: 'school_name',
  board: 'board',
  state: 'state',
  city: 'city',
  session: 'session',
  principal_name: 'principal_name',
  principal_email: 'principal_email',
};
const TEACHER_COLUMN: Record<string, string> = { name: 'name', email: 'email', email_twice: 'email', class: 'class_teacher_of', class_which: 'class_teacher_of', role: 'role' };

// Provisioning's own problems (the last word, after the sheet's checks) at the sheet's cells.
export function sheetProblemsOf(problems: ProvisionProblem[], parsed: ParsedSheet): SheetProblem[] {
  return problems.map((p): SheetProblem => {
    const at = (rows: number[]) => (p.line ? rows[p.line - 1] : undefined);
    if (p.field === 'teacher') return { tab: 'teachers', row: at(parsed.rows.teachers), column: head('teachers', TEACHER_COLUMN[p.code] ?? 'name'), code: (p.code === 'class_which' ? 'class_which' : p.code === 'class' ? 'class' : p.code === 'email_twice' ? 'email_twice' : p.code === 'role' ? 'role' : p.code === 'name' ? 'name' : 'email'), options: p.options };
    if (p.field === 'classes' || p.field === 'grades' || p.field === 'sections') return { tab: 'classes', row: at(parsed.rows.classes), code: p.field === 'classes' && p.line ? 'grade' : 'required' };
    if (p.field === 'subjects') return { tab: 'subjects', row: at(parsed.rows.subjects), column: head('subjects', 'subject'), code: 'required' };
    if (p.field === 'students') return { tab: 'students', code: p.code === 'too_long' ? 'too_many_rows' : 'unreadable' };
    const key = SCHOOL_COLUMN[p.field];
    return { tab: 'school', row: parsed.rows.school ?? 2, column: key ? head('school', key) : undefined, code: p.field === 'session' ? 'session' : p.field === 'principal_email' ? 'email' : 'required' };
  });
}

// The student importer's refusals (row by row, in its own words) at the Students tab's rows.
export function studentProblemsOf(errors: RowError[], parsed: ParsedSheet): SheetProblem[] {
  return errors.map((e) => ({ tab: 'students' as const, row: parsed.rows.students[e.row - 1], code: 'import' as const, detail: e.errors.join('; ') }));
}

// In the caller's transaction. A school's own sheet: the School tab's name, when it is not the school's name now,
// renames the school through the branding path (the only school detail a sheet changes), then provisioning adds the
// rest. `dryRun` throws SheetDryRun so the caller's transaction is undone.
export async function applyMasterSheet(
  db: Sql,
  queue: JobQueue,
  actor: Actor,
  parsed: ParsedSheet,
  opts: { scope: SheetScope; existingSchoolId: string | null; knownClasses?: string[]; origin: string; dryRun: boolean }
): Promise<SheetAnswer> {
  const input = parseProvisionInput(parsed.request, { scope: opts.scope, knownClasses: opts.knownClasses });
  if (!input.ok) return { kind: 'problems', problems: sheetProblemsOf(input.problems, parsed), counts: parsed.counts };
  let renamedFrom: string | null = null;
  if (opts.scope === 'school' && opts.existingSchoolId && parsed.request.schoolName && mayChangeBranding(actor.role)) {
    const now = (await db.query(`select name from schools where school_id = $1`, [opts.existingSchoolId])).rows[0]?.name as string | undefined;
    if (now !== undefined && now !== parsed.request.schoolName) {
      const done = await updateSchoolBranding(db, supabaseFileStorage, actor, opts.existingSchoolId, { name: parsed.request.schoolName });
      if (!done.ok) return { kind: 'problems', problems: [{ tab: 'school', row: parsed.rows.school ?? 2, column: head('school', 'school_name'), code: 'name' }], counts: parsed.counts };
      if (done.changed.name) renamedFrom = now;
    }
  }
  const out = await provisionSchool(db, queue, actor, input.value, { origin: opts.origin, existingSchoolId: opts.existingSchoolId, scope: opts.scope, skipStudentsOnRecord: true });
  const answer: SheetAnswer = out.ok ? { kind: 'done', result: out.result, counts: parsed.counts, renamedFrom } : { kind: 'refused', outcome: out, counts: parsed.counts };
  if (opts.dryRun && out.ok) throw new SheetDryRun(answer);
  return answer;
}

const REFUSED_STATUS: Record<Exclude<ProvisionOutcome, { ok: true }>['reason'], number> = { school_exists: 409, not_found: 404, board: 400, no_plan: 409, students: 422 };

// The answer as the screen reads it. `invitations` (after the commit) carry their send state.
export function sheetResponse(answer: SheetAnswer, dryRun: boolean, invitations?: unknown[]): NextResponse {
  if (answer.kind === 'problems') return NextResponse.json({ error: 'problems', problems: answer.problems, counts: answer.counts }, { status: 400 });
  if (answer.kind === 'refused') return NextResponse.json({ error: answer.outcome.reason, ...answer.outcome, counts: answer.counts }, { status: REFUSED_STATUS[answer.outcome.reason] });
  const result = { ...answer.result, jobKeys: undefined, ...(invitations ? { invitations } : {}) };
  return NextResponse.json({ dryRun, result, counts: answer.counts, renamedFrom: answer.renamedFrom }, { status: dryRun ? 200 : 201 });
}
