import type { PoolClient } from 'pg';
import { classLevelOf } from '@/lib/academics/syllabus-library';
import { readAdoptions } from '@/lib/academics/school-books';
import { writeAuditLog } from '@/lib/audit/log';
import type { SchoolRole } from '@/lib/contracts/modules';
import { bookFor, BOOKS, isBorrowed, type Book } from '@/lib/contracts/reader-books';
import { readerChapter, type ReaderChapter } from '@/lib/family/reader-library';
import { writtenOf, type WrittenQuestion } from './practice';
import { countRight, groupResult, makeTests, type GroupResult, type TestQuestion, type Words } from './tests';

// Improvement groups (C668): the one-month pilot. The office chooses a class, a subject, the chapters due and the
// children; the first test is given on paper, the teacher taps in what each child marked, and after a month the second
// test is given the same way. Each child is compared only with their own first test. No child is ranked, and no
// test, mark or target is shown to a family (C669 tells a parent only that the group runs, its subject and its dates).

export const IMPROVEMENT_READERS: readonly SchoolRole[] = ['principal', 'school_admin', 'academic_coordinator', 'teacher'];
export const IMPROVEMENT_MAKERS: readonly SchoolRole[] = ['principal', 'school_admin', 'academic_coordinator'];
export const MAX_CHILDREN = 40;
export const MAX_CHAPTERS = 6;
const DAYS = 30;
// The second paper opens this many days before the last day; the first test's answers close then (the table's own rule).
const OPENS_BEFORE = 2;
// The second test's answers are entered or corrected until this many days after the last day; then the result is final
// (C679, the table's own rule too).
const CLOSES_AFTER = 3;

type Sql = Pick<PoolClient, 'query'>;
export type Actor = { schoolId: string; userId: string; role: SchoolRole };
export type TestName = 'start' | 'end';

const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
export const endOpensOn = (endsOn: string) => addDays(endsOn, -OPENS_BEFORE);
export const closesOn = (endsOn: string) => addDays(endsOn, CLOSES_AFTER);

// ---- what a group can be made of ----------------------------------------------------------------------------------

export type ClassChoice = { classId: string; name: string };
export type ChapterChoice = { key: string; number: number; title: Words };
// ncert: the chapters are the NCERT book's because the school's own board has no book here (C718); the form says so.
export type SubjectChoice = { subject: string; bookTitle: string | null; ncert: boolean; chapters: ChapterChoice[] };
export type ChildChoice = { studentId: string; name: string; percent: number | null; exam: string | null };
export type Options = { subjects: SubjectChoice[]; children: ChildChoice[] };


// The books this class reads: the one the school set, else its board's (a school of a board with no book here reads the
// NCERT book, as its children do in the app).
async function booksOfClass(db: Sql, schoolId: string, classId: string, books: readonly Book[]): Promise<{ board: string; books: Book[] } | null> {
  const row = (
    await db.query(`select c.name, c.grade, s.board_id, s.jurisdiction from classes c join schools s on s.school_id = c.school_id where c.school_id = $1 and c.class_id = $2`, [schoolId, classId])
  ).rows[0] as { name: string; grade: string | null; board_id: string | null; jurisdiction: string | null } | undefined;
  if (!row) return null;
  const classLevel = classLevelOf(row.grade, row.name);
  if (classLevel === null || classLevel < 1) return { board: '', books: [] };
  // The board the school records; with none recorded, its state's.
  const board = row.board_id ? row.board_id.toUpperCase() : `ST-${(row.jurisdiction ?? '').slice(3)}`;
  const schoolBooks = (await readAdoptions(db as PoolClient, schoolId)).map((a) => a.bookId);
  const read = [...new Set(books.filter((b) => b.classLevel === classLevel).map((b) => b.subject))]
    .map((subject) => bookFor({ board, classLevel, subject, schoolBooks }, books))
    .filter((b): b is Book => !!b && b.chapters.length > 0);
  return { board, books: read };
}

export async function classChoices(db: Sql, actor: Actor): Promise<ClassChoice[]> {
  const { rows } = await db.query(`select class_id, name, section from classes where school_id = $1 order by name, section`, [actor.schoolId]);
  return rows.map((r) => ({ classId: r.class_id, name: r.section && !String(r.name).includes(String(r.section)) ? `${r.name} ${r.section}` : r.name }));
}

// The class's children with their latest published exam's marks, so the office can see who needs help most. A child
// with no published mark says so; nothing is guessed.
export async function groupOptions(db: Sql, actor: Actor, classId: string, books: readonly Book[] = BOOKS): Promise<Options | null> {
  if (!IMPROVEMENT_MAKERS.includes(actor.role)) return null;
  const mine = await booksOfClass(db, actor.schoolId, classId, books);
  if (!mine) return null;
  const { rows } = await db.query(
    `with sat as (
       select m.student_id, p.exam_id, e.name as exam, max(coalesce(p.paper_date, (e.created_at at time zone 'Asia/Kolkata')::date)) as held,
              sum(m.score) as got, sum(m.max_score) as out_of
         from marks m
         join exam_papers p on p.school_id = m.school_id and p.paper_id = m.paper_id
         join exams e on e.school_id = p.school_id and e.exam_id = p.exam_id
         join exam_publications x on x.school_id = p.school_id and x.exam_id = p.exam_id and x.class_id = p.class_id and x.reopened_at is null
        where m.school_id = $1 and p.class_id = $2 and m.kind = 'score'
        group by m.student_id, p.exam_id, e.name
     ), latest as (select distinct on (student_id) * from sat where out_of > 0 order by student_id, held desc, exam_id)
     select s.student_id, s.name, round(l.got * 100 / l.out_of)::int as percent, l.exam
       from students s left join latest l on l.student_id = s.student_id
      where s.school_id = $1 and s.class_id = $2 and s.status = 'active'
      order by percent nulls last, s.name`,
    [actor.schoolId, classId]
  );
  return {
    subjects: mine.books.map((b) => ({
      subject: b.subject,
      bookTitle: b.title,
      ncert: isBorrowed(b, mine.board),
      chapters: [...b.chapters].sort((x, y) => x.number - y.number).map((c) => ({ key: c.key, number: c.number, title: c.title })),
    })),
    children: rows.map((r) => ({ studentId: r.student_id, name: r.name, percent: r.percent === null ? null : Number(r.percent), exam: r.exam ?? null })),
  };
}

// ---- making one ---------------------------------------------------------------------------------------------------

export type MakeInput = { classId: string; subject: string; chapterKeys: string[]; studentIds: string[]; startsOn: string; targetPoints: number; minChildren: number };
export type MakeResult = { ok: true; groupId: string } | { ok: false; reason: 'not_allowed' | 'not_found' | 'chapters' | 'children' | 'date' | 'target' | 'minimum' | 'too_few_questions' };
type Read = (book: Book, chapter: Book['chapters'][number]) => Promise<ReaderChapter | null>;

export async function makeGroup(db: PoolClient, actor: Actor, input: MakeInput, today: string, read: Read = readerChapter, books: readonly Book[] = BOOKS): Promise<MakeResult> {
  if (!IMPROVEMENT_MAKERS.includes(actor.role)) return { ok: false, reason: 'not_allowed' };
  if (!Number.isInteger(input.targetPoints) || input.targetPoints < 1 || input.targetPoints > 60) return { ok: false, reason: 'target' };
  if (input.startsOn < today || input.startsOn > addDays(today, DAYS)) return { ok: false, reason: 'date' };
  const book = (await booksOfClass(db, actor.schoolId, input.classId, books))?.books.find((b) => b.subject === input.subject);
  if (!book) return { ok: false, reason: 'not_found' };
  const keys = [...new Set(input.chapterKeys)];
  const chapters = book.chapters.filter((c) => keys.includes(c.key));
  if (!keys.length || keys.length > MAX_CHAPTERS || chapters.length !== keys.length) return { ok: false, reason: 'chapters' };
  const ids = [...new Set(input.studentIds)];
  const known = ids.length
    ? (await db.query(`select count(*)::int as n from students where school_id = $1 and class_id = $2 and status = 'active' and student_id = any ($3::uuid[])`, [actor.schoolId, input.classId, ids])).rows[0].n
    : 0;
  if (!ids.length || ids.length > MAX_CHILDREN || Number(known) !== ids.length) return { ok: false, reason: 'children' };
  if (!Number.isInteger(input.minChildren) || input.minChildren < 1 || input.minChildren > ids.length) return { ok: false, reason: 'minimum' };
  const files = await Promise.all(chapters.map((c) => read(book, c)));
  if (files.some((f) => !f)) throw new Error('chapter file missing');
  const tests = makeTests(files as ReaderChapter[]);
  if (!tests.ok) return tests;
  const endsOn = addDays(input.startsOn, DAYS);
  const groupId = (
    await db.query(
      `insert into improvement_groups (school_id, class_id, subject, book_id, chapters, starts_on, ends_on, target_points, min_children, start_test, end_test, created_by)
       values ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9, $10::jsonb, $11::jsonb, $12) returning group_id`,
      [actor.schoolId, input.classId, book.subject, book.id, JSON.stringify(chapters.map((c) => ({ key: c.key, number: c.number, title: c.title }))), input.startsOn, endsOn, input.targetPoints, input.minChildren, JSON.stringify(tests.start), JSON.stringify(tests.end), actor.userId]
    )
  ).rows[0].group_id as string;
  await db.query(`insert into improvement_members (school_id, group_id, class_id, student_id) select $1, $2, $3, x from unnest($4::uuid[]) as x`, [actor.schoolId, groupId, input.classId, ids]);
  await writeAuditLog(db, {
    schoolId: actor.schoolId,
    actorUserId: actor.userId,
    actorRole: actor.role,
    eventAction: 'improvement.group_made',
    targetType: 'improvement_groups',
    targetId: groupId,
    afterState: { class_id: input.classId, subject: book.subject, chapters: keys, children: ids.length, starts_on: input.startsOn, ends_on: endsOn, target_points: input.targetPoints, min_children: input.minChildren },
  });
  return { ok: true, groupId };
}

// ---- reading ------------------------------------------------------------------------------------------------------

export type GroupHead = {
  groupId: string;
  className: string;
  subject: string;
  chapters: ChapterChoice[];
  startsOn: string;
  endsOn: string;
  endOpensOn: string;
  closesOn: string; // the last day an answer can be entered
  final: boolean; // that day has passed: the result no longer changes
  missed: string[]; // once final: who did not sit both tests, so is not counted
  targetPoints: number;
  minChildren: number; // how many must sit both tests for the points to be judged (C680)
  questions: number;
  stopped: boolean;
  result: GroupResult;
  startIn: number;
  endIn: number;
};
export type GroupChild = { studentId: string; name: string; here: boolean; start: number | null; end: number | null; startAnswers: number[] | null; endAnswers: number[] | null };
// A paper without its answers: the server counts the marks, so no key is ever sent to a screen.
export type PaperQuestion = { q: Words; options: Words[] };
export type GroupView = GroupHead & { children: GroupChild[]; open: TestName; papers: { start: PaperQuestion[]; end: PaperQuestion[] | null }; mayStop: boolean };

const SELECT = `select g.group_id, g.subject, g.chapters, g.starts_on::text as starts_on, g.ends_on::text as ends_on, g.target_points, g.min_children, g.start_test, g.end_test, g.stopped_at,
       c.name as class_name,
       (select coalesce(jsonb_agg(jsonb_build_object('id', m.student_id, 'name', s.name, 'here', s.status = 'active' and s.class_id = m.class_id,
                 'start', (select to_jsonb(a.answers) from improvement_answers a where a.group_id = m.group_id and a.student_id = m.student_id and a.test = 'start'),
                 'end', (select to_jsonb(a.answers) from improvement_answers a where a.group_id = m.group_id and a.student_id = m.student_id and a.test = 'end')) order by s.name), '[]'::jsonb)
          from improvement_members m join students s on s.school_id = m.school_id and s.student_id = m.student_id
         where m.group_id = g.group_id) as children
  from improvement_groups g join classes c on c.school_id = g.school_id and c.class_id = g.class_id
 where g.school_id = $1`;

type Row = Record<string, unknown> & { start_test: TestQuestion[]; end_test: TestQuestion[]; children: { id: string; name: string; here: boolean; start: number[] | null; end: number[] | null }[] };

function childrenOf(row: Row): GroupChild[] {
  return row.children.map((c) => ({
    studentId: c.id,
    name: c.name,
    here: c.here,
    start: c.start ? countRight(row.start_test, c.start) : null,
    end: c.end ? countRight(row.end_test, c.end) : null,
    startAnswers: c.start,
    endAnswers: c.end,
  }));
}
function headOf(row: Row, today: string): GroupHead {
  const children = childrenOf(row);
  const endsOn = row.ends_on as string;
  const final = row.stopped_at === null && today > closesOn(endsOn);
  return {
    groupId: row.group_id as string,
    className: row.class_name as string,
    subject: row.subject as string,
    chapters: row.chapters as ChapterChoice[],
    startsOn: row.starts_on as string,
    endsOn,
    endOpensOn: endOpensOn(endsOn),
    closesOn: closesOn(endsOn),
    final,
    missed: final ? children.filter((c) => c.start === null || c.end === null).map((c) => c.name) : [],
    targetPoints: Number(row.target_points),
    minChildren: Number(row.min_children),
    questions: row.start_test.length,
    stopped: row.stopped_at !== null,
    result: groupResult(children, row.start_test.length, Number(row.target_points), final, Number(row.min_children)),
    startIn: children.filter((c) => c.start !== null).length,
    endIn: children.filter((c) => c.end !== null).length,
  };
}

export async function listGroups(db: Sql, actor: Actor, today: string): Promise<GroupHead[]> {
  if (!IMPROVEMENT_READERS.includes(actor.role)) return [];
  return ((await db.query(`${SELECT} order by g.created_at desc limit 50`, [actor.schoolId])).rows as Row[]).map((r) => headOf(r, today));
}

export async function readGroup(db: Sql, actor: Actor, groupId: string, today: string): Promise<GroupView | null> {
  if (!IMPROVEMENT_READERS.includes(actor.role)) return null;
  const row = (await db.query(`${SELECT} and g.group_id = $2`, [actor.schoolId, groupId])).rows[0] as Row | undefined;
  if (!row) return null;
  const head = headOf(row, today);
  const paper = (test: TestQuestion[]): PaperQuestion[] => test.map((q) => ({ q: q.q, options: q.options }));
  const open: TestName = today >= head.endOpensOn ? 'end' : 'start';
  // The second paper is not sent before it opens, so nobody teaches to its questions.
  return { ...head, children: childrenOf(row), open, papers: { start: paper(row.start_test), end: open === 'end' ? paper(row.end_test) : null }, mayStop: IMPROVEMENT_MAKERS.includes(actor.role) && !head.stopped && !head.final };
}

// One chapter's written practice (C670). Null when the person may not see the group (the table's own row security
// decides) or the chapter is not one of its own.
export async function practiceFor(db: Sql, actor: Actor, groupId: string, chapterKey: string, read: Read = readerChapter, books: readonly Book[] = BOOKS): Promise<WrittenQuestion[] | null> {
  if (!IMPROVEMENT_READERS.includes(actor.role)) return null;
  const row = (await db.query(`select book_id, chapters from improvement_groups where school_id = $1 and group_id = $2`, [actor.schoolId, groupId])).rows[0] as { book_id: string; chapters: { key: string }[] } | undefined;
  if (!row?.chapters.some((c) => c.key === chapterKey)) return null;
  const book = books.find((b) => b.id === row.book_id);
  const chapter = book?.chapters.find((c) => c.key === chapterKey);
  const raw = book && chapter ? await read(book, chapter) : null;
  if (!raw) throw new Error('chapter file missing');
  return writtenOf(raw);
}

// ---- answers and stopping -----------------------------------------------------------------------------------------

export type SaveResult = { ok: true; right: number } | { ok: false; reason: 'not_allowed' | 'not_found' | 'answers' | 'closed' | 'not_open' | 'stopped' };

export async function saveAnswers(db: PoolClient, actor: Actor, input: { groupId: string; studentId: string; test: TestName; answers: number[] }, today: string): Promise<SaveResult> {
  if (!IMPROVEMENT_READERS.includes(actor.role)) return { ok: false, reason: 'not_allowed' };
  const row = (await db.query(`${SELECT} and g.group_id = $2`, [actor.schoolId, input.groupId])).rows[0] as Row | undefined;
  const child = row?.children.find((c) => c.id === input.studentId);
  if (!row || !child) return { ok: false, reason: 'not_found' };
  if (row.stopped_at !== null) return { ok: false, reason: 'stopped' };
  const endOpen = today >= endOpensOn(row.ends_on as string);
  if (input.test === 'start' && endOpen) return { ok: false, reason: 'closed' };
  if (input.test === 'end' && !endOpen) return { ok: false, reason: 'not_open' };
  if (today > closesOn(row.ends_on as string)) return { ok: false, reason: 'closed' };
  const test = input.test === 'start' ? row.start_test : row.end_test;
  if (input.answers.length !== test.length || !input.answers.every((a, i) => Number.isInteger(a) && a >= -1 && a < test[i].options.length)) return { ok: false, reason: 'answers' };
  const right = countRight(test, input.answers);
  const before = child[input.test] ? countRight(test, child[input.test]!) : null;
  await db.query(
    `insert into improvement_answers (school_id, group_id, class_id, student_id, test, answers, entered_by)
     select g.school_id, g.group_id, g.class_id, $3, $4, $5::smallint[], $6 from improvement_groups g where g.school_id = $1 and g.group_id = $2
     on conflict (group_id, student_id, test) do update set answers = excluded.answers, entered_by = excluded.entered_by`,
    [actor.schoolId, input.groupId, input.studentId, input.test, input.answers, actor.userId]
  );
  await writeAuditLog(db, {
    schoolId: actor.schoolId,
    actorUserId: actor.userId,
    actorRole: actor.role,
    eventAction: 'improvement.answers_saved',
    targetType: 'improvement_groups',
    targetId: input.groupId,
    beforeState: before === null ? undefined : { test: input.test, right: before },
    afterState: { student_id: input.studentId, test: input.test, right },
  });
  return { ok: true, right };
}

// A group is stopped only while it runs: a final result stays on record as it is.
export async function stopGroup(db: PoolClient, actor: Actor, groupId: string, today: string): Promise<boolean> {
  if (!IMPROVEMENT_MAKERS.includes(actor.role)) return false;
  const done = await db.query(`update improvement_groups set stopped_by = $3, stopped_at = now() where school_id = $1 and group_id = $2 and stopped_at is null and ends_on >= $4::date returning group_id`, [actor.schoolId, groupId, actor.userId, addDays(today, -CLOSES_AFTER)]);
  if (!done.rows[0]) return false;
  await writeAuditLog(db, { schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'improvement.group_stopped', targetType: 'improvement_groups', targetId: groupId });
  return true;
}
