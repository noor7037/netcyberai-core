import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
import { chromium } from 'playwright';
const LABS = path.resolve(import.meta.dirname, '../../../labs'); const lang = process.argv[2] || 'en';
const doc = JSON.parse(fs.readFileSync('labs/defs/c11/home_science/u.c11.home_science.kehe1.' + (process.env.CH || 'ch01') + '.json', 'utf8'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json' };
const server = http.createServer((q, r) => { const p = path.join(LABS, decodeURIComponent(q.url.split('?')[0]));
  if (!p.startsWith(LABS) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const b = await chromium.launch(); let bad = 0;
for (const lab of doc.labs) {
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await pg.goto(`http://127.0.0.1:${server.address().port}/index.html?embed=1&lang=${lang}#${lab.id}`); await pg.waitForTimeout(1500);
  const step = () => pg.evaluate(() => (document.querySelector('.complete') ? 99 : [...document.querySelectorAll('#guide .stepper i')].findIndex((x) => x.className === 'now')));
  const press = async (sel) => { const l = pg.locator(sel).first(); if (!(await l.count())) return false; await l.click({ timeout: 3000 }).catch((e) => console.log('  click failed', sel)); return true; };
  let stuck = '';
  for (const [i, s] of lab.steps.entries()) {
    const before = await step();
    if (s.kind === 'do') { if (!(await press(`[data-key="${s.target}"]`))) console.log('  no control', s.target); if (s.expect && s.expect.startsWith('correct:')) { const c = lab.config.cards.find((x) => x.id === s.expect.slice(8)); await pg.waitForTimeout(200); await press(`[data-key="bin:${c.bin}"]`); } }
    else if (s.kind === 'predict') await press(`[data-predict] [data-o="${s.answer}"]`);
    else if (s.kind === 'explain') await press('[data-next]');
    else if (s.kind === 'check') for (const it of s.items) { await press(`[data-c="${it.answer}"]`); await pg.waitForTimeout(150); await press('[data-cnext]'); }
    else await press('[data-finish]');
    for (let w = 0; w < 30 && (await step()) === before; w++) await pg.waitForTimeout(100);
    if (s.kind === 'explain' || i === 3) await pg.screenshot({ path: `content-inbox/c11-home_science/play-${lab.id.split(/-ch0\d-/)[1]}-${lang}.png` });
    if ((await step()) === before) { stuck = `step ${i + 1} (${s.kind} ${s.target || ''}) did not finish`; break; }
  }
  if (stuck || errs.length) bad++;
  console.log(`${lab.id}: ${stuck || 'finished'} ${errs.join('; ')}`); await pg.close();
}
await b.close(); server.close(); process.exit(bad ? 1 : 0);
