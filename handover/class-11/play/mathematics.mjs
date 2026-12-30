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

const LET=['A','B','C'];
function ev(src,n){const s=[...src.replace(/\s+/g,'')];let i=0;const Rg=Array.from({length:1<<n},(_,r)=>r);
 const atom=()=>{const c=s[i++];let v;if(c==='('){v=ex();i++}else if(c==='U')v=Rg.map(()=>true);else if(c==='φ')v=Rg.map(()=>false);else v=Rg.map(r=>!!(r>>LET.indexOf(c)&1));while(s[i]==='′'){i++;v=v.map(x=>!x)}return v};
 const ex=()=>{let v=atom();while('∪∩−'.includes(s[i]||'?')){const o=s[i++],w=atom();v=v.map((x,k)=>o==='∪'?x||w[k]:o==='∩'?x&&w[k]:x&&!w[k])}return v};return ex()}
const on=(e,n)=>ev(e,n).flatMap((x,r)=>x?['region:'+r]:[]);
function moves(lab, s) {
  const t=s.target,e=s.expect,c=lab.config,k=+e.split(':')[1],T=lab.template;
  if(T==='sort'){ const cs=e.startsWith('correct:')?c.cards.filter(x=>x.id===e.slice(8)):c.cards.filter(x=>x.id!=='primes'); return cs.flatMap(x=>['card:'+x.id,'bin:'+x.bin]); }
  if(T==='fnplot'&&t==='slider:x')return ['max:slider:x'];
  if(!t.includes('*')&&t!=='bench')return [t];
  if(T==='subsets'){ if(e==='size:1')return [0,1,2].flatMap(i=>['member:'+i,'keep','member:'+i]); return ['member:2',...[[0,1],[0,2],[1,2],[0,1,2]].flatMap(q=>[...q.map(i=>'member:'+i),'keep',...q.map(i=>'member:'+i)])]; }
  if(T==='setbuilder'){ if(t==='chip:*')return [...Array.from({length:16},(_,i)=>'chip:'+i),'chip:dots','chip:none']; if(t==='unpack:*')return ['unpack:0','unpack:1']; if(t==='say:*')return ['say:equal','say:not']; return [0,1,2,3].map(i=>'option:'+i); }
  if(T==='interval'){ if(t==='test:*')return Array(12).fill('test:+');
    const A=c.asks[k]; let g=A; if(c.mode==='combine')g=k===0?{lo:3,hi:7,loIn:false,hiIn:false}:{lo:1,hi:9,loIn:true,hiIn:true};
    const m=(c.min+c.max)/2,out=[]; const go=(v,from,to)=>to===null?['end:'+v+':inf']:Array(Math.abs(to-from)).fill('end:'+v+':'+(to>from?'+':'-'));
    const lo=go('lo',m-1,g.lo),hi=go('hi',m+1,g.hi); out.push(...(g.lo>m-1?[...hi,...lo]:[...lo,...hi])); if(g.loIn)out.push('end:lo:in'); if(g.hiIn)out.push('end:hi:in'); return out; }
  if(T==='venn'){ if(c.mode==='place')return Array(8).fill([0,1,2,3].map(r=>'region:'+r)).flat(); if(c.mode==='shade')return on(c.asks[k],c.sets); if(c.mode==='law')return c.laws[k].flatMap(x=>on(x,c.sets));
    if(e==='changed')return ['count:0:10']; const w={0:6,1:29,2:22,3:13}; return Object.entries(w).flatMap(([r,n])=>[...Array(Math.floor(n/10)).fill(`count:${r}:10`),...Array(n%10).fill(`count:${r}:1`)]); }
  if(T==='pairgrid'){ const cells=c.A.flatMap((x,i)=>c.B.map((y,j)=>[x,y,'cell:'+i+'-'+j])); if(e==='all')return cells.map(q=>q[2]); if(e==='function')return ['cell:1-2','cell:3-0']; if(e==='broken:two')return ['cell:0-1'];
    const r=c.rules[k],ok={add:(x,y)=>y===x+r.d,times:(x,y)=>y===r.m*x,less:(x,y)=>x<y,divides:(x,y)=>y%x===0,square:(x,y)=>y===x*x,root:(x,y)=>x===y*y,odd:(x,y)=>Math.abs(x-y)%2===1}[r.k]; return cells.filter(q=>ok(q[0],q[1])).map(q=>q[2]); }
  return [t];
}
const b = await chromium.launch(); let bad = 0;
await Promise.all(doc.labs.filter((l)=>!process.env.ONLY||process.env.ONLY.split(',').some((x)=>l.id.endsWith(x))).map(async (lab) => {
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }), errs = [], st = { n: 0 };
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await pg.goto(`http://localhost:${server.address().port}/index.html?embed=1&lang=${lang}#${lab.id}`); await pg.waitForTimeout(1500);
  const step = () => pg.evaluate(() => (document.querySelector('.complete') ? 99 : [...document.querySelectorAll('#guide .stepper i')].findIndex((x) => x.className === 'now')));
  const press = async (sel) => { const l = pg.locator(sel).first(); if (!(await l.count())) return false; await l.click({ timeout: 3000 }).catch(() => {}); return true; };
  let stuck = '';
  for (const [i, s] of lab.steps.entries()) {
    const before = await step(); fs.mkdirSync(path.join(LABS,'.smoke'),{recursive:true});
    if (s.kind === 'do') {
      for (const k of moves(lab, s)) {
        if ((await step()) !== before) break;
        if (k.startsWith('max:')) await pg.locator(`[data-key="${k.slice(4)}"]`).evaluate((e) => { e.value = e.max; e.dispatchEvent(new Event('input', { bubbles: true })); });
        else if (k.startsWith('cell:')) await pg.locator(`[role=button][data-key="${k}"]`).first().dispatchEvent('click');
        else if (k.startsWith('slider:')) await pg.locator(`[data-key="${k}"]`).evaluate((e) => { e.value = +e.value - +e.step; e.dispatchEvent(new Event('input', { bubbles: true })); });
        else if (k.startsWith('region:')) await pg.locator(`[data-key="${k}"]`).first().dispatchEvent('click'); else await press(`[data-key="${k}"]`);
        await pg.waitForTimeout(120);
      }
    } else if (s.kind === 'predict') await press(`[data-predict] [data-o="${s.answer}"]`);
    else if (s.kind === 'explain') await press('[data-next]');
    else if (s.kind === 'check') for (const it of s.items) { await press(`[data-c="${it.answer}"]`); await pg.waitForTimeout(150); await press('[data-cnext]'); }
    else await press('[data-finish]');
    for (let w = 0; w < 30 && (await step()) === before; w++) await pg.waitForTimeout(100);
    await pg.screenshot({ path: path.join(LABS, '.smoke', `play-${lab.id.slice(29)}-${i+1}-${lang}.png`), fullPage: true });
    if ((await step()) === before || (before !== i && before !== 99)) { stuck = `step ${i + 1} (${s.kind} ${s.expect || ''}) did not finish`; break; }
  }
  if (stuck || errs.length) bad++;
  console.log(`${lab.id}: ${stuck || 'finished'}${errs.length ? ' errors: ' + errs.join('; ') : ''}`);
}));
await b.close(); server.close(); process.exit(bad ? 1 : 0);
