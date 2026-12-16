// Template: Civic works (Class 7 Social Science: the state and government, infrastructure).
//   state    : switch the four parts of a state (territory, population, government, sovereignty) off and on; take any
//              one away and it stops being a state, with a real example of what that looks like.
//   assign   : one case at a time; send it to the right signboard (types of infrastructure, kinds of road, democracy
//              and republic, ways to be heard...). Each board has an icon; cases stack up under it with the reason.
//   change   : the same, plus an Election button: the elected side changes colour with every election while the
//              permanent side stays (the state and the government; the political and the permanent executive).
//   ladder   : a ladder of levels (kingdom, provinces, districts, villages); open each level and see how one unit at
//              the top splits into many below.
//   transport: a trip to plan; try air, ship, train or road and compare the time (distance / typical speed) and the
//              rough cost for each; the best choice depends on the goods, the distance and the land.
//   signal   : send a voice note and watch it hop from phone to tower to fibre to servers and back; switch the power
//              off and the message gets stuck: communication needs energy infrastructure.
// Config: { mode, title?: {en,hi}, desks?: [{id, label, icon?}] (2-4), cases?: [{id, text, desk, why}] (3-10) (assign,
//           change), stays?: desk id (change), levels?: [{id, label, detail, many?: {en,hi}}] (3-5) (ladder),
//           trips?: [{id, text, km, can: modes, best, why}] (2-5) (transport),
//           hops?: [{id, label, detail, power?: true}] (4-7) (signal) }
// Icons: road, highway, rail, plane, ship, tower, bolt, water, school, hospital, crown, ballot, building, people, land,
//        shield, scroll, phone, megaphone, group, mail, court, map.
(function () {
  'use strict';
  const P = 'sf', TID = 'civicworks';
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

  // ================================================================= Civic works (Class 7 Social Science: state, government, infrastructure)
  const MODES = ['state', 'assign', 'change', 'ladder', 'transport', 'signal'];
  const VB = 'viewBox="0 0 640 400"';
  const INK = '#1C1B1A', SAF = '#E8702A', TEAL = '#0F766E', PLUM = '#6D28D9', RED = '#B42318', SKY = '#0369A1', PAPER = '#FFFDF9', LINE = '#E7E1D6';
  const COLS = [TEAL, SAF, PLUM, SKY];
  const W = {
    again: T2('Start again', 'फिर से शुरू'),
    done: T2('All done! Tap a card in the scene to read it again.', 'सब हो गया! दोबारा पढ़ने के लिए दृश्य में कोई कार्ड छुओ।'),
    right: T2('Right.', 'सही।'),
    notThere: T2('Not there. Read the case again and try another one.', 'वहाँ नहीं। केस फिर पढ़ो और कोई दूसरा चुनो।'),
  };
  const trunc = (s, n) => (s.length > n ? s.slice(0, Math.max(1, n - 1)).trimEnd() + '…' : s);
  // a pill sized for bold text and kept inside the 640-wide scene
  const bpill = (x, y, s, o) => { o = o || {}; const z = o.size || 14, w = Math.max(30, String(s).length * z * 0.64 + 22), h = z + 12, cx = Math.min(634 - w / 2, Math.max(6 + w / 2, x)); return `<g aria-hidden="true"><rect x="${(cx - w / 2).toFixed(1)}" y="${y - h + 5}" width="${w.toFixed(1)}" height="${h}" rx="${h / 2}" fill="${o.bg || 'rgba(15,23,42,.72)'}"/>${svgText(cx, y, s, { size: z, fill: o.fill || '#fff', w: o.w || 700 })}</g>`; };
  const bi = (x) => x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && x.en.trim() && x.hi.trim();
  const ID_RE = /^[a-z0-9-]+$/;
  function zonesOf(n) { const gap = 14, w = (600 - gap * (n - 1)) / n; return Array.from({ length: n }, (_, i) => ({ x: 20 + i * (w + gap), w })); }

  // ---------------------------------------------------------------- small icons, about 44 px, centred on (x, y)
  const ICONS = {
    road: (x, y, c) => `<path d="M${x - 8} ${y - 20} L${x - 20} ${y + 20} M${x + 8} ${y - 20} L${x + 20} ${y + 20}" stroke="${c}" stroke-width="4"/><path d="M${x} ${y - 16} v6 M${x} ${y - 2} v7 M${x} ${y + 12} v8" stroke="${SAF}" stroke-width="3"/>`,
    highway: (x, y, c) => `<path d="M${x - 22} ${y + 18} L${x - 8} ${y - 20} M${x + 22} ${y + 18} L${x + 8} ${y - 20} M${x} ${y - 20} V${y + 18}" stroke="${c}" stroke-width="4"/><rect x="${x - 14}" y="${y - 6}" width="28" height="14" rx="3" fill="${TEAL}"/>`,
    rail: (x, y, c) => `<rect x="${x - 16}" y="${y - 20}" width="32" height="30" rx="6" fill="${c}"/><rect x="${x - 11}" y="${y - 15}" width="22" height="11" rx="2" fill="#fff"/><circle cx="${x - 8}" cy="${y + 4}" r="3" fill="#fff"/><circle cx="${x + 8}" cy="${y + 4}" r="3" fill="#fff"/><path d="M${x - 14} ${y + 20} L${x - 8} ${y + 12} M${x + 14} ${y + 20} L${x + 8} ${y + 12}" stroke="${c}" stroke-width="3"/>`,
    plane: (x, y, c) => `<path d="M${x - 22} ${y + 2} L${x + 18} ${y - 4} q6 0 6 4 q0 4 -6 4 L${x - 22} ${y + 6} z M${x - 2} ${y - 2} L${x - 14} ${y - 20} h7 L${x + 8} ${y - 3} M${x - 2} ${y + 5} L${x - 14} ${y + 20} h7 L${x + 8} ${y + 6} M${x - 22} ${y + 3} L${x - 26} ${y - 8} h5 l6 9" fill="${c}"/>`,
    ship: (x, y, c) => `<path d="M${x - 24} ${y + 4} H${x + 24} L${x + 16} ${y + 18} H${x - 16} z" fill="${c}"/><rect x="${x - 14}" y="${y - 10}" width="12" height="14" fill="${SAF}"/><rect x="${x}" y="${y - 10}" width="12" height="14" fill="${TEAL}"/><rect x="${x - 7}" y="${y - 22}" width="12" height="12" fill="${PLUM}"/>`,
    tower: (x, y, c) => `<path d="M${x} ${y - 14} L${x - 12} ${y + 22} M${x} ${y - 14} L${x + 12} ${y + 22} M${x - 8} ${y + 8} H${x + 8}" stroke="${c}" stroke-width="3"/><path d="M${x - 10} ${y - 20} q-6 6 0 12 M${x + 10} ${y - 20} q6 6 0 12 M${x - 16} ${y - 24} q-9 10 0 20 M${x + 16} ${y - 24} q9 10 0 20" stroke="${SAF}" stroke-width="2.5" fill="none"/>`,
    bolt: (x, y, c) => `<path d="M${x + 4} ${y - 22} L${x - 12} ${y + 2} H${x} L${x - 4} ${y + 22} L${x + 12} ${y - 2} H${x} z" fill="${c}"/>`,
    water: (x, y, c) => `<path d="M${x} ${y - 22} q16 20 16 28 a16 16 0 0 1 -32 0 q0 -8 16 -28 z" fill="${c}"/><path d="M${x - 7} ${y + 6} q0 7 7 8" stroke="#fff" stroke-width="3" fill="none"/>`,
    school: (x, y, c) => `<path d="M${x - 22} ${y - 4} L${x} ${y - 20} L${x + 22} ${y - 4} z" fill="${c}"/><rect x="${x - 18}" y="${y - 4}" width="36" height="24" fill="${c}" opacity=".8"/><rect x="${x - 5}" y="${y + 6}" width="10" height="14" fill="#fff"/><circle cx="${x}" cy="${y - 9}" r="3" fill="#fff"/>`,
    hospital: (x, y, c) => `<rect x="${x - 20}" y="${y - 20}" width="40" height="40" rx="6" fill="${c}"/><path d="M${x} ${y - 12} V${y + 12} M${x - 12} ${y} H${x + 12}" stroke="#fff" stroke-width="7"/>`,
    crown: (x, y, c) => `<path d="M${x - 20} ${y + 12} L${x - 22} ${y - 12} L${x - 10} ${y} L${x} ${y - 18} L${x + 10} ${y} L${x + 22} ${y - 12} L${x + 20} ${y + 12} z" fill="#D69E2E"/><rect x="${x - 20}" y="${y + 12}" width="40" height="7" fill="${c}"/>`,
    ballot: (x, y, c) => `<rect x="${x - 20}" y="${y - 4}" width="40" height="26" rx="4" fill="${c}"/><rect x="${x - 8}" y="${y - 22}" width="16" height="22" fill="#fff" stroke="${c}" stroke-width="2"/><path d="M${x - 4} ${y - 12} l3 4 l6 -8" stroke="${TEAL}" stroke-width="2.5" fill="none"/><rect x="${x - 12}" y="${y - 6}" width="24" height="4" fill="${INK}"/>`,
    building: (x, y, c) => `<path d="M${x - 24} ${y - 8} L${x} ${y - 22} L${x + 24} ${y - 8} z" fill="${c}"/>${[-16, -6, 4, 14].map((d) => `<rect x="${x + d - 2}" y="${y - 6}" width="5" height="22" fill="${c}"/>`).join('')}<rect x="${x - 24}" y="${y + 16}" width="48" height="5" fill="${c}"/>`,
    people: (x, y, c) => [-14, 0, 14].map((d, i) => `<circle cx="${x + d}" cy="${y - 8 + (i === 1 ? -3 : 0)}" r="6" fill="${c}"/><path d="M${x + d - 9} ${y + 16} q9 -22 18 0" fill="${c}"/>`).join(''),
    land: (x, y, c) => `<path d="M${x - 22} ${y + 6} q4 -20 18 -18 q10 -10 20 0 q8 6 4 16 q-6 14 -22 10 q-18 4 -20 -8 z" fill="#86C29A" stroke="${c}" stroke-width="2.5"/><path d="M${x - 6} ${y - 6} q6 8 2 18" stroke="${SKY}" stroke-width="2.5" fill="none"/>`,
    shield: (x, y, c) => `<path d="M${x - 18} ${y - 20} h36 v14 q0 20 -18 28 q-18 -8 -18 -28 z" fill="${c}"/><path d="M${x - 8} ${y - 2} l6 7 l11 -13" stroke="#fff" stroke-width="3.5" fill="none"/>`,
    scroll: (x, y, c) => `<rect x="${x - 16}" y="${y - 20}" width="32" height="40" rx="4" fill="#fff" stroke="${c}" stroke-width="2.5"/>${[-10, -2, 6].map((d) => `<path d="M${x - 9} ${y + d} H${x + 9}" stroke="${c}" stroke-width="2.5"/>`).join('')}`,
    phone: (x, y, c) => `<rect x="${x - 12}" y="${y - 22}" width="24" height="44" rx="5" fill="${c}"/><rect x="${x - 8}" y="${y - 16}" width="16" height="28" rx="2" fill="#fff"/><circle cx="${x}" cy="${y + 17}" r="2" fill="#fff"/>`,
    megaphone: (x, y, c) => `<path d="M${x - 18} ${y - 6} L${x + 14} ${y - 20} V${y + 20} L${x - 18} ${y + 6} z" fill="${c}"/><rect x="${x - 22}" y="${y - 6}" width="6" height="12" fill="${c}"/><path d="M${x + 18} ${y - 8} q6 8 0 16" stroke="${SAF}" stroke-width="3" fill="none"/>`,
    group: (x, y, c) => [-16, -5, 6, 17].map((d) => `<circle cx="${x + d}" cy="${y - 6}" r="5" fill="${c}"/><path d="M${x + d - 7} ${y + 14} q7 -18 14 0" fill="${c}"/>`).join('') + `<rect x="${x - 22}" y="${y - 24}" width="44" height="10" rx="3" fill="${SAF}"/>`,
    mail: (x, y, c) => `<rect x="${x - 22}" y="${y - 14}" width="44" height="30" rx="4" fill="#fff" stroke="${c}" stroke-width="3"/><path d="M${x - 22} ${y - 14} L${x} ${y + 4} L${x + 22} ${y - 14}" stroke="${c}" stroke-width="3" fill="none"/>`,
    court: (x, y, c) => `<path d="M${x} ${y - 22} V${y + 16} M${x - 20} ${y - 12} H${x + 20}" stroke="${c}" stroke-width="3"/><path d="M${x - 26} ${y + 2} q6 -12 12 0 z M${x + 14} ${y + 2} q6 -12 12 0 z" fill="${c}"/><path d="M${x - 20} ${y - 12} L${x - 26} ${y + 2} M${x - 20} ${y - 12} L${x - 14} ${y + 2} M${x + 20} ${y - 12} L${x + 14} ${y + 2} M${x + 20} ${y - 12} L${x + 26} ${y + 2}" stroke="${c}" stroke-width="1.5"/><rect x="${x - 12}" y="${y + 16}" width="24" height="5" fill="${c}"/>`,
    map: (x, y, c) => `<path d="M${x - 22} ${y - 16} l14 -4 l16 4 l14 -4 v32 l-14 4 l-16 -4 l-14 4 z" fill="#fff" stroke="${c}" stroke-width="2.5"/><path d="M${x - 8} ${y - 20} v32 M${x + 8} ${y - 16} v32" stroke="${c}" stroke-width="1.5"/><circle cx="${x + 2}" cy="${y - 2}" r="4" fill="${RED}"/>`,
  };
  const ICON_IDS = Object.keys(ICONS);
  const icon = (id, x, y, c) => `<g aria-hidden="true">${(ICONS[id] || ICONS.scroll)(x, y, c)}</g>`;

  // ---------------------------------------------------------------- assign and change: one case at a time onto a signboard
  function assignMode(withElection) {
    const start = T2('Read the case at the top, then send it to the right board.', 'ऊपर का केस पढ़ो, फिर उसे सही बोर्ड पर भेजो।');
    const M = {
      init() { return { i: 0, placed: {}, tries: {}, first: 0, last: null, wrong: 0, fly: null, term: 1, live: start }; },
      view(c) {
        const t = c.t, cfg = c.cfg;
        const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(cfg.title || T2('Signboards to sort cases onto', 'केस छाँटने के बोर्ड')))}"><rect width="640" height="400" fill="${PAPER}"/><g data-d="scene"></g></svg>`;
        const side = `<p class="${P}-h">${esc(t(cfg.title || T2('Where does each one belong?', 'हर एक कहाँ आएगा?')))}</p><div class="${P}-card" data-d="now"></div><div class="${P}-row">${cfg.desks.map((d) => btn('put:' + d.id, t(d.label), { cls: 'alt' })).join('')}</div>${withElection ? `<div class="${P}-row">${btn('election', t(T2('Hold an election', 'चुनाव कराओ')), { cls: 'warm' })}</div>` : ''}<div class="${P}-card" data-d="why"></div><div class="${P}-row">${btn('again', t(W.again), { cls: 'alt', icon: ICON.reset })}</div>`;
        return { scene, side };
      },
      refresh(c) {
        const S = c.st, t = c.t, cfg = c.cfg, cases = cfg.cases, cur = cases[S.i];
        const Z = zonesOf(cfg.desks.length);
        let g = '';
        cfg.desks.forEach((d, k) => {
          const z = Z[k], cx = z.x + z.w / 2, mine = cases.filter((x) => S.placed[x.id] === d.id);
          const stays = withElection && d.id === cfg.stays;
          const col = withElection ? (stays ? SKY : [SAF, PLUM, TEAL, RED][(S.term - 1) % 4]) : COLS[k % 4];
          g += `<g aria-hidden="true"><rect x="${z.x}" y="150" width="${z.w}" height="246" rx="14" fill="#fff" stroke="${col}" stroke-width="2.5"/><rect x="${z.x}" y="150" width="${z.w}" height="94" rx="14" fill="${col}" opacity=".12"/>${icon(d.icon || (withElection ? (stays ? 'building' : 'people') : 'scroll'), cx, 184, col)}${wrapText(cx, 222, t(d.label), Math.max(10, Math.floor(z.w / 9)), { size: 14, fill: INK })}${svgText(z.x + z.w - 12, 170, String(mine.length), { size: 15, fill: col, anchor: 'end' })}</g>`;
          if (withElection) g += bpill(cx, 146, stays ? t(T2('stays', 'बना रहता है')) : t(T2(`team ${S.term}`, `टीम ${S.term}`)), { size: 12, bg: col });
          mine.forEach((x, j) => {
            const y = 252 + j * 28, n = cases.indexOf(x) + 1, label = n + '. ' + trunc(t(x.text), Math.floor((z.w - 24) / 8.6));
            const fly = S.fly && S.fly.id === x.id;
            const style = fly ? ` style="--dx:${(320 - cx).toFixed(0)}px;--dy:${(64 - y).toFixed(0)}px"` : '';
            g += hit('case:' + x.id, t(x.text), `<g class="${fly ? P + '-fly' : ''}"${style}><rect x="${z.x + 8}" y="${y}" width="${z.w - 16}" height="24" rx="8" fill="#fff" stroke="${col}" stroke-width="2"/>${svgText(z.x + 16, y + 17, label, { size: 13, w: 700, anchor: 'start', fill: INK })}</g>`);
          });
        });
        if (cur) {
          const shake = S.wrong ? ` class="${P}-shake${S.wrong % 2}"` : '';
          g += `<g${shake}><rect x="70" y="14" width="500" height="110" rx="16" fill="#fff" stroke="${INK}" stroke-width="2"/>${bpill(320, 34, t(T2(`Case ${S.i + 1} of ${cases.length}`, `केस ${S.i + 1} / ${cases.length}`)), { size: 12, bg: INK })}${wrapText(320, 66, t(cur.text), 50, { size: 16, w: 700, fill: INK })}</g>`;
        } else g += bpill(320, 76, t(T2('All sorted!', 'सब छँट गया!')), { size: 17, bg: TEAL });
        c.set('scene', g);
        c.set('now', cur ? `<b>${esc(t(T2('Case', 'केस')))} ${S.i + 1} / ${cases.length}</b><br>${esc(t(cur.text))}` : `<b>${esc(t(W.done))}</b>`);
        const L2 = S.last && cases.find((x) => x.id === S.last);
        c.set('why', L2 ? `<b>${esc(t(L2.text))}</b><br>→ ${esc(t(cfg.desks.find((d) => d.id === L2.desk).label))}. ${esc(t(L2.why))}` : esc(t(withElection ? T2('Elections can change who governs. Watch what changes and what stays.', 'चुनाव से शासन करने वाले बदल सकते हैं। देखो क्या बदलता है और क्या बना रहता है।') : T2('Each case belongs on one board. Wrong tries do not count against you.', 'हर केस एक ही बोर्ड पर आता है। ग़लत कोशिश से कुछ नहीं बिगड़ता।'))));
        cfg.desks.forEach((d) => c.dis('put:' + d.id, !cur));
      },
      act(c, key) {
        const S = c.st, cfg = c.cfg, cases = cfg.cases;
        if (key === 'again') { Object.assign(S, M.init()); c.say(start); return; }
        if (key === 'election') {
          S.term++;
          c.emit('elected');
          const st = cfg.desks.find((d) => d.id === cfg.stays), ch = cfg.desks.find((d) => d.id !== cfg.stays);
          c.say(T2(`Election ${S.term - 1} is over: a new team now sits on “${ch.label.en}”, while “${st.label.en}” stays the same.`, `चुनाव ${S.term - 1} पूरा: अब “${ch.label.hi}” पर नई टीम है, जबकि “${st.label.hi}” वैसा ही है।`));
          c.record(T2('Held an election', 'चुनाव कराया'));
          return;
        }
        if (key.startsWith('case:')) { S.last = key.slice(5); S.fly = null; return; }
        if (!key.startsWith('put:')) return;
        const cur = cases[S.i]; if (!cur) return;
        const desk = key.slice(4), lab = cfg.desks.find((d) => d.id === desk);
        if (cur.desk === desk) {
          S.placed[cur.id] = desk; S.last = cur.id; S.fly = { id: cur.id, at: S._t };
          if (!S.tries[cur.id]) S.first++;
          S.i++;
          c.emit('placed:' + cur.id);
          c.say(T2(W.right.en + ' ' + cur.why.en, W.right.hi + ' ' + cur.why.hi));
          c.record(T2(cur.text.en + ' → ' + lab.label.en, cur.text.hi + ' → ' + lab.label.hi));
          if (S.i >= cases.length) { c.emit('all-placed'); c.say(T2(`All ${cases.length} sorted, ${S.first} right on the first try.`, `सभी ${cases.length} छँट गए, ${S.first} पहली बार में सही।`)); }
        } else {
          S.tries[cur.id] = (S.tries[cur.id] || 0) + 1; S.wrong++;
          c.emit('wrong:' + cur.id);
          c.say(S.tries[cur.id] >= 2 ? T2(W.notThere.en + ' Hint: ' + cur.why.en, W.notThere.hi + ' संकेत: ' + cur.why.hi) : W.notThere);
        }
      },
      input() {},
      tick(c) { const S = c.st; if (S.fly && S._t - S.fly.at > 0.8) S.fly = null; },
      keys(cfg) { const cs = cfg.cases || [], ds = cfg.desks || []; return { targets: ds.map((d) => 'put:' + d.id).concat(cs.map((x) => 'case:' + x.id), withElection ? ['election', 'again'] : ['again']), events: cs.map((x) => 'placed:' + x.id).concat(cs.map((x) => 'wrong:' + x.id), ['all-placed'], withElection ? ['elected'] : []) }; },
    };
    return M;
  }
  function checkAssign(c, e) {
    if (!Array.isArray(c.desks) || c.desks.length < 2 || c.desks.length > 4) { e.push('desks: 2 to 4'); return; }
    const ds = new Set();
    c.desks.forEach((d, i) => {
      const w = 'desks ' + (i + 1);
      if (!d || !ID_RE.test(d.id || '') || ds.has(d.id)) e.push(w + ': id (lower-case, unique)'); else ds.add(d.id);
      if (!bi(d && d.label)) e.push(w + ': label {en, hi}'); else if (d.label.en.length > 32) e.push(w + ': label at most 32 characters');
      if (d && d.icon != null && !ICON_IDS.includes(d.icon)) e.push(w + ': icon one of ' + ICON_IDS.join(', '));
    });
    if (!Array.isArray(c.cases) || c.cases.length < 3 || c.cases.length > 10) { e.push('cases: 3 to 10'); return; }
    const cs = new Set();
    c.cases.forEach((x, i) => {
      const w = 'cases ' + (i + 1);
      if (!x || !ID_RE.test(x.id || '') || cs.has(x.id)) e.push(w + ': id (lower-case, unique)'); else cs.add(x.id);
      if (!bi(x && x.text)) e.push(w + ': text {en, hi}'); else if (x.text.en.length > 120) e.push(w + ': text at most 120 characters');
      if (!bi(x && x.why)) e.push(w + ': why {en, hi}');
      if (!ds.has(x && x.desk)) e.push(w + ': desk must be one of the desk ids');
    });
    c.desks.forEach((d) => { if (!c.cases.some((x) => x.desk === d.id)) e.push('desk ' + d.id + ' has no case'); });
  }

  // ---------------------------------------------------------------- state: the four parts
  const PARTS = [
    { id: 'territory', n: T2('Territory', 'भू-भाग'), icon: 'land', x: 150, y: 250, has: T2('A fixed piece of land, with rivers, coast and boundaries agreed with its neighbours.', 'ज़मीन का एक तय टुकड़ा, नदियों, तट और पड़ोसियों से तय सीमाओं के साथ।'), not: T2('No land of its own: a group of people and leaders with nowhere to govern is not a state.', 'अपनी ज़मीन नहीं: जिन लोगों और नेताओं के पास शासन करने की कोई जगह न हो, वह राज्य नहीं है।') },
    { id: 'population', n: T2('Population', 'जनसंख्या'), icon: 'people', x: 270, y: 300, has: T2('People who live there for good and call it home.', 'लोग जो वहाँ स्थायी रूप से रहते हैं और उसे अपना घर कहते हैं।'), not: T2('No people: an empty island has land, but there is no one to govern. Not a state.', 'लोग नहीं: ख़ाली टापू पर ज़मीन है, पर शासन करने के लिए कोई नहीं। राज्य नहीं।') },
    { id: 'government', n: T2('Government', 'सरकार'), icon: 'building', x: 390, y: 250, has: T2('Leaders and officers who make laws, carry them out and settle disputes.', 'नेता और अधिकारी जो क़ानून बनाते, लागू करते और विवाद सुलझाते हैं।'), not: T2('No government: no one makes or carries out laws, and disputes are never settled. Not a state.', 'सरकार नहीं: कोई क़ानून नहीं बनाता या लागू करता, विवाद कभी नहीं सुलझते। राज्य नहीं।') },
    { id: 'sovereignty', n: T2('Sovereignty', 'संप्रभुता'), icon: 'shield', x: 510, y: 300, has: T2('It decides its own matters; no other country can rule it or meddle in its affairs.', 'वह अपने मामले ख़ुद तय करता है; कोई दूसरा देश उस पर शासन या दख़ल नहीं कर सकता।'), not: T2('No sovereignty: a colony is ruled from outside. India under British rule was not a sovereign state; it became one at independence in 1947.', 'संप्रभुता नहीं: उपनिवेश पर बाहर से शासन होता है। अंग्रेज़ी राज में भारत संप्रभु राज्य नहीं था; 1947 में आज़ादी पर बना।') },
  ];
  const stateMode = {
    init() { const on = {}; PARTS.forEach((p) => { on[p.id] = true; }); return { on, last: null, live: T2('All four parts are here, so this is a state. Switch one off to see what happens.', 'चारों हिस्से मौजूद हैं, इसलिए यह एक राज्य है। किसी एक को बंद करके देखो क्या होता है।') }; },
    view(c) {
      const t = c.t;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('The four parts of a state', 'राज्य के चार हिस्से')))}"><rect width="640" height="400" fill="#E3EEF9"/><g data-d="scene"></g></svg>`;
      const side = `<p class="${P}-h">${esc(t(T2('Switch each part off or on', 'हर हिस्से को बंद या चालू करो')))}</p><div class="${P}-row">${PARTS.map((p) => chip('part:' + p.id, t(p.n), true)).join('')}</div><div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, all = PARTS.every((p) => S.on[p.id]);
      let g = `<path d="M60 220 q20 -120 160 -110 q80 -60 190 -20 q130 10 150 110 q30 120 -110 150 q-120 40 -250 10 q-150 -20 -140 -140 z" fill="${S.on.territory ? '#CFE8D5' : '#E2E8F0'}" stroke="${S.on.territory ? TEAL : '#94A3B8'}" stroke-width="4" stroke-dasharray="${S.on.territory ? '0' : '10 8'}"/>`;
      if (S.on.territory) g += `<path d="M200 130 q30 60 0 120 q-20 60 30 120" stroke="${SKY}" stroke-width="5" fill="none" opacity=".6"/>`;
      PARTS.forEach((p) => {
        const on = S.on[p.id], col = on ? INK : '#94A3B8';
        g += hit('part:' + p.id, t(p.n), `<g opacity="${on ? 1 : 0.45}"><circle cx="${p.x}" cy="${p.y - 30}" r="38" fill="#fff" stroke="${on ? SAF : '#94A3B8'}" stroke-width="3" stroke-dasharray="${on ? '0' : '6 5'}"/>${on ? icon(p.icon, p.x, p.y - 30, p.id === 'sovereignty' ? PLUM : p.id === 'government' ? SKY : TEAL) : svgText(p.x, p.y - 18, '?', { size: 34, fill: '#94A3B8' })}</g>${bpill(p.x, p.y + 30, t(p.n), { size: 13, bg: on ? INK : '#94A3B8' })}`);
        void col;
      });
      g += all ? bpill(320, 52, t(T2('This is a state ✓', 'यह एक राज्य है ✓')), { size: 18, bg: TEAL }) : bpill(320, 52, t(T2('Not a state: a part is missing', 'राज्य नहीं: एक हिस्सा ग़ायब है')), { size: 17, bg: RED });
      c.set('scene', g);
      PARTS.forEach((p) => c.press('part:' + p.id, S.on[p.id]));
      const L2 = S.last && PARTS.find((p) => p.id === S.last);
      c.set('card', L2 ? `<b>${esc(t(L2.n))}</b><br>${esc(t(S.on[L2.id] ? L2.has : L2.not))}` : esc(t(T2('A state needs all four: territory, population, government and sovereignty.', 'राज्य को चारों चाहिए: भू-भाग, जनसंख्या, सरकार और संप्रभुता।'))));
    },
    act(c, key) {
      const S = c.st; if (!key.startsWith('part:')) return;
      const p = PARTS.find((x) => x.id === key.slice(5)); if (!p) return;
      S.on[p.id] = !S.on[p.id]; S.last = p.id;
      c.emit((S.on[p.id] ? 'on:' : 'off:') + p.id);
      const all = PARTS.every((x) => S.on[x.id]);
      if (all) c.emit('state');
      c.say(S.on[p.id] ? (all ? T2(p.n.en + ' is back. All four parts: a state again.', p.n.hi + ' वापस। चारों हिस्से: फिर से राज्य।') : T2(p.n.en + ' is back, but another part is still missing.', p.n.hi + ' वापस, पर कोई दूसरा हिस्सा अभी भी ग़ायब है।')) : p.not);
      c.record(T2((S.on[p.id] ? 'Switched on ' : 'Switched off ') + p.n.en, p.n.hi + (S.on[p.id] ? ' चालू' : ' बंद')));
    },
    input() {},
    keys() { return { targets: PARTS.map((p) => 'part:' + p.id), events: PARTS.map((p) => 'off:' + p.id).concat(PARTS.map((p) => 'on:' + p.id), ['state']) }; },
  };

  // ---------------------------------------------------------------- ladder: one unit at the top splits into many below
  const ladderMode = {
    init() { return { open: {}, last: null, live: T2('Tap each level, from the top down, to see how the work is shared.', 'हर स्तर को ऊपर से नीचे की ओर छुओ और देखो काम कैसे बँटता है।') }; },
    view(c) {
      const t = c.t;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(c.cfg.title || T2('Levels from top to bottom', 'ऊपर से नीचे तक के स्तर')))}"><rect width="640" height="400" fill="${PAPER}"/><g data-d="scene"></g></svg>`;
      const side = `<p class="${P}-h">${esc(t(c.cfg.title || T2('Open each level', 'हर स्तर खोलो')))}</p><div class="${P}-row">${c.cfg.levels.map((l) => chip('level:' + l.id, t(l.label), false)).join('')}</div><div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, lv = c.cfg.levels, n = lv.length, rowH = 360 / n;
      let g = '', prev = [320];
      lv.forEach((l, k) => {
        const y = 30 + k * rowH + 22, count = [1, 3, 7, 15, 26][k] || 26, xs = Array.from({ length: count }, (_, i) => (count === 1 ? 320 : 40 + (i * 560) / (count - 1)));
        const on = S.open[l.id], col = COLS[k % 4], r = Math.max(5, 16 - k * 3.2);
        if (on && k) xs.forEach((x, i) => { const px = prev[Math.min(prev.length - 1, Math.floor((i * prev.length) / count))]; g += `<path d="M${px} ${y - rowH + r + 2} L${x} ${y - r}" stroke="${col}" stroke-width="1.6" opacity=".55" class="${P}-grow"/>`; });
        g += hit('level:' + l.id, t(l.label), `<rect x="10" y="${y - rowH / 2 + 4}" width="620" height="${rowH - 8}" rx="10" fill="${on ? col : '#94A3B8'}" opacity="${on ? 0.08 : 0.06}"/>${xs.map((x) => `<circle cx="${x.toFixed(1)}" cy="${y}" r="${r}" fill="${on ? col : '#CBD5E1'}"/>`).join('')}`);
        g += bpill(k === 0 ? 470 : 120, y + (k === 0 ? 6 : -r - 8), t(l.label) + (on && l.many ? ' · ' + t(l.many) : ''), { size: 13, bg: on ? col : '#94A3B8' });
        if (on) prev = xs;
      });
      c.set('scene', g);
      lv.forEach((l) => c.press('level:' + l.id, !!S.open[l.id]));
      const L2 = S.last && lv.find((l) => l.id === S.last);
      c.set('card', L2 ? `<b>${esc(t(L2.label))}</b><br>${esc(t(L2.detail))}` : esc(t(T2('Big units are split into smaller ones so that each part can be looked after closely.', 'बड़ी इकाइयों को छोटी इकाइयों में बाँटा जाता है ताकि हर हिस्से की ठीक से देखभाल हो।'))));
    },
    act(c, key) {
      const S = c.st; if (!key.startsWith('level:')) return;
      const l = c.cfg.levels.find((x) => x.id === key.slice(6)); if (!l) return;
      S.open[l.id] = true; S.last = l.id;
      c.emit('opened:' + l.id);
      c.say(l.detail);
      c.record(T2('Opened ' + l.label.en, l.label.hi + ' खोला'));
      if (c.cfg.levels.every((x) => S.open[x.id])) c.emit('all-opened');
    },
    input() {},
    keys(cfg) { const lv = cfg.levels || []; return { targets: lv.map((l) => 'level:' + l.id), events: lv.map((l) => 'opened:' + l.id).concat(['all-opened']) }; },
  };

  // ---------------------------------------------------------------- transport: time and cost of each way to travel
  const TM = {
    air: { n: T2('Air', 'हवाई जहाज़'), icon: 'plane', kmh: 700, cost: 30, col: SKY },
    ship: { n: T2('Ship', 'जहाज़'), icon: 'ship', kmh: 30, cost: 1, col: PLUM },
    rail: { n: T2('Train', 'रेल'), icon: 'rail', kmh: 60, cost: 2, col: TEAL },
    road: { n: T2('Road', 'सड़क'), icon: 'road', kmh: 50, cost: 5, col: SAF },
  };
  const TM_IDS = Object.keys(TM);
  const hrs = (km, id) => { const h = km / TM[id].kmh; return h < 1 ? T2(Math.max(1, Math.round(h * 60)) + ' min', Math.max(1, Math.round(h * 60)) + ' मिनट') : h < 48 ? T2(fx(h, h < 10 ? 1 : 0) + ' hours', fx(h, h < 10 ? 1 : 0) + ' घंटे') : T2(fx(h / 24, 0) + ' days', fx(h / 24, 0) + ' दिन'); };
  const transportMode = {
    init() { return { i: 0, tried: {}, anim: null, live: T2('Read the trip, then try a way to send it. Compare time and cost.', 'यात्रा पढ़ो, फिर भेजने का कोई तरीक़ा आज़माओ। समय और ख़र्च की तुलना करो।') }; },
    view(c) {
      const t = c.t;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A trip from one place to another', 'एक जगह से दूसरी जगह की यात्रा')))}"><rect width="640" height="400" fill="${PAPER}"/><g data-d="scene"></g></svg>`;
      const side = `<p class="${P}-h">${esc(t(T2('How should it travel?', 'यह कैसे जाए?')))}</p><div class="${P}-card" data-d="now"></div><div class="${P}-row">${TM_IDS.map((m) => btn('mode:' + m, t(TM[m].n), { cls: 'alt' })).join('')}</div><div class="${P}-row">${btn('next', t(T2('Next trip', 'अगली यात्रा')), { cls: 'good' })}${btn('again', t(W.again), { cls: 'alt', icon: ICON.reset })}</div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, trips = c.cfg.trips, tr = trips[S.i], tried = S.tried[tr.id] || {};
      let g = `<rect x="20" y="20" width="600" height="96" rx="14" fill="#fff" stroke="${INK}" stroke-width="2"/>${bpill(320, 40, t(T2(`Trip ${S.i + 1} of ${trips.length} · ${tr.km.toLocaleString('en-IN')} km`, `यात्रा ${S.i + 1} / ${trips.length} · ${tr.km.toLocaleString('en-IN')} किमी`)), { size: 12, bg: INK })}${wrapText(320, 76, t(tr.text), 56, { size: 16, w: 700, fill: INK })}`;
      g += `<path d="M70 190 C200 140 440 240 570 190" stroke="${LINE}" stroke-width="10" fill="none" stroke-linecap="round"/><circle cx="70" cy="190" r="12" fill="${INK}"/><circle cx="570" cy="190" r="12" fill="${RED}"/>${svgText(70, 222, t(T2('Start', 'शुरू')), { size: 13, fill: INK })}${svgText(570, 222, t(T2('Destination', 'मंज़िल')), { size: 13, fill: INK })}`;
      if (S.anim) { const p = clamp(S.anim.p, 0, 1), u = 1 - p; const x = u * u * u * 70 + 3 * u * u * p * 200 + 3 * u * p * p * 440 + p * p * p * 570, y = u * u * u * 190 + 3 * u * u * p * 140 + 3 * u * p * p * 240 + p * p * p * 190; g += `<g transform="translate(0 -6)">${icon(TM[S.anim.m].icon, x, y, TM[S.anim.m].col)}</g>`; }
      g += `<rect x="40" y="250" width="560" height="${30 + 30 * TM_IDS.length}" rx="12" fill="#fff" stroke="${LINE}" stroke-width="2"/>`;
      [T2('Way', 'तरीक़ा'), T2('Time (typical speed)', 'समय (आम रफ़्तार)'), T2('Rough cost', 'मोटा ख़र्च')].forEach((h, k) => { g += svgText([110, 320, 520][k], 272, t(h), { size: 13, fill: '#57534E' }); });
      TM_IDS.forEach((m, k) => {
        const y = 302 + k * 30, d = tried[m], can = tr.can.includes(m);
        g += svgText(110, y, t(TM[m].n), { size: 14, fill: TM[m].col });
        g += svgText(320, y, d ? (can ? t(hrs(tr.km, m)) : t(T2('cannot go there', 'वहाँ नहीं जा सकता'))) : '—', { size: 14, fill: INK, w: 600 });
        g += svgText(520, y, d && can ? '₹'.repeat(Math.min(5, Math.max(1, Math.round(Math.log2(TM[m].cost) + 1)))) : '—', { size: 14, fill: d && m === tr.best ? TEAL : INK });
        if (d && m === tr.best) g += `<path d="M590 ${y - 14} l5 7 l10 -13" stroke="${TEAL}" stroke-width="3" fill="none"/>`;
      });
      c.set('scene', g);
      c.set('now', `<b>${esc(t(T2('Trip', 'यात्रा')))} ${S.i + 1}:</b> ${esc(t(tr.text))}${tried[tr.best] ? `<br><b>${esc(t(TM[tr.best].n))} ✓</b> ${esc(t(tr.why))}` : ''}`);
      TM_IDS.forEach((m) => c.press('mode:' + m, !!tried[m]));
      c.dis('next', S.i >= trips.length - 1);
    },
    act(c, key) {
      const S = c.st, trips = c.cfg.trips, tr = trips[S.i];
      if (key === 'again') { Object.assign(S, transportMode.init()); return; }
      if (key === 'next') { if (S.i < trips.length - 1) { S.i++; S.anim = null; c.emit('trip:' + trips[S.i].id); c.say(T2('A new trip. Which way suits it best?', 'नई यात्रा। इसके लिए सबसे अच्छा तरीक़ा कौन-सा?')); } return; }
      if (!key.startsWith('mode:')) return;
      const m = key.slice(5); if (!TM[m]) return;
      (S.tried[tr.id] = S.tried[tr.id] || {})[m] = true;
      c.emit('tried:' + m);
      if (!tr.can.includes(m)) { c.emit('nope:' + m); c.say(T2(`${TM[m].n.en} cannot make this trip.`, `${TM[m].n.hi} से यह यात्रा नहीं हो सकती।`)); S.anim = null; return; }
      S.anim = { m, p: 0 };
      if (m === tr.best) { c.emit('best:' + tr.id); c.say(T2(`${TM[m].n.en}: about ${hrs(tr.km, m).en}. ${tr.why.en}`, `${TM[m].n.hi}: लगभग ${hrs(tr.km, m).hi}। ${tr.why.hi}`)); }
      else c.say(T2(`${TM[m].n.en}: about ${hrs(tr.km, m).en}. It works, but is it the best choice here? Compare time and cost.`, `${TM[m].n.hi}: लगभग ${hrs(tr.km, m).hi}। चलेगा, पर क्या यहाँ सबसे अच्छा है? समय और ख़र्च मिलाओ।`));
      c.record(T2('Tried ' + TM[m].n.en, TM[m].n.hi + ' आज़माया'));
    },
    tick(c, dt) { const S = c.st; if (S.anim && S.anim.p < 1) S.anim.p = Math.min(1, S.anim.p + dt * (c.reduced() ? 10 : 0.8)); },
    input() {},
    keys(cfg) { const tr = cfg.trips || []; return { targets: TM_IDS.map((m) => 'mode:' + m).concat(['next', 'again']), events: TM_IDS.map((m) => 'tried:' + m).concat(TM_IDS.map((m) => 'nope:' + m), tr.map((x) => 'best:' + x.id), tr.map((x) => 'trip:' + x.id)) }; },
  };

  // ---------------------------------------------------------------- signal: a voice note hopping through infrastructure
  const signalMode = {
    init() { return { power: true, sent: false, p: 0, last: null, stuck: false, done: false, live: T2('Press Send and follow the voice note.', 'भेजो दबाओ और वॉइस नोट के पीछे चलो।') }; },
    view(c) {
      const t = c.t;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A message travelling through towers, cables and servers', 'टावर, केबल और सर्वर से जाता संदेश')))}"><rect width="640" height="400" fill="#0B1B33"/><g data-d="scene"></g></svg>`;
      const side = `<p class="${P}-h">${esc(t(T2('Send a voice note', 'वॉइस नोट भेजो')))}</p><div class="${P}-row">${btn('send', t(T2('Send', 'भेजो')), { cls: 'good', icon: ICON.play })}${chip('toggle:power', t(T2('Electricity on', 'बिजली चालू')), true)}</div><div class="${P}-row">${c.cfg.hops.map((h) => chip('hop:' + h.id, t(h.label), false)).join('')}</div><div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, hops = c.cfg.hops, n = hops.length;
      const pos = hops.map((h, i) => [50 + (i * 540) / (n - 1), 200 + (i % 2 ? -70 : 50)]);
      let g = `<path d="${pos.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(0) + ' ' + p[1]).join(' ')}" stroke="#334155" stroke-width="6" fill="none"/>`;
      const reached = S.p * (n - 1);
      if (S.sent) g += `<path d="${pos.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(0) + ' ' + p[1]).join(' ')}" stroke="${SAF}" stroke-width="3" fill="none" class="${P}-dash" stroke-dasharray="8 8" opacity=".8"/>`;
      hops.forEach((h, i) => {
        const [x, y] = pos[i], dark = h.power && !S.power, lit = S.sent && reached >= i - 0.01;
        const ic = /phone/.test(h.id) ? 'phone' : /tower/.test(h.id) ? 'tower' : /sat/.test(h.id) ? 'tower' : /fibre|cable/.test(h.id) ? 'mail' : /server|data/.test(h.id) ? 'building' : /power|bolt|elec/.test(h.id) ? 'bolt' : 'scroll';
        g += hit('hop:' + h.id, t(h.label), `<circle cx="${x}" cy="${y}" r="34" fill="${dark ? '#1E293B' : lit ? '#FBF1D3' : '#E3EEF9'}" stroke="${dark ? RED : lit ? SAF : '#7DD3FC'}" stroke-width="3"/>${icon(ic, x, y, dark ? '#64748B' : INK)}`);
        g += bpill(x, y + (i % 2 ? -46 : 58), t(h.label), { size: 12, bg: dark ? RED : 'rgba(255,255,255,.18)' });
        if (dark) g += svgText(x, y + 5, '✕', { size: 30, fill: RED });
      });
      if (S.sent && !S.done) { const k = Math.min(n - 2, Math.floor(reached)), f = reached - k, a = pos[k], b = pos[k + 1]; g += `<circle cx="${(a[0] + (b[0] - a[0]) * f).toFixed(1)}" cy="${(a[1] + (b[1] - a[1]) * f).toFixed(1)}" r="10" fill="${SAF}"/>`; }
      if (S.done) g += bpill(320, 375, t(T2('Delivered ✓ in about a second', 'लगभग एक पल में पहुँचा ✓')), { size: 15, bg: TEAL });
      if (S.stuck) g += bpill(320, 375, t(T2('Stuck: no electricity at this step', 'अटक गया: इस कदम पर बिजली नहीं')), { size: 15, bg: RED });
      c.set('scene', g);
      c.press('toggle:power', S.power);
      hops.forEach((h) => c.press('hop:' + h.id, S.last === h.id));
      const L2 = S.last && hops.find((h) => h.id === S.last);
      c.set('card', L2 ? `<b>${esc(t(L2.label))}</b><br>${esc(t(L2.detail))}` : esc(t(T2('A message needs many kinds of infrastructure working together: phones, towers, cables, servers and electricity.', 'एक संदेश के लिए कई ढाँचे साथ काम करते हैं: फ़ोन, टावर, केबल, सर्वर और बिजली।'))));
    },
    act(c, key) {
      const S = c.st, hops = c.cfg.hops;
      if (key === 'send') { S.sent = true; S.p = 0; S.done = false; S.stuck = false; c.emit('sent'); c.say(T2('Sent! Watch it hop from step to step.', 'भेज दिया! देखो यह कैसे एक कदम से दूसरे पर जाता है।')); c.record(T2('Sent a voice note', 'वॉइस नोट भेजा')); return; }
      if (key === 'toggle:power') { S.power = !S.power; c.emit(S.power ? 'power-on' : 'power-off'); c.say(S.power ? T2('Electricity is back. Send again.', 'बिजली वापस आ गई। फिर से भेजो।') : T2('Power cut! Now press Send and see what happens.', 'बिजली गई! अब भेजो दबाओ और देखो क्या होता है।')); return; }
      if (key.startsWith('hop:')) { const h = hops.find((x) => x.id === key.slice(4)); if (!h) return; S.last = h.id; c.emit('opened:' + h.id); c.say(h.detail); }
    },
    tick(c, dt) {
      const S = c.st, hops = c.cfg.hops, n = hops.length;
      if (!S.sent || S.done || S.stuck) return;
      S.p = Math.min(1, S.p + dt * (c.reduced() ? 4 : 0.32));
      const k = hops.findIndex((h) => h.power);
      if (!S.power && k >= 0 && S.p * (n - 1) >= k) { S.p = k / (n - 1); S.stuck = true; c.emit('stuck'); c.say(T2(`The message stops at “${hops[k].label.en}”: without electricity the tower cannot pass it on.`, `संदेश “${hops[k].label.hi}” पर रुक गया: बिजली के बिना टावर उसे आगे नहीं भेज सकता।`)); return; }
      if (S.p >= 1) { S.done = true; c.emit('delivered'); c.say(T2('Delivered! It crossed every step in about a second.', 'पहुँच गया! इसने हर कदम लगभग एक पल में पार किया।')); }
    },
    input() {},
    keys(cfg) { const h = cfg.hops || []; return { targets: ['send', 'toggle:power'].concat(h.map((x) => 'hop:' + x.id)), events: ['sent', 'delivered', 'stuck', 'power-on', 'power-off'].concat(h.map((x) => 'opened:' + x.id)) }; },
  };

  const CSS = BASE_CSS + `
.${P}-fly{animation:${P}-fly .7s cubic-bezier(.2,.8,.3,1) both}
@keyframes ${P}-fly{from{transform:translate(var(--dx),var(--dy));opacity:.3}}
.${P}-shake0{animation:${P}-sh0 .45s}
.${P}-shake1{animation:${P}-sh1 .45s}
@keyframes ${P}-sh0{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
@keyframes ${P}-sh1{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
.${P}-grow{stroke-dasharray:400;animation:${P}-grow 1s ease-out both}
@keyframes ${P}-grow{from{stroke-dashoffset:400}to{stroke-dashoffset:0}}
@media (prefers-reduced-motion:reduce){.${P}-fly,.${P}-shake0,.${P}-shake1,.${P}-grow{animation:none}}
`;
  const IMPL = { state: stateMode, assign: assignMode(false), change: assignMode(true), ladder: ladderMode, transport: transportMode, signal: signalMode };
  const ALLOWED = { state: [], assign: ['title', 'desks', 'cases'], change: ['title', 'desks', 'cases', 'stays'], ladder: ['title', 'levels'], transport: ['trips'], signal: ['hops'] };
  NCA_T.register({
    id: TID,
    css: CSS,
    validate(c) {
      if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
      if (!MODES.includes(c.mode)) return ['mode: one of ' + MODES.join(', ')];
      const e = checkKeys(c, ['mode'].concat(ALLOWED[c.mode]));
      if (c.title != null && !bi(c.title)) e.push('title: {en, hi}');
      if (c.mode === 'assign' || c.mode === 'change') checkAssign(c, e);
      if (c.mode === 'change') { if (!Array.isArray(c.desks) || c.desks.length !== 2) e.push('change: exactly 2 desks'); else if (!c.desks.some((d) => d.id === c.stays)) e.push('stays: the id of the desk that stays after an election'); }
      if (c.mode === 'ladder') {
        if (!Array.isArray(c.levels) || c.levels.length < 3 || c.levels.length > 5) e.push('levels: 3 to 5, top first');
        else { const ids = new Set(); c.levels.forEach((l, i) => { if (!l || !ID_RE.test(l.id || '') || ids.has(l.id)) e.push(`levels ${i + 1}: id`); else ids.add(l.id); if (!bi(l && l.label)) e.push(`levels ${i + 1}: label {en, hi}`); if (!bi(l && l.detail)) e.push(`levels ${i + 1}: detail {en, hi}`); if (l && l.many != null && !bi(l.many)) e.push(`levels ${i + 1}: many {en, hi}`); }); }
      }
      if (c.mode === 'transport') {
        if (!Array.isArray(c.trips) || c.trips.length < 2 || c.trips.length > 5) e.push('trips: 2 to 5');
        else { const ids = new Set(); c.trips.forEach((x, i) => { const w = 'trips ' + (i + 1); if (!x || !ID_RE.test(x.id || '') || ids.has(x.id)) e.push(w + ': id'); else ids.add(x.id); if (!bi(x && x.text)) e.push(w + ': text {en, hi}'); if (!bi(x && x.why)) e.push(w + ': why {en, hi}'); if (!(x && Number.isFinite(x.km) && x.km > 0 && x.km < 20000)) e.push(w + ': km 1 to 20000'); if (!(x && Array.isArray(x.can) && x.can.length && x.can.every((m) => TM[m]))) e.push(w + ': can: list of ' + TM_IDS.join(', ')); else if (!x.can.includes(x.best)) e.push(w + ': best must be one of can'); }); }
      }
      if (c.mode === 'signal') {
        if (!Array.isArray(c.hops) || c.hops.length < 4 || c.hops.length > 7) e.push('hops: 4 to 7, in order');
        else { const ids = new Set(); c.hops.forEach((h, i) => { if (!h || !ID_RE.test(h.id || '') || ids.has(h.id)) e.push(`hops ${i + 1}: id`); else ids.add(h.id); if (!bi(h && h.label)) e.push(`hops ${i + 1}: label {en, hi}`); if (!bi(h && h.detail)) e.push(`hops ${i + 1}: detail {en, hi}`); }); if (c.hops.filter((h) => h && h.power).length > 1) e.push('hops: at most one hop with power: true'); if (c.hops[0] && c.hops[0].power) e.push('hops: the first hop cannot need power'); }
      }
      return e;
    },
    keys(c) { const M = IMPL[c && c.mode]; return M ? M.keys(c || {}) : { targets: [], events: [] }; },
    demo: { mode: 'state' },
    modes: MODES,
    mount(root, config, api) { return mountKit(root, config, api, IMPL); },
  });
})();
