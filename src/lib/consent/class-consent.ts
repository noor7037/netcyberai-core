import type { PoolClient } from 'pg';
import { writeAuditLogs } from '@/lib/audit/log';
import type { StaffRole } from '@/lib/auth/types';
import { classOrderSql } from '@/lib/classes/class-order';
import { classLabel } from '@/lib/frameworks/class-label';
import { REQUIRED_CONSENT_PURPOSES } from '@/lib/onboarding/stages';
import type { ConsentPurpose } from './gate';
import { verifyFromSignedForms } from './guardian-verification';
import { activateConsentedStudents } from './student-status';

// Consent from signed forms, a class at a time (C687). The office holds a form each parent has signed; it ticks those
// children and saves once. For each one the guardian who signed is confirmed, the consents are written and the child
// becomes active: the same rows, the same rules and the same audit as the child's own page (./gate.ts), written together.
//
// A person ticks each child. There is no "tick everyone", here or on the screen: a consent nobody gave is worse than one
// not recorded yet (docs/04 §7.2).

type Db = Pick<PoolClient, 'query'>;
export type Actor = { schoolId: string; userId: string; role: StaffRole };

// What the form asks. `school` is the pair a child needs to be active; `daily` is the parent's own choice. The other
// purposes stay on the child's page: nothing sends them today, so no form asks for them.
export const SCHOOL_PURPOSES = REQUIRED_CONSENT_PURPOSES as readonly ConsentPurpose[];
export const DAILY_PURPOSE: ConsentPurpose = 'daily_pulse';
const FORM_PURPOSES: readonly ConsentPurpose[] = [...SCHOOL_PURPOSES, DAILY_PURPOSE];
// The wording of the printed form (src/components/students/ConsentForms.tsx). A change of its meaning is a new version.
export const FORM_VERSION = 'form-v1';
export const MAX_CHILDREN = 200;
const ON_ROLL = `('active', 'pending_consent')`;

export type Said = 'yes' | 'no' | 'not_asked';
export type ConsentChild = {
  studentId: string;
  name: string;
  rollNo: string | null;
  // The guardians who can have signed, the one already confirmed first. Empty: none is linked, or `closed` is set.
  parents: { parentId: string; name: string }[];
  // Every guardian of this child was withdrawn by the office: who may sign is decided on the child's own page.
  closed: boolean;
  school: Said;
  daily: Said;
  // The day of the latest "no", for the row that shows one.
  noOn: string | null;
};
export type ConsentClass = { classId: string; name: string; children: number; waiting: number };

// Every class, with how many of its children still wait for the two consents the school needs. `noClass`: the waiting
// children in no class, as the list it links to shows them (/app/admissions/waiting).
export async function consentClasses(db: Db, schoolId: string): Promise<{ classes: ConsentClass[]; noClass: number }> {
  const { rows } = await db.query(
    `select c.class_id, c.name, c.section, count(s.student_id)::int as children,
            count(s.student_id) filter (where not public.student_required_consents_granted(s.school_id, s.student_id))::int as waiting
       from classes c left join students s on s.school_id = c.school_id and s.class_id = c.class_id and s.status in ${ON_ROLL}
      where c.school_id = $1
      group by c.class_id, c.name, c.section, c.grade
      order by ${classOrderSql('c')}, c.class_id`,
    [schoolId]
  );
  const noClass = Number(
    (await db.query(`select count(*)::int as n from students s where s.school_id = $1 and s.class_id is null and s.status = 'pending_consent'`, [schoolId])).rows[0].n
  );
  return {
    classes: (rows as { class_id: string; name: string; section: string | null; children: number; waiting: number }[]).map((r) => ({ classId: r.class_id, name: classLabel(r.name, r.section) ?? r.name, children: r.children, waiting: r.waiting })),
    noClass,
  };
}

// The latest answer for each purpose of the form: no row means the parent was never asked.
const LATEST = `select distinct on (cl.student_id, cl.purpose) cl.student_id, cl.purpose, cl.granted, (cl.created_at at time zone 'Asia/Kolkata')::date::text as day
                  from consent_ledger cl
                 where cl.school_id = $1 and cl.student_id = any($2::uuid[]) and cl.purpose::text = any($3::text[])
                 order by cl.student_id, cl.purpose, cl.created_at desc`;
type Latest = { student_id: string; purpose: ConsentPurpose; granted: boolean; day: string };
const latest = async (db: Db, schoolId: string, ids: readonly string[]): Promise<Latest[]> => (await db.query(LATEST, [schoolId, ids, FORM_PURPOSES])).rows;

const said = (rows: readonly Latest[], purposes: readonly ConsentPurpose[]): Said => {
  const of = purposes.map((p) => rows.find((r) => r.purpose === p));
  if (of.some((r) => r && !r.granted)) return 'no';
  return of.every((r) => r?.granted) ? 'yes' : 'not_asked';
};

export async function classConsent(db: Db, schoolId: string, classId: string): Promise<ConsentChild[]> {
  const students = (
    await db.query(
      `select s.student_id, s.name, s.roll_no from students s where s.school_id = $1 and s.class_id = $2 and s.status in ${ON_ROLL}
        order by nullif(regexp_replace(coalesce(s.roll_no, ''), '[^0-9]', '', 'g'), '')::numeric nulls last, s.roll_no, s.name, s.student_id`,
      [schoolId, classId]
    )
  ).rows as { student_id: string; name: string; roll_no: string | null }[];
  const ids = students.map((s) => s.student_id);
  if (ids.length === 0) return [];
  const links = (
    await db.query(
      `select m.student_id, m.parent_id, p.name, m.verification_status::text as status
         from parent_student_map m join parents p on p.school_id = m.school_id and p.parent_id = m.parent_id and p.merged_into is null
        where m.school_id = $1 and m.student_id = any($2::uuid[])
        order by (m.verification_status = 'active') desc, p.created_at, p.parent_id`,
      [schoolId, ids]
    )
  ).rows as { student_id: string; parent_id: string; name: string; status: string }[];
  const answers = await latest(db, schoolId, ids);
  return students.map((s) => {
    const own = links.filter((l) => l.student_id === s.student_id);
    const open = own.filter((l) => l.status !== 'withdrawn' && l.status !== 'tombstoned');
    const mine = answers.filter((a) => a.student_id === s.student_id);
    const no = mine.filter((a) => !a.granted).map((a) => a.day).sort();
    return {
      studentId: s.student_id,
      name: s.name,
      rollNo: s.roll_no,
      parents: open.map((l) => ({ parentId: l.parent_id, name: l.name })),
      closed: own.length > 0 && open.length === 0,
      school: said(mine, SCHOOL_PURPOSES),
      daily: said(mine, [DAILY_PURPOSE]),
      noOn: no[no.length - 1] ?? null,
    };
  });
}

// One ticked child: who signed, and what the form says yes to. `afterNo`: for which of the two the screen showed an
// earlier "no" that the person ticked over, holding a newer form.
export type SignedForm = { studentId: string; parentId: string; school: boolean; daily: boolean; afterNo: { school: boolean; daily: boolean } };
export type SaveResult = { saved: string[]; saidNo: string[]; notSaved: string[] };

export async function recordSignedForms(db: PoolClient, actor: Actor, classId: string, forms: readonly SignedForm[]): Promise<SaveResult> {
  const ids = forms.map((f) => f.studentId);
  // The children first, one after another in a fixed order, so two people saving the same class take turns.
  const here = new Set(
    (
      (await db.query(`select student_id from students where school_id = $1 and class_id = $2 and student_id = any($3::uuid[]) and status in ${ON_ROLL} order by student_id for update`, [actor.schoolId, classId, ids])).rows as { student_id: string }[]
    ).map((r) => r.student_id)
  );
  const linked = new Set(
    (
      (
        await db.query(
          `select m.parent_id, m.student_id from parent_student_map m join parents p on p.school_id = m.school_id and p.parent_id = m.parent_id and p.merged_into is null
            where m.school_id = $1 and m.student_id = any($2::uuid[]) and m.verification_status not in ('withdrawn', 'tombstoned')`,
          [actor.schoolId, ids]
        )
      ).rows as { parent_id: string; student_id: string }[]
    ).map((r) => `${r.parent_id}:${r.student_id}`)
  );
  const answers = await latest(db, actor.schoolId, ids);
  const granted = (studentId: string, purpose: ConsentPurpose) => answers.find((a) => a.student_id === studentId && a.purpose === purpose)?.granted;

  const out: SaveResult = { saved: [], saidNo: [], notSaved: [] };
  const write: { studentId: string; parentId: string; purpose: ConsentPurpose }[] = [];
  const signed: SignedForm[] = [];
  for (const f of forms) {
    const asked = [...(f.school ? SCHOOL_PURPOSES : []), ...(f.daily ? [DAILY_PURPOSE] : [])];
    // The daily update is asked on the signed form: never on its own for a child whose two are not on record.
    const signedForm = f.school || SCHOOL_PURPOSES.every((p) => granted(f.studentId, p) === true);
    if (!here.has(f.studentId) || !linked.has(`${f.parentId}:${f.studentId}`) || asked.length === 0 || !signedForm) {
      out.notSaved.push(f.studentId);
      continue;
    }
    // A "no" the person ticking has not seen (recorded after their list was read) is never turned into a yes.
    if (asked.some((p) => granted(f.studentId, p) === false && !(p === DAILY_PURPOSE ? f.afterNo.daily : f.afterNo.school))) {
      out.saidNo.push(f.studentId);
      continue;
    }
    out.saved.push(f.studentId);
    // What is already on record is not written again, so saving twice changes nothing.
    const missing = asked.filter((p) => granted(f.studentId, p) !== true);
    if (missing.length === 0) continue;
    signed.push(f);
    for (const purpose of missing) write.push({ studentId: f.studentId, parentId: f.parentId, purpose });
  }
  if (write.length === 0) return out;

  const confirmed = await verifyFromSignedForms(db, { schoolId: actor.schoolId, links: signed, actorUserId: actor.userId });
  // The way this guardian was verified goes with the consent, as it does on the child's page.
  const { rows } = await db.query(
    `insert into consent_ledger (school_id, student_id, purpose, granted, verification_method, evidence_ref, actor_user_id, notice_version)
     select $1, w.student_id, w.purpose::consent_purpose, true, coalesce(m.verification_method, 'school_attested'), 'parent:' || w.parent_id, $5, $6
       from unnest($2::uuid[], $3::uuid[], $4::text[]) as w(student_id, parent_id, purpose)
       join parent_student_map m on m.school_id = $1 and m.parent_id = w.parent_id and m.student_id = w.student_id and m.verification_status = 'active'
     returning consent_id, student_id, purpose, substring(evidence_ref from 8) as parent_id`,
    [actor.schoolId, write.map((w) => w.studentId), write.map((w) => w.parentId), write.map((w) => w.purpose), actor.userId, FORM_VERSION]
  );
  if (rows.length !== write.length) throw new Error('a consent was not written');
  // Ids only, never a name (C41): one row for each guardian confirmed and each consent, as on the child's page.
  await writeAuditLogs(
    db,
    confirmed.map((l) => ({ schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'guardian_verification.active', targetType: 'parent_student_map', targetId: `${l.parentId}:${l.studentId}`, afterState: { method: 'school_attested', evidence: 'signed_form', studentId: l.studentId, parentId: l.parentId } }))
  );
  await writeAuditLogs(
    db,
    (rows as { consent_id: string; student_id: string; purpose: string; parent_id: string }[]).map((r) => ({
      schoolId: actor.schoolId,
      actorUserId: actor.userId,
      actorRole: actor.role,
      eventAction: 'consent.granted',
      targetType: 'consent_ledger',
      targetId: r.consent_id,
      afterState: { studentId: r.student_id, purpose: r.purpose, parentId: r.parent_id, from: 'signed_form' },
    }))
  );
  await activateConsentedStudents(db, { schoolId: actor.schoolId, studentIds: signed.map((f) => f.studentId), actorUserId: actor.userId, actorRole: actor.role });
  return out;
}

// What the screen sends: each child once, with who signed and at least one box ticked.
export function parseSignedForms(body: Record<string, unknown> | null, isUuid: (v: unknown) => v is string): SignedForm[] | null {
  const list = body?.children;
  if (!Array.isArray(list) || list.length === 0 || list.length > MAX_CHILDREN) return null;
  const out: SignedForm[] = [];
  for (const c of list as unknown[]) {
    const x = (typeof c === 'object' && c !== null ? c : {}) as Record<string, unknown>;
    if (!isUuid(x.studentId) || !isUuid(x.parentId) || (x.school !== true && x.daily !== true) || out.some((f) => f.studentId === x.studentId)) return null;
    const no = (typeof x.afterNo === 'object' && x.afterNo !== null ? x.afterNo : {}) as Record<string, unknown>;
    out.push({ studentId: x.studentId, parentId: x.parentId, school: x.school === true, daily: x.daily === true, afterNo: { school: no.school === true, daily: no.daily === true } });
  }
  return out;
}
