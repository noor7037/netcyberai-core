// Template: Light box (Class 7 light, and safe eclipse viewing). Every view is drawn from the physics, not scripted:
//   sources      : a room with a lamp; a luminous object is seen in the dark, a non-luminous one only by lamp light
//                  that bounces off it into the eye.
//   straight     : a candle, three cards with holes and an eye; light reaches the eye only when all holes are in line;
//                  a bent pipe hides the flame, a straight one shows it.
//   materials    : a torch, a sheet and a screen; the light passed is the sheet's transmittance (T^n for n layers) and
//                  the blur comes from how much it scatters; transparent / translucent / opaque follow from those numbers.
//   letters      : a plane mirror; the image is as far behind as the card is in front, the same size, and turned left
//                  to right; mirror writing reads normally in the mirror.
//   periscope    : two mirrors in a tube; the ray is traced by the law of reflection and stops at the tube walls.
//   eclipse-view : a partial solar eclipse; direct looking and sunglasses are unsafe, a pinhole projects an
//                  upside-down crescent, a proper solar filter is safe.
// Config: { mode, objects?: ids (sources), materials?: ids (materials), words?: words (letters) }
(function () {
  'use strict';
  const P = 'lb', TID = 'lightbox';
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

  // ================================================================= Light box (Class 7 Light; eclipse viewing)
  // sources      : a room with a lamp. Luminous objects are seen in the dark; others only when light bounces off them.
  // straight     : a candle, three cards with holes and an eye. Light reaches the eye only when the holes are in one
  //                straight line; a bent pipe hides the flame, a straight one shows it.
  // materials    : a torch, a sheet and a screen. Light passed is measured (transmittance, with layers T^n); the sheet is
  //                transparent, translucent or opaque from how much light passes and how much it scatters.
  // letters      : a plane mirror. The image is the same size, as far behind as the object is in front, and turned
  //                left to right; mirror writing reads normally in the mirror.
  // periscope    : two mirrors in a tube. The ray is traced by the law of reflection; it reaches the eye only when the
  //                mirrors are parallel at 45 degrees.
  // eclipse-view : a partial solar eclipse. Direct looking and sunglasses are unsafe; a pinhole projector shows an
  //                upside-down crescent; a proper solar filter is safe.
  const MODES = ['sources', 'straight', 'materials', 'letters', 'periscope', 'eclipse-view'];
  const VB = 'viewBox="0 0 640 400"';

  // ---------------------------------------------------------------- sources
  const SRC = {
    candle: { n: T2('Candle', 'मोमबत्ती'), lum: true },
    torch: { n: T2('Torch (switched on)', 'टॉर्च (चालू)'), lum: true },
    firefly: { n: T2('Firefly', 'जुगनू'), lum: true },
    bulb: { n: T2('Glowing bulb', 'जलता हुआ बल्ब'), lum: true },
    moon: { n: T2('Moon model (a ball)', 'चाँद का मॉडल (गेंद)'), lum: false, note: T2('The real Moon has no light of its own either. We see it because sunlight falls on it and bounces to us.', 'असली चाँद की भी अपनी रोशनी नहीं होती। हम उसे इसलिए देखते हैं क्योंकि सूरज की रोशनी उस पर पड़कर हम तक लौटती है।') },
    mirror: { n: T2('Mirror', 'दर्पण'), lum: false, note: T2('A mirror is very bright only when light falls on it. In the dark it shows nothing.', 'दर्पण तभी चमकता है जब उस पर रोशनी पड़े। अँधेरे में वो कुछ नहीं दिखाता।') },
    book: { n: T2('Book', 'किताब'), lum: false },
    spoon: { n: T2('Steel spoon', 'स्टील का चम्मच'), lum: false },
  };
  const SRC_IDS = Object.keys(SRC);
  function drawSrc(id, on) {
    const glow = (r, col) => `<circle r="${r}" fill="url(#${P}-glow)" opacity="${on ? 1 : 0}" style="mix-blend-mode:screen"/>`;
    if (id === 'candle') return `${glow(70)}<rect x="-14" y="-10" width="28" height="56" rx="4" fill="#FFF3D6" stroke="#E7C98E"/><path d="M0 -10v-8" stroke="#333" stroke-width="2"/><path d="M0 -50c9 12 10 22 0 32c-10-10-9-20 0-32z" fill="#FFB020" class="${P}-pulse"/><path d="M0 -36c4 6 4 11 0 16c-4-5-4-10 0-16z" fill="#FFF6B0"/>`;
    if (id === 'torch') return `<path d="M30 -18L170 -60V40L30 0z" fill="url(#${P}-beam)" opacity=".85"/><rect x="-46" y="-16" width="62" height="28" rx="8" fill="#334155"/><path d="M16 -20h16v36H16z" fill="#64748B"/><rect x="-30" y="-22" width="14" height="6" rx="2" fill="#F59E0B"/><circle cx="32" cy="-2" r="12" fill="#FFF7C2"/>`;
    if (id === 'firefly') return `${glow(46)}<ellipse cx="0" cy="-6" rx="12" ry="7" fill="#3F3F46"/><circle cx="-12" cy="-8" r="5" fill="#27272A"/><ellipse cx="9" cy="-3" rx="8" ry="6" fill="#D9F99D"/><ellipse cx="9" cy="-3" rx="8" ry="6" fill="#A3E635" class="${P}-pulse"/><path d="M-4 -12c-8 -14 -18 -14 -22 -8M2 -12c4 -14 14 -16 20 -10" fill="none" stroke="#CBD5E1" stroke-width="2" opacity=".8"/>`;
    if (id === 'bulb') return `${glow(70)}<path d="M-18 -30a22 22 0 1 1 36 0c-6 8-8 12-8 20h-20c0-8-2-12-8-20z" fill="#FFF3A8" stroke="#E2B714" stroke-width="2"/><path d="M-6 -16l3 -10 3 10 3 -10 3 10" fill="none" stroke="#F97316" stroke-width="2"/><rect x="-11" y="-10" width="22" height="16" rx="3" fill="#94A3B8"/>`;
    if (id === 'moon') return `<circle cx="0" cy="-22" r="30" fill="#CBD5E1"/><circle cx="-10" cy="-30" r="6" fill="#94A3B8"/><circle cx="9" cy="-12" r="8" fill="#94A3B8"/><circle cx="12" cy="-34" r="4" fill="#94A3B8"/>`;
    if (id === 'mirror') return `<rect x="-26" y="-60" width="52" height="64" rx="6" fill="#64748B"/><rect x="-20" y="-54" width="40" height="52" rx="3" fill="url(#${P}-glass)"/><path d="M-12 -46l16 -6M-12 -36l24 -10" stroke="#fff" stroke-width="3" opacity=".6"/><rect x="-6" y="4" width="12" height="6" fill="#475569"/>`;
    if (id === 'book') return `<path d="M-40 0l40 -8 40 8v-50l-40 -8 -40 8z" fill="#2563EB"/><path d="M0 -8v-50" stroke="#1E3A8A" stroke-width="3"/><path d="M-32 -40l26 -5M-32 -30l26 -5M6 -45l26 5M6 -35l26 5" stroke="#BFDBFE" stroke-width="2"/>`;
    if (id === 'spoon') return `<ellipse cx="-20" cy="-8" rx="20" ry="12" fill="#CBD5E1" stroke="#64748B"/><path d="M0 -8h50" stroke="#94A3B8" stroke-width="7" stroke-linecap="round"/>`;
    return '';
  }
  const eyeSVG = (x, y, open, col) => `<g transform="translate(${x} ${y})" aria-hidden="true"><path d="M-30 0q30 -26 60 0q-30 26 -60 0z" fill="#fff" stroke="#0F172A" stroke-width="3"/>${open ? `<circle r="11" fill="${col || '#2563EB'}"/><circle r="5" fill="#0F172A"/><circle cx="-3" cy="-4" r="2.5" fill="#fff"/>` : '<path d="M-24 0h48" stroke="#0F172A" stroke-width="3"/>'}</g>`;
  const DEFS = (P) => `<defs>
    <radialGradient id="${P}-glow"><stop offset="0" stop-color="#FFF7C2" stop-opacity=".95"/><stop offset=".45" stop-color="#FFD23F" stop-opacity=".35"/><stop offset="1" stop-color="#FFD23F" stop-opacity="0"/></radialGradient>
    <linearGradient id="${P}-beam" x1="0" x2="1"><stop offset="0" stop-color="#FFF7C2" stop-opacity=".95"/><stop offset="1" stop-color="#FFF7C2" stop-opacity="0"/></linearGradient>
    <linearGradient id="${P}-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E0F2FE"/><stop offset=".5" stop-color="#93C5FD"/><stop offset="1" stop-color="#E0F2FE"/></linearGradient>
    <linearGradient id="${P}-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDF6E3"/><stop offset="1" stop-color="#F5E6C4"/></linearGradient>
    <linearGradient id="${P}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1E3A8A"/><stop offset="1" stop-color="#60A5FA"/></linearGradient>
    <linearGradient id="${P}-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C08A52"/><stop offset="1" stop-color="#8B5A2B"/></linearGradient>
    <pattern id="${P}-brick" width="40" height="20" patternUnits="userSpaceOnUse"><rect width="40" height="20" fill="#B45309"/><path d="M0 0h40M0 10h40M20 0v10M0 10v10M40 10v10" stroke="#FDE68A" stroke-opacity=".55" stroke-width="1.5"/></pattern>
  </defs>`;

  const sourcesMode = {
    init(cfg) { const list = cfg.objects || ['candle', 'torch', 'firefly', 'moon', 'mirror', 'book']; return { list, obj: null, lamp: true, live: T2('Pick an object for the table. Then switch the room lamp off and on.', 'मेज़ के लिए कोई चीज़ चुनो। फिर कमरे का लैंप बंद और चालू करो।') }; },
    view(c) {
      const t = c.t;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A room with a lamp, a table and your eye', 'लैंप, मेज़ और तुम्हारी आँख वाला कमरा')))}">${DEFS(c.uid)}
        <rect width="640" height="400" data-room fill="#FDF6E3"/><g data-d="scene"></g></svg>`;
      const side = `<p class="${P}-h">${esc(t(T2('Objects for the table', 'मेज़ पर रखने की चीज़ें')))}</p>
        <div class="${P}-row">${c.st.list.map((id) => chip('object:' + id, t(SRC[id].n), false)).join('')}</div>
        <div class="${P}-row">${btn('lamp', t(T2('Room lamp', 'कमरे का लैंप')), { pressed: true })}</div>
        <div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, u = c.uid;
      const room = c.root.querySelector('[data-room]');
      if (room) room.setAttribute('fill', S.lamp ? `url(#${u}-wall)` : '#0B1026');
      const o = S.obj && SRC[S.obj];
      const seen = o && (o.lum || S.lamp);
      let g = '';
      // lamp on the ceiling
      g += `<path d="M320 0v34" stroke="#475569" stroke-width="3"/><path d="M296 34h48l-8 18h-32z" fill="#475569"/>`;
      g += S.lamp ? `<circle cx="320" cy="62" r="120" fill="url(#${u}-glow)" opacity=".7"/><circle cx="320" cy="60" r="12" fill="#FFF7C2"/>` : `<circle cx="320" cy="60" r="11" fill="#334155"/>`;
      // table
      g += `<rect x="150" y="300" width="300" height="18" rx="5" fill="url(#${u}-wood)"/><rect x="170" y="318" width="14" height="70" fill="#8B5A2B"/><rect x="416" y="318" width="14" height="70" fill="#8B5A2B"/>`;
      // rays
      if (o) {
        const ox = 300, oy = 262;
        if (o.lum) g += `<path d="M${ox + 30} ${oy - 20}L${530} ${232}" stroke="#FFD23F" stroke-width="4" stroke-dasharray="10 8" class="${P}-dash"/>`;
        else if (S.lamp) g += `<path d="M320 72L${ox} ${oy - 30}" stroke="#FFD23F" stroke-width="4" stroke-dasharray="10 8" class="${P}-dash"/><path d="M${ox + 20} ${oy - 28}L530 232" stroke="#FDE68A" stroke-width="3.5" stroke-dasharray="10 8" class="${P}-dash"/>`;
        g += `<g transform="translate(${ox} ${oy + 36})" opacity="${seen ? 1 : 0.1}">${drawSrc(S.obj, o.lum)}</g>`;
        if (!seen) g += `<text x="${ox}" y="${oy - 10}" font-size="40" font-weight="800" fill="#475569" text-anchor="middle">?</text>`;
      } else g += pill(300, 280, t(T2('Pick an object', 'कोई चीज़ चुनो')), { bg: S.lamp ? 'rgba(15,23,42,.6)' : 'rgba(255,255,255,.18)' });
      g += eyeSVG(560, 232, !!seen, seen ? '#2563EB' : '#94A3B8');
      g += pill(560, 282, t(T2('Your eye', 'तुम्हारी आँख')), { size: 13 });
      if (!S.lamp) g += pill(320, 110, t(T2('Lamp off: the room is dark', 'लैंप बंद: कमरे में अँधेरा')), { bg: 'rgba(255,255,255,.16)' });
      c.set('scene', g);
      c.press('lamp', S.lamp);
      S.list.forEach((id) => c.press('object:' + id, S.obj === id));
      let card = '';
      if (o) {
        card = `<b>${esc(t(o.n))}</b><br>${esc(t(T2('Makes its own light: ', 'अपनी रोशनी ख़ुद बनाता है: ')))}<b>${esc(t(o.lum ? T2('yes (luminous)', 'हाँ (दीप्त)') : T2('no (non-luminous)', 'नहीं (अदीप्त)')))}</b><br>${esc(t(T2('Your eye sees it now: ', 'आँख अभी इसे देख पा रही है: ')))}<b>${esc(t(seen ? T2('yes', 'हाँ') : T2('no', 'नहीं')))}</b>${o.note ? `<br><span>${esc(t(o.note))}</span>` : ''}`;
      } else card = esc(t(T2('We see a thing when light from it reaches our eyes.', 'हम किसी चीज़ को तब देखते हैं जब उससे रोशनी हमारी आँखों तक पहुँचती है।')));
      c.set('card', card);
    },
    act(c, key) {
      const S = c.st;
      if (key.startsWith('object:')) {
        S.obj = key.slice(7); const o = SRC[S.obj];
        c.emit('picked:' + S.obj); c.emit(o.lum ? 'luminous' : 'non-luminous');
        c.record(T2('Put the ' + o.n.en.toLowerCase() + ' on the table', o.n.hi + ' मेज़ पर रखा'));
        c.say(o.lum ? T2(`The ${o.n.en.toLowerCase()} makes its own light. The light travels straight to your eye.`, `${o.n.hi} अपनी रोशनी ख़ुद बनाता है। रोशनी सीधी तुम्हारी आँख तक जाती है।`) : S.lamp ? T2(`Lamp light falls on the ${o.n.en.toLowerCase()} and bounces into your eye.`, `लैंप की रोशनी ${o.n.hi} पर पड़कर तुम्हारी आँख में लौटती है।`) : T2(`No light falls on the ${o.n.en.toLowerCase()}, so no light comes from it to your eye.`, `${o.n.hi} पर कोई रोशनी नहीं पड़ रही, इसलिए उससे आँख तक कोई रोशनी नहीं आती।`));
        if (S.obj) c.emit(o.lum || S.lamp ? 'seen' : 'unseen');
      } else if (key === 'lamp') {
        S.lamp = !S.lamp; c.emit(S.lamp ? 'lamp:on' : 'lamp:off');
        c.record(S.lamp ? T2('Switched the lamp on', 'लैंप चालू किया') : T2('Switched the lamp off', 'लैंप बंद किया'));
        const o = S.obj && SRC[S.obj];
        if (o) {
          const seen = o.lum || S.lamp; c.emit(seen ? 'seen' : 'unseen');
          c.say(!S.lamp ? (o.lum ? T2(`Dark room, but you still see the ${o.n.en.toLowerCase()}: it is luminous.`, `कमरा अँधेरा है, फिर भी ${o.n.hi} दिख रहा है: वो दीप्त है।`) : T2(`Dark room: the ${o.n.en.toLowerCase()} disappears. It has no light of its own.`, `अँधेरा कमरा: ${o.n.hi} दिखना बंद हो गया। उसकी अपनी रोशनी नहीं है।`)) : T2('Lamp on: light bounces off things into your eye.', 'लैंप चालू: रोशनी चीज़ों से टकराकर आँख तक आती है।'));
        } else c.say(S.lamp ? T2('Lamp on.', 'लैंप चालू।') : T2('Lamp off. Now pick an object.', 'लैंप बंद। अब कोई चीज़ चुनो।'));
      }
    },
    input() {},
    keys(cfg) { const list = cfg.objects || SRC_IDS; return { targets: ['lamp'].concat(list.map((x) => 'object:' + x)), events: ['lamp:on', 'lamp:off', 'luminous', 'non-luminous', 'seen', 'unseen'].concat(list.map((x) => 'picked:' + x)) }; },
  };

  // ---------------------------------------------------------------- straight
  const CARDX = [220, 340, 460];
  const straightMode = {
    init() { return { off: [0, 40, -20], view: 'cards', bent: true, aligned: false, live: T2('Move the cards up or down until you see the flame through all three holes.', 'तीनों छेदों से लौ दिखने तक कार्ड ऊपर या नीचे खिसकाओ।') }; },
    view(c) {
      const t = c.t;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A candle, three cards with holes, and an eye', 'मोमबत्ती, छेद वाले तीन कार्ड और एक आँख')))}">${DEFS(c.uid)}<rect width="640" height="400" fill="#141B34"/><g data-d="scene"></g></svg>`;
      const side = `<div class="${P}-row">${chip('view:cards', t(T2('Three cards', 'तीन कार्ड')), true)}${chip('view:pipe', t(T2('Pipe', 'पाइप')), false)}</div>
        <div data-d="ctrl"></div>
        <div class="${P}-sl-wrap" data-sl>${[0, 1, 2].map((i) => slider('slider:card' + (i + 1), t(T2('Card ' + (i + 1) + ' height', 'कार्ड ' + (i + 1) + ' की ऊँचाई')), -60, 60, 5, c.st.off[i])).join('')}</div>
        <div class="${P}-row" data-pipe hidden>${btn('pipe', t(T2('Bend or straighten the pipe', 'पाइप मोड़ो या सीधा करो')), { cls: 'warm' })}</div>
        <div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, u = c.uid, Y = 210;
      const al = S.off.every((o) => Math.abs(o) <= 5);
      let g = `<rect x="0" y="330" width="640" height="70" fill="#1E293B"/>`;
      // candle
      g += `<circle cx="70" cy="${Y}" r="70" fill="url(#${u}-glow)"/><rect x="58" y="${Y + 12}" width="24" height="118" rx="4" fill="#FFF3D6"/><path d="M70 ${Y - 22}c10 13 11 24 0 34c-11-10-10-21 0-34z" fill="#FFB020" class="${P}-pulse"/>`;
      if (S.view === 'cards') {
        let endX = 590;
        for (let i = 0; i < 3; i++) if (Math.abs(S.off[i]) > 5) { endX = CARDX[i] - 6; break; }
        g += `<path d="M86 ${Y}H${endX}" stroke="#FFD23F" stroke-width="10" stroke-linecap="round" opacity=".55"/><path d="M86 ${Y}H${endX}" stroke="#FFF7C2" stroke-width="3" stroke-dasharray="10 8" class="${P}-dash"/>`;
        if (endX < 590) g += `<circle cx="${endX + 4}" cy="${Y}" r="13" fill="#FFD23F" opacity=".85"/>`;
        CARDX.forEach((x, i) => {
          const hy = Y + S.off[i];
          g += `<rect x="${x - 6}" y="${hy - 110}" width="12" height="220" rx="3" fill="#E2E8F0" stroke="#94A3B8"/><circle cx="${x}" cy="${hy}" r="7" fill="#141B34" stroke="#64748B"/><rect x="${x - 10}" y="330" width="20" height="10" fill="#475569"/>`;
          g += `<path d="M${x} ${hy + 110}V330" stroke="#475569" stroke-width="4"/>`;
          g += pill(x, 380, t(T2('Card ', 'कार्ड ')) + (i + 1), { size: 12 });
        });
        if (al) g += `<path d="M90 ${Y}H600" stroke="#22C55E" stroke-width="2" stroke-dasharray="4 6" opacity=".9"/>` + pill(340, 70, t(T2('All holes in one straight line', 'सारे छेद एक सीधी रेखा में')), { bg: 'rgba(34,197,94,.85)', fill: '#062e16' });
        g += eyeSVG(605, Y, al, '#2563EB');
      } else {
        // pipe view: a pipe from the eye towards the flame
        const path = S.bent ? `M590 ${Y}H420Q370 ${Y} 360 ${Y - 60}T300 ${Y - 120}H180` : `M590 ${Y}H110`;
        g += `<path d="${path}" fill="none" stroke="#64748B" stroke-width="34" stroke-linecap="round"/><path d="${path}" fill="none" stroke="#0B1026" stroke-width="24" stroke-linecap="round"/>`;
        if (!S.bent) g += `<path d="M110 ${Y}H590" stroke="#FFD23F" stroke-width="6" opacity=".8"/><path d="M110 ${Y}H590" stroke="#FFF7C2" stroke-width="2" stroke-dasharray="10 8" class="${P}-dash"/>`;
        else g += `<path d="M86 ${Y}H392" stroke="#FFD23F" stroke-width="6" opacity=".6"/><circle cx="398" cy="${Y - 6}" r="10" fill="#FFD23F" opacity=".8"/>`;
        g += eyeSVG(605, Y, !S.bent, '#2563EB');
        g += pill(340, 70, S.bent ? t(T2('Bent pipe: the flame is hidden', 'मुड़ा पाइप: लौ छिप गई')) : t(T2('Straight pipe: you see the flame', 'सीधा पाइप: लौ दिखती है')), { bg: S.bent ? 'rgba(244,63,94,.85)' : 'rgba(34,197,94,.85)' });
      }
      c.set('scene', g);
      c.press('view:cards', S.view === 'cards'); c.press('view:pipe', S.view === 'pipe');
      const sl = c.root.querySelector('[data-sl]'), pp = c.root.querySelector('[data-pipe]');
      if (sl) sl.hidden = S.view !== 'cards'; if (pp) pp.hidden = S.view !== 'pipe';
      [0, 1, 2].forEach((i) => { c.sync('slider:card' + (i + 1), S.off[i]); c.out('slider:card' + (i + 1), (S.off[i] > 0 ? '+' : '') + S.off[i] + ' mm'); });
      c.set('card', S.view === 'cards'
        ? esc(t(al ? T2('Light from the flame passes through all three holes and reaches your eye. Light travels in a straight line.', 'लौ की रोशनी तीनों छेदों से होकर आँख तक पहुँचती है। रोशनी सीधी रेखा में चलती है।') : T2('A card is out of line, so it stops the light. Light cannot bend around it.', 'एक कार्ड लाइन से बाहर है, इसलिए वो रोशनी रोक देता है। रोशनी मुड़कर उसके पार नहीं जा सकती।')))
        : esc(t(S.bent ? T2('Light enters the pipe but hits the bend. It does not follow the curve.', 'रोशनी पाइप में जाती है पर मोड़ पर टकरा जाती है। वो मोड़ के साथ नहीं मुड़ती।') : T2('With a straight pipe, light goes straight through to your eye.', 'सीधे पाइप में रोशनी सीधी आँख तक पहुँचती है।'))));
    },
    act(c, key) {
      const S = c.st;
      if (key === 'view:cards' || key === 'view:pipe') { S.view = key.slice(5); c.emit(key); }
      else if (key === 'pipe') {
        S.bent = !S.bent; c.emit(S.bent ? 'pipe:bent' : 'pipe:straight');
        c.record(S.bent ? T2('Bent the pipe', 'पाइप मोड़ा') : T2('Straightened the pipe', 'पाइप सीधा किया'));
        c.say(S.bent ? T2('Bent: the flame is gone from view.', 'मुड़ा: लौ दिखनी बंद।') : T2('Straight: the flame is back in view.', 'सीधा: लौ फिर दिखने लगी।'));
      }
    },
    input(c, key, v) {
      const S = c.st, i = +key.slice(-1) - 1;
      const was = S.off.every((o) => Math.abs(o) <= 5);
      const lvl = Math.abs(S.off[i]) <= 5;
      S.off[i] = v; c.emit('moved');
      if (Math.abs(v) <= 5 && !lvl) c.emit('level:card' + (i + 1));
      const now = S.off.every((o) => Math.abs(o) <= 5);
      if (now && !was) { c.emit('aligned'); c.record(T2('Lined up all three holes', 'तीनों छेद एक लाइन में किए')); c.say(T2('Now you see the flame! All three holes are in one straight line.', 'अब लौ दिख रही है! तीनों छेद एक सीधी रेखा में हैं।')); }
      if (!now && was) { c.emit('blocked'); c.say(T2('One card moved out of line: the flame is hidden again.', 'एक कार्ड लाइन से हट गया: लौ फिर छिप गई।')); }
    },
    keys() { return { targets: ['slider:card1', 'slider:card2', 'slider:card3', 'view:cards', 'view:pipe', 'pipe'], events: ['aligned', 'blocked', 'moved', 'level:card1', 'level:card2', 'level:card3', 'view:cards', 'view:pipe', 'pipe:bent', 'pipe:straight'] }; },
  };

  // ---------------------------------------------------------------- materials
  const MAT = {
    glass: { n: T2('Clear glass', 'साफ़ काँच'), T: 0.92, s: 0, col: '#BAE6FD' },
    water: { n: T2('Water in a glass', 'गिलास में पानी'), T: 0.88, s: 0.02, col: '#7DD3FC' },
    plastic: { n: T2('Clear plastic sheet', 'साफ़ प्लास्टिक शीट'), T: 0.85, s: 0.08, col: '#E0F2FE' },
    butter: { n: T2('Butter paper', 'बटर पेपर'), T: 0.45, s: 0.85, col: '#FEF9C3' },
    frosted: { n: T2('Frosted glass', 'धुँधला काँच'), T: 0.6, s: 0.9, col: '#E2E8F0' },
    tissue: { n: T2('Tissue paper', 'टिश्यू पेपर'), T: 0.35, s: 0.88, col: '#FFFFFF' },
    cardboard: { n: T2('Cardboard', 'गत्ता'), T: 0, s: 0, col: '#B45309' },
    wood: { n: T2('Wooden board', 'लकड़ी का तख़्ता'), T: 0, s: 0, col: '#92400E' },
    steel: { n: T2('Steel plate', 'स्टील की प्लेट'), T: 0, s: 0, col: '#94A3B8' },
    foil: { n: T2('Aluminium foil', 'एल्युमिनियम फ़ॉइल'), T: 0, s: 0, col: '#CBD5E1' },
  };
  const MAT_IDS = Object.keys(MAT);
  const KIND = {
    transparent: T2('transparent', 'पारदर्शी'),
    translucent: T2('translucent', 'पारभासी'),
    opaque: T2('opaque', 'अपारदर्शी'),
  };
  function matNow(S) {
    const m = MAT[S.mat]; if (!m) return null;
    const T = Math.pow(m.T, S.layers), s = 1 - Math.pow(1 - m.s, S.layers);
    const kind = T < 0.02 ? 'opaque' : T >= 0.6 && s < 0.3 ? 'transparent' : 'translucent';
    return { m, T, s, kind };
  }
  const materialsMode = {
    init(cfg) { return { list: cfg.materials || ['glass', 'water', 'butter', 'frosted', 'cardboard', 'steel'], mat: null, layers: 1, live: T2('Put a sheet in front of the torch. Watch the screen and the light meter.', 'टॉर्च के आगे कोई शीट रखो। पर्दे और लाइट मीटर को देखो।') }; },
    view(c) {
      const t = c.t, u = c.uid;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A torch, a sheet and a screen', 'टॉर्च, एक शीट और एक पर्दा')))}">${DEFS(u)}<defs><filter id="${u}-blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur data-blur stdDeviation="0"/></filter></defs><rect width="640" height="400" fill="#101729"/><g data-d="scene"></g></svg>`;
      const side = `<p class="${P}-h">${esc(t(T2('Sheets to test', 'जाँचने वाली शीट')))}</p>
        <div class="${P}-row">${c.st.list.map((id) => chip('material:' + id, t(MAT[id].n), false, MAT[id].col)).join('')}</div>
        ${slider('slider:layers', t(T2('Layers of the sheet', 'शीट की परतें')), 1, 4, 1, 1)}
        ${meter('light', t(T2('Light reaching the screen', 'पर्दे तक पहुँचती रोशनी')))}
        <div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, u = c.uid, R = matNow(S);
      const T = R ? R.T : 1, s = R ? R.s : 0;
      let g = '';
      g += `<rect x="20" y="186" width="70" height="34" rx="9" fill="#334155"/><rect x="86" y="180" width="18" height="46" rx="4" fill="#64748B"/>`;
      g += `<path d="M104 190L300 130V276L104 216z" fill="url(#${u}-beam)" opacity=".9"/>`;
      if (R) {
        g += `<path d="M306 130L560 ${130 - 30 * s}V${276 + 30 * s}L306 276z" fill="#FFF7C2" opacity="${(0.75 * T).toFixed(3)}"/>`;
        g += `<rect x="292" y="118" width="${10 + 4 * (S.layers - 1)}" height="170" rx="3" fill="${R.m.col}" opacity="${R.T > 0 ? 0.55 : 1}" stroke="#E2E8F0" stroke-opacity=".5"/>`;
      } else g += `<path d="M300 130L560 100V306L300 276z" fill="#FFF7C2" opacity=".75"/>`;
      // screen
      g += `<rect x="560" y="70" width="22" height="260" rx="4" fill="#F8FAFC"/>`;
      const lit = clamp(T, 0, 1);
      g += `<ellipse cx="571" cy="203" rx="10" ry="${70 + 40 * s}" fill="#FFF3A8" opacity="${(0.15 + 0.85 * lit).toFixed(3)}"/>`;
      if (R && R.kind === 'opaque') g += `<rect x="561" y="128" width="20" height="150" fill="#1E293B" opacity=".85"/>` + pill(500, 352, t(T2('Dark shadow on the screen', 'पर्दे पर गहरी परछाई')), { size: 13 });
      g += pill(571, 58, t(T2('Screen', 'पर्दा')), { size: 12 });
      // look-through window
      const blur = (s * 7).toFixed(1);
      const bl = c.root.querySelector('[data-blur]'); if (bl) bl.setAttribute('stdDeviation', blur);
      g += `<g transform="translate(60 26)"><rect width="190" height="120" rx="12" fill="#F8FAFC"/><g filter="url(#${u}-blur)" opacity="${R ? (0.15 + 0.85 * Math.min(1, T * 1.2)).toFixed(3) : 1}"><circle cx="95" cy="56" r="16" fill="#F59E0B"/>${[0, 1, 2, 3, 4, 5].map((k) => `<ellipse cx="${95 + 26 * Math.cos(k * 1.047)}" cy="${56 + 26 * Math.sin(k * 1.047)}" rx="14" ry="9" transform="rotate(${k * 60} ${95 + 26 * Math.cos(k * 1.047)} ${56 + 26 * Math.sin(k * 1.047)})" fill="#EC4899"/>`).join('')}<circle cx="95" cy="56" r="12" fill="#FDE047"/><path d="M95 84v30" stroke="#16A34A" stroke-width="5"/></g>${R && R.kind === 'opaque' ? `<rect width="190" height="120" rx="12" fill="${R.m.col}"/>` : ''}${R && R.kind === 'translucent' ? `<rect width="190" height="120" rx="12" fill="#fff" opacity="${(0.35 * s).toFixed(2)}"/>` : ''}</g>`;
      g += pill(155, 168, t(T2('Looking through the sheet', 'शीट के पार देखने पर')), { size: 12 });
      if (R) g += pill(300, 318, t(R.m.n) + (S.layers > 1 ? ` ×${S.layers}` : '') + ': ' + t(KIND[R.kind]), { bg: R.kind === 'transparent' ? 'rgba(14,165,233,.9)' : R.kind === 'translucent' ? 'rgba(245,158,11,.92)' : 'rgba(71,85,105,.95)' });
      c.set('scene', g);
      S.list.forEach((id) => c.press('material:' + id, S.mat === id));
      c.sync('slider:layers', S.layers); c.out('slider:layers', String(S.layers));
      c.meter('light', lit, R ? fx(T * 100, 0) + ' %' : '100 %', R && R.kind === 'opaque' ? '#64748B' : null);
      c.set('card', R ? `<b>${esc(t(R.m.n))}</b>: ${esc(t(KIND[R.kind]))}<br>${esc(t(R.kind === 'transparent' ? T2('Most light passes straight through, so you see clearly through it.', 'ज़्यादातर रोशनी सीधे पार हो जाती है, इसलिए इसके पार साफ़ दिखता है।') : R.kind === 'translucent' ? T2('Some light passes, but it spreads out, so things look blurred.', 'कुछ रोशनी पार होती है पर बिखर जाती है, इसलिए चीज़ें धुँधली दिखती हैं।') : R.m.T > 0 ? T2('With so many layers almost no light gets through. It now acts as opaque.', 'इतनी परतों से लगभग कोई रोशनी पार नहीं होती। अब ये अपारदर्शी जैसा काम करता है।') : T2('No light passes, so it makes a shadow and you cannot see through it.', 'कोई रोशनी पार नहीं होती, इसलिए परछाई बनती है और इसके पार कुछ नहीं दिखता।')))}` : esc(t(T2('Pick a sheet to put in the light.', 'रोशनी में रखने के लिए कोई शीट चुनो।'))));
    },
    act(c, key) {
      const S = c.st;
      if (key.startsWith('material:')) {
        S.mat = key.slice(9); const R = matNow(S);
        c.emit('picked:' + S.mat); c.emit(R.kind);
        c.record(T2(`Tested ${R.m.n.en}: ${KIND[R.kind].en}`, `${R.m.n.hi} जाँचा: ${KIND[R.kind].hi}`));
        c.say(T2(`${R.m.n.en}: ${fx(R.T * 100, 0)} % of the light reaches the screen. It is ${KIND[R.kind].en}.`, `${R.m.n.hi}: ${fx(R.T * 100, 0)} % रोशनी पर्दे तक पहुँचती है। ये ${KIND[R.kind].hi} है।`));
      }
    },
    input(c, key, v) {
      const S = c.st; S.layers = v; c.emit('moved:layers');
      const R = matNow(S);
      if (R) { c.emit(R.kind); c.say(T2(`${v} layer${v > 1 ? 's' : ''}: ${fx(R.T * 100, 0)} % of the light gets through (${KIND[R.kind].en}).`, `${v} परत: ${fx(R.T * 100, 0)} % रोशनी पार होती है (${KIND[R.kind].hi})।`)); }
    },
    keys(cfg) { const list = cfg.materials || MAT_IDS; return { targets: ['slider:layers'].concat(list.map((x) => 'material:' + x)), events: ['transparent', 'translucent', 'opaque', 'moved:layers'].concat(list.map((x) => 'picked:' + x)) }; },
  };

  // ---------------------------------------------------------------- letters (plane mirror)
  const WORDS = ['AMBULANCE', 'MOM', 'BOOK', 'TOMATO', 'WOW', 'SCIENCE'];
  const SYM = 'AHIMOTUVWXY';
  const lettersMode = {
    init(cfg) { return { list: cfg.words || ['AMBULANCE', 'MOM', 'BOOK'], word: (cfg.words || ['AMBULANCE'])[0], rev: false, hand: false, d: 25, live: T2('Look at the word in the mirror. Then try mirror writing.', 'दर्पण में शब्द देखो। फिर उल्टा लिखकर देखो।') }; },
    view(c) {
      const t = c.t;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A card in front of a plane mirror and its image', 'समतल दर्पण के आगे एक कार्ड और उसका प्रतिबिंब')))}">${DEFS(c.uid)}<rect width="640" height="400" fill="#F1F5F9"/><g data-d="scene"></g></svg>`;
      const side = `<p class="${P}-h">${esc(t(T2('Word on the card', 'कार्ड पर शब्द')))}</p>
        <div class="${P}-row">${c.st.list.map((w) => chip('word:' + w, w, false)).join('')}</div>
        <div class="${P}-row">${btn('reverse', t(T2('Write it in mirror letters', 'उल्टे अक्षरों में लिखो')), { pressed: false, cls: 'warm' })}${btn('hand', t(T2('Raise your right hand', 'अपना दायाँ हाथ उठाओ')), { pressed: false, cls: 'alt' })}</div>
        ${slider('slider:distance', t(T2('Card distance from the mirror', 'दर्पण से कार्ड की दूरी')), 10, 40, 5, 25)}
        <div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, MX = 320, CY = 140;
      const px = 40 + S.d * 5, ox = MX - px, ix = MX + px;
      const word = S.word;
      const glyphs = (fill) => word.split('').map((ch, i) => `<tspan fill="${SYM.includes(ch) ? '#15803D' : fill}">${ch}</tspan>`).join('');
      const fs = word.length > 7 ? 18 : word.length > 4 ? 24 : 30;
      const card = (fill) => `<rect x="-${word.length * fs * 0.36 + 16}" y="-28" width="${word.length * fs * 0.72 + 32}" height="52" rx="8" fill="#FFFFFF" stroke="#CBD5E1"/><text x="0" y="${fs * 0.36}" font-size="${fs}" font-weight="800" text-anchor="middle" letter-spacing="1">${glyphs(fill)}</text>`;
      let g = `<rect x="${MX}" y="0" width="${640 - MX}" height="400" fill="#E0F2FE" opacity=".55"/>`;
      g += `<rect x="${MX - 5}" y="20" width="10" height="250" fill="url(#${c.uid}-glass)" stroke="#64748B"/>`;
      for (let y = 26; y < 268; y += 14) g += `<path d="M${MX - 5} ${y}l-10 10" stroke="#64748B" stroke-width="2"/>`;
      g += pill(MX, 16, t(T2('Plane mirror', 'समतल दर्पण')), { size: 12 });
      g += `<g transform="translate(${ox} ${CY})"><g transform="scale(${S.rev ? -1 : 1} 1)">${card('#1D4ED8')}</g></g>`;
      g += `<g transform="translate(${ix} ${CY}) scale(-1 1)" opacity=".8"><g transform="scale(${S.rev ? -1 : 1} 1)">${card('#1D4ED8')}</g></g>`;
      g += `<path d="M${ox} ${CY + 40}V${CY + 62}H${MX}" fill="none" stroke="#0F766E" stroke-width="2" stroke-dasharray="5 4"/><path d="M${MX} ${CY + 62}H${ix}V${CY + 40}" fill="none" stroke="#7C3AED" stroke-width="2" stroke-dasharray="5 4"/>`;
      g += svgText((ox + MX) / 2, CY + 82, S.d + ' cm', { size: 13, fill: '#0F766E' }) + svgText((ix + MX) / 2, CY + 82, S.d + ' cm', { size: 13, fill: '#7C3AED' });
      g += svgText(ox, CY - 44, t(T2('Card', 'कार्ड')), { size: 13, fill: '#334155' }) + svgText(ix, CY - 44, t(T2('Image', 'प्रतिबिंब')), { size: 13, fill: '#334155' });
      // the hand panel: you (seen from behind) and your image (facing you)
      const fig = (x, raised, mirrorView) => `<g transform="translate(${x} 330)"><circle cy="-38" r="14" fill="${mirrorView ? '#FDBA74' : '#7C2D12'}"/><rect x="-14" y="-24" width="28" height="40" rx="9" fill="${mirrorView ? '#60A5FA' : '#2563EB'}"/><path d="M-14 -16l-14 ${raised === 'L' ? -26 : 20}M14 -16l14 ${raised === 'R' ? -26 : 20}" stroke="${mirrorView ? '#FDBA74' : '#7C2D12'}" stroke-width="7" stroke-linecap="round"/>${mirrorView ? '<circle cx="-5" cy="-40" r="2" fill="#0F172A"/><circle cx="5" cy="-40" r="2" fill="#0F172A"/>' : ''}</g>`;
      g += fig(ox, S.hand ? 'R' : '', false) + fig(ix, S.hand ? 'R' : '', true);
      if (S.hand) g += pill(MX, 388, t(T2('You raise your right hand; your image raises the hand on its left', 'तुम दायाँ हाथ उठाते हो; प्रतिबिंब अपनी बाईं ओर का हाथ उठाता है')), { size: 12, bg: 'rgba(124,58,237,.9)' });
      c.set('scene', g);
      S.list.forEach((w) => c.press('word:' + w, S.word === w));
      c.press('reverse', S.rev); c.press('hand', S.hand);
      c.sync('slider:distance', S.d); c.out('slider:distance', S.d + ' cm');
      const symOnly = word.split('').every((ch) => SYM.includes(ch)) && word === word.split('').reverse().join('');
      c.set('card', `${esc(t(T2('Image distance', 'प्रतिबिंब की दूरी')))}: <b>${S.d} cm</b> = ${esc(t(T2('card distance', 'कार्ड की दूरी')))} <b>${S.d} cm</b><br>${esc(t(S.rev ? T2('You wrote it reversed, so the mirror turns it back: the image reads normally. That is why AMBULANCE is written reversed on the front of ambulances.', 'तुमने उल्टा लिखा, तो दर्पण उसे फिर सीधा कर देता है: प्रतिबिंब सीधा पढ़ा जाता है। इसीलिए एम्बुलेंस के आगे AMBULANCE उल्टा लिखा होता है।') : symOnly ? T2('This word looks the same in the mirror: each letter is the same on both sides, and the word reads the same both ways.', 'ये शब्द दर्पण में वैसा ही दिखता है: हर अक्षर दोनों तरफ़ से एक जैसा है और शब्द दोनों ओर से एक जैसा पढ़ा जाता है।') : T2('The image is turned left to right (lateral inversion). Green letters look the same in a mirror.', 'प्रतिबिंब दाएँ-बाएँ उलट जाता है (पार्श्व उत्क्रमण)। हरे अक्षर दर्पण में वैसे ही दिखते हैं।')))}`);
    },
    act(c, key) {
      const S = c.st;
      if (key.startsWith('word:')) { S.word = key.slice(5); c.emit(key); c.say(T2(`In the mirror, ${S.word} is turned left to right.`, `दर्पण में ${S.word} दाएँ-बाएँ उलट गया।`)); }
      else if (key === 'reverse') {
        S.rev = !S.rev; c.emit(S.rev ? 'reversed' : 'normal');
        c.record(S.rev ? T2('Wrote the word in mirror letters', 'शब्द उल्टे अक्षरों में लिखा') : T2('Wrote the word normally', 'शब्द सीधा लिखा'));
        c.say(S.rev ? T2('The card is hard to read now, but the image reads normally!', 'अब कार्ड पढ़ना मुश्किल है, पर प्रतिबिंब सीधा पढ़ा जाता है!') : T2('Back to normal writing: the image is reversed again.', 'फिर से सीधा लिखा: प्रतिबिंब फिर उल्टा।'));
      } else if (key === 'hand') {
        S.hand = !S.hand; if (S.hand) { c.emit('hand'); c.say(T2('You raise your right hand; the image raises the hand on its left side.', 'तुम दायाँ हाथ उठाते हो; प्रतिबिंब अपनी बाईं तरफ़ का हाथ उठाता है।')); }
      }
    },
    input(c, key, v) { const S = c.st; S.d = v; c.emit('moved'); c.say(T2(`Card ${v} cm in front, image ${v} cm behind the mirror.`, `कार्ड दर्पण से ${v} cm आगे, प्रतिबिंब ${v} cm पीछे।`)); },
    keys(cfg) { const list = cfg.words || WORDS; return { targets: ['reverse', 'hand', 'slider:distance'].concat(list.map((w) => 'word:' + w)), events: ['reversed', 'normal', 'hand', 'moved'].concat(list.map((w) => 'word:' + w)) }; },
  };

  // ---------------------------------------------------------------- periscope (ray traced)
  const TUBE = { x0: 262, x1: 338, y0: 50, y1: 365, topWin: [62, 128], botWin: [287, 353] };
  const EYE = { x: 80, y: 320, r: 20 };
  function traceScope(aTop, aBot) {
    const pts = [[600, 95]];
    let p = [600, 95], d = [-1, 0];
    const mir = [{ c: [300, 95], a: aTop }, { c: [300, 320], a: aBot }];
    const hitSeg = (p, d, m) => {
      const r = m.a * Math.PI / 180, u = [Math.cos(r), -Math.sin(r)];
      const den = d[0] * (-u[1]) - d[1] * (-u[0]);
      if (Math.abs(den) < 1e-9) return null;
      const wx = m.c[0] - p[0], wy = m.c[1] - p[1];
      const tt = (wx * (-u[1]) - wy * (-u[0])) / den, s = (d[0] * wy - d[1] * wx) / den;
      if (tt <= 1e-6 || Math.abs(s) > 46) return null;
      return { t: tt, u };
    };
    // the tube walls (with their windows) as segments that stop the light
    const walls = [
      [[TUBE.x1, TUBE.y0], [TUBE.x1, TUBE.topWin[0]]], [[TUBE.x1, TUBE.topWin[1]], [TUBE.x1, TUBE.y1]],
      [[TUBE.x0, TUBE.y0], [TUBE.x0, TUBE.botWin[0]]], [[TUBE.x0, TUBE.botWin[1]], [TUBE.x0, TUBE.y1]],
      [[TUBE.x0, TUBE.y0], [TUBE.x1, TUBE.y0]], [[TUBE.x0, TUBE.y1], [TUBE.x1, TUBE.y1]],
      [[455, 150], [455, 400]], // the brick wall face
    ];
    const hitWall = (p, d) => {
      let best = null;
      walls.forEach(([a, b]) => {
        const ex = b[0] - a[0], ey = b[1] - a[1];
        const den = d[0] * ey - d[1] * ex; if (Math.abs(den) < 1e-9) return;
        const wx = a[0] - p[0], wy = a[1] - p[1];
        const tt = (wx * ey - wy * ex) / den, s = (wx * d[1] - wy * d[0]) / den;
        if (tt > 1e-6 && s >= 0 && s <= 1 && (!best || tt < best)) best = tt;
      });
      return best;
    };
    for (let k = 0; k < 2; k++) {
      const h = hitSeg(p, d, mir[k]), w = hitWall(p, d);
      if (!h || (w && w < h.t)) { const tt = w || 400; pts.push([p[0] + d[0] * tt, p[1] + d[1] * tt]); return { pts, seen: false }; }
      p = [p[0] + d[0] * h.t, p[1] + d[1] * h.t]; pts.push(p);
      const n = [-h.u[1], h.u[0]] , dn = d[0] * n[0] + d[1] * n[1];
      d = [d[0] - 2 * dn * n[0], d[1] - 2 * dn * n[1]];
    }
    // after the second mirror: does it reach the eye before a wall?
    const w = hitWall(p, d);
    const ex = EYE.x - p[0], ey = EYE.y - p[1], along = ex * d[0] + ey * d[1];
    const perp = Math.abs(ex * d[1] - ey * d[0]);
    if (along > 0 && perp < EYE.r && (!w || w > along)) { pts.push([p[0] + d[0] * along, p[1] + d[1] * along]); return { pts, seen: true }; }
    const tt = w || 600; pts.push([p[0] + d[0] * tt, p[1] + d[1] * tt]);
    return { pts, seen: false };
  }
  const periscopeMode = {
    init() { return { top: 45, bot: 30, seen: false, live: T2('A wall hides the bird from your eye. Set both mirrors so the light reaches you.', 'दीवार चिड़िया को तुम्हारी आँख से छिपा रही है। दोनों दर्पण ऐसे लगाओ कि रोशनी तुम तक पहुँचे।') }; },
    view(c) {
      const t = c.t;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A periscope with two mirrors, a wall, a bird and your eye', 'दो दर्पण वाला पेरिस्कोप, दीवार, चिड़िया और तुम्हारी आँख')))}">${DEFS(c.uid)}<rect width="640" height="400" fill="url(#${c.uid}-sky)"/><g data-d="scene"></g></svg>`;
      const side = `${slider('slider:top', t(T2('Top mirror angle', 'ऊपर के दर्पण का कोण')), 20, 70, 5, 45)}${slider('slider:bottom', t(T2('Bottom mirror angle', 'नीचे के दर्पण का कोण')), 20, 70, 5, 30)}<div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, u = c.uid;
      const R = traceScope(S.top, S.bot);
      let g = `<rect x="0" y="365" width="640" height="35" fill="#4D7C0F"/>`;
      g += `<rect x="455" y="150" width="70" height="215" fill="url(#${u}-brick)"/>`;
      // tree and bird
      g += `<rect x="586" y="110" width="12" height="255" fill="#7C2D12"/><circle cx="592" cy="120" r="42" fill="#15803D"/><g transform="translate(600 95)"><ellipse rx="14" ry="10" fill="#F43F5E"/><circle cx="-11" cy="-6" r="7" fill="#F43F5E"/><path d="M-18 -6l-7 2 7 2" fill="#F59E0B"/><circle cx="-12" cy="-7" r="1.8" fill="#0F172A"/></g>`;
      // tube
      g += `<rect x="${TUBE.x0}" y="${TUBE.y0}" width="${TUBE.x1 - TUBE.x0}" height="${TUBE.y1 - TUBE.y0}" fill="#0F172A" opacity=".18"/>`;
      g += `<path d="M${TUBE.x1} ${TUBE.y0}V${TUBE.topWin[0]}M${TUBE.x1} ${TUBE.topWin[1]}V${TUBE.y1}M${TUBE.x0} ${TUBE.y0}V${TUBE.botWin[0]}M${TUBE.x0} ${TUBE.botWin[1]}V${TUBE.y1}M${TUBE.x0} ${TUBE.y0}H${TUBE.x1}M${TUBE.x0} ${TUBE.y1}H${TUBE.x1}" stroke="#334155" stroke-width="8" stroke-linecap="round"/>`;
      // ray
      const d = R.pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
      g += `<path d="${d}" fill="none" stroke="#FFD23F" stroke-width="8" opacity=".5" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#FFF7C2" stroke-width="2.5" stroke-dasharray="10 8" class="${P}-dash" stroke-linejoin="round"/>`;
      if (!R.seen) { const e = R.pts[R.pts.length - 1]; g += `<circle cx="${e[0]}" cy="${e[1]}" r="9" fill="#FB7185"/>`; }
      // mirrors
      [[300, 95, S.top], [300, 320, S.bot]].forEach(([x, y, a]) => {
        const r = a * Math.PI / 180, dx = Math.cos(r) * 44, dy = -Math.sin(r) * 44;
        g += `<path d="M${x - dx} ${y - dy}L${x + dx} ${y + dy}" stroke="#CBD5E1" stroke-width="9" stroke-linecap="round"/><path d="M${x - dx} ${y - dy}L${x + dx} ${y + dy}" stroke="url(#${u}-glass)" stroke-width="5" stroke-linecap="round"/>`;
        g += pill(x + 62, y + (y < 200 ? -30 : 34), a + '°', { size: 14, bg: 'rgba(15,23,42,.6)' });
      });
      g += eyeSVG(EYE.x, EYE.y, R.seen, '#2563EB');
      g += pill(320, 30, R.seen ? t(T2('You see the bird over the wall!', 'दीवार के पार चिड़िया दिख रही है!')) : t(T2('The light misses your eye', 'रोशनी आँख तक नहीं पहुँच रही')), { bg: R.seen ? 'rgba(34,197,94,.92)' : 'rgba(15,23,42,.72)', fill: R.seen ? '#052e16' : '#fff' });
      c.set('scene', g);
      c.sync('slider:top', S.top); c.out('slider:top', S.top + '°'); c.sync('slider:bottom', S.bot); c.out('slider:bottom', S.bot + '°');
      c.set('card', esc(t(R.seen ? T2('Both mirrors are at 45° and face each other. Each mirror turns the light through a right angle, so it goes down the tube and out to your eye.', 'दोनों दर्पण 45° पर हैं और एक-दूसरे के आमने-सामने हैं। हर दर्पण रोशनी को समकोण पर मोड़ता है, इसलिए रोशनी नली में नीचे आकर तुम्हारी आँख तक पहुँचती है।') : T2('The light reflects at the same angle it comes in. At this angle it hits the side of the tube instead of reaching your eye.', 'रोशनी जिस कोण पर आती है उसी कोण पर परावर्तित होती है। इस कोण पर वो आँख तक पहुँचने की जगह नली की दीवार से टकराती है।'))));
    },
    act() {},
    input(c, key, v) {
      const S = c.st; const was = traceScope(S.top, S.bot).seen;
      if (key === 'slider:top') { S.top = v; c.emit('moved:top'); } else { S.bot = v; c.emit('moved:bottom'); }
      const now = traceScope(S.top, S.bot).seen;
      if (now && !was) { c.emit('seen'); c.record(T2('Set the periscope mirrors so the bird could be seen', 'पेरिस्कोप के दर्पण ऐसे लगाए कि चिड़िया दिखी')); c.say(T2('The light now reaches your eye: the bird is seen over the wall.', 'अब रोशनी आँख तक पहुँचती है: दीवार के पार चिड़िया दिखती है।')); }
      if (!now && was) { c.emit('blocked'); c.say(T2('Now the light misses your eye.', 'अब रोशनी आँख तक नहीं पहुँचती।')); }
    },
    keys() { return { targets: ['slider:top', 'slider:bottom'], events: ['seen', 'blocked', 'moved:top', 'moved:bottom'] }; },
  };

  // ---------------------------------------------------------------- eclipse-view
  const VIEWS = {
    direct: { n: T2('Look straight at it', 'सीधे देखो'), safe: false },
    sunglasses: { n: T2('Through sunglasses', 'धूप के चश्मे से'), safe: false },
    pinhole: { n: T2('Pinhole projector', 'पिनहोल प्रोजेक्टर'), safe: true },
    filter: { n: T2('Proper solar filter', 'सही सोलर फ़िल्टर'), safe: true },
  };
  const eclipseMode = {
    init() { return { p: 35, view: null, live: T2('A partial solar eclipse is happening. Choose how to watch it.', 'आंशिक सूर्य ग्रहण हो रहा है। चुनो कि इसे कैसे देखोगे।') }; },
    view(c) {
      const t = c.t, u = c.uid;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A partial solar eclipse and a way of watching it', 'आंशिक सूर्य ग्रहण और उसे देखने का तरीक़ा')))}">${DEFS(u)}<defs><clipPath id="${u}-sun"><circle cx="0" cy="0" r="46"/></clipPath></defs><rect width="640" height="400" fill="url(#${u}-sky)"/><g data-d="scene"></g></svg>`;
      const side = `<p class="${P}-h">${esc(t(T2('How will you watch it?', 'इसे कैसे देखोगे?')))}</p><div class="${P}-row">${Object.keys(VIEWS).map((k) => chip('view:' + k, t(VIEWS[k].n), false)).join('')}</div>
        ${slider('slider:progress', t(T2('Eclipse time', 'ग्रहण का समय')), 0, 100, 5, 35)}<div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, u = c.uid;
      const mdx = (S.p - 50) / 50 * 96; // moon offset across the sun
      const sun = (x, y, sc, col) => `<g transform="translate(${x} ${y}) scale(${sc})"><circle r="46" fill="${col || '#FFD23F'}"/><g clip-path="url(#${u}-sun)"><circle cx="${-mdx}" cy="-6" r="47" fill="#1E293B"/></g></g>`;
      let g = `<circle cx="150" cy="110" r="90" fill="url(#${u}-glow)" opacity=".9"/>` + sun(150, 110, 1);
      g += pill(150, 200, t(T2('The Moon passes in front of the Sun', 'चाँद सूरज के सामने से गुज़रता है')), { size: 13 });
      g += `<rect x="0" y="330" width="640" height="70" fill="#14532D"/>`;
      const v = S.view;
      if (v === 'direct' || v === 'sunglasses') {
        g += `<g transform="translate(420 200)"><circle r="110" fill="#7F1D1D" opacity=".2"/><path d="M-60 0q60 -48 120 0q-60 48 -120 0z" fill="#fff" stroke="#0F172A" stroke-width="4"/><circle r="22" fill="#2563EB"/><circle r="10" fill="#0F172A"/>${v === 'sunglasses' ? '<rect x="-80" y="-26" width="160" height="52" rx="20" fill="#0F172A" opacity=".55"/>' : ''}<path d="M-200 -90L-30 -6" stroke="#FFD23F" stroke-width="10" opacity=".7"/><circle r="104" fill="none" stroke="#EF4444" stroke-width="10"/><path d="M-74 -74L74 74" stroke="#EF4444" stroke-width="10"/></g>`;
        g += pill(420, 352, t(T2('Unsafe: this can harm your eyes for ever', 'ख़तरनाक: इससे आँखों को हमेशा के लिए नुक़सान हो सकता है')), { bg: 'rgba(220,38,38,.95)' });
      } else if (v === 'pinhole') {
        // a long box: sunlight in through a pinhole, an upside-down image on the white back
        g += `<path d="M206 112L330 236" stroke="#FFD23F" stroke-width="3" opacity=".7"/><g transform="translate(330 200)"><path d="M0 0l250 -40v150L0 72z" fill="#A16207"/><path d="M0 0l250 -40v150L0 72z" fill="none" stroke="#713F12" stroke-width="3"/><circle cx="6" cy="36" r="4" fill="#0F172A"/><path d="M6 36L236 -10M6 36L236 86" stroke="#FFF7C2" stroke-width="2" opacity=".6"/><rect x="226" y="-34" width="22" height="136" fill="#F8FAFC"/></g>`;
        g += `<g transform="translate(567 238) rotate(180)">${sun(0, 0, 0.36, '#FDBA74')}</g>`;
        g += pill(440, 352, t(T2('Safe: an upside-down image on the screen', 'सुरक्षित: पर्दे पर उल्टा प्रतिबिंब')), { bg: 'rgba(22,163,74,.95)' });
        g += svgText(335, 330, t(T2('pinhole', 'पिनहोल')), { size: 13, fill: '#fff' });
      } else if (v === 'filter') {
        g += `<g transform="translate(430 190)"><rect x="-120" y="-80" width="240" height="160" rx="22" fill="#0F172A"/><rect x="-104" y="-64" width="208" height="128" rx="14" fill="#111827"/></g>` + sun(430, 190, 0.85, '#F97316');
        g += pill(430, 352, t(T2('Safe: a filter made for watching the Sun', 'सुरक्षित: सूरज देखने के लिए बना फ़िल्टर')), { bg: 'rgba(22,163,74,.95)' });
      } else g += pill(420, 200, t(T2('Choose a way to watch', 'देखने का तरीक़ा चुनो')), { size: 15 });
      c.set('scene', g);
      Object.keys(VIEWS).forEach((k) => c.press('view:' + k, v === k));
      c.sync('slider:progress', S.p); c.out('slider:progress', S.p + ' %');
      const cover = Math.max(0, 1 - Math.abs(mdx) / 93);
      c.set('card', `${esc(t(T2('Sun covered', 'सूरज ढका')))}: <b>${fx(cover * 100, 0)} %</b><br>${esc(t(!v ? T2('Even a thin crescent of the Sun is bright enough to damage the eye.', 'सूरज का पतला-सा हिस्सा भी आँख को नुक़सान पहुँचा सकता है।') : VIEWS[v].safe ? (v === 'pinhole' ? T2('Light through the tiny hole makes an upside-down picture of the crescent Sun. You look at the screen, never at the Sun.', 'छोटे छेद से आई रोशनी अर्धचंद्र जैसे सूरज की उल्टी तस्वीर बनाती है। तुम पर्दे को देखते हो, सूरज को कभी नहीं।') : T2('Only filters made and marked for solar viewing block enough light.', 'सिर्फ़ सूरज देखने के लिए बने और उस पर लिखे फ़िल्टर ही काफ़ी रोशनी रोकते हैं।')) : T2('Never look at the Sun, even during an eclipse. Ordinary sunglasses do not block enough light.', 'ग्रहण में भी सूरज को कभी सीधे मत देखो। साधारण धूप का चश्मा काफ़ी रोशनी नहीं रोकता।')))}<br>${esc(t(T2('An eclipse is a shadow event. It is safe to be outdoors and to eat as usual.', 'ग्रहण बस परछाई का खेल है। बाहर रहना और रोज़ की तरह खाना सुरक्षित है।')))}`);
    },
    act(c, key) {
      const S = c.st;
      if (key.startsWith('view:')) {
        S.view = key.slice(5); const V = VIEWS[S.view]; c.emit(key);
        c.emit(S.view === 'pinhole' ? 'projected' : S.view === 'filter' ? 'safe-filter' : 'unsafe');
        c.record(T2('Chose to watch: ' + V.n.en, 'देखने का तरीक़ा चुना: ' + V.n.hi));
        c.say(V.safe ? T2(V.n.en + ' is a safe way to watch.', V.n.hi + ' देखने का सुरक्षित तरीक़ा है।') : T2(V.n.en + ' is not safe. Choose another way.', V.n.hi + ' सुरक्षित नहीं है। कोई और तरीक़ा चुनो।'));
      }
    },
    input(c, key, v) { c.st.p = v; c.emit('moved'); },
    keys() { return { targets: ['slider:progress'].concat(Object.keys(VIEWS).map((k) => 'view:' + k)), events: ['unsafe', 'projected', 'safe-filter', 'moved'].concat(Object.keys(VIEWS).map((k) => 'view:' + k)) }; },
  };

  const IMPL = { sources: sourcesMode, straight: straightMode, materials: materialsMode, letters: lettersMode, periscope: periscopeMode, 'eclipse-view': eclipseMode };
  const CSS = BASE_CSS + `.${P}-scene{background:#0B1026}`;
  NCA_T.register({
    id: TID,
    css: CSS,
    validate(c) {
      if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
      const e = checkKeys(c, ['mode', 'objects', 'materials', 'words']);
      if (!MODES.includes(c.mode)) { e.push('mode: one of ' + MODES.join(', ')); return e; }
      if (c.objects != null && c.mode !== 'sources') e.push('objects: only for the sources mode');
      if (c.materials != null && c.mode !== 'materials') e.push('materials: only for the materials mode');
      if (c.words != null && c.mode !== 'letters') e.push('words: only for the letters mode');
      e.push(...checkList(c, 'objects', SRC_IDS, 2, 8), ...checkList(c, 'materials', MAT_IDS, 2, 10), ...checkList(c, 'words', WORDS, 1, 6));
      if (c.mode === 'sources' && c.objects && !(c.objects.some((x) => SRC[x].lum) && c.objects.some((x) => !SRC[x].lum))) e.push('objects: include at least one luminous and one non-luminous object');
      return e;
    },
    keys(c) { const M = IMPL[c && c.mode]; return M ? M.keys(c) : { targets: [], events: [] }; },
    demo: { mode: 'materials', materials: ['glass', 'water', 'butter', 'frosted', 'cardboard', 'steel'] },
    modes: MODES,
    mount(root, config, api) { return mountKit(root, config, api, IMPL); },
  });
})();
