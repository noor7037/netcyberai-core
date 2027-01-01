import { beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'crypto';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createTestDb, type TestDb } from '../db/pglite-harness';
import { MyDayView } from '@/components/dashboards/MyDayView';
import type { SchoolEntitlements } from '@/lib/contracts/entitlements';
import { MODULE_REGISTRY, SCHOOL_ROLES, type SchoolRole } from '@/lib/contracts/modules';
import { arrangeMyDay, bandOf, isInfoCard, placeOf, waitedFor, TODAY_CARD_TYPES, type TodayCard } from '@/lib/contracts/today-cards';
import { isMessageKey } from '@/lib/i18n';
import { loadMyDay, providersFor, TODAY_PROVIDERS } from '@/lib/today/cards';

// My Day (docs/19 rule 2, C136) on real Postgres (PGlite) with the
// migrations applied: every card is counted from the school's own rows,
// under the person's own row-level security.

let db: TestDb;
const A = randomUUID();
const B = randomUUID();
const principal = randomUUID();
const admin = randomUUID();
const teacher = randomUUID();
const otherTeacher = randomUUID();
const accountant = randomUUID();
const coordinator = randomUUID();
const classOwn = randomUUID();
const classOther = randomUUID();
const classEmpty = randomUUID();
const students: string[] = [];

const ents = (modules: Record<string, { enabled: boolean }> = {}, accessMode: SchoolEntitlements['accessMode'] = 'full'): SchoolEntitlements => ({
  schoolId: A,
  plan: 'unassigned',
  accessMode,
  modules: Object.fromEntries(MODULE_REGISTRY.map((m) => [m.id, { enabled: modules[m.id]?.enabled ?? true, source: 'plan' as const }])),
});
// A weekday unless a test says otherwise, so the attendance cards are tested every day of the week.
const day = (role: SchoolRole, user: string, e = ents(), school = A, sunday = false) =>
  db.tenant({ role: role as any, sub: user, schoolId: school }, (sql) => loadMyDay(sql, { schoolId: school, userId: user, role }, e, { sunday }));
const card = (cards: TodayCard[], type: string) => cards.find((c) => c.type === type);

beforeAll(async () => {
  db = await createTestDb();
  // The setup checklist counts class-subjects with a syllabus map (W14-I); this small database has not the real table.
  await db.pg.exec(`create table syllabus_units (school_id uuid not null, class_id uuid not null, subject_id uuid not null); grant select on syllabus_units to app_user, nca_super;`);
  // C686: today's line of the classwork log, and the order classes are listed in, for the "Today's class" card.
  await db.pg.exec(`create table syllabus_progress (school_id uuid not null, class_id uuid not null, subject_id uuid not null, topic text not null, status text not null, date date not null, unit_id uuid, note text); grant select on syllabus_progress to app_user, nca_super;`);
  // C570: Automation's cards (the real table is made by its migration, and counted in test/today/automation-card.test.ts).
  await db.pg.exec(`create table automation_cards (card_id uuid primary key default gen_random_uuid(), school_id uuid not null, student_id uuid not null, class_id uuid not null, for_user_id uuid, state text not null default 'open', evidence jsonb not null default '{}'); grant select on automation_cards to app_user, nca_super;`);
  // C578: the small test database has stubs of some tables; the columns and tables the new cards read, as the migrations make them.
  await db.pg.exec(`
    alter table payment_reports add column if not exists reported_at timestamptz not null default now();
    alter table staff_leave add column if not exists asked_at timestamptz not null default now();
    alter table staff_leave add column if not exists decided_by uuid;
    alter table staff_leave add column if not exists decided_at timestamptz;
    create table class_notices (notice_id uuid primary key default gen_random_uuid(), school_id uuid not null, class_id uuid, body text not null default 'x', status text not null default 'waiting', written_by uuid, written_at timestamptz not null default now(), decided_by uuid, decided_at timestamptz);
    create table certificate_requests (cert_id uuid primary key default gen_random_uuid(), school_id uuid not null, student_id uuid, stage text not null default 'requested', created_at timestamptz not null default now());
    create table receipts (receipt_id uuid primary key default gen_random_uuid(), school_id uuid not null, total_minor bigint not null, issued_at timestamptz not null default now(), reversed_at timestamptz);
    create table ptm_events (ptm_id uuid primary key default gen_random_uuid(), school_id uuid not null, title text not null, held_on date not null, starts_at time not null default '10:00', status text not null default 'invited', class_ids uuid[] not null default '{}');
    alter table exam_publications add column if not exists version integer not null default 1, add column if not exists published_at timestamptz not null default now();
    create table exam_outputs (school_id uuid not null, publication_id uuid not null);
    create table marking_report_links (school_id uuid not null, exam_id uuid not null, class_id uuid not null, publication_version integer not null);
    grant select on exam_outputs, marking_report_links to app_user, nca_super;
    create table school_events (event_id uuid primary key default gen_random_uuid(), school_id uuid not null, title text not null, held_on date not null, starts_at time, status text not null default 'invited', class_ids uuid[] not null default '{}');
    grant select, insert, update on class_notices, certificate_requests, receipts, ptm_events, school_events to app_user, nca_super;
  `);
  await db.platform(async (q) => {
    await q.query(`insert into schools (school_id, name, jurisdiction) values ($1, 'A', 'IN-HR'), ($2, 'B', 'IN-DL')`, [A, B]);
    for (const [id, role] of [[principal, 'principal'], [admin, 'school_admin'], [teacher, 'teacher'], [otherTeacher, 'teacher'], [accountant, 'accountant'], [coordinator, 'academic_coordinator']] as const) {
      await q.query(`insert into users (user_id, school_id, role, display_name) values ($1, $2, $3, 'Someone')`, [id, A, role]);
      await q.query(`insert into memberships (user_id, school_id, role) values ($1, $2, $3)`, [id, A, role]);
    }
    await q.query(`insert into classes (class_id, school_id, name, section, class_teacher_id) values ($1, $4, '5', 'A', $5), ($2, $4, '6', 'A', null), ($3, $4, '7', 'A', null)`, [classOwn, classOther, classEmpty, A, teacher]);
    const ownRow = randomUUID();
    await q.query(`insert into teachers (teacher_id, school_id, user_id, name) values ($1, $2, $3, 'Own')`, [ownRow, A, teacher]);
    await q.query(`insert into teacher_subjects (school_id, teacher_id, subject_id, class_id) values ($1, $2, $3, $4)`, [A, ownRow, randomUUID(), classOwn]);
    const otherRow = randomUUID();
    await q.query(`insert into teachers (teacher_id, school_id, user_id, name) values ($1, $2, $3, 'Other')`, [otherRow, A, otherTeacher]);
    await q.query(`insert into teacher_subjects (school_id, teacher_id, subject_id, class_id) values ($1, $2, $3, $4)`, [A, otherRow, randomUUID(), classOther]);
    for (let i = 0; i < 5; i++) {
      const id = randomUUID();
      students.push(id);
      await q.query(`insert into students (student_id, school_id, admission_no, name, class_id, status) values ($1, $2, $3, $4, $5, $6)`, [id, A, `A-${i}`, `Child ${i}`, i < 3 ? classOwn : classOther, i === 4 ? 'pending_consent' : 'active']);
    }
    // Another school's rows, which must never be counted.
    const classB = randomUUID();
    await q.query(`insert into classes (class_id, school_id, name, section) values ($1, $2, '5', 'A')`, [classB, B]);
    await q.query(`insert into students (school_id, admission_no, name, class_id, status) values ($1, 'B-1', 'Elsewhere', $2, 'pending_consent'), ($1, 'B-2', 'Elsewhere 2', $2, 'active')`, [B, classB]);
    await q.query(
      `insert into fees_ledger (school_id, student_id, amount_minor, due_date, status) values
         ($1, $2, 100000, (now() at time zone 'Asia/Kolkata')::date, 'pending'),
         ($1, $3, 100000, (now() at time zone 'Asia/Kolkata')::date, 'paid'),
         ($1, $2, 100000, (now() at time zone 'Asia/Kolkata')::date - 10, 'overdue'),
         ($1, $3, 100000, (now() at time zone 'Asia/Kolkata')::date - 20, 'pending'),
         ($1, $3, 100000, (now() at time zone 'Asia/Kolkata')::date - 30, 'paid'),
         ($1, $3, 100000, (now() at time zone 'Asia/Kolkata')::date + 5, 'pending')`,
      [A, students[0], students[1]]
    );
    await q.query(
      `insert into support_tickets (school_id, raised_by, raised_role, category, subject, body, status) values
         ($1, $2, 'principal', 'how_to', 'Office ticket', 'A question from the office about printing.', 'waiting_on_school'),
         ($1, $3, 'teacher', 'how_to', 'Teacher ticket', 'A question from a teacher about a class.', 'waiting_on_school'),
         ($1, $2, 'principal', 'how_to', 'Still open', 'A ticket nobody has answered yet at all.', 'open')`,
      [A, principal, teacher]
    );
  });
}, 60000);

describe('the contract', () => {
  it('every card type has one provider, and its words in both languages', () => {
    expect(TODAY_PROVIDERS.map((p) => p.type).sort()).toEqual([...TODAY_CARD_TYPES].sort());
    for (const type of TODAY_CARD_TYPES) {
      expect(isMessageKey(`today.${type}.action`), type).toBe(true);
      // A card that only informs (tomorrow's papers, the receipts of today) has its words under .done and no "why".
      const state = isInfoCard({ type }) || type === 'done-today' ? 'done' : 'todo';
      if (state === 'todo') expect(isMessageKey(`today.${type}.why`), type).toBe(true);
      expect(isMessageKey(`today.${type}.${state}`) || isMessageKey(`today.${type}.${state}.other`), type).toBe(true);
    }
  });

  it('every role has a day; what is waiting comes before what is done', () => {
    for (const role of SCHOOL_ROLES) expect(providersFor(role, ents()).length, role).toBeGreaterThan(0);
    const cards: TodayCard[] = [
      { id: 'a', type: 'attendance-class', moduleId: 'attendance', state: 'done', count: 3, href: '/app/attendance' },
      { id: 'b', type: 'tickets-waiting', moduleId: 'raise-ticket', state: 'todo', count: 1, href: '/app/help/ticket' },
    ];
    expect(arrangeMyDay(cards)).toMatchObject({ waiting: 1, cards: [{ id: 'b' }, { id: 'a' }] });
  });

  it('a module switched off takes its cards away (docs/19 rule 7); tickets are always on', () => {
    expect(providersFor('teacher', ents({ attendance: { enabled: false } })).map((p) => p.type).sort()).toEqual(['automation-absent-streak', 'complaints-overdue', 'covers-released', 'covers-today', 'flags-own-classes', 'followups-open', 'homework-to-check', 'lessons-today', 'marks-to-enter', 'replies-waiting', 'tickets-waiting', 'timetable-today', 'tomorrow-events', 'tomorrow-exams', 'tomorrow-holiday', 'tomorrow-ptm'].sort());
    expect(providersFor('teacher', ents({ academics: { enabled: false }, attendance: { enabled: false }, timetable: { enabled: false }, pulse: { enabled: false }, homework: { enabled: false }, communication: { enabled: false }, proxy: { enabled: false }, 'early-warning': { enabled: false }, complaints: { enabled: false }, exams: { enabled: false }, automation: { enabled: false }, ptm: { enabled: false }, events: { enabled: false } })).map((p) => p.type)).toEqual(['tickets-waiting']);
    expect(providersFor('accountant', ents({ fees: { enabled: false } })).map((p) => p.type)).toEqual(['tickets-waiting']);
    expect(providersFor('principal', ents({ fees: { enabled: false }, communication: { enabled: false } })).map((p) => p.type)).toEqual(['attendance-school', 'attendance-requests', 'followups-open', 'consent-waiting', 'complaints-overdue', 'complaints-new', 'tickets-waiting', 'leave-waiting', 'periods-uncovered', 'covers-not-needed', 'flags-no-action', 'checkup-attention', 'checkup-not-run', 'grading-scheme', 'results-ready', 'results-untold', 'admissions-follow-up', 'data-check-answers', 'qualifications-ending', 'timetable-draft', 'setup-checklist', 'certificates-waiting', 'tomorrow-exams', 'tomorrow-ptm', 'tomorrow-events', 'tomorrow-holiday', 'done-today']);
    expect(providersFor('principal', ents({}, 'suspended')).map((p) => p.type)).toEqual(['tickets-waiting']);
  });
});

describe('each role’s day, counted from the school’s own rows', () => {
  it('teacher: a card for their own class only, counting its active students, and only their own ticket', async () => {
    const d = await day('teacher', teacher);
    expect(d.failed).toBe(0);
    const mine = d.cards.filter((c) => c.type === 'attendance-class');
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ state: 'todo', count: 3, total: 3, subject: '5-A', href: `/app/attendance?class=${classOwn}` });
    expect(card(d.cards, 'tickets-waiting')).toMatchObject({ count: 1 });
    expect(d.cards.some((c) => ['consent-waiting', 'fees-overdue', 'fees-due-today', 'attendance-school', 'messages-held'].includes(c.type))).toBe(false);
  });

  it('teacher: one card for today’s classes, opening the first not written, done when all are; none on a Sunday (C686)', async () => {
    const own = (await db.platform((q) => q.query(`select ts.subject_id from teacher_subjects ts where ts.class_id = $1`, [classOwn]))).rows[0].subject_id as string;
    await db.platform((q) => q.query(`insert into subjects (subject_id, school_id, name) values ($1, $2, 'Maths')`, [own, A]));
    expect(card((await day('teacher', teacher)).cards, 'lessons-today')).toMatchObject({ state: 'todo', count: 1, total: 1, subject: '5-A Maths', href: `/app/today-class?class=${classOwn}&subject=${own}` });
    expect(card((await day('teacher', teacher, ents(), A, true)).cards, 'lessons-today')).toBeUndefined();
    await db.platform((q) => q.query(`insert into syllabus_progress (school_id, class_id, subject_id, topic, status, date) values ($1, $2, $3, 'Halves', 'taught', (now() at time zone 'Asia/Kolkata')::date)`, [A, classOwn, own]));
    expect(card((await day('teacher', teacher)).cards, 'lessons-today')).toMatchObject({ state: 'done', count: 1, href: '/app/today-class' });
    await db.platform((q) => q.query(`delete from syllabus_progress`));
  });

  it('a teacher who teaches a class through a subject gets that class, not the other teacher’s', async () => {
    const d = await day('teacher', otherTeacher);
    const mine = d.cards.filter((c) => c.type === 'attendance-class');
    expect(mine.map((c) => c.subject)).toEqual(['6-A']);
    // One active student there and one waiting for consent: both are marked (C143).
    expect(mine[0]).toMatchObject({ count: 2, total: 2 });
  });

  it('teacher: once attendance is saved the card turns to done, with the number marked', async () => {
    await db.platform(async (q) => {
      for (const s of students.slice(0, 2)) await q.query(`insert into attendance (school_id, student_id, class_id, date, status) values ($1, $2, $3, (now() at time zone 'Asia/Kolkata')::date, 'present')`, [A, s, classOwn]);
    });
    expect(card((await day('teacher', teacher)).cards, 'attendance-class')).toMatchObject({ state: 'todo', count: 1, total: 3 });
    await db.platform((q) => q.query(`insert into attendance (school_id, student_id, class_id, date, status) values ($1, $2, $3, (now() at time zone 'Asia/Kolkata')::date, 'absent')`, [A, students[2], classOwn]));
    const d = await day('teacher', teacher);
    expect(card(d.cards, 'attendance-class')).toMatchObject({ state: 'done', count: 3, total: 3 });
    expect(d.cards[d.cards.length - 1].type).toBe('attendance-class'); // done goes last
  });

  it('office: classes with no attendance (a class without students is not counted), consent, fees due today, tickets', async () => {
    const d = await day('school_admin', admin);
    expect(d.failed).toBe(0);
    expect(card(d.cards, 'attendance-school')).toMatchObject({ state: 'todo', count: 1, total: 2 });
    expect(card(d.cards, 'consent-waiting')).toMatchObject({ count: 1 });
    expect(card(d.cards, 'fees-due-today')).toMatchObject({ count: 1 }); // the paid one is not due
    expect(card(d.cards, 'tickets-waiting')).toMatchObject({ count: 2 }); // the office sees every ticket; the open one is not waiting on the school
    expect(card(d.cards, 'fees-overdue')).toBeUndefined();
  });

  it('principal: the things that need a principal, and "N things need you"', async () => {
    const d = await day('principal', principal);
    // Past due and unpaid, whatever its status says: one marked overdue, one still "pending". Paid and not-yet-due are not counted.
    expect(card(d.cards, 'fees-overdue')).toMatchObject({ count: 2 });
    expect(card(d.cards, 'consent-waiting')).toMatchObject({ count: 1 });
    expect(card(d.cards, 'messages-held')).toBeUndefined(); // none held today: no card, not a zero
    expect(d.waiting).toBe(d.cards.filter((c) => c.state === 'todo').length);
  });

  it('accountant: fees only, and no ticket that is not theirs', async () => {
    const d = await day('accountant', accountant);
    expect(d.cards.map((c) => c.type).sort()).toEqual(['fees-due-today', 'fees-overdue']);
  });

  it('promises to pay due today or gone by, still open, are on the fee office’s day; later or closed ones are not (C180)', async () => {
    await db.platform((q) => q.query(`insert into fee_followups (school_id, kind, status, promise_date) values
      ('${A}', 'promise', 'open', (now() at time zone 'Asia/Kolkata')::date), ('${A}', 'promise', 'open', (now() at time zone 'Asia/Kolkata')::date - 3),
      ('${A}', 'promise', 'open', (now() at time zone 'Asia/Kolkata')::date + 2), ('${A}', 'promise', 'closed', (now() at time zone 'Asia/Kolkata')::date), ('${A}', 'hardship', 'open', null)`));
    expect(card((await day('accountant', accountant)).cards, 'promises-due')).toMatchObject({ count: 2, state: 'todo', href: '/app/fees?show=promises' });
    expect(card((await day('teacher', teacher)).cards, 'promises-due')).toBeUndefined();
    await db.platform((q) => q.query(`delete from fee_followups`));
    expect(card((await day('accountant', accountant)).cards, 'promises-due')).toBeUndefined();
  });

  it('with nothing waiting there are no cards: an honest empty day', async () => {
    const d = await day('academic_coordinator', coordinator);
    expect(d).toMatchObject({ cards: [], waiting: 0, failed: 0 });
  });

  it('another school’s rows are never counted', async () => {
    const principalB = randomUUID();
    const d = await day('principal', principalB, { ...ents(), schoolId: B }, B);
    expect(card(d.cards, 'consent-waiting')).toMatchObject({ count: 1 });
    expect(card(d.cards, 'fees-overdue')).toBeUndefined();
    expect(card(d.cards, 'tickets-waiting')).toBeUndefined();
    // And asked about school A from a session of school B: row-level security gives nothing.
    const asked = await db.tenant({ role: 'principal' as any, sub: principalB, schoolId: B }, (sql) => loadMyDay(sql, { schoolId: A, userId: principalB, role: 'principal' }, ents()));
    expect(asked.cards).toEqual([]);
  });

  it('on a Sunday there is no attendance card, for the teacher or the office', async () => {
    expect((await day('teacher', teacher, ents(), A, true)).cards.some((c) => c.type === 'attendance-class')).toBe(false);
    const office = await day('school_admin', admin, ents(), A, true);
    expect(office.cards.some((c) => c.type === 'attendance-school')).toBe(false);
    expect(card(office.cards, 'consent-waiting')).toMatchObject({ count: 1 }); // the rest of the day is still there
  });

  it('a student moved to another class after being marked counts where they are now, as the Attendance screen shows', async () => {
    // students[3] is the one active student of 6-A; marked there, then moved into 5-A.
    await db.platform(async (q) => {
      await q.query(`insert into attendance (school_id, student_id, class_id, date, status) values ($1, $2, $3, (now() at time zone 'Asia/Kolkata')::date, 'present')`, [A, students[3], classOther]);
      await q.query(`update students set class_id = $2 where student_id = $1`, [students[3], classOwn]);
    });
    try {
      // The office: 5-A has four students, all marked today; 6-A keeps its student who waits for consent, unmarked.
      expect(card((await day('school_admin', admin)).cards, 'attendance-school')).toMatchObject({ state: 'todo', count: 1, total: 2 });
      // The 5-A teacher cannot see a mark made in a class they do not teach (teacher_scope_attendance), on
      // the card or on their Attendance screen: both show this one student as still to mark.
      expect(card((await day('teacher', teacher)).cards, 'attendance-class')).toMatchObject({ state: 'todo', count: 1, total: 4 });
      // 6-A is left with that one student to mark: not a false "done" from the moved student's mark.
      expect((await day('teacher', otherTeacher)).cards.filter((c) => c.type === 'attendance-class')).toMatchObject([{ state: 'todo', count: 1, total: 1 }]);
    } finally {
      await db.platform((q) => q.query(`update students set class_id = $2 where student_id = $1`, [students[3], classOther]));
    }
  });

  it('messages held back today are counted only for consent, hours and budget, and only today', async () => {
    await db.platform((q) =>
      q.query(
        `insert into communication_log (school_id, status, created_at) values
           ($1, 'blocked_consent', now()), ($1, 'blocked_budget', now()), ($1, 'blocked_pilot', now()), ($1, 'blocked_no_template', now()),
           ($1, 'blocked_consent', now() - interval '3 days'), ($1, 'delivered', now())`,
        [A]
      )
    );
    expect(card((await day('principal', principal)).cards, 'messages-held')).toMatchObject({ count: 2 });
  });

  it('a card whose query fails in the database is left out and reported; the cards after it still come', async () => {
    const original = console.error;
    console.error = () => undefined;
    try {
      const broken = { type: 'fees-overdue' as const, moduleId: 'fees' as const, roles: ['principal'] as const, load: async (sql: any) => (await sql.query('select * from a_table_that_does_not_exist')).rows };
      const d = await db.tenant({ role: 'principal' as any, sub: principal, schoolId: A }, (sql) =>
        loadMyDay(sql, { schoolId: A, userId: principal, role: 'principal' }, ents(), { sunday: false, providers: [broken, ...TODAY_PROVIDERS.filter((p) => p.type === 'consent-waiting' || p.type === 'tickets-waiting')] })
      );
      // The failed statement did not end the transaction: the two cards after it were still counted.
      expect(d.failed).toBe(1);
      expect(card(d.cards, 'consent-waiting')).toMatchObject({ count: 1 });
      expect(card(d.cards, 'tickets-waiting')).toMatchObject({ count: 2 });
    } finally {
      console.error = original;
    }
  });
});

describe('the screen', () => {
  const cards: TodayCard[] = [
    { id: 'attendance-class:1', type: 'attendance-class', moduleId: 'attendance', state: 'todo', count: 2, total: 24, subject: '5-A', href: '/app/attendance?class=1' },
    { id: 'tickets-waiting', type: 'tickets-waiting', moduleId: 'raise-ticket', state: 'todo', count: 1, href: '/app/help/ticket' },
    { id: 'attendance-class:2', type: 'attendance-class', moduleId: 'attendance', state: 'done', count: 30, total: 30, subject: '6-B', href: '/app/attendance?class=2' },
  ];
  const render = (lang: 'en' | 'hi', list = cards, failed = 0) => renderToStaticMarkup(h(MyDayView, { day: arrangeMyDay(list), lang, failed }));

  it('English: one tap per card, the count in words, why it is there', () => {
    const html = render('en');
    expect(html).toContain('2 things need you today');
    expect(html).toContain('Mark attendance: 5-A');
    expect(html).toContain('2 students out of 24 not marked yet');
    expect(html).toContain('1 ticket is waiting for your reply');
    expect(html).toContain('Attendance saved: 6-B');
    expect(html).toContain('30 students marked');
    expect(html).toContain('href="/app/attendance?class=1"');
    expect(html).toContain('Why this?');
    expect(html.indexOf('5-A')).toBeLessThan(html.indexOf('6-B'));
  });

  it('Hindi counts with the right form: one student left out of many', () => {
    const one: TodayCard = { ...cards[0], count: 1 };
    expect(render('hi', [one])).toContain('24 में से 1 विद्यार्थी की हाज़िरी बाकी है');
    expect(render('en', [one])).toContain('1 student out of 24 not marked yet');
  });

  it('Hindi: the same day in Hindi, marked as Hindi', () => {
    const html = render('hi');
    expect(html).toContain('lang="hi"');
    expect(html).toContain('हाज़िरी लगाएँ: 5-A');
    expect(html).toContain('24 में से 2 विद्यार्थियों की हाज़िरी बाकी है');
    expect(html).not.toContain('Mark attendance');
  });

  it('an empty day says so and what to do; nothing is made up', () => {
    const html = render('en', []);
    expect(html).toContain('Nothing is waiting for you today.');
    expect(html).not.toMatch(/\d+ things? needs? you/);
  });

  it('a day that could not be fully worked out says that, and does not claim to be empty', () => {
    const html = render('en', [], 1);
    expect(html).toContain('could not be worked out');
    expect(html).not.toContain('Nothing is waiting for you today.');
  });

  it('everything done: says the day is done', () => {
    expect(render('en', [cards[2]])).toContain('Everything for today is done.');
  });
});

describe('the three bands and the new cards (C578)', () => {
  const tomorrow = `((now() at time zone 'Asia/Kolkata')::date + 1)`;
  const todayAt = `(now() at time zone 'Asia/Kolkata')::date`;

  it('a card belongs to one band by its type; a finished one goes to the quiet list; information keeps its band', () => {
    expect(bandOf({ type: 'leave-waiting' })).toBe('waiting');
    expect(bandOf({ type: 'notices-waiting' })).toBe('waiting');
    expect(bandOf({ type: 'tomorrow-ptm' })).toBe('later');
    expect(bandOf({ type: 'fees-overdue' })).toBe('now');
    expect(placeOf({ type: 'attendance-class', state: 'done' })).toBe('done');
    expect(placeOf({ type: 'tomorrow-exams', state: 'done' })).toBe('later');
    expect(placeOf({ type: 'money-in-today', state: 'done' })).toBe('now');
    expect(placeOf({ type: 'done-today', state: 'done' })).toBe('done');
  });

  it('how long a record has waited, in the largest unit, never from a time in the future', () => {
    const now = new Date('2026-12-07T12:00:00Z');
    expect(waitedFor('2026-12-07T11:59:30Z', now)).toEqual({ unit: 'minute', value: 0 });
    expect(waitedFor('2026-12-07T11:15:00Z', now)).toEqual({ unit: 'minute', value: 45 });
    expect(waitedFor('2026-12-07T09:00:00Z', now)).toEqual({ unit: 'hour', value: 3 });
    expect(waitedFor('2026-12-04T12:00:00Z', now)).toEqual({ unit: 'day', value: 3 });
    expect(waitedFor('2026-12-08T12:00:00Z', now)).toBeNull();
    expect(waitedFor(undefined, now)).toBeNull();
  });

  it('the principal: notices, certificates, leave and late attendance wait with their age; money and tomorrow are counted from records', async () => {
    const asked = randomUUID();
    await db.platform(async (q) => {
      await q.query(`insert into class_notices (school_id, class_id, written_by, written_at) values ($1, $2, $3, now() - interval '3 hours')`, [A, classOwn, teacher]);
      await q.query(`insert into certificate_requests (school_id, student_id, created_at) values ($1, $2, now() - interval '2 days')`, [A, students[0]]);
      await q.query(`insert into receipts (school_id, total_minor) values ($1, 150000), ($1, 50000)`, [A]);
      await q.query(`insert into receipts (school_id, total_minor, reversed_at) values ($1, 999900, now())`, [A]);
      await q.query(`insert into ptm_events (school_id, title, held_on) values ($1, 'Class 5 PTM', ${tomorrow}), ($1, 'Draft PTM', ${tomorrow})`, [A]);
      await q.query(`update ptm_events set status = 'draft' where title = 'Draft PTM'`);
      await q.query(`insert into school_events (school_id, title, held_on) values ($1, 'Sports day', ${tomorrow}), ($1, 'Last week', ${todayAt} - 7)`, [A]);
      await q.query(`insert into school_holidays (school_id, holiday_date, name) values ($1, ${tomorrow}, 'Founders day')`, [A]);
      await q.query(`insert into staff_leave (leave_id, school_id, user_id, status, asked_at) values ($1, $2, $3, 'waiting', now() - interval '5 hours')`, [asked, A, teacher]);
    });
    const d = await day('principal', principal);
    expect(d.failed).toBe(0);
    const notices = card(d.cards, 'notices-waiting');
    expect(notices).toMatchObject({ count: 1, href: '/app/communication?show=notices' });
    expect(waitedFor(notices!.since, new Date())).toMatchObject({ unit: 'hour', value: 3 });
    expect(waitedFor(card(d.cards, 'certificates-waiting')!.since, new Date())).toMatchObject({ unit: 'day', value: 2 });
    expect(card(d.cards, 'money-in-today')).toMatchObject({ state: 'done', count: 2, subject: '₹2,000.00' });
    expect(card(d.cards, 'tomorrow-ptm')).toMatchObject({ count: 1, subject: 'Class 5 PTM' });
    expect(card(d.cards, 'tomorrow-events')).toMatchObject({ count: 1, subject: 'Sports day' });
    expect(card(d.cards, 'tomorrow-holiday')).toMatchObject({ subject: 'Founders day' });
    expect(card(d.cards, 'tomorrow-exams')).toBeUndefined();
    // Information is never counted as waiting; only the todo cards are.
    expect(d.waiting).toBe(d.cards.filter((c) => c.state === 'todo').length);
    // A teacher is not asked to approve notices or certificates.
    const t = await day('teacher', teacher);
    expect(card(t.cards, 'notices-waiting')).toBeUndefined();
    expect(card(t.cards, 'certificates-waiting')).toBeUndefined();
    expect(card(t.cards, 'money-in-today')).toBeUndefined();
  });

  it('results published this week whose parents were not told wait for the people who may tell them, and go once told (C688)', async () => {
    const [exam, old, told, reopened] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
    await db.platform(async (q) => {
      const put = (id: string, cls: string, at: string, reopenedAt = 'null') => q.query(`insert into exam_publications (publication_id, school_id, exam_id, class_id, version, published_at, reopened_at) values ($1, $2, $3, $4, 1, now() - interval '${at}', ${reopenedAt})`, [id, A, exam, cls]);
      await put(old, classEmpty, '9 days');
      await put(told, classOther, '2 days');
      await put(reopened, classEmpty, '1 day', 'now()');
      await q.query(`insert into exam_outputs (school_id, publication_id) values ($1, $2)`, [A, told]);
    });
    const waits = async (role: SchoolRole, user: string) => card((await day(role, user)).cards, 'results-untold');
    expect(await waits('principal', principal)).toBeUndefined(); // too old, told already, or open again
    const id = randomUUID();
    await db.platform((q) => q.query(`insert into exam_publications (publication_id, school_id, exam_id, class_id, version, published_at) values ($1, $2, $3, $4, 2, now() - interval '3 hours')`, [id, A, exam, classOwn]));
    expect(await waits('principal', principal)).toMatchObject({ state: 'todo', count: 1, subject: '5-A', href: `/app/exams/${exam}/classes/${classOwn}` });
    expect(await waits('school_admin', admin)).toBeDefined();
    expect([await waits('teacher', teacher), card((await day('principal', principal, ents(), B)).cards, 'results-untold')]).toEqual([undefined, undefined]);
    // A private link already sent for this version is telling too.
    await db.platform((q) => q.query(`insert into marking_report_links (school_id, exam_id, class_id, publication_version) values ($1, $2, $3, 2)`, [A, exam, classOwn]));
    expect(await waits('principal', principal)).toBeUndefined();
    await db.platform((q) => q.query(`delete from exam_publications where exam_id = $1`, [exam]));
  });

  it('done today counts only the decisions this person made today', async () => {
    await db.platform(async (q) => {
      await q.query(`update class_notices set status = 'sent', decided_by = $1, decided_at = now() where school_id = $2`, [principal, A]);
    });
    const d = await day('principal', principal);
    expect(card(d.cards, 'done-today')).toMatchObject({ state: 'done', count: 1 });
    expect(card(d.cards, 'notices-waiting')).toBeUndefined(); // it disappears when done
    expect(card((await day('school_admin', admin)).cards, 'done-today')).toBeUndefined();
    // Leave is never counted by person, so it is not part of this count.
    expect(TODAY_PROVIDERS.find((p) => p.type === 'done-today')!.load.toString()).not.toContain('staff_leave');
  });

  it('the screen: three bands, the waited time on a waiting line, and Later beside the rest on a laptop', () => {
    const now = new Date('2026-12-07T12:00:00Z');
    const list: TodayCard[] = [
      { id: 'leave-waiting', type: 'leave-waiting', moduleId: 'staff', state: 'todo', count: 1, href: '/app/staff', since: '2026-12-07T09:00:00Z' },
      { id: 'tickets-waiting', type: 'tickets-waiting', moduleId: 'raise-ticket', state: 'todo', count: 1, href: '/app/help/ticket' },
      { id: 'tomorrow-holiday', type: 'tomorrow-holiday', moduleId: 'events', state: 'done', count: 1, subject: 'Founders day', href: '/app/events' },
    ];
    const html = renderToStaticMarkup(h(MyDayView, { day: arrangeMyDay(list), lang: 'en', now }));
    expect(html).toContain('data-band="now"');
    expect(html).toContain('data-band="waiting"');
    expect(html).toContain('data-band="later"');
    expect(html).toContain('Waiting for you');
    expect(html).toContain('Waiting 3 hours');
    expect(html).toContain('Holiday tomorrow: Founders day');
    expect(html).not.toContain('data-band="done"');
    expect(html.indexOf('data-band="now"')).toBeLessThan(html.indexOf('data-band="waiting"'));
    expect(html.indexOf('data-band="waiting"')).toBeLessThan(html.indexOf('data-band="later"'));
    const hi = renderToStaticMarkup(h(MyDayView, { day: arrangeMyDay(list), lang: 'hi', now }));
    expect(hi).toContain('3 घंटे से इंतज़ार में');
    expect(hi).toContain('कल छुट्टी है: Founders day');
  });
});
