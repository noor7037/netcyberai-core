// Plays every guided lab of chapter 1 at 390 px, with the moves of my own templates. node play.mjs <en|hi>
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { chromium } from 'playwright';
const HERE = path.dirname(fileURLToPath(import.meta.url)), LABS = path.resolve(import.meta.dirname, '../../../labs'), lang = process.argv[2] || 'en', only = process.argv[3];
const doc = JSON.parse(fs.readFileSync(path.join(LABS, 'defs/c11/accountancy/u.c11.accountancy.keac1.ch01.json'), 'utf8'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8' };
const server = http.createServer((q, r) => { const p = path.join(LABS, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(LABS) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => server.listen(0, r));
const b = await chromium.launch(); let bad = 0; fs.mkdirSync(path.join(HERE, 'shots2'), { recursive: true });
const NOT = ['appoint', 'policy', 'talk', 'personal'];
for (const lab of doc.labs.filter((l) => !only || l.id.endsWith(only))) {
  const c = lab.config, pg = await b.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }), errs = [], short = lab.id.split('ch01-')[1];
  pg.on('pageerror', (e) => errs.push(e.message)); await pg.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await pg.goto(`http://localhost:${server.address().port}/index.html?embed=1&lang=${lang}#${lab.id}`); await pg.waitForTimeout(1500);
  const step = () => pg.evaluate(() => (document.querySelector('.complete') ? 99 : [...document.querySelectorAll('#guide .stepper i')].findIndex((x) => x.className === 'now')));
  const press = async (sel) => { const l = pg.locator(sel).first(); if (!(await l.count())) return false; await l.click({ timeout: 2500 }).catch((e) => errs.push('click ' + sel)); return true; };
  const look = () => pg.evaluate(() => document.body.innerHTML);
  const key = async (k) => { for (let n = 0; n < 3; n++) { const was = await look(); await press(`button[data-key="${k}"]`); await pg.waitForTimeout(200); if ((await look()) !== was) return; console.log('  no change after a press:', short, k, n); } }, has = async (k) => (await pg.locator(`button[data-key="${k}"]`).count()) > 0;
  const type = async (v, k) => { await pg.fill('#shbk-in, #bild-in, #ucst-in', String(v)); await key(k); };
  const st = { at: 0, li: 0, rec: new Set(), placed: new Set(), left: new Set() };
  async function* moves(s) {
    if (lab.template === 'whoreads') { if (s.target === 'read:who:*') for (const r of c.readers) { await key('read:who:' + r); yield; } else { const v = s.target.endsWith('cash') ? 80000 : 100000; await pg.locator(`[data-key="${s.target}"]`).evaluate((e, x) => { e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); }, v); yield; } }
    else if (lab.template === 'match') { for (const p of c.pairs) { if (st.left.has(p.id) || (s.target !== 'left:*' && s.target !== 'left:' + p.id)) continue; st.left.add(p.id); await key('left:' + p.id); await key('right:' + p.id); yield; } }
    else if (lab.template === 'reportfix') { await key(s.target.endsWith('*') ? 'fix:choose:kavya' : s.target); yield; }
    else if (lab.template === 'unitcost') {
      if (s.target === 'desk:write:profit') await type(16000, s.target); else if (s.target === 'desk:write:one') await type(220, s.target); else if (s.target === 'desk:units') for (let i = 0; i < 12; i++) { await key('desk:units:more'); yield; } else if (s.target === 'desk:plan:*') { await key('desk:plan:second'); yield; await key('desk:plan:lower'); } else await key(s.target); yield; }
    else if (lab.template === 'billdesk') {
      const V = { list: 20000, trade: 4000, price: 16000, cash: 800, received: 15200 }, f = s.target.split(':')[2];
      if (s.target === 'bill:day') { await key('bill:day:to:11'); yield; } else if (f === '*') { await type(0, 'bill:write:cash'); yield; await type(16000, 'bill:write:received'); yield; } else { await type(V[f], s.target); yield; } }
    else if (c.mode === 'record') {
      const e0 = c.events, amt = (e) => e.amount || e.qty * e.rate;
      if (s.target.startsWith('book:event:')) { st.cur = s.target.slice(11); await key(s.target); yield; return; }
      if (s.target === 'book:record') { await key(s.target); yield; return; }
      if (s.target === 'book:amount') { await type(100000, 'book:amount'); st.rec.add(st.cur); yield; return; }
      for (const e of e0) if (!st.rec.has(e.id)) { st.rec.add(e.id); await key('book:event:' + e.id); await key(NOT.includes(e.kind) ? 'book:leave' : 'book:record'); if (!NOT.includes(e.kind)) await type(amt(e), 'book:amount'); yield; } }
    else if (c.mode === 'place') {
      const B = { fees: 'earned', commission: 'earned', cash: 'owns', tools: 'owns', stock: 'owns', rent: 'used', salary: 'used', light: 'used', creditors: 'owes' };
      if (s.target.startsWith('place:answer')) { await type(s.target.endsWith('net') ? 18500 : 68500, s.target); yield; } else if (s.target !== 'place:*') { st.placed.add('fees'); await key(s.target); yield; } else for (const i of c.items) if (!st.placed.has(i.id)) { st.placed.add(i.id); await key('place:item:' + i.id); await key('place:box:' + B[i.id]); yield; } }
    else { // post
      while (st.at < c.events.length) { const ls = c.events[st.at].lines; if (st.li < ls.length) { const l = ls[st.li]; if (!st.half) { st.half = true; await key('post:pick:' + l.item); await key(`post:${l.by > 0 ? 'up' : 'down'}:${l.item}`); } else { st.half = false; st.li++; await type(Math.abs(l.by), 'post:amount'); } } else { st.at++; st.li = 0; await key('post:enter'); } yield; } }
  }
  let stuck = '';
  for (const [i, s] of lab.steps.entries()) {
    const before = await step();
    if (s.kind === 'do') { for await (const _ of moves(s)) { await pg.waitForTimeout(150); if ((await step()) !== before) break; } }
    else if (s.kind === 'predict') await press(`[data-predict] [data-o="${s.answer}"]`);
    else if (s.kind === 'explain') await press('[data-next]');
    else if (s.kind === 'check') for (const it of s.items) { await press(`[data-c="${it.answer}"]`); await pg.waitForTimeout(150); await press('[data-cnext]'); }
    else await press('[data-finish]');
    for (let w = 0; w < 30 && (await step()) === before; w++) await pg.waitForTimeout(100);
    if (s.kind === 'explain' || (i === (lab.config.mode === 'post' ? 4 : 2))) await pg.screenshot({ path: path.join(HERE, 'shots2', `play-${short}-${lang}${s.kind === 'explain' ? '' : '-mid'}.png`), fullPage: true });
    if ((await step()) === before || (before !== i && before !== 99)) { stuck = `step ${i + 1} (${s.kind} ${s.expect || ''}) did not finish`; await pg.screenshot({ path: path.join(HERE, 'shots2', `stuck-${short}-${lang}.png`), fullPage: true }); break; }
  }
  if (stuck || errs.length) bad++; console.log(`${short}: ${stuck || 'finished'}${errs.length ? ' errors: ' + errs.join('; ') : ''}`); await pg.close();
}
await b.close(); server.close(); process.exit(bad ? 1 : 0);
