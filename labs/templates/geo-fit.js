// Template: Geo fit (Class 7 Ganita Prakash II: congruence by superposition, ruler-and-compass constructions, tilings).
// Every length and angle on the screen is computed from the figure itself:
//   twins          : a traced copy of a shape is slid, turned (90°) and flipped onto another shape; it fits exactly
//                    only when the two shapes are congruent. Same area or same shape at a bigger size never fits.
//   perp-bisector  : equal arcs from both ends of a 6 cm segment; they cross only when the compass opening is more
//                    than half of AB, and the line through the two crossings cuts AB at 90° into two equal halves.
//   angle-bisector : an arc from the vertex marks P and Q on the arms, equal arcs from P and Q cross at R, and OR
//                    splits the angle into two equal angles.
//   equidistant    : a point slides along a perpendicular bisector (equal distances to A and B) or an angle bisector
//                    (equal distances to the two arms); moved off the line, the distances become unequal.
//   around-point   : copies of regular polygons placed round one point; interior angle (n − 2) × 180 ÷ n; they close
//                    the gap only when the angles add up to exactly 360°.
//   domino         : a board is covered by 1 × 2 dominoes (a search finds a tiling or shows none exists); chessboard
//                    colouring counts dark and light squares, and every domino covers one of each.
// Config: { mode: 'twins', pairs? } | { mode: 'perp-bisector', openings? } | { mode: 'angle-bisector', angle? }
//       | { mode: 'equidistant', task: 'segment' | 'angle', angle? } | { mode: 'around-point', shapes? }
//       | { mode: 'domino', grids? }
(function () {
  'use strict';
  const P = 'gc', TID = 'geo-fit';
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

  // ================================================================= Geo fit (Class 7 Ganita Prakash II)
  const MODES = ['twins', 'perp-bisector', 'angle-bisector', 'equidistant', 'around-point', 'domino'];
  const VB = 'viewBox="0 0 640 420"';
  const INK = '#1C1B1A', PAPER = '#FFFDF9', LINE = '#E7E1D6', TEAL = '#0F766E', SAFF = '#E8702A', PLUM = '#6D28D9', SKY = '#0369A1', RED = '#B42318';
  const RAD = Math.PI / 180;
  const tag = (x, y, s, o) => { o = o || {}; const sz = o.size || 14, w = Math.max(30, [...String(s)].length * sz * 0.62 + 22), h = sz + 12; return `<g aria-hidden="true"><rect x="${fx(x - w / 2, 1)}" y="${fx(y - h + 5, 1)}" width="${fx(w, 1)}" height="${h}" rx="${h / 2}" fill="${o.bg || 'rgba(15,23,42,.72)'}"/>${svgText(fx(x, 1), fx(y, 1), s, { size: sz, fill: o.fill || '#fff' })}</g>`; };
  const bg = () => `<rect width="640" height="420" fill="${PAPER}"/>`;
  const poly = (pts) => pts.map((p) => fx(p[0], 1) + ',' + fx(p[1], 1)).join(' ');
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const cm1 = (v) => fx(v, 1).replace(/\.0$/, '');
  const seg = (a, b, col, w, extra) => `<line x1="${fx(a[0], 1)}" y1="${fx(a[1], 1)}" x2="${fx(b[0], 1)}" y2="${fx(b[1], 1)}" stroke="${col}" stroke-width="${w || 3}" stroke-linecap="round"${extra || ''}/>`;
  const dot = (p, col, r) => `<circle cx="${fx(p[0], 1)}" cy="${fx(p[1], 1)}" r="${r || 6}" fill="${col}" stroke="#fff" stroke-width="2"/>`;
  // an arc of radius r (px) round c, from screen angle a0 to a1 (degrees, clockwise from +x as SVG draws)
  const arcPath = (c, r, a0, a1) => { const p0 = [c[0] + r * Math.cos(a0 * RAD), c[1] + r * Math.sin(a0 * RAD)], p1 = [c[0] + r * Math.cos(a1 * RAD), c[1] + r * Math.sin(a1 * RAD)]; return `M${fx(p0[0], 1)} ${fx(p0[1], 1)} A${fx(r, 1)} ${fx(r, 1)} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${fx(p1[0], 1)} ${fx(p1[1], 1)}`; };
  const drawArc = (c, r, a0, a1, col, k) => { const len = Math.ceil(r * Math.abs(a1 - a0) * RAD) + 2; return `<path d="${arcPath(c, r, a0, a1)}" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round" class="${P}-draw" style="stroke-dasharray:${len};--len:${len}" data-k="${k}"/>`; };
  const CSS = `
.${P}-draw{animation:${P}-draw .9s ease-out both}
@keyframes ${P}-draw{from{stroke-dashoffset:var(--len)}to{stroke-dashoffset:0}}
@media (prefers-reduced-motion:reduce){.${P}-draw{animation:none}}
`;

  // ---------------------------------------------------------------- twins: superposition with a traced copy
  const SHAPES = {
    flag: { a: [[0, 0], [4, 1.5], [1, 3], [1, 6], [0, 6]], make: (p) => [p[1], -p[0]], twin: true },
    ell: { a: [[0, 0], [1, 0], [1, 3], [3, 3], [3, 4], [0, 4]], make: (p) => [-p[0], p[1]], twin: true },
    arrow: { a: [[0, 1], [3, 1], [3, 0], [5, 2], [3, 4], [3, 3], [0, 3]], make: (p) => [-p[0], -p[1]], twin: true },
    big: { a: [[0, 0], [4, 0], [0, 3]], make: (p) => [1.5 * p[0], 1.5 * p[1]], twin: false },
    area: { a: [[0, 0], [2, 0], [2, 8], [0, 8]], b: [[0, 0], [4, 0], [4, 4], [0, 4]], twin: false },
  };
  const NAMES = { flag: T2('Flags', 'झंडे'), ell: T2('L-shapes', 'L आकार'), arrow: T2('Arrows', 'तीर'), big: T2('Triangles', 'त्रिभुज'), area: T2('Rectangles', 'आयत') };
  const centred = (pts) => { const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length; return pts.map((p) => [p[0] - cx, p[1] - cy]); };
  const shapePts = (id) => { const S = SHAPES[id], A = centred(S.a), B = centred(S.b || S.a.map(S.make)); return { A, B }; };
  const turnFlip = (p, th, s) => { const c = Math.cos(th * RAD), sn = Math.sin(th * RAD); return [s * (p[0] * c - p[1] * sn), p[0] * sn + p[1] * c]; };
  const sameSet = (P1, P2) => P1.length === P2.length && P1.every((p) => P2.some((q) => Math.abs(p[0] - q[0]) < 0.01 && Math.abs(p[1] - q[1]) < 0.01));
  const twinsMode = {
    init(cfg) { const pairs = cfg.pairs || ['flag', 'ell', 'arrow', 'big', 'area']; return { pairs, id: pairs[0], at: 0, th: 0, s: 1, dAt: 0, dTh: 0, dS: 1, done: {}, live: T2('The purple shape is a tracing of the shape on the right. Slide, turn or flip it onto the green shape.', 'बैंगनी आकार दाईं ओर वाले आकार की ट्रेसिंग है। इसे खिसकाओ, घुमाओ या पलटो और हरे आकार पर रखो।') }; },
    view(c) {
      const t = c.t, S = c.st;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('Two shapes and a traced copy', 'दो आकार और एक ट्रेसिंग')))}">${bg()}<g data-d="scene"></g></svg>`;
      const side = `<p class="${P}-h">${esc(t(T2('Pick a pair', 'एक जोड़ी चुनो')))}</p><div class="${P}-row">${S.pairs.map((id) => chip('pair:' + id, t(NAMES[id]), false)).join('')}</div>
        <div class="${P}-row">${btn('slide', t(T2('Slide the copy across', 'ट्रेसिंग खिसकाओ')))}${btn('turn', t(T2('Turn 90°', '90° घुमाओ')), { cls: 'warm' })}${btn('flip', t(T2('Flip over', 'पलटो')), { cls: 'warm' })}</div>
        <p class="${P}-h">${esc(t(T2('Are the two shapes congruent?', 'क्या दोनों आकार सर्वांगसम हैं?')))}</p><div class="${P}-row">${btn('answer', t(T2('Yes, congruent', 'हाँ, सर्वांगसम')), { cls: 'good' }).replace('data-key="answer"', 'data-key="answer" data-opt="yes"')}${btn('answer', t(T2('No, not congruent', 'नहीं, सर्वांगसम नहीं')), { cls: 'alt' }).replace('data-key="answer"', 'data-key="answer" data-opt="no"')}</div>`;
      return { scene, side };
    },
    fits(S) { const { A, B } = shapePts(S.id); return S.at === 1 && sameSet(A, B.map((p) => turnFlip(p, S.th, S.s))); },
    tick(c, dt) { const S = c.st, k = c.reduced() ? 1 : Math.min(1, dt * 5); S.dAt += (S.at - S.dAt) * k; S.dTh += (S.th - S.dTh) * k; S.dS += (S.s - S.dS) * k; },
    refresh(c) {
      const S = c.st, t = c.t, u = 26, { A, B } = shapePts(S.id), L0 = [170, 215], R0 = [470, 215];
      const sc = (pts, o) => pts.map((p) => [o[0] + p[0] * u, o[1] + p[1] * u]);
      let g = svgText(170, 30, t(T2('Shape 1', 'आकार 1')), { size: 16, fill: TEAL }) + svgText(470, 30, t(T2('Shape 2', 'आकार 2')), { size: 16, fill: SKY });
      g += `<polygon points="${poly(sc(A, L0))}" fill="#E4F3EA" stroke="${TEAL}" stroke-width="3" stroke-linejoin="round"/>`;
      g += `<polygon points="${poly(sc(B, R0))}" fill="#E3EEF9" stroke="${SKY}" stroke-width="3" stroke-dasharray="7 5" stroke-linejoin="round"/>`;
      const x = lerp(R0[0], L0[0], S.dAt), fit = this.fits(S);
      const Bu = B.map((p) => [p[0] * u, p[1] * u]);
      g += `<g transform="translate(${fx(x, 1)},${L0[1]}) scale(${fx(S.dS, 3)},1) rotate(${fx(S.dTh, 2)})"><polygon points="${poly(Bu)}" fill="${fit ? 'rgba(15,118,110,.55)' : 'rgba(109,40,217,.38)'}" stroke="${fit ? TEAL : PLUM}" stroke-width="3" stroke-linejoin="round"/></g>`;
      if (S.at === 1 && Math.abs(S.dAt - 1) < 0.02 && Math.abs(S.dTh - S.th) < 1 && Math.abs(S.dS - S.s) < 0.03) g += tag(320, 400, fit ? t(T2('It covers shape 1 exactly', 'यह आकार 1 को ठीक-ठीक ढक लेता है')) : t(T2('Some part sticks out or is left uncovered', 'कुछ हिस्सा बाहर निकलता है या ढका नहीं जाता')), { bg: fit ? 'rgba(15,118,110,.95)' : 'rgba(180,35,24,.92)', size: 15 });
      c.set('scene', g);
      S.pairs.forEach((id) => c.press('pair:' + id, S.id === id));
    },
    act(c, key, el) {
      const S = c.st;
      if (key.startsWith('pair:')) { S.id = key.slice(5); S.at = 0; S.th = 0; S.s = 1; S.dAt = 0; S.dTh = 0; S.dS = 1; c.emit('picked:' + S.id); c.say(T2('New pair. The copy starts on shape 2.', 'नई जोड़ी। ट्रेसिंग आकार 2 पर से शुरू होती है।')); return; }
      if (key === 'answer') {
        const yes = el && el.dataset.opt === 'yes', right = yes === SHAPES[S.id].twin;
        c.emit(right ? 'answered:right' : 'answered:wrong');
        if (right) c.emit((SHAPES[S.id].twin ? 'congruent:' : 'not-congruent:') + S.id);
        c.say(right ? (SHAPES[S.id].twin ? T2('Right: one shape can be moved to cover the other exactly, so they are congruent.', 'सही: एक आकार को खिसकाकर दूसरे पर ठीक-ठीक रखा जा सकता है, इसलिए वे सर्वांगसम हैं।') : T2('Right: no slide, turn or flip makes them cover each other, so they are not congruent.', 'सही: कोई भी खिसकाना, घुमाना या पलटना इन्हें एक-दूसरे पर ठीक नहीं बैठाता, इसलिए ये सर्वांगसम नहीं हैं।')) : T2('Not quite. Try sliding, turning and flipping the copy, and look at whether it covers shape 1 exactly.', 'पूरा सही नहीं। ट्रेसिंग को खिसकाकर, घुमाकर और पलटकर देखो कि क्या यह आकार 1 को ठीक-ठीक ढकती है।'));
        c.record(T2(`${S.id}: answered ${yes ? 'congruent' : 'not congruent'}`, `${S.id}: उत्तर ${yes ? 'सर्वांगसम' : 'सर्वांगसम नहीं'}`));
        return;
      }
      if (key === 'slide') { S.at = 1 - S.at; c.emit('slid'); }
      else if (key === 'turn') { S.th = S.th + 90 * S.s; c.emit('turned'); }
      else if (key === 'flip') { S.s = -S.s; c.emit('flipped'); }
      else return;
      if (this.fits(S)) { c.emit('fits:' + S.id); c.say(T2('It fits exactly: every side and every corner matches.', 'यह ठीक बैठता है: हर भुजा और हर कोना मिल जाता है।')); }
      else c.say(S.at ? T2('Not matching yet. Turn or flip the copy and look again.', 'अभी मेल नहीं खाता। ट्रेसिंग को घुमाओ या पलटो और फिर देखो।') : T2('The copy is back on shape 2.', 'ट्रेसिंग वापस आकार 2 पर है।'));
    },
    input() {},
    keys(cfg) { const pairs = cfg.pairs || ['flag', 'ell', 'arrow', 'big', 'area']; return { targets: pairs.map((p) => 'pair:' + p).concat(['slide', 'turn', 'flip', 'answer']), events: ['slid', 'turned', 'flipped', 'answered:right', 'answered:wrong'].concat(pairs.map((p) => 'picked:' + p), pairs.map((p) => 'fits:' + p), pairs.map((p) => 'congruent:' + p), pairs.map((p) => 'not-congruent:' + p)) }; },
  };

  // ---------------------------------------------------------------- perpendicular bisector with compass arcs
  const PB = { A: [200, 235], B: [440, 235], k: 40, ab: 6 };
  const perpMode = {
    init(cfg) { const op = cfg.openings || [2, 3, 4, 5]; return { op, r: op.includes(4) ? 4 : op[op.length - 1], arcs: {}, joined: false, measured: false, n: 0, live: T2('AB is 6 cm. Choose a compass opening, then draw an arc from A and an arc from B.', 'AB 6 cm है। परकार का फैलाव चुनो, फिर A से एक चाप और B से एक चाप खींचो।') }; },
    view(c) {
      const t = c.t, S = c.st;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A line segment AB with compass arcs', 'रेखाखंड AB और परकार के चाप')))}">${bg()}<g data-d="scene"></g></svg>`;
      const side = `<p class="${P}-h">${esc(t(T2('Compass opening', 'परकार का फैलाव')))}</p><div class="${P}-row">${S.op.map((r) => chip('open:' + r, r + ' cm', false)).join('')}</div>
        <div class="${P}-row">${btn('arc:A', t(T2('Arc from A', 'A से चाप')))}${btn('arc:B', t(T2('Arc from B', 'B से चाप')))}</div>
        <div class="${P}-row">${btn('join', t(T2('Join the crossing points', 'कटान बिंदु मिलाओ')), { cls: 'good' })}${btn('measure', t(T2('Measure', 'नापो')), { cls: 'warm' })}</div>
        <div class="${P}-row">${btn('reset', t(T2('Clear', 'मिटाओ')), { icon: ICON.reset, cls: 'alt' })}</div><div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    cross(S) { const r = S.arcs.A, h2 = r * r - 9; if (!S.arcs.A || S.arcs.A !== S.arcs.B) return null; if (h2 < -1e-9) return { kind: 'short' }; if (Math.abs(h2) < 1e-9) return { kind: 'touch', h: 0 }; return { kind: 'crossed', h: Math.sqrt(h2) }; },
    refresh(c) {
      const S = c.st, t = c.t, { A, B, k } = PB, X = this.cross(S);
      let g = seg(A, B, INK, 4) + dot(A, INK) + dot(B, INK) + svgText(A[0] - 6, A[1] + 30, 'A', { size: 18 }) + svgText(B[0] + 6, B[1] + 30, 'B', { size: 18 });
      if (!S.joined) g += svgText(320, A[1] + 30, '6 cm', { size: 15, fill: '#475569' });
      if (S.arcs.A) g += drawArc(A, S.arcs.A * k, -80, 80, SKY, 'A' + S.n);
      if (S.arcs.B) g += drawArc(B, S.arcs.B * k, 100, 260, SAFF, 'B' + S.n);
      if (X && X.kind !== 'short') {
        const Pp = [320, A[1] - X.h * k], Qp = [320, A[1] + X.h * k];
        g += dot(Pp, PLUM) + (X.h ? dot(Qp, PLUM) + svgText(Pp[0] + 16, Pp[1] - 6, 'P', { size: 17, fill: PLUM }) + svgText(Qp[0] + 16, Qp[1] + 18, 'Q', { size: 17, fill: PLUM }) : '');
        if (S.joined && X.h) {
          g += `<line x1="320" y1="${fx(Pp[1] - 30, 1)}" x2="320" y2="${fx(Qp[1] + 30, 1)}" stroke="${PLUM}" stroke-width="3" class="${P}-draw" style="stroke-dasharray:420;--len:420"/>`;
          g += `<path d="M320 ${A[1] - 16} h16 v16" fill="none" stroke="${PLUM}" stroke-width="2.5"/>` + dot([320, A[1]], TEAL, 7) + svgText(336, A[1] + 28, 'M', { size: 17, fill: TEAL });
          g += svgText(260, A[1] - 12, '3 cm', { size: 14, fill: TEAL }) + svgText(390, A[1] - 12, '3 cm', { size: 14, fill: TEAL });
        }
        if (S.measured && X.h) g += seg(A, Pp, SKY, 2, ' stroke-dasharray="5 4"') + seg(B, Pp, SAFF, 2, ' stroke-dasharray="5 4"') + tag(210, 40, `PA = ${cm1(S.r)} cm`, { bg: 'rgba(3,105,161,.92)' }) + tag(430, 40, `PB = ${cm1(S.r)} cm`, { bg: 'rgba(232,112,42,.95)' });
      }
      if (X && X.kind === 'short') g += tag(320, 404, t(T2('The arcs do not meet', 'चाप आपस में नहीं मिलते')), { bg: 'rgba(180,35,24,.92)', size: 15 });
      c.set('scene', g);
      S.op.forEach((r) => c.press('open:' + r, S.r === r));
      c.dis('join', !(X && X.kind === 'crossed')); c.dis('measure', !S.joined);
      c.set('card', esc(t(T2(`Opening ${cm1(S.r)} cm. Half of AB is 3 cm. The arcs cross only if the opening is more than 3 cm.`, `फैलाव ${cm1(S.r)} cm। AB का आधा 3 cm है। चाप तभी कटते हैं जब फैलाव 3 cm से ज़्यादा हो।`))));
    },
    act(c, key) {
      const S = c.st;
      if (key === 'reset') { S.arcs = {}; S.joined = false; S.measured = false; c.say(T2('Cleared. Only AB is left.', 'मिटा दिया। सिर्फ़ AB बचा है।')); return; }
      if (key.startsWith('open:')) { S.r = +key.slice(5); S.arcs = {}; S.joined = false; S.measured = false; c.emit('open:' + S.r); c.say(T2(`Compass opened to ${cm1(S.r)} cm. Draw both arcs again with this opening.`, `परकार ${cm1(S.r)} cm खोला। इसी फैलाव से दोनों चाप फिर खींचो।`)); return; }
      if (key === 'arc:A' || key === 'arc:B') {
        const e = key.slice(4); S.arcs[e] = S.r; S.n++; S.joined = false; S.measured = false; c.emit('arc:' + e);
        const X = this.cross(S);
        if (X) { c.emit(X.kind); c.say(X.kind === 'crossed' ? T2('The two arcs cross at two points, P and Q.', 'दोनों चाप दो बिंदुओं, P और Q, पर कटते हैं।') : X.kind === 'touch' ? T2('The arcs just touch at one point, the middle of AB. That is not enough to draw a line.', 'चाप सिर्फ़ एक बिंदु, AB के बीच, पर छूते हैं। इससे रेखा नहीं बनती।') : T2(`With ${cm1(S.r)} cm the arcs do not even meet. ${cm1(S.r)} is not more than half of 6.`, `${cm1(S.r)} cm से चाप मिलते भी नहीं। ${cm1(S.r)}, 6 के आधे से ज़्यादा नहीं है।`)); }
        else c.say(T2(`Arc drawn from ${e} with radius ${cm1(S.r)} cm.`, `${e} से ${cm1(S.r)} cm त्रिज्या का चाप खींचा।`));
        c.record(T2(`Arc from ${e}, ${cm1(S.r)} cm`, `${e} से चाप, ${cm1(S.r)} cm`));
        return;
      }
      const X = this.cross(S);
      if (key === 'join' && X && X.kind === 'crossed') { S.joined = true; c.emit('constructed'); c.say(T2('PQ cuts AB at M, at 90°. AM = MB = 3 cm, so PQ is the perpendicular bisector of AB.', 'PQ, AB को M पर 90° पर काटती है। AM = MB = 3 cm, इसलिए PQ, AB का लंब समद्विभाजक है।')); }
      if (key === 'measure' && S.joined) { S.measured = true; c.emit('measured'); c.say(T2(`P is ${cm1(S.r)} cm from A and ${cm1(S.r)} cm from B: both arcs had the same radius.`, `P, A से ${cm1(S.r)} cm और B से ${cm1(S.r)} cm दूर है: दोनों चापों की त्रिज्या बराबर थी।`)); }
    },
    input() {},
    keys(cfg) { const op = cfg.openings || [2, 3, 4, 5]; return { targets: op.map((r) => 'open:' + r).concat(['arc:A', 'arc:B', 'join', 'measure', 'reset']), events: op.map((r) => 'open:' + r).concat(['arc:A', 'arc:B', 'crossed', 'touch', 'short', 'constructed', 'measured']) }; },
  };

  // ---------------------------------------------------------------- angle bisector
  const angleMode = {
    init(cfg) { const th = cfg.angle || 70; const pq = 2 * 4 * Math.sin(th / 2 * RAD); return { th, rr: Math.ceil(pq * 0.8 * 2) / 2, d: {}, joined: false, live: T2(`The angle at O is ${th}°. First draw an arc from O that cuts both arms.`, `O पर कोण ${th}° का है। पहले O से ऐसा चाप खींचो जो दोनों भुजाओं को काटे।`) }; },
    view(c) {
      const t = c.t;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('An angle with compass arcs', 'परकार के चापों के साथ एक कोण')))}">${bg()}<g data-d="scene"></g></svg>`;
      const side = `<div class="${P}-row">${btn('arc:O', t(T2('Arc from O', 'O से चाप')))}${btn('arc:P', t(T2('Arc from P', 'P से चाप')), { cls: 'warm' })}${btn('arc:Q', t(T2('Arc from Q', 'Q से चाप')), { cls: 'warm' })}</div>
        <div class="${P}-row">${btn('join', t(T2('Join O to R', 'O को R से मिलाओ')), { cls: 'good' })}${btn('reset', t(T2('Clear', 'मिटाओ')), { icon: ICON.reset, cls: 'alt' })}</div><div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    geo(S) {
      const O = [130, 360], k = 50, th = S.th, a2 = -th * RAD;
      const Pp = [O[0] + 4 * k, O[1]], Qp = [O[0] + 4 * k * Math.cos(a2), O[1] + 4 * k * Math.sin(a2)];
      const half = 4 * Math.sin(th / 2 * RAD), OR = 4 * Math.cos(th / 2 * RAD) + Math.sqrt(S.rr * S.rr - half * half), b = -th / 2 * RAD;
      const R = [O[0] + OR * k * Math.cos(b), O[1] + OR * k * Math.sin(b)];
      return { O, k, Pp, Qp, R, OR };
    },
    refresh(c) {
      const S = c.st, t = c.t, G = this.geo(S), { O, k, Pp, Qp, R } = G, a2 = -S.th * RAD;
      const end1 = [O[0] + 480, O[1]], end2 = [O[0] + 8 * k * Math.cos(a2), O[1] + 8 * k * Math.sin(a2)];
      let g = seg(O, end1, INK, 4) + seg(O, end2, INK, 4) + dot(O, INK) + svgText(O[0] - 14, O[1] + 24, 'O', { size: 18 });
      if (!S.joined) g += `<path d="${arcPath(O, 34, 0, -S.th)}" fill="none" stroke="#475569" stroke-width="2"/>` + svgText(O[0] + 52 * Math.cos(-S.th / 2 * RAD), O[1] + 52 * Math.sin(-S.th / 2 * RAD) + 5, S.th + '°', { size: 14, fill: '#475569' });
      if (S.d.O) g += drawArc(O, 4 * k, 8, -S.th - 8, SKY, 'O') + dot(Pp, SKY, 5) + dot(Qp, SKY, 5) + svgText(Pp[0] + 4, Pp[1] + 26, 'P', { size: 17, fill: SKY }) + svgText(Qp[0] - 20, Qp[1] - 4, 'Q', { size: 17, fill: SKY });
      const dirTo = (from) => Math.atan2(R[1] - from[1], R[0] - from[0]) / RAD;
      if (S.d.P) { const a = dirTo(Pp); g += drawArc(Pp, S.rr * k, a - 22, a + 22, SAFF, 'P'); }
      if (S.d.Q) { const a = dirTo(Qp); g += drawArc(Qp, S.rr * k, a - 22, a + 22, SAFF, 'Q'); }
      if (S.d.P && S.d.Q) g += dot(R, PLUM) + svgText(R[0] + 16, R[1] - 6, 'R', { size: 17, fill: PLUM });
      if (S.joined) {
        const far = [O[0] + (G.OR + 1) * k * Math.cos(-S.th / 2 * RAD), O[1] + (G.OR + 1) * k * Math.sin(-S.th / 2 * RAD)];
        g += `<line x1="${O[0]}" y1="${O[1]}" x2="${fx(far[0], 1)}" y2="${fx(far[1], 1)}" stroke="${PLUM}" stroke-width="3" class="${P}-draw" style="stroke-dasharray:500;--len:500"/>`;
        const h = S.th / 2, m1 = -h / 2 * RAD, m2 = -(h + h / 2) * RAD;
        g += `<path d="${arcPath(O, 70, 0, -h)}" fill="none" stroke="${TEAL}" stroke-width="3"/><path d="${arcPath(O, 78, -h, -S.th)}" fill="none" stroke="${TEAL}" stroke-width="3"/>`;
        g += tag(O[0] + 112 * Math.cos(m1), O[1] + 112 * Math.sin(m1) + 5, fx(h, 1).replace('.0', '') + '°', { bg: 'rgba(15,118,110,.95)' }) + tag(O[0] + 118 * Math.cos(m2), O[1] + 118 * Math.sin(m2) + 5, fx(h, 1).replace('.0', '') + '°', { bg: 'rgba(15,118,110,.95)' });
      }
      c.set('scene', g);
      c.dis('arc:P', !S.d.O); c.dis('arc:Q', !S.d.O); c.dis('join', !(S.d.P && S.d.Q));
      c.set('card', esc(t(T2(`Arc from O: 4 cm. Arcs from P and Q: the same opening, ${cm1(S.rr)} cm, which is more than half of PQ.`, `O से चाप: 4 cm। P और Q से चाप: एक ही फैलाव, ${cm1(S.rr)} cm, जो PQ के आधे से ज़्यादा है।`))));
    },
    act(c, key) {
      const S = c.st;
      if (key === 'reset') { S.d = {}; S.joined = false; c.say(T2('Cleared. Only the angle is left.', 'मिटा दिया। सिर्फ़ कोण बचा है।')); return; }
      if (key === 'arc:O') { S.d.O = true; c.emit('arc:O'); c.say(T2('The arc cuts the arms at P and Q, and OP = OQ = 4 cm.', 'चाप भुजाओं को P और Q पर काटता है, और OP = OQ = 4 cm।')); return; }
      if ((key === 'arc:P' || key === 'arc:Q') && S.d.O) {
        const e = key.slice(4); S.d[e] = true; c.emit('arc:' + e);
        if (S.d.P && S.d.Q) { c.emit('crossed'); c.say(T2('The two arcs cross at R, inside the angle.', 'दोनों चाप कोण के अंदर R पर कटते हैं।')); }
        else c.say(T2(`Arc drawn from ${e}. Now one from the other point with the same opening.`, `${e} से चाप खींचा। अब उसी फैलाव से दूसरे बिंदु से।`));
        return;
      }
      if (key === 'join' && S.d.P && S.d.Q) { S.joined = true; const h = S.th / 2; c.emit('constructed'); c.emit('bisected:' + fx(h, 1).replace('.0', '')); c.say(T2(`OR splits the ${S.th}° angle into two angles of ${fx(h, 1).replace('.0', '')}° each.`, `OR, ${S.th}° के कोण को ${fx(h, 1).replace('.0', '')}° के दो बराबर कोणों में बाँटती है।`)); c.record(T2(`Bisected ${S.th}°`, `${S.th}° को समद्विभाजित किया`)); }
    },
    input() {},
    keys(cfg) { const th = cfg.angle || 70; return { targets: ['arc:O', 'arc:P', 'arc:Q', 'join', 'reset'], events: ['arc:O', 'arc:P', 'arc:Q', 'crossed', 'constructed', 'bisected:' + fx(th / 2, 1).replace('.0', '')] }; },
  };

  // ---------------------------------------------------------------- equidistant points on a bisector
  const equiMode = {
    init(cfg) { const task = cfg.task || 'segment'; return { task, th: cfg.angle || 60, v: task === 'segment' ? 2 : 4, off: false, live: task === 'segment' ? T2('P is on the perpendicular bisector of AB. Move it and watch PA and PB.', 'P, AB के लंब समद्विभाजक पर है। इसे खिसकाओ और PA और PB देखो।') : T2('P is on the bisector of the angle. Move it and watch its distances from the two arms.', 'P, कोण के समद्विभाजक पर है। इसे खिसकाओ और दोनों भुजाओं से इसकी दूरी देखो।') }; },
    view(c) {
      const t = c.t, S = c.st, seg1 = S.task === 'segment';
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(seg1 ? T2('A point on the perpendicular bisector', 'लंब समद्विभाजक पर एक बिंदु') : T2('A point on an angle bisector', 'कोण समद्विभाजक पर एक बिंदु')))}">${bg()}<g data-d="scene"></g></svg>`;
      const side = `${seg1 ? slider('slider:along', t(T2('Move P up or down', 'P को ऊपर-नीचे खिसकाओ')), -4, 4, 0.5, S.v) : slider('slider:along', t(T2('Move P along the line', 'P को रेखा पर खिसकाओ')), 1, 6, 0.5, S.v)}
        <div class="${P}-row">${btn('off', t(T2('Move P off the line', 'P को रेखा से हटाओ')), { cls: 'warm', pressed: false })}</div><div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    calc(S) {
      if (S.task === 'segment') { const x = S.off ? 1.5 : 0, y = S.v; return { x, y, da: Math.hypot(x + 3, y), db: Math.hypot(x - 3, y) }; }
      const a = (S.th / 2 + (S.off ? 12 : 0)) * RAD; return { a, da: S.v * Math.sin(a), db: S.v * Math.sin(S.th * RAD - a) };
    },
    refresh(c) {
      const S = c.st, t = c.t, Q = this.calc(S), eq = Math.abs(Q.da - Q.db) < 1e-9;
      let g = '';
      if (S.task === 'segment') {
        const k = 40, O = [320, 260], A = [O[0] - 3 * k, O[1]], B = [O[0] + 3 * k, O[1]], Pp = [O[0] + Q.x * k, O[1] - Q.y * k];
        g += `<line x1="320" y1="20" x2="320" y2="410" stroke="${PLUM}" stroke-width="2.5" stroke-dasharray="8 6"/>` + seg(A, B, INK, 4) + dot(A, INK) + dot(B, INK) + svgText(A[0] - 18, A[1] + 6, 'A', { size: 18 }) + svgText(B[0] + 18, B[1] + 6, 'B', { size: 18 });
        g += seg(A, Pp, SKY, 3) + seg(B, Pp, SAFF, 3) + dot(Pp, eq ? TEAL : RED, 8) + svgText(Pp[0] + 18, Pp[1] - 8, 'P', { size: 18, fill: eq ? TEAL : RED });
      } else {
        const k = 50, O = [110, 370], a2 = -S.th * RAD, ar = -Q.a;
        const end2 = [O[0] + 8 * k * Math.cos(a2), O[1] + 8 * k * Math.sin(a2)], Pp = [O[0] + S.v * k * Math.cos(ar), O[1] + S.v * k * Math.sin(ar)];
        const f1 = [Pp[0], O[1]], proj = S.v * Math.cos(S.th * RAD - Q.a), f2 = [O[0] + proj * k * Math.cos(a2), O[1] + proj * k * Math.sin(a2)];
        const b = -S.th / 2 * RAD;
        g += `<line x1="${O[0]}" y1="${O[1]}" x2="${fx(O[0] + 8 * k * Math.cos(b), 1)}" y2="${fx(O[1] + 8 * k * Math.sin(b), 1)}" stroke="${PLUM}" stroke-width="2.5" stroke-dasharray="8 6"/>`;
        g += seg(O, [O[0] + 500, O[1]], INK, 4) + seg(O, end2, INK, 4) + dot(O, INK) + svgText(O[0] - 14, O[1] + 24, 'O', { size: 18 });
        g += seg(Pp, f1, SKY, 3) + seg(Pp, f2, SAFF, 3) + dot(f1, SKY, 4) + dot(f2, SAFF, 4) + dot(Pp, eq ? TEAL : RED, 8) + svgText(Pp[0] + 18, Pp[1] - 8, 'P', { size: 18, fill: eq ? TEAL : RED });
      }
      const la = S.task === 'segment' ? `PA = ${cm1(Q.da)} cm` : t(T2(`to arm 1: ${cm1(Q.da)} cm`, `भुजा 1 तक: ${cm1(Q.da)} cm`)), lb = S.task === 'segment' ? `PB = ${cm1(Q.db)} cm` : t(T2(`to arm 2: ${cm1(Q.db)} cm`, `भुजा 2 तक: ${cm1(Q.db)} cm`));
      g += tag(470, 40, la, { bg: 'rgba(3,105,161,.92)', size: 15 }) + tag(470, 76, lb, { bg: 'rgba(232,112,42,.95)', size: 15 });
      g += tag(470, 114, eq ? t(T2('equal', 'बराबर')) : t(T2('not equal', 'बराबर नहीं')), { bg: eq ? 'rgba(15,118,110,.95)' : 'rgba(180,35,24,.92)', size: 15 });
      c.set('scene', g);
      c.sync('slider:along', S.v); c.out('slider:along', cm1(S.v) + ' cm'); c.press('off', S.off);
      c.set('card', esc(t(S.task === 'segment' ? T2('Every point on the perpendicular bisector is the same distance from A and from B.', 'लंब समद्विभाजक का हर बिंदु A और B से बराबर दूरी पर होता है।') : T2('Every point on the angle bisector is the same distance from the two arms.', 'कोण समद्विभाजक का हर बिंदु दोनों भुजाओं से बराबर दूरी पर होता है।'))));
    },
    report(c) { const Q = this.calc(c.st), eq = Math.abs(Q.da - Q.db) < 1e-9; c.emit(eq ? 'equal' : 'unequal'); c.say(eq ? T2(`Both distances are ${cm1(Q.da)} cm.`, `दोनों दूरियाँ ${cm1(Q.da)} cm हैं।`) : T2(`Off the line the distances differ: ${cm1(Q.da)} cm and ${cm1(Q.db)} cm.`, `रेखा से हटकर दूरियाँ अलग हैं: ${cm1(Q.da)} cm और ${cm1(Q.db)} cm।`)); },
    act(c, key) { if (key !== 'off') return; c.st.off = !c.st.off; c.emit(c.st.off ? 'moved-off' : 'moved-on'); this.report(c); },
    input(c, key, v) { if (key !== 'slider:along') return; c.st.v = v; c.emit('moved'); this.report(c); },
    keys() { return { targets: ['slider:along', 'off'], events: ['moved', 'moved-off', 'moved-on', 'equal', 'unequal'] }; },
  };

  // ---------------------------------------------------------------- regular polygons round a point
  const PNAME = { 3: T2('Triangle', 'त्रिभुज'), 4: T2('Square', 'वर्ग'), 5: T2('Pentagon', 'पंचभुज'), 6: T2('Hexagon', 'षट्भुज'), 8: T2('Octagon', 'अष्टभुज'), 10: T2('Decagon', 'दसभुज'), 12: T2('12-gon', '12 भुजाओं वाला') };
  const PCOL = { 3: '#F59E0B', 4: '#0EA5E9', 5: '#A855F7', 6: '#14B8A6', 8: '#F97316', 10: '#EC4899', 12: '#84CC16' };
  const inner = (n) => (n - 2) * 180 / n;
  const pointMode = {
    init(cfg) { const shapes = cfg.shapes || [3, 4, 5, 6, 8]; return { shapes, n: shapes.includes(6) ? 6 : shapes[0], placed: [], gap: false, live: T2('Pick a regular shape and place copies round the red point.', 'एक सम आकार चुनो और उसकी प्रतियाँ लाल बिंदु के चारों ओर रखो।') }; },
    view(c) {
      const t = c.t, S = c.st;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('Shapes fitted round a point', 'एक बिंदु के चारों ओर जमे आकार')))}">${bg()}<g data-d="scene"></g></svg>`;
      const side = `<div class="${P}-row">${S.shapes.map((n) => chip('shape:' + n, t(PNAME[n]) + ' ' + fx(inner(n), 1).replace('.0', '') + '°', false, PCOL[n])).join('')}</div>
        <div class="${P}-row">${btn('add', t(T2('Add one', 'एक जोड़ो')))}${btn('fill', t(T2('Keep adding', 'जोड़ते जाओ')), { cls: 'warm' })}${btn('reset', t(T2('Clear', 'मिटाओ')), { icon: ICON.reset, cls: 'alt' })}</div><div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    sum(S) { return S.placed.reduce((s, p) => s + inner(p.n), 0); },
    refresh(c) {
      const S = c.st, t = c.t, C = [320, 205], s = 66;
      let g = '', phi = 0;
      S.placed.forEach((p) => {
        const a = inner(p.n), pts = [[0, 0]]; let d = phi, x = 0, y = 0;
        for (let i = 1; i < p.n; i++) { x += s * Math.cos(d * RAD); y += s * Math.sin(d * RAD); pts.push([x, y]); d += 360 / p.n; }
        const age = S._t - p.born, kk = c.reduced() ? 1 : clamp(age / 0.45, 0, 1);
        if (age >= 0) {
          const sc = 0.25 + 0.75 * ease(kk), scr = pts.map((q) => [C[0] + q[0] * sc, C[1] - q[1] * sc]), m = (phi + a / 2) * RAD;
          g += `<polygon points="${poly(scr)}" fill="${PCOL[p.n]}" fill-opacity="${fx(0.35 + 0.4 * kk, 2)}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
          if (kk >= 1) g += svgText(C[0] + 34 * Math.cos(m), C[1] - 34 * Math.sin(m) + 5, fx(a, 1).replace('.0', '') + '°', { size: 13, fill: INK });
        }
        phi += a;
      });
      const tot = this.sum(S);
      if (S.gap && tot < 360 - 1e-9) {
        const r = 90, p0 = [C[0] + r * Math.cos(phi * RAD), C[1] - r * Math.sin(phi * RAD)], p1 = [C[0] + r, C[1]];
        g += `<path d="M${C[0]} ${C[1]} L${fx(p0[0], 1)} ${fx(p0[1], 1)} A${r} ${r} 0 ${360 - tot > 180 ? 1 : 0} 1 ${p1[0]} ${p1[1]} Z" fill="rgba(180,35,24,.25)" stroke="${RED}" stroke-width="2" stroke-dasharray="6 4" class="${P}-pulse"/>`;
        const m = (tot + (360 - tot) / 2) * RAD; g += tag(C[0] + 120 * Math.cos(m), C[1] - 120 * Math.sin(m) + 5, t(T2(`gap ${fx(360 - tot, 1).replace('.0', '')}°`, `ख़ाली ${fx(360 - tot, 1).replace('.0', '')}°`)), { bg: 'rgba(180,35,24,.92)' });
      }
      g += `<circle cx="${C[0]}" cy="${C[1]}" r="6" fill="${RED}" stroke="#fff" stroke-width="2"/>`;
      g += tag(320, 404, t(T2(`Angles round the point: ${fx(tot, 1).replace('.0', '')}° of 360°`, `बिंदु के चारों ओर कोण: 360° में से ${fx(tot, 1).replace('.0', '')}°`)), { bg: Math.abs(tot - 360) < 1e-9 ? 'rgba(15,118,110,.95)' : 'rgba(15,23,42,.78)', size: 15 });
      c.set('scene', g);
      S.shapes.forEach((n) => c.press('shape:' + n, S.n === n));
      const n = S.n;
      c.set('card', esc(t(T2(`Each angle of a regular ${PNAME[n].en.toLowerCase()} = (${n} − 2) × 180° ÷ ${n} = ${fx(inner(n), 1).replace('.0', '')}°. ${360 % inner(n) === 0 ? `360 ÷ ${inner(n)} = ${360 / inner(n)}, a whole number.` : `360 ÷ ${fx(inner(n), 1).replace('.0', '')} is not a whole number.`}`, `सम ${PNAME[n].hi} का हर कोण = (${n} − 2) × 180° ÷ ${n} = ${fx(inner(n), 1).replace('.0', '')}°। ${360 % inner(n) === 0 ? `360 ÷ ${inner(n)} = ${360 / inner(n)}, एक पूरी संख्या।` : `360 ÷ ${fx(inner(n), 1).replace('.0', '')} पूरी संख्या नहीं है।`}`))));
    },
    place(c, n, delay) { c.st.placed.push({ n, born: c.st._t + delay }); },
    finish(c) {
      const S = c.st, tot = this.sum(S);
      if (Math.abs(tot - 360) < 1e-9) { const same = S.placed.every((p) => p.n === S.placed[0].n); c.emit('full'); c.emit(same ? 'full:' + S.placed[0].n : 'full:mixed'); c.say(same ? T2(`${S.placed.length} copies fill the space round the point exactly: ${S.placed.length} × ${fx(inner(S.n), 1).replace('.0', '')}° = 360°.`, `${S.placed.length} प्रतियाँ बिंदु के चारों ओर की जगह ठीक भर देती हैं: ${S.placed.length} × ${fx(inner(S.n), 1).replace('.0', '')}° = 360°।`) : T2('Different shapes, and the angles still add to exactly 360°.', 'अलग-अलग आकार, फिर भी कोणों का जोड़ ठीक 360° है।')); return true; }
      return false;
    },
    act(c, key) {
      const S = c.st;
      if (key === 'reset') { S.placed = []; S.gap = false; c.emit('cleared'); c.say(T2('Cleared. The point is empty again.', 'मिटा दिया। बिंदु के चारों ओर फिर ख़ाली है।')); return; }
      if (key.startsWith('shape:')) { S.n = +key.slice(6); c.emit('picked:' + S.n); c.say(T2(`${PNAME[S.n].en}: each angle is ${fx(inner(S.n), 1).replace('.0', '')}°.`, `${PNAME[S.n].hi}: हर कोण ${fx(inner(S.n), 1).replace('.0', '')}° है।`)); return; }
      const a = inner(S.n);
      if (key === 'add') {
        if (this.sum(S) + a > 360 + 1e-9) { S.gap = true; c.emit('overlap:' + S.n); c.say(T2(`Another ${fx(a, 1).replace('.0', '')}° would overlap: only ${fx(360 - this.sum(S), 1).replace('.0', '')}° is left.`, `एक और ${fx(a, 1).replace('.0', '')}° ऊपर चढ़ जाएगा: सिर्फ़ ${fx(360 - this.sum(S), 1).replace('.0', '')}° बचा है।`)); return; }
        this.place(c, S.n, 0); c.emit('added'); S.gap = false;
        if (!this.finish(c)) c.say(T2(`${fx(this.sum(S), 1).replace('.0', '')}° filled so far.`, `अब तक ${fx(this.sum(S), 1).replace('.0', '')}° भरा।`));
        return;
      }
      if (key === 'fill') {
        let i = 0; while (this.sum(S) + a <= 360 + 1e-9) { this.place(c, S.n, i * 0.3); i++; }
        if (i) c.emit('added');
        if (!this.finish(c)) { S.gap = true; const left = 360 - this.sum(S); c.emit('gap:' + S.n); c.say(T2(`No more ${PNAME[S.n].en.toLowerCase()}s fit. A gap of ${fx(left, 1).replace('.0', '')}° is left, smaller than ${fx(a, 1).replace('.0', '')}°.`, `और ${PNAME[S.n].hi} नहीं समाते। ${fx(left, 1).replace('.0', '')}° की ख़ाली जगह बचती है, जो ${fx(a, 1).replace('.0', '')}° से छोटी है।`)); }
        c.record(T2(`Filled with ${PNAME[S.n].en.toLowerCase()}s`, `${PNAME[S.n].hi} से भरा`));
      }
    },
    input() {},
    keys(cfg) { const sh = cfg.shapes || [3, 4, 5, 6, 8]; return { targets: sh.map((n) => 'shape:' + n).concat(['add', 'fill', 'reset']), events: ['added', 'cleared', 'full', 'full:mixed'].concat(sh.map((n) => 'picked:' + n), sh.map((n) => 'full:' + n), sh.map((n) => 'gap:' + n), sh.map((n) => 'overlap:' + n)) }; },
  };

  // ---------------------------------------------------------------- domino tiling
  const GRIDS = {
    r2x4: { r: 2, c: 4, cut: [], name: T2('2 × 4', '2 × 4') },
    r3x4: { r: 3, c: 4, cut: [], name: T2('3 × 4', '3 × 4') },
    r3x3: { r: 3, c: 3, cut: [], name: T2('3 × 3', '3 × 3') },
    r5x5: { r: 5, c: 5, cut: [], name: T2('5 × 5', '5 × 5') },
    cutadj: { r: 6, c: 6, cut: [[0, 0], [0, 5]], name: T2('6 × 6, two corners of one side cut', '6 × 6, एक तरफ़ के दो कोने कटे') },
    cut: { r: 6, c: 6, cut: [[0, 0], [5, 5]], name: T2('6 × 6, opposite corners cut', '6 × 6, आमने-सामने के कोने कटे') },
    board8: { r: 8, c: 8, cut: [[0, 0], [7, 7]], name: T2('8 × 8, opposite corners cut', '8 × 8, आमने-सामने के कोने कटे') },
  };
  const cellsOf = (G) => { const o = []; for (let i = 0; i < G.r; i++) for (let j = 0; j < G.c; j++) if (!G.cut.some((q) => q[0] === i && q[1] === j)) o.push([i, j]); return o; };
  // depth-first search: always cover the first empty cell, to the right or downward; keeps the best partial cover
  const tile = (G) => {
    const on = {}; cellsOf(G).forEach((q) => { on[q[0] + '-' + q[1]] = true; });
    const order = cellsOf(G), cur = [], used = {}; let best = [], nodes = 0, found = null;
    const go = () => {
      if (found || nodes++ > 200000) return;
      const f = order.find((q) => !used[q[0] + '-' + q[1]]);
      if (!f) { found = cur.slice(); return; }
      if (cur.length > best.length) best = cur.slice();
      const [i, j] = f, k = i + '-' + j;
      [[i, j + 1], [i + 1, j]].forEach((q) => { const kq = q[0] + '-' + q[1]; if (found || !on[kq] || used[kq]) return; used[k] = used[kq] = true; cur.push([f, q]); go(); cur.pop(); used[k] = used[kq] = false; });
    };
    go();
    return { ok: !!found, dom: found || best };
  };
  const dominoMode = {
    init(cfg) { const grids = cfg.grids || ['r3x4', 'r3x3', 'cutadj', 'cut']; return { grids, id: grids[0], dom: [], tried: false, ok: false, colour: false, live: T2('Pick a board, then try to cover it with 1 × 2 dominoes.', 'एक बोर्ड चुनो, फिर उसे 1 × 2 डोमिनो से ढकने की कोशिश करो।') }; },
    view(c) {
      const t = c.t, S = c.st;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A board of squares and dominoes', 'वर्गों का बोर्ड और डोमिनो')))}">${bg()}<g data-d="scene"></g></svg>`;
      const side = `<p class="${P}-h">${esc(t(T2('Board', 'बोर्ड')))}</p><div class="${P}-row">${S.grids.map((id) => chip('grid:' + id, t(GRIDS[id].name), false)).join('')}</div>
        <div class="${P}-row">${btn('auto', t(T2('Cover with dominoes', 'डोमिनो से ढको')))}${btn('colour', t(T2('Colour like a chessboard', 'शतरंज की तरह रंगो')), { cls: 'warm' })}</div>
        <div class="${P}-row">${btn('reset', t(T2('Clear', 'मिटाओ')), { icon: ICON.reset, cls: 'alt' })}</div><div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, G = GRIDS[S.id], cs = Math.min(56, 340 / G.r, 520 / G.c), x0 = (640 - G.c * cs) / 2, y0 = (380 - G.r * cs) / 2 + 6;
      const cells = cellsOf(G), cov = {};
      S.dom.forEach((d, i) => { if (S._t - d.born >= 0 || c.reduced()) { cov[d.a[0] + '-' + d.a[1]] = cov[d.b[0] + '-' + d.b[1]] = i + 1; } });
      let g = '';
      cells.forEach(([i, j]) => { const dark = (i + j) % 2 === 0; g += `<rect x="${fx(x0 + j * cs, 1)}" y="${fx(y0 + i * cs, 1)}" width="${fx(cs, 1)}" height="${fx(cs, 1)}" fill="${S.colour ? (dark ? '#334155' : '#F8FAFC') : '#FBF1D3'}" stroke="${LINE}" stroke-width="1.5"/>`; });
      G.cut.forEach(([i, j]) => { g += `<rect x="${fx(x0 + j * cs + 3, 1)}" y="${fx(y0 + i * cs + 3, 1)}" width="${fx(cs - 6, 1)}" height="${fx(cs - 6, 1)}" fill="none" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="4 4"/>`; });
      const allIn = S.dom.every((d) => S._t - d.born >= 0) || c.reduced();
      S.dom.forEach((d) => {
        if (S._t - d.born < 0 && !c.reduced()) return;
        const r0 = Math.min(d.a[0], d.b[0]), c0 = Math.min(d.a[1], d.b[1]), h = d.a[0] !== d.b[0];
        g += `<rect x="${fx(x0 + c0 * cs + 4, 1)}" y="${fx(y0 + r0 * cs + 4, 1)}" width="${fx((h ? 1 : 2) * cs - 8, 1)}" height="${fx((h ? 2 : 1) * cs - 8, 1)}" rx="7" fill="${h ? 'rgba(232,112,42,.78)' : 'rgba(15,118,110,.78)'}" stroke="${INK}" stroke-width="2"/>`;
      });
      if (S.tried && !S.ok && allIn) cells.forEach(([i, j]) => { if (!cov[i + '-' + j]) g += `<rect x="${fx(x0 + j * cs + 4, 1)}" y="${fx(y0 + i * cs + 4, 1)}" width="${fx(cs - 8, 1)}" height="${fx(cs - 8, 1)}" rx="6" fill="rgba(180,35,24,.5)" stroke="${RED}" stroke-width="2.5" class="${P}-pulse"/>`; });
      const dk = cells.filter(([i, j]) => (i + j) % 2 === 0).length, lt = cells.length - dk;
      if (S.colour) g += tag(320, 410, t(T2(`dark ${dk}, light ${lt}`, `गहरे ${dk}, हल्के ${lt}`)), { bg: dk === lt ? 'rgba(15,118,110,.95)' : 'rgba(180,35,24,.92)', size: 15 });
      else if (S.tried && allIn) g += tag(320, 410, S.ok ? t(T2(`Covered with ${S.dom.length} dominoes`, `${S.dom.length} डोमिनो से ढक गया`)) : t(T2('Stuck: some squares cannot be covered', 'अटक गए: कुछ वर्ग ढके नहीं जा सकते')), { bg: S.ok ? 'rgba(15,118,110,.95)' : 'rgba(180,35,24,.92)', size: 15 });
      c.set('scene', g);
      S.grids.forEach((id) => c.press('grid:' + id, S.id === id));
      c.set('card', esc(t(T2(`${cells.length} squares. A domino covers 2 squares${S.colour ? ', always one dark and one light' : ''}.`, `${cells.length} वर्ग। एक डोमिनो 2 वर्ग ढकता है${S.colour ? ', हमेशा एक गहरा और एक हल्का' : ''}।`))));
    },
    act(c, key) {
      const S = c.st;
      if (key === 'reset') { S.dom = []; S.tried = false; S.colour = false; c.say(T2('Cleared.', 'मिटा दिया।')); return; }
      if (key.startsWith('grid:')) { S.id = key.slice(5); S.dom = []; S.tried = false; S.colour = false; c.emit('picked:' + S.id); c.say(T2(`Board: ${GRIDS[S.id].name.en}, ${cellsOf(GRIDS[S.id]).length} squares.`, `बोर्ड: ${GRIDS[S.id].name.hi}, ${cellsOf(GRIDS[S.id]).length} वर्ग।`)); return; }
      const G = GRIDS[S.id], cells = cellsOf(G);
      if (key === 'auto') {
        const R = tile(G); S.tried = true; S.ok = R.ok; S.colour = false;
        S.dom = R.dom.map((d, i) => ({ a: d[0], b: d[1], born: S._t + i * 0.07 }));
        c.emit((R.ok ? 'tiled:' : 'stuck:') + S.id);
        c.say(R.ok ? T2(`${cells.length} squares, ${cells.length / 2} dominoes, nothing left over.`, `${cells.length} वर्ग, ${cells.length / 2} डोमिनो, कुछ नहीं बचा।`) : cells.length % 2 ? T2(`${cells.length} is odd, so one square is always left over.`, `${cells.length} विषम है, इसलिए एक वर्ग हमेशा बचेगा।`) : T2('Every way of placing the dominoes gets stuck. Colour the board to see why.', 'डोमिनो रखने का हर तरीका अटक जाता है। क्यों, यह देखने के लिए बोर्ड को रंगो।'));
        c.record(T2(`${G.name.en}: ${R.ok ? 'covered' : 'stuck'}`, `${G.name.hi}: ${R.ok ? 'ढका' : 'अटका'}`));
        return;
      }
      if (key === 'colour') {
        S.colour = true; const dk = cells.filter(([i, j]) => (i + j) % 2 === 0).length, lt = cells.length - dk;
        c.emit('coloured'); c.emit(dk === lt ? 'balanced' : 'unbalanced');
        c.say(dk === lt ? T2(`${dk} dark and ${lt} light: the counts match.`, `${dk} गहरे और ${lt} हल्के: गिनती बराबर है।`) : T2(`${dk} dark but ${lt} light. Each domino covers one of each, so this board can never be covered.`, `${dk} गहरे पर ${lt} हल्के। हर डोमिनो एक-एक ढकता है, इसलिए यह बोर्ड कभी पूरा नहीं ढक सकता।`));
      }
    },
    input() {},
    keys(cfg) { const gr = cfg.grids || ['r3x4', 'r3x3', 'cutadj', 'cut']; return { targets: gr.map((g) => 'grid:' + g).concat(['auto', 'colour', 'reset']), events: ['coloured', 'balanced', 'unbalanced'].concat(gr.map((g) => 'picked:' + g), gr.map((g) => 'tiled:' + g), gr.map((g) => 'stuck:' + g)) }; },
  };

  const IMPL = { twins: twinsMode, 'perp-bisector': perpMode, 'angle-bisector': angleMode, equidistant: equiMode, 'around-point': pointMode, domino: dominoMode };
  const KEYSBY = { twins: ['mode', 'pairs'], 'perp-bisector': ['mode', 'openings'], 'angle-bisector': ['mode', 'angle'], equidistant: ['mode', 'task', 'angle'], 'around-point': ['mode', 'shapes'], domino: ['mode', 'grids'] };
  const listOf = (c, k, ok, lo, hi, e) => { if (c[k] == null) return; if (!Array.isArray(c[k]) || c[k].length < lo || c[k].length > hi || !c[k].every(ok) || new Set(c[k]).size !== c[k].length) e.push(`${k}: ${lo} to ${hi} different allowed values`); };
  NCA_T.register({
    id: TID,
    css: BASE_CSS + CSS,
    validate(c) {
      if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
      if (!MODES.includes(c.mode)) return ['mode: one of ' + MODES.join(', ')];
      const e = checkKeys(c, KEYSBY[c.mode]);
      if (c.mode === 'twins') listOf(c, 'pairs', (p) => !!SHAPES[p], 1, 5, e);
      if (c.mode === 'perp-bisector') { listOf(c, 'openings', (r) => typeof r === 'number' && r >= 1 && r <= 5.5 && Math.abs(r * 2 - Math.round(r * 2)) < 1e-9, 1, 5, e); if (c.openings && !c.openings.some((r) => r > 3)) e.push('openings: include one more than 3 cm, or the arcs never cross'); }
      if (c.mode === 'angle-bisector' && c.angle != null && !(Number.isInteger(c.angle) && c.angle >= 30 && c.angle <= 150 && c.angle % 2 === 0)) e.push('angle: an even whole number of degrees from 30 to 150');
      if (c.mode === 'equidistant') { if (c.task != null && !['segment', 'angle'].includes(c.task)) e.push('task: segment or angle'); if (c.angle != null && !(Number.isInteger(c.angle) && c.angle >= 40 && c.angle <= 120)) e.push('angle: a whole number from 40 to 120'); }
      if (c.mode === 'around-point') listOf(c, 'shapes', (n) => !!PNAME[n], 1, 7, e);
      if (c.mode === 'domino') listOf(c, 'grids', (g) => !!GRIDS[g], 1, 6, e);
      return e;
    },
    keys(c) { const M = IMPL[c && c.mode]; return M ? M.keys(c) : { targets: [], events: [] }; },
    demo: { mode: 'around-point' },
    modes: MODES,
    mount(root, config, api) { return mountKit(root, config, api, IMPL); },
  });
})();
