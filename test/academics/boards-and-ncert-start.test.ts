import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { copyFromLibrary, libraryPlan } from '@/lib/academics/syllabus-library';
import { INDIAN_STATES } from '@/lib/contracts/indian-states';
import { boardIsOffered, listFamilyBoards } from '@/lib/family/children';

// Every board a school can be on (C721), on the whole real schema: a school whose form said "State board" starts on the
// board of its state; and where its own board has no chapters here, it may start from the NCERT book's, asked for by
// name and never copied by the plain button.

const u = (n: number) => `a9000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const MH = u(1);
const PRINCIPAL = u(0xa1);
const TEACHER = u(0xa2);
const PROFILE = u(0xf1);
const C6 = u(0xc1);
const [MATHS, HINDI, IT, MARATHI] = [u(0xd1), u(0xd2), u(0xd3), u(0xd4)];
const FOUNDER = u(0xb1);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const asPrincipal = <T>(fn: (client: any) => Promise<T>): Promise<T> =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db.pg.transaction(async (tx: any) => {
    await tx.query('set local role app_user');
    for (const [k, v] of [['app.current_tenant_id', MH], ['app.current_role', 'principal'], ['app.current_user_id', PRINCIPAL]]) await tx.query(`select set_config($1, $2, true)`, [k, v]);
    return fn(tx);
  });
const actor = { schoolId: MH, userId: PRINCIPAL, role: 'principal' as never };
const rows = async (sql: string, params: unknown[] = []) => (await db.pg.query(sql, params)).rows;
const statuses = async () => Object.fromEntries((await asPrincipal((c) => libraryPlan(c, actor))).pairs.map((p) => [p.subjectName, p.status]));

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  const version = (id: string, board: string, subject: string) => `('${id}', '${board}', 6, '${subject}', '2026-27', 1, 'published', 'everyone', 'repository', 'test', '${FOUNDER}', now())`;
  const chapter = (n: number, v: string, key: string, title: string) => `('${u(n)}', '${v}', '${key}', 1, '${title}', 'https://example.invalid/', '1', '2026-10-21')`;
  await db.pg.exec(`
    insert into schools (school_id, name, board, jurisdiction) values ('${MH}', 'School in Maharashtra', 'STATE', 'IN-MH');
    insert into users (user_id, school_id, email, role, display_name) values ('${PRINCIPAL}', '${MH}', 'p@mh.invalid', 'principal', 'Principal'), ('${TEACHER}', '${MH}', 't@mh.invalid', 'teacher', 'Teacher');
    insert into teachers (teacher_id, school_id, user_id, name) values ('${PROFILE}', '${MH}', '${TEACHER}', 'Teacher');
    insert into classes (class_id, school_id, name, grade, section) values ('${C6}', '${MH}', '6-A', '6', 'A');
    insert into subjects (subject_id, school_id, name) values ('${MATHS}', '${MH}', 'Maths'), ('${HINDI}', '${MH}', 'Hindi'), ('${IT}', '${MH}', 'Information Technology'), ('${MARATHI}', '${MH}', 'Marathi');
    insert into teacher_subjects (school_id, teacher_id, subject_id, class_id) select '${MH}', '${PROFILE}', s, '${C6}' from unnest(array['${MATHS}', '${HINDI}', '${IT}', '${MARATHI}']::uuid[]) s;
    insert into content.syllabus_versions (version_id, board_id, class_level, subject, academic_year, version_no, status, audience, import_source, import_ref, approved_by, approved_at) values
      ${[version(u(0x101), 'CBSE', 'mathematics'), version(u(0x102), 'CBSE', 'hindi'), version(u(0x103), 'CBSE', 'information_technology'), version(u(0x104), 'ST-MH', 'hindi')].join(', ')};
    insert into content.chapters (chapter_id, version_id, chapter_key, position, title_en, source_url, source_page, checked_on) values
      ${[chapter(0x201, u(0x101), 'cbse.c6.maths.ch01', 'Patterns'), chapter(0x202, u(0x102), 'cbse.c6.hindi.ch01', 'NCERT Hindi'), chapter(0x203, u(0x103), 'cbse.c6.it.ch01', 'CBSE course'), chapter(0x204, u(0x104), 'st-mh.c6.hindi.ch01', 'State Hindi')].join(', ')};
  `);
}, 120_000);
afterAll(async () => db?.stop());

describe('the board a new school starts on', () => {
  const boardOf = async (board: string, jurisdiction: string) => {
    const id = (await rows(`insert into schools (name, board, jurisdiction) values ('Made up', $1::board_type, $2) returning board_id, board_set_at`, [board, jurisdiction]))[0];
    return [id.board_id, id.board_set_at !== null];
  };
  it('a state board is the board of the school’s state; CBSE, ICSE and IB are themselves', async () => {
    expect(await boardOf('STATE', 'IN-MH')).toEqual(['st-mh', true]);
    expect(await boardOf('STATE', 'IN-OR')).toEqual(['st-or', true]);
    expect(await boardOf('CBSE', 'IN-MH')).toEqual(['cbse', true]);
    expect(await boardOf('ICSE', 'IN-MH')).toEqual(['cisce', true]);
    expect(await boardOf('IB', 'IN-MH')).toEqual(['ib', true]);
  });
  it('a state with no board of its own, and "Other", leave the board to Control', async () => {
    expect(await boardOf('STATE', 'IN-DL')).toEqual([null, false]);
    expect(await boardOf('OTHER', 'IN-MH')).toEqual([null, false]);
  });
  it('every state board carries the code of a state the app knows, in both lists', async () => {
    const school = (await rows(`select board_id from boards where board_id like 'st-%' order by 1`)).map((r: { board_id: string }) => r.board_id);
    const codes = new Set(INDIAN_STATES.map((s) => `st-${s.code.slice(3).toLowerCase()}`));
    expect(school).toHaveLength(27);
    expect(school.filter((id: string) => !codes.has(id))).toEqual([]);
    expect((await rows(`select lower(board_id) as id from content.boards where board_id like 'ST-%' order by 1`)).map((r: { id: string }) => r.id)).toEqual(school);
  });
  it('a parent still chooses "our state’s board", never one of its rows', async () => {
    expect((await listFamilyBoards(db.pg, 'en')).map((b) => b.boardId)).toEqual(['CAIE', 'CBSE', 'CISCE', 'IB', 'NIOS', 'STATE']);
    expect(await boardIsOffered(db.pg, 'ST-MH')).toBe(false);
  });
});

describe('a school whose board has no chapters here starts from the NCERT book', () => {
  it('each class and subject says which it has: its own board’s, the NCERT book’s, or nothing', async () => {
    const plan = await asPrincipal((c) => libraryPlan(c, actor));
    expect(plan).toMatchObject({ board: 'st-mh', boardName: 'Maharashtra State Board of Secondary and Higher Secondary Education' });
    // CBSE's own course (Information Technology) is not an NCERT book, so it is not offered to another board.
    expect(await statuses()).toEqual({ Hindi: 'available', 'Information Technology': 'no_match', Marathi: 'no_match', Maths: 'ncert' });
  });

  it('the plain copy brings only the school’s own board; the NCERT chapters come when they are asked for', async () => {
    const own = await asPrincipal((c) => copyFromLibrary(c, actor, null));
    expect(own.ok && own.run.copied.map((c) => c.subjectName)).toEqual(['Hindi']);
    // Maths is not called missing: its NCERT chapters are still offered.
    expect(own.ok && own.run.noMatch.map((c) => c.subjectName)).toEqual(['Information Technology', 'Marathi']);
    expect(await statuses()).toMatchObject({ Hindi: 'has_units', Maths: 'ncert' });

    const ncert = await asPrincipal((c) => copyFromLibrary(c, actor, null, 'ncert'));
    expect(ncert.ok && ncert.run.copied.map((c) => [c.subjectName, c.units])).toEqual([['Maths', 1]]);
    const units = await rows(`select s.name, u.chapter from syllabus_units u join subjects s on s.subject_id = u.subject_id where u.school_id = $1 order by s.name`, [MH]);
    expect(units).toEqual([{ name: 'Hindi', chapter: 'State Hindi' }, { name: 'Maths', chapter: 'Patterns' }]);
    const audit = await rows(`select after_state ->> 'from' as source, after_state ->> 'board_id' as board from audit_log where school_id = $1 and event_action = 'syllabus.copied_from_library' order by audit_id`, [MH]);
    expect(audit).toEqual([{ source: 'board', board: 'st-mh' }, { source: 'ncert', board: 'st-mh' }]);
  });
});
