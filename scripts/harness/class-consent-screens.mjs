// "Consent for a class" for the screenshot harness (C687): the office opens a class of its own making, sees who still
// needs a signed form, ticks two children, and saves once. Each screen is checked with axe and against the database; the
// printed forms are counted (two to an A4 sheet); and the class is removed again, so the screens that follow see the same
// school. Illustrative only. Loaded only by run.mjs, into a throwaway local database.
//
//   classConsentScreens(ctx)   [who, name, route, prepare(page), after(page)] as run.mjs's list wants them
import { createRequire } from 'node:module';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const id = (n) => `00000000-0000-4000-8000-${String(687000000000 + n)}`;
const CLASS = id(1);
// Roll order. Gita has two guardians, Hari none, Ila said no after a yes, Jai is recorded.
const CHILDREN = [
  { name: 'Farah Example', parents: ['Salma Example'] },
  { name: 'Gita Example', parents: ['Lata Example', 'Mohan Example'] },
  { name: 'Hari Example', parents: [] },
  { name: 'Ila Example', parents: ['Neha Example'] },
  { name: 'Jai Example', parents: ['Om Example'] },
].map((c, i) => ({ ...c, id: id(10 + i), parentIds: c.parents.map((_, k) => id(100 + i * 10 + k)) }));
const [FARAH, GITA, , ILA, JAI] = CHILDREN;

export function classConsentScreens({ db, SCHOOL, PEOPLE, speak, backToEnglish }) {
  const route = `/app/students/consent?class=${CLASS}`;
  const children = CHILDREN.map((c) => `'${c.id}'`).join(',');
  let found = [];
  let pages = 0;

  const clear = () =>
    db.pg.exec(`set session_replication_role = replica;
      delete from consent_ledger where student_id in (${children}); delete from parent_student_map where student_id in (${children});
      delete from parents where parent_id in (${CHILDREN.flatMap((c) => c.parentIds).map((p) => `'${p}'`).join(',')});
      delete from students where student_id in (${children}); delete from classes where class_id = '${CLASS}';
      set session_replication_role = origin;`);
  const seed = async () => {
    await clear();
    const consent = (c, purpose, granted, hours) => `('${SCHOOL}', '${c.id}', '${purpose}', ${granted}, 'school_attested', 'parent:${c.parentIds[0]}', '${PEOPLE.office.sub}', 'v1', now() - interval '${hours} hours')`;
    const pair = (c, granted, hours) => ['core_records', 'operational_communication'].map((p) => consent(c, p, granted, hours));
    await db.pg.exec(`insert into classes (class_id, school_id, name, grade, section) values ('${CLASS}', '${SCHOOL}', '8', '8', 'C');
      insert into students (student_id, school_id, name, class_id, roll_no, status) values ${CHILDREN.map((c, i) => `('${c.id}', '${SCHOOL}', '${c.name}', '${CLASS}', '${i + 1}', 'pending_consent')`).join(',')};
      insert into parents (parent_id, school_id, name, phone, created_at) values ${CHILDREN.flatMap((c, i) => c.parents.map((p, k) => `('${c.parentIds[k]}', '${SCHOOL}', '${p}', '98687000${i}${k}', now() + interval '${k} minutes')`)).join(',')};
      insert into parent_student_map (school_id, parent_id, student_id, verification_status, verification_method) values ${CHILDREN.flatMap((c) => c.parentIds.map((p) => `('${SCHOOL}', '${p}', '${c.id}', '${c === ILA || c === JAI ? 'active' : 'not_required'}', ${c === ILA || c === JAI ? `'school_attested'` : 'null'})`)).join(',')};
      insert into consent_ledger (school_id, student_id, purpose, granted, verification_method, evidence_ref, actor_user_id, notice_version, created_at) values ${[...pair(ILA, true, 72), ...pair(ILA, false, 48), ...pair(JAI, true, 72)].join(',')};
      set session_replication_role = replica; update students set status = 'active' where student_id = '${JAI.id}'; set session_replication_role = origin;`);
  };
  const axe = async (page, name) => {
    await page.addScriptTag({ path: AXE });
    const r = await page.evaluate(async () => {
      const out = await window.axe.run(document.querySelector('[data-module-page]') ?? document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
      const small = [...document.querySelectorAll('[data-module-page] button, [data-module-page] a, [data-module-page] summary, [data-class-consent] label')]
        .filter((e) => e.offsetParent && !e.closest('[data-info-tip]'))
        .map((e) => [e, e.getBoundingClientRect(), getComputedStyle(e).display, getComputedStyle(e).position])
        .filter(([, b, d, p]) => b.height > 0 && b.height < 43.5 && d !== 'inline' && p !== 'absolute')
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
      await page.emulateMedia({ media: 'screen' });
      if (hindi) await backToEnglish(page);
      if (check) await check(page).catch((e) => problems.push(e.message));
    } finally {
      await page.goto('about:blank').catch(() => undefined);
      // The throwaway database has one connection; wait until a request the page still had open has let it go.
      for (let tries = 0; ; tries++) {
        try {
          await clear();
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

  const row = (page, c) => page.locator(`[data-consent-child="${c.id}"]`);
  const open = async (page) => {
    await seed();
    await page.goto(new URL(route, page.url()).href, { waitUntil: 'networkidle' });
    await row(page, FARAH).waitFor({ timeout: 30000 });
  };
  const openList = (lang) => async (page) => {
    await open(page);
    // Nothing is ticked for anyone.
    if (await page.locator('[data-class-consent] input[type=checkbox]:checked').count()) found.push('a child is ticked before anyone ticked it');
    if (lang === 'hi') {
      await speak('हिन्दी')(page);
      await page.waitForTimeout(500);
    }
    await axe(page, `list ${lang}`);
  };
  const tick = async (page) => {
    await open(page);
    await page.locator('[data-consent-save]').click();
    await page.locator('[data-consent-problem]').waitFor({ timeout: 5000 });
    if (!(await page.locator(`#cc-daily-${FARAH.id}`).isDisabled())) found.push('the daily update can be ticked without the signed form');
    await page.locator(`#cc-school-${FARAH.id}`).check();
    await page.locator(`#cc-daily-${FARAH.id}`).check();
    await page.locator(`#cc-school-${GITA.id}`).check();
    // Two guardians: nobody is assumed to have signed.
    await page.locator('[data-consent-save]').click();
    await page.locator('[data-consent-problem]').filter({ hasText: GITA.name }).waitFor({ timeout: 5000 });
    await page.locator(`#cc-signer-${GITA.id}`).selectOption(GITA.parentIds[1]);
  };
  const openTicked = async (page) => {
    await tick(page);
    // Going to another class now would lose the ticks, so it is not done.
    await page.locator('#cc-class').selectOption({ index: 0 });
    await page.locator('[data-consent-problem]').waitFor({ timeout: 5000 });
    if (!(await page.locator(`#cc-school-${FARAH.id}`).isChecked())) found.push('the ticks were lost');
    await axe(page, 'ticked');
  };
  const openSaved = async (page) => {
    await tick(page);
    await page.locator('[data-consent-save]').click();
    await page.locator(`[data-consent-done] [data-consent-child="${FARAH.id}"]`).waitFor({ state: 'attached', timeout: 20000 });
    await page.locator('[data-consent-done] summary').click();
    await page.locator('[role="status"]').first().waitFor({ state: 'hidden', timeout: 8000 }).catch(() => undefined);
    await axe(page, 'saved');
  };
  const savedChecks = async () => {
    const r = (
      await db.pg.query(
        `select (select string_agg(s.name || ':' || s.status::text, ', ' order by s.roll_no) from students s where s.class_id = $1) as children,
                (select count(*)::int from consent_ledger where student_id = $2 and granted) as farah,
                (select string_agg(distinct evidence_ref, ',') from consent_ledger where student_id = $3) as gita`,
        [CLASS, FARAH.id, GITA.id]
      )
    ).rows[0];
    if (r.children !== 'Farah Example:active, Gita Example:active, Hari Example:pending_consent, Ila Example:pending_consent, Jai Example:active') throw new Error(`the class after saving: ${r.children}`);
    if (r.farah !== 3 || r.gita !== `parent:${GITA.parentIds[1]}`) throw new Error(`what was recorded: ${JSON.stringify(r)}`);
  };
  const openPrint = async (page) => {
    await open(page);
    // Three families have not answered (Ila's said no), so three forms on two sheets.
    // The harness keeps every page in screen colours, so print is asked for first or the PDF holds the screen.
    await page.emulateMedia({ media: 'print' });
    await page.locator('[data-consent-forms="3"]').waitFor({ timeout: 5000 });
    const pdf = await page.pdf({ preferCSSPageSize: true });
    pages = (pdf.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;
    // Measured at the width of the paper (A4 less its margins), whatever the screen: a phone prints on A4 too.
    const screen = page.viewportSize();
    await page.setViewportSize({ width: 733, height: 1060 });
    const cut = await page.evaluate(() => [...document.querySelectorAll('[data-consent-forms] section')].filter((s) => s.scrollHeight > s.clientHeight + 1).length);
    await page.setViewportSize(screen);
    if (cut) found.push(`${cut} forms do not fit their half sheet`);
  };
  const printChecks = async () => {
    if (pages !== 2) throw new Error(`three forms printed on ${pages} sheets`);
  };
  const openStudents = async (page) => {
    await page.locator('[data-students-consent]').waitFor({ timeout: 20000 });
    await axe(page, 'students');
  };

  return [
    ['office', 'app-class-consent', '/app/students/consent', openList('en'), finish(null)],
    ['office', 'app-class-consent-hindi', '/app/students/consent', openList('hi'), finish(null, { hindi: true })],
    ['office', 'app-class-consent-ticked', '/app/students/consent', openTicked, finish(null)],
    ['office', 'app-class-consent-saved', '/app/students/consent', openSaved, finish(savedChecks)],
    ['office', 'app-class-consent-print', '/app/students/consent', openPrint, finish(printChecks)],
    ['office', 'app-class-consent-students', '/app/students', openStudents, finish(null)],
  ];
}
