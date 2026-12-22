#!/usr/bin/env node
/**
 * Hit-test gate for the lab player.
 *
 * WHY THIS MUST NEVER MOUNT A HARNESS
 * -----------------------------------
 * smoke.html and drive.html load lib.js and the template but not engine.js. The engine is where the pointer-events
 * sweep lives, so in a harness every lab whose decoration sits over a control reads as covered. Two lanes lost a
 * night to phantom faults from that, and one of them reported five. This script therefore only ever loads
 * labs/index.html#<lab-id> in embed mode - the page a child actually gets - and the server it starts is rooted at the
 * repo so engine.js is loaded exactly as it is shipped.
 *
 * WHAT A HIT TEST CANNOT SEE
 * --------------------------
 * A hit test proves a tap lands; it does not prove the thing is legible or unobstructed at rest. Two of the worst
 * faults of the build - an option clipped behind an action bar and a toast covering the board - were visible only in a
 * screenshot. So this script also reports `partial`: a control whose centre resolves to something else while other
 * painted points reach it. That is the signature of a control that is half behind another element, which a
 * centre-only probe calls reachable and a child calls broken. `partial` is a warning, not a failure.
 *
 * BUCKETS
 * -------
 *   ok       at least one sampled point resolves to the control (or its own child)
 *   partial  the centre does not, but other points do                      -> warn
 *   scroll   no point reaches it, but it sits outside its scroll container -> not a fault, the child scrolls
 *   fit      elementFromPoint returned null at every sample                -> it is not on the page
 *   covered  a different element answers at every sample                   -> a fault, exit 1
 *
 * A dense grid is not optional. A 5x5 grid inside one map marker reported a marker-overlap fault that a 21x13 grid
 * disproved, and an irregular SVG shape legitimately has empty corners, so sparse sampling fails in both directions.
 *
 * USAGE
 *   node labs/scripts/hittest.mjs --lab c06-mathematics-fegp1-ch07-equivalent
 *   node labs/scripts/hittest.mjs --limit 40 --out /tmp/hit.jsonl
 *   node labs/scripts/hittest.mjs --lab A --lab B --widths 390,440 --langs hi,en
 *
 * FOURTH WAY A PROBE LIES: A HASH CHANGE DOES NOT RELOAD THE DOCUMENT
 * -------------------------------------------------------------------
 * Batching many defs into one page by changing only the iframe hash keeps the first document alive, so every lab in
 * the batch reports the first lab's controls, uniformly, and the batch looks clean. This gate opens a fresh page per
 * lab per width per language for that reason; do not "optimise" it into hash navigation.
 *
 * FIFTH WAY: A DEAD SERVER LOOKS EXACTLY LIKE A CLEAN TREE
 * -------------------------------------------------------
 * A static server that died with a sandbox pause answers ERR_CONNECTION_REFUSED, the page has no controls, and the
 * summary reads "keys=0, covered=0" - indistinguishable from a lab with nothing wrong. So the gate fetches a known
 * path before it measures anything and exits 2 if it is not a 200. Never let a zero that means "nothing loaded" pass
 * as a zero that means "nothing broken".
 *
 * Requires playwright with a chrome binary (set CHROME_PATH if it is not /usr/bin/google-chrome).
 */
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { readdirSync, existsSync } from 'node:fs';
import { extname, join, resolve, normalize } from 'node:path';
import { createRequire } from 'node:module';
// Resolve playwright from the directory the gate is run in, not from this file's directory: the gate ships inside the
// repo but the browser dependency lives wherever the runner installed it.
const requireFrom = createRequire(join(process.cwd(), 'noop.js'));
const { chromium } = requireFrom(process.env.PLAYWRIGHT_PATH || 'playwright');

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : dflt; };
const multi = (name) => args.reduce((a, v, i) => (v === '--' + name ? a.concat(args[i + 1]) : a), []);

const ROOT = resolve(opt('root', process.cwd()));
const WIDTHS = String(opt('widths', '390,440')).split(',').map(Number);
const HEIGHT = Number(opt('height', 700));
const LANGS = String(opt('langs', 'hi,en')).split(',');
const GRID_X = Number(opt('grid-x', 21));
const GRID_Y = Number(opt('grid-y', 13));
const LIMIT = Number(opt('limit', 0));
const OUT = opt('out', '');
const LABS = multi('lab');
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';

// ---------------------------------------------------------------- lab list
function allLabs() {
  const ids = [];
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith('.json')) {
        try {
          const d = JSON.parse(readFileSync(p, 'utf8'));
          for (const l of d.labs || []) if (l && l.id) ids.push(l.id);
        } catch { /* a def that will not parse is check.mjs's business, not ours */ }
      }
    }
  };
  const defs = join(ROOT, 'labs/defs');
  if (existsSync(defs)) walk(defs);
  return [...new Set(ids)];
}
import { readFileSync } from 'node:fs';

// ---------------------------------------------------------------- static server
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4' };
function serve() {
  const server = createServer(async (req, res) => {
    try {
      const url = decodeURIComponent((req.url || '/').split('?')[0]);
      const path = normalize(join(ROOT, url));
      if (!path.startsWith(ROOT)) { res.writeHead(403).end(); return; }
      const body = await readFile(path);
      res.writeHead(200, { 'content-type': MIME[extname(path).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(body);
    } catch { res.writeHead(404).end(); }
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

// ---------------------------------------------------------------- the probe
async function probe(page, base, id, lang) {
  await page.goto(`${base}/labs/index.html?embed=1&lang=${lang}&r=${Math.random()}#${id}`, { waitUntil: 'load' });
  await page.waitForTimeout(Number(opt('settle', 900)));
  return page.evaluate(({ gx, gy }) => {
    const stage = document.getElementById('stage');
    if (!stage) return { error: 'no #stage' };
    const box = stage.getBoundingClientRect();
    const keys = [...stage.querySelectorAll('[data-key]')];
    const rows = [];
    for (const k of keys) {
      const b = k.getBoundingClientRect();
      if (!b.width || !b.height) continue;
      let self = 0, centre = false, nul = 0, n = 0, other = '';
      for (let i = 0; i < gx; i++) {
        for (let j = 0; j < gy; j++) {
          const x = b.x + (b.width * (i + 0.5)) / gx;
          const y = b.y + (b.height * (j + 0.5)) / gy;
          if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
          n++;
          const t = document.elementFromPoint(x, y);
          const hit = !!t && (t === k || k.contains(t) || t.contains(k));
          if (hit) self++;
          else if (!t) nul++;
          else if (!other) other = (t.closest && t.closest('[data-key]') && t.closest('[data-key]').getAttribute('data-key')) || (t.className && t.className.baseVal !== undefined ? t.className.baseVal : t.className) || t.tagName;
          const isCentre = Math.abs(x - (b.x + b.width / 2)) < b.width / gx && Math.abs(y - (b.y + b.height / 2)) < b.height / gy;
          if (isCentre && hit) centre = true;
        }
      }
      // reachable only after scrolling: it lives outside the visible box of a scroll container that can scroll to it
      let scrolled = false;
      for (let node = k; node && node !== document.body; node = node.parentElement) {
        const cs = getComputedStyle(node);
        if (/auto|scroll/.test(cs.overflowY) && node.scrollHeight > node.clientHeight + 2) {
          const r0 = node.getBoundingClientRect();
          if (b.top < r0.top - 1 || b.bottom > r0.bottom + 1) scrolled = true;
        }
      }
      const bucket = self > 0 ? (centre ? 'ok' : 'partial') : (scrolled ? 'scroll' : (nul === n ? 'fit' : 'covered'));
      rows.push({ key: k.getAttribute('data-key'), bucket, self, n, other });
    }
    return { keys: rows.length, rows, stage: [Math.round(box.width), Math.round(box.height)] };
  }, { gx: GRID_X, gy: GRID_Y });
}

// ---------------------------------------------------------------- main
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
// Prove the server is answering before any measurement: a dead port produces a clean-looking zero.
{
  const res = await fetch(`${base}/labs/index.html`).catch((e) => ({ status: 0, err: e }));
  if (res.status !== 200) {
    console.error(`server check failed: ${base}/labs/index.html -> ${res.status || res.err}. Nothing was measured.`);
    server.close();
    process.exit(2);
  }
}
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const labs = (LABS.length ? LABS : allLabs()).slice(0, LIMIT > 0 ? LIMIT : undefined);
const out = [];
let fails = 0;
for (const id of labs) {
  for (const w of WIDTHS) {
    for (const lang of LANGS) {
      const page = await browser.newPage({ viewport: { width: w, height: HEIGHT } });
      let r;
      try { r = await probe(page, base, id, lang); } catch (e) { r = { error: String(e && e.message ? e.message : e) }; }
      await page.close();
      if (r.error) { console.log(`ERROR ${id} ${w} ${lang}: ${r.error}`); fails++; continue; }
      const tally = { ok: 0, partial: 0, scroll: 0, fit: 0, covered: 0 };
      for (const row of r.rows) tally[row.bucket]++;
      if (tally.covered) fails++;
      out.push({ lab: id, width: w, lang, stage: r.stage, keys: r.keys, tally, rows: r.rows.filter((x) => x.bucket !== 'ok') });
      const flag = tally.covered ? 'FAIL' : tally.partial || tally.fit ? 'WARN' : 'ok  ';
      console.log(`${flag} ${id} ${w} ${lang} keys=${r.keys} ok=${tally.ok} partial=${tally.partial} scroll=${tally.scroll} fit=${tally.fit} covered=${tally.covered}`);
    }
  }
}
await browser.close();
server.close();
if (OUT) await writeFile(OUT, out.map((o) => JSON.stringify(o)).join('\n') + '\n');
const covered = out.reduce((a, o) => a + o.tally.covered, 0);
const partial = out.reduce((a, o) => a + o.tally.partial, 0);
const fit = out.reduce((a, o) => a + o.tally.fit, 0);
console.log(`\n${labs.length} labs x ${WIDTHS.length} widths x ${LANGS.length} languages: covered=${covered} partial=${partial} fit=${fit}${OUT ? ' -> ' + OUT : ''}`);
process.exit(covered > 0 ? 1 : 0);
