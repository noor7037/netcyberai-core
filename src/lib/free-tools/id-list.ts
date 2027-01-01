import { toIsoDate } from '@/lib/certificates/bulk';
import { toIdCardStudent, type IdCardStudent } from '@/lib/students/id-card';
import { classOf, spellMonth, type StudentList } from './list/columns';

// A pasted class list as identity cards, and the school's photo files matched to the children.

export const MAX_CARDS = 300;

export interface CardList {
  students: IdCardStudent[];
  problems: string[];
}

export function cardsFrom(list: StudentList, photos: ReadonlyMap<string, string>, id = ''): CardList {
  const problems: string[] = [];
  const students = list.rows
    .filter(({ row, v }) => v.name || (problems.push(`Row ${row} has no name and was left out.`), false))
    .slice(0, MAX_CARDS)
    .map(({ row, v }) => {
      const dob = v.dob ? toIsoDate(spellMonth(v.dob)) : null;
      if (v.dob && !dob) problems.push(`Row ${row}, ${v.name}: the date “${v.dob}” was not read, so it is left off the card.`);
      const s = toIdCardStudent(
        { student_id: id, name: v.name ?? '', admission_no: v.admissionNo ?? null, roll_no: v.rollNo ?? null, dob, class_name: classOf(v) || null, grade: null, section: null, blood_group: (v.bloodGroup ?? '').replace(/\s|ve$/gi, '').replace(/positive|pos/i, '+').replace(/negative|neg/i, '-') || null, guardian_phone: v.phone ?? null },
        null,
      );
      return { ...s, photoUrl: photoOf(s, photos) };
    });
  return { students, problems };
}

const key = (s: string) => s.normalize('NFC').toLowerCase().replace(/\.[a-z]{3,4}$/, '').replace(/[^\p{L}\p{M}\p{N}]/gu, '');
export const photoKey = key;

// A photo belongs to a child when the file is named with the admission number, the name, or the class and roll number.
export function photoOf(s: IdCardStudent, photos: ReadonlyMap<string, string>): string | null {
  for (const k of [s.admissionNo, s.name, s.classLabel && s.rollNo ? `${s.classLabel} ${s.rollNo}` : null, s.admissionNo ? null : s.rollNo]) {
    const hit = k ? photos.get(key(k)) : undefined;
    if (hit) return hit;
  }
  return null;
}
export const matchedKeys = (students: readonly IdCardStudent[], photos: ReadonlyMap<string, string>): Set<string> => new Set([...photos].filter(([, src]) => students.some((s) => s.photoUrl === src)).map(([k]) => k));
