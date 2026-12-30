import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
import { chromium } from 'playwright';
const ROOT = path.resolve(import.meta.dirname, '../../../labs'), doc = JSON.parse(fs.readFileSync(process.argv[3] || 'labs/defs/c11/hindi/u.c11.hindi.khar1.ch01.s1.json', 'utf8'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8' };
const server = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => server.listen(0, r));
const b = await chromium.launch(); let bad = 0;
function moves(lab, s) {
  const c = lab.config, t = s.target, e = s.expect;
  if (lab.template === 'textproof' && t === 'card:*') return c.cards.map((k) => 'card:' + k.id);
  if (lab.template === 'continuity' && t === 'pick:*') return Object.entries(c.earlier).map(([p, v]) => 'pick:' + p + '-' + v);
  if (lab.template === 'sort') return c.cards.flatMap((k) => ['card:' + k.id, 'bin:' + k.bin]);
  if (lab.template === 'match') return c.pairs.flatMap((k) => ['left:' + k.id, 'right:' + k.id]);
  if (lab.template === 'sequence') return (t === 'item:*' ? c.items : c.items.filter((k) => 'item:' + k.id === t)).flatMap((k) => ['item:' + k.id, 'slot:' + (c.items.indexOf(k) + 1)]);
  if (lab.template === 'reader') return c.emotions.map((e) => 'answer|' + e);
  return [t];
}
for (const lab of doc.labs.filter((l) => !process.argv[2] || process.argv[2] === 'all' || process.argv[2].split(',').includes(l.template))) for (const lang of ['en', 'hi']) {
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }), errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await pg.goto(`http://localhost:${server.address().port}/index.html?embed=1&lang=${lang}#${lab.id}`); await pg.waitForTimeout(1500);
  const step = () => pg.evaluate(() => (document.querySelector('.complete') ? 99 : [...document.querySelectorAll('#guide .stepper i')].findIndex((x) => x.className === 'now')));
  const press = async (sel) => { const l = pg.locator(sel).first(); if (!(await l.count())) return false; await l.click({ timeout: 2000 }).catch(() => {}); return true; };
  let stuck = '';
  for (const [i, s] of lab.steps.entries()) {
    const before = await step();
    if (s.kind === 'do') { for (const k of moves(lab, s)) { if ((await step()) !== before) break; await press(k.startsWith('answer|') ? `button[data-e="${k.slice(7)}"]:not([disabled])` : k.startsWith('slot:') ? `[data-key="${k}"]` : `button[data-key="${k}"]:not([aria-pressed="true"])`); await pg.waitForTimeout(150); } }
    else if (s.kind === 'predict') await press(`[data-predict] [data-o="${s.answer}"]`);
    else if (s.kind === 'explain') await press('[data-next]');
    else if (s.kind === 'check') for (const it of s.items) { await press(`[data-c="${it.answer}"]`); await pg.waitForTimeout(150); await press('[data-cnext]'); }
    else await press('[data-finish]');
    for (let w = 0; w < 30 && (await step()) === before; w++) await pg.waitForTimeout(100);
    if (s.kind === 'explain' || (i === 2 && lang === 'hi')) await pg.screenshot({ path: `content-inbox/c11-hindi/play-${lab.id.slice(-12)}-${lang}.png`, fullPage: true });
    if ((await step()) === before) { stuck = `step ${i + 1} (${s.kind} ${s.target || ''} ${s.expect || ''}) did not finish`; break; }
  }
  if (stuck || errs.length) bad++;
  console.log(`${lab.id} ${lang}: ${stuck || 'finished'}${errs.length ? ' errors: ' + errs.join('; ') : ''}`);
  await pg.close();
}
await b.close(); server.close(); process.exit(bad ? 1 : 0);
