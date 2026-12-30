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
function moves(lab, s, st) {
  const slug = lab.id.split('-').pop(), t = s.target, e = s.expect;
  if (t === 'card:*') return lab.config.cards.flatMap((c) => ['card:' + c.id, 'bin:' + c.bin]);
  if (t.startsWith('card:')) { const c = lab.config.cards.find((x) => 'card:' + x.id === t); return [t, 'bin:' + c.bin]; }
  if (slug === 'units' && t === 'by:*') return { 'reached:0': ['by:mul:1024', 'by:mul:1024'], 'reached:1': ['by:div:1024'], 'reached:2': ['by:mul:8'] }[e];
  if (t.startsWith('left:')) return [t, 'right:' + t.slice(5)];
  if (t === 'check' && lab.template === 'match') return [...lab.config.pairs.flatMap((p) => ['left:' + p.id, 'right:' + p.id]), 'check'];
  if (t === 'check' && lab.template === 'sort') return [...lab.config.cards.flatMap((c) => ['card:' + c.id, 'bin:' + c.bin]), 'check'];
  if (t === 'answer' && lab.template === 'data') { const v = lab.config.data.map((d) => d.value); return ['pick:' + v.indexOf(Math.max(...v))]; }
  return [t];
}
const b = await chromium.launch(); let bad = 0;
for (const lab of doc.labs.filter((l) => !process.argv[4] || process.argv[4].split(',').includes(l.id.split('-').pop()))) {
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }), errs = [], st = { n: 0 };
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await pg.goto(`http://localhost:${server.address().port}/index.html?embed=1&lang=${lang}#${lab.id}`); await pg.waitForTimeout(3000);
  const step = () => pg.evaluate(() => (document.querySelector('.complete') ? 99 : [...document.querySelectorAll('#guide .stepper i')].findIndex((x) => x.className === 'now')));
  const press = async (sel) => { const l = pg.locator(sel).first(); if (!(await l.count())) return false; await l.click({ timeout: 3000 }).catch(() => {}); return true; };
  let stuck = '';
  for (const [i, s] of lab.steps.entries()) {
    const before = await step();
    if (s.kind === 'do') {
      for (const k of moves(lab, s, st)) {
        if ((await step()) !== before) break;
        if (k.startsWith('bin:')) await press(`[data-key="${k}"]`);
        else if (k.startsWith('slider:')) await pg.locator(`[data-key="${k}"]`).evaluate((e) => { e.value = +e.value - +e.step; e.dispatchEvent(new Event('input', { bubbles: true })); });
        else if (k.startsWith('pick:')) await press(`[data-pick="${k.slice(5)}"]`);
        else await press(`[data-key="${k}"]`);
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
}
await b.close(); server.close(); process.exit(bad ? 1 : 0);
