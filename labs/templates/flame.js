// Template: Flame (Class 7 Science, Changes Around Us: physical and chemical). Every view follows a simple model,
// not a script:
//   triangle : fuel on a tray, a match, a glass jar, water and tongs. Fuel temperature heads for what the match
//              (or the fire itself) can give; it catches fire only above its ignition temperature (paper < cloth <
//              wood < coal) with enough oxygen. Under a jar the fire uses up the oxygen and goes out; water cools the
//              fuel below its ignition temperature (and keeps it near 100 degrees C until it dries); taking the fuel
//              away ends it. A live fire triangle greys the missing side.
//   candle   : wax near the wick melts and drips, then hardens (physical); burning wax vapour gives water drops and
//              soot on a cold plate and turns lime water milky (carbon dioxide): new substances (chemical).
//   changes  : do a change and try to undo it: melting ice, dissolving salt, melting wax come back; burning paper,
//              curdling milk, boiling an egg, rusting and chopping do not. Each is marked physical or chemical.
//   timeline : a time slider from minutes to months over a banana, milk set as curd, milk left out, cooked rice and
//              an iron gate; a fridge slows the spoiling; leaving the pan on the stove burns the food.
// Config: { mode, fuels?: ids (triangle), fuel?: starting fuel id (triangle), changes?: ids (changes) }
(function () {
  'use strict';
  const P = 'fm', TID = 'flame';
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

  // ================================================================= Flame: changes around us (Class 7, chapter 5)
  // triangle : the fire triangle. Fuel temperature follows the match (or the fire's own heat); fire starts only above
  //            the fuel's ignition temperature with oxygen above about 16 %; a jar, water or tongs each remove one side.
  // candle   : a burning candle shows physical changes (melting, dripping, hardening) and chemical ones (water, soot,
  //            carbon dioxide from the burning vapour).
  // changes  : do a change, then try to undo it.
  // timeline : wanted and unwanted changes over time, with a fridge and a stove.
  const MODES = ['triangle', 'candle', 'changes', 'timeline'];
  const VB = 'viewBox="0 0 640 400"';
  const CSS = BASE_CSS + `
.${P}-btn.big{flex:1 1 140px}
.${P}-tag{display:inline-block;padding:1px 8px;border-radius:999px;font-size:12.5px;font-weight:800;white-space:nowrap}
.${P}-tag.ph{background:#DBEAFE;color:#1E3A8A}.${P}-tag.ch{background:#FFE4D6;color:#9A3412}
.${P}-tag.ok{background:#DCFCE7;color:#14532D}.${P}-tag.no{background:#FEE2E2;color:#7F1D1D}.${P}-tag.mid{background:#F1F5F9;color:#334155}
.${P}-warn{border-left:5px solid #DC2626}
`;
  const DEG = (v) => T2(`${Math.round(v)} °C`, `${Math.round(v)} डिग्री से.`);

  // ---------------------------------------------------------------- shared drawing
  // A flame with its base at (x, y), h px tall; t gives a soft flicker (still under reduced motion).
  function flameG(x, y, h, t, o) {
    o = o || {};
    if (h < 1) return '';
    const f = o.still ? 1 : 1 + 0.07 * Math.sin(t * 11 + x) + 0.04 * Math.sin(t * 23.7 + x * 0.3);
    const H = h * f, w = h * (o.wide || 0.34);
    const tear = (s, dy) => { const hh = H * s, ww = w * s, yb = y - dy; return `M${fx(x, 1)} ${fx(yb - hh, 1)}C${fx(x + ww * 0.95, 1)} ${fx(yb - hh * 0.5, 1)} ${fx(x + ww, 1)} ${fx(yb - hh * 0.08, 1)} ${fx(x, 1)} ${fx(yb, 1)}C${fx(x - ww, 1)} ${fx(yb - hh * 0.08, 1)} ${fx(x - ww * 0.95, 1)} ${fx(yb - hh * 0.5, 1)} ${fx(x, 1)} ${fx(yb - hh, 1)}Z`; };
    return `<g aria-hidden="true">${o.gid ? `<circle cx="${fx(x, 1)}" cy="${fx(y - H * 0.45, 1)}" r="${fx(H * (o.glow || 1.2), 1)}" fill="url(#${o.gid})"/>` : ''}<path d="${tear(1, 0)}" fill="${o.smoky ? '#EA580C' : '#F97316'}"/><path d="${tear(0.72, H * 0.02)}" fill="#FBBF24"/><path d="${tear(0.42, H * 0.03)}" fill="#FEF3C7"/>${o.blue ? `<ellipse cx="${fx(x, 1)}" cy="${fx(y - H * 0.07, 1)}" rx="${fx(w * 0.5, 1)}" ry="${fx(H * 0.09, 1)}" fill="#3B82F6" opacity=".85"/>` : ''}</g>`;
  }
  function smokeG(x, y, t, a, col, rise) {
    rise = rise || 110;
    if (a <= 0.01) return '';
    let g = '';
    for (let i = 0; i < 5; i++) { const p = (t * 0.35 + i / 5) % 1; g += `<circle cx="${fx(x + Math.sin(p * 6 + i) * 14 * p, 1)}" cy="${fx(y - p * rise, 1)}" r="${fx(7 + p * 20 * rise / 110, 1)}" fill="${col || '#94A3B8'}" opacity="${fx(a * 0.45 * (1 - p), 2)}"/>`; }
    return `<g aria-hidden="true">${g}</g>`;
  }
  function steamG(x, y, t, a) {
    if (a <= 0.01) return '';
    let g = '';
    for (let i = 0; i < 3; i++) { const p = (t * 0.5 + i / 3) % 1, xx = x - 16 + i * 16; g += `<path d="M${xx} ${fx(y - p * 50, 1)}q6 -8 0 -16q-6 -8 0 -16" fill="none" stroke="#E2E8F0" stroke-width="3" stroke-linecap="round" opacity="${fx(a * (1 - p), 2)}"/>`; }
    return `<g aria-hidden="true">${g}</g>`;
  }
  const snowG = (x, y, s, col) => `<g transform="translate(${x} ${y}) scale(${s || 1})" stroke="${col || '#0284C7'}" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M0 -10V10M-8.7 -5L8.7 5M-8.7 5L8.7 -5"/><path d="M-3 -8l3 2 3 -2M-3 8l3 -2 3 2" fill="none"/></g>`;
  const sunG = (x, y) => { let r = ''; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; r += `<path d="M${fx(x + Math.cos(a) * 22, 1)} ${fx(y + Math.sin(a) * 22, 1)}L${fx(x + Math.cos(a) * 30, 1)} ${fx(y + Math.sin(a) * 30, 1)}"/>`; } return `<g aria-hidden="true" stroke="#F59E0B" stroke-width="4" stroke-linecap="round">${r}<circle cx="${x}" cy="${y}" r="16" fill="#FACC15" stroke="none"/></g>`; };
  // like the kit's pill, but sized for wider fonts so text never spills out
  const pl = (x, y, s, o) => { o = o || {}; const z = o.size || 14, w = Math.max(30, String(s).length * z * 0.62 + 20), h = z + 12; return `<g aria-hidden="true"><rect x="${fx(x - w / 2, 1)}" y="${y - h + 5}" width="${fx(w, 1)}" height="${h}" rx="${h / 2}" fill="${o.bg || 'rgba(15,23,42,.72)'}"/>${svgText(x, y, s, { size: z, fill: o.fill || '#fff', w: o.w || 700 })}</g>`; };
  const GLOW = (id) => `<defs><radialGradient id="${id}"><stop offset="0" stop-color="#FFE8A3" stop-opacity=".55"/><stop offset=".5" stop-color="#FDBA74" stop-opacity=".16"/><stop offset="1" stop-color="#FDBA74" stop-opacity="0"/></radialGradient></defs>`;
  const tagH = (cls, s) => `<span class="${P}-tag ${cls}">${esc(s)}</span>`;

  // ================================================================= triangle (fire triangle)
  // ign: rough ignition temperature in degrees C (paper < cloth < wood < coal); rate: how fast it burns away.
  const FUEL = {
    paper: { n: T2('Paper', 'काग़ज़'), ign: 230, rate: 0.03 },
    cloth: { n: T2('Cotton cloth', 'सूती कपड़ा'), ign: 260, rate: 0.02 },
    wood: { n: T2('Wood', 'लकड़ी'), ign: 300, rate: 0.01 },
    coal: { n: T2('Coal', 'कोयला'), ign: 400, rate: 0.005 },
  };
  const FUEL_IDS = Object.keys(FUEL);
  const O2_MIN = 16; // below about 16 % oxygen most flames go out
  const TCX = 230; // centre of the tray
  function fuelArt(id, amt, ch, t, lit) {
    const k = 0.55 + 0.45 * amt, dark = (col) => mixHex(col, '#1C1917', clamp(ch, 0, 0.85));
    let g = '';
    if (id === 'paper') {
      [[-52, 0, 30], [-8, -6, 36], [40, 0, 30], [12, -34, 26], [-34, -30, 24]].forEach(([x, y, r], i) => {
        const R = r * k; g += `<path d="M${x - R} ${y}l${R * 0.4} ${-R * 0.9} ${R * 0.8} ${-R * 0.3} ${R * 0.7} ${R * 0.5} ${R * 0.1} ${R * 0.7}z" fill="${dark(i % 2 ? '#F8FAFC' : '#E2E8F0')}" stroke="${dark('#94A3B8')}" stroke-width="1.5"/><path d="M${x - R * 0.5} ${y - R * 0.4}l${R * 0.6} ${-R * 0.2}" stroke="${dark('#94A3B8')}" stroke-width="1.2"/>`;
      });
    } else if (id === 'cloth') {
      const w = 80 * k;
      g += `<path d="M${-w} 0C${-w * 0.7} ${-40 * k} ${-w * 0.2} ${-20 * k} 0 ${-44 * k}S${w * 0.6} ${-30 * k} ${w} 0z" fill="${dark('#93C5FD')}" stroke="${dark('#1D4ED8')}" stroke-width="1.5"/>`;
      for (let i = -2; i <= 2; i++) g += `<path d="M${i * w * 0.32} ${-4}q${6} ${-18 * k} ${-4} ${-34 * k}" stroke="${dark('#BFDBFE')}" stroke-width="3" fill="none"/>`;
    } else if (id === 'wood') {
      [[-6, -14, -10], [6, -14, 10], [0, -40, 0]].forEach(([x, y, rot]) => {
        g += `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-70 * k}" y="-11" width="${140 * k}" height="22" rx="10" fill="${dark('#A16207')}" stroke="${dark('#713F12')}" stroke-width="2"/><ellipse cx="${70 * k - 4}" cy="0" rx="7" ry="10" fill="${dark('#FCD34D')}" stroke="${dark('#713F12')}" stroke-width="2"/></g>`;
      });
    } else {
      [[-50, -2, 18], [-18, -4, 22], [18, -2, 20], [50, -2, 16], [-32, -28, 17], [4, -32, 19], [36, -26, 15]].forEach(([x, y, r]) => {
        const R = r * k; g += `<path d="M${x - R} ${y}l${R * 0.3} ${-R} ${R} ${-R * 0.3} ${R * 0.7} ${R * 0.8} ${-R * 0.2} ${R * 0.5}z" fill="#1C1917" stroke="#44403C" stroke-width="1.5"/>`;
        if (lit) g += `<path d="M${x - R * 0.5} ${y - R * 0.4}l${R * 0.4} ${-R * 0.4} ${R * 0.5} ${R * 0.3}" fill="none" stroke="#EF4444" stroke-width="3" opacity="${fx(0.65 + 0.3 * Math.sin(t * 5 + x), 2)}"/>`;
      });
    }
    return g;
  }
  function triG(c, has, lit) {
    const t = c.t, A = [530, 70], Bl = [448, 206], Br = [612, 206];
    const side = (p, q, on, col) => `<path d="M${p[0]} ${p[1]}L${q[0]} ${q[1]}" stroke="${on ? col : '#64748B'}" stroke-width="${on ? 11 : 6}" stroke-linecap="round"${on ? '' : ' stroke-dasharray="2 12"'}/>`;
    let g = `<rect x="424" y="16" width="208" height="300" rx="16" fill="#0F172A" opacity=".78"/>` + svgText(528, 42, t(T2('Fire triangle', 'अग्नि त्रिकोण')), { size: 15, fill: '#F8FAFC' });
    g += side(A, Bl, has.fuel, '#D97706') + side(A, Br, has.heat, '#DC2626') + side(Bl, Br, has.oxygen, '#0EA5E9');
    g += pl(462, 134, t(T2('Fuel', 'ईंधन')), { size: 13, bg: has.fuel ? '#B45309' : '#475569' });
    g += pl(598, 134, t(T2('Heat', 'ऊष्मा')), { size: 13, bg: has.heat ? '#B91C1C' : '#475569' });
    g += pl(530, 232, t(T2('Oxygen', 'ऑक्सीजन')), { size: 13, bg: has.oxygen ? '#0369A1' : '#475569' });
    g += lit ? flameG(530, 186, 50, c.st._t, { still: c.reduced(), gid: c.uid + 'g', glow: 1 }) : `<path d="M516 150l28 28M544 150l-28 28" stroke="#64748B" stroke-width="5" stroke-linecap="round"/>`;
    return g;
  }
  const triangleMode = {
    init(cfg) {
      const list = cfg.fuels || ['paper', 'cloth', 'wood', 'coal'], fuel = cfg.fuel || list[0];
      return { list, fuel, amt: 1, char: 0, temp: 25, heat: 0, lit: false, jar: false, jarA: 0, o2: 21, wet: 0, waterA: 0, remA: 0, smoke: 0, how: null, live: T2('A fire needs fuel, oxygen and heat. Move the match closer to heat the fuel.', 'आग को ईंधन, ऑक्सीजन और ऊष्मा चाहिए। ईंधन गर्म करने के लिए माचिस पास लाओ।') };
    },
    view(c) {
      const t = c.t, S = c.st;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('Fuel on a tray with a match, a glass jar and a fire triangle', 'ट्रे पर ईंधन, माचिस, काँच का जार और अग्नि त्रिकोण')))}"><rect width="640" height="400" fill="#1E293B"/>${GLOW(c.uid + 'g')}<rect y="318" width="640" height="82" fill="#7C5A3A"/><rect y="318" width="640" height="6" fill="#A47148"/><g data-d="scene"></g></svg>`;
      const side = `<p class="${P}-h">${esc(t(T2('Fuel', 'ईंधन')))}</p><div class="${P}-row">${S.list.map((id) => chip('fuel:' + id, t(FUEL[id].n), false)).join('')}</div>
        ${slider('slider:heat', t(T2('Match flame: move it closer', 'माचिस की लौ: पास लाओ')), 0, 10, 1, 0)}
        <div class="${P}-row">${btn('jar', t(T2('Cover with a glass jar', 'काँच के जार से ढको')), { pressed: false })}${btn('water', t(T2('Pour water', 'पानी डालो')), { cls: 'alt' })}${btn('remove', t(T2('Take the fuel away', 'ईंधन हटाओ')), { cls: 'alt' })}</div>
        ${meter('temp', t(T2('Fuel temperature', 'ईंधन का तापमान')))}${meter('o2', t(T2('Oxygen in the air around it', 'आसपास की हवा में ऑक्सीजन')))}
        <div class="${P}-card" data-d="card"></div>
        <div class="${P}-card ${P}-warn">${esc(t(T2('Safety: never pour water on an electrical fire or a burning oil pan. Water carries electricity, and burning oil floats on water and spreads. Use sand or a fire extinguisher, and call an adult.', 'सावधान: बिजली की आग या जलते तेल की कड़ाही पर कभी पानी मत डालो। पानी से बिजली बहती है, और जलता तेल पानी पर तैरकर फैल जाता है। रेत या अग्निशामक इस्तेमाल करो, और किसी बड़े को बुलाओ।')))}</div>`;
      return { scene, side };
    },
    tick(c, dt) {
      const S = c.st, F = S.fuel && FUEL[S.fuel];
      const fac = clamp((S.o2 - O2_MIN) / 4, 0, 1);
      if (S.jar) { if (S.lit) S.o2 = Math.max(12, S.o2 - dt * (0.9 + 1.4 * fac)); } else S.o2 = Math.min(21, S.o2 + dt * 4);
      S.jarA = clamp(S.jarA + (S.jar ? dt : -dt) * 2.5, 0, 1);
      let target = 25;
      if (F && S.remA === 0) target = S.lit ? 560 + 80 * fac : (S.heat > 0 ? 25 + S.heat * 55 : 25);
      if (S.wet > 0) { target = Math.min(target, 100); if (S.temp > 96 && S.heat > 0) S.wet = Math.max(0, S.wet - dt * (0.1 + S.heat * 0.08)); }
      S.temp += (target - S.temp) * Math.min(1, dt / (target > S.temp ? 0.35 : 1.2));
      if (S.lit && F) { S.amt = Math.max(0.45, S.amt - dt * F.rate * (0.3 + fac)); S.char = Math.min(0.8, S.char + dt * F.rate * 2); }
      if (S.waterA > 0) S.waterA = Math.max(0, S.waterA - dt / 1.4);
      if (S.smoke > 0) S.smoke = Math.max(0, S.smoke - dt / 3);
      if (S.remA > 0) { S.remA = Math.min(1, S.remA + dt * 1.6); if (S.remA >= 1) { S.fuel = null; S.remA = 0; } }
      // what the fire does now
      if (S.lit) {
        if (!S.fuel || S.remA > 0.25) fireOut(c, 'fuel');
        else if (S.o2 < O2_MIN) fireOut(c, 'oxygen');
        else if (S.temp < F.ign - 5) fireOut(c, 'cool');
      } else if (F && S.remA === 0 && S.wet <= 0 && S.o2 >= O2_MIN + 0.5 && S.temp >= F.ign) {
        S.lit = true; S.how = null; c.emit('lit'); c.emit('lit:' + S.fuel);
        c.say(T2(`${F.n.en} catches fire at about ${F.ign} °C. Now the fire makes its own heat, so it keeps burning without the match.`, `${F.n.hi} लगभग ${F.ign} डिग्री सेल्सियस पर आग पकड़ लेता है। अब आग अपनी ऊष्मा ख़ुद बनाती है, इसलिए माचिस के बिना भी जलती रहती है।`));
        c.record(T2('Lit the ' + F.n.en.toLowerCase(), F.n.hi + ' जलाया'));
      }
    },
    refresh(c) {
      const S = c.st, t = c.t, F = S.fuel && FUEL[S.fuel], T = S._t, rm = c.reduced();
      const fac = clamp((S.o2 - O2_MIN) / 4, 0, 1);
      let g = '';
      // thermometer for the fuel
      const tx = 44, top = 74, bot = 300, max = 700, ty = (v) => bot - clamp(v / max, 0, 1) * (bot - top);
      g += svgText(tx, 56, t(T2('Fuel', 'ईंधन')), { size: 12, fill: '#E2E8F0' });
      g += `<rect x="${tx - 9}" y="${top - 8}" width="18" height="${bot - top + 16}" rx="9" fill="#F8FAFC" stroke="#94A3B8" stroke-width="2"/><circle cx="${tx}" cy="${bot + 18}" r="15" fill="#DC2626" stroke="#94A3B8" stroke-width="2"/><rect x="${tx - 4}" y="${fx(ty(S.temp), 1)}" width="8" height="${fx(bot + 10 - ty(S.temp), 1)}" fill="#DC2626"/>`;
      [0, 300, 600].forEach((m) => { g += svgText(tx - 14, ty(m) + 4, String(m), { size: 11, anchor: 'end', fill: '#CBD5E1', w: 600 }); });
      if (F) g += `<path d="M${tx - 13} ${fx(ty(F.ign), 1)}h40" stroke="#FACC15" stroke-width="3" stroke-dasharray="5 4"/>` + svgText(tx + 30, ty(F.ign) + 4, String(F.ign), { size: 12, anchor: 'start', fill: '#FACC15' });
      // tray and fuel
      g += `<path d="M${TCX - 112} 300h224l-14 18h-196z" fill="#94A3B8"/><rect x="${TCX - 116}" y="294" width="232" height="8" rx="4" fill="#CBD5E1"/>`;
      if (F) {
        const dx = S.remA * 150;
        g += `<g transform="translate(${TCX + dx} 296)" opacity="${fx(1 - S.remA * 0.9, 2)}">${fuelArt(S.fuel, S.amt, S.char, T, S.lit)}</g>`;
        if (S.wet > 0) g += `<g opacity="${fx(0.2 + 0.5 * S.wet, 2)}"><ellipse cx="${TCX + dx}" cy="282" rx="86" ry="22" fill="#38BDF8" opacity=".35"/>${[-50, -20, 14, 44].map((x, i) => `<circle cx="${TCX + dx + x}" cy="${264 + (i % 2) * 14}" r="4" fill="#BAE6FD"/>`).join('')}</g>`;
        if (S.remA > 0) g += `<g transform="translate(${TCX + dx + 40} 262)"><path d="M0 0L110 -40M0 14L110 -26" stroke="#475569" stroke-width="6" stroke-linecap="round"/></g>`;
        if (S.lit) {
          const n = S.fuel === 'coal' ? [-40, 0, 38] : [-56, -20, 18, 54];
          const base = S.fuel === 'coal' ? 34 : S.fuel === 'paper' ? 84 : 70;
          n.forEach((x, i) => { g += flameG(TCX + x, 290 - (i % 2) * 18, base * fac * (0.55 + 0.45 * S.amt) * (i % 2 ? 1.15 : 0.9), T + i, { still: rm }); });
          g = `<ellipse cx="${TCX}" cy="240" rx="170" ry="130" fill="url(#${c.uid}g)" opacity="${fx(fac, 2)}"/>` + g + smokeG(TCX, 180, T, 0.25 * fac, '#64748B');
        }
        if (S.wet > 0 && S.temp > 90) g += steamG(TCX, 240, T, S.wet);
      } else {
        g += pl(TCX, 280, t(T2('No fuel on the tray', 'ट्रे पर ईंधन नहीं')), { size: 14 });
      }
      g += smokeG(TCX, 230, T, S.smoke);
      // the match
      if (S.heat > 0 && !S.jar && F && !S.lit) {
        const mx = TCX + 104 - S.heat * 6, my = 286;
        g += `<path d="M${mx} ${my}L${mx + 96} ${my + 46}" stroke="#D6A15B" stroke-width="7" stroke-linecap="round"/><circle cx="${mx}" cy="${my}" r="6" fill="#7F1D1D"/>` + flameG(mx - 2, my + 2, 16 + S.heat * 1.6, T, { still: rm, wide: 0.4 });
      }
      // water from a jug
      if (S.waterA > 0) {
        const a = S.waterA;
        g += `<g transform="translate(${TCX + 70} 90) rotate(-35)"><path d="M-26 -30h44l-4 60h-36z" fill="#94A3B8" stroke="#475569" stroke-width="2"/><path d="M18 -26l14 -6" stroke="#475569" stroke-width="4"/></g>`;
        g += `<path d="M${TCX + 52} 92C${TCX + 40} 140 ${TCX + 10} 200 ${TCX} 260" stroke="#38BDF8" stroke-width="${fx(10 * a, 1)}" fill="none" opacity=".85" stroke-linecap="round"/>`;
      }
      // the glass jar
      if (S.jarA > 0) {
        const jy = (1 - ease(S.jarA)) * -230;
        g += `<g transform="translate(0 ${fx(jy, 1)})"><path d="M${TCX - 120} 312V178a120 72 0 0 1 240 0V312" fill="#E0F2FE" fill-opacity=".16" stroke="#E0F2FE" stroke-opacity=".75" stroke-width="4"/><path d="M${TCX - 96} 290V190" stroke="#fff" stroke-opacity=".35" stroke-width="8" stroke-linecap="round"/><rect x="${TCX - 22}" y="96" width="44" height="14" rx="7" fill="#E0F2FE" fill-opacity=".5"/></g>`;
      }
      // status
      const has = { fuel: !!F && S.remA < 0.25, heat: !!F && S.temp >= (F ? F.ign : 999) && S.wet <= 0, oxygen: S.o2 >= O2_MIN };
      let msg, bg = 'rgba(15,23,42,.8)';
      if (S.lit) { msg = T2('Burning', 'जल रहा है'); bg = 'rgba(194,65,12,.95)'; }
      else if (S.how === 'oxygen') msg = T2('Out: no oxygen left', 'बुझ गई: ऑक्सीजन ख़त्म');
      else if (S.how === 'cool') msg = T2('Out: cooled by water', 'बुझ गई: पानी ने ठंडा किया');
      else if (S.how === 'fuel') msg = T2('Out: no fuel', 'बुझ गई: ईंधन नहीं');
      else if (!F) msg = T2('Pick a fuel', 'कोई ईंधन चुनो');
      else if (S.wet > 0) msg = T2('Wet: it must dry first', 'गीला है: पहले सूखना होगा');
      else msg = S.heat > 0 ? T2('Heating, not yet burning', 'गर्म हो रहा है, अभी जला नहीं') : T2('Not burning', 'जल नहीं रहा');
      g += pl(TCX, 40, t(msg), { size: 16, bg });
      // fire triangle and oxygen gauge
      g += triG(c, has, S.lit);
      const ox = 446, ow = 164, frac = clamp(S.o2 / 21, 0, 1), mk = ox + ow * O2_MIN / 21;
      g += svgText(528, 266, t(T2('Oxygen', 'ऑक्सीजन')) + ' ' + fx(S.o2, 0) + ' %', { size: 13, fill: '#E2E8F0' });
      g += `<rect x="${ox}" y="276" width="${ow}" height="14" rx="7" fill="#334155"/><rect x="${ox}" y="276" width="${fx(ow * frac, 1)}" height="14" rx="7" fill="${S.o2 >= O2_MIN ? '#38BDF8' : '#64748B'}"/><path d="M${fx(mk, 1)} 270v26" stroke="#FACC15" stroke-width="3"/>`;
      g += svgText(528, 308, t(T2('yellow mark: too little to burn', 'पीला निशान: जलने के लिए बहुत कम')), { size: 11, fill: '#CBD5E1', w: 600 });
      c.set('scene', g);
      c.sync('slider:heat', S.heat); c.out('slider:heat', S.heat ? t(T2('heats to about ', 'लगभग ')) + t(DEG(25 + S.heat * 55)) : t(T2('put away', 'दूर रखी')));
      c.press('jar', S.jar);
      S.list.forEach((x) => c.press('fuel:' + x, S.fuel === x));
      c.dis('water', !F); c.dis('remove', !F);
      c.meter('temp', S.temp / 700, t(DEG(S.temp)), S.temp >= (F ? F.ign : 999) ? 'linear-gradient(90deg,#F59E0B,#DC2626)' : 'linear-gradient(90deg,#60A5FA,#F59E0B)');
      c.meter('o2', S.o2 / 21, fx(S.o2, 0) + ' %', S.o2 >= O2_MIN ? 'linear-gradient(90deg,#38BDF8,#0EA5E9)' : '#94A3B8');
      c.set('card', `<b>${esc(t(T2('Catches fire at about', 'लगभग इस तापमान पर आग पकड़ता है')))}</b><table class="${P}-tbl">${S.list.map((id) => `<tr><td>${esc(t(FUEL[id].n))}</td><td>${esc(t(DEG(FUEL[id].ign)))}</td></tr>`).join('')}</table>${esc(t(T2('This is the ignition temperature. Below it, the fuel does not burn.', 'इसे ज्वलन ताप कहते हैं। इससे कम पर ईंधन नहीं जलता।')))}`);
    },
    act(c, key) {
      const S = c.st;
      if (key.startsWith('fuel:')) {
        const id = key.slice(5); Object.assign(S, { fuel: id, amt: 1, char: 0, temp: 25, heat: 0, lit: false, jar: false, o2: 21, wet: 0, waterA: 0, remA: 0, how: null });
        c.emit('fuel:' + id);
        c.say(T2(`Fresh ${FUEL[id].n.en.toLowerCase()} on the tray. It catches fire at about ${FUEL[id].ign} °C (the yellow line).`, `ट्रे पर नया ${FUEL[id].n.hi}। ये लगभग ${FUEL[id].ign} डिग्री सेल्सियस (पीली रेखा) पर आग पकड़ता है।`));
        return;
      }
      if (key === 'jar') {
        S.jar = !S.jar; S.heat = 0;
        c.emit(S.jar ? 'jar:on' : 'jar:off');
        c.say(S.jar ? (S.lit ? T2('The jar traps the air. Watch the oxygen meter: the fire is using it up.', 'जार हवा को रोक देता है। ऑक्सीजन मीटर देखो: आग उसे ख़र्च कर रही है।') : T2('The jar is on. Nothing is burning, so the oxygen stays the same.', 'जार लग गया। कुछ जल नहीं रहा, इसलिए ऑक्सीजन उतनी ही रहती है।')) : T2('Jar lifted. Fresh air with oxygen comes back.', 'जार हटाया। ऑक्सीजन वाली ताज़ी हवा वापस आ गई।'));
        return;
      }
      if (key === 'water' && S.fuel) {
        S.waterA = 1; S.wet = 1; S.temp = Math.min(S.temp, 45); S.heat = 0;
        c.emit('water');
        c.say(T2('Water takes heat away and cools the fuel far below its ignition temperature.', 'पानी ऊष्मा ले लेता है और ईंधन को उसके ज्वलन ताप से बहुत नीचे ठंडा कर देता है।'));
        return;
      }
      if (key === 'remove' && S.fuel) {
        S.remA = 0.001; S.heat = 0; c.emit('removed');
        if (!S.lit) c.say(T2('The fuel is taken away. Nothing is left to burn.', 'ईंधन हटा दिया। जलने के लिए कुछ नहीं बचा।'));
      }
    },
    input(c, key, v) {
      const S = c.st, F = S.fuel && FUEL[S.fuel];
      S.heat = S.jar ? 0 : v; c.emit('heated');
      if (S.jar && v > 0) c.say(T2('Lift the jar first: the match cannot reach the fuel.', 'पहले जार हटाओ: माचिस ईंधन तक नहीं पहुँच सकती।'));
      if (!F || S.jar) return;
      if (S.lit) { c.emit('lit'); c.emit('lit:' + S.fuel); return; }
      const can = 25 + S.heat * 55;
      if (S.wet > 0) c.say(T2('The wet fuel stays near 100 °C until the water dries off.', 'गीला ईंधन पानी सूखने तक लगभग 100 डिग्री सेल्सियस पर ही रहता है।'));
      else if (S.heat > 0 && can < F.ign) c.say(T2(`This flame heats it to about ${can} °C. ${F.n.en} needs about ${F.ign} °C.`, `ये लौ इसे लगभग ${can} डिग्री सेल्सियस तक गर्म करती है। ${F.n.hi} को लगभग ${F.ign} डिग्री सेल्सियस चाहिए।`));
    },
    keys(cfg) { const list = cfg.fuels || FUEL_IDS; return { targets: list.map((x) => 'fuel:' + x).concat(['slider:heat', 'jar', 'water', 'remove']), events: list.map((x) => 'fuel:' + x).concat(list.map((x) => 'lit:' + x), ['lit', 'out', 'out:oxygen', 'out:cool', 'out:fuel', 'jar:on', 'jar:off', 'water', 'removed', 'heated']) }; },
  };
  function fireOut(c, why) {
    const S = c.st; S.lit = false; S.how = why; S.smoke = 1; S.heat = 0;
    c.emit('out'); c.emit('out:' + why);
    c.say(why === 'oxygen' ? T2('The fire went out: it used up the oxygen under the jar. No oxygen, no fire.', 'आग बुझ गई: इसने जार के अंदर की ऑक्सीजन ख़त्म कर दी। ऑक्सीजन नहीं, तो आग नहीं।')
      : why === 'cool' ? T2('The fire went out: the water cooled the fuel below its ignition temperature.', 'आग बुझ गई: पानी ने ईंधन को उसके ज्वलन ताप से नीचे ठंडा कर दिया।')
        : T2('The fire went out: the fuel was taken away, so nothing was left to burn.', 'आग बुझ गई: ईंधन हटा दिया, इसलिए जलने को कुछ नहीं बचा।'));
    c.record(T2('Fire out (' + why + ')', 'आग बुझी (' + ({ oxygen: 'ऑक्सीजन', cool: 'ठंडा', fuel: 'ईंधन' })[why] + ')'));
  }

  // ================================================================= candle
  const CX = 200, CB = 330; // candle centre and base
  const CROWS = {
    lit: [T2('Heat and light are given out', 'ऊष्मा और प्रकाश निकलते हैं'), 'ch'],
    melt: [T2('Wax near the wick melts', 'बत्ती के पास मोम पिघलता है'), 'ph'],
    solid: [T2('Molten wax hardens again', 'पिघला मोम फिर जम जाता है'), 'ph'],
    water: [T2('Water drops form on the cold plate', 'ठंडी प्लेट पर पानी की बूँदें बनती हैं'), 'ch'],
    soot: [T2('Black soot collects on the plate', 'प्लेट पर काली कालिख जमती है'), 'ch'],
    co2: [T2('Lime water turns milky: carbon dioxide', 'चूने का पानी दूधिया होता है: कार्बन डाइऑक्साइड'), 'ch'],
  };
  const candleMode = {
    init() { return { lit: false, pool: 0, poolHard: 1, H: 150, drips: [], tilt: 0, pt: -1, dew: 0, soot: 0, shelf: null, lt: -1, milk: 0, smoke: 0, em: {}, seen: {}, live: T2('Light the candle and watch closely. Look for changes in the wax and in the flame.', 'मोमबत्ती जलाओ और ध्यान से देखो। मोम और लौ में बदलाव ढूँढो।') }; },
    view(c) {
      const t = c.t;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A candle on a stand with a cold plate and lime water', 'स्टैंड पर मोमबत्ती, ठंडी प्लेट और चूने का पानी')))}"><rect width="640" height="400" fill="#111827"/>${GLOW(c.uid + 'g')}<rect y="340" width="640" height="60" fill="#5B4636"/><rect y="340" width="640" height="5" fill="#7C5E46"/><g data-d="scene"></g></svg>`;
      const side = `<div class="${P}-row">${btn('light', t(T2('Light the candle', 'मोमबत्ती जलाओ')), { cls: 'warm big', pressed: false })}${btn('tilt', t(T2('Tilt it a little', 'थोड़ा तिरछा करो')), { cls: 'alt big' })}</div>
        <div class="${P}-row">${btn('plate', t(T2('Hold a cold plate above', 'ऊपर ठंडी प्लेट रखो')), { cls: 'big' })}${btn('lime', t(T2('Test the gas with lime water', 'गैस को चूने के पानी से जाँचो')), { cls: 'big' })}</div>
        <p class="${P}-h">${esc(t(T2('What you saw', 'तुमने क्या देखा')))}</p><div data-d="table"></div><div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    tick(c, dt) {
      const S = c.st, once = (k, ev, row) => { if (!S.em[k]) { S.em[k] = 1; c.emit(ev); if (row) S.seen[row] = 1; } };
      if (S.lit) {
        S.pool = Math.min(1, S.pool + dt * 0.3); S.poolHard = Math.max(0, S.poolHard - dt * 2); S.H = Math.max(110, S.H - dt * 0.5);
        if (S.pool >= 0.6) { once('melt', 'melted', 'melt'); if (!S.em.meltSay) { S.em.meltSay = 1; c.say(T2('The wax near the wick melts into a pool of liquid wax. It is still wax: a physical change.', 'बत्ती के पास मोम पिघलकर तरल मोम का छोटा तालाब बन गया। ये अब भी मोम है: भौतिक परिवर्तन।')); } }
      } else if (S.pool > 0 && S.poolHard < 1) {
        S.poolHard = Math.min(1, S.poolHard + dt * 0.45);
        if (S.poolHard >= 1) { once('psolid', 'solidified', 'solid'); c.say(T2('The liquid wax pool has hardened again. Still wax: a physical change.', 'तरल मोम फिर से जम गया। अब भी मोम: भौतिक परिवर्तन।')); }
      }
      if (S.tilt > 0) S.tilt = Math.max(0, S.tilt - dt / 1.4);
      S.drips.forEach((d) => {
        if (d.run < 1) d.run = Math.min(1, d.run + dt * 1.2);
        else if (d.hard < 1) { d.hard = Math.min(1, d.hard + dt * 0.6); if (d.hard >= 1) { S.seen.solid = 1; c.emit('solidified'); c.say(T2('The wax drop cooled and became solid again. No new substance: a physical change.', 'मोम की बूँद ठंडी होकर फिर ठोस बन गई। कोई नया पदार्थ नहीं: भौतिक परिवर्तन।')); } }
      });
      if (S.pt >= 0) {
        if (S.lit) S.pt += dt;
        S.dew = clamp((S.pt - 0.2) / 0.8, 0, 1); S.soot = Math.max(S.soot, clamp((S.pt - 1.1) / 1.4, 0, 1));
        if (S.pt >= 1 && !S.em.water) { S.em.water = 1; S.seen.water = 1; c.emit('water'); c.say(T2('Tiny water drops appear under the cold plate. Water is a new substance made when wax burns.', 'ठंडी प्लेट के नीचे पानी की छोटी बूँदें दिखती हैं। पानी एक नया पदार्थ है जो मोम जलने पर बनता है।')); }
        if (S.pt >= 2.3 && !S.em.soot) { S.em.soot = 1; S.seen.soot = 1; c.emit('soot'); c.say(T2('Black soot collects on the plate. It is carbon from wax that did not burn fully.', 'प्लेट पर काली कालिख जमती है। ये मोम का वो कार्बन है जो पूरा नहीं जला।')); }
        if (S.pt >= 4.2) { S.shelf = { dew: S.dew, soot: S.soot }; S.pt = -1; }
      }
      if (S.shelf && S.shelf.dew > 0) S.shelf.dew = Math.max(0, S.shelf.dew - dt * 0.08);
      if (S.lt >= 0) {
        if (S.lit) { S.lt += dt; if (S.lt > 0.5) S.milk = Math.min(1, S.milk + dt * 0.35); }
        if (S.milk >= 0.7 && !S.em.co2) { S.em.co2 = 1; S.seen.co2 = 1; c.emit('co2'); c.say(T2('The lime water turns milky. That shows carbon dioxide, a new gas made by the burning wax.', 'चूने का पानी दूधिया हो गया। इससे पता चलता है कि कार्बन डाइऑक्साइड बनी, जो जलते मोम से बनी नई गैस है।')); }
        if (S.lt >= 5) S.lt = -1;
      }
      if (S.smoke > 0) S.smoke = Math.max(0, S.smoke - dt / 3);
    },
    refresh(c) {
      const S = c.st, t = c.t, T = S._t, rm = c.reduced();
      const yTop = CB - S.H, ang = rm ? (S.tilt > 0 ? -12 : 0) : -14 * Math.sin(Math.PI * S.tilt);
      const liquid = '#FBBF24', solid = '#FEF3C7';
      let g = '';
      if (S.lit) g += `<circle cx="${CX}" cy="${yTop - 40}" r="190" fill="url(#${c.uid}g)"/>`;
      // stand
      g += `<ellipse cx="${CX}" cy="${CB + 4}" rx="92" ry="14" fill="#64748B"/><ellipse cx="${CX}" cy="${CB}" rx="86" ry="11" fill="#94A3B8"/>`;
      S.drips.forEach((d, i) => { if (d.run >= 1) g += `<ellipse cx="${CX + 40 + i * 13}" cy="${CB}" rx="9" ry="4" fill="${mixHex(liquid, solid, d.hard)}"/>`; });
      // candle (it tilts about its base)
      let cg = `<rect x="${CX - 24}" y="${yTop}" width="48" height="${S.H}" rx="5" fill="#FEF9C3"/><rect x="${CX + 10}" y="${yTop}" width="14" height="${S.H}" fill="#FDE68A" opacity=".55"/>`;
      if (S.pool > 0.05) cg += `<ellipse cx="${CX}" cy="${yTop + 3}" rx="${fx(21 * S.pool, 1)}" ry="${fx(5 * S.pool, 1)}" fill="${mixHex(liquid, solid, S.poolHard)}"/>${S.poolHard < 0.5 ? `<ellipse cx="${CX - 6}" cy="${yTop + 2}" rx="${fx(6 * S.pool, 1)}" ry="1.6" fill="#fff" opacity=".7"/>` : ''}`;
      S.drips.forEach((d) => { const len = (S.H - 6) * Math.min(1, d.run); cg += `<path d="M${CX + 23} ${yTop + 2}v${fx(len, 1)}" stroke="${mixHex(liquid, solid, d.hard)}" stroke-width="5" stroke-linecap="round"/>`; if (d.run < 1) cg += `<circle cx="${CX + 24}" cy="${fx(yTop + 4 + len, 1)}" r="4.5" fill="${liquid}"/>`; });
      cg += `<path d="M${CX} ${yTop + 2}v-14" stroke="#1C1917" stroke-width="3" stroke-linecap="round"/>`;
      if (S.lit) cg += flameG(CX, yTop - 10, 56, T, { still: rm, blue: true, smoky: S.pt >= 0 });
      g += `<g transform="rotate(${fx(ang, 2)} ${CX} ${CB})">${cg}</g>`;
      g += smokeG(CX, yTop - 20, T, S.smoke, '#E2E8F0');
      // the cold plate, held above the flame
      const py = yTop - 84;
      if (S.pt >= 0) {
        g += `<path d="M${CX + 70} ${py}L${CX + 230} ${py - 40}" stroke="#475569" stroke-width="6" stroke-linecap="round"/><ellipse cx="${CX}" cy="${py}" rx="72" ry="9" fill="#CBD5E1" stroke="#94A3B8" stroke-width="2"/>`;
        if (S.soot > 0) g += `<ellipse cx="${CX}" cy="${py + 6}" rx="${fx(34 * S.soot, 1)}" ry="${fx(4 * S.soot + 1, 1)}" fill="#111" opacity="${fx(0.4 + 0.6 * S.soot, 2)}"/>`;
        for (let i = 0; i < 9; i++) if (S.dew > i / 9) g += `<circle cx="${CX - 56 + i * 14}" cy="${py + 9 + (i % 2) * 2}" r="2.6" fill="#7DD3FC"/>`;
      }
      // lime water test: funnel above the flame, a tube into a test tube of lime water
      const tubeX = 572;
      if (S.lt >= 0) {
        const fy = yTop - 92;
        g += `<path d="M${CX - 34} ${fy + 22}L${CX - 8} ${fy - 6}V${fy - 30}M${CX + 34} ${fy + 22}L${CX + 8} ${fy - 6}V${fy - 30}" fill="none" stroke="#CBD5E1" stroke-width="3"/><path d="M${CX} ${fy - 30}V64H${tubeX}V292" fill="none" stroke="#CBD5E1" stroke-width="5" stroke-linejoin="round"/>`;
        if (S.lit) for (let i = 0; i < 4; i++) { const p = (T * 0.9 + i / 4) % 1; g += `<circle cx="${tubeX + Math.sin(i * 2 + T * 3) * 6}" cy="${fx(300 - p * 50, 1)}" r="3" fill="#fff" opacity="${fx(0.8 * (1 - p), 2)}"/>`; }
      }
      g += `<path d="M${tubeX - 20} 196V316a20 20 0 0 0 40 0V196" fill="#E0F2FE" fill-opacity=".12" stroke="#CBD5E1" stroke-width="3"/><path d="M${tubeX - 18} 252V316a18 18 0 0 0 36 0V252z" fill="${mixHex('#BAE6FD', '#F8FAFC', S.milk)}" opacity="${fx(0.35 + 0.6 * S.milk, 2)}"/>`;
      g += pl(tubeX, 186, S.milk >= 0.7 ? t(T2('Milky!', 'दूधिया!')) : t(T2('Lime water', 'चूने का पानी')), { size: 12, bg: S.milk >= 0.7 ? 'rgba(15,118,110,.95)' : 'rgba(51,65,85,.9)' });
      // the plate after the test, turned over on the table
      if (S.shelf && S.pt < 0) {
        g += `<ellipse cx="430" cy="326" rx="62" ry="16" fill="#CBD5E1" stroke="#94A3B8" stroke-width="2"/><ellipse cx="430" cy="326" rx="${fx(30 * S.shelf.soot, 1)}" ry="${fx(8 * S.shelf.soot, 1)}" fill="#111" opacity=".9"/>`;
        for (let i = 0; i < 7; i++) if (S.shelf.dew > i / 7) g += `<circle cx="${392 + i * 12}" cy="${318 + (i % 3) * 6}" r="2.6" fill="#7DD3FC"/>`;
        g += pl(430, 300, t(T2('The plate: soot', 'प्लेट: कालिख')) + (S.shelf.dew > 0.2 ? t(T2(' and water', ' और पानी')) : ''), { size: 12 });
      }
      // labels
      if (S.lit && S.pool >= 0.6 && S.pt < 0 && S.lt < 0) g += `<path d="M${CX + 26} ${yTop + 3}H${CX + 74}M${CX + 14} ${yTop - 44}H${CX + 58}" stroke="#E2E8F0" stroke-width="2" stroke-dasharray="3 3"/>` + pl(CX + 150, yTop + 8, t(T2('Liquid wax: physical', 'तरल मोम: भौतिक')), { size: 12, bg: 'rgba(29,78,216,.9)' }) + pl(CX + 150, yTop - 38, t(T2('Wax vapour burns: chemical', 'मोम की वाष्प जलती है: रासायनिक')), { size: 12, bg: 'rgba(194,65,12,.92)' });
      if (!S.lit) g += pl(CX, 40, S.pool > 0 ? t(T2('Put out', 'बुझी हुई')) : t(T2('Not lit yet', 'अभी जली नहीं')), { size: 15 });
      c.set('scene', g);
      c.press('light', S.lit);
      const lb = c.root.querySelector('[data-key="light"] span'); if (lb) { const s = t(S.lit ? T2('Put it out', 'बुझाओ') : T2('Light the candle', 'मोमबत्ती जलाओ')); if (lb.textContent !== s) lb.textContent = s; }
      const rows = Object.keys(CROWS).filter((k) => S.seen[k]);
      c.set('table', rows.length ? `<table class="${P}-tbl">${rows.map((k) => `<tr><td>${esc(t(CROWS[k][0]))}</td><td>${tagH(CROWS[k][1], t(CROWS[k][1] === 'ph' ? T2('Physical', 'भौतिक') : T2('Chemical', 'रासायनिक')))}</td></tr>`).join('')}</table>` : `<div class="${P}-card">${esc(t(T2('Nothing yet. Light the candle.', 'अभी कुछ नहीं। मोमबत्ती जलाओ।')))}</div>`);
      c.set('card', esc(t(T2('Physical change: no new substance, only shape or state changes (melting, hardening). Chemical change: new substances form (water, soot, carbon dioxide).', 'भौतिक परिवर्तन: कोई नया पदार्थ नहीं, सिर्फ़ आकार या अवस्था बदलती है (पिघलना, जमना)। रासायनिक परिवर्तन: नए पदार्थ बनते हैं (पानी, कालिख, कार्बन डाइऑक्साइड)।'))));
    },
    act(c, key) {
      const S = c.st;
      if (key === 'light') {
        S.lit = !S.lit;
        if (S.lit) { S.em.melt = 0; S.em.meltSay = 0; S.seen.lit = 1; c.emit('lit'); c.say(T2('The candle is burning. The flame gives out heat and light.', 'मोमबत्ती जल रही है। लौ ऊष्मा और प्रकाश देती है।')); c.record(T2('Lit the candle', 'मोमबत्ती जलाई')); }
        else { S.em.psolid = 0; S.smoke = 1; S.pt = -1; S.lt = -1; c.emit('out'); c.say(T2('Put out. White smoke rises: wax vapour that is no longer burning. Watch the liquid wax.', 'बुझा दी। सफ़ेद धुआँ उठता है: मोम की वाष्प जो अब नहीं जल रही। तरल मोम को देखो।')); }
        return;
      }
      if (key === 'tilt') {
        if (S.pool < 0.3 || S.poolHard > 0.5) { c.say(T2('There is no liquid wax to drip yet. Let the candle burn for a while.', 'अभी टपकने के लिए तरल मोम नहीं है। मोमबत्ती को थोड़ी देर जलने दो।')); return; }
        S.tilt = 1; if (S.drips.length >= 6) S.drips.shift(); S.drips.push({ run: 0, hard: 0 }); c.emit('dripped');
        c.say(T2('A drop of liquid wax runs down the side. Watch it cool.', 'तरल मोम की एक बूँद किनारे से नीचे बहती है। उसे ठंडा होते देखो।'));
        return;
      }
      if (!S.lit) { c.say(T2('Light the candle first.', 'पहले मोमबत्ती जलाओ।')); return; }
      if (key === 'plate') { S.pt = 0; S.dew = 0; S.soot = 0; S.lt = -1; S.em.water = 0; S.em.soot = 0; c.emit('plate'); c.say(T2('A cold steel plate is held above the flame. Look at its underside.', 'लौ के ऊपर ठंडी स्टील की प्लेट रखी है। इसके नीचे की तरफ़ देखो।')); c.record(T2('Held a cold plate over the flame', 'लौ के ऊपर ठंडी प्लेट रखी')); }
      if (key === 'lime') { S.lt = 0; S.milk = 0; S.pt = -1; S.em.co2 = 0; c.emit('lime'); c.say(T2('The gas from the flame bubbles through clear lime water.', 'लौ से निकली गैस साफ़ चूने के पानी में से बुलबुले बनकर गुज़रती है।')); c.record(T2('Tested the gas with lime water', 'गैस को चूने के पानी से जाँचा')); }
    },
    input() {},
    keys() { return { targets: ['light', 'tilt', 'plate', 'lime'], events: ['lit', 'out', 'melted', 'dripped', 'solidified', 'plate', 'water', 'soot', 'lime', 'co2'] }; },
  };

  // ================================================================= changes (can it be undone?)
  const CHG = {
    ice: { n: T2('Ice melting', 'बर्फ़ का पिघलना'), rev: 1, kind: 'ph', a: T2('Leave it in a warm room', 'गर्म कमरे में रखो'), u: T2('Put it in the freezer', 'फ़्रीज़र में रखो'), s0: T2('Ice cube', 'बर्फ़ का टुकड़ा'), s1: T2('Water', 'पानी'), s2: T2('Ice again', 'फिर से बर्फ़'), why: T2('Melting and freezing change only the state of water. No new substance forms.', 'पिघलने और जमने से सिर्फ़ पानी की अवस्था बदलती है। कोई नया पदार्थ नहीं बनता।') },
    salt: { n: T2('Salt dissolving', 'नमक का घुलना'), rev: 1, kind: 'ph', a: T2('Stir salt into water', 'पानी में नमक घोलो'), u: T2('Heat to dry the water', 'गर्म करके पानी सुखाओ'), s0: T2('Salt and water', 'नमक और पानी'), s1: T2('Salt water', 'नमक का पानी'), s2: T2('Salt back', 'नमक वापस'), why: T2('The salt was there all along in the water. When the water evaporates, the salt is left behind.', 'नमक पानी में ही था। पानी के भाप बनकर उड़ने पर नमक पीछे रह जाता है।') },
    wax: { n: T2('Wax melting', 'मोम का पिघलना'), rev: 1, kind: 'ph', a: T2('Warm it', 'गर्म करो'), u: T2('Let it cool', 'ठंडा होने दो'), s0: T2('Solid wax', 'ठोस मोम'), s1: T2('Liquid wax', 'तरल मोम'), s2: T2('Solid wax again', 'फिर से ठोस मोम'), why: T2('Warm wax melts and cool wax hardens. It is wax all the time, only its shape and state change.', 'गर्म मोम पिघलता है और ठंडा मोम जमता है। ये हर समय मोम ही है, सिर्फ़ आकार और अवस्था बदलती है।') },
    paper: { n: T2('Burning paper', 'काग़ज़ का जलना'), rev: 0, kind: 'ch', a: T2('Burn it (adult nearby)', 'जलाओ (बड़े के साथ)'), u: T2('Try to make paper again', 'फिर से काग़ज़ बनाने की कोशिश करो'), s0: T2('Paper', 'काग़ज़'), s1: T2('Ash and smoke', 'राख और धुआँ'), s2: T2('Still ash', 'अब भी राख'), why: T2('Burning makes new substances: ash, smoke and gases. They cannot be put back together as paper.', 'जलने से नए पदार्थ बनते हैं: राख, धुआँ और गैसें। इन्हें जोड़कर फिर काग़ज़ नहीं बनाया जा सकता।') },
    milk: { n: T2('Milk curdling', 'दूध का फटना'), rev: 0, kind: 'ch', a: T2('Add lemon juice to warm milk', 'गर्म दूध में नींबू का रस डालो'), u: T2('Try to get the milk back', 'दूध वापस लाने की कोशिश करो'), s0: T2('Milk', 'दूध'), s1: T2('Paneer lumps and whey', 'पनीर के टुकड़े और पानी'), s2: T2('Still paneer', 'अब भी पनीर'), why: T2('Lemon juice changes the milk into new substances: paneer lumps and watery whey. Stirring cannot turn them back into milk.', 'नींबू का रस दूध को नए पदार्थों में बदल देता है: पनीर के टुकड़े और पानी जैसा मट्ठा। हिलाने से ये फिर दूध नहीं बनते।') },
    egg: { n: T2('Boiling an egg', 'अंडा उबालना'), rev: 0, kind: 'ch', a: T2('Boil it', 'उबालो'), u: T2('Cool it down', 'ठंडा करो'), s0: T2('Raw egg', 'कच्चा अंडा'), s1: T2('Boiled egg', 'उबला अंडा'), s2: T2('Still boiled', 'अब भी उबला'), why: T2('Heat changes the runny egg into a firm new material. Cooling it does not make it raw again.', 'गर्मी बहते अंडे को एक सख़्त नए पदार्थ में बदल देती है। ठंडा करने से ये फिर कच्चा नहीं होता।') },
    rust: { n: T2('Iron rusting', 'लोहे पर ज़ंग लगना'), rev: 0, kind: 'ch', a: T2('Leave it in damp air', 'नम हवा में छोड़ो'), u: T2('Dry it and wipe it', 'सुखाकर पोंछो'), s0: T2('Shiny iron nail', 'चमकदार लोहे की कील'), s1: T2('Rusty nail', 'ज़ंग लगी कील'), s2: T2('Still rusty, thinner', 'अब भी ज़ंग, पतली'), why: T2('Rust is a new, flaky substance made from iron, oxygen and water. Wiping removes flakes, but the lost iron does not come back.', 'ज़ंग लोहे, ऑक्सीजन और पानी से बना एक नया, भुरभुरा पदार्थ है। पोंछने से पपड़ी हटती है, पर गया हुआ लोहा वापस नहीं आता।') },
    chop: { n: T2('Chopping a carrot', 'गाजर काटना'), rev: 0, kind: 'ph', a: T2('Chop it', 'काटो'), u: T2('Try to join the pieces', 'टुकड़े जोड़ने की कोशिश करो'), s0: T2('Whole carrot', 'पूरी गाजर'), s1: T2('Carrot pieces', 'गाजर के टुकड़े'), s2: T2('Still pieces', 'अब भी टुकड़े'), why: T2('The pieces are still carrot: no new substance, so it is a physical change. But it cannot be undone.', 'टुकड़े अब भी गाजर हैं: कोई नया पदार्थ नहीं, इसलिए ये भौतिक परिवर्तन है। पर इसे उलटा नहीं जा सकता।') },
  };
  const CHG_IDS = Object.keys(CHG);
  // m: how far the change has gone (0 start, 1 done); S.ph: start | doing | done | undoing | undone | stuck; u: undo progress
  function drawChange(id, m, S, T, rm, t) {
    const ph = S.ph, u = S.u, cx = 320;
    let g = '';
    const proc = (kind) => kind === 'sun' ? sunG(540, 96) : kind === 'cold' ? `<rect x="508" y="62" width="64" height="64" rx="14" fill="#E0F2FE" stroke="#38BDF8" stroke-width="3"/>${snowG(540, 94, 1.5)}` : kind === 'fire' ? `<rect x="508" y="62" width="64" height="64" rx="14" fill="#FFF7ED" stroke="#FB923C" stroke-width="3"/>${flameG(540, 116, 40, T, { still: rm })}` : '';
    if (id === 'ice') {
      const cube = 64 * Math.pow(1 - m, 0.7);
      if (ph === 'undoing') g += `<rect x="150" y="120" width="340" height="230" rx="20" fill="#E0F2FE" stroke="#7DD3FC" stroke-width="4"/>${snowG(180, 150)}${snowG(460, 150)}${snowG(460, 320)}`;
      g += `<ellipse cx="${cx}" cy="310" rx="140" ry="20" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="3"/>`;
      if (m > 0.02) g += `<ellipse cx="${cx}" cy="306" rx="${fx(24 + 90 * m, 1)}" ry="${fx(5 + 9 * m, 1)}" fill="#7DD3FC" opacity=".85"/>`;
      if (cube > 2) { const s = cube, x = cx - s / 2, y = 304 - s; g += `<path d="M${fx(x, 1)} ${fx(y, 1)}h${fx(s, 1)}v${fx(s, 1)}h${fx(-s, 1)}z" fill="#DBEAFE" stroke="#93C5FD" stroke-width="2"/><path d="M${fx(x, 1)} ${fx(y, 1)}l${fx(s * 0.3, 1)} ${fx(-s * 0.25, 1)}h${fx(s, 1)}l${fx(-s * 0.3, 1)} ${fx(s * 0.25, 1)}z" fill="#EFF6FF" stroke="#93C5FD" stroke-width="2"/><path d="M${fx(x + s, 1)} ${fx(y, 1)}l${fx(s * 0.3, 1)} ${fx(-s * 0.25, 1)}v${fx(s, 1)}l${fx(-s * 0.3, 1)} ${fx(s * 0.25, 1)}z" fill="#BFDBFE" stroke="#93C5FD" stroke-width="2"/><path d="M${fx(x + s * 0.2, 1)} ${fx(y + s * 0.2, 1)}v${fx(s * 0.4, 1)}" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`; }
      if (ph === 'doing') g += proc('sun'); if (ph === 'undoing') g += proc('cold');
    } else if (id === 'salt') {
      const dry = ph === 'undoing' ? u : ph === 'undone' ? 1 : 0, wl = 196 + 104 * dry;
      g += `<path d="M250 170V300a12 12 0 0 0 12 12h116a12 12 0 0 0 12 -12V170" fill="#E0F2FE" fill-opacity=".25" stroke="#94A3B8" stroke-width="4"/>`;
      if (dry < 0.98) g += `<path d="M253 ${fx(wl, 1)}V300a9 9 0 0 0 9 9h116a9 9 0 0 0 9 -9V${fx(wl, 1)}z" fill="#7DD3FC" opacity=".6"/>`;
      if (ph === 'start' || ph === 'doing') { const left = 1 - (ph === 'doing' ? S.p : 0); g += `<g transform="translate(450 250)"><ellipse rx="40" ry="10" fill="#E2E8F0"/><path d="M-26 -2l26 -22 26 22z" fill="#F8FAFC" stroke="#CBD5E1" opacity="${fx(left, 2)}"/></g>`; if (ph === 'doing') for (let i = 0; i < 14; i++) { const fall = clamp(S.p * 2 - i / 14, 0, 1); if (fall > 0 && fall < 1) g += `<rect x="${280 + (i * 37) % 80}" y="${fx(150 + fall * 140, 1)}" width="5" height="5" fill="#fff" stroke="#94A3B8" opacity="${fx(1 - fall * 0.8, 2)}"/>`; } }
      if (dry > 0.3) for (let i = 0; i < 22; i++) g += `<rect x="${264 + (i * 29) % 112}" y="${300 - (i % 3) * 5}" width="6" height="6" fill="#fff" stroke="#94A3B8" opacity="${fx(clamp((dry - 0.3) * 1.6, 0, 1), 2)}" transform="rotate(${(i * 17) % 40} ${267 + (i * 29) % 112} ${303 - (i % 3) * 5})"/>`;
      if (ph === 'undoing') { g += `<rect x="290" y="318" width="60" height="12" rx="4" fill="#475569"/>` + flameG(320, 318, 26, T, { still: rm, blue: true }) + steamG(320, 160, T, 1 - u * 0.5); g += proc('fire'); }
      if (ph === 'doing') g += `<path d="M${fx(330 + 30 * Math.sin(T * 6), 1)} 150L${fx(320 + 20 * Math.sin(T * 6), 1)} 290" stroke="#64748B" stroke-width="6" stroke-linecap="round"/>`;
    } else if (id === 'wax') {
      const cool = ph === 'undoing' ? u : ph === 'undone' ? 1 : 0, mm = ph === 'undoing' || ph === 'undone' ? 1 : m;
      g += `<path d="M210 250Q320 350 430 250z" fill="#CBD5E1" stroke="#64748B" stroke-width="3"/>`;
      const blockH = 60 * (1 - mm), poolW = 40 + 60 * mm;
      g += `<ellipse cx="${cx}" cy="${fx(270 - 6 * mm, 1)}" rx="${fx(poolW, 1)}" ry="${fx(8 + 10 * mm, 1)}" fill="${mixHex('#FBBF24', '#FEF3C7', mm < 1 ? 0 : cool)}" opacity="${mm > 0.05 ? 1 : 0}"/>`;
      if (blockH > 2) g += `<rect x="${cx - 46}" y="${fx(262 - blockH, 1)}" width="92" height="${fx(blockH + 4, 1)}" rx="6" fill="#FEF3C7" stroke="#E7C98E" stroke-width="2"/>`;
      if (cool < 0.5 && mm > 0.4) g += `<ellipse cx="${cx - 20}" cy="${fx(262 - 6 * mm, 1)}" rx="14" ry="2.5" fill="#fff" opacity=".7"/>`;
      if (ph === 'doing') { g += `<rect x="290" y="318" width="60" height="12" rx="4" fill="#475569"/>` + flameG(320, 318, 22, T, { still: rm, blue: true }); g += proc('fire'); }
      if (ph === 'undoing') g += proc('cold');
    } else if (id === 'paper') {
      const burnt = m, front = 300 - 150 * burnt;
      g += `<rect x="200" y="300" width="240" height="16" rx="4" fill="#94A3B8"/>`;
      if (burnt < 1) g += `<rect x="250" y="150" width="140" height="${fx(Math.max(0, front - 150), 1)}" fill="#F8FAFC" stroke="#CBD5E1"/>` + [0, 1, 2, 3, 4, 5].map((i) => (172 + i * 22 < front ? `<path d="M264 ${172 + i * 22}h112" stroke="#BFDBFE" stroke-width="2"/>` : '')).join('');
      for (let i = 0; i < 16; i++) { if (burnt > i / 18) g += `<path d="M${258 + (i * 47) % 130} ${300 - (i % 4) * 4}l12 -6 10 5 -8 5z" fill="${i % 2 ? '#374151' : '#9CA3AF'}"/>`; }
      if (ph === 'doing') { for (let i = 0; i < 5; i++) g += flameG(262 + i * 29, front + 2, 30 + 10 * Math.sin(i + T * 4), T + i, { still: rm }); g += smokeG(320, front - 30, T, 0.9, '#6B7280'); }
      if (ph === 'done') g += smokeG(320, 260, T, 0.35, '#9CA3AF');
      if (ph === 'undoing' || ph === 'stuck') g += `<g transform="translate(470 210) rotate(${fx(10 * Math.sin(T * 5) * (ph === 'undoing' ? 1 : 0), 1)})"><rect x="-14" y="-40" width="28" height="56" rx="6" fill="#FDE68A" stroke="#B45309" stroke-width="2"/><rect x="-6" y="-52" width="12" height="14" rx="3" fill="#B45309"/></g>`;
    } else if (id === 'milk') {
      const cur = m;
      g += `<path d="M200 200h240l-20 110a16 16 0 0 1 -16 12h-168a16 16 0 0 1 -16 -12z" fill="#CBD5E1" stroke="#64748B" stroke-width="3"/>`;
      g += `<path d="M206 214h228l-17 92a12 12 0 0 1 -12 9h-170a12 12 0 0 1 -12 -9z" fill="${mixHex('#F8FAFC', '#E9E3B4', cur)}"/>`;
      for (let i = 0; i < 12; i++) { if (cur > i / 14) g += `<circle cx="${236 + (i * 41) % 170}" cy="${232 + (i * 23) % 70}" r="${8 + (i % 3) * 3}" fill="#FFFFFF" stroke="#E5E7EB" stroke-width="2"/>`; }
      if (ph === 'doing') { g += `<g transform="translate(470 120)"><path d="M-30 0a30 20 0 1 0 60 0a30 20 0 1 0 -60 0z" fill="#FDE047" stroke="#CA8A04" stroke-width="2"/></g>`; for (let i = 0; i < 3; i++) { const p = (S.p * 3 + i / 3) % 1; g += `<circle cx="${450 - p * 90}" cy="${fx(150 + p * 60, 1)}" r="4" fill="#FDE047"/>`; } }
      if (ph === 'undoing') g += `<path d="M${fx(330 + 40 * Math.sin(T * 6), 1)} 170L${fx(320 + 30 * Math.sin(T * 6), 1)} 290" stroke="#64748B" stroke-width="6" stroke-linecap="round"/>`;
    } else if (id === 'egg') {
      const ck = m;
      const pot = (col) => `<path d="M200 262h240v54a12 12 0 0 1 -12 12h-216a12 12 0 0 1 -12 -12z" fill="#94A3B8"/><rect x="205" y="270" width="230" height="52" fill="${col}" opacity=".8"/><ellipse cx="320" cy="304" rx="22" ry="16" fill="#FFFBEB" stroke="#D6D3D1" stroke-width="2"/>`;
      if (ph === 'doing') { g += pot('#7DD3FC') + flameG(270, 344, 22, T, { still: rm, blue: true }) + flameG(370, 344, 22, T + 1, { still: rm, blue: true }); for (let i = 0; i < 8; i++) { const p = (T * 1.2 + i / 8) % 1; g += `<circle cx="${214 + i * 30}" cy="${fx(318 - p * 46, 1)}" r="4" fill="#fff" opacity="${fx(1 - p, 2)}"/>`; } }
      if (ph === 'undoing') g += pot('#BAE6FD') + snowG(236, 292) + snowG(404, 292);
      g += `<g transform="translate(${cx} ${ph === 'doing' || ph === 'undoing' ? 176 : 215}) scale(${ph === 'doing' || ph === 'undoing' ? 0.8 : 1})"><ellipse rx="92" ry="66" fill="${mixHex('#FEF9C3', '#FFFFFF', ck)}" opacity="${fx(0.45 + 0.55 * ck, 2)}" stroke="#E5E7EB" stroke-width="3"/><circle r="${fx(34 - 4 * ck, 1)}" fill="${mixHex('#F59E0B', '#FCD34D', ck)}"/>${ck < 0.5 ? '<ellipse cx="-10" cy="-12" rx="9" ry="5" fill="#fff" opacity=".7"/>' : ''}</g>`;
    } else if (id === 'rust') {
      const r = m, wiped = ph === 'undoing' ? u : ph === 'stuck' ? 1 : 0, thin = 1 - 0.25 * wiped;
      g += `<g transform="translate(${cx} 230)"><rect x="-150" y="${fx(-9 * thin, 1)}" width="270" height="${fx(18 * thin, 1)}" rx="4" fill="${mixHex('#94A3B8', '#9A3412', r * (1 - 0.4 * wiped))}" stroke="#334155" stroke-width="2"/><rect x="120" y="-30" width="18" height="60" rx="4" fill="${mixHex('#94A3B8', '#9A3412', r * 0.8)}" stroke="#334155" stroke-width="2"/><path d="M-150 -9l-30 9 30 9z" fill="${mixHex('#94A3B8', '#9A3412', r)}" stroke="#334155" stroke-width="2"/>`;
      for (let i = 0; i < 22; i++) { if (r > i / 24 && !(wiped > 0.5 && i % 2)) g += `<circle cx="${-140 + (i * 53) % 255}" cy="${-6 + (i * 7) % 12}" r="${3 + (i % 3)}" fill="#C2410C"/>`; }
      if (wiped > 0) for (let i = 0; i < 8; i++) g += `<path d="M${-120 + i * 30} ${fx(16 + wiped * 60 + (i % 3) * 8, 1)}l7 -3 5 4 -6 3z" fill="#C2410C" opacity="${fx(1 - wiped * 0.5, 2)}"/>`;
      g += '</g>';
      if (ph === 'doing') { for (let i = 0; i < 10; i++) { const p = (T * 0.8 + i / 10) % 1; g += `<path d="M${180 + i * 30} ${fx(120 + p * 70, 1)}v8" stroke="#38BDF8" stroke-width="3" stroke-linecap="round" opacity="${fx(1 - p, 2)}"/>`; } const dd = Math.round(S.p * 30); g += pl(cx, 120, t(T2('Day ' + dd, 'दिन ' + dd)), { size: 13, bg: 'rgba(30,58,138,.85)' }); }
      if (ph === 'undoing') g += `<rect x="${fx(170 + u * 240, 1)}" y="200" width="60" height="50" rx="10" fill="#FDE68A" stroke="#B45309" stroke-width="2"/>`;
    } else if (id === 'chop') {
      const n = 6, gap = (ph === 'undoing' ? 1 - u * 0.8 : ph === 'stuck' ? 0.2 : m) * 14;
      g += `<rect x="150" y="262" width="340" height="40" rx="10" fill="#D6A15B" stroke="#92400E" stroke-width="3"/>`;
      for (let i = 0; i < n; i++) {
        const x0 = 190 + i * 40 + (i - 2.5) * gap, w = 40, h0 = 26 - i * 2.4, h1 = 26 - (i + 1) * 2.4;
        g += `<path d="M${fx(x0, 1)} ${fx(240 - h0, 1)}L${fx(x0 + w, 1)} ${fx(240 - h1, 1)}V${fx(240 + h1, 1)}L${fx(x0, 1)} ${fx(240 + h0, 1)}z" fill="#F97316" stroke="${(m > 0 || ph !== 'start') && i > 0 ? '#9A3412' : '#F97316'}" stroke-width="1.5"/>`;
      }
      g += `<path d="M190 228q-30 -20 -40 -50M190 236q-36 -6 -56 -30M190 244q-24 6 -48 -6" stroke="#16A34A" stroke-width="5" fill="none" stroke-linecap="round" transform="translate(${fx(-2.5 * gap, 1)} 0)"/>`;
      if (ph === 'doing') { const kx = 230 + Math.floor(S.p * 5) * 40 + (Math.floor(S.p * 5) - 2) * gap; g += `<path d="M${fx(kx, 1)} ${fx(130 + 60 * Math.abs(Math.sin(T * 8)), 1)}v70l-16 -10v-60z" fill="#CBD5E1" stroke="#475569" stroke-width="2"/><rect x="${fx(kx - 22, 1)}" y="${fx(104 + 60 * Math.abs(Math.sin(T * 8)), 1)}" width="20" height="30" rx="4" fill="#1F2937"/>`; }
    }
    return g;
  }
  const changesMode = {
    init(cfg) { const list = cfg.changes || ['ice', 'salt', 'wax', 'paper', 'milk', 'egg', 'rust', 'chop']; return { list, cur: list[0], ph: 'start', p: 0, u: 0, res: {}, kinds: {}, live: T2('Pick a change. Do it, then try to undo it.', 'कोई परिवर्तन चुनो। उसे करो, फिर उलटने की कोशिश करो।') }; },
    view(c) {
      const t = c.t, S = c.st;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A change being done and undone', 'होता और उलटता हुआ परिवर्तन')))}"><rect width="640" height="400" fill="#F1F5F9"/><rect y="336" width="640" height="64" fill="#CBD5E1"/><g data-d="scene"></g></svg>`;
      const side = `<p class="${P}-h">${esc(t(T2('Changes', 'परिवर्तन')))}</p><div class="${P}-row">${S.list.map((id) => chip('change:' + id, t(CHG[id].n), false)).join('')}</div>
        <div class="${P}-row"><button type="button" class="${P}-btn warm big" data-key="act:do"><span data-d="lbl-do"></span></button><button type="button" class="${P}-btn big" data-key="act:undo"><span data-d="lbl-undo"></span></button></div>
        <div class="${P}-card" data-d="card"></div><div data-d="table"></div>`;
      return { scene, side };
    },
    tick(c, dt) {
      const S = c.st, C = CHG[S.cur], sp = c.reduced() ? 2.5 : 1;
      if (S.ph === 'doing') {
        S.p = Math.min(1, S.p + dt * sp / 1.8);
        if (S.p >= 1) {
          S.ph = 'done'; S.kinds[S.cur] = C.kind; c.emit('done:' + S.cur); c.emit(C.kind === 'ph' ? 'physical' : 'chemical');
          c.say(C.kind === 'ph' ? T2(`${C.s1.en}. No new substance formed: a physical change. Now try to undo it.`, `${C.s1.hi}। कोई नया पदार्थ नहीं बना: भौतिक परिवर्तन। अब इसे उलटने की कोशिश करो।`) : T2(`${C.s1.en}. New substances formed: a chemical change. Now try to undo it.`, `${C.s1.hi}। नए पदार्थ बने: रासायनिक परिवर्तन। अब इसे उलटने की कोशिश करो।`));
          c.record(T2('Did: ' + C.n.en, 'किया: ' + C.n.hi));
        }
      } else if (S.ph === 'undoing') {
        S.u = Math.min(1, S.u + dt * sp / 1.8);
        if (S.u >= 1) {
          if (C.rev) { S.ph = 'undone'; S.res[S.cur] = 'yes'; c.emit('undone:' + S.cur); c.emit('reversible'); c.say(T2(`Undone: ${C.s2.en.toLowerCase()}. This change can be reversed.`, `उलट गया: ${C.s2.hi}। इस परिवर्तन को उलटा जा सकता है।`)); }
          else { S.ph = 'stuck'; S.res[S.cur] = 'no'; c.emit('cannot:' + S.cur); c.emit('irreversible'); c.say(T2(`It did not work: ${C.s2.en.toLowerCase()}. This change cannot be reversed.`, `नहीं हुआ: ${C.s2.hi}। इस परिवर्तन को उलटा नहीं जा सकता।`)); }
          c.record(T2('Tried to undo: ' + C.n.en, 'उलटने की कोशिश: ' + C.n.hi));
        }
      }
    },
    refresh(c) {
      const S = c.st, t = c.t, C = CHG[S.cur], T = S._t;
      const m = S.ph === 'start' ? 0 : S.ph === 'doing' ? ease(S.p) : S.ph === 'undoing' ? (C.rev && S.cur === 'ice' ? 1 - ease(S.u) : 1) : S.ph === 'undone' ? (S.cur === 'ice' ? 0 : 1) : 1;
      let g = drawChange(S.cur, m, S, T, c.reduced(), t);
      const name = S.ph === 'start' || S.ph === 'doing' ? C.s0 : S.ph === 'undone' ? C.s2 : S.ph === 'stuck' ? C.s2 : C.s1;
      g += pl(320, 44, t(C.n), { size: 16, bg: 'rgba(30,58,138,.92)' });
      g += pl(320, 84, t(name), { size: 14, bg: 'rgba(51,65,85,.88)' });
      if (S.ph === 'done') g += pl(320, 376, C.kind === 'ph' ? t(T2('No new substance: physical change', 'कोई नया पदार्थ नहीं: भौतिक परिवर्तन')) : t(T2('New substances formed: chemical change', 'नए पदार्थ बने: रासायनिक परिवर्तन')), { size: 14, bg: C.kind === 'ph' ? 'rgba(29,78,216,.92)' : 'rgba(194,65,12,.92)' });
      if (S.ph === 'undone') g += pl(320, 376, t(T2('Undone: it can be reversed', 'उलट गया: इसे उलटा जा सकता है')), { size: 15, bg: 'rgba(21,128,61,.95)' });
      if (S.ph === 'stuck') g += pl(320, 376, t(T2('Cannot be undone', 'उलटा नहीं जा सकता')), { size: 15, bg: 'rgba(185,28,28,.95)' }) + `<path d="M520 70l40 40M560 70l-40 40" stroke="#DC2626" stroke-width="8" stroke-linecap="round"/>`;
      if (S.ph === 'undone') g += `<path d="M518 92l16 16 30 -34" stroke="#16A34A" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
      c.set('scene', g);
      S.list.forEach((x) => c.press('change:' + x, S.cur === x));
      c.set('lbl-do', esc(t(S.ph === 'start' ? C.a : T2('Start again', 'फिर से शुरू'))));
      c.set('lbl-undo', esc(t(C.u)));
      c.dis('act:do', S.ph === 'doing' || S.ph === 'undoing' || S.ph === 'done');
      c.dis('act:undo', S.ph !== 'done');
      c.set('card', S.ph === 'undone' || S.ph === 'stuck' ? `<b>${esc(t(C.n))}</b> ${tagH(C.kind, t(C.kind === 'ph' ? T2('Physical', 'भौतिक') : T2('Chemical', 'रासायनिक')))} ${tagH(C.rev ? 'ok' : 'no', t(C.rev ? T2('Can be undone', 'उलटा जा सकता है') : T2('Cannot be undone', 'उलटा नहीं जा सकता')))}<br>${esc(t(C.why))}` : esc(t(T2('Do the change, watch what forms, then try to undo it.', 'परिवर्तन करो, देखो क्या बनता है, फिर उसे उलटने की कोशिश करो।'))));
      const done = S.list.filter((x) => S.res[x]);
      c.set('table', done.length ? `<table class="${P}-tbl"><tr><th>${esc(t(T2('Change', 'परिवर्तन')))}</th><th>${esc(t(T2('Undone?', 'उलटा?')))}</th><th>${esc(t(T2('Kind', 'प्रकार')))}</th></tr>${done.map((x) => `<tr><td>${esc(t(CHG[x].n))}</td><td>${tagH(S.res[x] === 'yes' ? 'ok' : 'no', t(S.res[x] === 'yes' ? T2('Yes', 'हाँ') : T2('No', 'नहीं')))}</td><td>${tagH(CHG[x].kind, t(CHG[x].kind === 'ph' ? T2('Physical', 'भौतिक') : T2('Chemical', 'रासायनिक')))}</td></tr>`).join('')}</table>` : '');
    },
    act(c, key) {
      const S = c.st;
      if (key.startsWith('change:')) { S.cur = key.slice(7); S.ph = 'start'; S.p = 0; S.u = 0; c.emit('picked:' + S.cur); c.say(T2(`${CHG[S.cur].n.en}: press "${CHG[S.cur].a.en}".`, `${CHG[S.cur].n.hi}: "${CHG[S.cur].a.hi}" दबाओ।`)); return; }
      if (key === 'act:do' && ['start', 'undone', 'stuck'].includes(S.ph)) { if (S.ph !== 'start') { S.ph = 'start'; S.p = 0; S.u = 0; return; } S.ph = 'doing'; S.p = 0; c.emit('doing'); return; }
      if (key === 'act:undo' && S.ph === 'done') { S.ph = 'undoing'; S.u = 0; c.emit('undoing'); }
    },
    input() {},
    keys(cfg) { const list = cfg.changes || CHG_IDS; return { targets: list.map((x) => 'change:' + x).concat(['act:do', 'act:undo']), events: list.map((x) => 'picked:' + x).concat(list.map((x) => 'done:' + x), list.map((x) => 'undone:' + x), list.map((x) => 'cannot:' + x), ['physical', 'chemical', 'reversible', 'irreversible', 'doing', 'undoing']) }; },
  };

  // ================================================================= timeline (wanted or unwanted?)
  const TIMES = [0, 10, 20, 40, 60, 180, 360, 720, 1440, 2880, 5760, 10080, 20160, 43200, 86400, 129600]; // minutes
  const TLAB = [T2('0 minutes', '0 मिनट'), T2('10 minutes', '10 मिनट'), T2('20 minutes', '20 मिनट'), T2('40 minutes', '40 मिनट'), T2('1 hour', '1 घंटा'), T2('3 hours', '3 घंटे'), T2('6 hours', '6 घंटे'), T2('12 hours', '12 घंटे'), T2('1 day', '1 दिन'), T2('2 days', '2 दिन'), T2('4 days', '4 दिन'), T2('1 week', '1 हफ़्ता'), T2('2 weeks', '2 हफ़्ते'), T2('1 month', '1 महीना'), T2('2 months', '2 महीने'), T2('3 months', '3 महीने')];
  // The fridge slows the changes caused by microbes (ripening, souring, spoiling) by these factors. It does not touch rust.
  const COLD = { fruit: 0.3, milk: 0.12, food: 0.15 };
  function tlState(S) {
    const m = TIMES[S.i], d = m / 1440, fr = S.cold;
    const fd = d * (fr ? COLD.fruit : 1), fruit = fd < 2 ? 'raw' : fd < 6 ? 'ripe' : fd < 10 ? 'over' : 'spoiled';
    const milkH = (m / 60) * (fr ? COLD.milk : 1), sour = milkH >= 16, roomSour = m / 60 >= 16;
    const burnt = S.stove && m >= 40, cooked = m >= 20 && !burnt, sinceH = Math.max(0, (m - 20) / 60);
    const foodBad = cooked && sinceH * (fr ? COLD.food : 1) >= 18, roomFoodBad = cooked && sinceH >= 18;
    return { m, d, fd, fruit, curd: m >= 360, sour, roomSour, burnt, cooked, cooking: m < 20, foodBad, roomFoodBad, rust: clamp((d - 5) / 80, 0, 1) };
  }
  function tlEmit(c) {
    const S = c.st, s = tlState(S);
    if (s.fruit === 'ripe') c.emit('ripe');
    if (s.fruit === 'spoiled') { c.emit('spoiled:fruit'); c.emit('spoiled'); }
    if (s.curd) c.emit('curd');
    if (s.sour) { c.emit('sour'); c.emit('spoiled:milk'); c.emit('spoiled'); }
    if (s.cooked) c.emit('cooked');
    if (s.burnt) c.emit('burnt');
    if (s.foodBad) { c.emit('spoiled:food'); c.emit('spoiled'); }
    if (s.rust > 0.15) c.emit('rusted');
    if (S.cold) {
      if (s.d >= 10 && s.fruit !== 'spoiled') { c.emit('kept:fruit'); c.emit('kept'); }
      if (s.roomSour && !s.sour) { c.emit('kept:milk'); c.emit('kept'); }
      if (s.roomFoodBad && !s.foodBad) { c.emit('kept:food'); c.emit('kept'); }
    }
  }
  function tlPanel(x, y, w, h, title, cold, statusTxt, tone) {
    const bg = { good: 'rgba(21,128,61,.95)', bad: 'rgba(185,28,28,.95)', mid: 'rgba(71,85,105,.9)' }[tone];
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${cold ? '#E0F2FE' : '#FFFBEB'}" stroke="${cold ? '#38BDF8' : '#E7D9B5'}" stroke-width="2"/>` + svgText(x + 12, y + 22, title, { size: 13, anchor: 'start', fill: '#334155' }) + (cold ? snowG(x + w - 18, y + 18, 0.9) : '') + (statusTxt ? pl(x + w / 2, y + h - 10, statusTxt, { size: 12, bg }) : '');
  }
  const timelineMode = {
    init() { return { i: 0, cold: false, stove: false, live: T2('Move time forward. Which changes do we want, and which spoil things?', 'समय आगे बढ़ाओ। कौन-से परिवर्तन हम चाहते हैं, और कौन-से चीज़ें ख़राब करते हैं?') }; },
    view(c) {
      const t = c.t;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A banana, milk, cooked rice and an iron gate as time passes', 'समय के साथ केला, दूध, पका चावल और लोहे का गेट')))}"><rect width="640" height="400" fill="#F8FAFC"/><g data-d="scene"></g></svg>`;
      const side = `${slider('slider:time', t(T2('Time passed', 'बीता समय')), 0, TIMES.length - 1, 1, 0)}
        <div class="${P}-row">${btn('fridge', t(T2('Keep food in the fridge', 'खाना फ़्रिज में रखो')), { pressed: false, cls: 'big' })}${btn('stove', t(T2('Leave the pan on the stove', 'कड़ाही चूल्हे पर छोड़ दो')), { pressed: false, cls: 'alt big' })}</div>
        <div data-d="table"></div><div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, s = tlState(S), T = S._t, rm = c.reduced();
      let g = pl(220, 36, t(T2('Time: ', 'समय: ')) + t(TLAB[S.i]), { size: 17, bg: 'rgba(30,58,138,.92)' });
      g += S.cold ? pl(500, 36, t(T2('Fridge on: food is kept cold', 'फ़्रिज चालू: खाना ठंडा रखा है')), { size: 13, bg: 'rgba(3,105,161,.92)' }) : pl(500, 36, t(T2('Food kept at room temperature', 'खाना कमरे के तापमान पर')), { size: 13, bg: 'rgba(146,64,14,.88)' });
      // banana
      const fst = { raw: [T2('Raw: not yet', 'कच्चा: अभी नहीं'), 'mid'], ripe: [T2('Ripe: wanted', 'पका: वांछित'), 'good'], over: [T2('Over-ripe: going bad', 'ज़्यादा पका: ख़राब हो रहा'), 'bad'], spoiled: [T2('Spoiled: unwanted', 'सड़ गया: अवांछित'), 'bad'] }[s.fruit];
      g += tlPanel(10, 56, 305, 166, t(T2('Banana in a basket', 'टोकरी में केला')), S.cold, t(fst[0]), fst[1]);
      const fd = s.fd, bcol = fd < 2 ? mixHex('#65A30D', '#FACC15', fd / 2) : fd < 10 ? mixHex('#FACC15', '#92400E', clamp((fd - 5) / 5, 0, 1)) : mixHex('#78350F', '#292524', clamp((fd - 10) / 15, 0, 1));
      for (let k = 0; k < 2; k++) {
        const ox = 160 + (k ? 20 : -14), oy = 136 + k * 22;
        g += `<path d="M${ox - 80} ${oy - 18}Q${ox} ${oy + 52} ${ox + 80} ${oy - 18}Q${ox} ${oy + 24} ${ox - 80} ${oy - 18}z" fill="${bcol}" stroke="${mixHex(bcol, '#000000', 0.35)}" stroke-width="2"/><path d="M${ox + 78} ${oy - 18}l8 -8" stroke="#3F2A14" stroke-width="5" stroke-linecap="round"/>`;
        const spots = fd < 5 ? 0 : Math.min(9, Math.round((fd - 5) * 2));
        for (let j = 0; j < spots; j++) g += `<circle cx="${ox - 50 + j * 12}" cy="${oy + 4 + (j % 3) * 3}" r="${2 + (j % 2)}" fill="#3F2A14"/>`;
        if (s.fruit === 'spoiled') for (let j = 0; j < 7; j++) g += `<circle cx="${ox - 40 + j * 13}" cy="${oy + 2 + (j % 2) * 5}" r="5" fill="#A3B18A" opacity=".85"/>`;
      }
      // milk: set as curd in a warm place (wanted) and plain milk left out (unwanted)
      g += tlPanel(325, 56, 305, 166, t(T2('Milk', 'दूध')), false, null);
      const bx = 410, gx = 560;
      g += svgText(bx, 100, t(T2('Milk + curd, warm', 'दूध + दही, गर्म जगह')), { size: 11, fill: '#334155', w: 700 }) + svgText(gx, 100, t(T2('Plain milk', 'सादा दूध')), { size: 11, fill: '#334155', w: 700 });
      g += `<path d="M${bx - 55} 128h110l-12 50a10 10 0 0 1 -10 8h-66a10 10 0 0 1 -10 -8z" fill="#B45309" stroke="#78350F" stroke-width="2"/><ellipse cx="${bx}" cy="129" rx="55" ry="9" fill="${s.curd ? '#FFFFFF' : '#F8FAFC'}" stroke="#E5E7EB"/>`;
      if (s.curd) g += `<path d="M${bx - 35} 129q10 -5 20 0t20 0t20 0" stroke="#E2E8F0" stroke-width="2" fill="none"/><path d="M${bx + 15} 126l14 -16" stroke="#94A3B8" stroke-width="5" stroke-linecap="round"/>`;
      g += pl(bx, 212, s.curd ? t(T2('Curd: wanted', 'दही: वांछित')) : t(T2('Still milk', 'अभी दूध')), { size: 12, bg: s.curd ? 'rgba(21,128,61,.95)' : 'rgba(71,85,105,.9)' });
      g += `<path d="M${gx - 32} 110h64l-6 78h-52z" fill="#E0F2FE" fill-opacity=".4" stroke="#94A3B8" stroke-width="2"/><path d="M${gx - 30} 122h60l-5 64h-50z" fill="${s.sour ? '#EEE8C6' : '#FFFFFF'}"/>`;
      if (s.sour) { for (let j = 0; j < 6; j++) g += `<circle cx="${gx - 18 + (j * 13) % 38}" cy="${134 + (j * 17) % 44}" r="5" fill="#fff" stroke="#D6D3D1"/>`; g += `<path d="M${gx + 42} 170q-6 -10 0 -18q6 -8 0 -16M${gx + 56} 166q-6 -10 0 -18q6 -8 0 -16" stroke="#65A30D" stroke-width="2.5" fill="none"/>`; }
      if (S.cold) g += snowG(gx, 154, 1);
      g += pl(gx, 212, s.sour ? t(T2('Sour: unwanted', 'खट्टा: अवांछित')) : t(T2('Fresh', 'ताज़ा')), { size: 12, bg: s.sour ? 'rgba(185,28,28,.95)' : 'rgba(71,85,105,.9)' });
      // rice
      const rst = s.burnt ? [T2('Burnt: unwanted', 'जल गया: अवांछित'), 'bad'] : s.cooking ? [T2('Cooking…', 'पक रहा है…'), 'mid'] : s.foodBad ? [T2('Spoiled: unwanted', 'ख़राब हो गया: अवांछित'), 'bad'] : [T2('Cooked: wanted', 'पक गया: वांछित'), 'good'];
      g += tlPanel(10, 228, 305, 166, t(T2('Rice in a pan', 'कड़ाही में चावल')), S.cold && s.cooked, t(rst[0]), rst[1]);
      const onStove = s.cooking || S.stove;
      g += `<rect x="90" y="340" width="150" height="16" rx="4" fill="#334155"/>`;
      if (onStove) g += flameG(140, 340, 16, T, { still: rm, blue: true }) + flameG(190, 340, 16, T + 1, { still: rm, blue: true });
      const rcol = s.burnt ? mixHex('#78350F', '#111827', clamp((s.m - 40) / 140, 0, 1)) : s.foodBad ? '#C9C7A0' : s.cooking ? '#F1F5F9' : '#FFFFFF';
      g += `<path d="M92 300h146v24a12 12 0 0 1 -12 12h-122a12 12 0 0 1 -12 -12z" fill="#64748B"/><path d="M238 308h40" stroke="#334155" stroke-width="7" stroke-linecap="round"/><ellipse cx="165" cy="300" rx="70" ry="12" fill="${rcol}" stroke="#94A3B8"/>`;
      if (!s.burnt && !s.foodBad) for (let j = 0; j < 12; j++) g += `<ellipse cx="${110 + (j * 23) % 110}" cy="${297 + (j % 3) * 3}" rx="4" ry="1.8" fill="#E5E7EB"/>`;
      if (s.foodBad) for (let j = 0; j < 6; j++) g += `<circle cx="${120 + j * 16}" cy="${298 + (j % 2) * 4}" r="5" fill="#84A98C" opacity=".85"/>`;
      if (s.cooking) g += steamG(165, 286, T, 0.9);
      if (s.burnt) g += smokeG(165, 292, T, 0.8, '#475569', 40);
      // iron gate in the rain
      g += tlPanel(325, 228, 305, 166, t(T2('Iron gate in the rain', 'बारिश में लोहे का गेट')), false, s.rust > 0.15 ? t(T2('Rusting: unwanted', 'ज़ंग लग रहा: अवांछित')) : t(T2('Not rusty yet', 'अभी ज़ंग नहीं')), s.rust > 0.15 ? 'bad' : 'mid');
      const gcol = mixHex('#475569', '#9A3412', s.rust);
      g += `<rect x="380" y="262" width="190" height="8" fill="${gcol}"/><rect x="380" y="338" width="190" height="8" fill="${gcol}"/>`;
      for (let j = 0; j < 7; j++) { g += `<rect x="${386 + j * 28}" y="256" width="9" height="96" rx="3" fill="${gcol}"/>`; for (let k = 0; k < Math.round(s.rust * 6); k++) g += `<circle cx="${390 + j * 28}" cy="${268 + ((k * 23 + j * 11) % 76)}" r="${2 + (k % 2)}" fill="#C2410C"/>`; }
      if (!rm) for (let j = 0; j < 9; j++) { const p = (T * 0.9 + j / 9) % 1; g += `<path d="M${352 + j * 30} ${fx(250 + p * 100, 1)}l-3 9" stroke="#60A5FA" stroke-width="2" stroke-linecap="round" opacity=".7"/>`; }
      c.set('scene', g);
      c.sync('slider:time', S.i); c.out('slider:time', t(TLAB[S.i]));
      c.press('fridge', S.cold); c.press('stove', S.stove);
      const W = (k) => tagH(k === 'good' ? 'ok' : k === 'bad' ? 'no' : 'mid', t(k === 'good' ? T2('Wanted', 'वांछित') : k === 'bad' ? T2('Unwanted', 'अवांछित') : T2('Not yet', 'अभी नहीं')));
      const rows = [
        [T2('Banana', 'केला'), fst[0], fst[1]],
        [T2('Milk + curd', 'दूध + दही'), s.curd ? T2('Curd', 'दही') : T2('Still milk', 'अभी दूध'), s.curd ? 'good' : 'mid'],
        [T2('Plain milk', 'सादा दूध'), s.sour ? T2('Sour', 'खट्टा') : T2('Fresh', 'ताज़ा'), s.sour ? 'bad' : 'mid'],
        [T2('Rice', 'चावल'), rst[0], rst[1]],
        [T2('Iron gate', 'लोहे का गेट'), s.rust > 0.15 ? T2('Rusty', 'ज़ंग लगा') : T2('Shiny', 'चमकदार'), s.rust > 0.15 ? 'bad' : 'mid'],
      ];
      c.set('table', `<table class="${P}-tbl"><tr><th>${esc(t(T2('Thing', 'चीज़')))}</th><th>${esc(t(T2('Now', 'अभी')))}</th><th></th></tr>${rows.map((r) => `<tr><td>${esc(t(r[0]))}</td><td>${esc(t(r[1]).split(':')[0])}</td><td>${W(r[2])}</td></tr>`).join('')}</table>`);
      c.set('card', esc(t(S.cold ? T2('Cold slows down the tiny living things (microbes) that make food go bad. It does not stop rust: paint or oil does that.', 'ठंड उन छोटे जीवों (सूक्ष्मजीवों) को धीमा करती है जो खाना ख़राब करते हैं। ये ज़ंग नहीं रोकती: वो काम पेंट या तेल करता है।') : T2('Some changes are wanted: ripe fruit, curd, cooked food. Others are unwanted: spoiled food, sour milk, burnt food, rust.', 'कुछ परिवर्तन वांछित हैं: पका फल, दही, पका खाना। कुछ अवांछित हैं: ख़राब खाना, खट्टा दूध, जला खाना, ज़ंग।'))));
    },
    act(c, key) {
      const S = c.st;
      if (key === 'fridge') { S.cold = !S.cold; c.emit(S.cold ? 'cold:on' : 'cold:off'); c.say(S.cold ? T2('The banana, the plain milk and the cooked rice go into the fridge. The curd stays in a warm place to set.', 'केला, सादा दूध और पका चावल फ़्रिज में गए। दही जमने के लिए गर्म जगह पर ही रहा।') : T2('Fridge off: everything is at room temperature again.', 'फ़्रिज बंद: सब कुछ फिर कमरे के तापमान पर।')); tlEmit(c); return; }
      if (key === 'stove') {
        S.stove = !S.stove;
        if (S.stove && S.i < 3) S.i = 3;
        c.emit(S.stove ? 'stove:on' : 'stove:off');
        c.say(S.stove ? T2('The pan was left on the stove after the rice was cooked. The rice burns: a wanted change has become an unwanted one.', 'चावल पकने के बाद भी कड़ाही चूल्हे पर रह गई। चावल जल गया: वांछित परिवर्तन अवांछित बन गया।') : T2('The pan is taken off the stove once the rice is cooked.', 'चावल पकते ही कड़ाही चूल्हे से उतार ली।'));
        tlEmit(c);
      }
    },
    input(c, key, v) {
      const S = c.st; S.i = clamp(Math.round(v), 0, TIMES.length - 1); c.emit('moved'); tlEmit(c);
      const s = tlState(S);
      c.say(T2(`${TLAB[S.i].en}: banana ${s.fruit === 'over' ? 'over-ripe' : s.fruit}, ${s.curd ? 'curd has set' : 'curd not set yet'}, plain milk ${s.sour ? 'sour' : 'fresh'}, iron ${s.rust > 0.15 ? 'rusting' : 'shiny'}.`, `${TLAB[S.i].hi}: केला ${({ raw: 'कच्चा', ripe: 'पका', over: 'ज़्यादा पका', spoiled: 'सड़ा' })[s.fruit]}, ${s.curd ? 'दही जम गया' : 'दही अभी नहीं जमा'}, सादा दूध ${s.sour ? 'खट्टा' : 'ताज़ा'}, लोहा ${s.rust > 0.15 ? 'ज़ंग खा रहा' : 'चमकदार'}।`));
    },
    keys() { return { targets: ['slider:time', 'fridge', 'stove'], events: ['moved', 'ripe', 'spoiled', 'spoiled:fruit', 'spoiled:milk', 'spoiled:food', 'curd', 'sour', 'cooked', 'burnt', 'rusted', 'kept', 'kept:fruit', 'kept:milk', 'kept:food', 'cold:on', 'cold:off', 'stove:on', 'stove:off'] }; },
  };

  const IMPL = { triangle: triangleMode, candle: candleMode, changes: changesMode, timeline: timelineMode };
  NCA_T.register({
    id: TID,
    css: CSS,
    validate(c) {
      if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
      const e = checkKeys(c, ['mode', 'fuels', 'fuel', 'changes']);
      if (!MODES.includes(c.mode)) { e.push('mode: one of ' + MODES.join(', ')); return e; }
      if ((c.fuels != null || c.fuel != null) && c.mode !== 'triangle') e.push('fuels, fuel: only for the triangle mode');
      if (c.changes != null && c.mode !== 'changes') e.push('changes: only for the changes mode');
      e.push(...checkList(c, 'fuels', FUEL_IDS, 2, 4), ...checkList(c, 'changes', CHG_IDS, 2, 8));
      if (c.fuel != null && !(c.fuels || FUEL_IDS).includes(c.fuel)) e.push('fuel: must be one of the fuels');
      if (c.changes && !(c.changes.some((x) => CHG[x].rev) && c.changes.some((x) => !CHG[x].rev))) e.push('changes: include at least one change that can be undone and one that cannot');
      return e;
    },
    keys(c) { const M = IMPL[c && c.mode]; return M ? M.keys(c || {}) : { targets: [], events: [] }; },
    demo: { mode: 'triangle', fuels: ['paper', 'cloth', 'wood', 'coal'] },
    modes: MODES,
    mount(root, config, api) { return mountKit(root, config, api, IMPL); },
  });
})();
