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
// where a drag tip must land (viewBox units) and which slider value gives an event
const u = (o, x, y) => [o[0] + x * 20, o[1] - y * 20], E = [140, 260], O = [180, 160];
const AT = { equal: { same: u(E, 3, 2), opposite: u(E, -3, -2), double: u(E, 6, 4) }, add: { longest: u(O, 4, 0), null: u(O, -3, 0) }, resolve: { yzero: u(O, 4, 0), equal: u(O, 3, 3) }, balance: { balanced: u(O, -1, -5), dragged: u(O, 2, -4) } };
const SL = { 'slider:effort|balanced|seesaw': 98, 'slider:effort|balanced|wheelbarrow': 31, 'slider:t|equal': 4, 'slider:d|tiny': 10 };
function moves(lab, s, st) {
  const t = s.target, e = s.expect;
  if (t.startsWith('drag:') && AT[lab.config.mode][e]) return [`${t}@${AT[lab.config.mode][e]}`];
  if (t.startsWith('drag:')) return ['dragsweep:' + t.slice(5)];
  if (SL[`${t}|${e}|${lab.config.object}`] != null) return [`${t}=${SL[`${t}|${e}|${lab.config.object}`]}`];
  if (SL[`${t}|${e}`] != null) return [`${t}=${SL[`${t}|${e}`]}`];
  if (t.startsWith('slider:') && !/^[a-z]+:-?[0-9.]+$/.test(e)) return ['sweep:' + t.slice(7)];
  if (t.startsWith('slider:')) { const q = t.slice(7), v = e.startsWith('leg:') ? { 1: 30, 2: 50 }[e.slice(4)] : e === 'returned' ? 4 : +e.split(':')[1]; return [`${t}=${v}`]; }
  if (t === 'step:*') return [e === 'returned' ? 'back' : 'forward'];
  if (['repeat', 'smaller', 'more', 'flash'].includes(t)) return Array(10).fill(t);
  if (t === 'unused:*') return ['unused:v0', 'unused:x'];
  if (t === 'eq:*') return ['eq:noV', 'eq:noX'];
  if (t === 'graph') return ['graph:' + e.split(':')[1]];
  if (t === 'hand') return Array(e === 'caught:3' ? 4 : 2).fill('hand');
  if (e.startsWith('built:')) return Object.entries(POW[e.slice(6)]).flatMap(([b, n]) => Array(Math.abs(n)).fill((n > 0 ? 'up:' : 'down:') + b));
  if (e === 'marked:right') return sig(lab.config.numbers[st.n]).map((i) => 'digit:' + i);
  if (t === 'term:*') return ['term:0', 'term:1', 'term:2', 'term:3'];
  if (e === 'changed') return ['down:g'];
  if (e === 'matched') return ['up:l', 'down:g', 'up:l'];
  if (t === 'keep:less') return Array(9).fill(t);
  if (t.startsWith('number:')) st.n = +t.slice(7);
  return [t];
}
const b = await chromium.launch(); let bad = 0;
await Promise.all(doc.labs.filter((l) => !process.argv[4] || l.id.includes(process.argv[4])).map(async (lab) => { try {
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }), errs = [], st = { n: 0 };
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await pg.goto(`http://localhost:${server.address().port}/index.html?embed=1&lang=${lang}#${lab.id}`); await pg.waitForTimeout(1500);
  const step = () => pg.evaluate(() => (document.querySelector('.complete') ? 99 : [...document.querySelectorAll('#guide .stepper i')].findIndex((x) => x.className === 'now')));
  const press = async (sel) => { const l = pg.locator(sel).first(); if (!(await l.count())) return false; await l.click({ timeout: 3000, force: true }).catch(() => {}); return true; };
  let stuck = '';
  for (const [i, s] of lab.steps.entries()) {
    const before = await step();
    if (s.kind === 'do') {
      for (const k of moves(lab, s, st)) {
        if ((await step()) !== before) break;
        if (k === 'hand') await pg.evaluate(async () => { const b = () => document.querySelector('button[data-key="hand"]'), dn = () => b().dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })), look = () => b().closest('.nca, #stage, body').querySelector('svg.rfx-s, .rfx-v svg, .rfx svg')?.innerHTML ?? [...document.querySelectorAll('svg')].map((x) => x.innerHTML).join(''); dn(); await new Promise((r) => setTimeout(r, 300)); const was = look(), t0 = Date.now(); while (look() === was && Date.now() - t0 < 5000) await new Promise((r) => setTimeout(r, 15)); await new Promise((r) => setTimeout(r, 120)); dn(); });
        else if (k.startsWith('sweep:')) { const q = 'slider:' + k.slice(6); for (let i = 0; i <= 40 && (await step()) === before; i++) { await pg.locator(`input[data-key="${q}"]`).first().evaluate((e, i) => { const lo = +e.min, hi = +e.max, st = +e.step || 1; e.value = Math.round((lo + (hi - lo) * i / 40) / st) * st; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, i, { timeout: 8000 }); await pg.waitForTimeout(250); } }
        else if (k.startsWith('dragsweep:')) { const q = 'drag:' + k.slice(10); for (let j = 0; j < 150 && (await step()) === before; j++) { const pt = await pg.evaluate(({ q, j }) => { const h = document.querySelector(`[data-key="${q}"]`), s = h.closest('svg'), r = s.getBoundingClientRect(), k = r.width / s.viewBox.baseVal.width, b = h.getBoundingClientRect(), x = 40 + (j % 15) * 20, y = 40 + Math.floor(j / 15) * 20 ; h.scrollIntoView({ block: 'center' }); const r2 = s.getBoundingClientRect(), b2 = h.getBoundingClientRect(); return [b2.x + b2.width / 2, b2.y + b2.height / 2, r2.left + x * k, r2.top + y * k]; }, { q, j }); await pg.mouse.move(pt[0], pt[1]); await pg.mouse.down(); await pg.mouse.move((pt[0] + pt[2]) / 2, (pt[1] + pt[3]) / 2); await pg.mouse.move(pt[2], pt[3]); await pg.mouse.up(); await pg.waitForTimeout(60); } }
        else if (k.includes('@')) { const [q, p] = k.split('@'), [x, y] = p.split(',').map(Number), h = pg.locator(`[data-key="${q}"]`).first(); await h.scrollIntoViewIfNeeded(); const b = await h.boundingBox(), v = await pg.evaluate((q) => { const s = document.querySelector(`[data-key="${q}"]`).closest('svg'), r = s.getBoundingClientRect(); return [r.left, r.top, r.width / s.viewBox.baseVal.width]; }, q); await pg.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await pg.mouse.down(); await pg.mouse.move(v[0] + x * v[2] - 9, v[1] + y * v[2] + 7, { steps: 4 }); await pg.mouse.move(v[0] + x * v[2], v[1] + y * v[2]); await pg.mouse.up(); }
        else if (k.startsWith('graph:')) await press(`[data-g="${k.slice(6)}"]`);
        else if (k.includes('=')) await pg.locator(`input[data-key="${k.split('=')[0]}"]`).evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, k.split('=')[1]);
        else if (k.startsWith('slider:')) await pg.locator(`input[data-key="${k}"]`).evaluate((e) => { e.value = +e.value - +e.step; e.dispatchEvent(new Event('input', { bubbles: true })); });
        else await press(`button[data-key="${k}"]`);
        await pg.waitForTimeout(120);
      }
    } else if (s.kind === 'predict') await press(`[data-predict] [data-o="${s.answer}"]`);
    else if (s.kind === 'explain') await press('[data-next]');
    else if (s.kind === 'check') for (const it of s.items) { await press(`[data-c="${it.answer}"]`); await pg.waitForTimeout(150); await press('[data-cnext]'); }
    else await press('[data-finish]');
    for (let w = 0; w < 90 && (await step()) === before; w++) await pg.waitForTimeout(100);
    if (s.kind === 'do' && (await step()) === before && (await pg.locator('button[data-key="reset"]').count()) && s.target !== 'reset') { console.log(`${lab.id}: step ${i + 1} needed Reset and a second try`); await press('button[data-key="reset"]'); for (const k of moves(lab, s, st)) if (!/[@=]|sweep/.test(k)) await press(`button[data-key="${k}"]`); for (let w = 0; w < 90 && (await step()) === before; w++) await pg.waitForTimeout(100); }
    if (i === Math.floor(lab.steps.length / 2)) await pg.screenshot({ path: path.join(LABS, '.smoke', `play-${lab.id}-${lang}.png`), fullPage: true });
    if ((await step()) === before || (before !== i && before !== 99)) { stuck = `step ${i + 1} (${s.kind} ${s.expect || ''}) did not finish`; break; }
  }
  if (stuck || errs.length) bad++;
  console.log(`${lab.id}: ${stuck || 'finished'}${errs.length ? ' errors: ' + errs.join('; ') : ''}`);
  } catch (e) { bad++; console.log(`${lab.id}: ERROR ${String(e).split('\n')[0].slice(0, 160)}`); }
}));
await b.close(); server.close(); process.exit(bad ? 1 : 0);
