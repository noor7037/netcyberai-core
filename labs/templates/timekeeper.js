// Template: Timekeeper (Class 7 measurement of time). Old clocks run beside a stopwatch, and a graph plots what each
// clock reads against the stopwatch, so a student sees which clocks keep steady time. Each clock follows real physics:
//   sundial  : gnomon tilted at 23 degrees N (India); shadow angle = atan(sin(lat) x tan(hour angle)), so the hour
//              lines crowd near noon; clouds leave no shadow.
//   water    : outflow through a hole, flow proportional to the square root of the water's height, so it slows;
//              keeping the top pot full gives a steady flow.
//   sand     : steady flow through the neck.   candle : steady burning in still air, faster in a breeze.
//   pendulum : T = 2 pi sqrt(L / g); depends on the length, not on the size of a small swing.
// Config: { mode: 'ancient', clocks?: ids from sundial, water, sand, candle, pendulum (1 to 5) }
(function () {
  'use strict';
  const P = 'tk', TID = 'timekeeper';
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

  // ================================================================= Timekeeper: clocks through the ages (Class 7)
  // ancient : one old clock at a time runs beside a stopwatch, and a graph plots what the clock reads against the
  //           stopwatch, so a student sees which clocks keep steady time. Every clock follows its real physics:
  //   sundial  : the shadow of a gnomon tilted at the latitude (23 degrees N, India) on a flat dial; the shadow angle
  //              from the noon line is atan(sin(lat) x tan(hour angle)), so the hour lines are not equally spaced.
  //              Clouds hide the Sun and the dial cannot be read.
  //   water    : water runs out of a hole; flow is proportional to the square root of the water's height (Torricelli),
  //              so the flow slows as the level drops and the jar's equal marks fall behind. Keeping the top full gives
  //              a steady flow.
  //   sand     : sand runs through the neck at the same rate whatever the height of sand above it: steady.
  //   candle   : a marked candle burns the same length each hour in still air; a breeze makes it burn faster.
  //   pendulum : T = 2 pi sqrt(L / g), g = 9.8 m/s2; the time for one oscillation depends on the length, not on the
  //              size of a small swing.
  const MODES = ['ancient'];
  const VB = 'viewBox="0 0 640 400"';
  const G = 9.8, LAT = 23;
  const D2R = Math.PI / 180;
  const REAL = 12; // real seconds for a full run of the slow clocks

  const CLK = {
    sundial: { n: T2('Sundial', 'धूप घड़ी'), col: '#F59E0B', sp: 3600, trouble: T2('Clouds cover the Sun', 'सूरज पर बादल'),
      about: T2('A stick (gnomon) tilted at the latitude, 23 degrees here, casts a shadow on the dial. As the Sun moves across the sky, the shadow turns from hour line to hour line.', 'अक्षांश जितनी, यहाँ 23 डिग्री, झुकी छड़ (शंकु) डायल पर छाया डालती है। सूरज आकाश में चलता है तो छाया एक घंटे की रेखा से दूसरी पर घूमती है।') },
    water: { n: T2('Water clock', 'जल घड़ी'), col: '#0EA5E9', sp: 600, span: 7200, trouble: T2('Keep the top pot full', 'ऊपर का बर्तन भरा रखो'),
      about: T2('Water runs out of a small hole into a jar with equal marks, 5 minutes apart. The marks were set with the top pot kept full.', 'छोटे छेद से पानी एक जार में गिरता है, जिस पर 5-5 मिनट के बराबर निशान हैं। ये निशान ऊपर का बर्तन भरा रखकर लगाए गए थे।') },
    sand: { n: T2('Sand clock', 'रेत घड़ी'), col: '#D97706', sp: 300, span: 3600,
      about: T2('Dry sand runs through a narrow neck. This one empties in one hour.', 'सूखी रेत एक पतली गर्दन से गिरती है। ये घड़ी एक घंटे में ख़ाली होती है।') },
    candle: { n: T2('Candle clock', 'मोमबत्ती घड़ी'), col: '#E11D48', sp: 1800, span: 21600, trouble: T2('A breeze blows', 'हवा चलती है'),
      about: T2('A candle with a mark for every hour. In still air it burns down one mark each hour.', 'हर घंटे के निशान वाली मोमबत्ती। शांत हवा में ये हर घंटे एक निशान जितनी जलती है।') },
    pendulum: { n: T2('Pendulum', 'लोलक'), col: '#7C3AED', sp: 1,
      about: T2('A bob on a string swings to and fro. One oscillation is one full to-and-fro swing.', 'धागे से बँधा गोलक इधर-उधर झूलता है। एक दोलन यानी एक बार पूरा जाना और लौटना।') },
  };
  const CLK_IDS = Object.keys(CLK);
  const spanOf = (S) => (S.clk === 'sundial' ? (18 - S.start) * 3600 : CLK[S.clk].span || 0);
  const periodOf = (L) => 2 * Math.PI * Math.sqrt(L / G);
  // Sundial: shadow angle from the noon line (degrees, + in the afternoon) and the Sun's height at the equinox.
  const shadowAng = (hr) => { const H = (hr - 12) * 15 * D2R; return Math.atan2(Math.sin(LAT * D2R) * Math.sin(H), Math.cos(H)) / D2R; };
  const sunAlt = (hr) => Math.asin(Math.cos(LAT * D2R) * Math.cos((hr - 12) * 15 * D2R)) / D2R;
  const two = (n) => (n < 10 ? '0' : '') + n;
  function clockTxt(sec) { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60; return h + ':' + two(m) + ':' + two(s); }
  function hourTxt(hr) { const h = Math.floor(hr + 1e-6), m = Math.round((hr - h) * 60); return (m === 60 ? h + 1 : h) + ':' + two(m === 60 ? 0 : m); }

  function fresh(S) {
    Object.assign(S, { run: false, t: 0, done: false, h: 1, col: 0, burn: 0, phase: 0, swings: [], lastSwingT: 0, trace: [], traceT: 0, flags: {}, hour: S.start });
  }

  // ---------------------------------------------------------------- drawing
  const BACK = (u) => `<defs>
    <linearGradient id="${u}-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDF6E3"/><stop offset="1" stop-color="#F1DDB4"/></linearGradient>
    <linearGradient id="${u}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2563EB"/><stop offset="1" stop-color="#BAE6FD"/></linearGradient>
    <linearGradient id="${u}-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B7793F"/><stop offset="1" stop-color="#7C4A1E"/></linearGradient>
    <linearGradient id="${u}-stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F5EFE4"/><stop offset="1" stop-color="#D6CBB8"/></linearGradient>
    <linearGradient id="${u}-wax" x1="0" x2="1"><stop offset="0" stop-color="#FDE7C8"/><stop offset=".5" stop-color="#FFF8EC"/><stop offset="1" stop-color="#F1CFA0"/></linearGradient>
    <linearGradient id="${u}-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7DD3FC"/><stop offset="1" stop-color="#0284C7"/></linearGradient>
    <linearGradient id="${u}-sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FCD34D"/><stop offset="1" stop-color="#D97706"/></linearGradient>
    <radialGradient id="${u}-sun"><stop offset="0" stop-color="#FFFBEB"/><stop offset=".55" stop-color="#FDE047"/><stop offset="1" stop-color="#F59E0B"/></radialGradient>
    <radialGradient id="${u}-glow"><stop offset="0" stop-color="#FFF7C2" stop-opacity=".9"/><stop offset="1" stop-color="#FFD23F" stop-opacity="0"/></radialGradient>
    <radialGradient id="${u}-bob" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#DDD6FE"/><stop offset=".5" stop-color="#7C3AED"/><stop offset="1" stop-color="#3B0764"/></radialGradient>
  </defs>`;
  const room = (u) => `<rect width="430" height="400" fill="url(#${u}-wall)"/><rect x="0" y="336" width="430" height="64" fill="url(#${u}-wood)"/><rect x="0" y="336" width="430" height="6" fill="#5B3412" opacity=".5"/>`;

  function drawSundial(c) {
    const S = c.st, u = c.uid, t = c.t, hr = S.hour, cloud = S.trouble;
    const alt = sunAlt(hr), sx = 30 + ((hr - 6) / 12) * 370, sy = 118 - Math.max(0, alt) * 1.25;
    let g = `<rect width="430" height="400" fill="#86B95A"/><rect width="430" height="130" fill="url(#${u}-sky)"/><path d="M0 130h430v8H0z" fill="#5E8C3A"/>`;
    g += svgText(16, 20, t(T2('East', 'पूर्व')), { size: 12, fill: '#fff', anchor: 'start' }) + svgText(414, 20, t(T2('West', 'पश्चिम')), { size: 12, fill: '#fff', anchor: 'end' }) + svgText(215, 20, t(T2('looking south', 'दक्षिण की ओर देखते हुए')), { size: 11, fill: '#E0F2FE', w: 600 });
    if (alt > 0) g += `<circle cx="${fx(sx, 1)}" cy="${fx(sy, 1)}" r="34" fill="url(#${u}-glow)"/><circle cx="${fx(sx, 1)}" cy="${fx(sy, 1)}" r="15" fill="url(#${u}-sun)"/>`;
    if (cloud) g += `<g fill="#F1F5F9" stroke="#94A3B8" stroke-width="1.5" transform="translate(${fx(sx, 1)} ${fx(Math.max(40, sy), 1)})"><ellipse cx="-22" cy="4" rx="30" ry="16"/><ellipse cx="14" cy="0" rx="34" ry="20"/><ellipse cx="0" cy="12" rx="46" ry="14"/></g><rect width="430" height="400" y="130" fill="#334155" opacity=".18"/>`;
    // the dial (seen from above, south at the top): hour lines fan out below the gnomon's foot
    const cx = 215, cy = 172, R = 172;
    g += `<path d="M${cx - R - 14} ${cy}A${R + 14} ${R + 14} 0 0 0 ${cx + R + 14} ${cy}z" fill="url(#${u}-stone)" stroke="#A8A29E" stroke-width="3"/>`;
    for (let h = 6; h <= 18; h++) {
      const a = shadowAng(h) * D2R, x = cx - Math.sin(a) * R, y = cy + Math.cos(a) * R;
      g += `<line x1="${cx}" y1="${cy}" x2="${fx(x, 1)}" y2="${fx(y, 1)}" stroke="#78716C" stroke-width="${h === 12 ? 2.5 : 1.5}"/>`;
      const lr = Math.abs(h - 12) % 2 === 1 && Math.abs(h - 12) <= 3 ? R - 40 : R - 16, lx = cx - Math.sin(a) * lr, ly = cy + Math.cos(a) * lr + 5;
      g += svgText(fx(lx, 1), fx(ly, 1), String(h), { size: 13, fill: '#44403C' });
    }
    // shadow of the gnomon
    if (!cloud && alt > 0.5) {
      const a = shadowAng(hr) * D2R, len = Math.min(R - 30, 70 + 30 / Math.tan(alt * D2R));
      const x = cx - Math.sin(a) * len, y = cy + Math.cos(a) * len, px = Math.cos(a) * 7, py = Math.sin(a) * 7;
      g += `<path d="M${fx(cx - px, 1)} ${fx(cy - py, 1)}L${fx(x, 1)} ${fx(y, 1)}L${fx(cx + px, 1)} ${fx(cy + py, 1)}z" fill="#1C1917" opacity=".55"/>`;
    }
    // the gnomon: a triangle along the noon line, its sloping edge pointing to the north (down)
    g += `<path d="M${cx} ${cy}L${cx} ${cy + 96}L${cx + 9} ${cy + 96}L${cx + 9} ${cy + 4}z" fill="#57534E"/><path d="M${cx} ${cy}L${cx} ${cy + 96}" stroke="#292524" stroke-width="3"/>`;
    g += pill(215, 388, cloud ? t(T2('No shadow: the sundial cannot tell the time', 'छाया नहीं: धूप घड़ी समय नहीं बता सकती')) : t(T2('Sundial reads ', 'धूप घड़ी: ')) + hourTxt(hr) + (Math.abs(hr - 12) < 0.26 ? t(T2(' (noon: shortest shadow)', ' (दोपहर: सबसे छोटी छाया)')) : ''), { size: 14, bg: cloud ? 'rgba(71,85,105,.92)' : 'rgba(146,64,14,.92)' });
    return g;
  }
  function drawWater(c) {
    const S = c.st, u = c.uid, t = c.t, top = S.trouble, h = S.h, rate = Math.sqrt(h), flowing = S.col < 1 && h > 0.001;
    let g = room(u);
    // stand
    g += `<rect x="70" y="214" width="16" height="122" fill="#7C4A1E"/><rect x="214" y="214" width="16" height="122" fill="#7C4A1E"/><rect x="60" y="206" width="180" height="12" rx="3" fill="#92400E"/>`;
    // top pot
    const x0 = 80, x1 = 220, yT = 62, yB = 200, wy = yB - (yB - yT) * h;
    if (h > 0.002) g += `<rect x="${x0 + 3}" y="${fx(wy, 1)}" width="${x1 - x0 - 6}" height="${fx(yB - wy, 1)}" fill="url(#${u}-water)" opacity=".85"/>`;
    g += `<path d="M${x0} ${yT - 8}V${yB}H${x1}V${yT - 8}" fill="#E0F2FE" fill-opacity=".25" stroke="#7C2D12" stroke-width="5" stroke-linejoin="round"/><ellipse cx="${(x0 + x1) / 2}" cy="${yT - 8}" rx="${(x1 - x0) / 2}" ry="6" fill="none" stroke="#7C2D12" stroke-width="3"/>`;
    // tap keeping it full, with an overflow
    if (top) g += `<rect x="96" y="18" width="70" height="12" rx="4" fill="#64748B"/><rect x="96" y="18" width="12" height="26" rx="3" fill="#64748B"/><path d="M102 44V${yT + 4}" stroke="#38BDF8" stroke-width="5" class="${P}-dash" stroke-dasharray="6 6"/><path d="M${x1} ${yT + 6}h22v8" fill="none" stroke="#7C2D12" stroke-width="5"/><path d="M${x1 + 22} ${yT + 16}v24" stroke="#38BDF8" stroke-width="3" stroke-dasharray="4 5" class="${P}-dash"/>`;
    // the jet from the hole: speed grows with the square root of the height
    const hx = x1, hy = yB - 8;
    g += `<circle cx="${hx}" cy="${hy}" r="4" fill="#1E293B"/>`;
    if (flowing) {
      const v = 9.5 * rate; let d = `M${hx} ${hy}`;
      for (let s = 0.5; s <= 12; s += 0.5) { const x = hx + v * s, y = hy + 0.55 * s * s; if (y > 336 - (S.col * 96) - 4) { d += `L${fx(x, 1)} ${fx(336 - S.col * 96 - 4, 1)}`; break; } d += `L${fx(x, 1)} ${fx(y, 1)}`; }
      g += `<path d="${d}" fill="none" stroke="#0EA5E9" stroke-width="${fx(2 + 3 * rate, 1)}" stroke-linecap="round" opacity=".9"/>`;
    }
    // the jar with equal marks (5 minutes each when the top pot is kept full)
    const jx0 = 250, jx1 = 360, jT = 228, jB = 330, lvl = jB - (jB - jT - 6) * S.col;
    if (S.col > 0.002) g += `<rect x="${jx0 + 3}" y="${fx(lvl, 1)}" width="${jx1 - jx0 - 6}" height="${fx(jB - lvl, 1)}" fill="url(#${u}-water)" opacity=".85"/>`;
    g += `<path d="M${jx0} ${jT}V${jB}a6 6 0 0 0 6 6H${jx1 - 6}a6 6 0 0 0 6 -6V${jT}" fill="#E0F2FE" fill-opacity=".25" stroke="#334155" stroke-width="4"/>`;
    for (let k = 1; k <= 12; k++) { const y = jB - (jB - jT - 6) * (k / 12); g += `<line x1="${jx1 - 16}" y1="${fx(y, 1)}" x2="${jx1}" y2="${fx(y, 1)}" stroke="#334155" stroke-width="${k % 3 ? 1.5 : 2.5}"/>`; if (k % 3 === 0) g += svgText(jx1 + 8, fx(y + 4, 1), String(k * 5), { size: 12, fill: '#334155', anchor: 'start' }); }
    g += svgText(jx1 + 8, jT - 8, t(T2('min', 'मिनट')), { size: 11, fill: '#334155', anchor: 'start' });
    g += pill(330, 140, t(T2('Flow ', 'बहाव ')) + fx(rate * 100, 0) + ' %', { size: 13, bg: rate < 0.61 && !top ? 'rgba(194,65,12,.92)' : 'rgba(3,105,161,.92)' });
    g += pill(215, 388, top ? t(T2('Level kept the same: the water flows at a steady rate', 'स्तर एक-सा रखा: पानी एक-सी रफ़्तार से बहता है')) : rate < 0.61 ? t(T2('Less water on top: it pushes less and flows slower', 'ऊपर कम पानी: दबाव कम, बहाव धीमा')) : t(T2('Water reads ', 'जल घड़ी: ')) + fx(S.col * 60, 0) + ' ' + t(T2('min', 'मिनट')), { size: 13, bg: 'rgba(15,23,42,.82)' });
    return g;
  }
  function drawSand(c) {
    const S = c.st, u = c.uid, t = c.t, f = Math.min(1, S.t / 3600), left = 1 - f;
    let g = room(u);
    const cx = 215, top = 58, neck = 196, bot = 326, w = 92;
    const bulbTop = `M${cx - w} ${top}C${cx - w} ${top + 80} ${cx - 8} ${neck - 30} ${cx - 6} ${neck}H${cx + 6}C${cx + 8} ${neck - 30} ${cx + w} ${top + 80} ${cx + w} ${top}z`;
    const bulbBot = `M${cx - 6} ${neck}C${cx - 8} ${neck + 30} ${cx - w} ${bot - 80} ${cx - w} ${bot}H${cx + w}C${cx + w} ${bot - 80} ${cx + 8} ${neck + 30} ${cx + 6} ${neck}z`;
    g += `<clipPath id="${u}-ct"><path d="${bulbTop}"/></clipPath><clipPath id="${u}-cb"><path d="${bulbBot}"/></clipPath>`;
    // sand left on top: a cone above the neck, so its height goes as the cube root of what is left
    const hTop = (neck - top - 6) * Math.cbrt(left);
    if (left > 0.002) g += `<rect x="${cx - w}" y="${fx(neck - hTop, 1)}" width="${2 * w}" height="${fx(hTop, 1)}" fill="url(#${u}-sand)" clip-path="url(#${u}-ct)"/>`;
    // the pile below grows as a cone too
    const hp = (bot - neck - 12) * Math.cbrt(f);
    if (f > 0.002) g += `<path d="M${cx - w} ${bot}L${cx} ${fx(bot - hp, 1)}L${cx + w} ${bot}z" fill="url(#${u}-sand)" clip-path="url(#${u}-cb)"/><rect x="${cx - w}" y="${fx(bot - Math.min(hp, 18) * 0.5, 1)}" width="${2 * w}" height="30" fill="#D97706" clip-path="url(#${u}-cb)"/>`;
    if (left > 0.002) g += `<line x1="${cx}" y1="${neck}" x2="${cx}" y2="${fx(bot - hp, 1)}" stroke="#D97706" stroke-width="3" stroke-dasharray="3 4" class="${S.run ? P + '-dash' : ''}"/>`;
    g += `<path d="${bulbTop}" fill="#E0F2FE" fill-opacity=".22" stroke="#64748B" stroke-width="3"/><path d="${bulbBot}" fill="#E0F2FE" fill-opacity=".22" stroke="#64748B" stroke-width="3"/>`;
    g += `<rect x="${cx - w - 18}" y="${top - 16}" width="${2 * w + 36}" height="16" rx="5" fill="url(#${u}-wood)"/><rect x="${cx - w - 18}" y="${bot}" width="${2 * w + 36}" height="10" rx="5" fill="url(#${u}-wood)"/>`;
    g += `<rect x="${cx - w - 12}" y="${top}" width="8" height="${bot - top}" fill="#7C4A1E"/><rect x="${cx + w + 4}" y="${top}" width="8" height="${bot - top}" fill="#7C4A1E"/>`;
    g += pill(215, 388, f >= 1 ? t(T2('All the sand has fallen: one hour has passed', 'सारी रेत गिर गई: एक घंटा बीत गया')) : t(T2('Sand falls at the same rate all the way: ', 'रेत पूरे समय एक-सी रफ़्तार से गिरती है: ')) + fx(f * 60, 0) + ' ' + t(T2('min', 'मिनट')), { size: 13, bg: 'rgba(146,64,14,.92)' });
    return g;
  }
  function drawCandle(c) {
    const S = c.st, u = c.uid, t = c.t, burned = Math.min(1, S.burn / 21600), wind = S.trouble;
    let g = room(u);
    const cx = 215, base = 322, full = 240, w = 40, topY = base - full * (1 - burned);
    g += `<ellipse cx="${cx}" cy="${base + 8}" rx="70" ry="12" fill="#A16207"/><rect x="${cx - 60}" y="${base}" width="120" height="10" rx="4" fill="#CA8A04"/>`;
    if (burned < 1) {
      g += `<rect x="${cx - w / 2}" y="${fx(topY, 1)}" width="${w}" height="${fx(base - topY, 1)}" fill="url(#${u}-wax)" stroke="#E4B77E" stroke-width="1.5"/>`;
      for (let k = 1; k <= 6; k++) { const y = base - full * (1 - k / 6); if (y < topY - 1) continue; g += `<line x1="${cx - w / 2}" y1="${fx(y, 1)}" x2="${cx + w / 2}" y2="${fx(y, 1)}" stroke="#B91C1C" stroke-width="2.5"/>`; }
      for (let k = 0; k <= 6; k++) { const y = base - full * (1 - k / 6); g += svgText(cx - w / 2 - 10, fx(y + 4, 1), k + ' h', { size: 12, fill: y < topY - 1 ? '#A8A29E' : '#7F1D1D', anchor: 'end' }); }
      const lean = wind ? 14 : 0, fl = c.reduced() ? 0 : Math.sin(S._t * 13) * 1.5;
      g += `<path d="M${cx} ${fx(topY, 1)}v-8" stroke="#1C1917" stroke-width="2"/>`;
      g += `<circle cx="${cx + lean}" cy="${fx(topY - 26, 1)}" r="34" fill="url(#${u}-glow)"/><path d="M${cx} ${fx(topY - 6, 1)}c-10 -8 -9 -20 ${fx(lean + fl, 1)} ${-32 - (wind ? 0 : 4)}c${fx(9 - lean / 2, 1)} 12 10 24 ${fx(-lean - fl, 1)} ${32 + (wind ? 0 : 4)}z" fill="#FB923C"/><path d="M${cx} ${fx(topY - 8, 1)}c-4 -4 -4 -10 ${fx(lean / 2, 1)} -16c4 6 4 12 ${fx(-lean / 2, 1)} 16z" fill="#FEF08A"/>`;
      if (wind) for (let k = 0; k < 3; k++) { const y = topY - 50 + k * 18, x = 60 + ((S._t * 80 + k * 50) % 90); g += `<path d="M${fx(x, 1)} ${fx(y, 1)}q20 -8 40 0t40 0" fill="none" stroke="#94A3B8" stroke-width="3" stroke-linecap="round" opacity=".8"/>`; }
    } else g += `<ellipse cx="${cx}" cy="${base - 3}" rx="26" ry="6" fill="#FDE7C8"/>`;
    g += pill(215, 388, burned >= 1 ? t(T2('The candle has burnt out', 'मोमबत्ती पूरी जल गई')) : wind ? t(T2('The breeze makes it burn faster', 'हवा से ये ज़्यादा तेज़ जलती है')) : t(T2('Candle reads ', 'मोमबत्ती घड़ी: ')) + hourTxt(S.burn / 3600) + ' h', { size: 13, bg: 'rgba(127,29,29,.9)' });
    return g;
  }
  function drawPendulum(c) {
    const S = c.st, u = c.uid, t = c.t, Lpx = S.L * 145, ang = S.A * Math.cos(S.phase), px = 215, py = 34;
    const bx = px + Lpx * Math.sin(ang * D2R), by = py + Lpx * Math.cos(ang * D2R);
    let g = room(u);
    g += `<rect x="120" y="16" width="190" height="14" rx="4" fill="url(#${u}-wood)"/><rect x="${px - 4}" y="28" width="8" height="8" fill="#334155"/>`;
    const ex = (a) => [px + Lpx * Math.sin(a * D2R), py + Lpx * Math.cos(a * D2R)];
    const l = ex(-S.A), r = ex(S.A);
    g += `<path d="M${fx(l[0], 1)} ${fx(l[1], 1)}A${fx(Lpx, 1)} ${fx(Lpx, 1)} 0 0 0 ${fx(r[0], 1)} ${fx(r[1], 1)}" fill="none" stroke="#A78BFA" stroke-width="2" stroke-dasharray="5 6"/>`;
    g += `<line x1="${px}" y1="${py}" x2="${px}" y2="${fx(py + Lpx + 22, 1)}" stroke="#CBD5E1" stroke-width="1.5" stroke-dasharray="3 5"/>`;
    g += `<line x1="${px}" y1="${py}" x2="${fx(bx, 1)}" y2="${fx(by, 1)}" stroke="#334155" stroke-width="2"/><circle cx="${fx(bx, 1)}" cy="${fx(by, 1)}" r="15" fill="url(#${u}-bob)"/>`;
    // a ruler for the length
    g += `<line x1="70" y1="${py}" x2="70" y2="${fx(py + Lpx, 1)}" stroke="#7C3AED" stroke-width="3"/><path d="M62 ${py}h16M62 ${fx(py + Lpx, 1)}h16" stroke="#7C3AED" stroke-width="3"/>`;
    g += pill(70, Math.min(330, py + Lpx + 28), fx(S.L, 1) + ' m', { size: 13, bg: 'rgba(91,33,182,.92)' });
    g += pill(330, 60, t(T2('Swing ', 'झूला ')) + S.A + ' ' + t(T2('degrees', 'डिग्री')), { size: 12, bg: 'rgba(71,85,105,.85)' });
    const n = S.swings.length;
    g += pill(215, 388, n ? t(T2('Oscillations: ', 'दोलन: ')) + n + ' · ' + t(T2('one takes ', 'एक में ')) + fx(S.swings[n - 1], 2) + ' s' : t(T2('Press Run and count the oscillations', '"चलाओ" दबाओ और दोलन गिनो')), { size: 13, bg: 'rgba(76,29,149,.92)' });
    return g;
  }
  const DRAW = { sundial: drawSundial, water: drawWater, sand: drawSand, candle: drawCandle, pendulum: drawPendulum };

  // the stopwatch and the graph, on the right of the scene
  function drawPanel(c) {
    const S = c.st, t = c.t, id = S.clk, C = CLK[id];
    let g = `<rect x="436" y="10" width="196" height="380" rx="14" fill="#0F172A" opacity=".94"/>`;
    g += svgText(534, 32, t(T2('Stopwatch', 'स्टॉपवॉच')), { size: 13, fill: '#E2E8F0' });
    const cx = 534, cy = 84, r = 40, sec = S.t, frac = id === 'pendulum' ? (sec % 60) / 60 : Math.min(1, sec / Math.max(1, spanOf(S)));
    const a = frac * 2 * Math.PI - Math.PI / 2;
    g += `<circle cx="${cx}" cy="${cy}" r="${r + 6}" fill="#1E293B" stroke="#94A3B8" stroke-width="3"/><rect x="${cx - 6}" y="${cy - r - 16}" width="12" height="9" rx="2" fill="#94A3B8"/>`;
    for (let k = 0; k < 12; k++) { const b = (k / 12) * 2 * Math.PI; g += `<line x1="${fx(cx + Math.cos(b) * (r - 2), 1)}" y1="${fx(cy + Math.sin(b) * (r - 2), 1)}" x2="${fx(cx + Math.cos(b) * (r + 3), 1)}" y2="${fx(cy + Math.sin(b) * (r + 3), 1)}" stroke="#64748B" stroke-width="2"/>`; }
    g += `<line x1="${cx}" y1="${cy}" x2="${fx(cx + Math.cos(a) * (r - 6), 1)}" y2="${fx(cy + Math.sin(a) * (r - 6), 1)}" stroke="#F43F5E" stroke-width="3" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="4" fill="#F43F5E"/>`;
    g += svgText(cx, 152, id === 'pendulum' ? fx(sec, 1) + ' s' : clockTxt(sec), { size: 19, fill: '#5EEAD4', w: 800 });
    g += svgText(cx, 170, id === 'pendulum' ? t(T2('real seconds', 'असली सेकंड')) : t(T2('sped up: 1 s here = ', 'तेज़ किया: यहाँ 1 सेकंड = ')) + (C.sp >= 3600 ? '1 h' : fx(C.sp / 60, 0) + ' min'), { size: 10.5, fill: '#94A3B8', w: 600 });
    // graph
    const X0 = 462, X1 = 616, Y0 = 336, Y1 = 206;
    g += `<rect x="${X0}" y="${Y1}" width="${X1 - X0}" height="${Y0 - Y1}" fill="#111C33" stroke="#334155"/>`;
    if (id === 'pendulum') {
      g += svgText(534, 196, t(T2('Time of each oscillation', 'हर दोलन का समय')), { size: 11.5, fill: '#E2E8F0' });
      const Tm = 3, list = S.swings.slice(-8), bw = (X1 - X0) / 8;
      const yT = Y0 - (periodOf(S.L) / Tm) * (Y0 - Y1);
      list.forEach((v, i) => { const hgt = (v / Tm) * (Y0 - Y1); g += `<rect x="${fx(X0 + i * bw + 3, 1)}" y="${fx(Y0 - hgt, 1)}" width="${fx(bw - 6, 1)}" height="${fx(hgt, 1)}" rx="2" fill="${C.col}"/>`; });
      g += `<line x1="${X0}" y1="${fx(yT, 1)}" x2="${X1}" y2="${fx(yT, 1)}" stroke="#FDE047" stroke-width="1.5" stroke-dasharray="4 4"/>`;
      g += svgText(X0 - 4, Y0 + 4, '0', { size: 10, fill: '#94A3B8', anchor: 'end' }) + svgText(X0 - 4, Y1 + 4, '3 s', { size: 10, fill: '#94A3B8', anchor: 'end' });
      g += wrapText(534, 354, list.length >= 3 ? t(T2('Every oscillation takes the same time', 'हर दोलन में बराबर समय')) : t(T2('Bars appear as it swings', 'झूलने पर पट्टियाँ बनेंगी')), 26, { size: 11.5, fill: '#FDE68A', w: 700 });
      return g;
    }
    g += svgText(534, 196, t(T2('Clock reading vs stopwatch', 'घड़ी की पढ़ाई बनाम स्टॉपवॉच')), { size: 11.5, fill: '#E2E8F0' });
    const span = spanOf(S), ymax = id === 'water' ? 3600 : span;
    const px = (x) => X0 + (x / span) * (X1 - X0), py = (y) => Y0 - (Math.min(y, ymax) / ymax) * (Y0 - Y1);
    g += `<line x1="${X0}" y1="${Y0}" x2="${fx(px(Math.min(span, ymax)), 1)}" y2="${Y1}" stroke="#64748B" stroke-width="1.5" stroke-dasharray="4 4"/>`;
    let d = '', pen = false;
    S.trace.forEach((p) => { if (p[1] == null) { pen = false; return; } d += (pen ? 'L' : 'M') + fx(px(p[0]), 1) + ' ' + fx(py(p[1]), 1); pen = true; });
    if (d) g += `<path d="${d}" fill="none" stroke="${C.col}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
    g += svgText(X1, Y0 + 13, t(T2('stopwatch', 'स्टॉपवॉच')) + ' →', { size: 10, fill: '#94A3B8', anchor: 'end' }) + svgText(X0 + 4, Y1 + 13, '↑ ' + t(T2('clock', 'घड़ी')), { size: 10, fill: '#94A3B8', anchor: 'start' });
    const v = verdict(S);
    g += wrapText(534, 366, t(v || T2('Dashed line: a perfect clock', 'टूटी रेखा: एकदम सही घड़ी')), 28, { size: 11.5, fill: '#FDE68A', w: 700 });
    return g;
  }
  function verdict(S) {
    const f = S.flags;
    if (f.slowed) return T2('Curve bends down: it slows', 'वक्र नीचे झुका: ये धीमी पड़ती है');
    if (f.sped) return T2('Above the line: it runs fast', 'रेखा से ऊपर: ये तेज़ चलती है');
    if (f.cloudy) return T2('A gap: no Sun, no reading', 'ख़ाली जगह: सूरज नहीं, पढ़ाई नहीं');
    if (f.steady) return T2('On the line: it keeps steady time', 'रेखा पर: ये एक-सा समय रखती है');
    return null;
  }

  // ---------------------------------------------------------------- the mode
  function reading(S) {
    if (S.clk === 'sundial') return S.trouble ? null : S.hour - S.start;
    if (S.clk === 'water') return S.col * 3600;
    if (S.clk === 'sand') return Math.min(S.t, 3600);
    if (S.clk === 'candle') return Math.min(S.burn, 21600);
    return S.t;
  }
  const ancient = {
    init(cfg) {
      const list = cfg.clocks || CLK_IDS;
      const S = { list, clk: list[0], start: 6, L: 1, A: 10, trouble: false, res: {}, live: T2('Pick a clock and press Run. Watch it beside the stopwatch.', 'कोई घड़ी चुनो और "चलाओ" दबाओ। उसे स्टॉपवॉच के साथ देखो।') };
      fresh(S);
      return S;
    },
    view(c) {
      const t = c.t, S = c.st, id = S.clk, C = CLK[id];
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('An old clock beside a stopwatch and a graph', 'स्टॉपवॉच और ग्राफ़ के साथ एक पुरानी घड़ी')))}">${BACK(c.uid)}<g data-d="scene"></g><g data-d="panel"></g></svg>`;
      let extra = '';
      if (id === 'sundial') extra = slider('slider:hour', t(T2('Time of day', 'दिन का समय')), 6, 18, 0.5, S.hour);
      if (id === 'pendulum') extra = slider('slider:length', t(T2('Length of the string', 'धागे की लंबाई')), 0.2, 2, 0.1, S.L) + slider('slider:swing', t(T2('Size of the swing', 'झूले का आकार')), 4, 20, 2, S.A);
      const side = `<p class="${P}-h">${esc(t(T2('Clocks', 'घड़ियाँ')))}</p><div class="${P}-row">${S.list.map((k) => chip('clock:' + k, t(CLK[k].n), k === id, CLK[k].col)).join('')}</div>
        <div class="${P}-row">${btn('run', t(T2('Run', 'चलाओ')), { icon: ICON.play, pressed: S.run })}${btn('reset', t(T2('Start again', 'फिर से')), { icon: ICON.reset, cls: 'alt' })}${C.trouble ? chip('trouble', t(C.trouble), S.trouble) : ''}</div>
        ${extra}<div class="${P}-card" data-d="card"></div><div data-d="table"></div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, id = S.clk, C = CLK[id];
      c.set('scene', DRAW[id](c));
      c.set('panel', drawPanel(c));
      S.list.forEach((k) => c.press('clock:' + k, k === id));
      c.press('run', S.run);
      if (C.trouble) c.press('trouble', S.trouble);
      const rb = c.root.querySelector('[data-key="run"] span'); const rl = t(S.run ? T2('Pause', 'रोको') : T2('Run', 'चलाओ')); if (rb && rb.textContent !== rl) rb.textContent = rl;
      if (id === 'sundial') { c.sync('slider:hour', S.hour); c.out('slider:hour', hourTxt(S.hour)); }
      if (id === 'pendulum') { c.sync('slider:length', S.L); c.out('slider:length', fx(S.L, 1) + ' m'); c.sync('slider:swing', S.A); c.out('slider:swing', S.A + ' ' + t(T2('degrees', 'डिग्री'))); }
      let card = `<b>${esc(t(C.n))}</b>: ${esc(t(C.about))}`;
      if (id === 'pendulum') card += `<br>${esc(t(T2('Worked out: T = 2π√(L / g) = ', 'हिसाब से: T = 2π√(L / g) = ')))}<b>${fx(periodOf(S.L), 2)} s</b>`;
      if (id === 'water') card += `<br>${esc(t(T2('In old India a ghatika (a bowl with a tiny hole that sinks in water) measured one ghati, about 24 minutes.', 'पुराने भारत में घटिका (छोटे छेद वाला कटोरा जो पानी में डूबता है) एक घटी, यानी लगभग 24 मिनट, मापती थी।')))}`;
      if (id === 'sundial') card += `<br>${esc(t(T2('The hour lines are not equally spaced: they crowd near noon.', 'घंटे की रेखाएँ बराबर दूरी पर नहीं हैं: दोपहर के पास पास-पास हैं।')))}`;
      c.set('card', card);
      const done = S.list.filter((k) => S.res[k]);
      const W = { steady: T2('steady', 'एक-सी'), slowed: T2('slows down', 'धीमी पड़ती है'), sped: T2('runs fast in a breeze', 'हवा में तेज़'), cloudy: T2('needs sunshine', 'धूप चाहिए') };
      c.set('table', done.length ? `<table class="${P}-tbl"><tr><th>${esc(t(T2('Clock', 'घड़ी')))}</th><th>${esc(t(T2('What you saw', 'तुमने क्या देखा')))}</th></tr>${done.map((k) => `<tr><td>${esc(t(CLK[k].n))}</td><td>${esc(Object.keys(W).filter((w) => S.res[k][w]).map((w) => t(W[w])).join(', ') || '…')}</td></tr>`).join('')}</table>` : '');
    },
    tick(c, dt) {
      const S = c.st, id = S.clk, C = CLK[id];
      if (S.run) {
        const ds = dt * C.sp, span = spanOf(S);
        if (id === 'pendulum') {
          const T = periodOf(S.L), before = Math.floor(S.phase / (2 * Math.PI));
          S.t += ds; S.phase += (2 * Math.PI * ds) / T;
          if (Math.floor(S.phase / (2 * Math.PI)) > before) { S.swings.push(S.t - S.lastSwingT); S.lastSwingT = S.t; if (S.swings.length > 40) S.swings.shift(); c.emit('period'); if (S.swings.length === 1) c.say(T2(`One oscillation took ${fx(S.swings[0], 2)} seconds.`, `एक दोलन में ${fx(S.swings[0], 2)} सेकंड लगे।`)); }
        } else {
          const step = Math.min(ds, span - S.t);
          const n = Math.max(1, Math.ceil(step / 20));
          for (let i = 0; i < n; i++) {
            const d = step / n;
            if (id === 'water') { const r = (S.trouble ? 1 : Math.sqrt(Math.max(0, S.h))) / 3600; S.col = Math.min(1, S.col + r * d); if (!S.trouble) S.h = Math.max(0, S.h - r * d); }
            if (id === 'candle') S.burn += d * (S.trouble ? 1.5 : 1);
            if (id === 'sundial') S.hour = Math.min(18, S.hour + d / 3600);
          }
          S.t += step;
          S.traceT += dt;
          if (S.traceT > 0.12 || S.t >= span) { S.traceT = 0; S.trace.push([S.t, reading(S)]); }
          const over = S.t >= span - 1e-6 || (id === 'water' && S.col >= 1 - 1e-6) || (id === 'candle' && S.burn >= 21600);
          if (over) { S.run = false; S.done = true; c.emit('finished'); c.say(T2('The run is over. Look at the graph.', 'चलना पूरा हुआ। ग्राफ़ देखो।')); }
        }
      }
      judge(c);
    },
    act(c, key) {
      const S = c.st;
      if (key.startsWith('clock:')) {
        const id = key.slice(6); if (!CLK[id]) return;
        S.clk = id; S.trouble = false; S.start = 6; fresh(S);
        c.emit('picked:' + id); c.say(T2(CLK[id].n.en + ' is ready. Press Run.', CLK[id].n.hi + ' तैयार है। "चलाओ" दबाओ।'));
        c.record(T2('Picked ' + CLK[id].n.en, CLK[id].n.hi + ' चुनी'));
        c.redraw(); return;
      }
      if (key === 'run') {
        if (S.run) { S.run = false; c.say(T2('Paused.', 'रुका।')); return; }
        if (S.done) { const tr = S.trouble; fresh(S); S.trouble = tr; }
        if (S.clk === 'sundial' && S.hour >= 18) { S.start = 6; fresh(S); }
        S.run = true; c.emit('ran'); c.record(T2('Ran the ' + CLK[S.clk].n.en.toLowerCase(), CLK[S.clk].n.hi + ' चलाई'));
        c.say(T2('Running beside the stopwatch…', 'स्टॉपवॉच के साथ चल रही है…'));
        if (S.clk !== 'pendulum' && !S.trace.length) S.trace.push([0, reading(S)]);
        return;
      }
      if (key === 'reset') { const id = S.clk; S.start = 6; fresh(S); S.trouble = false; c.emit('reset'); c.say(T2('Back to the start.', 'फिर से शुरुआत।')); if (id === 'sundial') c.redraw(); return; }
      if (key === 'trouble' && CLK[S.clk].trouble) {
        S.trouble = !S.trouble;
        const id = S.clk;
        if (S.trouble) {
          if (id === 'sundial') { c.emit('cloudy'); c.say(T2('Clouds! No shadow, so the sundial shows nothing. The stopwatch goes on.', 'बादल! छाया नहीं, इसलिए धूप घड़ी कुछ नहीं दिखाती। स्टॉपवॉच चलती रहती है।')); }
          if (id === 'water') { S.h = 1; c.emit('topped'); c.say(T2('A tap keeps the top pot full. The extra water spills out of the side pipe.', 'नल ऊपर का बर्तन भरा रखता है। फ़ालतू पानी बगल की नली से बह जाता है।')); }
          if (id === 'candle') { c.emit('breeze'); c.say(T2('A breeze blows on the flame.', 'लौ पर हवा चलती है।')); }
        } else c.say(T2('Back to normal.', 'फिर से सामान्य।'));
        c.record(T2((S.trouble ? 'Turned on: ' : 'Turned off: ') + CLK[id].trouble.en, CLK[id].trouble.hi + (S.trouble ? ': चालू' : ': बंद')));
      }
    },
    input(c, key, v) {
      const S = c.st;
      if (key === 'slider:hour' && S.clk === 'sundial') { S.start = v; fresh(S); S.hour = v; c.emit('moved'); c.emit('moved:hour'); if (Math.abs(v - 12) < 0.26) { c.emit('noon'); c.say(T2('Noon: the Sun is highest and the shadow is shortest, along the noon line.', 'दोपहर: सूरज सबसे ऊँचा और छाया सबसे छोटी, दोपहर की रेखा पर।')); } }
      if (key === 'slider:length' && S.clk === 'pendulum') { S.L = Math.round(v * 10) / 10; S.swings = []; S.lastSwingT = S.t; S.phase = Math.floor(S.phase / (2 * Math.PI)) * 2 * Math.PI; S.flags.steady = false; c.emit('moved'); c.emit('moved:length'); c.say(T2(`Length ${fx(S.L, 1)} m. Run it and count again.`, `लंबाई ${fx(S.L, 1)} मीटर। चलाओ और फिर से गिनो।`)); }
      if (key === 'slider:swing' && S.clk === 'pendulum') { S.A = v; S.swings = []; S.lastSwingT = S.t; S.phase = Math.floor(S.phase / (2 * Math.PI)) * 2 * Math.PI; S.flags.steady = false; c.emit('moved'); c.emit('moved:swing'); c.say(T2(`Swing of ${v} degrees. Does one oscillation take longer now?`, `${v} डिग्री का झूला। क्या अब एक दोलन में ज़्यादा समय लगता है?`)); }
    },
    keys(cfg) {
      const list = cfg.clocks || CLK_IDS, T = list.map((k) => 'clock:' + k).concat(['run', 'reset']);
      if (list.some((k) => CLK[k].trouble)) T.push('trouble');
      if (list.includes('sundial')) T.push('slider:hour');
      if (list.includes('pendulum')) T.push('slider:length', 'slider:swing');
      return { targets: T, events: list.map((k) => 'picked:' + k).concat(['ran', 'reset', 'finished', 'steady', 'slowed', 'sped', 'cloudy', 'topped', 'breeze', 'period', 'moved', 'moved:hour', 'moved:length', 'moved:swing', 'noon']) };
    },
  };
  // What the clock is doing now; events repeat while the state holds, so a guided step is met however it was reached.
  function judge(c) {
    const S = c.st, id = S.clk, f = S.flags, span = spanOf(S), say1 = (k, m) => { if (!f['_' + k]) { f['_' + k] = 1; c.say(m); } };
    const mark = (k) => { f[k] = true; S.res[id] = S.res[id] || {}; S.res[id][k] = true; c.emit(k); };
    if (id === 'water' && !S.trouble && S.t > 0 && Math.sqrt(S.h) <= 0.6) { mark('slowed'); say1('slowed', T2('The water now flows slower than at the start. The jar reading falls behind the stopwatch.', 'अब पानी शुरुआत से धीमा बहता है। जार की पढ़ाई स्टॉपवॉच से पीछे रह जाती है।')); }
    if (id === 'water' && S.trouble && S.t >= 0.15 * span && Math.abs(S.col * 3600 - S.t) < 0.06 * S.t + 60) { mark('steady'); say1('steadyw', T2('With the top kept full, the jar fills one mark every 5 minutes: steady.', 'ऊपर भरा रखने पर जार हर 5 मिनट में एक निशान भरता है: एक-सा।')); }
    if (id === 'sand' && S.t >= 0.3 * span) { mark('steady'); say1('steady', T2('The sand clock stays on the dashed line: it keeps steady time.', 'रेत घड़ी टूटी रेखा पर ही रहती है: ये एक-सा समय रखती है।')); }
    if (id === 'candle' && S.t > 0) {
      if (S.burn - S.t > 0.05 * S.t + 300) { mark('sped'); say1('sped', T2('In the breeze the candle burns faster, so it shows more hours than have passed.', 'हवा में मोमबत्ती तेज़ जलती है, इसलिए बीते समय से ज़्यादा घंटे दिखाती है।')); }
      else if (!S.trouble && S.t >= 0.3 * span && Math.abs(S.burn - S.t) < 0.03 * S.t) { mark('steady'); say1('steady', T2('In still air the candle burns one mark each hour: steady.', 'शांत हवा में मोमबत्ती हर घंटे एक निशान जलती है: एक-सी।')); }
    }
    if (id === 'sundial') {
      if (S.trouble && S.run) { mark('cloudy'); }
      else if (!S.trouble && S.hour - S.start >= 2) { mark('steady'); say1('steady', T2('The shadow keeps pace with the stopwatch while the Sun shines.', 'जब तक धूप है, छाया स्टॉपवॉच के साथ-साथ चलती है।')); }
    }
    if (id === 'pendulum' && S.swings.length >= 3) { mark('steady'); say1('steady' + S.L + '-' + S.A, T2(`Every oscillation takes ${fx(S.swings[S.swings.length - 1], 2)} s. The pendulum is steady.`, `हर दोलन में ${fx(S.swings[S.swings.length - 1], 2)} सेकंड लगते हैं। लोलक एक-सा है।`)); }
  }

  const IMPL = { ancient };
  NCA_T.register({
    id: TID,
    css: BASE_CSS,
    validate(c) {
      if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
      const e = checkKeys(c, ['mode', 'clocks']);
      if (!MODES.includes(c.mode)) { e.push('mode: one of ' + MODES.join(', ')); return e; }
      e.push(...checkList(c, 'clocks', CLK_IDS, 1, 5));
      return e;
    },
    keys(c) { const M = IMPL[c && c.mode]; return M ? M.keys(c) : { targets: [], events: [] }; },
    demo: { mode: 'ancient', clocks: CLK_IDS },
    modes: MODES,
    clocks: CLK_IDS,
    mount(root, config, api) { return mountKit(root, config, api, IMPL); },
  });
})();
