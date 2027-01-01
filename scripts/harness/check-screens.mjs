// "Check copies" for the screenshot harness (C684): the class picked, the question paper photographed (pages drawn in
// the browser, the AI's answer stood in for), the questions corrected and saved, the class test's own screen after, and
// the principal's card when every child has a mark. Each screen is checked with axe and against the database, and
// everything is put back, so the screens that follow see the same school. Illustrative only: no real school, child or
// question. Loaded only by run.mjs, into a throwaway local database.
//
//   checkScreens(ctx)   [who, name, route, prepare(page), after(page)] as run.mjs's list wants them
import { createRequire } from 'node:module';
import { clearMarking, MK, seedMarking } from './marking-seed.mjs';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const MATHS = '00000000-0000-4000-8000-0000000d0001';

// What the AI would answer for the two pages: a total, a choice, and one question whose marks were cut off in the photo.
const q = (label, section, text, marks, more = {}) => ({ label, section, text, marks, kind: 'short', options: [], choice: null, answer: '', ...more });
const PAGES = [
  {
    page: 'questions', language: 'en', totalMarks: 20, continues: '', marksEach: 1, choices: {},
    questions: [
      q('1', 'A', 'Which fraction is the same as one half?', 1, { kind: 'objective', options: ['2/4', '2/3', '3/4', '1/3'] }),
      q('2', 'A', 'Write 3/10 as a decimal.', 1),
      q('3', 'A', 'How many minutes are there in two and a half hours?', 2),
      q('4', 'B', 'A ribbon of 12 m is cut into 8 equal pieces. How long is each piece?', null),
    ],
  },
  {
    page: 'questions', language: 'en', totalMarks: null, continues: '', marksEach: null, choices: { A: 1 },
    questions: [
      q('5', 'B', 'Draw a rectangle 6 cm long and 4 cm wide, and find its area and perimeter.', 5, { kind: 'long' }),
      q('6', 'C', 'A shop sells 15 pens for 180 rupees. Find the cost of 7 pens.', 7, { kind: 'long', choice: 'A' }),
      q('6', 'C', 'A train covers 240 km in 4 hours. How far does it go in 7 hours?', 7, { kind: 'long', choice: 'A' }),
    ],
  },
];

export function checkScreens({ db, SCHOOL, PEOPLE, CLASS_5A, speak, backToEnglish }) {
  const route = '/app/exams/check';
  const place = `${CLASS_5A}:${MATHS}`;
  let before;
  let axeFound = [];
  let seen = {};

  const clearTests = () =>
    db.pg.exec(`set session_replication_role = replica;
      delete from marking_questions where paper_id in (select p.paper_id from exam_papers p join exams e using (exam_id) where e.school_id = '${SCHOOL}' and e.quick);
      delete from marking_setups where paper_id in (select p.paper_id from exam_papers p join exams e using (exam_id) where e.school_id = '${SCHOOL}' and e.quick);
      delete from marks where exam_id in (select exam_id from exams where school_id = '${SCHOOL}' and quick);
      delete from exam_papers where exam_id in (select exam_id from exams where school_id = '${SCHOOL}' and quick);
      delete from exams where school_id = '${SCHOOL}' and quick;
      delete from audit_log where school_id = '${SCHOOL}' and after_state ->> 'class_test' = 'true';
      set session_replication_role = origin;`);
  const seed = async () => {
    seen = {};
    before ??= {
      entitlement: (await db.pg.query(`select enabled, source, limits from school_module_entitlements where school_id = $1 and module_id = 'exams'`, [SCHOOL])).rows[0] ?? null,
      provider: (await db.pg.query(`select 1 from control.ai_providers where provider_id = 'stand-in'`)).rows.length > 0,
      profiles: (await db.pg.query(`select profile_id, provider_id, model, enabled from control.ai_profiles where profile_id in ('exams.read_pages', 'exams.mark')`)).rows,
    };
    await seedMarking(db, { school: SCHOOL, principal: PEOPLE.principal.sub, teacher: PEOPLE.teacher.sub });
  };
  const putBack = async () => {
    await clearTests();
    await clearMarking(db, SCHOOL);
    if (!before) return;
    for (const p of before.profiles) await db.pg.query(`update control.ai_profiles set provider_id = $2, model = $3, enabled = $4 where profile_id = $1`, [p.profile_id, p.provider_id, p.model, p.enabled]);
    if (!before.provider) await db.pg.query(`delete from control.ai_providers where provider_id = 'stand-in'`);
    if (!before.entitlement) await db.pg.query(`delete from school_module_entitlements where school_id = $1 and module_id = 'exams'`, [SCHOOL]);
    else await db.pg.query(`update school_module_entitlements set enabled = $2, source = $3, limits = $4::jsonb where school_id = $1 and module_id = 'exams'`, [SCHOOL, before.entitlement.enabled, before.entitlement.source, JSON.stringify(before.entitlement.limits)]);
    before = undefined;
  };
  const axe = async (page, name) => {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.addScriptTag({ path: AXE });
    const found = await page.evaluate(async () => {
      const r = await window.axe.run(document.querySelector('[data-module-page]') ?? document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
      const small = [...document.querySelectorAll('[data-module-page] button, [data-module-page] summary, [data-module-page] label[data-paper-camera], [data-module-page] label[data-paper-files]')]
        .filter((e) => e.offsetParent && !e.closest('[data-info-tip]'))
        .map((e) => [e, e.getBoundingClientRect()])
        .filter(([, b]) => b.height > 0 && b.height < 43.5)
        .map(([e, b]) => `${Math.round(b.height)}px ${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30)}`);
      return { bad: r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`), small };
    });
    for (const f of found.bad) axeFound.push(`${name}: ${f}`);
    seen.small = found.small;
  };
  const finish = (check, { hindi = false } = {}) => async (page) => {
    const problems = [];
    try {
      if (hindi) await backToEnglish(page);
      if (check) await check(page).catch((e) => problems.push(e.message));
      if (seen.small?.length) problems.push(`buttons under 44 px: ${seen.small.join('; ')}`);
    } finally {
      await page.goto('about:blank').catch(() => undefined);
      await page.unroute('**/api/app/marking/question-paper').catch(() => undefined);
      // The throwaway database has one connection: a request the page still had open may hold it for a moment, and the
      // clean-up would run inside that request's transaction. Try again until it is free.
      for (let tries = 0; ; tries++) {
        try {
          await putBack();
          break;
        } catch (e) {
          if (tries >= 10) throw e;
          await new Promise((r) => setTimeout(r, 500));
        }
      }
    }
    if (axeFound.length) problems.push(`axe found ${axeFound.join('; ')}`);
    axeFound = [];
    if (problems.length) throw new Error(problems.join(' | '));
  };
  const text = async (page, sel) => ((await page.locator(sel).first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();

  // A question paper drawn in the browser, as a phone would photograph it.
  const photo = async (page, n) => {
    const lines = PAGES[n].questions.map((x) => `${x.label}. ${x.text}`);
    const b64 = await page.evaluate(
      ([title, rows]) => {
        const c = document.createElement('canvas');
        c.width = 1500;
        c.height = 2000;
        const g = c.getContext('2d');
        g.fillStyle = '#f6f3ea';
        g.fillRect(0, 0, 1500, 2000);
        g.fillStyle = '#222';
        g.font = 'bold 54px serif';
        g.fillText(title, 150, 200);
        g.font = '40px serif';
        rows.forEach((r, i) => g.fillText(r.slice(0, 62), 150, 360 + i * 190));
        return c.toDataURL('image/jpeg', 0.85).split(',')[1];
      },
      [`Mathematics, page ${n + 1}`, lines]
    );
    return { name: `page-${n + 1}.jpg`, mimeType: 'image/jpeg', buffer: Buffer.from(b64, 'base64') };
  };
  const open = async (page) => {
    await seed();
    await page.route('**/api/app/marking/question-paper', async (r) => {
      const body = r.request().postDataBuffer()?.toString('latin1') ?? '';
      const no = Number(/name="pageNo"\r\n\r\n(\d)/.exec(body)?.[1] ?? 1);
      (seen.sent ??= []).push({ no, carry: /name="carry"\r\n\r\n([^\r]*)/.exec(body)?.[1] ?? null });
      await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ page: PAGES[no - 1] }) });
    });
    await page.reload({ waitUntil: 'networkidle' });
    await page.locator('[data-check-copies]').waitFor({ timeout: 30000 });
  };
  const toPaper = async (page) => {
    await page.locator(`[data-check-place="${place}"]`).click();
    // The office's own paper is offered first, by its name.
    await page.locator('[data-check-which]').waitFor({ timeout: 10000 });
    seen.which = await text(page, '[data-check-which]');
    await page.locator('[data-check-new]').click();
    await page.locator('[data-paper-photos]').waitFor({ timeout: 10000 });
  };
  const takePhotos = async (page) => {
    await toPaper(page);
    for (const n of [0, 1]) {
      await page.locator('#chk-camera').setInputFiles(await photo(page, n));
      await page.locator(`[data-paper-shots] > li:nth-child(${n + 1})[data-shot="read"]`).waitFor({ timeout: 30000 });
    }
  };
  const toList = async (page) => {
    await takePhotos(page);
    await page.locator('[data-paper-done]').click();
    await page.locator('[data-paper-save]').waitFor({ timeout: 10000 });
  };

  const openClass = (lang) => async (page) => {
    await open(page);
    seen.begun = await page.locator('[data-check-begun] [data-check-paper]').count();
    seen.places = await page.locator('[data-check-place]').count();
    if (lang === 'hi') {
      await speak('हिन्दी')(page);
      await page.waitForTimeout(500);
    }
    await axe(page, `class ${lang}`);
  };
  const classChecks = async () => {
    if (seen.begun < 1 || seen.places < 1) throw new Error(`the class step: ${JSON.stringify(seen)}`);
  };
  const openPhotos = async (page) => {
    await open(page);
    await takePhotos(page);
    await axe(page, 'photos');
  };
  const photoChecks = async () => {
    if (!/Half-yearly/.test(seen.which)) throw new Error(`the office's paper is not offered: ${seen.which}`);
    if (seen.sent?.length !== 2 || seen.sent[0].carry !== null || JSON.parse(seen.sent[1].carry).lastLabel !== '4') throw new Error(`the pages sent: ${JSON.stringify(seen.sent)}`);
  };
  const openList = (lang) => async (page) => {
    await open(page);
    await toList(page);
    seen.sum = await text(page, '[data-paper-sum]');
    if (lang === 'hi') {
      await speak('हिन्दी')(page);
      await page.waitForTimeout(500);
    }
    await axe(page, `list ${lang}`);
  };
  const listChecks = async () => {
    if (!/Questions: 7/.test(seen.sum) || !/1 question has no marks yet/.test(seen.sum)) throw new Error(`the list's sum: ${seen.sum}`);
  };
  // The missing marks typed, saved: one class test in the teacher's name, its total the questions', its copies next.
  const openMade = async (page) => {
    await open(page);
    await toList(page);
    await page.locator('[data-paper-save]').click();
    await page.locator('[data-paper-error]').waitFor({ timeout: 10000 });
    await page.locator('#chk-q-3-marks').fill('4');
    await page.locator('[data-paper-adds]').waitFor({ timeout: 10000 });
    await page.locator('#chk-name').fill('Unit test 2');
    await page.locator('[data-paper-save]').click();
    await page.waitForURL(/\/app\/exams\/papers\/[0-9a-f-]+\/marking/, { timeout: 30000 });
    await page.locator('[data-scripts-uploader]').waitFor({ timeout: 30000 });
    await page.waitForLoadState('networkidle');
    seen.steps = await page.locator('section[data-step]').evaluateAll((els) => els.map((e) => e.getAttribute('data-step')));
    seen.toolsOpen = await page.locator('[data-other-tools][open]').count();
    await axe(page, 'made');
  };
  const madeChecks = async () => {
    const rows = (await db.pg.query(`select e.name, e.created_by, p.components, (select count(*)::int from marking_questions q where q.paper_id = p.paper_id) as questions from exams e join exam_papers p using (exam_id) where e.school_id = $1 and e.quick`, [SCHOOL])).rows;
    if (rows.length !== 1 || !/^Unit test 2 · /.test(rows[0].name) || rows[0].created_by !== PEOPLE.teacher.sub || Number(rows[0].components[0].max) !== 20 || rows[0].questions !== 7) throw new Error(`the class test made: ${JSON.stringify(rows)}`);
    if (seen.steps[0] !== 'scripts' || seen.toolsOpen !== 0) throw new Error(`the class test's screen: ${JSON.stringify(seen)}`);
  };
  // The principal's card: every child of the class has a mark for the one paper.
  const openCard = async (page) => {
    await seed();
    await db.pg.exec(`set session_replication_role = replica;
      delete from marks where paper_id = '${MK.paper}';
      insert into marks (school_id, exam_id, paper_id, subject_id, student_id, component, kind, score, max_score, entered_by)
        select p.school_id, p.exam_id, p.paper_id, p.subject_id, s.student_id, c ->> 'key', 'score', 7, (c ->> 'max')::numeric, '${PEOPLE.teacher.sub}'
          from exam_papers p join students s on s.school_id = p.school_id and s.class_id = p.class_id and s.status in ('active', 'pending_consent'), jsonb_array_elements(p.components) c where p.paper_id = '${MK.paper}';
      update exam_papers set entered_by = '${PEOPLE.teacher.sub}', entered_at = now() where paper_id = '${MK.paper}';
      delete from exam_withdrawals where exam_id = '${MK.exam}';
      set session_replication_role = origin;`);
    await page.reload({ waitUntil: 'networkidle' });
    await page.locator(`a[href="/app/exams/${MK.exam}/classes/${CLASS_5A}/report-cards"]`).first().waitFor({ timeout: 20000 });
    await axe(page, 'results ready');
    seen.small = [];
  };

  return [
    ['teacher', 'app-check-copies', route, openClass('en'), finish(classChecks)],
    ['teacher', 'app-check-copies-hindi', route, openClass('hi'), finish(classChecks, { hindi: true })],
    ['teacher', 'app-check-copies-photos', route, openPhotos, finish(photoChecks)],
    ['teacher', 'app-check-copies-list', route, openList('en'), finish(listChecks)],
    ['teacher', 'app-check-copies-list-hindi', route, openList('hi'), finish(null, { hindi: true })],
    ['teacher', 'app-check-copies-made', route, openMade, finish(madeChecks)],
    ['principal', 'app-check-copies-ready-card', '/app/my-day', openCard, finish(null)],
  ];
}
