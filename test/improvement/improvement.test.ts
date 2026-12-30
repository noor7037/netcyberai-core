import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { BOOKS } from '@/lib/family/books';
import { readerChapter, type ReaderChapter } from '@/lib/family/reader-library';
import { groupOptions, listGroups, makeGroup, practiceFor, readGroup, saveAnswers, stopGroup } from '@/lib/improvement/groups';
import { writtenOf } from '@/lib/improvement/practice';
import { itemRef, keptForSecondTest, withoutKept } from '@/lib/contracts/kept-questions';
import { countRight, groupResult, makeTests, TEST_LENGTH } from '@/lib/improvement/tests';
import { indiaDate } from '@/lib/time/india';

// Improvement groups (C668): the two matched tests on the real chapters, then the groups on the real schema as app_user.

const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();

describe('the two tests', () => {
  it('for the first two chapters of every book of Classes 1 to 10: matched topic by topic, no question twice, every answer real', async () => {
    const short: string[] = [];
    for (const book of BOOKS.filter((b) => b.classLevel >= 1 && b.classLevel <= 10 && b.chapters.length > 1)) {
      const chapters = (await Promise.all(book.chapters.slice(0, 2).map((c) => readerChapter(book, c)))).filter((c): c is ReaderChapter => !!c);
      const made = makeTests(chapters);
      if (!made.ok) {
        short.push(book.id);
        continue;
      }
      expect(made.start.length).toBe(made.end.length);
      expect(made.start.length).toBeLessThanOrEqual(TEST_LENGTH);
      const spread = (t: typeof made.start) => t.map((q) => `${q.chapterKey}.${q.topicId}.${q.options.length}`).sort();
      expect(spread(made.start)).toEqual(spread(made.end));
      const asked = [...made.start, ...made.end].map((q) => [q.q.en, ...q.options.map((o) => o.en).sort()].map(plain).join('|'));
      expect(new Set(asked).size).toBe(asked.length);
      for (const q of [...made.start, ...made.end]) expect(q.options[q.answer]?.en).toBeTruthy();
    }
    expect(short).toEqual([]);
  }, 60_000);

  it('the right option keeps its answer when the options are mixed', async () => {
    const book = BOOKS.find((b) => b.classLevel === 6 && b.subject === 'science' && b.audience === 'board')!;
    const raw = (await readerChapter(book, book.chapters[0]))!;
    const truth = new Map(raw.topics.flatMap((t) => (t.check?.items ?? []).filter((i) => i.type === 'mcq').map((i) => [(i.q as { en: string }).en.trim(), (i.options![i.answer!] as { en: string }).en.trim()] as const)));
    const made = makeTests([raw]);
    if (!made.ok) throw new Error('no tests');
    for (const q of [...made.start, ...made.end]) expect(q.options[q.answer].en).toBe(truth.get(q.q.en));
  });

  it('every chapter of Classes 3 to 5 gives a sheet of 4 short and 2 long questions, one point for each mark; Classes 6 to 10 use their own', async () => {
    const empty: string[] = [];
    for (const book of BOOKS.filter((b) => b.classLevel >= 3 && b.classLevel <= 10)) {
      for (const chapter of book.chapters) {
        const raw = await readerChapter(book, chapter);
        const sheet = writtenOf(raw);
        if (book.classLevel > 5) {
          if (raw && !sheet.length) empty.push(chapter.key);
          continue;
        }
        expect(sheet.map((q) => q.long), chapter.key).toEqual([false, false, false, false, true, true]);
        for (const q of sheet) expect(q.points.length, chapter.key).toBe(q.marks);
      }
    }
    // Both of its questions need the book open; the screen says there are none.
    expect(empty).toEqual(['u.c06.english.fepr1.ch13']);
  }, 60_000);

  it('too few questions is said, not padded', () => {
    expect(makeTests([{ chapter_key: 'u.x', topics: [] }])).toEqual({ ok: false, reason: 'too_few_questions' });
  });

  it('every topic of every book keeps up to three questions for second tests: its check still has enough, and none is asked elsewhere in the chapter', async () => {
    const wrong: string[] = [];
    for (const book of BOOKS) {
      for (const chapter of book.chapters) {
        const raw = await readerChapter(book, chapter);
        if (!raw) continue;
        const kept = keptForSecondTest(raw);
        const shown = withoutKept(raw);
        const rest = JSON.stringify(shown);
        raw.topics.forEach((t, n) => {
          const items = t.check?.items ?? [];
          const gone = items.filter((i) => kept.has(itemRef(t.id, i.id)));
          const left = shown.topics[n].check?.items ?? [];
          if (gone.length > 3 || left.length !== items.length - gone.length || left.length < Math.min(items.length, items.length >= 8 ? (t.check?.draw ?? 0) : 2)) wrong.push(`${chapter.key} ${t.id}`);
          for (const g of gone) if (rest.includes(JSON.stringify((g.q as { en: string }).en))) wrong.push(`${chapter.key} ${t.id} ${g.id}`);
        });
      }
    }
    expect(wrong).toEqual([]);
  }, 60_000);

  it('the second test asks only kept questions and the first none, however often tests are made', async () => {
    const book = BOOKS.find((b) => b.classLevel === 6 && b.subject === 'science' && b.audience === 'board')!;
    const chapters = await Promise.all(book.chapters.slice(4, 6).map(async (c) => (await readerChapter(book, c))!));
    const shown = JSON.stringify(chapters.map(withoutKept));
    const inApp = (q: string) => shown.includes(JSON.stringify(q));
    for (let n = 0; n < 20; n += 1) {
      const made = makeTests(chapters);
      if (!made.ok) throw new Error('no tests');
      expect(made.start).toHaveLength(TEST_LENGTH);
      expect(made.end.filter((q) => inApp(q.q.en))).toEqual([]);
      expect(made.start.every((q) => inApp(q.q.en))).toBe(true);
    }
  });

  it('the result counts only children who sat both tests, and is judged once, when the answers have closed', () => {
    const some = [{ start: 8, end: 12 }, { start: 6, end: 6 }, { start: 5, end: null }, { start: null, end: null }];
    const r = groupResult(some, 20, 10, false, 1);
    expect(r).toEqual({ both: 2, children: 4, enough: true, startPercent: 35, endPercent: 45, points: 10, rose: 1, same: 1, fell: 0, met: null });
    // Two children missed a test: they are not counted, and they do not hold the result up.
    expect(groupResult(some, 20, 10, true, 2).met).toBe(true);
    expect(groupResult(some, 20, 11, true, 2).met).toBe(false);
    expect(groupResult([{ start: 8, end: 12 }], 20, 10, false, 1).met).toBeNull();
    expect(groupResult([{ start: 8, end: null }], 20, 10, true, 1)).toMatchObject({ points: null, met: null });
    // Fewer than the agreed number sat both tests: neither reached nor missed (C680).
    expect(groupResult(some, 20, 10, true, 3)).toMatchObject({ both: 2, enough: false, points: 10, met: null });
    expect(groupResult(some, 20, 11, true, 3).met).toBeNull();
  });
});

const A = 'ac000000-0000-4000-8000-000000000001';
const B = 'ac000000-0000-4000-8000-000000000002';
const id = (n: string) => `ac000000-0000-4000-8000-0000000000${n}`;
const [PRINCIPAL, T1, T2, ACCOUNTANT, B_PRINCIPAL, C6, C7, ASHA, BILAL, CHITRA, SEVENTH] = ['a1', 'a2', 'a3', 'a4', 'a5', 'c1', 'c2', 'e1', 'e2', 'e3', 'e4'].map(id);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
type Who = { role: string; user: string; school: string };
const principal: Who = { role: 'principal', user: PRINCIPAL, school: A };
const t1: Who = { role: 'teacher', user: T1, school: A };
const t2: Who = { role: 'teacher', user: T2, school: A };
const accountant: Who = { role: 'accountant', user: ACCOUNTANT, school: A };
const other: Who = { role: 'principal', user: B_PRINCIPAL, school: B };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const as = <T>(who: Who, fn: (client: any) => Promise<T>): Promise<T> =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db.pg.transaction(async (tx: any) => {
    await tx.query('set local role app_user');
    await tx.query(`select set_config('app.current_tenant_id', $1, true), set_config('app.current_role', $2, true), set_config('app.current_user_id', $3, true)`, [who.school, who.role, who.user]);
    return fn(tx);
  });
const actor = (who: Who) => ({ schoolId: who.school, userId: who.user, role: who.role as never });
const TODAY = indiaDate();
const plus = (n: number) => new Date(Date.parse(`${TODAY}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

describe('the groups', () => {
  let group = '';
  let keys: string[] = [];
  const make = (who: Who, over: Record<string, unknown> = {}) =>
    as(who, (c) => makeGroup(c, actor(who), { classId: C6, subject: 'science', chapterKeys: keys, studentIds: [ASHA, BILAL], startsOn: TODAY, targetPoints: 10, minChildren: 1, ...over }, TODAY));
  const view = (who: Who, today = TODAY) => as(who, (c) => readGroup(c, actor(who), group, today));
  const save = (who: Who, studentId: string, test: 'start' | 'end', answers: number[], today = TODAY) => as(who, (c) => saveAnswers(c, actor(who), { groupId: group, studentId, test, answers }, today));

  beforeAll(async () => {
    db = await startHarnessDb({ port: 0 });
    await db.pg.exec(`
      insert into schools (school_id, name, jurisdiction) values ('${A}', 'School A', 'IN-HR'), ('${B}', 'School B', 'IN-HR');
      insert into users (user_id, school_id, email, role, display_name) values
        ('${PRINCIPAL}', '${A}', 'p@a.invalid', 'principal', 'Principal A'), ('${T1}', '${A}', 't1@a.invalid', 'teacher', 'Teacher One'),
        ('${T2}', '${A}', 't2@a.invalid', 'teacher', 'Teacher Two'), ('${ACCOUNTANT}', '${A}', 'acc@a.invalid', 'accountant', 'Accountant'),
        ('${B_PRINCIPAL}', '${B}', 'p@b.invalid', 'principal', 'Principal B');
      insert into classes (class_id, school_id, name, class_teacher_id) values ('${C6}', '${A}', '6-A', '${T1}'), ('${C7}', '${A}', '7-A', '${T2}');
      insert into students (student_id, school_id, admission_no, name, class_id, status) values
        ('${ASHA}', '${A}', 'A-1', 'Asha', '${C6}', 'active'), ('${BILAL}', '${A}', 'A-2', 'Bilal', '${C6}', 'active'), ('${CHITRA}', '${A}', 'A-3', 'Chitra', '${C6}', 'active'), ('${SEVENTH}', '${A}', 'A-4', 'Seventh', '${C7}', 'active');
    `);
  }, 120_000);
  afterAll(async () => {
    await db?.stop();
  });

  it('the office sees the class’s books and children; a teacher makes none', async () => {
    const o = (await as(principal, (c) => groupOptions(c, actor(principal), C6)))!;
    const science = o.subjects.find((s) => s.subject === 'science')!;
    keys = science.chapters.slice(0, 2).map((c) => c.key);
    expect(keys).toHaveLength(2);
    expect(o.children.map((c) => [c.name, c.percent])).toEqual([['Asha', null], ['Bilal', null], ['Chitra', null]]);
    expect(await as(t1, (c) => groupOptions(c, actor(t1), C6))).toBeNull();
    expect(await make(t1)).toEqual({ ok: false, reason: 'not_allowed' });
  });

  it('refuses another class’s child, a chapter of another book, a past day and a silly target', async () => {
    expect(await make(principal, { studentIds: [ASHA, SEVENTH] })).toEqual({ ok: false, reason: 'children' });
    expect(await make(principal, { chapterKeys: ['u.c10.science.jesc1.ch09'] })).toEqual({ ok: false, reason: 'chapters' });
    expect(await make(principal, { startsOn: plus(-1) })).toEqual({ ok: false, reason: 'date' });
    expect(await make(principal, { targetPoints: 0 })).toEqual({ ok: false, reason: 'target' });
    for (const minChildren of [0, 1.5, 3]) expect(await make(principal, { minChildren })).toEqual({ ok: false, reason: 'minimum' });
    expect(await as(other, (c) => makeGroup(c, actor(other), { classId: C6, subject: 'science', chapterKeys: keys, studentIds: [ASHA], startsOn: TODAY, targetPoints: 10, minChildren: 1 }, TODAY))).toEqual({ ok: false, reason: 'not_found' });
  });

  it('made once; seen by the office and the class’s own teacher only; the second paper and every answer key are kept back', async () => {
    const made = await make(principal);
    if (!made.ok) throw new Error(made.reason);
    group = made.groupId;
    const v = (await view(t1))!;
    expect(v.children.map((c) => c.name)).toEqual(['Asha', 'Bilal']);
    expect(v.papers.start).toHaveLength(v.questions);
    expect(v.papers.end).toBeNull();
    expect(JSON.stringify(v)).not.toContain('"answer"');
    expect(await view(t2)).toBeNull();
    expect(await view(accountant)).toBeNull();
    expect(await view(other)).toBeNull();
    expect(await as(t2, (c) => listGroups(c, actor(t2), TODAY))).toEqual([]);
  });

  it('the written practice is for those who see the group, and only its own chapters', async () => {
    const practice = (who: Who, key = keys[0]) => as(who, (c) => practiceFor(c, actor(who), group, key));
    const sheet = (await practice(t1))!;
    expect(sheet.length).toBeGreaterThan(0);
    expect(sheet[0].model.en).toBeTruthy();
    expect(await practice(principal)).toEqual(sheet);
    for (const who of [t2, accountant, other]) expect(await practice(who)).toBeNull();
    expect(await practice(t1, 'u.c10.science.jesc1.ch09')).toBeNull();
  });

  it('the database itself keeps the tests, the children and other people’s rows as they are', async () => {
    await expect(as(principal, (c) => c.query(`update improvement_groups set end_test = start_test where group_id = $1`, [group]))).rejects.toThrow(/permission denied/);
    await expect(as(principal, (c) => c.query(`delete from improvement_answers where group_id = $1`, [group]))).rejects.toThrow(/permission denied/);
    await expect(as(t1, (c) => c.query(`insert into improvement_members (school_id, group_id, class_id, student_id) values ($1, $2, $3, $4)`, [A, group, C6, CHITRA]))).rejects.toThrow(/row-level security/);
    expect(await as(accountant, async (c) => (await c.query(`select 1 from improvement_answers`)).rows as unknown[])).toEqual([]);
  });

  it('the teacher taps the answers in; the server counts; a second test waits for its day', async () => {
    const [{ start_test: test }] = (await db.pg.query(`select start_test from improvement_groups where group_id = $1`, [group])).rows;
    const right = test.map((q: { answer: number }) => q.answer);
    const blank = right.map(() => -1);
    expect(await save(t1, ASHA, 'start', right)).toEqual({ ok: true, right: right.length });
    expect(await save(t1, ASHA, 'start', blank)).toEqual({ ok: true, right: 0 });
    expect(await save(t1, BILAL, 'start', [right[0], ...blank.slice(1)])).toEqual({ ok: true, right: 1 });
    expect(countRight(test, right)).toBe(right.length);
    expect(await save(t1, ASHA, 'start', right.slice(1))).toEqual({ ok: false, reason: 'answers' });
    expect(await save(t1, ASHA, 'start', right.map(() => 9))).toEqual({ ok: false, reason: 'answers' });
    expect(await save(t1, CHITRA, 'start', right)).toEqual({ ok: false, reason: 'not_found' });
    expect(await save(t2, ASHA, 'start', right)).toEqual({ ok: false, reason: 'not_found' });
    expect(await save(t1, ASHA, 'end', blank)).toEqual({ ok: false, reason: 'not_open' });
    // The screen's date is not the last word: the database refuses too.
    await expect(save(t1, ASHA, 'end', blank, plus(29))).rejects.toThrow(/not open yet/);
    const log = (await db.pg.query(`select count(*)::int as n from audit_log where target_id = $1 and event_action = 'improvement.answers_saved'`, [group])).rows[0].n;
    expect(log).toBe(3);
  });

  it('near the end the second paper opens, the first test closes, and the result is each child against their own start', async () => {
    await db.pg.query(`update improvement_groups set starts_on = starts_on - 29, ends_on = ends_on - 29 where group_id = $1`, [group]);
    const [{ end_test: test }] = (await db.pg.query(`select end_test from improvement_groups where group_id = $1`, [group])).rows;
    const right = test.map((q: { answer: number }) => q.answer);
    const v = (await view(t1))!;
    expect(v.open).toBe('end');
    expect(v.papers.end).toHaveLength(v.questions);
    expect(await save(t1, ASHA, 'start', right.map(() => -1))).toEqual({ ok: false, reason: 'closed' });
    expect(await save(t1, ASHA, 'end', right)).toEqual({ ok: true, right: right.length });
    expect((await view(principal))!.result).toMatchObject({ both: 1, children: 2, points: 100, met: null });
    expect((await view(principal))!.missed).toEqual([]);
    await save(t1, BILAL, 'end', right.map(() => -1));
    expect((await view(principal))!.result).toMatchObject({ both: 2, rose: 1, fell: 1, met: null });
    expect((await view(principal))!.final).toBe(false);
  });

  it('three days after the last day the result is final: nothing is changed, a missed test is named, and it cannot be stopped', async () => {
    const shift = (n: number) => db.pg.query(`update improvement_groups set starts_on = starts_on - $2::int, ends_on = ends_on - $2::int where group_id = $1`, [group, n]);
    const [{ end_test: test }] = (await db.pg.query(`select end_test from improvement_groups where group_id = $1`, [group])).rows;
    const right = test.map((q: { answer: number }) => q.answer);
    await db.pg.query(`delete from improvement_answers where group_id = $1 and student_id = $2 and test = 'end'`, [group, BILAL]);
    await shift(4); // the last day an answer is taken
    const v = (await view(principal))!;
    expect(v.closesOn).toBe(TODAY);
    expect(await save(t1, ASHA, 'end', right)).toEqual({ ok: true, right: right.length });
    await shift(1);
    expect((await view(principal))!).toMatchObject({ final: true, missed: ['Bilal'], mayStop: false, result: { both: 1, children: 2, points: 100, met: true } });
    expect(await save(t1, BILAL, 'end', right)).toEqual({ ok: false, reason: 'closed' });
    expect(await as(principal, (c) => stopGroup(c, actor(principal), group, TODAY))).toBe(false);
    // The app's date is not the last word: the database refuses both too.
    await expect(save(t1, ASHA, 'end', right, plus(-1))).rejects.toThrow(/second test is closed/);
    await expect(as(principal, (c) => stopGroup(c, actor(principal), group, plus(-1)))).rejects.toThrow(/has ended/);
    // The agreed minimum (C680): with two needed and one who sat both, nothing is judged; the school cannot change it.
    await expect(as(principal, (c) => c.query(`update improvement_groups set min_children = 1 where group_id = $1`, [group]))).rejects.toThrow(/permission denied/);
    await db.pg.query(`update improvement_groups set min_children = 2 where group_id = $1`, [group]);
    expect((await view(principal))!).toMatchObject({ final: true, minChildren: 2, result: { both: 1, enough: false, met: null } });
    await db.pg.query(`update improvement_groups set min_children = 1 where group_id = $1`, [group]);
    await shift(-5);
  });

  it('the app learns only whether a chapter is being tested on, and hides its kept questions until the answers close', async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const held = (key: string) => db.pg.transaction(async (tx: any) => {
      await tx.query('set local role family_app');
      return (await tx.query(`select family.chapter_in_second_test($1) as held`, [key])).rows[0].held;
    });
    expect(await held(keys[0])).toBe(true);
    expect(await held('u.c10.science.jesc1.ch09')).toBe(false);
    await db.pg.query(`update improvement_groups set ends_on = ends_on - 5, starts_on = starts_on - 5 where group_id = $1`, [group]);
    expect(await held(keys[0])).toBe(false);
    await db.pg.query(`update improvement_groups set ends_on = ends_on + 5, starts_on = starts_on + 5 where group_id = $1`, [group]);
    await expect(as(principal, (c) => c.query(`select family.chapter_in_second_test('x')`))).rejects.toThrow(/permission denied/);
  });

  it('the office stops a group; nothing more is entered and what was recorded stays', async () => {
    expect(await as(t1, (c) => stopGroup(c, actor(t1), group, TODAY))).toBe(false);
    expect(await as(principal, (c) => stopGroup(c, actor(principal), group, TODAY))).toBe(true);
    expect(await save(t1, ASHA, 'end', [])).toEqual({ ok: false, reason: 'stopped' });
    expect((await view(principal))!).toMatchObject({ endIn: 1, final: false, result: { met: null } });
  });
});
