import { NextRequest, NextResponse } from 'next/server';
import { requireAppSession, canWriteMasterData } from '@/lib/auth/require-app-session';
import { withTenantContext } from '@/lib/auth/db';
import { sessionErrorResponse } from '@/lib/auth/session-error-response';
import { writeAuditLog } from '@/lib/audit/log';
import { assertRowsAffected, NoRowsAffectedError } from '@/lib/db/rows';
import { isForeignKeyViolation } from '@/lib/db/pg-errors';
import { findRollClash, isRollClashViolation, ROLL_RACE_TEXT } from '@/lib/students/roll-clash';
import { checkDate, validationError } from '@/lib/errors/catalogue';
import { ruleError } from '@/lib/frameworks/route';
import { readGender } from '@/lib/students/gender';
import { indiaDate, isIsoDate } from '@/lib/time/india';

export async function GET(req: NextRequest, { params }: { params: { studentId: string } }) {
  const guard = await requireAppSession(req);
  if ('error' in guard) return guard.error;

  try {
    const student = await withTenantContext(guard.claims, async (client) => {
      const { rows } = await client.query(
        `select s.student_id, s.admission_no, s.name, s.class_id, c.name as class_name,
                s.roll_no, s.dob::text as dob, s.gender, s.joined_on::text as joined_on, s.status, s.created_at, s.updated_at
         from students s
         left join classes c on c.school_id = s.school_id and c.class_id = s.class_id
         where s.school_id = $1 and s.student_id = $2`,
        [guard.claims.schoolId, params.studentId]
      );
      return rows[0] ?? null;
    });
    if (!student) return NextResponse.json({ error: 'not found' }, { status: 404 });
    return NextResponse.json({ student });
  } catch (err) {
    const resp = sessionErrorResponse(err);
    if (resp) return resp;
    throw err;
  }
}

// Gender: the office only (C222, C224), Aadhaar's set or "not given" (src/lib/students/gender.ts).
// The joining date (C696): the principal and the school admin, who are the only writers here; empty is "already here".
const EDITABLE_FIELDS = ['name', 'admissionNo', 'classId', 'rollNo', 'dob', 'gender', 'joinedOn'] as const;
const COLUMN_FOR: Record<(typeof EDITABLE_FIELDS)[number], string> = {
  name: 'name',
  admissionNo: 'admission_no',
  classId: 'class_id',
  rollNo: 'roll_no',
  dob: 'dob',
  gender: 'gender',
  joinedOn: 'joined_on',
};

// Status is deliberately not accepted here -- same reason as POST /students:
// the status follows the consent ledger (C142, src/lib/consent/student-status.ts).
export async function PATCH(req: NextRequest, { params }: { params: { studentId: string } }) {
  const guard = await requireAppSession(req);
  if ('error' in guard) return guard.error;
  if (!canWriteMasterData(guard.claims.role)) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'invalid body' }, { status: 400 });
  }

  const setClauses: string[] = [];
  const values: unknown[] = [];
  for (const field of EDITABLE_FIELDS) {
    if (field in body) {
      if (field === 'name' && !String(body.name ?? '').trim()) {
        return NextResponse.json(validationError('required', { field: 'student_name' }), { status: 400 });
      }
      if (field === 'dob' && typeof body.dob === 'string' && body.dob) {
        const problem = checkDate(body.dob, 'dob', { notAfter: new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date()) });
        if (problem) return NextResponse.json(problem, { status: 400 });
      }
      // At most a year ahead: a child admitted for next session.
      if (field === 'joinedOn' && body.joinedOn && !(typeof body.joinedOn === 'string' && isIsoDate(body.joinedOn) && Date.parse(body.joinedOn) - Date.parse(indiaDate()) <= 366 * 86_400_000)) return ruleError(400, 'not_sent_properly');
      if (field === 'gender') {
        const g = readGender(body.gender, guard.claims.role);
        if (!g.ok) return g.reason === 'not_allowed' ? ruleError(403, 'not_allowed') : ruleError(400, 'not_sent_properly');
        if (g.value === null) continue;
        values.push(g.value);
        setClauses.push(`${COLUMN_FOR[field]} = $${values.length}`);
        continue;
      }
      values.push(body[field] === '' ? null : body[field]);
      setClauses.push(`${COLUMN_FOR[field]} = $${values.length}`);
    }
  }
  if (setClauses.length === 0) {
    return NextResponse.json(validationError('nothing_to_save'), { status: 400 });
  }
  setClauses.push('updated_at = now()');

  try {
    const student = await withTenantContext(guard.claims, async (client) => {
      const before = await client.query(
        `select student_id, class_id, roll_no from students where school_id = $1 and student_id = $2`,
        [guard.claims.schoolId, params.studentId]
      );
      if (!before.rows[0]) return null;
      // A roll number is one student's in a class (W14-H): checked when the class or the roll changes.
      if ('classId' in body || 'rollNo' in body) {
        const nextClass = 'classId' in body ? (body.classId || null) : before.rows[0].class_id;
        const nextRoll = 'rollNo' in body ? (typeof body.rollNo === 'string' ? body.rollNo.trim() || null : null) : before.rows[0].roll_no;
        const clash = await findRollClash(client, guard.claims.schoolId, nextClass, nextRoll, params.studentId);
        if (clash) return { clash };
      }

      values.push(guard.claims.schoolId, params.studentId);
      const result = await client.query(
        `update students set ${setClauses.join(', ')}
         where school_id = $${values.length - 1} and student_id = $${values.length}
         returning student_id, admission_no, name, class_id, roll_no, dob::text as dob, gender, joined_on::text as joined_on, status, updated_at`,
        values
      );
      assertRowsAffected(result, `student ${params.studentId} update matched 0 rows`);
      const row = result.rows[0];
      // Which details changed and the class, never a name, a date of birth or a gender (C224).
      await writeAuditLog(client, {
        schoolId: guard.claims.schoolId,
        actorUserId: guard.claims.sub,
        actorRole: guard.claims.role,
        eventAction: 'student.update',
        targetType: 'students',
        targetId: row.student_id,
        beforeState: { classId: before.rows[0].class_id },
        afterState: { changed: EDITABLE_FIELDS.filter((f) => f in body), classId: row.class_id },
      });
      return row;
    });
    if (!student) return NextResponse.json({ error: 'not found' }, { status: 404 });
    if ('clash' in student) return NextResponse.json({ error: `The change was not saved: ${student.clash}.` }, { status: 409 });
    return NextResponse.json({ student });
  } catch (err) {
    if (isRollClashViolation(err)) return NextResponse.json({ error: ROLL_RACE_TEXT }, { status: 409 });
    if (isForeignKeyViolation(err)) {
      return NextResponse.json(validationError('class_not_in_school'), { status: 400 });
    }
    if (err instanceof NoRowsAffectedError) {
      return NextResponse.json({ error: 'not found' }, { status: 404 });
    }
    const resp = sessionErrorResponse(err);
    if (resp) return resp;
    throw err;
  }
}
