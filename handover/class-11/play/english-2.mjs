#!/usr/bin/env node
// Plays every guided lab of a chapter from its first step to its last at 390 px, using only the controls the step
// allows, and reports any step that cannot be finished. Written for templates whose moves can be found by trying the
// allowed buttons (dimension, sigfig, powers); other templates are listed as skipped. Screenshots go to labs/.smoke/.
// Usage: node labs/scripts/play.mjs <defs file> [en|hi]
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const LABS = path.resolve(import.meta.dirname, '../../../labs');
const [file, lang = 'en'] = process.argv.slice(2);
const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8' };
const server = http.createServer((q, r) => {
  const p = path.join(LABS, decodeURIComponent(q.url.split('?')[0]));
  if (!p.startsWith(LABS) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
await new Promise((r) => server.listen(0, r));
// the presses that finish a "do" step
const POW = { speed: { L: 1, T: -1 }, acceleration: { L: 1, T: -2 }, force: { M: 1, L: 1, T: -2 }, pressure: { M: 1, L: -1, T: -2 }, work: { M: 1, L: 2, T: -2 } };
const sig = (s) => { const d = [...s], a = d.findIndex((c) => /[1-9]/.test(c)); let z = d.length - 1; if (!s.includes('.')) while (d[z] === '0') z--; return d.map((c, i) => (c !== '.' && i >= a && i <= z ? i : -1)).filter((i) => i >= 0); };
function moves(lab, s) {
  const c = lab.config, e = s.expect, k = (x) => x; const lang = process.argv[3];
  if (lab.template === 'textmark') {
    const pens = e === 'all-right' ? c.pens.map((p) => p.id) : [e.slice(5)];
    const done = e === 'all-right' && lab.steps.indexOf(s) > 1 ? [lab.steps[lab.steps.indexOf(s) - 1].expect.slice(5)] : [];
    return k(pens.filter((p) => !done.includes(p)).flatMap((p) => ['pen:' + p, ...c.parts.filter((x) => x.pen === p).map((x) => 'part:' + x.id)]));
  }
  if (lab.template === 'writetest') {
    const has = (l, t) => t.any.some((w) => (l.text.en + ' ' + l.text.hi).toLowerCase().replace(/-/g, ' ').includes(w.toLowerCase()));
    const pick = []; let n = 0;
    const count = () => pick.reduce((a, l) => a + l.text[lang].split(/\s+/).length, 0);
    for (const t of c.tests) if (!pick.some((l) => has(l, t))) pick.push(c.lines.find((l) => has(l, t)));
    for (const l of c.lines) if (count() < (c.min || 1) && !pick.includes(l)) pick.push(l);
    return k([...pick.map((l) => 'line:' + l.id), 'test']);
  }
  if (lab.template === 'storyworld') {
    if (c.art === 'ship') return k(e === 'ship:patched' ? ['job:patch', 'job:patch'] : ['job:pump', 'job:pump', 'job:pump', 'job:pump']);
    if (c.art === 'tomb') return k(e === 'tomb:opened' ? ['tool:lift', 'layer:outer'] : e === 'tomb:scanned' ? ['tool:scan', 'layer:body'] : [e]);
    if (c.art === 'planet') return k(e === 'planet:shrunk' ? ['run'] : ['forest', 'fish', 'grass', 'crop'].flatMap((x) => ['use:' + x, 'use:' + x, 'use:' + x]).concat('run'));
    return k(e === 'both-seen' ? ['path:other'] : [e]);
  }
  return [];
}
const b = await chromium.launch(); let bad = 0;
await Promise.all(doc.labs.map(async (lab) => {
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }), errs = [], st = { n: 0 };
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await pg.goto(`http://localhost:${server.address().port}/index.html?embed=1&lang=${lang}#${lab.id}`); await pg.waitForTimeout(1500);
  const step = () => pg.evaluate(() => (document.querySelector('.complete') ? 99 : [...document.querySelectorAll('#guide .stepper i')].findIndex((x) => x.className === 'now')));
  const press = async (sel) => { const l = pg.locator(sel).first(); if (!(await l.count())) return false; await l.click({ timeout: 3000 }).catch(() => {}); return true; };
  let stuck = '';
  for (const [i, s] of lab.steps.entries()) {
    const before = await step();
    if (s.kind === 'do') {
      for (const k of moves(lab, s)) {
        if ((await step()) !== before) break;
        if (k.startsWith('feel:')) { await press(`button[data-e="${k.slice(5)}"]`); await pg.waitForTimeout(500); }
        else if (k.startsWith('tile:')) await pg.locator('button.gr-tile', { hasText: k.slice(5) }).filter({ hasText: new RegExp('^' + k.slice(5).replace(/[.?]/g, '\\$&') + '$') }).first().click({ timeout: 3000 }).catch(() => {});
        else if (k.startsWith('slider:')) await pg.locator(`[data-key="${k}"]`).evaluate((e) => { e.value = +e.value - +e.step; e.dispatchEvent(new Event('input', { bubbles: true })); });
        else await press(`[data-key="${k}"]`);
        await pg.waitForTimeout(120);
      }
    } else if (s.kind === 'predict') await press(`[data-predict] [data-o="${s.answer}"]`);
    else if (s.kind === 'explain') await press('[data-next]');
    else if (s.kind === 'check') for (const it of s.items) { await press(`[data-c="${it.answer}"]`); await pg.waitForTimeout(150); await press('[data-cnext]'); }
    else await press('[data-finish]');
    for (let w = 0; w < 30 && (await step()) === before; w++) await pg.waitForTimeout(100);
    if (s.kind === 'explain') await pg.screenshot({ path: path.join(LABS, '.smoke', `play-${lab.id}-${lang}.png`), fullPage: true });
    if (process.env.DBG && (await step()) === before) console.log(before, i, errs, (await pg.locator("body").innerText()).slice(0, 700));
    if ((await step()) === before || (before !== i && before !== 99)) { stuck = `step ${i + 1} (${s.kind} ${s.expect || ''}) did not finish`; break; }
  }
  if (stuck || errs.length) bad++;
  console.log(`${lab.id}: ${stuck || 'finished'}${errs.length ? ' errors: ' + errs.join('; ') : ''}`);
}));
await b.close(); server.close(); process.exit(bad ? 1 : 0);
