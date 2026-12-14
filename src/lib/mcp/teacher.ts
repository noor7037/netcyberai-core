import { withTenantContext } from '@/lib/auth/db';
import type { SessionClaims } from '@/lib/auth/types';
import type { Step } from '@/lib/agent/types';

// Slice 2B (docs/47): a teacher's assistant, when the principal allows it. A teacher's assistant works only inside the
// teacher's own classes (teacher_own_class_ids(): the classes they teach a subject in, or are class teacher of), more
// narrowly than the School app itself, which shows a teacher some whole-school lists. Three locks, each enough alone
// for what it covers:
//   1. routes: only those below, chosen one by one for a teacher's day. Contacts, fees, admissions, messages to
//      families, compliance, settings, setup and staff records are never open to a teacher's assistant;
//   2. what is asked: a class or a student named in a step (a path value, a filter or a field) must be the teacher's
//      own, and may not be carried over from an earlier step ($N), whose class nobody checked;
//   3. what comes back: any row that names another class or another class's student is dropped before redaction.
// test/mcp/teacher.test.ts runs every route here as a teacher with a second class in the school and checks that none
// of it comes back.

export const TEACHER_READS: ReadonlySet<string> = new Set([
  'GET attendance',
  'GET attendance/chronic',
  'GET classes',
  'GET curriculum-gap',
  'GET early-warning',
  'GET events',
  'GET exams',
  'GET exams/:examId/classes/:classId',
  'GET exams/hpc/:classId',
  'GET exams/papers/:paperId',
  'GET exams/papers/:paperId/insights',
  'GET exams/progress/:studentId',
  'GET followups',
  'GET homework',
  'GET homework/:homeworkId/sections',
  'GET homework/targets/:targetId',
  'GET learning-genome',
  'GET learning-genome/:studentId',
  'GET ptm',
  'GET pulse-drafts',
  'GET recovery',
  'GET staff/leave',
  'GET students',
  'GET students/:studentId',
  'GET students/data-check',
  'GET subjects',
  'GET subjects/assignments',
  'GET syllabus',
  'GET syllabus/coverage',
  'GET syllabus/library',
  'GET tickets',
  'GET tickets/:ticketId',
  'GET timetable',
]);

// What a teacher's assistant may draft: a teacher's own record-keeping. Each still waits for a person in the School
// app; a tier-2 route (a paper's marks) waits for the principal.
export const TEACHER_WRITES: ReadonlySet<string> = new Set([
  'PUT syllabus',
  'POST homework',
  'PATCH homework/:homeworkId',
  'POST homework/:homeworkId/sections',
  'PUT homework/targets/:targetId',
  'POST exams/papers/:paperId',
  'POST followups',
  'POST followups/:followupId',
  'POST subjects/assignments/requests',
  'PUT subjects/assignments/requests',
  'POST staff/leave',
  'POST tickets',
  'POST tickets/:ticketId/messages',
]);

// `classNames`: the own classes' names, for a list of class names a route gives as one string (events, PTMs).
export type TeacherScope = { classes: ReadonlySet<string>; students: ReadonlySet<string>; userId: string; classNames?: ReadonlySet<string> };

export const isTeacher = (claims: SessionClaims): boolean => claims.role === 'teacher';

// The teacher's own classes and the students in them, read as the teacher (the database's own rule).
export async function teacherScope(claims: SessionClaims): Promise<TeacherScope> {
  const row = await withTenantContext(claims, async (db) =>
    (
      await db.query(
        `select coalesce(public.teacher_own_class_ids(), '{}'::uuid[])::text[] as classes,
                coalesce((select array_agg(s.student_id::text) from students s where s.school_id = $1 and s.class_id = any(public.teacher_own_class_ids())), '{}'::text[]) as students,
                coalesce((select array_agg(c.name) from classes c where c.school_id = $1 and c.class_id = any(public.teacher_own_class_ids())), '{}'::text[]) as names`,
        [claims.schoolId]
      )
    ).rows[0]
  );
  return { classes: new Set((row?.classes ?? []) as string[]), students: new Set((row?.students ?? []) as string[]), userId: claims.sub, classNames: new Set((row?.names ?? []) as string[]) };
}

const CLASS_KEY = /^(class|section)(_?id|Id)s?$|^classIds?$|^class$/;
const STUDENT_KEY = /^student(_?id|Id)s?$/;
const TEACHER_KEY = /^teacher(User)?(_?id|Id)$|^user(_?id|Id)$/;
const STEP_REF = /^\s*\$\d+/;

// Why a teacher's step is refused, or null. Walks the step's path values, filters and fields, nested too.
export function teacherStepRefusal(scope: TeacherScope, step: Pick<Step, 'params' | 'query' | 'body'>): string | null {
  let why: string | null = null;
  const check = (key: string, v: unknown, depth: number): void => {
    if (why) return;
    // Deeper than any route reads: refused, never passed unchecked.
    if (depth > 8) {
      why = 'that request is nested too deeply';
      return;
    }
    if (Array.isArray(v)) return v.forEach((x) => check(key, x, depth + 1));
    if (v && typeof v === 'object') return Object.entries(v).forEach(([k, x]) => check(k, x, depth + 1));
    if (typeof v !== 'string' || v === '') return;
    const kind = CLASS_KEY.test(key) ? 'class' : STUDENT_KEY.test(key) ? 'student' : TEACHER_KEY.test(key) ? 'teacher' : null;
    if (!kind) return;
    if (STEP_REF.test(v)) why = `a ${kind} must be named directly, not carried over from an earlier step`;
    else if (kind === 'class' && !scope.classes.has(v)) why = 'that class is not one of your own classes';
    else if (kind === 'student' && !scope.students.has(v)) why = 'that student is not in one of your own classes';
    else if (kind === 'teacher' && v !== scope.userId) why = 'you may ask only about your own timetable and records';
  };
  check('', step.params ?? {}, 0);
  check('', step.query ?? {}, 0);
  check('', step.body ?? {}, 0);
  return why;
}

const CLASS_OUT = ['class_id', 'classId'];
const STUDENT_OUT = ['student_id', 'studentId'];
// A list named for classes or students whose rows carry a bare `id` (choices such as { classes: [{ id, name }] }).
const CLASS_LIST = /^(classes|classChoices|class_choices|sections)$/;
const STUDENT_LIST = /^(students|roll|children)$/;
const foreign = (scope: TeacherScope, o: Record<string, unknown>, listKey: string): boolean =>
  CLASS_OUT.some((k) => typeof o[k] === 'string' && !scope.classes.has(o[k] as string)) ||
  STUDENT_OUT.some((k) => typeof o[k] === 'string' && !scope.students.has(o[k] as string)) ||
  (typeof o.id === 'string' && CLASS_LIST.test(listKey) && !scope.classes.has(o.id)) ||
  (typeof o.id === 'string' && STUDENT_LIST.test(listKey) && !scope.students.has(o.id));

export const NOT_YOURS = { note: 'not one of your own classes' } as const;

// The answer with every row of another class, or of a student in another class, taken out. An answer, or a part of
// one, that is about another class becomes NOT_YOURS.
export function keepOwn(scope: TeacherScope, value: unknown, depth = 0, key = ''): unknown {
  // Deeper than any answer goes: dropped, never passed unfiltered.
  if (depth > 12) return null;
  // A route that names its classes in one string ("6-A, 7-B": events, PTMs) keeps only the teacher's own.
  if (key === 'classes' && typeof value === 'string' && scope.classNames) {
    return value.split(/\s*,\s*/).filter((n) => scope.classNames!.has(n)).join(', ');
  }
  if (Array.isArray(value)) {
    return value
      .filter((v) => !(v && typeof v === 'object' && !Array.isArray(v) && foreign(scope, v as Record<string, unknown>, key)))
      .map((v) => keepOwn(scope, v, depth + 1, key));
  }
  if (value && typeof value === 'object') {
    if (foreign(scope, value as Record<string, unknown>, '')) return NOT_YOURS;
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, keepOwn(scope, v, depth + 1, k)]));
  }
  return value;
}
