// plays every guided lab (sort, match, sequence) from first to last step at 390 px
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
import { chromium } from 'playwright';
const LABS = path.resolve(import.meta.dirname, '../../../labs'); const [file, lang = 'en'] = process.argv.slice(2);
const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json; charset=utf-8' };
const server = http.createServer((q, r) => { const p = path.join(LABS, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => server.listen(0, r));
const b = await chromium.launch(); let bad = 0;
for (const lab of doc.labs) {
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }), errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await pg.goto(`http://localhost:${server.address().port}/index.html?embed=1&lang=${lang}#${lab.id}`); await pg.waitForTimeout(1200);
  const step = () => pg.evaluate(() => (document.querySelector('.complete') ? 99 : [...document.querySelectorAll('#guide .stepper i')].findIndex((x) => x.className === 'now')));
  const press = async (sel) => { const l = pg.locator(sel).first(); if (!(await l.count())) return false; await l.click({ timeout: 2000 }).catch(() => {}); await pg.waitForTimeout(150); return true; };
  const c = lab.config; let stuck = '';
  for (const [i, s] of lab.steps.entries()) {
    const before = await step(); if (before !== i) { stuck = `at ${before} expected ${i}`; break; }
    if (s.kind === 'do') {
      if (s.target === 'card:*') for (const d of c.cards) { if ((await step()) !== before) break; await press(`[data-key="card:${d.id}"]`); await press(`[data-key="bin:${d.bin}"]`); }
      else if (s.target === 'left:*') for (const p of c.pairs) { if ((await step()) !== before) break; await press(`[data-key="left:${p.id}"]`); await press(`[data-key="right:${p.id}"]`); }
      else if (s.target === 'item:*') for (const [n, it] of c.items.entries()) { await press(`[data-key="item:${it.id}"]`); await press(`[data-key="slot:${n + 1}"]`); }
      else if (s.target === 'switch:*') { // try every combination, one switch flip at a time, until the verdict is reached
        for (let m = 1; m <= 2 ** c.switches.length && (await step()) === before; m++) { const bit = Math.log2(m & -m); await press(`[data-key="switch:${c.switches[bit % c.switches.length].id}"]`); }
      }
      else if (s.target === 'day:*' && c.goal?.kind === 'daily') { for (let d = 0; d < 7; d++) for (let k = c.start[d]; k < c.goal.value && (await step()) === before; k += c.step) await press(`[data-key="day:${d}"]`); }
      else if (s.target === 'day:*') { for (let k = 0; k < 8 && (await step()) === before; k++) for (let d = 0; d < 7 && (await step()) === before; d++) await press(`[data-key="day:${d}"]`); }
      else if (s.target === 'act:*') { for (let m = 1; m < 2 ** c.acts.length && (await step()) === before; m++) await press(`[data-key="act:${c.acts[Math.log2(m & -m)].id}"]`); }
      else if (s.target === 'answer' && c.ask) await press(`[data-pick="${c.data.reduce((b, d, i) => (d.value > c.data[b].value ? i : b), 0)}"]`);
      else if (s.expect.startsWith('correct:')) { const d = c.cards.find((x) => x.id === s.expect.slice(8)); await press(`[data-key="card:${d.id}"]`); await press(`[data-key="bin:${d.bin}"]`); }
      else await press(`[data-key="${s.target}"]`);
    } else if (s.kind === 'predict') await press(`[data-predict] [data-o="${s.answer}"]`);
    else if (s.kind === 'explain') await press('[data-next]');
    else if (s.kind === 'check') for (const it of s.items) { await press(`[data-c="${it.answer}"]`); await press('[data-cnext]'); }
    else await press('[data-finish]');
    for (let w = 0; w < 30 && (await step()) === before; w++) await pg.waitForTimeout(100);
    if (i === 3) await pg.screenshot({ path: `content-inbox/c11-physical-education/play-${lab.template}-${lang}.png`, fullPage: true });
    if ((await step()) === before) { stuck = `step ${i + 1} (${s.kind} ${s.target || ''}) did not finish`; break; }
  }
  if (stuck || errs.length) bad++;
  console.log(`${lab.id} ${lang}: ${stuck || 'finished'}${errs.length ? ' errors: ' + errs.join('; ') : ''}`);
  await pg.close();
}
await b.close(); server.close(); process.exit(bad ? 1 : 0);
