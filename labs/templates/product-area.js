// Template: Product area (Class 7 Ganita Prakash I: quick products, the distributive property, odd and even,
// multiplying and dividing fractions). Every number shown is worked out from whole numbers in the template:
//   split   : a × b drawn as a rectangle. A slider cuts the long side into two parts; the two smaller rectangles
//             give a × c + a × (b − c), always the same total. "Round up" shows a × b as a bigger rectangle minus a strip.
//   tenfold : a × 5, a × 25, a × 125 found from a × 10, a × 100, a × 1000: the long bar is cut into 2, 4 or 8 equal parts.
//   pairs   : two numbers drawn as dots in pairs. Join them: the leftover dots of two odd numbers pair up, so the sum is even.
//   of      : a fraction of a fraction on a unit square: columns for the first fraction, rows for the second; the
//             overlap is the product, counted in small pieces.
//   groups  : n copies of a fraction laid end to end on a number line (whole number × fraction).
//   fit     : how many copies of a fraction fit into an amount (division by a fraction), with any part left over.
// Config: { mode: 'split', items: [{ a, b }] } | { mode: 'tenfold', items: [{ a, b: 5|25|50|125|250 }] } | { mode: 'pairs', a?, b? }
//       | { mode: 'of', items: [[f, g]] } | { mode: 'groups', f, n?, max? } | { mode: 'fit', total, parts: [f] }
(function () {
  'use strict';
  const P = 'gd', TID = 'product-area';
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

  // ================================================================= Product area (Class 7 Ganita Prakash I)
  const MODES = ['split', 'tenfold', 'pairs', 'of', 'groups', 'fit'];
  const VB = 'viewBox="0 0 640 400"';
  const INK = '#0F172A';
  const PAPER = `<defs><pattern id="${P}-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#E7E2D3" stroke-width="1"/></pattern><pattern id="${P}-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#FEE2E2"/><path d="M0 0V8" stroke="#DC2626" stroke-width="3"/></pattern></defs><rect width="640" height="400" fill="#FFFDF7"/><rect width="640" height="400" fill="url(#${P}-grid)"/>`;
  const tag = (x, y, str, o) => { o = o || {}; const sz = o.size || 14, w = String(str).length * sz * 0.62 + 22, h = sz + 12; return `<g aria-hidden="true"><rect x="${x - w / 2}" y="${y - h + 5}" width="${w}" height="${h}" rx="${h / 2}" fill="${o.bg || 'rgba(15,23,42,.72)'}"/>${svgText(x, y, str, { size: sz, fill: o.fill || '#fff' })}</g>`; };
  const ind = (n) => { const s = String(n); if (s.length <= 4) return s; const last = s.slice(-3); let rest = s.slice(0, -3); const parts = []; while (rest.length > 2) { parts.unshift(rest.slice(-2)); rest = rest.slice(0, -2); } if (rest) parts.unshift(rest); return parts.join(',') + ',' + last; };
  // ---------------------------------------------------------------- fractions (whole numbers only)
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a || 1; };
  const red = (n, d) => { const g = gcd(n, d); return { n: n / g, d: d / g }; };
  const pf = (s) => { const m = String(s == null ? '' : s).trim().match(/^(\d+)(?:\/(\d+))?$/); if (!m) return null; const d = m[2] ? +m[2] : 1; return d ? { n: +m[1], d } : null; };
  const ft = (f) => (f.d === 1 ? String(f.n) : f.n + '/' + f.d);
  const mixed = (f) => { const w = Math.floor(f.n / f.d), r = f.n % f.d; return r === 0 ? String(w) : w ? `${w} ${r}/${f.d}` : `${r}/${f.d}`; };
  const val = (f) => f.n / f.d;
  // a number line from x0 to x1 for [0, max], ticks every 1/den
  function nline(x0, x1, y, max, den) {
    const X = (v) => x0 + (x1 - x0) * v / max; let g = `<path d="M${x0 - 8} ${y}H${x1 + 8}" stroke="#334155" stroke-width="2.5"/>`;
    const n = max * den;
    if (n <= 60) for (let i = 0; i <= n; i++) if (i % den) g += `<path d="M${X(i / den)} ${y - 6}v12" stroke="#94A3B8" stroke-width="1.5"/>`;
    for (let w = 0; w <= max; w++) g += `<path d="M${X(w)} ${y - 11}v22" stroke="#334155" stroke-width="2.5"/>` + svgText(X(w), y + 30, String(w), { size: 16, fill: INK });
    return { g, X };
  }

  // ---------------------------------------------------------------- split: a × b as a rectangle cut in two
  const splitMode = {
    init(cfg) { const s = { items: cfg.items, i: 0, over: false, live: T2('Move the cut. The two rectangles always add up to the whole.', 'कट खिसकाओ। दोनों आयत मिलकर हमेशा पूरा बनाते हैं।') }; this.load(s); return s; },
    load(S) { const it = S.items[S.i]; S.c = Math.max(1, Math.floor(it.b * 0.4)); S.over = false; },
    up(b) { const r = Math.ceil(b / 10) * 10; return r - b >= 1 && r - b <= 3 ? r : null; },
    view(c) {
      const t = c.t, S = c.st, it = S.items[S.i];
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A rectangle cut into two parts', 'दो हिस्सों में कटा आयत')))}">${PAPER}<g data-d="scene"></g></svg>`;
      const side = `${S.items.length > 1 ? `<p class="${P}-h">${esc(t(T2('Products', 'गुणनफल')))}</p><div class="${P}-row">${S.items.map((x, i) => chip('item:' + (i + 1), x.a + ' × ' + x.b, i === S.i)).join('')}</div>` : ''}
        ${slider('slider:cut', t(T2('Cut the long side', 'लंबी भुजा काटो')), 1, it.b - 1, 1, S.c)}
        <div class="${P}-row">${btn('over', t(T2('Round up and take away', 'पूरा करो और घटाओ')), { cls: 'alt', dis: !this.up(it.b) })}</div>
        <div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, it = S.items[S.i], a = it.a, b = it.b, X0 = 80, Y0 = 92, H = 150;
      let g = '';
      const r = this.up(b);
      if (S.over && r) {
        const W = 430, wb = W * b / r;
        g += `<rect x="${X0}" y="${Y0}" width="${wb}" height="${H}" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2.5"/><rect x="${X0 + wb}" y="${Y0}" width="${W - wb}" height="${H}" fill="url(#${P}-hatch)" stroke="#DC2626" stroke-width="2.5"/>`;
        g += svgText(X0 + W / 2, Y0 - 14, `${r}`, { size: 15, fill: INK }) + `<path d="M${X0} ${Y0 - 8}H${X0 + W}" stroke="#334155" stroke-width="1.5"/>`;
        g += svgText(X0 + wb / 2, Y0 + H / 2 + 6, `${a} × ${b}`, { size: 20, fill: '#1E3A8A' });
        g += svgText(X0 + W + 46, Y0 + H / 2 - 4, `${a} × ${r - b}`, { size: 14, fill: '#B91C1C' }) + svgText(X0 + W + 46, Y0 + H / 2 + 14, t(T2('take away', 'घटाओ')), { size: 12, fill: '#B91C1C' });
        g += svgText(X0 - 22, Y0 + H / 2 + 6, String(a), { size: 18, fill: INK });
        g += tag(320, 300, `${a} × ${b} = ${a} × ${r} − ${a} × ${r - b} = ${ind(a * r)} − ${a * (r - b)} = ${ind(a * b)}`, { bg: '#1E3A8A', size: 16 });
      } else {
        const W = 480, cx = X0 + W * S.c / b;
        if (a <= 12) for (let k = 1; k < a; k++) g += `<path d="M${X0} ${Y0 + H * k / a}H${X0 + W}" stroke="#94A3B8" stroke-dasharray="3 5"/>`;
        g += `<rect x="${X0}" y="${Y0}" width="${cx - X0}" height="${H}" fill="#DBEAFE" fill-opacity=".85" stroke="#1D4ED8" stroke-width="2.5"/><rect x="${cx}" y="${Y0}" width="${X0 + W - cx}" height="${H}" fill="#FCE7F3" fill-opacity=".85" stroke="#BE185D" stroke-width="2.5"/>`;
        g += `<path d="M${cx} ${Y0 - 18}V${Y0 + H + 18}" stroke="#F59E0B" stroke-width="4" stroke-dasharray="8 6"/>`;
        const lab = (x0, x1, n, col) => { const m = (x0 + x1) / 2, wide = x1 - x0 > 78; return svgText(m, Y0 - 14, String(n), { size: 15, fill: INK }) + (wide ? svgText(m, Y0 + H / 2 - 4, `${a} × ${n}`, { size: 18, fill: col }) + svgText(m, Y0 + H / 2 + 20, '= ' + ind(a * n), { size: 16, fill: col }) : svgText(m, Y0 + H + 22, ind(a * n), { size: 13, fill: col })); };
        g += lab(X0, cx, S.c, '#1E3A8A') + lab(cx, X0 + W, b - S.c, '#9D174D');
        g += svgText(X0 - 22, Y0 + H / 2 + 6, String(a), { size: 18, fill: INK });
        g += tag(320, 300, `${a} × ${b} = ${a} × ${S.c} + ${a} × ${b - S.c} = ${ind(a * S.c)} + ${ind(a * (b - S.c))} = ${ind(a * b)}`, { bg: '#334155', size: 16 });
      }
      g += svgText(320, 40, `${a} × ${b}`, { size: 26, fill: INK, w: 800 });
      c.set('scene', g);
      c.sync('slider:cut', S.c); c.out('slider:cut', S.c + ' + ' + (b - S.c));
      S.items.forEach((x, i) => c.press('item:' + (i + 1), i === S.i)); c.press('over', S.over);
      const easy = S.c % 10 === 0 || (b - S.c) % 10 === 0;
      c.set('card', S.over ? esc(t(T2(`${b} is ${r} − ${r - b}. Multiply ${r} by ${a}, then take away ${a} × ${r - b}.`, `${b} = ${r} − ${r - b}। ${r} को ${a} से गुणा करो, फिर ${a} × ${r - b} घटाओ।`))) : esc(t(easy ? T2('One part is a round number, so both products are easy.', 'एक हिस्सा पूरी दहाई वाली संख्या है, इसलिए दोनों गुणा आसान हैं।') : T2('Every cut gives the same total. Look for a cut that makes the products easy.', 'हर कट से कुल वही आता है। ऐसा कट ढूँढो जिससे गुणा आसान हों।'))));
    },
    act(c, key) {
      const S = c.st, it = S.items[S.i];
      if (key.startsWith('item:')) { S.i = +key.slice(5) - 1; this.load(S); c.emit(key); c.redraw(); return; }
      if (key === 'over' && this.up(it.b)) { S.over = !S.over; if (S.over) { const r = this.up(it.b); c.emit('over'); c.emit('total:' + it.a * it.b); c.record(T2(`Wrote ${it.b} as ${r} − ${r - it.b}`, `${it.b} को ${r} − ${r - it.b} लिखा`)); c.say(T2(`${it.a} × ${r} = ${it.a * r}. Take away the strip ${it.a} × ${r - it.b} = ${it.a * (r - it.b)}.`, `${it.a} × ${r} = ${it.a * r}। पट्टी ${it.a} × ${r - it.b} = ${it.a * (r - it.b)} घटाओ।`)); } }
    },
    input(c, key, v) {
      const S = c.st, it = S.items[S.i]; S.c = Math.round(v); S.over = false;
      c.emit('moved'); c.emit('cut:' + S.c); c.emit('total:' + it.a * it.b);
      if (S.c % 10 === 0 || (it.b - S.c) % 10 === 0) c.emit('round');
      c.say(T2(`${it.a} × ${S.c} + ${it.a} × ${it.b - S.c} = ${it.a * S.c} + ${it.a * (it.b - S.c)} = ${it.a * it.b}`, `${it.a} × ${S.c} + ${it.a} × ${it.b - S.c} = ${it.a * S.c} + ${it.a * (it.b - S.c)} = ${it.a * it.b}`));
    },
    keys(cfg) { const its = cfg.items || []; return { targets: ['slider:cut', 'over'].concat(its.map((x, i) => 'item:' + (i + 1))), events: ['moved', 'round', 'over', 'cut:*', 'total:*'].concat(its.map((x, i) => 'item:' + (i + 1))) }; },
  };

  // ---------------------------------------------------------------- tenfold: × 5 from × 10 and halving
  const TEN = { 5: 10, 25: 100, 50: 100, 125: 1000, 250: 1000 };
  const tenMode = {
    init(cfg) { return { items: cfg.items, i: 0, grown: false, n: 1, live: T2('First multiply by the round number, then cut the bar into equal parts.', 'पहले पूरी संख्या से गुणा करो, फिर पट्टी को बराबर हिस्सों में काटो।') }; },
    view(c) {
      const t = c.t, S = c.st;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A long bar cut into equal parts', 'बराबर हिस्सों में कटी लंबी पट्टी')))}">${PAPER}<g data-d="scene"></g></svg>`;
      const side = `${S.items.length > 1 ? `<p class="${P}-h">${esc(t(T2('Products', 'गुणनफल')))}</p><div class="${P}-row">${S.items.map((x, i) => chip('item:' + (i + 1), x.a + ' × ' + x.b, i === S.i)).join('')}</div>` : ''}
        <div class="${P}-row" data-d="grow"></div>
        ${slider('slider:parts', t(T2('Equal parts', 'बराबर हिस्से')), 1, 8, 1, S.n)}
        <div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, it = S.items[S.i], Pw = TEN[it.b], k = Pw / it.b, big = it.a * Pw, X0 = 60, W = 520, Y = 170, H = 70;
      let g = svgText(320, 52, `${it.a} × ${it.b} = ?`, { size: 28, fill: INK, w: 800 });
      g += svgText(320, 84, t(T2(`${it.b} is ${Pw} ÷ ${k}`, `${it.b} = ${Pw} ÷ ${k}`)), { size: 16, fill: '#64748B' });
      if (!S.grown) {
        g += `<rect x="${X0}" y="${Y}" width="${W}" height="${H}" rx="8" fill="none" stroke="#94A3B8" stroke-width="2" stroke-dasharray="8 6"/>` + svgText(320, Y + 44, t(T2(`Make the bar ${it.a} × ${Pw} first`, `पहले पट्टी ${it.a} × ${Pw} बनाओ`)), { size: 17, fill: '#64748B' });
      } else {
        g += `<rect x="${X0}" y="${Y}" width="${W}" height="${H}" rx="8" fill="#FDE68A" stroke="#B45309" stroke-width="2.5"/>`;
        const pw = W / S.n, hitK = S.n === k;
        for (let j = 0; j < S.n; j++) {
          if (j === 0 && hitK) g += `<rect x="${X0}" y="${Y}" width="${pw}" height="${H}" rx="8" fill="#34D399" stroke="#047857" stroke-width="3"/>`;
          if (j) g += `<path d="M${X0 + j * pw} ${Y - 8}V${Y + H + 8}" stroke="#7C2D12" stroke-width="3"/>`;
          const v = big / S.n, txt = Number.isInteger(v) ? ind(v) : `${ind(big)} ÷ ${S.n}`;
          if (pw > 56) g += svgText(X0 + j * pw + pw / 2, Y + H / 2 + 6, txt, { size: pw > 120 ? 18 : 13, fill: INK });
        }
        g += svgText(320, Y - 18, `${it.a} × ${Pw} = ${ind(big)}`, { size: 18, fill: '#92400E' });
        if (hitK) g += tag(320, 310, `${it.a} × ${it.b} = ${ind(big)} ÷ ${k} = ${ind(big / k)}`, { bg: '#047857', size: 18 });
        else g += svgText(320, 310, t(T2(`${S.n} equal part${S.n > 1 ? 's' : ''}. Which number of parts gives ${it.a} × ${it.b}?`, `${S.n} बराबर हिस्से। कितने हिस्सों से ${it.a} × ${it.b} मिलेगा?`)), { size: 15, fill: '#475569' });
      }
      c.set('scene', g);
      c.set('grow', btn('grow', t(T2(`Multiply by ${Pw}`, `${Pw} से गुणा करो`)), { cls: 'warm', pressed: S.grown }));
      c.sync('slider:parts', S.n); c.out('slider:parts', String(S.n));
      S.items.forEach((x, i) => c.press('item:' + (i + 1), i === S.i));
      c.set('card', esc(t(T2(`Multiplying by ${it.b} is the same as multiplying by ${Pw} and dividing by ${k}, because ${k} × ${it.b} = ${Pw}.`, `${it.b} से गुणा करना, ${Pw} से गुणा करके ${k} से भाग देने जैसा है, क्योंकि ${k} × ${it.b} = ${Pw}।`))));
    },
    fire(c) { const S = c.st, it = S.items[S.i], k = TEN[it.b] / it.b; if (!S.grown) return; c.emit('parts:' + S.n); if (S.n === k) { c.emit('match'); c.emit('value:' + it.a * it.b); c.say(T2(`Each of the ${k} parts is ${it.a} × ${it.b} = ${it.a * it.b}.`, `${k} हिस्सों में हर एक ${it.a} × ${it.b} = ${it.a * it.b} है।`)); } },
    act(c, key) {
      const S = c.st, it = S.items[S.i];
      if (key.startsWith('item:')) { S.i = +key.slice(5) - 1; S.grown = false; S.n = 1; c.emit(key); c.redraw(); return; }
      if (key === 'grow') { S.grown = true; c.emit('grown'); c.record(T2(`Made ${it.a} × ${TEN[it.b]}`, `${it.a} × ${TEN[it.b]} बनाया`)); c.say(T2(`${it.a} × ${TEN[it.b]} = ${it.a * TEN[it.b]}: just put zeros after ${it.a}.`, `${it.a} × ${TEN[it.b]} = ${it.a * TEN[it.b]}: बस ${it.a} के बाद शून्य लगाओ।`)); this.fire(c); }
    },
    input(c, key, v) { const S = c.st; S.n = Math.round(v); c.emit('moved'); if (!S.grown) { c.say(T2('Multiply first, then cut.', 'पहले गुणा करो, फिर काटो।')); return; } this.fire(c); },
    keys(cfg) { const its = cfg.items || []; return { targets: ['grow', 'slider:parts'].concat(its.map((x, i) => 'item:' + (i + 1))), events: ['grown', 'moved', 'match', 'parts:*', 'value:*'].concat(its.map((x, i) => 'item:' + (i + 1))) }; },
  };

  // ---------------------------------------------------------------- pairs: odd and even with dots
  const dotAt = (i, x0, y0) => [x0 + Math.floor(i / 2) * 34, y0 + (i % 2) * 34];
  const pairsMode = {
    init(cfg) { return { a: cfg.a || 3, b: cfg.b || 5, joined: false, k: 0, to: 0, seen: {}, live: T2('Each number is drawn as dots in pairs. Join the two groups and see what happens to the leftover dots.', 'हर संख्या जोड़ियों में बिंदुओं से बनी है। दोनों समूह जोड़ो और देखो बचे बिंदुओं का क्या होता है।') }; },
    view(c) {
      const t = c.t, S = c.st;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('Two numbers drawn as dots in pairs', 'जोड़ियों में बिंदुओं से बनी दो संख्याएँ')))}">${PAPER}<g data-d="scene"></g></svg>`;
      const side = `${slider('slider:a', t(T2('First number', 'पहली संख्या')), 1, 15, 1, S.a)}${slider('slider:b', t(T2('Second number', 'दूसरी संख्या')), 1, 15, 1, S.b)}
        <div class="${P}-row">${btn('join', t(T2('Join the groups', 'समूह जोड़ो')), { cls: 'warm' })}</div>
        <div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    kind(S) { const o = (S.a % 2) + (S.b % 2); return o === 2 ? 'oo' : o === 1 ? 'eo' : 'ee'; },
    refresh(c) {
      const S = c.st, t = c.t, k = S.k, n = S.a + S.b;
      let g = '';
      const XA = 96, YA = 100, YB = 226;
      const lab = (y, s, col) => svgText(40, y + 20, s, { size: 18, fill: col, w: 800 });
      g += lab(YA, String(S.a), '#1D4ED8');
      g += k < 0.98 ? lab(YB, String(S.b), '#BE185D') : '';
       const dot = (x, y, col, lone) => `<circle cx="${x}" cy="${y}" r="13" fill="${col}"/>${lone ? `<circle cx="${x}" cy="${y}" r="18" fill="none" stroke="#DC2626" stroke-width="3" stroke-dasharray="4 3"/>` : ''}`;
      for (let i = 0; i < S.a; i++) { const [x, y] = dotAt(i, XA, YA); const lone = (k < 0.5 ? S.a % 2 && i === S.a - 1 : n % 2 && i === n - 1); g += dot(x, y, '#2563EB', lone); }
      for (let j = 0; j < S.b; j++) {
        const [x1, y1] = dotAt(j, XA, YB), [x2, y2] = dotAt(S.a + j, XA, YA), x = x1 + (x2 - x1) * k, y = y1 + (y2 - y1) * k;
        const lone = k < 0.5 ? S.b % 2 && j === S.b - 1 : n % 2 && S.a + j === n - 1;
        g += dot(x, y, '#DB2777', lone);
      }
      if (k < 0.5) {
        const pa = Math.floor(S.a / 2), pb = Math.floor(S.b / 2);
        g += svgText(600, YA + 20, t(S.a % 2 ? T2('odd', 'विषम') : T2('even', 'सम')), { size: 15, fill: S.a % 2 ? '#B91C1C' : '#047857', anchor: 'end' });
        g += svgText(600, YB + 20, t(S.b % 2 ? T2('odd', 'विषम') : T2('even', 'सम')), { size: 15, fill: S.b % 2 ? '#B91C1C' : '#047857', anchor: 'end' });
        g += svgText(320, 360, t(T2(`${pa} pair${pa === 1 ? '' : 's'}${S.a % 2 ? ' and 1 left over' : ''}, and ${pb} pair${pb === 1 ? '' : 's'}${S.b % 2 ? ' and 1 left over' : ''}`, `${pa} जोड़ी${S.a % 2 ? ' और 1 बचा' : ''}, और ${pb} जोड़ी${S.b % 2 ? ' और 1 बचा' : ''}`)), { size: 15, fill: '#475569' });
      } else {
        const ev = n % 2 === 0;
        g += tag(320, 330, t(T2(`${S.a} + ${S.b} = ${n}: ${ev ? 'every dot has a partner, so it is even' : 'one dot has no partner, so it is odd'}`, `${S.a} + ${S.b} = ${n}: ${ev ? 'हर बिंदु की जोड़ी है, इसलिए सम' : 'एक बिंदु अकेला है, इसलिए विषम'}`)), { bg: ev ? '#047857' : '#B91C1C', size: 15 });
      }
      c.set('scene', g);
      c.sync('slider:a', S.a); c.out('slider:a', String(S.a)); c.sync('slider:b', S.b); c.out('slider:b', String(S.b));
      c.press('join', S.joined);
      const W = { oo: T2('odd + odd', 'विषम + विषम'), ee: T2('even + even', 'सम + सम'), eo: T2('even + odd', 'सम + विषम') };
      const rows = Object.keys(W).filter((x) => S.seen[x]).map((x) => `${esc(t(W[x]))}: ${[...S.seen[x]].slice(-4).join(', ')} → <b>${esc(t(x === 'eo' ? T2('odd', 'विषम') : T2('even', 'सम')))}</b>`);
      c.set('card', rows.length ? rows.join('<br>') : esc(t(T2('A number is even when its dots make pairs with none left over.', 'कोई संख्या सम है जब उसके बिंदु बिना कोई बचे जोड़ियाँ बना लें।'))));
    },
    tick(c, dt) { const S = c.st; S.k += (S.to - S.k) * Math.min(1, dt * (c.reduced() ? 60 : 4)); if (Math.abs(S.to - S.k) < 0.002) S.k = S.to; },
    fire(c) {
      const S = c.st, n = S.a + S.b, kd = this.kind(S);
      (S.seen[kd] = S.seen[kd] || new Set()).add(`${S.a} + ${S.b} = ${n}`);
      c.emit('sum:' + n); c.emit(n % 2 ? 'odd' : 'even'); c.emit('kind:' + kd);
      if (S.seen[kd].size >= 3) c.emit('always:' + kd);
    },
    act(c, key) { const S = c.st; if (key === 'join') { S.joined = !S.joined; S.to = S.joined ? 1 : 0; if (S.joined) { c.emit('joined'); this.fire(c); c.record(T2(`Joined ${S.a} and ${S.b}`, `${S.a} और ${S.b} जोड़े`)); c.say((S.a % 2) && (S.b % 2) ? T2('The two leftover dots pair up with each other.', 'दोनों बचे बिंदु आपस में जोड़ी बना लेते हैं।') : T2('Watch the leftover dots.', 'बचे बिंदुओं को देखो।')); } } },
    input(c, key, v) { const S = c.st; if (key === 'slider:a') S.a = Math.round(v); else S.b = Math.round(v); c.emit('moved'); if (S.joined) this.fire(c); },
    keys() { return { targets: ['slider:a', 'slider:b', 'join'], events: ['moved', 'joined', 'even', 'odd', 'sum:*', 'kind:oo', 'kind:ee', 'kind:eo', 'always:oo', 'always:ee', 'always:eo'] }; },
  };

  // ---------------------------------------------------------------- of: a fraction of a fraction on a square
  const ofMode = {
    init(cfg) { return { items: cfg.items.map((p) => [pf(p[0]), pf(p[1])]), i: 0, stage: 0, live: T2('Shade the second fraction as columns first, then take the first fraction of it as rows.', 'पहले दूसरी भिन्न को खड़ी पट्टियों में रंगो, फिर उसकी पहली भिन्न आड़ी पट्टियों में लो।') }; },
    view(c) {
      const t = c.t, S = c.st;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A unit square shaded in columns and rows', 'खड़ी और आड़ी पट्टियों में रंगा इकाई वर्ग')))}">${PAPER}<g data-d="scene"></g></svg>`;
      const side = `${S.items.length > 1 ? `<p class="${P}-h">${esc(t(T2('Pick a product', 'एक गुणा चुनो')))}</p><div class="${P}-row">${S.items.map((p, i) => chip('item:' + (i + 1), `${ft(p[0])} × ${ft(p[1])}`, i === S.i)).join('')}</div>` : ''}
        <div class="${P}-row" data-d="btns"></div>
        <div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, [f, g2] = S.items[S.i], X0 = 50, Y0 = 70, SZ = 270;
      let g = `<rect x="${X0}" y="${Y0}" width="${SZ}" height="${SZ}" fill="#fff" stroke="${INK}" stroke-width="3"/>`;
      const cw = SZ / g2.d, rh = SZ / f.d;
      if (S.stage >= 1) { g += `<rect x="${X0}" y="${Y0}" width="${cw * g2.n}" height="${SZ}" fill="#93C5FD" fill-opacity=".75"/>`; for (let i = 1; i < g2.d; i++) g += `<path d="M${X0 + i * cw} ${Y0}V${Y0 + SZ}" stroke="#1E40AF" stroke-width="1.5"/>`; }
      if (S.stage >= 2) { g += `<rect x="${X0}" y="${Y0}" width="${cw * g2.n}" height="${rh * f.n}" fill="#FB923C" fill-opacity=".9"/>`; for (let i = 1; i < f.d; i++) g += `<path d="M${X0} ${Y0 + i * rh}H${X0 + SZ}" stroke="#9A3412" stroke-width="1.5" stroke-dasharray="${S.stage >= 2 ? '0' : '4 4'}"/>`; }
      if (S.stage >= 3) { let q = 0; for (let r = 0; r < f.n; r++) for (let k = 0; k < g2.n; k++) { q++; if (cw > 22 && rh > 20) g += svgText(X0 + k * cw + cw / 2, Y0 + r * rh + rh / 2 + 5, String(q), { size: 13, fill: '#431407' }); } }
      g += `<rect x="${X0}" y="${Y0}" width="${SZ}" height="${SZ}" fill="none" stroke="${INK}" stroke-width="3"/>` + svgText(X0 + SZ / 2, Y0 - 14, t(T2('1 whole', '1 पूरा')), { size: 14, fill: '#475569' });
      const L = [];
      L.push([t(T2('Find', 'निकालो')) + ` ${ft(f)} × ${ft(g2)}`, INK, 20]);
      if (S.stage >= 1) L.push([t(T2(`Blue: ${ft(g2)} of the square`, `नीला: वर्ग का ${ft(g2)}`)), '#1D4ED8', 16]);
      if (S.stage >= 2) L.push([t(T2(`Orange: ${ft(f)} of the blue part`, `नारंगी: नीले हिस्से का ${ft(f)}`)), '#C2410C', 16]);
      if (S.stage >= 3) {
        const pn = f.n * g2.n, pd = f.d * g2.d, r = red(pn, pd);
        L.push([t(T2(`${pn} orange pieces out of ${pd}`, `${pd} में से ${pn} नारंगी टुकड़े`)), INK, 16]);
        L.push([`${ft(f)} × ${ft(g2)} = (${f.n} × ${g2.n})/(${f.d} × ${g2.d}) = ${pn}/${pd}`, '#047857', 14]);
        if (r.d !== pd) L.push([t(T2(`= ${ft(r)} in lowest terms`, `= ${ft(r)} सबसे छोटे रूप में`)), '#047857', 16]);
        L.push([t(val(f) < 1 ? T2(`The answer is less than ${ft(g2)}`, `उत्तर ${ft(g2)} से कम है`) : T2('Taking all of it keeps it the same', 'पूरा लेने पर वही रहता है')), '#64748B', 14]);
      }
      L.forEach((l, i) => { g += svgText(342, 100 + i * 36, l[0], { size: l[2], fill: l[1], anchor: 'start' }); });
      c.set('scene', g);
      c.set('btns', btn('cols', t(T2(`Shade ${ft(g2)}`, `${ft(g2)} रंगो`)), { pressed: S.stage >= 1 }) + btn('rows', t(T2(`Take ${ft(f)} of it`, `उसका ${ft(f)} लो`)), { pressed: S.stage >= 2 }) + btn('count', t(T2('Count the pieces', 'टुकड़े गिनो')), { cls: 'warm', pressed: S.stage >= 3 }));
      S.items.forEach((p, i) => c.press('item:' + (i + 1), i === S.i));
      c.set('card', esc(t(T2('"Of" means multiply. The rows cut each column into equal pieces, so the whole square has (bottom × bottom) pieces and the overlap has (top × top).', '"का" मतलब गुणा। आड़ी पट्टियाँ हर खड़ी पट्टी को बराबर टुकड़ों में काटती हैं, इसलिए पूरे वर्ग में (हर × हर) टुकड़े हैं और नारंगी में (अंश × अंश)।'))));
    },
    act(c, key) {
      const S = c.st, [f, g2] = S.items[S.i];
      if (key.startsWith('item:')) { S.i = +key.slice(5) - 1; S.stage = 0; c.emit(key); c.redraw(); return; }
      if (key === 'cols') { S.stage = Math.max(S.stage, 1); c.emit('cols'); c.say(T2(`The square is cut into ${g2.d} columns and ${g2.n} are blue: ${ft(g2)}.`, `वर्ग ${g2.d} खड़ी पट्टियों में कटा और ${g2.n} नीली हैं: ${ft(g2)}।`)); }
      if (key === 'rows') { S.stage = Math.max(S.stage, 2); c.emit('rows'); c.say(T2(`Rows cut it into ${f.d} equal parts; the top ${f.n} of the blue part is ${ft(f)} of it.`, `आड़ी पट्टियाँ इसे ${f.d} बराबर हिस्सों में काटती हैं; नीले हिस्से का ऊपर वाला ${f.n} भाग उसका ${ft(f)} है।`)); }
      if (key === 'count') { S.stage = 3; const pn = f.n * g2.n, pd = f.d * g2.d; c.emit('counted'); c.emit(`product:${pn}/${pd}`); c.record(T2(`Found ${ft(f)} × ${ft(g2)} = ${pn}/${pd}`, `${ft(f)} × ${ft(g2)} = ${pn}/${pd} निकाला`)); c.say(T2(`${pn} of the ${pd} equal pieces are orange: ${pn}/${pd}.`, `${pd} बराबर टुकड़ों में से ${pn} नारंगी हैं: ${pn}/${pd}।`)); }
    },
    input() {},
    keys(cfg) { const its = cfg.items || []; return { targets: ['cols', 'rows', 'count'].concat(its.map((x, i) => 'item:' + (i + 1))), events: ['cols', 'rows', 'counted', 'product:*'].concat(its.map((x, i) => 'item:' + (i + 1))) }; },
  };

  // ---------------------------------------------------------------- groups: n copies of a fraction
  const HOPCOL = ['#2563EB', '#DB2777', '#059669', '#D97706', '#7C3AED', '#0891B2', '#DC2626', '#4D7C0F'];
  const groupsMode = {
    init(cfg) { const f = pf(cfg.f), max = cfg.max || Math.max(2, Math.ceil(val(f) * 6)); return { f, max, n: cfg.n || null, k: 0, cap: Math.floor(max / val(f) + 1e-9), live: T2('Each hop is one copy of the fraction. Hop and watch where you land.', 'हर छलाँग भिन्न की एक प्रति है। छलाँग लगाओ और देखो कहाँ पहुँचते हो।') }; },
    view(c) {
      const t = c.t, S = c.st;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('Hops of a fraction on a number line', 'संख्या रेखा पर भिन्न की छलाँगें')))}">${PAPER}<g data-d="scene"></g></svg>`;
      const side = `<div class="${P}-row">${btn('hop', t(T2(`Hop ${ft(S.f)}`, `${ft(S.f)} की छलाँग`)), { cls: 'warm' })}${btn('back', t(T2('Undo a hop', 'एक छलाँग वापस')), { cls: 'alt' })}</div>
        <div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, f = S.f, Y = 250;
      const NL = nline(60, 580, Y, S.max, f.d); let g = NL.g; const X = NL.X;
      if (S.n && S.n <= S.max) g += `<path d="M${X(S.n)} ${Y - 150}V${Y}" stroke="#94A3B8" stroke-width="2" stroke-dasharray="5 5"/>` + svgText(X(S.n), Y - 158, t(T2(`${S.n} × 1 = ${S.n}`, `${S.n} × 1 = ${S.n}`)), { size: 13, fill: '#64748B' });
      for (let j = 0; j < S.k; j++) {
        const a = X(j * val(f)), b = X((j + 1) * val(f)), col = HOPCOL[j % 8], h = Math.min(90, (b - a) * 0.7 + 20);
        g += `<path d="M${a} ${Y - 4}Q${(a + b) / 2} ${Y - h * 2 + 4} ${b} ${Y - 4}" fill="none" stroke="${col}" stroke-width="3.5"/><path d="M${b} ${Y - 4}l-9 -7l1 10z" fill="${col}"/>`;
        g += svgText((a + b) / 2, Y - h - 4, ft(f), { size: 14, fill: col });
        g += `<rect x="${a + 1}" y="${Y + 46}" width="${b - a - 2}" height="22" rx="4" fill="${col}" fill-opacity=".85"/>`;
      }
      const tot = { n: S.k * f.n, d: f.d }, r = red(tot.n, tot.d);
      if (S.k) { const xe = X(val(tot)); g += `<circle cx="${xe}" cy="${Y}" r="9" fill="#F59E0B" stroke="#78350F" stroke-width="2"/>`; g += tag(320, 352, `${S.k} × ${ft(f)} = (${S.k} × ${f.n})/${f.d} = ${tot.n}/${tot.d}${r.d !== tot.d || r.n !== tot.n ? ' = ' + ft(r) : ''}${r.n > r.d && r.d > 1 ? ' = ' + mixed(r) : ''}`, { bg: '#78350F', size: 16 }); }
      else g += svgText(320, 352, t(T2('No hops yet', 'अभी कोई छलाँग नहीं')), { size: 15, fill: '#64748B' });
      g += svgText(320, 40, t(T2(`Hops of ${ft(f)}`, `${ft(f)} की छलाँगें`)), { size: 22, fill: INK, w: 800 });
      c.set('scene', g);
      c.dis('hop', S.k >= S.cap); c.dis('back', S.k === 0);
      c.set('card', S.k ? esc(t(T2(`${S.k} hop${S.k > 1 ? 's' : ''} of ${ft(f)} land at ${mixed(r)}${val(f) < 1 ? `, which is less than ${S.k}, because each hop is less than 1` : ''}.`, `${ft(f)} की ${S.k} छलाँगें ${mixed(r)} पर पहुँचती हैं${val(f) < 1 ? `, जो ${S.k} से कम है, क्योंकि हर छलाँग 1 से छोटी है` : ''}।`))) : esc(t(T2('Multiplying a whole number by a fraction is repeated addition of the fraction.', 'पूर्ण संख्या को भिन्न से गुणा करना भिन्न को बार-बार जोड़ना है।'))));
    },
    fire(c) { const S = c.st, f = S.f, tn = S.k * f.n; c.emit('copies:' + S.k); c.emit(`total:${tn}/${f.d}`); if (tn % f.d === 0) c.emit('whole:' + tn / f.d); if (S.k && tn / f.d < S.k) c.emit('before'); },
    act(c, key) {
      const S = c.st;
      if (key === 'hop' && S.k < S.cap) { S.k++; c.emit('hop'); this.fire(c); c.record(T2(`Hopped ${ft(S.f)} (${S.k} hops)`, `${ft(S.f)} की छलाँग (${S.k} छलाँगें)`)); c.say(T2(`${S.k} × ${ft(S.f)} = ${S.k * S.f.n}/${S.f.d}.`, `${S.k} × ${ft(S.f)} = ${S.k * S.f.n}/${S.f.d}।`)); }
      if (key === 'back' && S.k > 0) { S.k--; c.emit('back'); this.fire(c); }
    },
    input() {},
    keys() { return { targets: ['hop', 'back'], events: ['hop', 'back', 'before', 'copies:*', 'total:*', 'whole:*'] }; },
  };

  // ---------------------------------------------------------------- fit: how many copies fit (division)
  const fitMode = {
    init(cfg) { return { total: pf(cfg.total), parts: cfg.parts.map(pf), pi: 0, k: 0, live: T2('Fit pieces into the bar one at a time. How many fit?', 'पट्टी में एक-एक करके टुकड़े रखो। कितने समाते हैं?') }; },
    view(c) {
      const t = c.t, S = c.st;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('Pieces fitted into a bar', 'पट्टी में रखे टुकड़े')))}">${PAPER}<g data-d="scene"></g></svg>`;
      const side = `${S.parts.length > 1 ? `<p class="${P}-h">${esc(t(T2('Size of a piece', 'टुकड़े का माप')))}</p><div class="${P}-row">${S.parts.map((p, i) => chip('part:' + (i + 1), ft(p), i === S.pi)).join('')}</div>` : ''}
        <div class="${P}-row">${btn('fit', t(T2('Fit one piece', 'एक टुकड़ा रखो')), { cls: 'warm' })}${btn('fill', t(T2('Fill the bar', 'पट्टी भरो')))}${btn('clear', t(T2('Empty', 'ख़ाली करो')), { cls: 'alt' })}</div>
        <div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    calc(S) { const T = S.total, p = S.parts[S.pi]; const num = T.n * p.d, den = T.d * p.n; return { p, cnt: Math.floor(num / den), q: red(num, den), rem: red(num % den, den) }; },
    refresh(c) {
      const S = c.st, t = c.t, { p, cnt, q, rem } = this.calc(S), T = S.total, max = Math.ceil(val(T)), Y = 210;
      const den = p.d * T.d / gcd(p.d, T.d);
      const NL = nline(60, 580, Y + 70, max, den <= 12 ? den : 1); let g = NL.g; const X = NL.X;
      g += `<rect x="${X(0)}" y="${Y - 40}" width="${X(val(T)) - X(0)}" height="70" rx="6" fill="#F1F5F9" stroke="${INK}" stroke-width="2.5"/>`;
      for (let j = 0; j < S.k; j++) g += `<rect x="${X(j * val(p)) + 1.5}" y="${Y - 36}" width="${X(val(p)) - X(0) - 3}" height="62" rx="5" fill="${HOPCOL[j % 8]}" fill-opacity=".85"/>` + (X(val(p)) - X(0) > 30 ? svgText(X((j + 0.5) * val(p)), Y + 2, String(j + 1), { size: 15, fill: '#fff' }) : '');
      if (S.k === cnt && rem.n) { const a = X(cnt * val(p)); g += `<rect x="${a}" y="${Y - 40}" width="${X(val(T)) - a}" height="70" fill="url(#${P}-hatch)" opacity=".8"/>`; }
      g += svgText(320, 48, t(T2(`How many ${ft(p)}s fit in ${mixed(T)}?`, `${mixed(T)} में ${ft(p)} कितनी बार समाता है?`)), { size: 22, fill: INK, w: 800 });
      g += svgText(320, 100, t(T2(`Pieces placed: ${S.k}`, `रखे गए टुकड़े: ${S.k}`)), { size: 17, fill: '#475569' });
      if (S.k === cnt) g += tag(320, 362, `${mixed(T)} ÷ ${ft(p)} = ${ft(q)}${q.d > 1 ? ' = ' + mixed(q) : ''}`, { bg: '#047857', size: 18 });
      c.set('scene', g);
      S.parts.forEach((x, i) => c.press('part:' + (i + 1), i === S.pi));
      c.dis('fit', false);
      c.set('card', S.k === cnt ? esc(t(rem.n ? T2(`${cnt} whole pieces fit, and the space left is ${ft(rem)} of a piece. So the answer is ${mixed(q)}.`, `${cnt} पूरे टुकड़े समाते हैं, और बची जगह एक टुकड़े का ${ft(rem)} है। इसलिए उत्तर ${mixed(q)}।`) : T2(`Exactly ${cnt} pieces fit. Dividing by ${ft(p)} counts how many ${ft(p)}s are in ${mixed(T)}.`, `ठीक ${cnt} टुकड़े समाते हैं। ${ft(p)} से भाग देना गिनता है कि ${mixed(T)} में कितने ${ft(p)} हैं।`))) : esc(t(T2(`Each piece is ${ft(p)}. Keep fitting pieces until the bar is full.`, `हर टुकड़ा ${ft(p)} है। पट्टी भरने तक टुकड़े रखते जाओ।`))));
    },
    done(c) { const S = c.st, { cnt, q, rem } = this.calc(S); c.emit('full'); c.emit('count:' + cnt); c.emit(`quotient:${q.n}/${q.d}`); if (rem.n) c.emit('left'); c.api.celebrate(); },
    act(c, key) {
      const S = c.st, { p, cnt, rem } = this.calc(S);
      if (key.startsWith('part:')) { S.pi = +key.slice(5) - 1; S.k = 0; c.emit(key); c.redraw(); return; }
      if (key === 'clear') { S.k = 0; c.emit('cleared'); return; }
      if (key === 'fit') {
        if (S.k < cnt) { S.k++; c.emit('placed:' + S.k); c.say(T2(`${S.k} piece${S.k > 1 ? 's' : ''} of ${ft(p)} placed.`, `${ft(p)} के ${S.k} टुकड़े रखे।`)); if (S.k === cnt) this.done(c); }
        else { c.emit('nofit'); c.say(rem.n ? T2(`No more whole pieces fit. The gap is ${ft(rem)} of a piece.`, `अब कोई पूरा टुकड़ा नहीं समाता। ख़ाली जगह एक टुकड़े का ${ft(rem)} है।`) : T2('The bar is full.', 'पट्टी भर गई।')); }
      }
      if (key === 'fill') { S.k = cnt; c.record(T2(`Filled the bar with ${cnt} pieces of ${ft(p)}`, `पट्टी ${ft(p)} के ${cnt} टुकड़ों से भरी`)); c.say(T2(`${cnt} pieces of ${ft(p)} fit.`, `${ft(p)} के ${cnt} टुकड़े समाते हैं।`)); this.done(c); }
    },
    input() {},
    keys(cfg) { const ps = cfg.parts || []; return { targets: ['fit', 'fill', 'clear'].concat(ps.map((x, i) => 'part:' + (i + 1))), events: ['full', 'left', 'nofit', 'cleared', 'placed:*', 'count:*', 'quotient:*'].concat(ps.map((x, i) => 'part:' + (i + 1))) }; },
  };

  const IMPL = { split: splitMode, tenfold: tenMode, pairs: pairsMode, of: ofMode, groups: groupsMode, fit: fitMode };
  const CSS = BASE_CSS + `.${P}-scene{background:#FFFDF7}`;
  const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  NCA_T.register({
    id: TID,
    css: CSS,
    validate(c) {
      if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
      const e = checkKeys(c, ['mode', 'items', 'a', 'b', 'f', 'n', 'max', 'total', 'parts']);
      if (!MODES.includes(c.mode)) { e.push('mode: one of ' + MODES.join(', ')); return e; }
      const own = { split: ['items'], tenfold: ['items'], pairs: ['a', 'b'], of: ['items'], groups: ['f', 'n', 'max'], fit: ['total', 'parts'] }[c.mode];
      Object.keys(c).forEach((k) => { if (k !== 'mode' && !own.includes(k)) e.push(k + ': not used by the ' + c.mode + ' mode'); });
      const list = (min, max) => { if (!Array.isArray(c.items) || c.items.length < min || c.items.length > max) { e.push(`items: ${min} to ${max} items`); return []; } return c.items; };
      if (c.mode === 'split') list(1, 4).forEach((x, i) => { if (!x || !whole(x.a, 2, 12) || !whole(x.b, 6, 120)) e.push(`items[${i}]: a 2–12 and b 6–120`); });
      if (c.mode === 'tenfold') list(1, 4).forEach((x, i) => { if (!x || !whole(x.a, 2, 999) || !TEN[x.b]) e.push(`items[${i}]: a 2–999 and b one of 5, 25, 50, 125, 250`); });
      if (c.mode === 'pairs') { if (c.a != null && !whole(c.a, 1, 15)) e.push('a: 1–15'); if (c.b != null && !whole(c.b, 1, 15)) e.push('b: 1–15'); }
      if (c.mode === 'of') list(1, 4).forEach((x, i) => { const f = Array.isArray(x) && pf(x[0]), g = Array.isArray(x) && pf(x[1]); if (!f || !g || f.n < 1 || g.n < 1 || f.n > f.d || g.n > g.d || f.d > 10 || g.d > 10) e.push(`items[${i}]: two proper fractions like ['1/2', '3/4'] with bottoms up to 10`); });
      if (c.mode === 'groups') { const f = pf(c.f); if (!f || f.n < 1 || f.d > 12 || f.d < 2) e.push("f: a fraction like '3/4' (bottom 2–12)"); if (c.max != null && !whole(c.max, 1, 6)) e.push('max: 1–6'); if (c.n != null && !whole(c.n, 1, 6)) e.push('n: 1–6'); if (f && f.d * (c.max || Math.max(2, Math.ceil(val(f) * 6))) > 60) e.push('number line too fine: lower max or the bottom of f'); }
      if (c.mode === 'fit') {
        const T = pf(c.total); if (!T || val(T) <= 0 || val(T) > 6) e.push("total: a whole number or fraction up to 6, like '3' or '3/4'");
        if (!Array.isArray(c.parts) || c.parts.length < 1 || c.parts.length > 4) e.push('parts: 1 to 4 fractions');
        else c.parts.forEach((x, i) => { const p = pf(x); if (!p || p.n < 1 || p.d > 12 || (T && val(T) / val(p) > 24)) e.push(`parts[${i}]: a fraction with bottom up to 12; at most 24 pieces fit`); });
      }
      return e;
    },
    keys(c) { const M = IMPL[c && c.mode]; return M ? M.keys(c) : { targets: [], events: [] }; },
    demo: { mode: 'of', items: [['1/2', '3/4'], ['2/3', '3/5']] },
    modes: MODES,
    mount(root, config, api) { return mountKit(root, config, api, IMPL); },
  });
})();
