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
// the press that finishes a do step on these templates
function moves(lab, s, st) {
  if (lab.template === 'crossread' && s.target.endsWith(':*')) {
    st.n++;
    const c = lab.config, kind = s.target.split(':')[0];
    if (kind === 'row' && s.expect === 'result:systematic') return c.rows.map((r) => 'row:' + r.id);
    if (kind === 'row' && s.expect === 'result:regional') return c.rows.slice(1).map((r) => 'row:' + r.id);
  }
  if (lab.template === 'sort') {
    st.done ||= new Set(); const c = lab.config;
    const card = (d) => (st.done.has(d.id) ? [] : (st.done.add(d.id), ['card:' + d.id, 'bin:' + d.bin]));
    if (s.expect.startsWith('correct:')) return card(c.cards.find((d) => d.id === s.expect.slice(8)));
    if (s.expect === 'sorted') return c.cards.flatMap(card).concat('check');
  }
  return [s.target];
}
const b = await chromium.launch(); let bad = 0;
await Promise.all(doc.labs.filter((l) => (process.env.ONLY || 'crossread whatif scenario geoscene').split(' ').includes(l.template)).map(async (lab) => {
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
      for (const k of moves(lab, s, st)) {
        if ((await step()) !== before) break;
        if (lab.template === 'geoscene' && k === 'slider:v') { const c = lab.config, [kind, id] = s.expect.split(':'); const v = c.stages ? c.stages.findIndex((x) => x.id === id) : +id || 0; await pg.locator('input[data-key="slider:v"]').evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, s.expect === 'split' || s.expect === 'slide' ? 99 : s.expect === 'held' || s.expect === 'holds' ? 20 : v); }
        else if (lab.template === 'geoscene') await pg.locator(`[data-key="${k}"]`).first().click({ timeout: 3000, force: true }).catch(() => {});
        else if (k.startsWith('slider:')) await pg.locator(`[data-key="${k}"]`).evaluate((e) => { e.value = +e.value - +e.step; e.dispatchEvent(new Event('input', { bubbles: true })); });
        else await press(lab.template === 'scenario' ? `[data-choice="${k.split(':')[2]}"]` : `[data-key="${k}"]`);
        await pg.waitForTimeout(120);
      }
    } else if (s.kind === 'predict') await press(`[data-predict] [data-o="${s.answer}"]`);
    else if (s.kind === 'explain') await press('[data-next]');
    else if (s.kind === 'check') for (const it of s.items) { await press(`[data-c="${it.answer}"]`); await pg.waitForTimeout(150); await press('[data-cnext]'); }
    else await press('[data-finish]');
    for (let w = 0; w < 30 && (await step()) === before; w++) await pg.waitForTimeout(100);
    if (i === Math.floor(lab.steps.length / 2)) await pg.screenshot({ path: path.join(LABS, '.smoke', `play-${lab.id}-${lang}.png`), fullPage: true });
    if ((await step()) === before || (before !== i && before !== 99)) { stuck = `step ${i + 1} (${s.kind} ${s.expect || ''}) did not finish`; break; }
  }
  if (stuck || errs.length) bad++;
  console.log(`${lab.id}: ${stuck || 'finished'}${errs.length ? ' errors: ' + errs.join('; ') : ''}`);
}));
await b.close(); server.close(); process.exit(bad ? 1 : 0);
