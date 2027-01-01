// "Today's class" for the screenshot harness (C686): a teacher with two lessons today opens the card, taps the next
// topic, types the homework, saves, reads the message to parents and sends it. Each screen is checked with axe and
// against the database; nothing reaches a phone (the send-gate holds or queues it), and everything is put back, so the
// screens that follow see the same school. Illustrative only. Loaded only by run.mjs, into a throwaway local database.
//
//   todayClassScreens(ctx)   [who, name, route, prepare(page), after(page)] as run.mjs's list wants them
import { createRequire } from 'node:module';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const MATHS = '00000000-0000-4000-8000-0000000d0001';
const ENGLISH = '00000000-0000-4000-8000-0000000d0002';
const TODAY = `(now() at time zone 'Asia/Kolkata')::date`;

export function todayClassScreens({ db, SCHOOL, PEOPLE, CLASS_5A, speak, backToEnglish }) {
  const route = '/app/today-class';
  const maths = `${CLASS_5A}:${MATHS}`;
  const english = `${CLASS_5A}:${ENGLISH}`;
  let found = [];
  let seen = {};

  const clear = () =>
    db.pg.exec(`set session_replication_role = replica;
      delete from communication_log where dedupe_key like 'pulse:%'; delete from jobs where type = 'whatsapp.send';
      delete from pulse_messages; delete from homework_status; delete from homework_attachments; delete from homework_targets; delete from homework;
      delete from syllabus_progress; delete from usage_events where kind = 'taught.tap';
      set session_replication_role = origin;`);
  // The teacher's day: Mathematics and English of 5-A, whatever day of the week the pictures are taken. The seed has no
  // fourth period and no Sunday, so those rows are this file's own.
  const noExtra = `delete from timetable_entries where school_id = '${SCHOOL}' and (period = 4 or weekday = 7);`;
  const seed = async () => {
    seen = {};
    await clear();
    await db.pg.exec(`${noExtra}
      insert into timetable_entries (school_id, class_id, weekday, period, subject_id, teacher_user_id)
        select '${SCHOOL}'::uuid, '${CLASS_5A}'::uuid, d, 4, '${ENGLISH}'::uuid, '${PEOPLE.teacher.sub}'::uuid from generate_series(1, 7) d
        union all select '${SCHOOL}'::uuid, '${CLASS_5A}'::uuid, 7, 1, '${MATHS}'::uuid, '${PEOPLE.teacher.sub}'::uuid;`);
  };
  const putBack = async () => {
    await clear();
    await db.pg.exec(noExtra);
  };
  const axe = async (page, name) => {
    await page.addScriptTag({ path: AXE });
    const r = await page.evaluate(async () => {
      const out = await window.axe.run(document.querySelector('[data-module-page]') ?? document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
      const small = [...document.querySelectorAll('[data-module-page] button, [data-module-page] a, [data-module-page] summary')]
        .filter((e) => e.offsetParent && !e.closest('[data-info-tip]'))
        .map((e) => [e, e.getBoundingClientRect(), getComputedStyle(e).display])
        .filter(([, b, d]) => b.height > 0 && b.height < 43.5 && d !== 'inline')
        .map(([e, b]) => `${Math.round(b.height)}px ${(e.textContent || '').trim().slice(0, 30)}`);
      return { bad: out.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`), small, wide: document.documentElement.scrollWidth - window.innerWidth };
    });
    for (const f of r.bad) found.push(`${name}: ${f}`);
    if (r.small.length) found.push(`${name}: under 44 px: ${r.small.join('; ')}`);
    if (r.wide > 0) found.push(`${name}: ${r.wide}px wider than the screen`);
  };
  const finish = (check, { hindi = false } = {}) => async (page) => {
    const problems = [];
    try {
      if (hindi) await backToEnglish(page);
      if (check) await check(page).catch((e) => problems.push(e.message));
    } finally {
      await page.goto('about:blank').catch(() => undefined);
      // The throwaway database has one connection; wait until a request the page still had open has let it go.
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
    if (found.length) problems.push(found.join('; '));
    found = [];
    if (problems.length) throw new Error(problems.join(' | '));
  };
  const hindi = async (page) => {
    await speak('हिन्दी')(page);
    await page.waitForTimeout(500);
  };

  const open = async (page) => {
    await seed();
    await page.reload({ waitUntil: 'networkidle' });
    await page.locator(`[data-lesson="${maths}"]`).waitFor({ timeout: 30000 });
  };
  const write = async (page) => {
    await open(page);
    await page.locator('[data-next-topics] button').first().click();
    await page.locator('#tc-homework').fill('Questions 1 to 5, page 42');
    await page.locator('#tc-due').waitFor({ timeout: 5000 });
    // Looking at the other class and coming back loses nothing that was typed.
    await page.locator(`[data-lesson-chip="${english}"]`).click();
    if ((await page.locator('#tc-homework').inputValue()) !== '') throw new Error('the homework typed for one class shows on another');
    await page.locator(`[data-lesson-chip="${maths}"]`).click();
    if ((await page.locator('#tc-homework').inputValue()) !== 'Questions 1 to 5, page 42') throw new Error('the homework typed was lost');
    await page.locator('[data-save-lesson]').click();
    await page.locator('[data-send-message]').waitFor({ timeout: 20000 });
  };
  const openNew = (lang) => async (page) => {
    await open(page);
    seen.chips = await page.locator('[data-lesson-chip]').count();
    seen.topics = await page.locator('[data-next-topics] button').count();
    if (lang === 'hi') await hindi(page);
    await axe(page, `open ${lang}`);
  };
  const newChecks = async () => {
    if (seen.chips !== 2 || seen.topics !== 3) throw new Error(`the lessons of today: ${JSON.stringify(seen)}`);
  };
  const openWritten = (lang) => async (page) => {
    await write(page);
    seen.words = await page.locator('[data-message-words]').innerText();
    if (lang === 'hi') await hindi(page);
    await page.locator('[role="status"]').first().waitFor({ state: 'hidden', timeout: 8000 }).catch(() => undefined);
    await axe(page, `written ${lang}`);
  };
  // One line of the classwork log linked to the syllabus, one homework due on a school day, one message not sent.
  const writtenChecks = async () => {
    const r = (
      await db.pg.query(
        `select (select count(*)::int from syllabus_progress where date = ${TODAY} and unit_id is not null and status = 'taught') as log,
                (select count(*)::int from homework_targets where due_date > ${TODAY} and extract(isodow from due_date) <> 7) as homework,
                (select count(*)::int from pulse_messages where status = 'draft') as drafts,
                (select count(*)::int from communication_log where dedupe_key like 'pulse:%') as sent`
      )
    ).rows[0];
    if (r.log !== 1 || r.homework !== 1 || r.drafts !== 1 || r.sent !== 0) throw new Error(`saved: ${JSON.stringify(r)}`);
    if (!/Halves and quarters/.test(seen.words) || !/Questions 1 to 5, page 42/.test(seen.words)) throw new Error(`the message does not hold the lesson and the homework: ${seen.words}`);
  };
  const openSent = async (page) => {
    await write(page);
    // The words were changed on another phone: the first tap sends nothing and shows them; the second sends.
    await db.pg.query(`update pulse_messages set body_en = body_en || ' Bring a ruler.'`);
    await page.locator('[data-send-message]').click();
    await page.locator('[data-today-class-problem]').waitFor({ timeout: 20000 });
    const now = (await db.pg.query(`select status, body_en from pulse_messages`)).rows[0];
    if (now.status !== 'draft' || !/Bring a ruler/.test(await page.locator('[data-message-words]').innerText())) throw new Error(`a changed message: ${JSON.stringify(now)}`);
    await page.locator('[data-send-message]').click();
    await page.locator('[data-message-sent]').waitFor({ timeout: 20000 });
    await page.locator('[data-next-lesson]').waitFor({ timeout: 5000 });
    await axe(page, 'sent');
  };
  const sentChecks = async (page) => {
    const r = (await db.pg.query(`select (select count(*)::int from pulse_messages where status = 'sent' and sent_by = $1) as sent, (select count(*)::int from communication_log where dedupe_key like 'pulse:%' and status::text in ('sent', 'delivered', 'read')) as reached`, [PEOPLE.teacher.sub])).rows[0];
    if (r.sent !== 1 || r.reached !== 0) throw new Error(`sent: ${JSON.stringify(r)}`);
    await page.locator('[data-next-lesson]').click();
    await page.locator(`[data-lesson="${english}"]`).waitFor({ timeout: 5000 });
  };
  const openMyDay = async (page) => {
    await seed();
    await page.reload({ waitUntil: 'networkidle' });
    await page.locator(`a[href="${route}?class=${CLASS_5A}&subject=${MATHS}"]`).first().waitFor({ timeout: 20000 });
    await page.locator('[data-ask-leave]').waitFor({ timeout: 5000 });
    await axe(page, 'my day');
  };
  const openHomework = async (page) => {
    await seed();
    await page.reload({ waitUntil: 'networkidle' });
    await page.locator('#hw-due').waitFor({ timeout: 20000 });
    seen.due = await page.locator('#hw-due').inputValue();
    seen.ticked = await page.locator('[data-set-homework] input[type=checkbox]:checked').count();
  };
  const homeworkChecks = async () => {
    if (!/^\d{4}-\d\d-\d\d$/.test(seen.due) || seen.ticked !== 1) throw new Error(`the homework form: ${JSON.stringify(seen)}`);
  };
  const openAttendance = async (page) => {
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForFunction((id) => document.querySelector('#attendance-class')?.value === id, CLASS_5A, { timeout: 20000 });
  };

  return [
    ['teacher', 'app-today-class', route, openNew('en'), finish(newChecks)],
    ['teacher', 'app-today-class-hindi', route, openNew('hi'), finish(newChecks, { hindi: true })],
    ['teacher', 'app-today-class-written', route, openWritten('en'), finish(writtenChecks)],
    ['teacher', 'app-today-class-written-hindi', route, openWritten('hi'), finish(writtenChecks, { hindi: true })],
    ['teacher', 'app-today-class-sent', route, openSent, finish(sentChecks)],
    ['teacher', 'app-today-class-my-day', '/app/my-day', openMyDay, finish(null)],
    ['teacher', 'app-today-class-homework', '/app/homework?set=1', openHomework, finish(homeworkChecks)],
    ['teacher', 'app-today-class-attendance', '/app/attendance', openAttendance, finish(null)],
  ];
}
