// Template: Area grid (Class 7 Ganita Prakash II: common factors and multiples, prime factors, decimal products).
// Every number on the screen is computed from whole numbers, so nothing is ever rounded wrongly:
//   tiles  : cover a w × h floor with k × k square tiles; a tile size fits only when it divides both sides, and the
//            biggest one that fits is the HCF of w and h. Leftover strips are shown in red.
//   bricks : stack a × b bricks side by side and on top of each other; the width runs through the multiples of a, the
//            height through the multiples of b, and the first square they make has side LCM(a, b).
//   primes : split two numbers into prime factors by their smallest prime (a factor tree), then pair the common
//            primes: their product is the HCF; every prime taken as often as it appears most gives the LCM.
//   times  : a decimal product as an area on a grid of tenths and hundredths (0.3 × 0.4 = 12 hundredths = 0.12);
//            with estimate on, the sides are rounded to whole numbers and the estimate is drawn beside the exact area.
// Config: { mode: 'tiles', w, h, sizes? } | { mode: 'bricks', a, b } | { mode: 'primes', a, b }
//       | { mode: 'times', a, b, max?, estimate? }
(function () {
  'use strict';
  const P = 'gb', TID = 'area-grid';
  // ---------------------------------------------------------------- shared kit (same in every Class 7 simulation template)
  const L = window.NCA_LIB;
  const { esc, lerp, clamp, ease, mixHex } = L;
  const T2 = (en, hi) => ({ en, hi });
  let UID = 0;
  const fx = (v, d) => { const p = Math.pow(10, d || 0), r = Math.round(v * p) / p; return (r === 0 ? 0 : r).toFixed(d || 0); };
  const ICON = {
    play: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/></svg>',
    reset: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.2-5.1" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M4 3v5h5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };
  const btn = (key, label, o) => { o = o || {}; return `<button type="button" class="${P}-btn${o.cls ? ' ' + o.cls : ''}" data-key="${esc(key)}"${o.pressed != null ? ` aria-pressed="${!!o.pressed}"` : ''}${o.dis ? ' disabled' : ''}>${o.icon || ''}<span>${esc(label)}</span></button>`; };
  const chip = (key, label, pressed, sw) => `<button type="button" class="${P}-chip" data-key="${esc(key)}" aria-pressed="${!!pressed}">${sw ? `<i style="background:${esc(sw)}" aria-hidden="true"></i>` : ''}${esc(label)}</button>`;
  const slider = (key, label, min, max, step, val) => `<label class="${P}-sl"><span>${esc(label)}</span><output data-o="${esc(key)}"></output><input type="range" data-key="${esc(key)}" min="${min}" max="${max}" step="${step}" value="${val}" aria-label="${esc(label)}"></label>`;
  const hit = (key, label, inner, cls) => `<g data-key="${esc(key)}" role="button" tabindex="0" aria-label="${esc(label)}" class="${P}-hit${cls ? ' ' + cls : ''}">${inner}</g>`;
  const meter = (name, label) => `<div class="${P}-meter"><span>${esc(label)}</span><b data-m="${name}"></b><i aria-hidden="true"><em data-mb="${name}"></em></i></div>`;
  const svgText = (x, y, s, o) => { o = o || {}; return `<text x="${x}" y="${y}" font-size="${o.size || 15}" font-weight="${o.w || 700}" fill="${o.fill || '#0F172A'}" text-anchor="${o.anchor || 'middle'}"${o.extra ? ' ' + o.extra : ''}>${esc(s)}</text>`; };
  // Text wrapped onto lines of about n characters (split at spaces), centred on x, first line at y.
  const wrapText = (x, y, s, n, o) => { o = o || {}; const lines = []; String(s).split(/\s+/).forEach((w) => { const l = lines[lines.length - 1]; if (l && (l + ' ' + w).length <= n) lines[lines.length - 1] = l + ' ' + w; else lines.push(w); }); return lines.map((l, i) => svgText(x, y + i * ((o.size || 15) + 3), l, o)).join(''); };
  // A text label on a soft pill, readable on any background.
  const pill = (x, y, s, o) => { o = o || {}; const w = Math.max(30, String(s).length * (o.size || 14) * 0.56 + 18), h = (o.size || 14) + 12; return `<g aria-hidden="true"><rect x="${x - w / 2}" y="${y - h + 5}" width="${w}" height="${h}" rx="${h / 2}" fill="${o.bg || 'rgba(15,23,42,.72)'}"/>${svgText(x, y, s, { size: o.size || 14, fill: o.fill || '#fff', w: o.w || 700 })}</g>`; };

  const BASE_CSS = `
.${P}-root{font-family:var(--font-body,system-ui,sans-serif);color:var(--ink,#0F172A)}
.${P}{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(250px,1fr);gap:14px;align-items:start}
@media (max-width:780px){.${P}{grid-template-columns:1fr}}
.${P}-scene{border-radius:18px;overflow:hidden;box-shadow:0 10px 28px rgba(15,23,42,.18);background:#0B1026}
.${P}-svg{display:block;width:100%;height:auto;touch-action:manipulation}
.${P}-svg text{font-family:var(--font-body,system-ui,sans-serif)}
.${P}-side{display:flex;flex-direction:column;gap:10px;min-width:0}
.${P}-h{font-family:var(--font-display,system-ui,sans-serif);font-weight:800;font-size:16px;margin:2px 0 0;color:var(--ink,#0F172A)}
.${P}-row{display:flex;flex-wrap:wrap;gap:8px}
.${P}-btn{min-height:44px;padding:8px 14px;border-radius:12px;border:0;background:var(--royal,#1D4ED8);color:#fff;font:700 15px var(--font-body,system-ui,sans-serif);display:inline-flex;gap:8px;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 3px 0 rgba(15,23,42,.22);transition:transform .12s,background .2s}
.${P}-btn:active{transform:translateY(2px);box-shadow:0 1px 0 rgba(15,23,42,.22)}
.${P}-btn.alt{background:var(--surface,#fff);color:var(--ink,#0F172A);border:2px solid var(--line,#CBD5E1);box-shadow:none}
.${P}-btn.warm{background:#FF7A1A;color:#1E293B}
.${P}-btn.good{background:#0F766E}
.${P}-btn[aria-pressed="true"]{background:#0F766E;color:#fff;border-color:#0F766E}
.${P}-btn:disabled{opacity:.45;cursor:default}
.${P}-chip{min-height:44px;padding:6px 12px;border-radius:999px;border:2px solid var(--line,#CBD5E1);background:var(--surface,#fff);color:var(--ink,#0F172A);font:700 14px var(--font-body,system-ui,sans-serif);cursor:pointer;display:inline-flex;align-items:center;gap:7px}
.${P}-chip i{width:14px;height:14px;border-radius:50%;display:inline-block;box-shadow:inset 0 0 0 1px rgba(0,0,0,.15)}
.${P}-chip[aria-pressed="true"]{border-color:var(--royal,#1D4ED8);background:var(--royal-t,#DBEAFE);color:#0F172A}
.${P}-sl{display:grid;grid-template-columns:1fr auto;gap:2px 8px;font-size:14px;font-weight:700;background:var(--surface,#fff);border:1px solid var(--line,#E2E8F0);border-radius:12px;padding:8px 10px}
.${P}-sl input{grid-column:1/3;width:100%;min-height:34px;accent-color:var(--royal,#1D4ED8)}
.${P}-sl output{font-variant-numeric:tabular-nums;color:var(--ink-2,#334155)}
.${P}-meter{display:grid;grid-template-columns:1fr auto;gap:3px 8px;font-size:14px;font-weight:700}
.${P}-meter b{font-variant-numeric:tabular-nums}
.${P}-meter i{grid-column:1/3;height:12px;border-radius:999px;background:var(--sunk,#E2E8F0);overflow:hidden;display:block}
.${P}-meter em{display:block;height:100%;width:0;border-radius:999px;background:linear-gradient(90deg,#14B8A6,#22C55E);transition:width .25s}
.${P}-card{background:var(--surface,#fff);border:1px solid var(--line,#E2E8F0);border-radius:14px;padding:10px 12px;font-size:14px;line-height:1.5}
.${P}-card b{font-weight:800}
.${P}-tbl{width:100%;border-collapse:collapse;font-size:13.5px}
.${P}-tbl th,.${P}-tbl td{text-align:left;padding:5px 6px;border-bottom:1px solid var(--line,#E2E8F0);vertical-align:top}
.${P}-tbl th{font-weight:800;color:var(--ink-2,#334155)}
.${P}-live{min-height:1.5em;font-size:15px;font-weight:700;color:var(--ink,#0F172A);background:var(--sunk,#F1F5F9);border-radius:12px;padding:10px 12px;line-height:1.45}
.${P}-hit{cursor:pointer;outline:none}
.${P}-hit:focus-visible{filter:drop-shadow(0 0 4px #FFD23F) drop-shadow(0 0 2px #FFD23F)}
.${P}-dash{animation:${P}-dash 1.1s linear infinite}
@keyframes ${P}-dash{to{stroke-dashoffset:-24}}
.${P}-pulse{animation:${P}-pulse 1.6s ease-in-out infinite}
@keyframes ${P}-pulse{50%{opacity:.55}}
@media (prefers-reduced-motion:reduce){.${P}-dash,.${P}-pulse{animation:none}.${P}-btn,.${P}-meter em{transition:none}}
`;

  // One mount for every mode: view(c) draws once (again on a language switch); refresh(c) updates the live parts;
  // act(c, key) handles a press; input(c, key, value) a slider; tick(c, dt) runs every frame.
  function mountKit(root, cfg, api, IMPL) {
    const M = IMPL[cfg.mode];
    const st = M.init(cfg);
    st._t = 0;
    let lang = null, raf = 0, last = 0, dead = false;
    const cache = {}, lastVal = {};
    const doc = root.ownerDocument || document;
    const c = {
      cfg, st, api, root, uid: P + ++UID,
      t: (x) => api.t(x),
      L: (en, hi) => api.t({ en, hi }),
      emit: (e) => api.emit(e),
      record: (x) => api.record(api.t(x)),
      reduced: () => L.reducedMotion(),
      set(name, html) { if (cache[name] === html) return; cache[name] = html; const el = root.querySelector(`[data-d="${name}"]`); if (el) el.innerHTML = html; },
      out(key, text) { const el = root.querySelector(`[data-o="${key}"]`); if (el && el.textContent !== text) el.textContent = text; },
      meter(name, frac, text, col) {
        const b = root.querySelector(`[data-m="${name}"]`), e = root.querySelector(`[data-mb="${name}"]`);
        if (b && b.textContent !== text) b.textContent = text;
        if (e) { e.style.width = clamp(frac, 0, 1) * 100 + '%'; if (col) e.style.background = col; }
      },
      press(key, on) { const el = root.querySelector(`[data-key="${key}"]`); if (el) el.setAttribute('aria-pressed', String(!!on)); },
      dis(key, off) { const el = root.querySelector(`[data-key="${key}"]`); if (el) { if (off) el.setAttribute('disabled', ''); else el.removeAttribute('disabled'); } },
      sync(key, val) { lastVal[key] = val; const el = root.querySelector(`[data-key="${key}"]`); if (el && doc.activeElement !== el && String(el.value) !== String(val)) el.value = val; },
      say(msg) { st.live = msg; const el = root.querySelector(`.${P}-live`); if (el) el.textContent = msg ? api.t(msg) : ''; },
      redraw() { render(); },
    };
    function render() {
      lang = api.lang();
      Object.keys(cache).forEach((k) => delete cache[k]);
      const v = M.view(c);
      root.innerHTML = `<div class="${P}-root"><div class="${P}"><div class="${P}-scene">${v.scene}</div><div class="${P}-side">${v.side}<div class="${P}-live" aria-live="polite" role="status"></div></div></div></div>`;
      M.refresh(c);
      c.say(st.live);
    }
    function onClick(e) {
      const el = e.target.closest && e.target.closest('[data-key]');
      if (!el || !root.contains(el) || el.disabled || el.type === 'range') return;
      const key = el.dataset.key;
      if (!api.allowed(key)) { api.nudge(key); return; }
      M.act(c, key, el);
      M.refresh(c);
      const again = root.querySelector(`button[data-key="${key}"]`);
      if (again && doc.activeElement !== again && el.tagName === 'BUTTON' && !root.contains(el)) again.focus();
    }
    function onInput(e) {
      const el = e.target.closest && e.target.closest('input[type="range"][data-key]');
      if (!el) return;
      const key = el.dataset.key;
      if (!api.allowed(key)) { api.nudge(key); M.refresh(c); el.value = lastVal[key] != null ? lastVal[key] : el.defaultValue; return; }
      M.input(c, key, parseFloat(el.value));
      M.refresh(c);
    }
    function onKey(e) {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('g[data-key]')) { e.preventDefault(); e.target.dispatchEvent(new (doc.defaultView || window).MouseEvent('click', { bubbles: true })); }
    }
    const rafFn = (doc.defaultView && doc.defaultView.requestAnimationFrame) ? doc.defaultView.requestAnimationFrame.bind(doc.defaultView) : (f) => setTimeout(() => f(Date.now()), 16);
    const cafFn = (doc.defaultView && doc.defaultView.cancelAnimationFrame) ? doc.defaultView.cancelAnimationFrame.bind(doc.defaultView) : clearTimeout;
    function frame(now) {
      if (dead) return;
      const dt = Math.min(0.05, Math.max(0, (now - (last || now)) / 1000)); last = now;
      if (api.lang() !== lang) render();
      st._t += dt;
      if (M.tick) M.tick(c, dt);
      M.refresh(c);
      raf = rafFn(frame);
    }
    render();
    root.addEventListener('click', onClick); root.addEventListener('input', onInput); root.addEventListener('keydown', onKey);
    raf = rafFn(frame);
    return { destroy() { dead = true; cafFn(raf); if (M.destroy) M.destroy(c); root.removeEventListener('click', onClick); root.removeEventListener('input', onInput); root.removeEventListener('keydown', onKey); } };
  }
  // Validation helpers shared by the templates.
  function checkKeys(c, allowed) { return Object.keys(c).filter((k) => !allowed.includes(k)).map((k) => 'unknown key: ' + k); }
  function checkList(c, key, known, min, max) {
    const e = [];
    if (c[key] == null) return e;
    if (!Array.isArray(c[key]) || c[key].length < min || c[key].length > max) { e.push(`${key}: ${min} to ${max} ids`); return e; }
    c[key].forEach((x) => { if (!known.includes(x)) e.push(`${key}: unknown id ${x} (use ${known.join(', ')})`); });
    if (new Set(c[key]).size !== c[key].length) e.push(`${key}: each id once`);
    return e;
  }

  // ================================================================= Area grid (Class 7 Ganita Prakash II)
  const MODES = ['tiles', 'bricks', 'primes', 'times'];
  const VB = 'viewBox="0 0 640 420"';
  const INK = '#1C1B1A', PAPER = '#FFFDF9', LINE = '#E7E1D6', TEAL = '#0F766E', SAFF = '#E8702A', PLUM = '#6D28D9', SKY = '#0369A1', RED = '#B42318';
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a; };
  const lcm = (a, b) => (a / gcd(a, b)) * b;
  const isInt = (v) => Number.isInteger(v);
  const divs = (n) => { const o = []; for (let i = 1; i <= n; i++) if (n % i === 0) o.push(i); return o; };
  const smallestPrime = (n) => { for (let p = 2; p * p <= n; p++) if (n % p === 0) return p; return n; };
  const isPrime = (n) => n > 1 && smallestPrime(n) === n;
  const primeList = (n) => { const o = []; let m = n; while (m > 1) { const p = smallestPrime(m); o.push(p); m /= p; } return o; };
  // exact decimals: a tenths-count (an integer) to text, and a hundredths-count to text
  const dec = (n, places) => { const neg = n < 0; n = Math.abs(n); const p = Math.pow(10, places), ip = Math.floor(n / p), fp = n % p; let s = String(ip); if (fp) s += '.' + String(fp).padStart(places, '0').replace(/0+$/, ''); return (neg ? '−' : '') + s; };
  const tag = (x, y, s, o) => { o = o || {}; const sz = o.size || 14, w = Math.max(30, [...String(s)].length * sz * 0.62 + 22), h = sz + 12; return `<g aria-hidden="true"><rect x="${fx(x - w / 2, 1)}" y="${fx(y - h + 5, 1)}" width="${fx(w, 1)}" height="${h}" rx="${h / 2}" fill="${o.bg || 'rgba(15,23,42,.72)'}"/>${svgText(fx(x, 1), fx(y, 1), s, { size: sz, fill: o.fill || '#fff' })}</g>`; };
  const bg = () => `<rect width="640" height="420" fill="${PAPER}"/>`;
  const box = (x, y, w, h, fill, stroke, o) => `<rect x="${fx(x, 1)}" y="${fx(y, 1)}" width="${fx(w, 1)}" height="${fx(h, 1)}" fill="${fill}" stroke="${stroke || 'none'}"${o || ''}/>`;

  // ---------------------------------------------------------------- tiles: the HCF as the biggest square tile
  const tilesMode = {
    init(cfg) {
      const w = cfg.w || 18, h = cfg.h || 12, m = Math.min(w, h);
      const sizes = cfg.sizes || divs(m).concat([4, 5]).filter((k, i, a) => k <= m && a.indexOf(k) === i).sort((x, y) => x - y).slice(0, 8);
      return { w, h, sizes, k: 0, anim: 0, tried: {}, live: T2(`The floor is ${w} units by ${h} units. Pick a square tile size.`, `फ़र्श ${w} इकाई लंबा और ${h} इकाई चौड़ा है। वर्गाकार टाइल का माप चुनो।`) };
    },
    view(c) {
      const t = c.t, S = c.st;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A floor and square tiles', 'एक फ़र्श और वर्गाकार टाइलें')))}">${bg()}<g data-d="scene"></g></svg>`;
      const side = `<p class="${P}-h">${esc(t(T2('Square tile size', 'वर्गाकार टाइल का माप')))}</p><div class="${P}-row">${S.sizes.map((k) => chip('tile:' + k, k + ' × ' + k, false)).join('')}</div>
        <div class="${P}-row">${btn('reset', t(T2('Clear the floor', 'फ़र्श ख़ाली करो')), { icon: ICON.reset, cls: 'alt' })}</div><div class="${P}-card" data-d="card"></div><div data-d="table"></div>`;
      return { scene, side };
    },
    tick(c, dt) { if (c.st.anim < 1) c.st.anim = Math.min(1, c.st.anim + dt / 1.3); },
    refresh(c) {
      const S = c.st, t = c.t, w = S.w, h = S.h, u = Math.min(540 / w, 300 / h), x0 = (640 - w * u) / 2, y0 = 70;
      let g = svgText(320, 30, t(T2(`Floor: ${w} by ${h}`, `फ़र्श: ${w} × ${h}`)), { size: 18, fill: INK });
      g += box(x0, y0, w * u, h * u, '#FBF1D3', INK, ' stroke-width="2"');
      for (let i = 1; i < w; i++) g += `<line x1="${fx(x0 + i * u, 1)}" y1="${y0}" x2="${fx(x0 + i * u, 1)}" y2="${fx(y0 + h * u, 1)}" stroke="${LINE}"/>`;
      for (let j = 1; j < h; j++) g += `<line x1="${x0}" y1="${fx(y0 + j * u, 1)}" x2="${fx(x0 + w * u, 1)}" y2="${fx(y0 + j * u, 1)}" stroke="${LINE}"/>`;
      if (S.k) {
        const k = S.k, nx = Math.floor(w / k), ny = Math.floor(h / k), N = nx * ny, shown = c.reduced() ? N : Math.ceil(S.anim * N);
        const cols = ['#0F766E', '#14B8A6'];
        for (let q = 0; q < shown; q++) { const i = q % nx, j = Math.floor(q / nx); g += box(x0 + i * k * u + 2, y0 + j * k * u + 2, k * u - 4, k * u - 4, cols[(i + j) % 2], '#FFFDF9', ' rx="4" stroke-width="2" opacity=".9"'); }
        const rw = w - nx * k, rh = h - ny * k;
        if (S.anim >= 1 || c.reduced()) {
          if (rw) g += box(x0 + nx * k * u, y0, rw * u, h * u, 'rgba(180,35,24,.28)', RED, ' stroke-width="2" stroke-dasharray="6 4"');
          if (rh) g += box(x0, y0 + ny * k * u, nx * k * u, rh * u, 'rgba(180,35,24,.28)', RED, ' stroke-width="2" stroke-dasharray="6 4"');
          const fits = !rw && !rh;
          g += tag(320, 404, fits ? t(T2(`${k} × ${k} tiles fit exactly: ${nx} × ${ny} = ${N} tiles`, `${k} × ${k} की टाइलें ठीक बैठती हैं: ${nx} × ${ny} = ${N} टाइलें`)) : t(T2(`${k} × ${k} tiles leave a red gap`, `${k} × ${k} की टाइलें लाल ख़ाली जगह छोड़ती हैं`)), { bg: fits ? 'rgba(15,118,110,.95)' : 'rgba(180,35,24,.95)', size: 15 });
        }
      } else g += tag(320, 404, t(T2('Pick a tile size on the right', 'दाईं ओर टाइल का माप चुनो')), { size: 15 });
      c.set('scene', g);
      S.sizes.forEach((k) => c.press('tile:' + k, S.k === k));
      const fw = divs(w), fh = divs(h), mark = (list, other) => list.map((d) => (other % d === 0 && S.tried[d] === true ? `<b style="color:${TEAL}">${d}</b>` : String(d))).join(', ');
      c.set('card', `${esc(t(T2(`Factors of ${w}:`, `${w} के गुणनखंड:`)))} ${mark(fw, h)}<br>${esc(t(T2(`Factors of ${h}:`, `${h} के गुणनखंड:`)))} ${mark(fh, w)}<br>${esc(t(T2('A tile fits only if its side is a factor of both.', 'टाइल तभी ठीक बैठती है जब उसकी भुजा दोनों का गुणनखंड हो।')))}`);
      const tr = Object.keys(S.tried).map(Number).sort((a, b) => a - b);
      c.set('table', tr.length ? `<table class="${P}-tbl"><tr><th>${esc(t(T2('Tile', 'टाइल')))}</th><th>${esc(t(T2('Fits?', 'बैठती है?')))}</th></tr>${tr.map((k) => `<tr><td>${k} × ${k}</td><td>${S.tried[k] ? '✓' : '✗'}</td></tr>`).join('')}</table>` : '');
    },
    act(c, key) {
      const S = c.st;
      if (key === 'reset') { S.k = 0; S.tried = {}; c.say(T2('The floor is empty again.', 'फ़र्श फिर से ख़ाली है।')); return; }
      if (!key.startsWith('tile:')) return;
      const k = +key.slice(5), fits = S.w % k === 0 && S.h % k === 0, H = gcd(S.w, S.h);
      S.k = k; S.anim = 0; S.tried[k] = fits;
      c.emit('tiled:' + k); c.emit((fits ? 'fits:' : 'gap:') + k);
      if (fits && k === H) c.emit('biggest');
      if (fits) c.say(k === H ? T2(`${k} is a factor of ${S.w} and of ${S.h}, and no bigger tile fits. ${k} is the HCF.`, `${k}, ${S.w} और ${S.h} दोनों का गुणनखंड है, और इससे बड़ी कोई टाइल नहीं बैठती। ${k} ही HCF है।`) : T2(`${k} divides ${S.w} and ${S.h}, so the tiles fit. Is there a bigger one?`, `${k} से ${S.w} और ${S.h} दोनों पूरे बँटते हैं, इसलिए टाइलें बैठती हैं। क्या कोई बड़ी भी है?`));
      else c.say(T2(`${k} does not divide ${S.w % k ? S.w : S.h} exactly, so a strip is left over.`, `${k} से ${S.w % k ? S.w : S.h} पूरा नहीं बँटता, इसलिए एक पट्टी बच जाती है।`));
      c.record(T2(`Tried ${k} × ${k} tiles: ${fits ? 'fit' : 'gap'}`, `${k} × ${k} टाइलें आज़माईं: ${fits ? 'बैठीं' : 'जगह बची'}`));
    },
    input() {},
    keys(cfg) { const S = this.init(cfg); return { targets: S.sizes.map((k) => 'tile:' + k).concat(['reset']), events: S.sizes.map((k) => 'tiled:' + k).concat(S.sizes.map((k) => 'fits:' + k), S.sizes.map((k) => 'gap:' + k), ['biggest']) }; },
  };

  // ---------------------------------------------------------------- bricks: the LCM as the smallest square
  const bricksMode = {
    init(cfg) { const a = cfg.a || 4, b = cfg.b || 6; return { a, b, cols: 1, rows: 1, live: T2(`One brick is ${a} wide and ${b} tall. Build the smallest square you can.`, `एक ईंट ${a} चौड़ी और ${b} ऊँची है। सबसे छोटा वर्ग बनाओ।`) }; },
    view(c) {
      const t = c.t;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('Bricks stacked into a rectangle', 'आयत में जमी ईंटें')))}">${bg()}<g data-d="scene"></g></svg>`;
      const side = `<div class="${P}-row">${btn('col', t(T2('Add a column of bricks', 'ईंटों का एक कॉलम जोड़ो')))}${btn('row', t(T2('Add a row of bricks', 'ईंटों की एक पंक्ति जोड़ो')), { cls: 'warm' })}</div>
        <div class="${P}-row">${btn('reset', t(T2('Start again', 'फिर से शुरू')), { icon: ICON.reset, cls: 'alt' })}</div><div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, W = S.cols * S.a, H = S.rows * S.b, L = lcm(S.a, S.b);
      const u = Math.min(440 / Math.max(W, 1), 290 / Math.max(H, 1), 30), x0 = 120, y0 = 360 - H * u;
      let g = '';
      for (let i = 0; i < S.cols; i++) for (let j = 0; j < S.rows; j++) g += box(x0 + i * S.a * u + 1.5, y0 + j * S.b * u + 1.5, S.a * u - 3, S.b * u - 3, (i + j) % 2 ? '#E8702A' : '#F59E0B', '#7C2D12', ' rx="3" stroke-width="1.5"');
      // multiples along the bottom and the side
      for (let i = 0; i <= S.cols; i++) g += svgText(x0 + i * S.a * u, 384, String(i * S.a), { size: 14, fill: SKY });
      for (let j = 0; j <= S.rows; j++) g += svgText(x0 - 14, 360 - j * S.b * u + 5, String(j * S.b), { size: 14, fill: PLUM, anchor: 'end' });
      g += `<line x1="${x0}" y1="362" x2="${fx(x0 + W * u, 1)}" y2="362" stroke="${SKY}" stroke-width="3"/><line x1="${x0 - 2}" y1="360" x2="${x0 - 2}" y2="${fx(y0, 1)}" stroke="${PLUM}" stroke-width="3"/>`;
      const sq = W === H;
      g += svgText(320, 30, t(T2(`Width ${W}, height ${H}`, `चौड़ाई ${W}, ऊँचाई ${H}`)), { size: 18, fill: INK });
      if (sq) g += `<rect x="${x0 - 4}" y="${fx(y0 - 4, 1)}" width="${fx(W * u + 8, 1)}" height="${fx(H * u + 8, 1)}" fill="none" stroke="${TEAL}" stroke-width="4" class="${P}-pulse"/>` + tag(320, 410, W === L ? t(T2(`A square! Side ${W} = LCM of ${S.a} and ${S.b}`, `वर्ग बन गया! भुजा ${W} = ${S.a} और ${S.b} का LCM`)) : t(T2(`A square of side ${W}, but not the smallest`, `${W} भुजा का वर्ग, पर सबसे छोटा नहीं`)), { bg: 'rgba(15,118,110,.95)', size: 15 });
      c.set('scene', g);
      const ma = [], mb = []; for (let i = 1; i <= Math.max(S.cols, Math.ceil(L / S.a)) + 1; i++) ma.push(i * S.a); for (let j = 1; j <= Math.max(S.rows, Math.ceil(L / S.b)) + 1; j++) mb.push(j * S.b);
      const hl = (list, other) => list.map((m) => (m <= Math.max(W, H) && other.includes(m) && sq ? `<b style="color:${TEAL}">${m}</b>` : String(m))).join(', ');
      c.set('card', `<b>${esc(t(T2(`Widths (multiples of ${S.a}):`, `चौड़ाइयाँ (${S.a} के गुणज):`)))}</b> ${hl(ma, mb)}<br><b>${esc(t(T2(`Heights (multiples of ${S.b}):`, `ऊँचाइयाँ (${S.b} के गुणज):`)))}</b> ${hl(mb, ma)}`);
      c.dis('col', S.cols >= 8); c.dis('row', S.rows >= 8);
    },
    act(c, key) {
      const S = c.st;
      if (key === 'reset') { S.cols = 1; S.rows = 1; c.say(T2('Back to one brick.', 'वापस एक ईंट।')); return; }
      if (key === 'col' && S.cols < 8) S.cols++;
      else if (key === 'row' && S.rows < 8) S.rows++;
      else return;
      const W = S.cols * S.a, H = S.rows * S.b, L = lcm(S.a, S.b);
      c.emit('width:' + W); c.emit('height:' + H);
      if (W === H) { c.emit('square:' + W); if (W === L) c.emit('smallest'); c.say(W === L ? T2(`${W} is the first number in both lists: the LCM of ${S.a} and ${S.b} is ${W}.`, `${W} दोनों सूचियों में आने वाली पहली संख्या है: ${S.a} और ${S.b} का LCM ${W} है।`) : T2(`${W} is a common multiple, but a smaller square was possible.`, `${W} एक साझा गुणज है, पर इससे छोटा वर्ग भी बन सकता था।`)); }
      else c.say(T2(`Width ${W} is a multiple of ${S.a}; height ${H} is a multiple of ${S.b}. Not equal yet.`, `चौड़ाई ${W}, ${S.a} का गुणज है; ऊँचाई ${H}, ${S.b} का गुणज है। अभी बराबर नहीं।`));
      c.record(T2(`Bricks: ${W} by ${H}`, `ईंटें: ${W} × ${H}`));
    },
    input() {},
    keys(cfg) { const a = cfg.a || 4, b = cfg.b || 6, ev = []; for (let i = 1; i <= 8; i++) ev.push('width:' + i * a, 'height:' + i * b); for (let i = 1; i <= 8; i++) for (let j = 1; j <= 8; j++) if (i * a === j * b) ev.push('square:' + i * a); return { targets: ['col', 'row', 'reset'], events: [...new Set(ev)].concat(['smallest']) }; },
  };

  // ---------------------------------------------------------------- primes: factor trees, HCF and LCM
  const primesMode = {
    init(cfg) { const a = cfg.a || 24, b = cfg.b || 36; return { n: { a, b }, lv: { a: [a], b: [b] }, show: 0, live: T2(`Split ${a} and ${b} into primes, one step at a time.`, `${a} और ${b} को एक-एक कदम करके अभाज्य संख्याओं में तोड़ो।`) }; },
    view(c) {
      const t = c.t, S = c.st;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('Two factor trees', 'दो गुणनखंड पेड़')))}">${bg()}<g data-d="scene"></g></svg>`;
      const side = `<div class="${P}-row">${btn('split:a', t(T2(`Split ${S.n.a}`, `${S.n.a} को तोड़ो`)))}${btn('split:b', t(T2(`Split ${S.n.b}`, `${S.n.b} को तोड़ो`)), { cls: 'warm' })}</div>
        <div class="${P}-row">${btn('common', t(T2('Pair the common primes (HCF)', 'साझा अभाज्य जोड़ो (HCF)')), { cls: 'good' })}${btn('lcm', t(T2('Make the LCM', 'LCM बनाओ')), { cls: 'good' })}</div>
        <div class="${P}-row">${btn('reset', t(T2('Start again', 'फिर से शुरू')), { icon: ICON.reset, cls: 'alt' })}</div><div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t;
      let g = '';
      // a tree drawn as a ladder: each level splits the last number into (smallest prime) × (rest)
      ['a', 'b'].forEach((k, side) => {
        const cx = side ? 470 : 170, L = S.lv[k];
        let y = 40, x = cx; const val = S.n[k];
        g += `<circle cx="${x}" cy="${y}" r="24" fill="${side ? '#FBE6E3' : '#E3EEF9'}" stroke="${side ? SAFF : SKY}" stroke-width="3"/>` + svgText(x, y + 6, String(val), { size: 17, fill: INK });
        const primes = L.slice(0, -1);
        let v = val;
        primes.forEach((p) => {
          const ny = y + 44, lx = x - 44, rx = x + 34;
          g += `<line x1="${x - 8}" y1="${y + 20}" x2="${lx + 6}" y2="${ny - 16}" stroke="${INK}" stroke-width="2"/><line x1="${x + 8}" y1="${y + 20}" x2="${rx - 6}" y2="${ny - 16}" stroke="${INK}" stroke-width="2"/>`;
          g += `<circle cx="${lx}" cy="${ny}" r="18" fill="#E4F3EA" stroke="${TEAL}" stroke-width="3"/>` + svgText(lx, ny + 6, String(p), { size: 16, fill: TEAL });
          v = v / p; x = rx; y = ny;
          const done = isPrime(v);
          g += `<circle cx="${x}" cy="${y}" r="${done ? 18 : 22}" fill="${done ? '#E4F3EA' : PAPER}" stroke="${done ? TEAL : INK}" stroke-width="${done ? 3 : 2}"/>` + svgText(x, y + 6, String(v), { size: 16, fill: done ? TEAL : INK });
        });
      });
      // the prime rows
      const pa = primeList(S.n.a), pb = primeList(S.n.b), doneA = isPrime(S.lv.a[S.lv.a.length - 1]), doneB = isPrime(S.lv.b[S.lv.b.length - 1]);
      if (doneA && doneB) {
        const used = pb.map(() => false), match = pa.map((p) => { const j = pb.findIndex((q, jj) => q === p && !used[jj]); if (j >= 0) used[j] = true; return j; });
        const xa = (i) => 120 + i * 50, xb = (j) => 120 + j * 50, ya = 330, yb = 380;
        g += svgText(60, ya + 6, String(S.n.a), { size: 15, fill: SKY, anchor: 'end' }) + svgText(60, yb + 6, String(S.n.b), { size: 15, fill: SAFF, anchor: 'end' });
        g += svgText(80, ya + 6, '=', { size: 15 }) + svgText(80, yb + 6, '=', { size: 15 });
        if (S.show >= 1) match.forEach((j, i) => { if (j >= 0) g += `<line x1="${xa(i)}" y1="${ya + 14}" x2="${xb(j)}" y2="${yb - 16}" stroke="${TEAL}" stroke-width="4" class="${P}-dash" stroke-dasharray="6 6"/>`; });
        pa.forEach((p, i) => { const m = S.show >= 1 && match[i] >= 0; g += `<rect x="${xa(i) - 17}" y="${ya - 17}" width="34" height="32" rx="10" fill="${m ? '#E4F3EA' : '#E3EEF9'}" stroke="${m ? TEAL : SKY}" stroke-width="2"/>` + svgText(xa(i), ya + 6, String(p), { size: 16 }); });
        pb.forEach((p, j) => { const m = S.show >= 1 && used[j]; g += `<rect x="${xb(j) - 17}" y="${yb - 17}" width="34" height="32" rx="10" fill="${m ? '#E4F3EA' : '#FBE6E3'}" stroke="${m ? TEAL : SAFF}" stroke-width="2"/>` + svgText(xb(j), yb + 6, String(p), { size: 16 }); });
      }
      c.set('scene', g);
      c.dis('split:a', doneA); c.dis('split:b', doneB);
      const H = gcd(S.n.a, S.n.b), Lc = lcm(S.n.a, S.n.b);
      const common = (() => { const u = pb.slice(), o = []; pa.forEach((p) => { const j = u.indexOf(p); if (j >= 0) { o.push(p); u.splice(j, 1); } }); return o; })();
      const lcmList = (() => { const o = []; const ps = [...new Set(pa.concat(pb))].sort((x, y) => x - y); ps.forEach((p) => { const k = Math.max(pa.filter((x) => x === p).length, pb.filter((x) => x === p).length); for (let i = 0; i < k; i++) o.push(p); }); return o; })();
      let card = '';
      if (doneA) card += `${S.n.a} = ${pa.join(' × ')}<br>`;
      if (doneB) card += `${S.n.b} = ${pb.join(' × ')}<br>`;
      if (S.show >= 1) card += `<b>HCF</b> = ${common.length ? common.join(' × ') : '1'} = <b>${H}</b><br>`;
      if (S.show >= 2) card += `<b>LCM</b> = ${lcmList.join(' × ')} = <b>${Lc}</b><br>${esc(t(T2(`Check: HCF × LCM = ${H} × ${Lc} = ${H * Lc} = ${S.n.a} × ${S.n.b}`, `जाँचो: HCF × LCM = ${H} × ${Lc} = ${H * Lc} = ${S.n.a} × ${S.n.b}`)))}`;
      c.set('card', card || esc(t(T2('Each split uses the smallest prime that divides the number.', 'हर बार संख्या को उस सबसे छोटी अभाज्य संख्या से तोड़ो जिससे वह पूरी बँटे।'))));
    },
    act(c, key) {
      const S = c.st;
      if (key === 'reset') { S.lv = { a: [S.n.a], b: [S.n.b] }; S.show = 0; c.say(T2('Start again from the two numbers.', 'दोनों संख्याओं से फिर शुरू करो।')); return; }
      const doneA = isPrime(S.lv.a[S.lv.a.length - 1]), doneB = isPrime(S.lv.b[S.lv.b.length - 1]);
      if (key === 'split:a' || key === 'split:b') {
        const k = key.slice(6), L = S.lv[k], last = L[L.length - 1];
        if (isPrime(last)) return;
        const p = smallestPrime(last); L.splice(L.length - 1, 1, p, last / p);
        c.emit('split:' + k);
        if (isPrime(last / p)) { c.emit('factored:' + k); c.say(T2(`${S.n[k]} = ${primeList(S.n[k]).join(' × ')}. All the numbers at the ends are prime.`, `${S.n[k]} = ${primeList(S.n[k]).join(' × ')}। आख़िर की सारी संख्याएँ अभाज्य हैं।`)); }
        else c.say(T2(`${last} = ${p} × ${last / p}. ${last / p} can still be split.`, `${last} = ${p} × ${last / p}। ${last / p} को अभी और तोड़ सकते हैं।`));
        c.record(T2(`Split ${last} into ${p} × ${last / p}`, `${last} को ${p} × ${last / p} में तोड़ा`));
        return;
      }
      if (!doneA || !doneB) { c.say(T2('First split both numbers all the way into primes.', 'पहले दोनों संख्याओं को पूरा अभाज्य संख्याओं में तोड़ो।')); return; }
      const H = gcd(S.n.a, S.n.b), Lc = lcm(S.n.a, S.n.b);
      if (key === 'common') { S.show = Math.max(S.show, 1); c.emit('hcf:' + H); c.say(T2(`The primes in both lists multiply to ${H}: that is the HCF.`, `दोनों सूचियों के साझा अभाज्य का गुणा ${H} है: यही HCF है।`)); }
      if (key === 'lcm') { S.show = 2; c.emit('lcm:' + Lc); c.say(T2(`Take each prime as many times as it appears most: the LCM is ${Lc}.`, `हर अभाज्य को उतनी बार लो जितनी बार वह सबसे ज़्यादा आता है: LCM ${Lc} है।`)); }
    },
    input() {},
    keys(cfg) { const a = cfg.a || 24, b = cfg.b || 36; return { targets: ['split:a', 'split:b', 'common', 'lcm', 'reset'], events: ['split:a', 'split:b', 'factored:a', 'factored:b', 'hcf:' + gcd(a, b), 'lcm:' + lcm(a, b)] }; },
  };

  // ---------------------------------------------------------------- times: decimal products as areas
  const timesMode = {
    init(cfg) { const A = Math.round((cfg.a || 0.3) * 10), B = Math.round((cfg.b || 0.4) * 10), est = !!cfg.estimate, max = cfg.max || (est ? 8 : 1); return { A, B, est, max, live: est ? T2('Change the sides. The dashed box rounds each side to a whole number.', 'भुजाएँ बदलो। टूटी लाइन वाला बॉक्स हर भुजा को पूरी संख्या तक राउंड करता है।') : T2('Change the two sides. Count the small squares that are shaded twice.', 'दोनों भुजाएँ बदलो। दोनों रंगों से ढके छोटे वर्ग गिनो।') }; },
    view(c) {
      const t = c.t, S = c.st;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A rectangle on a grid', 'ग्रिड पर एक आयत')))}">${bg()}<g data-d="scene"></g></svg>`;
      const side = `${slider('slider:a', t(T2('Width', 'चौड़ाई')), 0.1, S.max, 0.1, S.A / 10)}${slider('slider:b', t(T2('Height', 'ऊँचाई')), 0.1, S.max, 0.1, S.B / 10)}<div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, m = S.max, side = S.est ? 330 : 320, u = side / m, x0 = 70, y0 = 60;
      let g = '';
      g += box(x0, y0, m * u, m * u, '#FFFFFF', INK, ' stroke-width="2"');
      if (!S.est) for (let i = 1; i < m * 10; i++) { const thick = i % 10 === 0; g += `<line x1="${fx(x0 + i * u / 10, 1)}" y1="${y0}" x2="${fx(x0 + i * u / 10, 1)}" y2="${y0 + m * u}" stroke="${thick ? INK : LINE}" stroke-width="${thick ? 2 : 1}"/><line x1="${x0}" y1="${fx(y0 + i * u / 10, 1)}" x2="${x0 + m * u}" y2="${fx(y0 + i * u / 10, 1)}" stroke="${thick ? INK : LINE}" stroke-width="${thick ? 2 : 1}"/>`; }
      else for (let i = 1; i < m; i++) g += `<line x1="${fx(x0 + i * u, 1)}" y1="${y0}" x2="${fx(x0 + i * u, 1)}" y2="${y0 + m * u}" stroke="${LINE}"/><line x1="${x0}" y1="${fx(y0 + i * u, 1)}" x2="${x0 + m * u}" y2="${fx(y0 + i * u, 1)}" stroke="${LINE}"/>`;
      const wa = S.A / 10 * u, hb = S.B / 10 * u;
      g += box(x0, y0, wa, m * u, 'rgba(3,105,161,.16)', 'none') + box(x0, y0, m * u, hb, 'rgba(232,112,42,.16)', 'none');
      g += box(x0, y0, wa, hb, 'rgba(109,40,217,.45)', PLUM, ' stroke-width="3"');
      if (S.est) { const ra = Math.max(1, Math.round(S.A / 10)), rb = Math.max(1, Math.round(S.B / 10)); g += box(x0, y0, Math.min(ra, m) * u, Math.min(rb, m) * u, 'none', TEAL, ` stroke-width="3" stroke-dasharray="8 6" class="${P}-dash"`); }
      g += svgText(x0 + wa / 2, y0 - 12, dec(S.A, 1), { size: 16, fill: SKY }) + svgText(x0 - 10, y0 + hb / 2 + 5, dec(S.B, 1), { size: 16, fill: SAFF, anchor: 'end' });
      g += svgText(x0 + m * u + 6, y0 + m * u + 22, S.est ? '' : t(T2('1 whole = 100 small squares', '1 पूरा = 100 छोटे वर्ग')), { size: 14, fill: '#475569', anchor: 'end' });
      const p = S.A * S.B; // hundredths
      g += tag(530, 120, S.est ? `${dec(S.A, 1)} × ${dec(S.B, 1)}` : t(T2(`${p} small squares`, `${p} छोटे वर्ग`)), { bg: 'rgba(109,40,217,.92)', size: 15 });
      g += tag(530, 170, `= ${dec(p, 2)}`, { bg: 'rgba(109,40,217,.92)', size: 17 });
      if (S.est) { const ra = Math.max(1, Math.round(S.A / 10)), rb = Math.max(1, Math.round(S.B / 10)); g += tag(530, 240, t(T2(`estimate ${ra} × ${rb} = ${ra * rb}`, `अनुमान ${ra} × ${rb} = ${ra * rb}`)), { bg: 'rgba(15,118,110,.95)', size: 15 }); }
      c.set('scene', g);
      c.sync('slider:a', S.A / 10); c.sync('slider:b', S.B / 10);
      c.out('slider:a', dec(S.A, 1)); c.out('slider:b', dec(S.B, 1));
      const places = (n) => (n % 10 ? 1 : 0);
      const pl = places(S.A) + places(S.B);
      const wa2 = S.A % 10 ? S.A : S.A / 10, wb2 = S.B % 10 ? S.B : S.B / 10;
      c.set('card', S.est
        ? esc(t(T2(`Round each side to the nearest whole number and multiply: about ${Math.max(1, Math.round(S.A / 10)) * Math.max(1, Math.round(S.B / 10))}. The exact area is ${dec(p, 2)}, close to the estimate.`, `हर भुजा को पास की पूरी संख्या तक राउंड करके गुणा करो: लगभग ${Math.max(1, Math.round(S.A / 10)) * Math.max(1, Math.round(S.B / 10))}। असली क्षेत्रफल ${dec(p, 2)} है, अनुमान के पास।`)))
        : esc(t(T2(`${S.A} tenths × ${S.B} tenths = ${p} hundredths = ${dec(p, 2)}. Without the points: ${wa2} × ${wb2} = ${wa2 * wb2}; the answer has ${pl} decimal place${pl === 1 ? '' : 's'}, as many as the two numbers together.`, `${S.A} दशांश × ${S.B} दशांश = ${p} शतांश = ${dec(p, 2)}। दशमलव हटाकर: ${wa2} × ${wb2} = ${wa2 * wb2}; उत्तर में ${pl} दशमलव स्थान हैं, जितने दोनों संख्याओं में मिलाकर।`))));
    },
    act() {},
    input(c, key, v) {
      const S = c.st, n = Math.max(1, Math.min(S.max * 10, Math.round(v * 10)));
      if (key === 'slider:a') { S.A = n; c.emit('set:a:' + dec(n, 1)); }
      if (key === 'slider:b') { S.B = n; c.emit('set:b:' + dec(n, 1)); }
      c.emit('area:' + dec(S.A * S.B, 2));
      c.say(T2(`${dec(S.A, 1)} × ${dec(S.B, 1)} = ${dec(S.A * S.B, 2)}`, `${dec(S.A, 1)} × ${dec(S.B, 1)} = ${dec(S.A * S.B, 2)}`));
      c.record(T2(`Rectangle ${dec(S.A, 1)} by ${dec(S.B, 1)}`, `आयत ${dec(S.A, 1)} × ${dec(S.B, 1)}`));
    },
    keys() { return { targets: ['slider:a', 'slider:b'], events: ['set:a:*', 'set:b:*', 'area:*'] }; },
  };

  const IMPL = { tiles: tilesMode, bricks: bricksMode, primes: primesMode, times: timesMode };
  const KEYSBY = { tiles: ['mode', 'w', 'h', 'sizes'], bricks: ['mode', 'a', 'b'], primes: ['mode', 'a', 'b'], times: ['mode', 'a', 'b', 'max', 'estimate'] };
  NCA_T.register({
    id: TID,
    css: BASE_CSS,
    validate(c) {
      if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
      if (!MODES.includes(c.mode)) return ['mode: one of ' + MODES.join(', ')];
      const e = checkKeys(c, KEYSBY[c.mode]);
      const wh = (k, lo, hi) => { if (c[k] != null && !(isInt(c[k]) && c[k] >= lo && c[k] <= hi)) e.push(`${k}: a whole number from ${lo} to ${hi}`); };
      if (c.mode === 'tiles') {
        wh('w', 2, 24); wh('h', 2, 24);
        const m = Math.min(c.w || 18, c.h || 12);
        if (c.sizes != null) { if (!Array.isArray(c.sizes) || c.sizes.length < 2 || c.sizes.length > 8 || !c.sizes.every((k) => isInt(k) && k >= 1 && k <= m)) e.push(`sizes: 2 to 8 whole numbers from 1 to ${m}`); else if (new Set(c.sizes).size !== c.sizes.length) e.push('sizes: each once'); else if (!c.sizes.includes(gcd(c.w || 18, c.h || 12))) e.push('sizes: must include the HCF so the biggest tile can be found'); }
      }
      if (c.mode === 'bricks') { wh('a', 1, 12); wh('b', 1, 12); const a = c.a || 4, b = c.b || 6; if (lcm(a, b) / a > 8 || lcm(a, b) / b > 8) e.push('bricks: the LCM must be reachable with at most 8 bricks each way'); }
      if (c.mode === 'primes') { wh('a', 4, 500); wh('b', 4, 500); ['a', 'b'].forEach((k) => { if (c[k] != null && isPrime(c[k])) e.push(`${k}: pick a number that is not prime, so there is something to split`); if (c[k] != null && primeList(c[k]).length > 6) e.push(`${k}: at most 6 prime factors, so the tree fits`); }); }
      if (c.mode === 'times') {
        const max = c.max != null ? c.max : (c.estimate ? 8 : 1);
        if (c.estimate != null && typeof c.estimate !== 'boolean') e.push('estimate: true or false');
        if (c.estimate ? !(isInt(max) && max >= 3 && max <= 10) : !(max === 1 || max === 2)) e.push(c.estimate ? 'max: a whole number from 3 to 10 when estimate is on' : 'max: 1 or 2 (the grid shows hundredths)');
        ['a', 'b'].forEach((k) => { if (c[k] != null && !(typeof c[k] === 'number' && Math.abs(c[k] * 10 - Math.round(c[k] * 10)) < 1e-9 && c[k] >= 0.1 && c[k] <= max)) e.push(`${k}: a number of tenths from 0.1 to ${max}`); });
      }
      return e;
    },
    keys(c) { const M = IMPL[c && c.mode]; return M ? M.keys(c) : { targets: [], events: [] }; },
    demo: { mode: 'tiles', w: 18, h: 12 },
    modes: MODES,
    mount(root, config, api) { return mountKit(root, config, api, IMPL); },
  });
})();
