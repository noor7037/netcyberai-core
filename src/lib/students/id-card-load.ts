import { signedDocumentUrl } from '@/lib/capture/storage';
import { generateQrSvg } from '@/lib/capture/qr';
import type { ReadStored } from '@/lib/documents/certificates';
import type { Sql } from '@/lib/jobs/types';
import { loadSchoolBrand, logoAddress } from '@/lib/school/branding';
import { sniffImageType } from '@/lib/storage/file-storage';
import { DEFAULT_ID_CARD_TEMPLATE, isIdCardTemplate, toIdCardStudent, type IdCardSchool, type IdCardStudent, type IdCardStudentRow, type IdCardTemplate } from './id-card';

// The database reads behind the student ID card (C565). Every read runs in the caller's tenant context (RLS), for the
// session's own school; a row the person may not read is simply not on the card.

// The student's latest passport photograph (captured_documents, an image), as a short-lived signed address, or null
// when there is none or the storage cannot give one now.
const PHOTO_SQL = `(select d.storage_path from captured_documents d
   where d.school_id = s.school_id and d.student_id = s.student_id and d.doc_type = 'student_photograph' and d.mime_type like 'image/%'
   order by d.uploaded_at desc limit 1)`;
// One guardian's phone, for the back of the card: the first linked guardian, in a fixed order.
const PHONE_SQL = `(select p.phone from parent_student_map m join parents p on p.school_id = m.school_id and p.parent_id = m.parent_id
   where m.school_id = s.school_id and m.student_id = s.student_id order by p.created_at, p.parent_id limit 1)`;

type Row = IdCardStudentRow & { photo_path: string | null };

async function photoUrlOf(path: string | null): Promise<string | null> {
  if (!path) return null;
  try {
    return await signedDocumentUrl(path);
  } catch {
    return null;
  }
}

async function toStudents(rows: Row[]): Promise<IdCardStudent[]> {
  return Promise.all(rows.map(async (r) => toIdCardStudent(r, await photoUrlOf(r.photo_path))));
}

const SELECT = `select s.student_id, s.name, s.admission_no, s.roll_no, s.dob::text as dob, c.name as class_name, c.grade, c.section,
    ${PHONE_SQL} as guardian_phone, ${PHOTO_SQL} as photo_path
  from students s left join classes c on c.school_id = s.school_id and c.class_id = s.class_id`;

export async function cardStudent(db: Sql, schoolId: string, studentId: string): Promise<IdCardStudent | null> {
  const rows = (await db.query(`${SELECT} where s.school_id = $1 and s.student_id = $2`, [schoolId, studentId])).rows as Row[];
  return rows[0] ? (await toStudents(rows))[0] : null;
}

// A class's current students that hold an active card, in roll order, each with its card's QR code.
export type ClassCard = { student: IdCardStudent; qrSvg: string };
export async function classCards(db: Sql, schoolId: string, classId: string): Promise<{ cards: ClassCard[]; withoutCard: number }> {
  const rows = (await db.query(
    `${SELECT.replace('select s.student_id', 'select t.token, s.student_id')}
     left join student_qr_tokens t on t.school_id = s.school_id and t.student_id = s.student_id and t.revoked_at is null
     where s.school_id = $1 and s.class_id = $2 and s.status in ('active', 'pending_consent')
     order by nullif(regexp_replace(coalesce(s.roll_no, ''), '\\D', '', 'g'), '')::numeric nulls last, s.name`,
    [schoolId, classId]
  )).rows as (Row & { token: string | null })[];
  const holding = rows.filter((r) => r.token);
  const students = await toStudents(holding);
  const cards = await Promise.all(holding.map(async (r, i) => ({ student: students[i], qrSvg: await generateQrSvg(r.token as string) })));
  return { cards, withoutCard: rows.length - holding.length };
}

// The school's side of every card: its name and logo (C235-B), the principal's signature as the certificates keep it
// (certificate_signatures, readable by the principal and the school admin only; anyone else's card is drawn without
// it), and the current session.
export async function cardSchool(db: Sql, schoolId: string, read: ReadStored): Promise<IdCardSchool> {
  const brand = await loadSchoolBrand(db, schoolId);
  const session = (await db.query(
    `select label, end_date::text as end_date from academic_sessions where school_id = $1 order by is_current desc, start_date desc limit 1`,
    [schoolId]
  )).rows[0] as { label: string; end_date: string } | undefined;
  let signatureSrc: string | null = null;
  try {
    const sig = (await db.query(
      `select g.storage_key from certificate_signatures g join users u on u.school_id = g.school_id and u.user_id = g.user_id
       where g.school_id = $1 and u.role = 'principal' order by g.uploaded_at desc limit 1`,
      [schoolId]
    )).rows[0] as { storage_key: string } | undefined;
    const bytes = sig ? await read(sig.storage_key) : null;
    if (bytes && sniffImageType(bytes) === 'image/png') signatureSrc = `data:image/png;base64,${Buffer.from(bytes).toString('base64')}`;
  } catch {
    signatureSrc = null;
  }
  return {
    name: brand?.name ?? '',
    logoUrl: brand ? logoAddress(brand.logoVersion, schoolId) : null,
    signatureSrc,
    sessionLabel: session?.label ?? null,
    validTill: session?.end_date ?? null,
  };
}

// The design the school chose (the Students settings, C565), and the settings revision a change is saved against.
export async function cardTemplateOf(db: Sql, schoolId: string): Promise<{ template: IdCardTemplate; revision: number }> {
  const row = (await db.query(`select setting_values ->> 'id_card_template' as t, revision from school_settings where school_id = $1 and module_id = 'students'`, [schoolId])).rows[0];
  return { template: isIdCardTemplate(row?.t) ? row.t : DEFAULT_ID_CARD_TEMPLATE, revision: Number(row?.revision ?? 0) };
}
