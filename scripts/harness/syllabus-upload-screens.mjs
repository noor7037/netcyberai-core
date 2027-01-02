// A school's own syllabus (C722) for the screenshot harness: the three ways in, a contents page photographed (drawn in
// the browser, the AI's answer stood in for), the chapters checked, the spreadsheet with rows it did not understand, and
// the save. Each screen is checked with axe and against the database, and what was saved is taken away again.
// Illustrative only. Loaded only by run.mjs, into a throwaway local database.
//
//   syllabusUploadScreens(ctx)   [who, name, route, prepare(page), after(page)] as run.mjs's list wants them
import { createRequire } from 'node:module';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const MATHS = '00000000-0000-4000-8000-0000000d0001';
const PAGES = [
  [{ title: 'Large numbers around us', topics: ['Reading large numbers', 'Comparing and rounding', 'Estimating sums'] }, { title: 'Fractions', topics: ['Equal fractions', 'Adding like fractions'] }],
  [{ title: 'Fractions', topics: ['Fractions on a number line'] }, { title: 'Angles', topics: [] }, { title: 'Area and perimeter', topics: ['Squares and rectangles', 'Shapes on squared paper'] }],
];

export function syllabusUploadScreens({ db, SCHOOL, CLASS_5A, speak, backToEnglish }) {
  const route = '/app/syllabus?tab=coverage';
  let before = null;
  let problems = [];

  const axe = async (page, name) => {
    await page.addScriptTag({ path: AXE });
    const found = await page.evaluate(async () => {
      const panel = document.querySelector('[data-syllabus-upload]');
      const r = await window.axe.run(panel, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
      const small = [...panel.querySelectorAll('button, summary, label:has(input), a, select')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5).map((e) => `${Math.round(e.getBoundingClientRect().height)}px ${(e.textContent || '').trim().slice(0, 30)}`);
      return [...r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`), ...small, ...(document.documentElement.scrollWidth > innerWidth ? ['the page scrolls sideways'] : [])];
    });
    for (const f of found) problems.push(`${name}: ${f}`);
  };
  const photo = (page, n) =>
    page
      .evaluate((rows) => {
        const c = Object.assign(document.createElement('canvas'), { width: 1500, height: 2000 });
        const g = c.getContext('2d');
        g.fillStyle = '#f6f3ea';
        g.fillRect(0, 0, 1500, 2000);
        g.fillStyle = '#222';
        g.font = 'bold 60px serif';
        g.fillText('Contents', 150, 200);
        g.font = '44px serif';
        rows.forEach((r, i) => g.fillText(r, 150, 360 + i * 120));
        return c.toDataURL('image/jpeg', 0.85).split(',')[1];
      }, PAGES[n].flatMap((c, i) => [`${i + 1}. ${c.title}`, ...c.topics.map((x) => `    ${x}`)]))
      .then((b64) => ({ name: `page-${n + 1}.jpg`, mimeType: 'image/jpeg', buffer: Buffer.from(b64, 'base64') }));

  const open = async (page) => {
    before = (await db.pg.query(`select coalesce(jsonb_agg(to_jsonb(u)), '[]') as rows from syllabus_units u where school_id = $1`, [SCHOOL])).rows[0].rows;
    await page.route('**/api/app/syllabus/upload/page', async (r) => {
      const no = Number(/name="pageNo"\r\n\r\n(\d)/.exec(r.request().postDataBuffer()?.toString('latin1') ?? '')?.[1] ?? 1);
      await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ chapters: PAGES[no - 1] }) });
    });
    await page.reload({ waitUntil: 'networkidle' });
    await page.locator('[data-syllabus-way="pages"]').waitFor({ timeout: 30000 });
  };
  const photos = async (page) => {
    await open(page);
    await page.locator('[data-syllabus-way="pages"]').click();
    await page.locator('#own-syllabus-class').selectOption('5');
    await page.locator('#own-syllabus-subject').selectOption(MATHS);
    for (const n of [0, 1]) {
      await page.locator('[data-syllabus-camera] input').setInputFiles(await photo(page, n));
      await page.locator(`[data-syllabus-pages] li:nth-child(${n + 1})[data-shot="read"]`).waitFor({ timeout: 30000 });
    }
  };
  const check = async (page) => {
    await photos(page);
    await page.locator('[data-syllabus-read]').click();
    await page.locator('[data-syllabus-save]').waitFor({ timeout: 10000 });
    const titles = await page.locator('[data-chapter] input').evaluateAll((els) => els.map((e) => e.value));
    if (titles.join('|') !== 'Large numbers around us|Fractions|Angles|Area and perimeter') problems.push(`the chapters read: ${titles.join('|')}`);
  };
  // Typed: another subject may still be chosen, and what was typed stays.
  const typed = async (page) => {
    await open(page);
    await page.locator('[data-syllabus-way="type"]').click();
    await page.locator('#own-syllabus-class').selectOption('5');
    await page.locator('#own-syllabus-subject').selectOption({ index: 1 });
    await page.locator('[data-chapter] input').fill('Large numbers around us');
    await page.locator('#own-syllabus-subject').selectOption(MATHS);
    if ((await page.locator('[data-chapter] input').inputValue()) !== 'Large numbers around us') problems.push('the typed chapter was lost');
    await page.locator('[data-chapter] textarea').fill('Reading large numbers\nEstimating sums');
  };
  const sheet = async (page) => {
    await open(page);
    await page.locator('[data-syllabus-way="sheet"]').click();
    const csv = 'Class,Subject,Chapter,Topic\n5,Maths,Fractions,Equal fractions\n,,,Adding like fractions\n,,Angles,\n5,Hindi,कविता 1,\n5,Astrology,Chapter 1,\n15,Maths,Numbers,\n';
    await page.locator('[data-syllabus-sheet] input').setInputFiles({ name: 'our-syllabus.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
    await page.locator('[data-syllabus-sheet-check]').waitFor({ timeout: 30000 });
    await page.locator('[data-syllabus-sheet-check] summary').first().click();
  };
  const save = async (page) => {
    await check(page);
    if (await page.locator('[data-syllabus-mode]').count()) await page.locator('[data-syllabus-mode] input').nth(1).check();
    await page.locator('[data-syllabus-save]').click();
    await page.locator('[data-syllabus-saved]').waitFor({ timeout: 20000 });
    const rows = (await db.pg.query(`select chapter, topic from syllabus_units where school_id = $1 and class_id = $2 and subject_id = $3 order by position`, [SCHOOL, CLASS_5A, MATHS])).rows.map((r) => `${r.chapter} | ${r.topic}`);
    if (!rows.includes('Fractions | Fractions on a number line') || !rows.includes('Angles | Angles')) problems.push(`saved: ${rows.join('; ')}`);
  };

  const shot = (name, prepare, hindi) => [
    'principal',
    name,
    route,
    async (page) => {
      await prepare(page);
      if (hindi) await speak('हिन्दी')(page);
      await axe(page, name);
      await page.locator('[data-syllabus-upload]').scrollIntoViewIfNeeded();
    },
    async (page) => {
      if (hindi) await backToEnglish(page);
      await page.goto('about:blank').catch(() => undefined);
      await page.unroute('**/api/app/syllabus/upload/page').catch(() => undefined);
      // The map as it was: what was added goes, what "use these instead" took away comes back.
      await db.pg.query(`delete from syllabus_units where school_id = $1 and unit_id <> all ($2::uuid[])`, [SCHOOL, before.map((r) => r.unit_id)]);
      await db.pg.query(`insert into syllabus_units select * from jsonb_populate_recordset(null::syllabus_units, $1::jsonb) on conflict do nothing`, [JSON.stringify(before)]);
      const left = (await db.pg.query(`select count(*)::int as n from syllabus_units where school_id = $1`, [SCHOOL])).rows[0].n;
      if (left !== before.length) problems.push(`the map was not put back: ${left} topics, ${before.length} before`);
      const found = problems;
      problems = [];
      if (found.length) throw new Error(found.join(' | '));
    },
  ];
  return [
    shot('c722-upload-start', open),
    shot('c722-upload-photos', photos),
    shot('c722-upload-check', check),
    shot('c722-upload-check-hindi', check, true),
    shot('c722-upload-type', typed),
    shot('c722-upload-sheet', sheet),
    shot('c722-upload-sheet-hindi', sheet, true),
    shot('c722-upload-saved', save),
  ];
}
