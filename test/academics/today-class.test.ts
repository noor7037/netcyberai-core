import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { lessonsToWrite, todayLessons } from '@/lib/academics/today-class';
import { recordTaught } from '@/lib/academics/taught';
import { classToOpen, teacherClassToOpen } from '@/lib/attendance/own-class';
import { createHomework } from '@/lib/homework/homework';
import { nextSchoolDay, nextSchoolDayFor } from '@/lib/homework/due';
import { filledIn } from '@/components/homework/HomeworkView';
import { indiaDate } from '@/lib/time/india';

// "Today's class" (C686), on the whole real schema as app_user: the lessons are the teacher's own of today, each with
// what was taught, the homework of today and the day's message, and nothing of another teacher or another school.

const A = 'a8600000-0000-4000-8000-000000000001';
const T1 = 'a8600000-0000-4000-8000-0000000000a2';
const T2 = 'a8600000-0000-4000-8000-0000000000a3';
const P1 = 'a8600000-0000-4000-8000-0000000000f2';
const P2 = 'a8600000-0000-4000-8000-0000000000f3';
const C5 = 'a8600000-0000-4000-8000-0000000000c1';
const C6 = 'a8600000-0000-4000-8000-0000000000c2';
const MATHS = 'a8600000-0000-4000-8000-0000000000d1';
const HINDI = 'a8600000-0000-4000-8000-0000000000d2';
// The messages and the homework carry the real day, so the lessons are read for it as well.
const DAY = indiaDate();
const WEEKDAY = new Date(`${DAY}T00:00:00Z`).getUTCDay() || 7;
const BOTH = { homework: true, message: true };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const as = <T>(user: string, fn: (client: any) => Promise<T>): Promise<T> =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db.pg.transaction(async (tx: any) => {
    await tx.query('set local role app_user');
    await tx.query(`select set_config('app.current_tenant_id', $1, true)`, [A]);
    await tx.query(`select set_config('app.current_role', 'teacher', true)`);
    await tx.query(`select set_config('app.current_user_id', $1, true)`, [user]);
    return fn(tx);
  });
const lessons = (user = T1, parts = BOTH, day = DAY) => as(user, (c) => todayLessons(c, { schoolId: A, userId: user }, day, parts));
const left = (user = T1) => as(user, (c) => lessonsToWrite(c, { schoolId: A, userId: user }, DAY));
const taught = (more = {}) =>
  as(T1, (c) => recordTaught(c, { schoolId: A, userId: T1, role: 'teacher' } as never, { classId: C5, subjectId: MATHS, topic: 'Halves', status: 'taught', date: DAY, teacherId: null, unitId: null, note: null, ...more } as never));
const period = (user: string, classId: string, subjectId: string, no: number, weekday = WEEKDAY) =>
  db.pg.query(`insert into timetable_entries (school_id, class_id, weekday, period, subject_id, teacher_user_id) values ($1, $2, $3, $4, $5, $6)`, [A, classId, weekday, no, subjectId, user]);

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  await db.pg.exec(`
    insert into schools (school_id, name, jurisdiction) values ('${A}', 'School A', 'IN-HR');
    insert into users (user_id, school_id, email, role, display_name) values ('${T1}', '${A}', 't1@a.invalid', 'teacher', 'Teacher One'), ('${T2}', '${A}', 't2@a.invalid', 'teacher', 'Teacher Two');
    insert into teachers (teacher_id, school_id, user_id, name) values ('${P1}', '${A}', '${T1}', 'Teacher One'), ('${P2}', '${A}', '${T2}', 'Teacher Two');
    insert into classes (class_id, school_id, name) values ('${C5}', '${A}', '5-A'), ('${C6}', '${A}', '6-A');
    insert into subjects (subject_id, school_id, name) values ('${MATHS}', '${A}', 'Maths'), ('${HINDI}', '${A}', 'Hindi');
    insert into teacher_subjects (school_id, teacher_id, subject_id, class_id) values
      ('${A}', '${P1}', '${MATHS}', '${C5}'), ('${A}', '${P1}', '${HINDI}', '${C5}'), ('${A}', '${P2}', '${MATHS}', '${C6}');
    insert into syllabus_units (school_id, class_id, subject_id, position, chapter, topic) values
      ('${A}', '${C5}', '${MATHS}', 1, 'Fractions', 'Halves'), ('${A}', '${C5}', '${MATHS}', 2, 'Fractions', 'Quarters'), ('${A}', '${C5}', '${MATHS}', 3, 'Fractions', 'Comparing'),
      ('${A}', '${C5}', '${MATHS}', 4, 'Decimals', 'Tenths'), ('${A}', '${C5}', '${MATHS}', 5, 'Decimals', 'Hundredths');
  `);
}, 120_000);
beforeEach(async () => {
  await db.pg.exec(`set session_replication_role = replica; delete from pulse_messages; delete from homework_targets; delete from homework; delete from syllabus_progress; delete from timetable_entries where school_id = '${A}'; delete from school_holidays where school_id = '${A}'; set session_replication_role = origin;`);
});
afterAll(async () => {
  await db?.stop();
});

describe('the lessons of today', () => {
  it('with no timetable, every class the teacher teaches is today’s, and nobody else’s', async () => {
    const mine = await lessons();
    expect(mine.map((l) => `${l.className} ${l.subjectName} ${l.today}`)).toEqual(['5-A Hindi true', '5-A Maths true']);
    expect((await lessons(T2)).map((l) => l.className)).toEqual(['6-A']);
  });

  it('with a timetable, today’s lessons come first, once each, in the order of the day', async () => {
    await period(T1, C5, MATHS, 2);
    await period(T1, C5, MATHS, 5);
    await period(T1, C5, HINDI, 1, (WEEKDAY % 7) + 1); // another day
    const mine = await lessons();
    expect(mine.map((l) => [l.subjectName, l.today, l.periods])).toEqual([['Maths', true, [2, 5]], ['Hindi', false, []]]);
    expect(await left()).toMatchObject({ total: 1, left: [{ classId: C5, subjectId: MATHS, name: '5-A Maths' }] });
  });

  it('a period left from a class the teacher no longer teaches is not offered: the database would refuse what is written', async () => {
    await db.pg.exec('set session_replication_role = replica');
    await period(T1, C6, MATHS, 1);
    await db.pg.exec('set session_replication_role = origin');
    expect((await lessons()).some((l) => l.classId === C6)).toBe(false);
    expect((await left()).total).toBe(0);
  });

  it('offers the next three topics that are not taught', async () => {
    const maths = (await lessons()).find((l) => l.subjectId === MATHS)!;
    expect(maths.next.map((u) => u.topic)).toEqual(['Halves', 'Quarters', 'Comparing']);
    await taught({ unitId: maths.next[0].unitId, note: 'Revise tomorrow' });
    const after = (await lessons()).find((l) => l.subjectId === MATHS)!;
    expect(after.taught).toEqual({ topic: 'Halves', status: 'taught', unitId: maths.next[0].unitId, note: 'Revise tomorrow' });
    expect(after.next.map((u) => u.topic)).toEqual(['Quarters', 'Comparing', 'Tenths']);
    expect((await left()).left.map((l) => l.subjectId)).toEqual([HINDI]);
  });

  it('shows the homework given today and the message made from both, and neither when its module is off', async () => {
    await taught();
    await as(T1, (c) => createHomework(c, { schoolId: A, userId: T1, role: 'teacher' } as never, { title: 'Page 42', details: null, dueDate: nextSchoolDay(DAY), subjectId: MATHS, classIds: [C5] } as never));
    const maths = (await lessons()).find((l) => l.subjectId === MATHS)!;
    expect(maths.homework).toEqual([{ title: 'Page 42', dueDate: nextSchoolDay(DAY) }]);
    expect(maths.message).toMatchObject({ status: 'draft', queued: 0 });
    expect(maths.message!.en).toContain('Halves');
    expect(maths.message!.en).toContain('Page 42');
    const off = (await lessons(T1, { homework: false, message: false })).find((l) => l.subjectId === MATHS)!;
    expect([off.homework, off.message]).toEqual([[], null]);
    // The other lesson has neither.
    const hindi = (await lessons()).find((l) => l.subjectId === HINDI)!;
    expect([hindi.taught, hindi.homework, hindi.message]).toEqual([null, [], null]);
  });
});

describe('the homework’s due date', () => {
  it('is the next day, never a Sunday and never a holiday', () => {
    expect(nextSchoolDay('2026-10-12')).toBe('2026-10-13');
    expect(nextSchoolDay('2026-10-17')).toBe('2026-10-19'); // Saturday to Monday
    expect(nextSchoolDay('2026-10-17', new Set(['2026-10-19', '2026-10-20']))).toBe('2026-10-21');
    expect(nextSchoolDay('2026-12-31')).toBe('2027-01-01');
  });
  it('reads the school’s own holidays', async () => {
    await db.pg.query(`insert into school_holidays (school_id, holiday_date, name, created_by) values ($1, '2026-10-13', 'Holiday', $2)`, [A, T1]);
    expect(await as(T1, (c) => nextSchoolDayFor(c, A, '2026-10-12'))).toBe('2026-10-14');
  });
});

describe('what opens filled in', () => {
  it('attendance: the class teacher’s class, else the only class, else the teacher chooses', async () => {
    expect(classToOpen([{ class_id: 'x', own: false }, { class_id: 'y', own: true }])).toBe('y');
    expect(classToOpen([{ class_id: 'x', own: false }])).toBe('x');
    expect(classToOpen([{ class_id: 'x', own: false }, { class_id: 'y', own: false }])).toBeNull();
    expect(classToOpen([])).toBeNull();
    expect(await as(T1, (c) => teacherClassToOpen(c, A, T1))).toBe(C5);
    await db.pg.query(`update classes set class_teacher_id = $1 where class_id = $2`, [T1, C6]);
    expect(await as(T1, (c) => teacherClassToOpen(c, A, T1))).toBe(C6);
    await db.pg.query(`update classes set class_teacher_id = null where class_id = $1`, [C6]);
  });

  it('homework: the date, the only subject and the only class, and never over what the person chose', () => {
    const empty = { subjectId: '', title: '', details: '', dueDate: '', classIds: [] };
    const one = { dueDate: '2026-10-13', teaches: ['m'], classes: [{ class_id: 'c', name: '5-A' }], subjects: [{ subject_id: 'm', name: 'Maths' }, { subject_id: 'h', name: 'Hindi' }] };
    expect(filledIn(empty, one)).toMatchObject({ subjectId: 'm', dueDate: '2026-10-13', classIds: ['c'] });
    expect(filledIn({ ...empty, subjectId: 'h', dueDate: '2026-10-20' }, one)).toMatchObject({ subjectId: 'h', dueDate: '2026-10-20' });
    expect(filledIn(empty, { ...one, teaches: ['m', 'h'], classes: [...one.classes, { class_id: 'd', name: '5-B' }] })).toMatchObject({ subjectId: '', classIds: [] });
    expect(filledIn(empty, { classes: [], subjects: [] })).toEqual(empty); // what an older copy kept on the phone holds
  });
});
