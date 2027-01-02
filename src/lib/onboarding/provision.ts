import { createHash } from 'crypto';
import { writeAuditLog } from '@/lib/audit/log';
import { classKey, currentSessionId, existingClassKeys, lockSchoolClasses } from '@/lib/classes/standard-classes';
import { readGrade, readSection } from '@/lib/classes/class-csv';
import { isIndianState, INDIAN_STATES } from '@/lib/contracts/indian-states';
import { checkPhone } from '@/lib/errors/catalogue';
import { emailKey, phoneKey } from '@/lib/families/families';
import { setSchoolBoard } from '@/lib/exams/boards';
import { applyPlan, listPlans } from '@/lib/frameworks/plans';
import { importStudentRecords, readStudentCsv, ImportFileError, type RowError } from '@/lib/import/run-import';
import type { JobQueue, Sql } from '@/lib/jobs/types';
import { addSession, makeSessionCurrent } from '@/lib/setup/sessions';
import { parseSessionInput } from '@/lib/setup/session-input';
import { canInvite, createInvitation, InvitationExistsError } from './invitations';
import {
  MAX_SECTIONS,
  MAX_STUDENT_CSV_CHARS,
  MAX_TEACHERS,
  PROVISION_GRADES,
  provisionClassNames,
  SHEET_INVITE_ROLES,
  type ProvisionSession,
  type SheetInviteRole,
} from './provision-input';

// One-screen school provisioning (W6-E, founder's decision C230-AU; Decision Log C399). One transaction, as the
// platform role (Control), makes everything a school needs to start, through the paths that already make each part:
//   the school row (as POST /api/control/schools), its board (setSchoolBoard), the widest plan for real schools from
//   the plans table (applyPlan: every module that plan gives is on), the academic session (addSession and
//   makeSessionCurrent), the classes and sections (the standard-classes lock and keys), the syllabus of every class
//   from the published board catalog (content.*) into syllabus_units, the principal's and the teachers' login
//   invitations (createInvitation: the invitation row and its invite.send job), the students (importStudentRecords:
//   all or nothing, pending consent) and one guardian a phone number, linked to that number's students.
// Idempotent: a school of the same name is never made twice (the caller is told, and may add to it); classes,
// subjects, syllabus units, invitations and a byte-identical students list are each made once. Every step writes its
// audit row, with ids and counts only (C56). A dry run makes all of it and then undoes it (ProvisionDryRun).

// The founder in Control, or (the master sheet, C568) a school's own principal or school admin for their own school.
export type Actor = { userId: string; role: 'super_admin' | 'principal' | 'school_admin' };
// 'control': Control's provisioning, as it always was. 'school': a school's own master sheet (C568): the school is the
// session's, never the request's; its board and plan are never changed; there is no principal to invite; and the
// syllabus is not mapped (the school's role cannot read the catalog: Setup → Syllabus library maps it).
export type ProvisionScope = 'control' | 'school';

export type ProvisionField = 'school_name' | 'board' | 'state' | 'city' | 'grades' | 'sections' | 'classes' | 'subjects' | 'session' | 'principal_name' | 'principal_email' | 'teacher' | 'students';
// `options`: the class names a teacher's class could mean, for the screen to list ("use 6-A or 6-B").
export type ProvisionProblem = { field: ProvisionField; code: string; line?: number; options?: string[] };

export type ProvisionInput = {
  schoolName: string;
  boardId: string;
  stateCode: string;
  city: string;
  grades: string[];
  sections: number;
  session: ProvisionSession;
  // null for a school's own master sheet (C568): the principal is the one uploading it.
  principal: { name: string; email: string } | null;
  teachers: { line: number; name: string; email: string; className: string | null; role: SheetInviteRole }[];
  students: { records: Record<string, string>[]; rowErrors: Map<number, string[]>; hash: string } | null;
  // The classes to make, in class order: the grades × sections chosen, or the master sheet's own list (C568).
  classNames: string[];
  // Subjects the master sheet names (C568), made once each; the form names none.
  subjects: string[];
};

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');
const BOARD_ID = /^[a-z][a-z0-9-]{1,39}$/;

// The students list as the importer reads it: "class" and "section" become the class's name ("5-A"), the other
// columns pass as they are. A row whose class or section cannot be read, or whose guardian phone is not a phone
// number, is a row error, said with the importer's own.
function readStudents(raw: string): NonNullable<ProvisionInput['students']> | ProvisionProblem {
  if (raw.length > MAX_STUDENT_CSV_CHARS) return { field: 'students', code: 'too_long' };
  let read: ReturnType<typeof readStudentCsv>;
  try {
    read = readStudentCsv(raw);
  } catch (err) {
    if (err instanceof ImportFileError) return { field: 'students', code: 'file' };
    throw err;
  }
  const rowErrors = new Map(read.rowErrors);
  const add = (row: number, why: string) => rowErrors.set(row, [...(rowErrors.get(row) ?? []), why]);
  const records = read.records.map((rec, i) => {
    const row = i + 1;
    const grade = readGrade(rec.class ?? '');
    const section = readSection(rec.section ?? '');
    if (!grade) add(row, 'class must be Nursery, LKG, UKG or 1 to 12');
    if (!section) add(row, 'section must be one letter, A to Z');
    const phone = (rec.guardian_phone ?? '').trim();
    const checked = phone ? checkPhone(phone) : null;
    if (checked && !checked.ok) add(row, 'guardian phone is not a 10-digit phone number');
    const out: Record<string, string> = { name: rec.name ?? '', class_name: grade && section ? `${grade}-${section}` : '' };
    for (const k of ['admission_no', 'roll_no', 'dob', 'gender'] as const) if (rec[k]) out[k] = rec[k];
    // A guardian's name goes with a phone that reads, as it always has: without one there is no guardian to add.
    // The master sheet (C568) also gives the relation and an email, which the importer reads and checks itself.
    if (checked?.ok) {
      out.guardian_phone = checked.digits;
      for (const k of ['guardian_name', 'guardian_relation', 'guardian_email'] as const) if (rec[k]) out[k] = rec[k];
    }
    return out;
  });
  return { records, rowErrors, hash: createHash('sha256').update(raw).digest('hex') };
}

// The master sheet's class list (C568), each name read as a grade and a section ("5-A"), in class order, once each.
function readClassList(raw: unknown[], problems: ProvisionProblem[]): string[] {
  const names = new Map<string, string>();
  raw.forEach((v, i) => {
    const typed = text(v, 20);
    const cut = typed.lastIndexOf('-');
    const grade = cut > 0 ? readGrade(typed.slice(0, cut)) : null;
    const section = cut > 0 ? readSection(typed.slice(cut + 1)) : null;
    if (!grade || !section) problems.push({ field: 'classes', code: 'class', line: i + 1 });
    else names.set(classKey(`${grade}-${section}`), `${grade}-${section}`);
  });
  const order = (n: string) => PROVISION_GRADES.indexOf(n.slice(0, n.lastIndexOf('-')));
  return [...names.values()].sort((a, b) => order(a) - order(b) || a.localeCompare(b));
}

// The city may be empty (C692; the master sheet asks for its own). The request, checked. Every problem is listed at once, so the screen can show them all. `scope` 'school' (a school's
// own master sheet, C568) needs no board, state, city, principal or class (the school has them);
// `knownClasses` are the school's own classes, which its teachers and students may name.
export function parseProvisionInput(
  body: unknown,
  opts: { scope?: ProvisionScope; knownClasses?: readonly string[] } = {}
): { ok: true; value: ProvisionInput } | { ok: false; problems: ProvisionProblem[] } {
  const b = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>;
  const forSchool = opts.scope === 'school';
  const problems: ProvisionProblem[] = [];
  const schoolName = text(b.schoolName, 200);
  if (!forSchool && schoolName.length < 2) problems.push({ field: 'school_name', code: 'required' });
  const boardId = typeof b.boardId === 'string' && BOARD_ID.test(b.boardId) ? b.boardId : '';
  if (!forSchool && !boardId) problems.push({ field: 'board', code: 'required' });
  const stateCode = isIndianState(b.stateCode) ? (b.stateCode as string) : '';
  if (!forSchool && !stateCode) problems.push({ field: 'state', code: 'required' });
  const city = text(b.city, 100);
  const listed = Array.isArray(b.classes) ? readClassList(b.classes, problems) : null;
  const asked = Array.isArray(b.grades) ? b.grades : [];
  const grades = listed ? PROVISION_GRADES.filter((g) => listed.some((c) => c.slice(0, c.lastIndexOf('-')) === g)) : PROVISION_GRADES.filter((g) => asked.includes(g));
  if (grades.length === 0 && !(forSchool && listed)) problems.push({ field: listed ? 'classes' : 'grades', code: 'required' });
  // A listed class names its own section, so any letter is allowed; the form's count stays 1 to MAX_SECTIONS.
  const sections = listed ? Math.max(1, ...grades.map((g) => listed.filter((c) => c.startsWith(`${g}-`)).length)) : Number(b.sections);
  if (!listed && (!Number.isInteger(sections) || sections < 1 || sections > MAX_SECTIONS)) problems.push({ field: 'sections', code: 'range' });
  const session = parseSessionInput(b.session);
  if (!session.ok) problems.push({ field: 'session', code: session.code });

  const p = (typeof b.principal === 'object' && b.principal !== null ? b.principal : {}) as Record<string, unknown>;
  const principalName = text(p.name, 200);
  const principalEmail = emailKey(p.email);
  if (!forSchool && principalName.length < 2) problems.push({ field: 'principal_name', code: 'required' });
  if (!forSchool && !principalEmail) problems.push({ field: 'principal_email', code: 'email' });

  const classNames = listed ?? provisionClassNames(grades, Number.isInteger(sections) ? sections : 1);
  const chosenClasses = [...classNames, ...(opts.knownClasses ?? []).filter((k) => !classNames.some((c) => classKey(c) === classKey(k)))];
  const seen = new Set<string>(principalEmail && !forSchool ? [principalEmail] : []);
  const rawTeachers = Array.isArray(b.teachers) ? b.teachers : [];
  if (rawTeachers.length > MAX_TEACHERS) problems.push({ field: 'teacher', code: 'too_many' });
  const teachers: ProvisionInput['teachers'] = [];
  rawTeachers.slice(0, MAX_TEACHERS).forEach((t, i) => {
    const r = (typeof t === 'object' && t !== null ? t : {}) as Record<string, unknown>;
    const line = i + 1;
    const name = text(r.name, 200);
    const email = emailKey(r.email);
    const typed = text(r.className, 20) || null;
    if (!name && !text(r.email, 254) && !typed) return; // an empty row on the screen
    const cls = typed ? teacherClass(typed, chosenClasses) : null;
    const className = cls?.ok ? cls.name : typed;
    if (name.length < 2) problems.push({ field: 'teacher', code: 'name', line });
    if (!email) problems.push({ field: 'teacher', code: 'email', line });
    else if (seen.has(email)) problems.push({ field: 'teacher', code: 'email_twice', line });
    if (cls && !cls.ok) problems.push({ field: 'teacher', code: cls.code, line, options: cls.options });
    const role = r.role === undefined || r.role === '' ? 'teacher' : (SHEET_INVITE_ROLES as readonly unknown[]).includes(r.role) ? (r.role as SheetInviteRole) : null;
    if (!role) problems.push({ field: 'teacher', code: 'role', line });
    if (email) seen.add(email);
    teachers.push({ line, name, email: email ?? '', className, role: role ?? 'teacher' });
  });

  const subjects: string[] = [];
  (Array.isArray(b.subjects) ? b.subjects : []).forEach((v, i) => {
    const name = text(v, 60);
    if (name.length < 2) problems.push({ field: 'subjects', code: 'required', line: i + 1 });
    else if (!subjects.some((s) => s.toLowerCase() === name.toLowerCase())) subjects.push(name);
  });

  let students: ProvisionInput['students'] = null;
  if (typeof b.studentsCsv === 'string' && b.studentsCsv.trim()) {
    const read = readStudents(b.studentsCsv);
    if ('field' in read) problems.push(read);
    else students = read;
  }

  if (problems.length > 0 || !session.ok) return { ok: false, problems };
  return {
    ok: true,
    value: {
      schoolName,
      boardId,
      stateCode,
      city,
      grades,
      sections,
      session: session.value,
      principal: forSchool ? null : { name: principalName, email: principalEmail! },
      teachers,
      students,
      classNames,
      subjects,
    },
  };
}

// A teacher's class as typed, read against the classes chosen (W11-B): its exact name in any spelling ("6a", "6 A",
// "6-A"), or a bare grade when that grade has exactly one chosen section ("6" is 6-A when only 6-A is made). A bare
// grade with several sections is refused with those names; a class not chosen, with every chosen name.
export function teacherClass(typed: string, chosen: readonly string[]): { ok: true; name: string } | { ok: false; code: 'class' | 'class_which'; options: string[] } {
  const key = classKey(typed);
  const exact = chosen.find((c) => classKey(c) === key);
  if (exact) return { ok: true, name: exact };
  const ofGrade = chosen.filter((c) => classKey(c.slice(0, c.lastIndexOf('-'))) === key);
  if (ofGrade.length === 1) return { ok: true, name: ofGrade[0] };
  if (ofGrade.length > 1) return { ok: false, code: 'class_which', options: ofGrade };
  return { ok: false, code: 'class', options: chosen.length > 12 ? [...chosen.slice(0, 12), '…'] : [...chosen] };
}

// ---- the database ---------------------------------------------------------------------------------------------

export type InvitationOutcome = { invitationId: string | null; displayName: string; role: 'principal' | SheetInviteRole; status: 'queued' | 'already_invited'; className: string | null };
export type ProvisionResult = {
  schoolId: string;
  schoolName: string;
  newSchool: boolean;
  plan: { planId: string; name: string; modules: number } | null;
  session: { label: string; created: boolean };
  classes: { created: number; alreadyThere: number };
  // `skipped`: a school's own master sheet does not map the catalog's syllabus (C568).
  syllabus: { classesMapped: number; subjects: number; units: number; classesWithoutCatalog: number; skipped?: boolean };
  // The master sheet's subjects (C568): made, or already the school's under the same name.
  subjects: { created: number; alreadyThere: number };
  invitations: InvitationOutcome[];
  // `onRecord`: master-sheet rows (C568) left out because that student is already the school's.
  students: { imported: number; alreadyImported: boolean; onRecordGuardians: number; onRecord: number };
  guardians: { created: number; linked: number };
  jobKeys: string[];
};

export type ProvisionOutcome =
  | { ok: true; result: ProvisionResult }
  | { ok: false; reason: 'school_exists'; schoolId: string; schoolName: string }
  | { ok: false; reason: 'not_found' }
  | { ok: false; reason: 'board' }
  | { ok: false; reason: 'no_plan' }
  | { ok: false; reason: 'students'; errors: RowError[] };

// Thrown to undo a dry run's transaction: it carries what the real run would make.
export class ProvisionDryRun extends Error {
  constructor(readonly outcome: ProvisionOutcome) {
    super('dry run: undone');
    this.name = 'ProvisionDryRun';
  }
}
// Thrown to undo a run that cannot finish (the students list has errors): nothing of it is kept.
export class ProvisionRefused extends Error {
  constructor(readonly outcome: ProvisionOutcome) {
    super('provisioning refused: undone');
    this.name = 'ProvisionRefused';
  }
}

// A school's name, the same however it is spaced or capitalised.
export async function findSchoolByName(db: Sql, name: string): Promise<{ schoolId: string; name: string } | null> {
  const { rows } = await db.query(`select school_id, name from schools where lower(btrim(regexp_replace(name, '\\s+', ' ', 'g'))) = lower($1) order by created_at limit 1`, [name]);
  return rows[0] ? { schoolId: rows[0].school_id as string, name: rows[0].name as string } : null;
}

// The plan that gives a real school the most: every working module, else the most modules and plan features. Read
// from the plans table (no plan is named in the code); a retired plan or one for test schools only is never chosen.
export async function widestPlan(db: Sql): Promise<{ planId: string; name: string } | null> {
  const usable = (await listPlans(db)).filter((p) => !p.retired && !p.testSchoolsOnly);
  usable.sort((a, b) => Number(b.allWorkingModules) - Number(a.allWorkingModules) || b.moduleIds.length - a.moduleIds.length || b.features.length - a.features.length || a.planId.localeCompare(b.planId));
  return usable[0] ? { planId: usable[0].planId, name: usable[0].name } : null;
}

// The old board column the school row still carries, from the board chosen.
const BOARD_TYPE: Record<string, string> = { cbse: 'CBSE', cisce: 'ICSE', ib: 'IB' };
// The content catalog's class level of a grade: Nursery -2, LKG -1, UKG 0, then 1 to 12.
const LEVEL: Record<string, number> = { Nursery: -2, LKG: -1, UKG: 0 };
const levelOf = (grade: string) => LEVEL[grade] ?? Number(grade);
// A catalog subject id as a school's subject name: social_science → Social Science.
const subjectName = (id: string) => id.split('_').map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w)).join(' ');

async function ensureSession(db: Sql, schoolId: string, actor: Actor, wanted: ProvisionSession): Promise<{ sessionId: string; label: string; created: boolean }> {
  const setup = { schoolId, userId: actor.userId, role: actor.role };
  const current = await currentSessionId(db, schoolId);
  if (current) {
    const { rows } = await db.query(`select label from academic_sessions where session_id = $1`, [current]);
    return { sessionId: current, label: rows[0].label as string, created: false };
  }
  const added = await addSession(db, setup, wanted);
  let sessionId: string;
  let created = false;
  if (added.ok) {
    sessionId = added.session.sessionId;
    created = true;
  } else {
    const { rows } = await db.query(`select session_id from academic_sessions where school_id = $1 and lower(btrim(label)) = lower($2)`, [schoolId, wanted.label]);
    sessionId = rows[0].session_id as string;
  }
  await makeSessionCurrent(db, setup, sessionId);
  return { sessionId, label: wanted.label, created };
}

async function ensureClasses(db: Sql, schoolId: string, actor: Actor, names: string[], sessionId: string): Promise<{ created: number; alreadyThere: number }> {
  await lockSchoolClasses(db, schoolId);
  const existing = existingClassKeys((await db.query(`select name, grade, section from classes where school_id = $1`, [schoolId])).rows);
  const missing = names.filter((n) => !existing.has(classKey(n))).map((name) => {
    const cut = name.lastIndexOf('-');
    return { name, grade: name.slice(0, cut), section: name.slice(cut + 1) };
  });
  if (missing.length > 0) {
    await db.query(
      `insert into classes (school_id, name, grade, section, session_id)
       select $1, n.name, n.grade, n.section, $2::uuid from unnest($3::text[], $4::text[], $5::text[]) as n(name, grade, section)`,
      [schoolId, sessionId, missing.map((c) => c.name), missing.map((c) => c.grade), missing.map((c) => c.section)]
    );
  }
  await writeAuditLog(db, {
    schoolId,
    actorUserId: actor.userId,
    actorRole: actor.role,
    eventAction: 'class.provisioned',
    targetType: 'classes',
    afterState: { created: missing.length, already_there: names.length - missing.length, session_id: sessionId },
  });
  return { created: missing.length, alreadyThere: names.length - missing.length };
}

// Every class of the school whose grade the catalog has a published syllabus for (for everyone, the latest year and
// version of each subject) gets that syllabus's chapters and topics as its syllabus units, under a subject of the
// same name. A class and subject that already have units keep them and get none added. The catalog's board is the
// school board's id in capitals (cbse is CBSE, cisce is CISCE, a state's st-up is ST-UP).
async function mapSyllabus(db: Sql, schoolId: string, actor: Actor, boardId: string): Promise<ProvisionResult['syllabus']> {
  const classes = (await db.query(`select class_id, grade from classes where school_id = $1 and grade is not null`, [schoolId])).rows as { class_id: string; grade: string }[];
  const levels = [...new Set(classes.map((c) => levelOf(c.grade)).filter((n) => Number.isInteger(n)))];
  const versions = (
    await db.query(
      `select distinct on (v.class_level, v.subject) v.version_id, v.class_level, v.subject
         from content.syllabus_versions v
        where v.board_id = upper($1) and v.status = 'published' and v.audience = 'everyone' and v.class_level = any($2::smallint[])
        order by v.class_level, v.subject, v.academic_year desc, v.version_no desc`,
      [boardId, levels]
    )
  ).rows as { version_id: string; class_level: number; subject: string }[];
  const covered = classes.filter((c) => versions.some((v) => v.class_level === levelOf(c.grade)));
  const result = { classesMapped: 0, subjects: 0, units: 0, classesWithoutCatalog: classes.length - covered.length };
  if (versions.length === 0) return result;

  const subjects = [...new Set(versions.map((v) => subjectName(v.subject)))];
  await db.query(`insert into subjects (school_id, name) select $1, n from unnest($2::text[]) as n on conflict do nothing`, [schoolId, subjects]);
  const subjectId = new Map<string, string>(
    (await db.query(`select subject_id, lower(btrim(name)) as k from subjects where school_id = $1 and lower(btrim(name)) = any($2::text[])`, [schoolId, subjects.map((s) => s.toLowerCase())])).rows.map((r) => [r.k as string, r.subject_id as string])
  );
  const lines = (
    await db.query(
      `select c.version_id, left(c.title_en, 120) as chapter, left(coalesce(t.title_en, c.title_en), 200) as topic
         from content.chapters c left join content.topics t on t.chapter_id = c.chapter_id
        where c.version_id = any($1::uuid[])
        order by c.version_id, c.position, t.position nulls first`,
      [versions.map((v) => v.version_id)]
    )
  ).rows as { version_id: string; chapter: string; topic: string }[];

  const cls: string[] = [], sub: string[] = [], pos: number[] = [], chap: string[] = [], top: string[] = [];
  for (const c of covered) {
    for (const v of versions.filter((x) => x.class_level === levelOf(c.grade))) {
      const sid = subjectId.get(subjectName(v.subject).toLowerCase());
      if (!sid) continue;
      lines.filter((l) => l.version_id === v.version_id).forEach((l, i) => {
        cls.push(c.class_id);
        sub.push(sid);
        pos.push(i + 1);
        chap.push(l.chapter);
        top.push(l.topic);
      });
    }
  }
  const added = cls.length
    ? (
        await db.query(
          `insert into syllabus_units (school_id, class_id, subject_id, position, chapter, topic)
           select $1, n.class_id, n.subject_id, n.position, n.chapter, n.topic
             from unnest($2::uuid[], $3::uuid[], $4::int[], $5::text[], $6::text[]) as n(class_id, subject_id, position, chapter, topic)
            where not exists (select 1 from syllabus_units u where u.school_id = $1 and u.class_id = n.class_id and u.subject_id = n.subject_id)
           returning class_id`,
          [schoolId, cls, sub, pos, chap, top]
        )
      ).rows
    : [];
  result.classesMapped = new Set(added.map((r) => r.class_id as string)).size;
  result.subjects = subjects.length;
  result.units = added.length;
  await writeAuditLog(db, {
    schoolId,
    actorUserId: actor.userId,
    actorRole: actor.role,
    eventAction: 'syllabus.mapped_from_board',
    targetType: 'syllabus_units',
    afterState: { board_id: boardId, versions: versions.map((v) => v.version_id), classes: result.classesMapped, units: result.units },
  });
  return result;
}

// The master sheet's students (C568) less those the school already has: a row whose admission number is on record, or
// (with no admission number) whose name is on record in the same class. So a corrected or longer sheet uploaded again
// adds only the new children and never a second copy; a child on record is left exactly as it is. A row with its own
// problems is kept, so the problem is shown. `rowsBack`: each kept row's row in the sheet's list (1 = first child).
async function leaveOutStudentsOnRecord(db: Sql, schoolId: string, list: NonNullable<ProvisionInput['students']>): Promise<{ list: ProvisionInput['students']; rowsBack: number[]; onRecord: number }> {
  const { rows } = await db.query(
    `select lower(btrim(s.admission_no)) as a, lower(btrim(s.name)) as n, lower(btrim(c.name)) as c
       from students s left join classes c on c.class_id = s.class_id where s.school_id = $1`,
    [schoolId]
  );
  const admissions = new Set(rows.flatMap((r) => (r.a ? [r.a as string] : [])));
  const named = new Set(rows.map((r) => `${r.n}|${r.c ?? ''}`));
  const records: Record<string, string>[] = [];
  const rowErrors = new Map<number, string[]>();
  const rowsBack: number[] = [];
  list.records.forEach((rec, i) => {
    const errors = list.rowErrors.get(i + 1);
    const admission = (rec.admission_no ?? '').trim().toLowerCase();
    const onRecord = admission ? admissions.has(admission) : named.has(`${(rec.name ?? '').trim().toLowerCase()}|${(rec.class_name ?? '').trim().toLowerCase()}`);
    if (onRecord && !errors) return;
    records.push(rec);
    rowsBack.push(i + 1);
    if (errors) rowErrors.set(records.length, errors);
  });
  const onRecord = list.records.length - records.length;
  if (records.length === 0) return { list: null, rowsBack, onRecord };
  return { list: { records, rowErrors, hash: createHash('sha256').update(JSON.stringify(records)).digest('hex') }, rowsBack, onRecord };
}

// The master sheet's subjects (C568), each made once: a subject the school has under the same name (in any case, in
// use or retired) is left as it is.
async function ensureSubjects(db: Sql, schoolId: string, actor: Actor, names: string[]): Promise<ProvisionResult['subjects']> {
  if (names.length === 0) return { created: 0, alreadyThere: 0 };
  const have = new Set((await db.query(`select lower(btrim(name)) as k from subjects where school_id = $1`, [schoolId])).rows.map((r) => r.k as string));
  const missing = names.filter((n) => !have.has(n.toLowerCase()));
  if (missing.length > 0) await db.query(`insert into subjects (school_id, name) select $1, n from unnest($2::text[]) as n on conflict do nothing`, [schoolId, missing]);
  await writeAuditLog(db, { schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'subject.provisioned', targetType: 'subjects', afterState: { created: missing.length, already_there: names.length - missing.length } });
  return { created: missing.length, alreadyThere: names.length - missing.length };
}

// In the caller's transaction (withTenantContext: the founder's platform role, or for scope 'school' the school's own
// principal or school admin, whose school RLS keeps it to). The caller commits, then runs the jobs. `skipStudentsOnRecord`
// (the master sheet, C568): students the school already has are left out, not refused, so uploading again is safe.
export async function provisionSchool(
  db: Sql,
  queue: JobQueue,
  actor: Actor,
  input: ProvisionInput,
  opts: { origin: string; existingSchoolId: string | null; today?: string; scope?: ProvisionScope; skipStudentsOnRecord?: boolean }
): Promise<ProvisionOutcome> {
  const forSchool = opts.scope === 'school';
  if (forSchool && !opts.existingSchoolId) return { ok: false, reason: 'not_found' };
  // Two founders provisioning the same name at once take turns, so the second finds the first's school; two uploads of
  // one school's own sheet take turns too.
  await db.query(`select pg_advisory_xact_lock(hashtext($1))`, [forSchool ? `provision:school:${opts.existingSchoolId}` : `provision:${input.schoolName.toLowerCase()}`]);
  if (!forSchool && !(await db.query(`select 1 from boards where board_id = $1`, [input.boardId])).rows[0]) return { ok: false, reason: 'board' };

  let schoolId: string;
  let schoolName = input.schoolName;
  let plan: ProvisionResult['plan'] = null;
  const newSchool = !opts.existingSchoolId;
  if (opts.existingSchoolId) {
    const { rows } = await db.query(`select school_id, name, board_id from schools where school_id = $1`, [opts.existingSchoolId]);
    if (!rows[0]) return { ok: false, reason: 'not_found' };
    schoolId = rows[0].school_id as string;
    schoolName = rows[0].name as string;
    // A board the school already records is not changed from here (Control → Boards changes it); a school's own sheet
    // never sets one (C568).
    if (!rows[0].board_id && !forSchool && actor.role === 'super_admin') await setSchoolBoard(db, { userId: actor.userId, role: 'super_admin' }, schoolId, input.boardId);
  } else {
    if (actor.role !== 'super_admin') return { ok: false, reason: 'not_found' };
    const same = await findSchoolByName(db, input.schoolName);
    if (same) return { ok: false, reason: 'school_exists', schoolId: same.schoolId, schoolName: same.name };
    const widest = await widestPlan(db);
    if (!widest) return { ok: false, reason: 'no_plan' };
    const stateName = INDIAN_STATES.find((s) => s.code === input.stateCode)?.name ?? '';
    const { rows } = await db.query(
      `insert into schools (name, address, board, tenant_type, jurisdiction) values ($1, $2, $3::board_type, 'school', $4) returning school_id`,
      [input.schoolName, [input.city, stateName].filter(Boolean).join(', '), BOARD_TYPE[input.boardId] ?? (input.boardId.startsWith('st-') ? 'STATE' : 'OTHER'), input.stateCode]
    );
    schoolId = rows[0].school_id as string;
    await writeAuditLog(db, { schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'school.create', targetType: 'schools', targetId: schoolId, afterState: { provisioned: true } });
    await setSchoolBoard(db, { userId: actor.userId, role: 'super_admin' }, schoolId, input.boardId);
    const applied = await applyPlan(db, schoolId, widest.planId, actor, 'school provisioned in Control');
    if (!applied.ok) return { ok: false, reason: 'no_plan' };
    plan = { planId: widest.planId, name: widest.name, modules: applied.modules.length };
  }

  const session = await ensureSession(db, schoolId, actor, input.session);
  const classes = input.classNames.length > 0 ? await ensureClasses(db, schoolId, actor, input.classNames, session.sessionId) : { created: 0, alreadyThere: 0 };
  const subjects = await ensureSubjects(db, schoolId, actor, input.subjects);
  // The board the school records (for an existing school, possibly not the one on the screen).
  const recorded = (await db.query(`select board_id from schools where school_id = $1`, [schoolId])).rows[0]?.board_id as string | null;
  const syllabus: ProvisionResult['syllabus'] = forSchool
    ? { classesMapped: 0, subjects: 0, units: 0, classesWithoutCatalog: 0, skipped: true }
    : await mapSyllabus(db, schoolId, actor, recorded ?? input.boardId);

  const invitations: InvitationOutcome[] = [];
  const jobKeys: string[] = [];
  const people: { name: string; email: string; role: InvitationOutcome['role']; className: string | null }[] = [
    ...(input.principal ? [{ name: input.principal.name, email: input.principal.email, role: 'principal' as const, className: null }] : []),
    ...input.teachers.map((t) => ({ name: t.name, email: t.email, role: t.role, className: t.className })),
  ];
  for (const p of people) {
    // The route checks this first and says which row; this is the last word (a school admin invites no school admin).
    if (!canInvite(actor.role, p.role)) throw new Error('provisioning: this role may not invite that role');
    try {
      const made = await createInvitation(db, queue, { schoolId, email: p.email, displayName: p.name, role: p.role, source: 'staff', invitedBy: actor, redirectTo: `${opts.origin}/login` });
      jobKeys.push(...made.jobKeys);
      invitations.push({ invitationId: made.invitationId, displayName: p.name, role: p.role, status: 'queued', className: p.className });
    } catch (err) {
      if (!(err instanceof InvitationExistsError)) throw err;
      invitations.push({ invitationId: null, displayName: p.name, role: p.role, status: 'already_invited', className: p.className });
    }
  }

  const students = { imported: 0, alreadyImported: false, onRecordGuardians: 0, onRecord: 0 };
  const guardians = { created: 0, linked: 0 };
  let list = input.students;
  let rowsBack: number[] | null = null;
  if (list && opts.skipStudentsOnRecord) {
    const left = await leaveOutStudentsOnRecord(db, schoolId, list);
    list = left.list;
    rowsBack = left.rowsBack;
    students.onRecord = left.onRecord;
  }
  if (list) {
    const imported = await importStudentRecords(db, { schoolId, sub: actor.userId, role: actor.role }, list.records, list.hash, forSchool ? 'master-sheet.csv' : 'provisioning.csv', {
      rowErrors: list.rowErrors,
      withIds: true,
      // In Control no account of this school exists yet to name (C399): the file is recorded with no importer. A
      // school's own sheet names the person who uploaded it (C568).
      importedBy: forSchool ? actor.userId : null,
      // One guardian a phone number in the list, linked to that number's students; a number a guardian of the school
      // already has is not given a second guardian, and nothing is linked to it (C116).
      guardianFromPhone: true,
      guardianAuditAction: 'guardian.provisioned',
      ...(opts.today ? { today: opts.today } : {}),
    });
    if (imported.refused) {
      const back = rowsBack;
      throw new ProvisionRefused({ ok: false, reason: 'students', errors: back ? imported.errors.map((e) => ({ ...e, row: back[e.row - 1] ?? e.row })) : imported.errors });
    }
    students.imported = imported.importedCount;
    students.alreadyImported = imported.alreadyImported;
    if (imported.guardians) {
      guardians.created = imported.guardians.created;
      guardians.linked = imported.guardians.linked;
      students.onRecordGuardians = imported.guardians.onRecord;
    }
  }

  const result: ProvisionResult = { schoolId, schoolName, newSchool, plan, session: { label: session.label, created: session.created }, classes, syllabus, subjects, invitations, students, guardians, jobKeys };
  await writeAuditLog(db, {
    schoolId,
    actorUserId: actor.userId,
    actorRole: actor.role,
    eventAction: forSchool ? 'school.master_sheet_applied' : 'school.provisioned',
    targetType: 'schools',
    targetId: schoolId,
    afterState: {
      new_school: newSchool,
      plan: plan?.planId ?? null,
      classes_created: classes.created,
      subjects_created: subjects.created,
      students_on_record: students.onRecord,
      syllabus_units: syllabus.units,
      invitations: invitations.filter((i) => i.status === 'queued').map((i) => i.invitationId),
      students: students.imported,
      guardians: guardians.created,
    },
  });
  return { ok: true, result };
}
