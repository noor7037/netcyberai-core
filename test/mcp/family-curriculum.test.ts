import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { A, accessFor, CLIENT, ORIGIN, PRINCIPAL, seed, setEnv, u } from './helpers';

// The books behind a parent's connected assistant (C666): the real route, the harness database under the real row-level
// security, and the real chapter files. A Class 3 child of a state board whose school set its own English book, and the
// walls around them: another child, another school's book, another class. Every name is made up.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
const q = async (sql: string, params: unknown[] = []) => (await db.pg.query(sql, params)).rows;
const FAMILY_RESOURCE = `${ORIGIN}/api/family/mcp`;
const [ACC, OTHER, CHILD, LONE] = [u(301), u(302), u(311), u(312)];
const [CLASS3, STUDENT, PARENT, LINK, ENG, EXAM, PAPER, PAST, EXAM_OLD] = [u(321), u(322), u(323), u(324), u(325), u(326), u(327), u(328), u(329)];
const NAMES = ['Alina', 'Zoya', 'ZZ School A', 'Rohan Guardian', 'ZZ Half-yearly', 'ZZ Unit test'];
const BOOK = 'vani.eau3';
const CH1 = 'u.c03.english.eau3.ch01';
const day = (n: number) => new Date(Date.now() + 19_800_000 + n * 86_400_000).toISOString().slice(0, 10);

const access: Record<string, string> = {};
async function connect(account: string, child: string) {
  const [g] = await q(`insert into mcp_family_grants (account_id, child_id, client_id, client_name, scope, expires_at) values ($1, $2, '${CLIENT}', 'Claude', 'read', now() + interval '20 days') returning grant_id`, [account, child]);
  access[child] = await accessFor(g.grant_id, account, 0, FAMILY_RESOURCE);
}
async function rpc(child: string, method: string, params: unknown) {
  const { POST } = await import('@/app/api/family/mcp/route');
  const res = await POST(
    new NextRequest(FAMILY_RESOURCE, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18', authorization: `Bearer ${access[child]}` },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    })
  );
  return res.json();
}
async function tool(child: string, name: string, args: Record<string, unknown> = {}) {
  const r = await rpc(child, 'tools/call', { name, arguments: args });
  const text = r.result.content[0].text as string;
  for (const n of [...NAMES, ACC, OTHER, CHILD, LONE, STUDENT, LINK, A]) expect(text).not.toContain(n);
  return { isError: r.result.isError === true, text, body: r.result.isError ? null : JSON.parse(text) };
}

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  setEnv(db.url);
  await seed(db);
  await db.pg.exec(`
    insert into classes (class_id, school_id, name, grade, section) values ('${CLASS3}', '${A}', '3-A', '3', 'A');
    insert into students (student_id, school_id, admission_no, name, class_id, status) values ('${STUDENT}', '${A}', 'C3-1', 'Alina Z', '${CLASS3}', 'active');
    insert into parents (parent_id, school_id, name, phone, relation) values ('${PARENT}', '${A}', 'Rohan Guardian', '9800000031', 'Father');
    insert into parent_student_map (school_id, parent_id, student_id) values ('${A}', '${PARENT}', '${STUDENT}');
    insert into consent_ledger (school_id, student_id, purpose, granted, verification_method, notice_version) values ('${A}', '${STUDENT}', 'core_records', true, 'school_attested', 'v1');
    insert into subjects (subject_id, school_id, name) values ('${ENG}', '${A}', 'English');
    insert into syllabus_units (school_id, class_id, subject_id, chapter, topic, position) values ('${A}', '${CLASS3}', '${ENG}', 'Poem one', 'New words', 1);
    insert into school_books (school_id, class_level, subject, book_id) values ('${A}', 3, 'english', '${BOOK}');
    insert into exams (exam_id, school_id, name, term, created_by) values ('${EXAM}', '${A}', 'ZZ Half-yearly', 'Term 1', '${PRINCIPAL}'), ('${EXAM_OLD}', '${A}', 'ZZ Unit test', 'Term 1', '${PRINCIPAL}');
    insert into family.accounts (account_id, email) values ('${ACC}', 'c-one@example.org'), ('${OTHER}', 'c-two@example.org');
    insert into family.children (child_id, account_id, first_name, class_level, board_id, language, style, state_code) values
      ('${CHILD}', '${ACC}', 'Alina', 3, 'STATE', 'en', 'en', 'IN-HR'), ('${LONE}', '${OTHER}', 'Zoya', 3, 'CBSE', 'en', 'en', 'IN-HR');
    insert into family.school_links (link_id, account_id, school_id, parent_id) values ('${LINK}', '${ACC}', '${A}', '${PARENT}');
    insert into family.child_links (child_id, link_id, account_id, student_id) values ('${CHILD}', '${LINK}', '${ACC}', '${STUDENT}');
    insert into family.consents (account_id, purpose, granted, verification_method, notice_version) values ('${ACC}', 'study_core', true, 'parent_tap', 'fam-notice-5'), ('${OTHER}', 'study_core', true, 'parent_tap', 'fam-notice-5');
    insert into family.topic_progress (account_id, child_id, topic_key, subject, answered, correct) values ('${ACC}', '${CHILD}', '${CH1}.t01', 'english', 5, 2);
  `);
  for (const [id, exam, on] of [[PAPER, EXAM, day(2)], [PAST, EXAM_OLD, day(-1)]]) {
    await q(`insert into exam_papers (paper_id, school_id, exam_id, class_id, subject_id, components, paper_date, created_by) values ($1, '${A}', $3, '${CLASS3}', '${ENG}', '[{"key": "theory", "name": "Theory", "max": 80, "share": null}]'::jsonb, $2, '${PRINCIPAL}')`, [id, on, exam]);
  }
  await q(`update control.settings set value = '"on"'::jsonb where key = 'mcp.parents'`);
  await connect(ACC, CHILD);
  await connect(OTHER, LONE);
}, 120_000);
afterAll(async () => {
  await (await import('@/lib/auth/db')).endPool();
  await db?.stop();
});
beforeEach(async () => {
  await q(`delete from mcp_rate_windows`);
});
const shareSchool = (granted: boolean) => q(`insert into family.consents (account_id, purpose, granted, verification_method, notice_version, created_at) values ($1, 'school_link', $2, 'parent_tap', 'fam-notice-5', clock_timestamp())`, [ACC, granted]);

describe('parent MCP: the child’s own books', () => {
  it('lists seven read-only tools', async () => {
    const { result } = await rpc(CHILD, 'tools/list', {});
    expect(result.tools.map((t: { name: string }) => t.name).sort()).toEqual(['answers', 'chapter', 'chapter_progress', 'child_snapshot', 'context', 'questions', 'syllabus']);
    for (const t of result.tools) expect(t.annotations).toMatchObject({ readOnlyHint: true, destructiveHint: false });
  });

  it('finds the English book the school set, and says why there are no exam days until the parent allows it', async () => {
    const { body } = await tool(CHILD, 'syllabus', { subject: 'english' });
    expect(body.books).toHaveLength(1);
    expect(body.books[0]).toMatchObject({ title: 'English Around Us 3', chosenBy: 'the child’s school' });
    expect(body.books[0].chapters).toHaveLength(15);
    expect(body.books[0].chapters[0].chapterKey).toBe(CH1);
    expect(body.exams).toMatchObject({ available: false, reason: 'parent_has_not_allowed' });
    expect(body.schoolChapters.available).toBe(false);
  });

  it('gives the coming exam day and the school’s chapters once the parent allows it, and stops when they withdraw', async () => {
    await shareSchool(true);
    const { body } = await tool(CHILD, 'syllabus', { subject: 'english' });
    expect(body.exams).toEqual({ available: true, coming: [{ subject: 'English', date: day(2) }] });
    expect(body.schoolChapters.subjects).toEqual([{ subject: 'English', chapters: [{ title: 'Poem one', topics: ['New words'] }] }]);
    // An exam shows whichever subject was asked; none entered is said as that, never as "no exam".
    expect((await tool(CHILD, 'syllabus', { subject: 'mathematics' })).body.exams.coming).toHaveLength(1);
    await q(`update exam_papers set paper_date = null where paper_id = $1`, [PAPER]);
    expect((await tool(CHILD, 'syllabus')).body.exams).toMatchObject({ coming: [], note: expect.stringContaining('does not mean there is no exam') });
    await q(`update exam_papers set paper_date = $2 where paper_id = $1`, [PAPER, day(2)]);
    await shareSchool(false);
    expect((await tool(CHILD, 'syllabus')).body.exams.available).toBe(false);
  });

  it('teaches a whole topic: chapter, lesson, questions without answers, then the checked answers', async () => {
    const chapter = (await tool(CHILD, 'chapter', { chapterKey: CH1 })).body;
    expect(chapter.learningObjectives.length).toBeGreaterThan(0);
    const topicId = chapter.topics[1].topicId;
    const lesson = (await tool(CHILD, 'chapter', { chapterKey: CH1, topicId })).body;
    expect(lesson.lesson.map((s: { step: string }) => s.step)).toEqual(expect.arrayContaining(['opening question', 'explain']));
    expect(JSON.stringify(lesson)).not.toContain('<svg');
    const asked = await tool(CHILD, 'questions', { chapterKey: CH1, set: topicId, type: 'mcq', count: 3 });
    expect(asked.body.questions).toHaveLength(3);
    expect(asked.text).not.toMatch(/"(answer|whyEachOption|modelAnswer)"/);
    const ids = asked.body.questions.map((x: { questionId: string }) => x.questionId);
    const got = (await tool(CHILD, 'answers', { chapterKey: CH1, questionIds: [...ids, 't99:nothing'] })).body;
    expect(got.answers.map((a: { questionId: string }) => a.questionId)).toEqual(ids);
    expect(got.notFound).toEqual(['t99:nothing']);
    // Each answer is one of the options that were shown, letter and words.
    got.answers.forEach((a: { answer: string }, i: number) => expect(asked.body.questions[i].options).toContain(a.answer));
  });

  it('gives the short and long questions of a Class 3 chapter, and their marking points only on asking', async () => {
    const asked = await tool(CHILD, 'questions', { chapterKey: CH1, set: 'written' });
    expect(asked.body.availableByType).toEqual({ short: 4, long: 2 });
    expect(asked.text).not.toContain('modelAnswer');
    const { answers } = (await tool(CHILD, 'answers', { chapterKey: CH1, questionIds: [asked.body.questions[5].questionId] })).body;
    expect(answers[0].modelAnswer).toBeTruthy();
    expect(answers[0].markingPoints).toHaveLength(3);
  });

  it('pages through every question once', async () => {
    const seen: string[] = [];
    let from: number | null = 0;
    let total = 0;
    while (from !== null) {
      const { body } = await tool(CHILD, 'questions', { chapterKey: CH1, from, count: 20 });
      seen.push(...body.questions.map((x: { questionId: string }) => x.questionId));
      total = body.total;
      from = body.nextFrom;
    }
    expect(seen).toHaveLength(total);
    expect(new Set(seen).size).toBe(total);
  });

  it('gives no kept question of a chapter a school is testing on, by list or by id (C679)', async () => {
    const all = async () => {
      const ids: string[] = [];
      for (let from: number | null = 0; from !== null; ) {
        const page: { questions: { questionId: string }[]; nextFrom: number | null } = (await tool(CHILD, 'questions', { chapterKey: CH1, count: 20, from })).body;
        ids.push(...page.questions.map((x) => x.questionId));
        from = page.nextFrom;
      }
      return ids;
    };
    const before = await all();
    const [g] = await q(
      `insert into improvement_groups (school_id, class_id, subject, book_id, chapters, starts_on, ends_on, target_points, start_test, end_test, created_by)
       select '${A}', '${CLASS3}', 'english', '${BOOK}', jsonb_build_array(jsonb_build_object('key', $1::text)), $2::date, $3::date, 10, t, t, '${PRINCIPAL}'
         from (select jsonb_agg('{}'::jsonb) as t from generate_series(1, 10)) x returning group_id`,
      [CH1, day(0), day(30)]
    );
    const during = await all();
    const gone = before.filter((x) => !during.includes(x));
    expect(gone.length).toBeGreaterThan(0);
    expect((await tool(CHILD, 'answers', { chapterKey: CH1, questionIds: [gone[0]] })).body).toMatchObject({ answers: [], notFound: [gone[0]] });
    await q(`update improvement_groups set stopped_at = now(), stopped_by = '${PRINCIPAL}' where group_id = $1`, [g.group_id]);
    expect(await all()).toEqual(before);
  });

  it('says plainly when a kind of question or a topic is not there', async () => {
    expect((await tool(CHILD, 'questions', { chapterKey: CH1, type: 'case' })).body).toMatchObject({ available: false, reason: 'no_such_questions', total: 0 });
    expect((await tool(CHILD, 'chapter', { chapterKey: CH1, topicId: 't99' })).body).toMatchObject({ available: false, reason: 'no_such_topic' });
    expect((await tool(CHILD, 'syllabus', { subject: 'physics' })).body).toMatchObject({ available: false, reason: 'no_book', books: [] });
  });

  it('shows what this child did in the chapter, and names book topics in the snapshot', async () => {
    const p = (await tool(CHILD, 'chapter_progress', { chapterKey: CH1 })).body;
    expect(p.topics[0]).toMatchObject({ topicId: 't01', started: true, answered: 5, correct: 2, mastered: false });
    expect(p.topics[1].started).toBe(false);
    const snap = (await tool(CHILD, 'child_snapshot')).body;
    expect(snap.practiseNext[0]).toMatchObject({ topicKey: `${CH1}.t01`, title: p.topics[0].title });
    expect(snap.school.available).toBe(false);
  });
});

describe('parent MCP: the walls around the books', () => {
  it('another family’s child gets the board’s book, never the school’s, by any tool', async () => {
    const { body } = await tool(LONE, 'syllabus', { subject: 'english' });
    expect(body.books[0].chosenBy).toBe('the board');
    expect(body.exams.reason).toBe('no_school_link');
    for (const [name, extra] of [['chapter', {}], ['questions', {}], ['answers', { questionIds: ['test:x1'] }], ['chapter_progress', {}]] as const) {
      expect((await tool(LONE, name, { chapterKey: CH1, ...extra })).body).toMatchObject({ available: false, reason: 'not_this_childs_chapter' });
    }
  });

  it('refuses another class’s chapter and a chapter that does not exist with the same words', async () => {
    const { BOOKS } = await import('@/lib/family/books');
    const older = BOOKS.find((b) => b.classLevel === 9)!.chapters[0].key;
    const a = (await tool(CHILD, 'chapter', { chapterKey: older })).body;
    expect(a).toMatchObject({ available: false, reason: 'not_this_childs_chapter' });
    expect((await tool(CHILD, 'chapter', { chapterKey: 'u.c03.english.none.ch01' })).body).toEqual(a);
    expect((await tool(CHILD, 'chapter', { chapterKey: '../../package' })).isError).toBe(true);
  });

  it('a link the school or family ended takes the school’s book away at the next call', async () => {
    await q(`update family.school_links set revoked_at = now(), revoked_by = 'family' where link_id = $1`, [LINK]);
    expect((await tool(CHILD, 'chapter', { chapterKey: CH1 })).body).toMatchObject({ reason: 'not_this_childs_chapter' });
    // A state board's child is back on the NCERT book, and the assistant is told whose book it is (C718).
    expect((await tool(CHILD, 'syllabus', { subject: 'english' })).body.books[0].chosenBy).toMatch(/NCERT book.*no book of this child’s own board/);
  });

  it('reads nothing without the parent’s study consent', async () => {
    await q(`insert into family.consents (account_id, purpose, granted, verification_method, notice_version, created_at) values ($1, 'study_core', false, 'parent_tap', 'fam-notice-5', clock_timestamp())`, [OTHER]);
    expect((await tool(LONE, 'syllabus')).body).toMatchObject({ available: false, reason: 'study_not_agreed' });
  });
});

describe('every question in every book can be asked and answered', () => {
  it('has words for each question and an answer that is one of its options', async () => {
    const { BOOKS } = await import('@/lib/family/books');
    const { readerChapter } = await import('@/lib/family/reader-library');
    const { bankOf } = await import('@/lib/family/assistant-curriculum');
    const bad: string[] = [];
    let n = 0;
    for (const book of BOOKS) {
      for (const chapter of book.chapters) {
        const raw = await readerChapter(book, chapter);
        for (const x of bankOf(raw, 'en')) {
          n += 1;
          if (!x.ok) bad.push(`${chapter.key} ${x.questionId}`);
        }
      }
    }
    expect(bad).toEqual([]);
    expect(n).toBeGreaterThan(0);
  }, 60_000);
});
