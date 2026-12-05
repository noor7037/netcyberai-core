import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { randomUUID } from 'crypto';
import { NextRequest } from 'next/server';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';

// The master sheet (Decision Log C568) through its two real routes on the whole schema (the harness database): Control's
// (the founder) and a school's own (its principal, in Setup). Uploading the sheet again is safe: what is there is left
// as it is and only new rows are added. As in provisioning.test.ts, only the running of the invite jobs is replaced.
// Every name and number is made up.

vi.mock('@/lib/jobs/handlers', () => ({ kickJobs: async () => undefined }));
vi.mock('next/cache', () => ({ revalidatePath: () => undefined }));

import { signAccessToken } from '@/lib/auth/jwt';
import { ACCESS_COOKIE } from '@/lib/auth/cookies';
import { POST as controlPost, GET as controlGet } from '@/app/api/control/onboarding/master-sheet/route';
import { POST as schoolPost, GET as schoolGet } from '@/app/api/app/setup/master-sheet/route';
import { SHEET_COLUMNS, type SheetTab } from '@/lib/onboarding/master-sheet';
import { MODULE_REGISTRY } from '@/lib/contracts/modules';

const PLATFORM = 'e6800000-0000-4000-8000-000000000001';
const OTHER = 'e6800000-0000-4000-8000-000000000002';
const FOUNDER = 'e6800000-0000-4000-8000-0000000000f1';
const OTHER_PRINCIPAL = 'e6800000-0000-4000-8000-0000000000a1';
const OTHER_OFFICE = 'e6800000-0000-4000-8000-0000000000a2';
const OTHER_CLASS = 'e6800000-0000-4000-8000-0000000000c1';
const OTHER_TEACHER = 'e6800000-0000-4000-8000-0000000000a3';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
let founder = '';
let principal = '';
let office = '';

async function cookieFor(sub: string, role: string, schoolId: string | null) {
  const token = await signAccessToken({ sub, role: role as never, schoolId, membershipId: schoolId ? randomUUID() : null, tokenVersion: 0, aal: role === 'super_admin' ? 'aal2' : 'aal1', sessionId: randomUUID() });
  return `${ACCESS_COOKIE}=${token}`;
}
const rows = async (sql: string, params: unknown[] = []) => (await db.pg.query(sql, params)).rows;
const n = async (sql: string, params: unknown[] = []) => Number((await rows(`select count(*)::int as n from ${sql}`, params))[0].n);

// The tabs as CSV files, one a tab, as Google Sheets downloads them.
const csv = (tab: SheetTab, data: string[][]) => {
  const lines = [SHEET_COLUMNS[tab].map((c) => c.header), ...data].map((r) => r.map((c) => (/[",]/.test(c) ? `"${c}"` : c)).join(','));
  return new File([lines.join('\n')], `Sunrise - ${tab[0].toUpperCase()}${tab.slice(1)}.csv`, { type: 'text/csv' });
};
const SCHOOL = [['Lotus Valley School', 'cbse', 'Karnataka', 'Hubballi', '2026-27', '', '', 'Kavya Nair', 'kavya@lotus.example']];
const CLASSES = [['3', 'A'], ['3', 'B'], ['4', 'A']];
const TEACHERS = [['Arjun Rao', 'arjun@lotus.example', 'teacher', '3-A']];
const STUDENTS = [
  ['Diya Shah', '3', 'A', 'L-1', '1', '2018-06-01', 'Neha Shah', 'mother', '9811000001', ''],
  ['Eshan Gill', '3', 'B', '', '', '', '', '', '9811000002', ''],
];
const sheet = (over: Partial<Record<SheetTab, string[][]>> = {}) => {
  const tabs: Partial<Record<SheetTab, string[][]>> = { school: SCHOOL, classes: CLASSES, subjects: [['Mathematics'], ['EVS']], teachers: TEACHERS, students: STUDENTS, ...over };
  return Object.entries(tabs).map(([t, d]) => csv(t as SheetTab, d!));
};
function upload(route: typeof controlPost, cookie: string, files: File[], fields: Record<string, string> = {}) {
  const form = new FormData();
  for (const f of files) form.append('files', f);
  for (const [k, v] of Object.entries(fields)) form.append(k, v);
  const path = route === controlPost ? '/api/control/onboarding/master-sheet' : '/api/app/setup/master-sheet';
  return route(new NextRequest(`https://www.netcyberai.test${path}`, { method: 'POST', body: form, headers: { cookie } }));
}

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  process.env.DATABASE_URL = db.url;
  process.env.DB_POOL_MAX = '1';
  process.env.APP_SESSION_SECRET = 'test-only-secret-for-master-sheet-tests-0123456789';
  await db.pg.exec(`
    insert into schools (school_id, name, jurisdiction, board_id) values ('${PLATFORM}', 'NetCyberAI', 'IN-KA', null), ('${OTHER}', 'Old Name School', 'IN-DL', 'cbse');
    insert into users (user_id, school_id, email, role, display_name) values
      ('${FOUNDER}', '${PLATFORM}', 'founder@netcyberai.example', 'super_admin', 'Founder'),
      ('${OTHER_PRINCIPAL}', '${OTHER}', 'p@other.example', 'principal', 'Other Principal'),
      ('${OTHER_OFFICE}', '${OTHER}', 'o@other.example', 'school_admin', 'Other Office'),
      ('${OTHER_TEACHER}', '${OTHER}', 't@other.example', 'teacher', 'Other Teacher');
    insert into school_module_entitlements (school_id, module_id, enabled, source)
      select '${OTHER}', m, true, 'plan' from unnest(array[${MODULE_REGISTRY.map((m) => `'${m.id}'`).join(', ')}]) m on conflict (school_id, module_id) do update set enabled = true;
    insert into classes (class_id, school_id, name, grade, section) values ('${OTHER_CLASS}', '${OTHER}', '9-C', '9', 'C');
  `);
  founder = await cookieFor(FOUNDER, 'super_admin', null);
  principal = await cookieFor(OTHER_PRINCIPAL, 'principal', OTHER);
  office = await cookieFor(OTHER_OFFICE, 'school_admin', OTHER);
}, 180_000);

afterAll(async () => {
  await (await import('@/lib/auth/db')).endPool();
  await db?.stop();
});

let schoolId = '';
const lotus = async () => (await rows(`select school_id from schools where name = 'Lotus Valley School'`))[0]?.school_id as string | undefined;

describe('Control: upload the master sheet', () => {
  it('only NetCyberAI staff: a principal is refused the template and the upload', async () => {
    expect((await controlGet(new NextRequest('https://www.netcyberai.test/api/control/onboarding/master-sheet', { headers: { cookie: principal } }))).status).toBe(403);
    expect((await upload(controlPost, principal, sheet(), { dryRun: '1' })).status).toBe(403);
  });

  it('the template downloads as an .xlsx', async () => {
    const res = await controlGet(new NextRequest('https://www.netcyberai.test/api/control/onboarding/master-sheet', { headers: { cookie: founder } }));
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('spreadsheetml');
    expect(Buffer.from(await res.arrayBuffer()).subarray(0, 2).toString()).toBe('PK');
  });

  it('problems are said at their tab, row and column, and nothing is made', async () => {
    const res = await upload(controlPost, founder, sheet({ teachers: [['Arjun Rao', 'not-an-email', '', '7-A']] }), { dryRun: '1' });
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.problems).toEqual([
      { tab: 'teachers', row: 2, column: 'Email', code: 'email' },
      { tab: 'teachers', row: 2, column: 'Class teacher of', code: 'class', options: ['3-A', '3-B', '4-A'] },
    ]);
    expect(await lotus()).toBeUndefined();
  });

  it('a row the student importer refuses is said at its Students row, and nothing is made', async () => {
    const res = await upload(controlPost, founder, sheet({ students: [STUDENTS[0], ['Twin', '3', 'A', 'L-1', '', '', '', '', '', '']] }));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.problems).toEqual([{ tab: 'students', row: 3, code: 'import', detail: expect.stringContaining('also on row 1') }]);
    expect(await lotus()).toBeUndefined();
  });

  it('Check counts what would be made and keeps none of it', async () => {
    const res = await upload(controlPost, founder, sheet(), { dryRun: '1' });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.dryRun).toBe(true);
    expect(body.counts).toEqual({ school: 1, classes: 3, subjects: 2, teachers: 1, students: 2 });
    expect(body.result).toMatchObject({ newSchool: true, classes: { created: 3 }, subjects: { created: 2 }, students: { imported: 2, onRecord: 0 } });
    expect(await lotus()).toBeUndefined();
  });

  it('Apply makes the school and everything on the sheet', async () => {
    const res = await upload(controlPost, founder, sheet());
    expect(res.status).toBe(201);
    schoolId = (await lotus())!;
    expect(schoolId).toBeTruthy();
    expect(await n(`classes where school_id = $1`, [schoolId])).toBe(3);
    expect((await rows(`select name from subjects where school_id = $1 order by name`, [schoolId])).map((r: { name: string }) => r.name)).toEqual(['EVS', 'Mathematics']);
    expect(await n(`staff_invitations where school_id = $1`, [schoolId])).toBe(2);
    expect(await n(`students where school_id = $1`, [schoolId])).toBe(2);
    expect(await n(`parents p join parent_student_map m using (parent_id) join students s using (student_id) where s.admission_no = 'L-1' and s.school_id = $1 and p.phone = '9811000001'`, [schoolId])).toBe(1);
  });

  it('the same sheet again: the school is named, then added to, and nothing is made twice', async () => {
    const again = await upload(controlPost, founder, sheet());
    expect(again.status).toBe(409);
    expect((await again.json()).schoolId).toBe(schoolId);
    const res = await upload(controlPost, founder, sheet(), { existingSchoolId: schoolId });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.result).toMatchObject({ classes: { created: 0, alreadyThere: 3 }, subjects: { created: 0, alreadyThere: 2 }, students: { imported: 0, onRecord: 2 } });
    expect(body.result.invitations.every((i: { status: string }) => i.status === 'already_invited')).toBe(true);
    expect(await n(`students where school_id = $1`, [schoolId])).toBe(2);
  });

  it('an updated sheet adds only its new rows; a changed row on record is left as it is', async () => {
    const students = [[...STUDENTS[0].slice(0, 6), 'Someone Else', 'father', '9811000099', ''], STUDENTS[1], ['Farah Ali', '4', 'A', '', '', '', '', '', '', '']];
    const res = await upload(controlPost, founder, sheet({ classes: [...CLASSES, ['4', 'B']], students }), { existingSchoolId: schoolId });
    expect(res.status).toBe(201);
    expect((await res.json()).result).toMatchObject({ classes: { created: 1 }, students: { imported: 1, onRecord: 2 } });
    expect(await n(`students where school_id = $1`, [schoolId])).toBe(3);
    expect(await n(`parents where school_id = $1 and phone = '9811000099'`, [schoolId])).toBe(0);
  });
});

describe('a school’s own sheet (Setup)', () => {
  it('a teacher is refused; the principal gets the school template', async () => {
    const teacher = await cookieFor(OTHER_TEACHER, 'teacher', OTHER);
    expect((await upload(schoolPost, teacher, sheet())).status).toBe(403);
    const res = await schoolGet(new NextRequest('https://www.netcyberai.test/api/app/setup/master-sheet', { headers: { cookie: principal } }));
    expect(res.status).toBe(200);
  });

  it('adds to the session’s own school only; renames it; never changes its board; no principal is invited', async () => {
    const before = await n(`schools`);
    const files = sheet({
      school: [['New Name School']],
      classes: [['9', 'D']],
      teachers: [['Gita Pal', 'gita@other.example', 'office admin', '9-C']],
      students: [['Hari Om', '9', 'C', '', '', '', '', '', '9822000001', ''], ['Isha Roy', '9', 'D', '', '', '', '', '', '', '']],
    }).map((f) => (f.name.endsWith('School.csv') ? new File(['School name\nNew Name School'], f.name) : f));
    const check = await upload(schoolPost, principal, files, { dryRun: '1' });
    expect(check.status).toBe(200);
    expect((await check.json()).renamedFrom).toBe('Old Name School');
    expect((await rows(`select name from schools where school_id = $1`, [OTHER]))[0].name).toBe('Old Name School');

    const res = await upload(schoolPost, principal, files);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.result).toMatchObject({ schoolId: OTHER, newSchool: false, plan: null, syllabus: { skipped: true }, classes: { created: 1 }, students: { imported: 2 } });
    expect(body.result.invitations.map((i: { role: string }) => i.role)).toEqual(['school_admin']);
    expect(await n(`schools`)).toBe(before);
    const [school] = await rows(`select name, board_id from schools where school_id = $1`, [OTHER]);
    expect(school).toEqual({ name: 'New Name School', board_id: 'cbse' });
    expect(await n(`students where school_id = $1`, [OTHER])).toBe(2);
    expect(await n(`students where school_id = $1`, [schoolId])).toBe(3);

    const again = await upload(schoolPost, principal, files);
    expect(again.status).toBe(201);
    expect((await again.json()).result).toMatchObject({ classes: { created: 0 }, students: { imported: 0, onRecord: 2 }, subjects: { created: 0 } });
    expect(await n(`students where school_id = $1`, [OTHER])).toBe(2);
  });

  it('a school admin may not invite another school admin: said at the Role cell', async () => {
    const res = await upload(schoolPost, office, sheet({ school: [], classes: [], students: [], teachers: [['Jaya Sen', 'jaya@other.example', 'office admin', '']] }));
    expect(res.status).toBe(400);
    expect((await res.json()).problems).toEqual([{ tab: 'teachers', row: 2, column: 'Role', code: 'role_not_allowed' }]);
  });
});
