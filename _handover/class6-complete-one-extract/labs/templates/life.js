// Template: Life lab (Class 7 life processes in animals and plants, and food for a growing body). Every view runs
// from a small model, not a script:
//   absorb  : bites of food travel mouth -> food pipe -> stomach -> small intestine -> large intestine -> out. In the
//             small intestine each bite is absorbed at a rate k * S, where S is the absorbing surface set by the
//             villi slider (flat wall S = 1, long villi S = 8), so the share absorbed is 1 - e^(-k S T). Absorbed food
//             rides the blood to the body cells (energy); the undigested part leaves.
//   animals : an amoeba pushes out pseudopodia, closes them round food into a food vacuole and digests it; a cow
//             chews and swallows grass to the rumen, brings the cud back up, chews it again and sends it on.
//   breathe : human (lungs), fish (gills), earthworm (moist skin), insect (spiracles and air tubes) and frog (lungs on
//             land, skin in water) on land or in water; each organ works only where it can get oxygen.
//   stem    : a cut stem in red water: the colour climbs the xylem with time and shows in a cross-section; on a whole
//             plant, food moves down the phloem; ringing the bark stops it, so the stem swells above the ring over
//             days while water still rises in the xylem.
//   gas     : a plant in a sealed jar: dCO2/dt = R - P, with respiration R always on and photosynthesis P set by the
//             light; lime water turns milky once carbon dioxide has built up.
//   plate   : build a thali; each food adds to five food-group bars (energy, body-building, protective, water,
//             fibre); a balanced plate fills them all. No calorie numbers.
// Config: { mode, animals?: ids (breathe), foods?: ids (plate) }
(function () {
  'use strict';
  const P = 'lf', TID = 'life';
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

  // ================================================================= Life processes (Class 7)
  const MODES = ['absorb', 'animals', 'breathe', 'stem', 'gas', 'plate'];
  const VB = 'viewBox="0 0 640 400"';
  const r1 = (v) => Math.round(v * 10) / 10;
  const svgOpen = (c, label, bg) => `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(c.t(label))}">${bg || ''}<g data-d="scene"></g></svg>`;
  const pathOf = (pts) => 'M' + pts.map((p) => r1(p[0]) + ' ' + r1(p[1])).join('L');
  // a smooth closed outline through points
  function blob(pts) {
    const n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let m = mid(pts[0], pts[1]), d = `M${r1(m[0])} ${r1(m[1])}`;
    for (let i = 1; i <= n; i++) { const p = pts[i % n]; m = mid(p, pts[(i + 1) % n]); d += `Q${r1(p[0])} ${r1(p[1])} ${r1(m[0])} ${r1(m[1])}`; }
    return d + 'Z';
  }
  // the point a fraction f of the way along a polyline
  function along(pts, f) {
    if (pts.length < 2) return pts[0].slice();
    const seg = []; let tot = 0;
    for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); tot += l; }
    let d = clamp(f, 0, 1) * tot;
    for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? clamp(d / seg[i], 0, 1) : 0; return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)]; } d -= seg[i]; }
    return pts[pts.length - 1].slice();
  }
  // a repeatable pseudo-random number in [0, 1) from an integer
  const hash = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  // emit an event at most once every `gap` seconds (state events re-fire while the state holds)
  function pulse(c, ev, gap) { const S = c.st; S._em = S._em || {}; if (S._em[ev] != null && S._t - S._em[ev] < (gap || 0.3)) return; S._em[ev] = S._t; c.emit(ev); }
  const dot = (x, y, r, fill, o) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r || 4}" fill="${fill}"${o != null ? ` opacity="${r1(o)}"` : ''}/>`;
  const tick2 = (ok) => (ok ? '✓' : '–');

  // ================================================================= absorb: the food's journey
  const GUT = {
    mouth: { pts: [[165, 68], [165, 68]], dur: 1.6, n: T2('Mouth', 'मुँह'), info: T2('Teeth cut and chew the food. Saliva wets it and starts to digest starch.', 'दाँत खाने को काटते और चबाते हैं। लार उसे गीला करती है और मंड (स्टार्च) को पचाना शुरू करती है।') },
    pipe: { pts: [[165, 74], [167, 112], [172, 150]], dur: 1.0, n: T2('Food pipe', 'खाने की नली'), info: T2('The food pipe squeezes the food down to the stomach.', 'खाने की नली सिकुड़कर खाने को नीचे आमाशय तक धकेलती है।') },
    stomach: { pts: [[172, 152], [198, 152], [220, 168], [222, 190], [204, 204], [184, 208]], dur: 2.6, n: T2('Stomach', 'आमाशय'), info: T2('The stomach churns the food with acid and digestive juices. The acid also kills germs.', 'आमाशय खाने को अम्ल और पाचक रसों के साथ मथता है। अम्ल कीटाणुओं को भी मारता है।') },
    small: { pts: [[184, 208], [200, 232], [238, 242], [102, 242], [102, 260], [238, 260], [238, 278], [102, 278], [102, 296], [238, 296], [252, 322], [262, 330]], dur: 4.0, n: T2('Small intestine', 'छोटी आँत'), info: T2('Digestion is completed here. Tiny finger-like villi on its wall absorb the digested food into the blood.', 'यहाँ पाचन पूरा होता है। इसकी दीवार पर उँगली जैसे छोटे दीर्घरोम (विलाई) पचे हुए खाने को ख़ून में सोख लेते हैं।') },
    large: { pts: [[262, 330], [262, 222], [80, 222], [80, 330], [110, 352], [158, 362], [165, 378]], dur: 3.2, n: T2('Large intestine', 'बड़ी आँत'), info: T2('The large intestine takes back water from the undigested food. The rest leaves through the anus (egestion).', 'बड़ी आँत बिना पचे खाने से पानी वापस सोख लेती है। बाक़ी गुदा से बाहर निकल जाता है (बहिःक्षेपण)।') },
  };
  const GUT_IDS = Object.keys(GUT);
  const CELLS_INFO = T2('Blood takes the absorbed food to every cell. Cells use it for energy, growth and repair (assimilation).', 'ख़ून सोखा हुआ खाना हर कोशिका तक पहुँचाता है। कोशिकाएँ इससे ऊर्जा लेती हैं, बढ़ती हैं और मरम्मत करती हैं (स्वांगीकरण)।');
  const STEPS5 = [['ingested', T2('Ingestion: food taken in', 'अंतर्ग्रहण: खाना अंदर लेना')], ['digested', T2('Digestion: broken into simple forms', 'पाचन: आसान रूपों में टूटना')], ['absorbed', T2('Absorption: into the blood', 'अवशोषण: ख़ून में जाना')], ['assimilated', T2('Assimilation: used by cells', 'स्वांगीकरण: कोशिकाओं का इस्तेमाल')], ['egested', T2('Egestion: waste leaves', 'बहिःक्षेपण: बेकार हिस्सा बाहर')]];
  const KABS = 0.09;
  const surf = (v) => 1 + 1.75 * v; // absorbing surface: flat wall 1, long villi 8
  const VILLI_WORD = [T2('flat wall', 'सपाट दीवार'), T2('tiny folds', 'छोटी सिलवटें'), T2('short villi', 'छोटे दीर्घरोम'), T2('villi', 'दीर्घरोम'), T2('long villi', 'लंबे दीर्घरोम')];
  const BLOOD = [[236, 268], [298, 268], [318, 298], [362, 318], [470, 318]];
  function stageOf(t) {
    let acc = 0;
    for (const id of GUT_IDS) { const d = GUT[id].dur; if (t < acc + d) return { id, f: (t - acc) / d }; acc += d; }
    return { id: 'out', f: 1 };
  }
  const absorbMode = {
    init() { return { bites: [], villi: 4, blood: [], pp: [], ppAcc: 0, bAcc: 0, energy: 0.15, fed: 0, waste: 0, last: null, organ: null, seen: {}, n: 0, live: T2('Tap "Take a bite" and follow the food.', '"एक कौर खाओ" दबाओ और खाने के पीछे-पीछे चलो।') }; },
    view(c) {
      const t = c.t;
      const bg = `<defs><linearGradient id="${c.uid}lu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFBEB"/><stop offset="1" stop-color="#FEF3C7"/></linearGradient></defs><rect width="640" height="400" fill="#F8FAFC"/>`;
      const side = `<div class="${P}-row">${btn('eat', t(T2('Take a bite', 'एक कौर खाओ')), { cls: 'warm' })}</div>
        ${slider('slider:villi', t(T2('Villi on the small intestine wall', 'छोटी आँत की दीवार पर दीर्घरोम')), 0, 4, 1, 4)}
        ${meter('surf', t(T2('Absorbing surface', 'सोखने वाली सतह')))}${meter('abs', t(T2('Last bite absorbed', 'पिछला कौर कितना सोखा गया')))}${meter('energy', t(T2('Energy in body cells', 'शरीर की कोशिकाओं में ऊर्जा')))}
        <div class="${P}-card" data-d="card"></div><div data-d="table"></div>`;
      return { scene: svgOpen(c, T2('The human digestive system with a zoomed view of the small intestine wall', 'मानव पाचन तंत्र, छोटी आँत की दीवार का बड़ा दृश्य'), bg), side };
    },
    tick(c, dt) {
      const S = c.st, sf = surf(S.villi);
      let amt = 0;
      S.bites.forEach((b) => {
        const before = stageOf(b.t).id; b.t += dt; const now = stageOf(b.t);
        if (now.id === 'small') {
          const da = (1 - b.abs) * (1 - Math.exp(-KABS * sf * dt)); b.abs += da; S.bAcc += da; amt += 1 - b.abs;
          pulse(c, 'digested', 0.5); pulse(c, 'absorbed', 0.4);
          if (!S.seen.digested) S.seen.digested = 1;
          if (!S.seen.absorbed) { S.seen.absorbed = 1; c.say(T2('In the small intestine the digested food passes through the villi into the blood.', 'छोटी आँत में पचा हुआ खाना दीर्घरोम से होकर ख़ून में जाता है।')); }
        }
        if (before === 'small' && now.id !== 'small') {
          S.last = b.abs; const hi = b.abs >= 0.6; c.emit(hi ? 'absorbed:high' : 'absorbed:low');
          c.say(hi ? T2(`${fx(b.abs * 100)} % of that bite was absorbed. Very little is wasted.`, `उस कौर का ${fx(b.abs * 100)} % सोख लिया गया। बहुत कम बेकार गया।`) : T2(`Only ${fx(b.abs * 100)} % of that bite was absorbed. The rest passed on, wasted.`, `उस कौर का सिर्फ़ ${fx(b.abs * 100)} % सोखा गया। बाक़ी बेकार आगे निकल गया।`));
        }
        if (now.id === 'out' && !b.out) {
          b.out = 1; S.waste++; S.seen.egested = 1; c.emit('egested');
          c.say(T2('The undigested part, mostly fibre, left the body through the anus. This is egestion.', 'बिना पचा हिस्सा, ज़्यादातर रेशा, गुदा से शरीर के बाहर निकल गया। यह बहिःक्षेपण है।'));
        }
      });
      S.bites = S.bites.filter((b) => !b.out);
      while (S.bAcc > 0.07) { S.bAcc -= 0.07; S.blood.push({ f: 0 }); }
      S.blood.forEach((d) => { d.f += dt / 1.6; });
      S.blood = S.blood.filter((d) => {
        if (d.f < 1) return true;
        S.energy = Math.min(1, S.energy + 0.03); S.fed++; pulse(c, 'assimilated', 0.3);
        if (!S.seen.assimilated) { S.seen.assimilated = 1; c.say(T2('The blood brought food to the body cells. They use it for energy and growth.', 'ख़ून खाने को शरीर की कोशिकाओं तक लाया। वे इससे ऊर्जा लेती हैं और बढ़ती हैं।')); }
        return false;
      });
      S.energy = Math.max(0.05, S.energy - dt * 0.02);
      // zoom-panel particles: the share absorbed matches 1 - e^(-k S T) for the time T a particle spends crossing
      S.ppAcc += amt * dt * 10;
      while (S.ppAcc > 1) { S.ppAcc -= 1; S.n++; S.pp.push({ x: 336, y: 52 + hash(S.n) * 70, u: hash(S.n + 999), st: 0, k: 0 }); }
      const pAbs = 1 - Math.exp(-KABS * sf * 4);
      S.pp.forEach((p) => {
        if (p.st === 0) { p.x += 68 * dt; p.y += Math.sin(S._t * 3 + p.u * 9) * 0.3; if (p.u < pAbs && p.x > 340 + (p.u / pAbs) * 250) { p.st = 1; p.tx = 352 + Math.round((p.x - 352) / 31) * 31; } }
        else { p.k += dt / 0.9; }
      });
      S.pp = S.pp.filter((p) => p.x < 622 && p.k < 1);
    },
    refresh(c) {
      const S = c.st, t = c.t, tt = c.reduced() ? 0 : S._t, h = S.villi * 22;
      let g = '';
      // body outline
      g += `<path d="M165 22a34 34 0 1 1 -.1 0z" fill="#FDE7D3" stroke="#F2C9A5" stroke-width="2"/><rect x="150" y="84" width="30" height="20" fill="#FDE7D3"/><rect x="52" y="98" width="228" height="290" rx="64" fill="#FDE7D3" stroke="#F2C9A5" stroke-width="2"/>`;
      g += `<path d="M152 70q13 9 26 0" stroke="#B45309" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="152" cy="50" r="3.5" fill="#334155"/><circle cx="178" cy="50" r="3.5" fill="#334155"/>`;
      const cur = S.bites.length ? stageOf(S.bites[S.bites.length - 1].t).id : null;
      const glow = (id) => (cur === id || S.organ === id ? 1 : 0);
      // large intestine (drawn first, behind), small intestine, stomach, food pipe
      const L = GUT.large.pts, Sm = GUT.small.pts;
      g += `<path d="${pathOf(L)}" fill="none" stroke="${glow('large') ? '#D97706' : '#E9B48A'}" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/><path d="${pathOf(L)}" fill="none" stroke="#F8D9BC" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>`;
      g += `<path d="${pathOf(Sm)}" fill="none" stroke="${glow('small') ? '#E11D48' : '#F4A3A8'}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><path d="${pathOf(Sm)}" fill="none" stroke="#FDE2E4" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>`;
      g += `<path d="M168 146C204 138 238 160 234 192C231 214 204 222 180 216C166 212 160 205 163 196C178 201 198 200 207 190C214 180 205 163 172 160Z" fill="${glow('stomach') ? '#FB923C' : '#FDBA8C'}" stroke="#EA8A4F" stroke-width="2"/>`;
      g += `<path d="${pathOf(GUT.pipe.pts)}" fill="none" stroke="${glow('pipe') ? '#F97316' : '#F5B78E'}" stroke-width="9" stroke-linecap="round"/>`;
      // blood vessel to the cells
      g += `<path d="${pathOf(BLOOD)}" fill="none" stroke="#B91C1C" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>`;
      // hit areas
      g += hit('organ:mouth', t(GUT.mouth.n), `<circle cx="165" cy="56" r="34" fill="transparent"/>`);
      g += hit('organ:stomach', t(GUT.stomach.n), `<path d="M168 146C204 138 238 160 234 192C231 214 204 222 180 216C166 212 160 205 163 196Z" fill="transparent"/>`);
      g += hit('organ:small', t(GUT.small.n), `<rect x="94" y="234" width="152" height="70" fill="transparent"/>`);
      g += hit('organ:large', t(GUT.large.n), `<path d="${pathOf(L)}" fill="none" stroke="transparent" stroke-width="24"/>`);
      // the bites
      S.bites.forEach((b) => {
        const s = stageOf(b.t); if (s.id === 'out') return;
        const p = along(GUT[s.id].pts, s.id === 'mouth' ? 0 : s.f), left = 1 - b.abs;
        if (s.id === 'mouth') { const r = 10 - s.f * 3; g += dot(p[0] + Math.sin(tt * 18) * 2, p[1], r, '#D6A35C') + dot(p[0] - 5, p[1] + 3, 3, '#A16207'); }
        else if (s.id === 'pipe') g += dot(p[0], p[1], 7, '#D6A35C');
        else if (s.id === 'stomach') { const w = Math.sin(tt * 9) * 3; g += `<ellipse cx="${r1(p[0])}" cy="${r1(p[1])}" rx="${r1(9 + w)}" ry="${r1(7 - w / 2)}" fill="${mixHex('#D6A35C', '#FDE68A', s.f)}"/>`; }
        else if (s.id === 'small') { for (let k = 0; k < 6; k++) { const q = along(Sm, clamp(s.f - k * 0.018, 0, 1)); g += dot(q[0], q[1], 3.2, '#FACC15', left) ; } const q = along(Sm, s.f); g += dot(q[0], q[1], 3, '#92400E'); }
        else if (s.id === 'large') { g += dot(p[0], p[1], 6 - s.f * 2, mixHex('#A16207', '#78350F', s.f)) + dot(p[0] + 4, p[1] - 3, 3, '#92400E'); }
      });
      // blood dots
      S.blood.forEach((d) => { const p = along(BLOOD, d.f); g += dot(p[0], p[1], 3.4, '#FDE047'); });
      // labels
      g += pill(258, 52, t(GUT.mouth.n), { size: 12 }) + pill(240, 118, t(GUT.pipe.n), { size: 12 }) + pill(276, 160, t(GUT.stomach.n), { size: 12 });
      g += pill(170, 318, t(GUT.small.n), { size: 12, bg: 'rgba(190,18,60,.85)' }) + pill(84, 392, t(GUT.large.n), { size: 12, bg: 'rgba(146,64,14,.85)' }) + pill(206, 388, t(T2('Anus', 'गुदा')), { size: 12 });
      // zoom panel: the wall of the small intestine
      g += `<rect x="328" y="14" width="298" height="200" rx="16" fill="url(#${c.uid}lu)" stroke="#F4A3A8" stroke-width="3"/><path d="M262 268L328 140" stroke="#F4A3A8" stroke-width="2" stroke-dasharray="5 5"/>`;
      g += `<rect x="330" y="${200}" width="294" height="12" fill="#F9A8B4"/>`;
      for (let i = 0; i < 9; i++) {
        const x = 352 + i * 31;
        if (h > 0) g += `<path d="M${x - 12} 202V${202 - h + 12}a12 12 0 0 1 24 0V202z" fill="#FBB6C1" stroke="#F472B6" stroke-width="1.5"/><path d="M${x - 4} 202V${202 - h + 10}a4 4 0 0 1 8 0V202" fill="none" stroke="#DC2626" stroke-width="2.2"/>`;
      }
      g += `<path d="M330 207H624" stroke="#DC2626" stroke-width="3"/>`;
      S.pp.forEach((p) => {
        if (p.st === 0) g += dot(p.x, p.y, 4, '#EAB308');
        else { const ty = 202 - h + 6, x = lerp(p.x, p.tx, Math.min(1, p.k * 2)), y = p.k < 0.5 ? lerp(p.y, ty, p.k * 2) : lerp(ty, 205, (p.k - 0.5) * 2); g += dot(x, y, 3.6, p.k < 0.5 ? '#EAB308' : '#DC2626'); }
      });
      g += pill(477, 38, t(T2('Zoom: wall of the small intestine', 'बड़ा दृश्य: छोटी आँत की दीवार')), { size: 12, bg: 'rgba(190,18,60,.88)' });
      g += pill(477, 184 - h, h > 0 ? t(T2('Villi', 'दीर्घरोम')) : t(T2('Flat wall', 'सपाट दीवार')), { size: 12, bg: 'rgba(15,23,42,.6)' });
      // body cells
      g += `<rect x="328" y="228" width="298" height="162" rx="16" fill="#FFF7ED" stroke="#FDBA74" stroke-width="3"/>`;
      g += hit('organ:cells', t(T2('Body cells', 'शरीर की कोशिकाएँ')), `<rect x="330" y="230" width="294" height="158" rx="16" fill="transparent"/>`);
      const cells = [[520, 312], [566, 290], [566, 340], [520, 362], [474, 340], [474, 290], [520, 262]];
      cells.forEach((p, i) => {
        const e = clamp(S.energy * 1.4 - i * 0.06, 0, 1), pul = 1 + (c.reduced() ? 0 : 0.03 * Math.sin(tt * 3 + i));
        g += `<circle cx="${p[0]}" cy="${p[1]}" r="${r1(25 * pul)}" fill="${mixHex('#FCE7F3', '#FDE047', e)}" stroke="#F59E0B" stroke-width="2"/><circle cx="${p[0] - 6}" cy="${p[1] - 4}" r="6" fill="#C084FC"/>`;
        if (e > 0.3) g += `<circle cx="${p[0]}" cy="${p[1]}" r="31" fill="none" stroke="#FACC15" stroke-width="3" opacity="${r1(e * 0.7)}"/>`;
      });
      g += pill(400, 252, t(T2('Body cells', 'शरीर की कोशिकाएँ')), { size: 12, bg: 'rgba(194,65,12,.9)' }) + pill(400, 368, t(T2('Energy', 'ऊर्जा')) + ' ' + fx(S.energy * 100) + ' %', { size: 12, bg: 'rgba(15,23,42,.7)' });
      c.set('scene', g);
      c.sync('slider:villi', S.villi); c.out('slider:villi', t(VILLI_WORD[S.villi]));
      c.meter('surf', surf(S.villi) / 8, '×' + fx(surf(S.villi), 1));
      c.meter('abs', S.last == null ? 0 : S.last, S.last == null ? '…' : fx(S.last * 100) + ' %', S.last != null && S.last < 0.6 ? '#F97316' : null);
      c.meter('energy', S.energy, fx(S.energy * 100) + ' %');
      const o = S.organ;
      c.set('card', o ? `<b>${esc(t(o === 'cells' ? T2('Body cells', 'शरीर की कोशिकाएँ') : GUT[o].n))}</b><br>${esc(t(o === 'cells' ? CELLS_INFO : GUT[o].info))}` : esc(t(T2('Tap any part of the body to read what happens there.', 'शरीर के किसी भी हिस्से पर टैप करो और पढ़ो कि वहाँ क्या होता है।'))));
      c.set('table', `<table class="${P}-tbl">${STEPS5.map(([k, n]) => `<tr><td>${S.seen[k] ? '✓' : '○'}</td><td>${esc(t(n))}</td></tr>`).join('')}</table>`);
    },
    act(c, key) {
      const S = c.st;
      if (key === 'eat') {
        if (S.bites.length >= 4) { c.say(T2('Chew slowly! Wait for this bite to go down first.', 'धीरे-धीरे चबाओ! पहले यह कौर नीचे जाने दो।')); return; }
        S.bites.push({ t: 0, abs: 0 }); S.seen.ingested = 1; c.emit('ingested');
        c.say(T2('Riya takes a bite of roti and dal. Teeth chew it and saliva mixes in.', 'रिया रोटी और दाल का एक कौर खाती है। दाँत उसे चबाते हैं और लार उसमें मिलती है।'));
        c.record(T2('Took a bite', 'एक कौर खाया')); return;
      }
      if (key.startsWith('organ:')) {
        const o = key.slice(6); S.organ = o; c.emit('looked:' + o);
        if (o === 'cells') { if (S.fed > 0) c.emit('assimilated'); c.say(S.fed > 0 ? T2('These cells got food from the blood and are using it for energy.', 'इन कोशिकाओं को ख़ून से खाना मिला और वे इससे ऊर्जा ले रही हैं।') : T2('No food has reached the cells yet. Take a bite.', 'अभी तक कोशिकाओं तक खाना नहीं पहुँचा। एक कौर खाओ।')); }
        else if (o === 'large') { if (S.waste > 0) c.emit('egested'); c.say(GUT.large.info); }
        else c.say(GUT[o].info);
      }
    },
    input(c, key, v) {
      const S = c.st; S.villi = Math.round(v);
      c.emit(S.villi === 0 ? 'surface:flat' : S.villi >= 3 ? 'surface:folded' : 'surface:some');
      c.say(S.villi === 0 ? T2('A flat wall: only a small surface touches the food.', 'सपाट दीवार: खाने को सिर्फ़ थोड़ी-सी सतह छूती है।') : T2(`The folds give about ${fx(surf(S.villi), 1)} times the surface of a flat wall.`, `सिलवटों से सतह सपाट दीवार से लगभग ${fx(surf(S.villi), 1)} गुना हो जाती है।`));
    },
    keys() { return { targets: ['eat', 'slider:villi', 'organ:mouth', 'organ:stomach', 'organ:small', 'organ:large', 'organ:cells'], events: ['ingested', 'digested', 'absorbed', 'absorbed:high', 'absorbed:low', 'assimilated', 'egested', 'surface:flat', 'surface:some', 'surface:folded', 'looked:mouth', 'looked:stomach', 'looked:small', 'looked:large', 'looked:cells'] }; },
  };

  // ================================================================= animals: amoeba and cow
  const AM = { cx: 300, cy: 205, R: 88, D: 172 };
  const FOOD_ANG = [-0.35, 0.45, 2.7, -2.5, -1.2];
  const COW_PIPE = [[66, 186], [118, 182], [172, 176], [236, 178], [292, 190]];
  const COW_SEND = [[66, 186], [118, 182], [172, 176], [236, 178], [300, 176], [372, 182], [420, 198], [448, 226], [426, 252], [470, 262], [502, 248]];
  const AM_ST = { reach: T2('Push out pseudopodia', 'पादाभ बाहर निकालो'), engulf: T2('Close round the food', 'खाने को घेर लो'), digest: T2('Digest the food', 'खाना पचाओ') };
  const COW_ST = { graze: T2('Eat grass', 'घास खाओ'), rest: T2('Rest: bring up the cud', 'आराम: जुगाल ऊपर लाओ'), send: T2('Swallow it again', 'फिर से निगलो') };
  const animalsMode = {
    init() { return { an: 'amoeba', am: { st: 'idle', p: 0, fi: 0, wait: 0, size: 1 }, cw: { st: 'idle', p: 0, rumen: 0, ferm: 0 }, done: {}, live: T2('An amoeba lives in pond water. It has no mouth. Watch how it eats.', 'अमीबा तालाब के पानी में रहता है। इसका मुँह नहीं होता। देखो यह कैसे खाता है।') }; },
    view(c) {
      const t = c.t, S = c.st;
      const btns = S.an === 'amoeba' ? Object.keys(AM_ST).map((k) => btn('amoeba:' + k, t(AM_ST[k]))).join('') : Object.keys(COW_ST).map((k) => btn('cow:' + k, t(COW_ST[k]))).join('');
      const side = `<div class="${P}-row">${chip('animal:amoeba', t(T2('Amoeba', 'अमीबा')), S.an === 'amoeba', '#A78BFA')}${chip('animal:cow', t(T2('Cow', 'गाय')), S.an === 'cow', '#8B5E3C')}</div>
        <p class="${P}-h">${esc(t(S.an === 'amoeba' ? T2('What the amoeba does', 'अमीबा क्या करता है') : T2('What the cow does', 'गाय क्या करती है')))}</p><div class="${P}-row">${btns}</div>
        <div class="${P}-card" data-d="card"></div><div data-d="table"></div>`;
      return { scene: svgOpen(c, S.an === 'amoeba' ? T2('An amoeba taking in food', 'खाना लेता हुआ अमीबा') : T2('A cow and its stomach', 'गाय और उसका आमाशय')), side };
    },
    tick(c, dt) {
      const S = c.st, A = S.am, W = S.cw;
      if (A.st === 'reach') { A.p += dt / 1.6; if (A.p >= 1) { A.st = 'reached'; A.p = 1; S.done.pseudopodia = 1; c.emit('pseudopodia'); c.say(T2('The amoeba pushes out finger-like pseudopodia on both sides of the food.', 'अमीबा खाने के दोनों ओर उँगली जैसे पादाभ (कूटपाद) बाहर निकालता है।')); } }
      else if (A.st === 'engulf') { A.p += dt / 1.5; if (A.p >= 1) { A.st = 'inside'; A.p = 1; S.done.vacuole = 1; c.emit('engulfed'); c.emit('vacuole'); c.say(T2('The pseudopodia close round the food. It is now trapped in a food vacuole.', 'पादाभ खाने को चारों ओर से घेर लेते हैं। खाना अब एक खाद्य धानी में बंद है।')); } }
      else if (A.st === 'digest') { A.p += dt / 3; if (A.p >= 1) { A.st = 'done'; A.p = 0; A.wait = 0; A.size = Math.min(1.12, A.size + 0.03); S.done.digestA = 1; c.emit('digested:amoeba'); c.say(T2('Digestive juices in the vacuole broke the food down. The simple food spreads into the amoeba.', 'धानी के पाचक रसों ने खाने को तोड़ दिया। पचा हुआ खाना पूरे अमीबा में फैल जाता है।')); } }
      else if (A.st === 'done') { A.wait += dt; if (A.wait > 1.4) { A.st = 'idle'; A.fi = (A.fi + 1) % FOOD_ANG.length; } }
      if (W.rumen > 0) W.ferm = Math.min(1, W.ferm + dt * 0.12);
      if (W.st === 'chew1') { W.p += dt / 1.2; if (W.p >= 1) { W.st = 'down'; W.p = 0; c.emit('grazed'); } }
      else if (W.st === 'down') { W.p += dt / 1.6; if (W.p >= 1) { W.st = 'idle'; W.rumen = Math.min(1, W.rumen + 0.35); S.done.swallowed = 1; c.emit('swallowed'); c.say(T2('The cow chews the grass only a little and swallows it. It is stored in the rumen, where it is partly digested.', 'गाय घास को थोड़ा-सा चबाकर निगल लेती है। यह रूमेन में जमा होती है, जहाँ यह आंशिक रूप से पचती है।')); } }
      else if (W.st === 'up') { W.p += dt / 1.6; if (W.p >= 1) { W.st = 'chew2'; W.p = 0; S.done.cud = 1; c.emit('cud'); c.say(T2('A lump of partly digested food, the cud, comes back up to the mouth.', 'आंशिक रूप से पचे खाने का गोला, जुगाल, वापस मुँह में आता है।')); } }
      else if (W.st === 'chew2') { W.p += dt / 2.2; if (W.p >= 1) { W.st = 'ready'; W.p = 0; S.done.rechewed = 1; c.emit('rechewed'); c.say(T2('The cow chews the cud again, slowly and well. This is rumination (chewing the cud).', 'गाय जुगाल को फिर से धीरे-धीरे अच्छी तरह चबाती है। इसे जुगाली (रोमंथन) कहते हैं।')); } }
      else if (W.st === 'send') { W.p += dt / 2.4; if (W.p >= 1) { W.st = 'idle'; W.p = 0; S.done.digestC = 1; c.emit('digested:cow'); c.say(T2('This time the food goes on to the rest of the stomach and the intestines to be fully digested.', 'इस बार खाना आमाशय के बाक़ी हिस्सों और आँतों में जाता है और पूरा पचता है।')); } }
    },
    refresh(c) { if (c.st.an === 'amoeba') amoebaScene(c); else cowScene(c); },
    act(c, key) {
      const S = c.st, A = S.am, W = S.cw;
      if (key.startsWith('animal:')) { const a = key.slice(7); if (S.an !== a) { S.an = a; c.redraw(); } c.emit('picked:' + a); c.say(a === 'cow' ? T2('A cow eats grass, which is hard to digest. Look inside at its stomach.', 'गाय घास खाती है, जो पचने में मुश्किल होती है। अंदर इसका आमाशय देखो।') : T2('An amoeba is a single cell. Watch how it eats.', 'अमीबा एक ही कोशिका का जीव है। देखो यह कैसे खाता है।')); return; }
      if (key === 'amoeba:reach' && A.st === 'idle') { A.st = 'reach'; A.p = 0; c.record(T2('Amoeba: pseudopodia', 'अमीबा: पादाभ')); }
      else if (key === 'amoeba:engulf' && A.st === 'reached') { A.st = 'engulf'; A.p = 0; c.record(T2('Amoeba: engulfed food', 'अमीबा: खाना घेरा')); }
      else if (key === 'amoeba:digest' && A.st === 'inside') { A.st = 'digest'; A.p = 0; c.record(T2('Amoeba: digested food', 'अमीबा: खाना पचाया')); }
      else if (key === 'cow:graze' && W.st === 'idle') { W.st = 'chew1'; W.p = 0; c.say(T2('The cow bites off grass…', 'गाय घास काटती है…')); c.record(T2('Cow: ate grass', 'गाय: घास खाई')); }
      else if (key === 'cow:rest' && W.st === 'idle' && W.rumen >= 0.2) { W.st = 'up'; W.p = 0; W.rumen = Math.max(0, W.rumen - 0.3); c.say(T2('The cow rests. Watch the rumen.', 'गाय आराम करती है। रूमेन को देखो।')); c.record(T2('Cow: brought up the cud', 'गाय: जुगाल ऊपर लाई')); }
      else if (key === 'cow:send' && W.st === 'ready') { W.st = 'send'; W.p = 0; c.record(T2('Cow: swallowed the cud', 'गाय: जुगाल निगला')); }
      else if (key === 'cow:rest' && W.rumen < 0.2) c.say(T2('The rumen is empty. Let the cow eat grass first.', 'रूमेन ख़ाली है। पहले गाय को घास खाने दो।'));
    },
    input() {},
    keys() { return { targets: ['animal:amoeba', 'animal:cow'].concat(Object.keys(AM_ST).map((k) => 'amoeba:' + k), Object.keys(COW_ST).map((k) => 'cow:' + k)), events: ['picked:amoeba', 'picked:cow', 'pseudopodia', 'engulfed', 'vacuole', 'digested:amoeba', 'grazed', 'swallowed', 'cud', 'rechewed', 'digested:cow'] }; },
  };
  function amoebaScene(c) {
    const S = c.st, A = S.am, t = c.t, tt = c.reduced() ? 0 : S._t, R = AM.R * A.size, phi = FOOD_ANG[A.fi];
    let e = 0, sep = 0.42, fd = AM.D, inside = false, fr = 13, vac = 0, spread = 0;
    if (A.st === 'reach') e = ease(A.p);
    else if (A.st === 'reached') e = 1;
    else if (A.st === 'engulf') { const q = ease(A.p); e = 1 - q; sep = 0.42 * (1 - q); fd = lerp(AM.D, 26, q); }
    else if (A.st === 'inside') { fd = 26; inside = true; vac = 24; }
    else if (A.st === 'digest') { fd = 26; inside = true; vac = 24 * (1 - 0.55 * A.p); fr = 13 * (1 - A.p); spread = A.p; }
    else if (A.st === 'done') { fd = 26; fr = 0; spread = 1 + A.wait; }
    const armL = Math.max(0, fd - R + 22) * e;
    const pts = [];
    for (let i = 0; i < 90; i++) {
      const th = (i / 90) * Math.PI * 2 - Math.PI;
      let r = R * (1 + 0.05 * Math.sin(3 * th + 1.1 * tt) + 0.035 * Math.sin(5 * th - 0.7 * tt));
      const dth = (a) => { let d = th - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
      r += armL * Math.exp(-Math.pow(dth(phi + sep) / 0.19, 2)) + armL * Math.exp(-Math.pow(dth(phi - sep) / 0.19, 2)) + 0.22 * armL * Math.exp(-Math.pow(dth(phi) / 0.5, 2));
      if (A.st === 'engulf') r += Math.max(0, fd - R + 16) * Math.exp(-Math.pow(dth(phi) / 0.3, 2)) * (1 - ease(A.p) * 0.2);
      pts.push([AM.cx + r * Math.cos(th), AM.cy + r * Math.sin(th)]);
    }
    let g = `<defs><radialGradient id="${c.uid}pw" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="#ECFEFF"/><stop offset="1" stop-color="#A5F3FC"/></radialGradient><radialGradient id="${c.uid}cy" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#F5F3FF"/><stop offset="1" stop-color="#DDD6FE"/></radialGradient></defs><rect width="640" height="400" fill="url(#${c.uid}pw)"/>`;
    for (let i = 0; i < 14; i++) g += dot(40 + hash(i) * 560, 30 + hash(i + 50) * 340, 2 + hash(i + 9) * 3, '#67E8F9', 0.5);
    g += `<path d="${blob(pts)}" fill="url(#${c.uid}cy)" stroke="#7C3AED" stroke-width="4"/>`;
    for (let i = 0; i < 26; i++) { const a = hash(i + 3) * 6.283, rr = hash(i + 7) * R * 0.75; g += dot(AM.cx + rr * Math.cos(a) + Math.sin(tt + i) * 2, AM.cy + rr * Math.sin(a), 2.2, '#A78BFA', 0.8); }
    g += `<circle cx="${AM.cx - 26}" cy="${AM.cy + 14}" r="17" fill="#8B5CF6" stroke="#6D28D9" stroke-width="2"/><circle cx="${AM.cx - 30}" cy="${AM.cy + 10}" r="5" fill="#5B21B6"/>`;
    const fx0 = AM.cx + fd * Math.cos(phi), fy0 = AM.cy + fd * Math.sin(phi);
    if (vac > 0) g += `<circle cx="${r1(fx0)}" cy="${r1(fy0)}" r="${r1(vac)}" fill="#E0F2FE" stroke="#0284C7" stroke-width="2.5"/>`;
    if (spread > 0) for (let i = 0; i < 12; i++) { const a = i * 0.5236, rr = 10 + Math.min(spread, 1) * 48; g += dot(fx0 + rr * Math.cos(a), fy0 + rr * Math.sin(a), 3, '#22C55E', clamp(1.6 - spread, 0, 1)); }
    if (fr > 0.5) g += `<g transform="translate(${r1(fx0)} ${r1(fy0)}) scale(${r1(fr / 13)})"><circle r="13" fill="#4ADE80" stroke="#15803D" stroke-width="2"/><circle cx="-4" cy="-3" r="3" fill="#15803D"/><circle cx="5" cy="4" r="2.5" fill="#15803D"/></g>`;
    // labels
    if (!inside && A.st !== 'done' && A.st !== 'engulf') g += pill(fx0, fy0 + (Math.sin(phi) > 0.3 ? 40 : -24), t(T2('Food', 'खाना')), { size: 12, bg: 'rgba(21,128,61,.9)' });
    if (e > 0.6 && A.st !== 'engulf') { const a = phi + sep + 0.05, rr = R + armL * 0.55; g += pill(AM.cx + rr * Math.cos(a) + (Math.cos(a) > 0 ? 52 : -52), AM.cy + rr * Math.sin(a) + 34, t(T2('Pseudopodia', 'पादाभ')), { size: 12, bg: 'rgba(109,40,217,.9)' }); }
    if (vac > 0) g += pill(fx0 + (Math.cos(phi) > -0.2 ? 0 : 0), fy0 - vac - 10, t(T2('Food vacuole', 'खाद्य धानी')), { size: 12, bg: 'rgba(3,105,161,.92)' });
    g += pill(AM.cx - 26, AM.cy + 52, t(T2('Nucleus', 'केंद्रक')), { size: 12, bg: 'rgba(76,29,149,.85)' });
    g += pill(320, 388, t(T2('Amoeba under a microscope', 'सूक्ष्मदर्शी से अमीबा')), { size: 12, bg: 'rgba(15,23,42,.7)' });
    c.set('scene', g);
    c.press('animal:amoeba', true); c.press('animal:cow', false);
    c.dis('amoeba:reach', A.st !== 'idle'); c.dis('amoeba:engulf', A.st !== 'reached'); c.dis('amoeba:digest', A.st !== 'inside');
    const info = { idle: T2('Food is near. The amoeba senses it.', 'खाना पास है। अमीबा उसे महसूस करता है।'), reach: AM_ST.reach, reached: T2('Pseudopodia are out on both sides of the food.', 'पादाभ खाने के दोनों ओर बाहर हैं।'), engulf: T2('Closing round the food…', 'खाने को घेर रहा है…'), inside: T2('The food is in a food vacuole.', 'खाना खाद्य धानी में है।'), digest: T2('Juices in the vacuole digest the food…', 'धानी के रस खाना पचा रहे हैं…'), done: T2('Digested! The amoeba used the food.', 'पच गया! अमीबा ने खाना इस्तेमाल कर लिया।') };
    c.set('card', `<b>${esc(t(T2('Amoeba', 'अमीबा')))}</b><br>${esc(t(info[A.st]))}`);
    const D = S.done;
    c.set('table', `<table class="${P}-tbl"><tr><td>${tick2(D.pseudopodia)}</td><td>${esc(t(T2('Pseudopodia reach out', 'पादाभ बाहर आते हैं')))}</td></tr><tr><td>${tick2(D.vacuole)}</td><td>${esc(t(T2('Food trapped in a food vacuole', 'खाना खाद्य धानी में बंद')))}</td></tr><tr><td>${tick2(D.digestA)}</td><td>${esc(t(T2('Food digested and used', 'खाना पचा और इस्तेमाल हुआ')))}</td></tr></table>`);
  }
  function cowScene(c) {
    const S = c.st, W = S.cw, t = c.t, tt = c.reduced() ? 0 : S._t;
    const chewing = W.st === 'chew1' || W.st === 'chew2', jaw = chewing ? 7 + 6 * Math.sin(tt * 14) : 0;
    let g = `<defs><linearGradient id="${c.uid}sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BAE6FD"/><stop offset="1" stop-color="#E0F2FE"/></linearGradient></defs><rect width="640" height="400" fill="url(#${c.uid}sk)"/><rect y="318" width="640" height="82" fill="#86EFAC"/>`;
    for (let i = 0; i < 30; i++) { const x = 10 + i * 21; g += `<path d="M${x} 330l4 -14l3 14" fill="#22C55E"/>`; }
    // legs, tail, body
    [196, 236, 452, 492].forEach((x) => { g += `<rect x="${x}" y="268" width="22" height="92" rx="8" fill="#E7DCCB" stroke="#A8957A" stroke-width="2"/><rect x="${x}" y="350" width="22" height="12" rx="3" fill="#44403C"/>`; });
    g += `<path d="M546 168C574 196 568 240 566 282" fill="none" stroke="#A8957A" stroke-width="5" stroke-linecap="round"/><path d="M558 280q8 22 16 0z" fill="#57534E"/>`;
    g += `<path d="M172 140C220 116 430 112 500 128C542 138 554 176 550 214C547 254 522 284 482 290L212 292C182 290 168 262 166 226Z" fill="#F3EBDD" stroke="#A8957A" stroke-width="3"/>`;
    g += `<path d="M470 140c30 -6 52 10 54 34c-14 10 -40 6 -54 -34z" fill="#C9B79C" opacity=".7"/>`;
    // head with a moving jaw
    g += `<path d="M136 126L182 146L186 236L148 198Z" fill="#F3EBDD"/>`;
    g += `<path d="M178 152C158 138 128 118 98 120C72 122 56 138 52 158C50 176 58 186 72 190L150 196C160 210 172 222 182 232Z" fill="#F3EBDD" stroke="#A8957A" stroke-width="3"/>`;
    g += `<g transform="rotate(${r1(jaw)} 120 190)"><path d="M58 186C64 200 84 206 120 204L150 196L72 186Z" fill="#E7DCCB" stroke="#A8957A" stroke-width="3"/></g>`;
    g += `<ellipse cx="60" cy="168" rx="12" ry="14" fill="#F9C9B6"/><circle cx="94" cy="144" r="5" fill="#1F2937"/><path d="M118 122l-6 -24q10 6 14 22z" fill="#D6CBB5" stroke="#A8957A"/><path d="M136 128q24 -8 30 6q-18 6 -30 -6z" fill="#E7DCCB" stroke="#A8957A" stroke-width="2"/>`;
    if (W.st === 'chew1') g += `<path d="M44 190l-14 10M48 194l-10 14M52 196l-4 16" stroke="#16A34A" stroke-width="3" stroke-linecap="round"/>`;
    // cut-away window into the body
    g += `<rect x="228" y="146" width="298" height="134" rx="18" fill="#FFF7ED" stroke="#D6A35C" stroke-width="2" stroke-dasharray="6 5"/>`;
    g += `<path d="${pathOf(COW_PIPE)}" fill="none" stroke="#F5B78E" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity=".95"/>`;
    // rumen with its contents
    const rumenCol = mixHex('#4ADE80', '#A3A355', W.ferm);
    g += `<path d="M262 196C262 172 300 166 334 170C376 174 398 192 396 226C394 262 360 276 322 274C282 272 258 256 258 226Z" fill="#FDE2E4" stroke="#E11D48" stroke-width="3"/>`;
    if (W.rumen > 0) { const top = 270 - W.rumen * 92; g += `<clipPath id="${c.uid}ru"><path d="M262 196C262 172 300 166 334 170C376 174 398 192 396 226C394 262 360 276 322 274C282 272 258 256 258 226Z"/></clipPath><rect x="250" y="${r1(top)}" width="160" height="${r1(280 - top)}" fill="${rumenCol}" clip-path="url(#${c.uid}ru)"/>`; for (let i = 0; i < Math.round(W.rumen * 10); i++) g += `<path d="M${270 + hash(i) * 110} ${r1(Math.max(top + 6, 200) + hash(i + 4) * 50)}l10 -5" stroke="#166534" stroke-width="2.5" stroke-linecap="round" clip-path="url(#${c.uid}ru)"/>`; }
    // rest of the stomach and intestines
    g += `<circle cx="422" cy="198" r="20" fill="#FBCFE8" stroke="#DB2777" stroke-width="2.5"/><circle cx="450" cy="228" r="18" fill="#FBCFE8" stroke="#DB2777" stroke-width="2.5"/><circle cx="426" cy="254" r="17" fill="#FBCFE8" stroke="#DB2777" stroke-width="2.5"/>`;
    g += `<path d="M372 182L402 192M426 252Q450 268 470 262Q500 252 502 248Q512 236 496 230Q478 226 486 214" fill="none" stroke="#F4A3A8" stroke-width="7" stroke-linecap="round"/>`;
    // the moving lump
    const fresh = '#22C55E', cud = mixHex('#4ADE80', '#A3A355', Math.max(0.6, W.ferm));
    if (W.st === 'chew1') g += dot(66, 186, 8, fresh);
    if (W.st === 'down') { const p = along(COW_PIPE, W.p); g += dot(p[0], p[1], 8, fresh); }
    if (W.st === 'up') { const p = along(COW_PIPE, 1 - W.p); g += dot(p[0], p[1], 8, cud); }
    if (W.st === 'chew2' || W.st === 'ready') g += dot(66 + Math.sin(tt * 14) * (W.st === 'chew2' ? 2 : 0), 186, 8, cud);
    if (W.st === 'send') { const p = along(COW_SEND, W.p); g += dot(p[0], p[1], 7, mixHex('#A3A355', '#D6A35C', W.p)); }
    // labels
    g += pill(326, 204, t(T2('Rumen', 'रूमेन')), { size: 12, bg: 'rgba(190,18,60,.9)' }) + pill(206, 166, t(T2('Food pipe', 'खाने की नली')), { size: 12 }) + pill(470, 160, t(T2('Rest of the stomach', 'आमाशय के बाक़ी भाग')), { size: 12, bg: 'rgba(157,23,77,.9)' });
    if (chewing) g += pill(92, 236, t(W.st === 'chew2' ? T2('Chewing the cud', 'जुगाली कर रही है') : T2('Chewing a little', 'थोड़ा चबा रही है')), { size: 12, bg: 'rgba(21,128,61,.92)' });
    g += pill(320, 386, t(T2('Grass-eaters like cows, buffaloes and goats are ruminants', 'गाय, भैंस, बकरी जैसे घास खाने वाले रोमंथी (जुगाली करने वाले) हैं')), { size: 12, bg: 'rgba(15,23,42,.7)' });
    c.set('scene', g);
    c.press('animal:amoeba', false); c.press('animal:cow', true);
    c.dis('cow:graze', W.st !== 'idle'); c.dis('cow:rest', W.st !== 'idle'); c.dis('cow:send', W.st !== 'ready');
    const info = { idle: W.rumen > 0.15 ? T2('The rumen holds partly digested grass.', 'रूमेन में आंशिक रूप से पची घास है।') : T2('The cow is hungry. Let it eat grass.', 'गाय भूखी है। उसे घास खाने दो।'), chew1: T2('Chewing a little…', 'थोड़ा चबा रही है…'), down: T2('Swallowing to the rumen…', 'रूमेन में निगल रही है…'), up: T2('The cud comes back up…', 'जुगाल वापस ऊपर आ रहा है…'), chew2: T2('Chewing the cud…', 'जुगाली कर रही है…'), ready: T2('The cud is well chewed. Swallow it again.', 'जुगाल अच्छी तरह चब गया। इसे फिर से निगलो।'), send: T2('Going to the rest of the stomach…', 'आमाशय के बाक़ी भागों में जा रहा है…') };
    c.set('card', `<b>${esc(t(T2('Cow', 'गाय')))}</b><br>${esc(t(info[W.st]))}`);
    const D = S.done;
    c.set('table', `<table class="${P}-tbl"><tr><td>${tick2(D.swallowed)}</td><td>${esc(t(T2('Grass swallowed to the rumen', 'घास रूमेन में निगली')))}</td></tr><tr><td>${tick2(D.cud)}</td><td>${esc(t(T2('Cud brought back to the mouth', 'जुगाल वापस मुँह में')))}</td></tr><tr><td>${tick2(D.rechewed)}</td><td>${esc(t(T2('Cud chewed again (rumination)', 'जुगाल फिर से चबाया (जुगाली)')))}</td></tr><tr><td>${tick2(D.digestC)}</td><td>${esc(t(T2('Sent on to be fully digested', 'पूरा पचने के लिए आगे भेजा')))}</td></tr></table>`);
  }

  // ================================================================= breathe
  const BR = {
    human: { n: T2('Human', 'इंसान'), col: '#F59E0B', land: 1, water: 0, organ: T2('lungs', 'फेफड़े'),
      how: T2('Air goes in through the nose, down the windpipe, into the lungs.', 'हवा नाक से, श्वास नली से होकर फेफड़ों में जाती है।'),
      no: T2('Lungs need air. Under water they cannot take in oxygen.', 'फेफड़ों को हवा चाहिए। पानी के अंदर वे ऑक्सीजन नहीं ले पाते।') },
    fish: { n: T2('Rohu fish', 'रोहू मछली'), col: '#64748B', land: 0, water: 1, organ: T2('gills', 'गलफड़े (क्लोम)'),
      how: T2('Water enters the mouth and flows over the gills. Gills take the oxygen dissolved in the water.', 'पानी मुँह से अंदर आकर गलफड़ों पर से बहता है। गलफड़े पानी में घुली ऑक्सीजन ले लेते हैं।'),
      no: T2('Out of water the gills dry and stick together. The fish cannot get oxygen.', 'पानी के बाहर गलफड़े सूखकर चिपक जाते हैं। मछली ऑक्सीजन नहीं ले पाती।') },
    earthworm: { n: T2('Earthworm', 'केंचुआ'), col: '#F472B6', land: 1, water: 0, organ: T2('moist skin', 'नम त्वचा'),
      how: T2('Oxygen from the air in the soil passes through its moist skin.', 'मिट्टी की हवा से ऑक्सीजन इसकी नम त्वचा से अंदर जाती है।'),
      no: T2('Flooded soil has almost no air in it. The earthworm comes up to the surface to breathe.', 'पानी से भरी मिट्टी में लगभग हवा नहीं होती। केंचुआ साँस लेने के लिए ऊपर आ जाता है।') },
    insect: { n: T2('Grasshopper', 'टिड्डा'), col: '#65A30D', land: 1, water: 0, organ: T2('spiracles and air tubes', 'श्वास रंध्र और श्वास नलियाँ'),
      how: T2('Air enters small holes on its sides, the spiracles, and travels through air tubes to every part of the body.', 'हवा इसके शरीर के किनारों पर बने छोटे छेदों, श्वास रंध्रों, से अंदर जाती है और श्वास नलियों से पूरे शरीर में पहुँचती है।'),
      no: T2('Water blocks the spiracles, so no air can enter the tubes.', 'पानी श्वास रंध्रों को बंद कर देता है, इसलिए नलियों में हवा नहीं जा पाती।') },
    frog: { n: T2('Frog', 'मेंढक'), col: '#16A34A', land: 1, water: 1, organ: T2('lungs on land, skin in water', 'ज़मीन पर फेफड़े, पानी में त्वचा'),
      how: T2('On land a frog breathes with its lungs (and its skin). In water it breathes through its moist skin.', 'ज़मीन पर मेंढक फेफड़ों (और त्वचा) से साँस लेता है। पानी में वह अपनी नम त्वचा से साँस लेता है।'),
      no: T2('', '') },
  };
  const BR_IDS = Object.keys(BR);
  const O2C = '#2563EB', CO2C = '#6B7280';
  function flow(path, tt, n, col, speed, r) { let g = ''; for (let i = 0; i < n; i++) { const p = along(path, (tt * (speed || 0.35) + i / n) % 1); g += dot(p[0], p[1], r || 4.5, col); } return g; }
  function bAnimal(id, env, ok, tt) {
    const wob = ok ? 0 : Math.sin(tt * 10) * 3;
    let g = '';
    if (id === 'human') {
      const br = ok ? 1 + 0.04 * Math.sin(tt * 2.2) : 1;
      g += `<g transform="translate(${r1(wob)} 0)"><path d="M232 340C232 236 250 150 320 146C390 150 408 236 408 340Z" fill="#60A5FA" stroke="#2563EB" stroke-width="3"/><rect x="304" y="104" width="32" height="46" fill="#FCD9B8"/><circle cx="320" cy="78" r="38" fill="#FCD9B8" stroke="#E8B48A" stroke-width="2"/><circle cx="306" cy="72" r="4" fill="#1F2937"/><circle cx="334" cy="72" r="4" fill="#1F2937"/><path d="M316 82q4 6 8 0" stroke="#B45309" stroke-width="2" fill="none"/>`;
      g += `<path d="M262 178C262 290 300 300 300 300" fill="none"/><rect x="250" y="168" width="140" height="140" rx="30" fill="#FFF1F2" opacity=".85"/>`;
      g += `<g transform="translate(320 232) scale(${r1(br * 100) / 100}) translate(-320 -232)"><path d="M312 180C278 176 262 220 266 268C270 296 304 300 310 280Z" fill="${ok ? '#FB7185' : '#FDA4AF'}" stroke="#E11D48" stroke-width="2"/><path d="M328 180C362 176 378 220 374 268C370 296 336 300 330 280Z" fill="${ok ? '#FB7185' : '#FDA4AF'}" stroke="#E11D48" stroke-width="2"/></g>`;
      g += `<path d="M320 92V180M320 180L300 200M320 180L340 200" stroke="#F8FAFC" stroke-width="7" stroke-linecap="round"/><path d="M320 92V180M320 180L300 200M320 180L340 200" stroke="#94A3B8" stroke-width="3" stroke-linecap="round"/></g>`;
      if (ok) { g += flow([[320, 92], [320, 180], [296, 214], [290, 250]], tt, 4, O2C) + flow([[320, 180], [344, 214], [350, 250]], tt + 0.5, 3, O2C) + flow([[350, 250], [344, 214], [320, 180], [320, 92], [338, 60]], tt + 0.2, 3, CO2C); }
    } else if (id === 'fish') {
      const land = env === 'land', dy = land ? 96 : 0, rot = land ? -6 + wob : 0;
      g += `<g transform="translate(0 ${dy}) rotate(${r1(rot)} 320 200)"><path d="M150 200C190 140 330 132 420 180L482 140L472 200L482 260L420 220C330 268 190 260 150 200Z" fill="#CBD5E1" stroke="#475569" stroke-width="3"/><path d="M300 152q30 -40 60 -4z" fill="#FDA4AF" stroke="#475569" stroke-width="2"/><path d="M300 236q20 30 46 4z" fill="#FDA4AF" stroke="#475569" stroke-width="2"/>`;
      g += `<path d="M232 164C254 182 254 222 232 238" fill="none" stroke="#475569" stroke-width="3"/><path d="M214 172C232 186 232 216 214 230L236 240C258 220 258 182 236 160Z" fill="#FFF1F2" opacity=".9"/>`;
      for (let k = 0; k < 4; k++) g += `<path d="M${222 + k * 6} 176C${232 + k * 6} 192 ${232 + k * 6} 210 ${222 + k * 6} 226" fill="none" stroke="${ok ? '#DC2626' : '#A8A29E'}" stroke-width="3.5" stroke-linecap="round"/>`;
      g += `<circle cx="184" cy="188" r="8" fill="#fff" stroke="#334155" stroke-width="2"/><circle cx="185" cy="188" r="4" fill="#0F172A"/><path d="M152 204q6 4 12 2" stroke="#334155" stroke-width="2.5" fill="none"/></g>`;
      if (ok) { const wp = [[96, 206], [152, 204], [200, 202], [232, 204], [252, 230], [296, 250], [350, 262]]; g += flow(wp, tt, 7, '#7DD3FC', 0.3, 5) + flow([[96, 206], [152, 204], [200, 202], [228, 204]], tt, 3, O2C, 0.4) + flow([[236, 210], [256, 234], [300, 252], [352, 264]], tt + 0.3, 3, CO2C, 0.4); }
    } else if (id === 'earthworm') {
      const P2 = []; for (let k = 0; k <= 30; k++) P2.push([130 + k * 12, 310 + 16 * Math.sin(k * 0.42 + (ok ? tt * 1.2 : 0)) + wob]);
      let d = 'M' + P2.map((p) => r1(p[0]) + ' ' + r1(p[1])).join('L');
      g += `<path d="${d}" fill="none" stroke="#BE185D" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${ok ? '#F9A8D4' : '#F5C2DD'}" stroke-width="25" stroke-linecap="round" stroke-linejoin="round"/>`;
      for (let k = 1; k < 26; k++) { const p = along(P2, k / 26), q = along(P2, k / 26 + 0.01), a = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2; g += `<path d="M${r1(p[0] + 11 * Math.cos(a))} ${r1(p[1] + 11 * Math.sin(a))}L${r1(p[0] - 11 * Math.cos(a))} ${r1(p[1] - 11 * Math.sin(a))}" stroke="#DB2777" stroke-width="1.5" opacity=".7"/>`; }
      if (ok) for (let k = 0; k < 7; k++) { const p = along(P2, 0.08 + k * 0.13), ph = (tt * 0.6 + k * 0.37) % 1, up = k % 2 ? -1 : 1; g += dot(p[0], p[1] - up * (40 - ph * 26), 4.5, O2C, 1 - ph * 0.6); g += dot(p[0] + 8, p[1] + up * (14 + ph * 26), 4, CO2C, 0.4 + ph * 0.6); }
    } else if (id === 'insect') {
      g += `<g transform="translate(${r1(wob)} 70)"><path d="M300 220L380 150L430 252" stroke="#4D7C0F" stroke-width="9" fill="none" stroke-linejoin="round" stroke-linecap="round"/><path d="M300 220L380 150L430 252" stroke="#A3E635" stroke-width="5" fill="none" stroke-linejoin="round" stroke-linecap="round"/><path d="M300 210C300 186 420 178 478 196C496 204 494 224 478 230C420 246 300 236 300 210Z" fill="#A3E635" stroke="#4D7C0F" stroke-width="3"/>`;
      for (let k = 0; k < 6; k++) g += `<path d="M${330 + k * 26} 192q-6 18 0 40" stroke="#65A30D" stroke-width="2" fill="none"/>`;
      g += `<ellipse cx="270" cy="206" rx="40" ry="28" fill="#84CC16" stroke="#4D7C0F" stroke-width="3"/><ellipse cx="214" cy="196" rx="28" ry="30" fill="#A3E635" stroke="#4D7C0F" stroke-width="3"/><ellipse cx="206" cy="186" rx="11" ry="13" fill="#365314"/><path d="M204 168C190 120 170 100 140 92M214 166C214 120 206 96 186 80" stroke="#4D7C0F" stroke-width="3" fill="none"/>`;
      g += `<path d="M262 230L250 270M282 232L292 272M226 222L210 262" stroke="#4D7C0F" stroke-width="5" stroke-linecap="round"/>`;
      g += `<path d="M262 206H470M262 206L250 190M330 206V222M360 206V224M390 206V224M420 206V222M450 206V218M300 206L292 218" stroke="${ok ? '#F8FAFC' : '#D6D3D1'}" stroke-width="4" stroke-linecap="round" fill="none"/>`;
      const sp = [[292, 220], [330, 224], [360, 226], [390, 226], [420, 224], [450, 220]];
      sp.forEach((p) => { g += `<ellipse cx="${p[0]}" cy="${p[1]}" rx="4" ry="3" fill="${ok ? '#1E293B' : '#0EA5E9'}"/>`; });
      g += '</g>';
      if (ok) sp.forEach((p, k) => { g += flow([[p[0], p[1] + 104], [p[0], p[1] + 70], [p[0], 276], [p[0] - 30, 276]], tt + k * 0.17, 2, O2C, 0.45, 3.6); });
    } else if (id === 'frog') {
      const water = env === 'water', br = ok && !water ? 1 + 0.05 * Math.sin(tt * 2.5) : 1;
      g += `<path d="M232 300C214 272 246 254 270 268L300 290M408 300C426 272 394 254 370 268L340 290" fill="#16A34A" stroke="#14532D" stroke-width="3"/>`;
      g += `<path d="M250 290C230 220 270 170 320 168C370 170 410 220 390 290C370 310 270 310 250 290Z" fill="#22C55E" stroke="#14532D" stroke-width="3"/>`;
      g += `<circle cx="292" cy="170" r="16" fill="#22C55E" stroke="#14532D" stroke-width="3"/><circle cx="348" cy="170" r="16" fill="#22C55E" stroke="#14532D" stroke-width="3"/><circle cx="292" cy="168" r="7" fill="#0F172A"/><circle cx="348" cy="168" r="7" fill="#0F172A"/><path d="M290 206q30 14 60 0" stroke="#14532D" stroke-width="3" fill="none"/><circle cx="310" cy="190" r="2.5" fill="#14532D"/><circle cx="330" cy="190" r="2.5" fill="#14532D"/>`;
      g += `<path d="M262 296L240 318M378 296L400 318" stroke="#14532D" stroke-width="6" stroke-linecap="round"/>`;
      for (let k = 0; k < 8; k++) g += dot(270 + hash(k) * 100, 222 + hash(k + 20) * 60, 4 + hash(k + 40) * 3, '#15803D', 0.6);
      if (!water) { g += `<g transform="translate(320 246) scale(${r1(br * 100) / 100}) translate(-320 -246)"><ellipse cx="302" cy="246" rx="15" ry="24" fill="#FB7185" stroke="#E11D48" stroke-width="2"/><ellipse cx="338" cy="246" rx="15" ry="24" fill="#FB7185" stroke="#E11D48" stroke-width="2"/></g>`; g += flow([[310, 190], [314, 214], [302, 238]], tt, 3, O2C, 0.4) + flow([[330, 190], [326, 214], [338, 238]], tt + 0.5, 3, O2C, 0.4); }
      else for (let k = 0; k < 10; k++) { const a = -2.6 + k * 0.58, ph = (tt * 0.5 + k * 0.29) % 1, rr = 92 - ph * 30; g += dot(320 + rr * Math.cos(a), 240 + rr * 0.75 * Math.sin(a), 4.2, O2C, 1 - ph * 0.5); }
    }
    return g;
  }
  const breatheMode = {
    init(cfg) { const list = cfg.animals || BR_IDS; return { list, an: list.includes('human') ? 'human' : list[0], env: 'land', seen: {}, live: T2('Pick an animal and a place. Can it breathe there?', 'कोई जंतु और कोई जगह चुनो। क्या वह वहाँ साँस ले सकता है?') }; },
    view(c) {
      const t = c.t, S = c.st;
      const side = `<p class="${P}-h">${esc(t(T2('Animal', 'जंतु')))}</p><div class="${P}-row">${S.list.map((id) => chip('animal:' + id, t(BR[id].n), false, BR[id].col)).join('')}</div>
        <p class="${P}-h">${esc(t(T2('Where is it?', 'यह कहाँ है?')))}</p><div class="${P}-row">${chip('env:land', t(T2('On land', 'ज़मीन पर')), false, '#A16207')}${chip('env:water', t(T2('In water', 'पानी में')), false, '#0EA5E9')}</div>
        <div class="${P}-card" data-d="card"></div><div data-d="table"></div>`;
      return { scene: svgOpen(c, T2('An animal breathing on land or in water', 'ज़मीन पर या पानी में साँस लेता जंतु')), side };
    },
    refresh(c) {
      const S = c.st, t = c.t, tt = c.reduced() ? 0 : S._t, A = BR[S.an], ok = !!A[S.env], water = S.env === 'water';
      let g = '';
      if (water) {
        g += `<defs><linearGradient id="${c.uid}wa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7DD3FC"/><stop offset="1" stop-color="#0369A1"/></linearGradient></defs><rect width="640" height="400" fill="url(#${c.uid}wa)"/><rect y="0" width="640" height="18" fill="#E0F2FE" opacity=".7"/>`;
        if (S.an === 'earthworm') g += `<rect y="250" width="640" height="150" fill="#7C4A21"/><rect y="250" width="640" height="150" fill="#38BDF8" opacity=".22"/><path d="M0 250H640" stroke="#E0F2FE" stroke-width="3" opacity=".6"/>`;
        else g += `<path d="M0 372Q160 352 320 372T640 368V400H0Z" fill="#A16207"/>` + [60, 120, 560, 600].map((x, i) => `<path d="M${x} 380q${i % 2 ? 14 : -14} -60 0 -120" stroke="#15803D" stroke-width="6" fill="none"/>`).join('');
        for (let i = 0; i < 9; i++) { const y = 380 - ((tt * 40 + i * 47) % 360); g += `<circle cx="${30 + hash(i) * 580}" cy="${r1(y)}" r="${3 + hash(i + 3) * 4}" fill="none" stroke="#E0F2FE" stroke-width="2" opacity=".7"/>`; }
      } else {
        g += `<defs><linearGradient id="${c.uid}la" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BAE6FD"/><stop offset="1" stop-color="#F0F9FF"/></linearGradient></defs><rect width="640" height="400" fill="url(#${c.uid}la)"/><circle cx="580" cy="56" r="26" fill="#FDE047"/>`;
        if (S.an === 'earthworm') { g += `<rect y="230" width="640" height="18" fill="#4ADE80"/><rect y="246" width="640" height="154" fill="#92400E"/>`; for (let i = 0; i < 26; i++) g += `<ellipse cx="${20 + hash(i) * 600}" cy="${262 + hash(i + 7) * 130}" rx="${6 + hash(i + 2) * 6}" ry="4" fill="#FEF3C7" opacity=".55"/>`; }
        else g += `<rect y="340" width="640" height="60" fill="#4ADE80"/><rect y="372" width="640" height="28" fill="#A16207"/>`;
      }
      g += bAnimal(S.an, S.env, ok, tt);
      const X = { fish: [236, 296], earthworm: [320, 310], insect: [390, 290], human: [320, 236], frog: [320, 246] }[S.an];
      if (!ok) g += `<g><circle cx="${X[0]}" cy="${X[1]}" r="34" fill="rgba(220,38,38,.15)" stroke="#DC2626" stroke-width="5"/></g>` + pill(320, 32, t(T2('Cannot breathe here!', 'यहाँ साँस नहीं मिल रही!')), { size: 16, bg: 'rgba(220,38,38,.95)' });
      else g += pill(320, 32, t(T2('Breathing with ', 'साँस चल रही है: ')) + t(S.an === 'frog' ? (water ? T2('moist skin', 'नम त्वचा') : T2('lungs and skin', 'फेफड़े और त्वचा')) : A.organ), { size: 15, bg: 'rgba(21,128,61,.95)' });
      g += `<g>${dot(26, 384, 6, O2C)}${svgText(38, 389, t(T2('oxygen in', 'ऑक्सीजन अंदर')), { size: 13, anchor: 'start', fill: '#fff', extra: 'stroke="#0F172A" stroke-width="3" paint-order="stroke"' })}${dot(160, 384, 6, CO2C)}${svgText(172, 389, t(T2('carbon dioxide out', 'कार्बन डाइऑक्साइड बाहर')), { size: 13, anchor: 'start', fill: '#fff', extra: 'stroke="#0F172A" stroke-width="3" paint-order="stroke"' })}</g>`;
      c.set('scene', g);
      S.list.forEach((x) => c.press('animal:' + x, S.an === x));
      c.press('env:land', !water); c.press('env:water', water);
      c.set('card', `<b>${esc(t(A.n))}: ${esc(t(A.organ))}</b><br>${esc(t(ok ? A.how : A.no))}`);
      const m = (id, e) => { const k = S.seen[id + e]; return k == null ? '·' : k ? '✓' : '✗'; };
      c.set('table', `<table class="${P}-tbl"><tr><th>${esc(t(T2('Animal', 'जंतु')))}</th><th>${esc(t(T2('Land', 'ज़मीन')))}</th><th>${esc(t(T2('Water', 'पानी')))}</th></tr>${S.list.map((id) => `<tr><td>${esc(t(BR[id].n))}</td><td>${m(id, 'land')}</td><td>${m(id, 'water')}</td></tr>`).join('')}</table>`);
    },
    act(c, key) {
      const S = c.st;
      if (key.startsWith('animal:')) { S.an = key.slice(7); c.emit('picked:' + S.an); }
      else if (key.startsWith('env:')) { S.env = key.slice(4); c.emit('env:' + S.env); }
      else return;
      const A = BR[S.an], ok = !!A[S.env]; S.seen[S.an + S.env] = ok ? 1 : 0;
      c.emit(ok ? 'breathing' : 'cannot');
      c.say(ok ? T2(`${A.n.en} ${S.env === 'water' ? 'in water' : 'on land'}: it breathes. ${A.how.en}`, `${A.n.hi} ${S.env === 'water' ? 'पानी में' : 'ज़मीन पर'}: साँस चल रही है। ${A.how.hi}`) : T2(`${A.n.en} ${S.env === 'water' ? 'in water' : 'on land'}: it cannot breathe. ${A.no.en}`, `${A.n.hi} ${S.env === 'water' ? 'पानी में' : 'ज़मीन पर'}: साँस नहीं मिल रही। ${A.no.hi}`));
      c.record(T2(`${A.n.en} ${S.env === 'water' ? 'in water' : 'on land'}: ${ok ? 'breathes' : 'cannot breathe'}`, `${A.n.hi} ${S.env === 'water' ? 'पानी में' : 'ज़मीन पर'}: ${ok ? 'साँस मिलती है' : 'साँस नहीं मिलती'}`));
    },
    input() {},
    keys(cfg) { const list = cfg.animals || BR_IDS; return { targets: list.map((x) => 'animal:' + x).concat(['env:land', 'env:water']), events: list.map((x) => 'picked:' + x).concat(['env:land', 'env:water', 'breathing', 'cannot']) }; },
  };

  // ================================================================= stem: xylem and phloem
  const SLICE_Y = 212, WATER_Y = 300, LEAF_Y = 120;
  const dyeH = (t) => clamp(t / 3, 0, 1);
  const stemMode = {
    init() { return { view: 'dye', time: 0, sliced: false, days: 0, ringed: false, showSugar: false, live: T2('A cut stem with a white flower stands in red-coloured water.', 'सफ़ेद फूल वाला एक कटा तना लाल रंग के पानी में खड़ा है।') }; },
    view(c) {
      const t = c.t, S = c.st;
      const views = `<div class="${P}-row">${chip('view:dye', t(T2('Cut stem in red water', 'लाल पानी में कटा तना')), S.view === 'dye', '#DC2626')}${chip('view:ring', t(T2('Whole plant', 'पूरा पौधा')), S.view === 'ring', '#16A34A')}</div>`;
      const ctl = S.view === 'dye' ? `${slider('slider:time', t(T2('Time passed', 'बीता समय')), 0, 6, 0.5, S.time)}<div class="${P}-row">${btn('slice', t(T2('Cut a thin slice', 'पतली परत काटो')), { cls: 'warm' })}</div>`
        : `<div class="${P}-row">${btn('phloem', t(T2('Follow the food', 'खाने के पीछे चलो')), { pressed: S.showSugar })}${btn('ring', t(T2('Remove a ring of bark', 'छाल का छल्ला हटाओ')), { cls: 'warm' })}</div>${slider('slider:days', t(T2('Days passed', 'बीते दिन')), 0, 30, 2, S.days)}${btn('reset', t(T2('New plant', 'नया पौधा')), { icon: ICON.reset, cls: 'alt' })}`;
      return { scene: svgOpen(c, S.view === 'dye' ? T2('A cut stem in red water and a slice of the stem', 'लाल पानी में कटा तना और तने की परत') : T2('A plant stem with xylem and phloem', 'जाइलम और फ्लोएम वाला पौधे का तना')), side: views + ctl + `<div class="${P}-card" data-d="card"></div>` };
    },
    refresh(c) { if (c.st.view === 'dye') dyeScene(c); else ringScene(c); },
    act(c, key) {
      const S = c.st;
      if (key.startsWith('view:')) { const v = key.slice(5); if (S.view !== v) { S.view = v; c.redraw(); } c.emit('view:' + v); c.say(v === 'ring' ? T2('A whole plant in a pot. Its leaves make food in sunlight.', 'गमले में एक पूरा पौधा। इसकी पत्तियाँ धूप में खाना बनाती हैं।') : T2('The cut stem in red water.', 'लाल पानी में कटा तना।')); return; }
      if (key === 'slice') { S.sliced = true; c.emit('sliced'); const red = dyeH(S.time) * (WATER_Y - LEAF_Y) >= WATER_Y - SLICE_Y; if (red) c.emit('xylem:red'); c.say(red ? T2('In the slice only small spots in a ring are red: the xylem. The rest is not coloured.', 'परत में सिर्फ़ एक घेरे में छोटे धब्बे लाल हैं: जाइलम। बाक़ी हिस्सा रंगीन नहीं है।') : T2('The red water has not reached this height yet. Move time on and look again.', 'लाल पानी अभी इस ऊँचाई तक नहीं पहुँचा। समय आगे बढ़ाकर फिर देखो।')); c.record(T2('Cut a slice of the stem', 'तने की परत काटी')); return; }
      if (key === 'phloem') { S.showSugar = !S.showSugar; if (S.showSugar) { c.emit('sugar'); c.say(T2('Food (sugar) made in the leaves moves down the phloem to the stem and roots.', 'पत्तियों में बना खाना (शर्करा) फ्लोएम से नीचे तने और जड़ों तक जाता है।')); } return; }
      if (key === 'ring') { if (!S.ringed) { S.ringed = true; S.showSugar = true; } c.emit('ringed'); c.say(T2('A ring of bark is gone. The phloem just under the bark went with it. The xylem inside is still there.', 'छाल का एक छल्ला हट गया। छाल के ठीक नीचे का फ्लोएम भी उसके साथ हट गया। अंदर का जाइलम अब भी है।')); c.record(T2('Removed a ring of bark', 'छाल का छल्ला हटाया')); return; }
      if (key === 'reset') { S.ringed = false; S.days = 0; S.showSugar = false; c.emit('reset'); c.say(T2('A new plant with all its bark.', 'पूरी छाल वाला नया पौधा।')); }
    },
    input(c, key, v) {
      const S = c.st;
      if (key === 'slider:time') { S.time = v; const h = dyeH(v); c.emit('moved'); if (h >= 1) { c.emit('rose'); c.say(T2(`After ${fx(v, 1)} hours the red colour has reached the leaves and the flower.`, `${fx(v, 1)} घंटे बाद लाल रंग पत्तियों और फूल तक पहुँच गया।`)); } else if (h > 0) { c.emit('rising'); c.say(T2('The red water is climbing up the stem in thin tubes.', 'लाल पानी पतली नलियों में तने में ऊपर चढ़ रहा है।')); } }
      if (key === 'slider:days') { S.days = v; c.emit('moved'); if (S.ringed && v > 0) c.emit('water-up'); if (S.ringed && v >= 10) { c.emit('swelling'); c.say(T2(`Day ${v}: the stem has swollen just above the ring. Food coming down is stuck there. The leaves stay fresh because water still rises.`, `दिन ${v}: छल्ले के ठीक ऊपर तना फूल गया है। नीचे आता खाना वहीं अटक गया है। पत्तियाँ ताज़ा हैं क्योंकि पानी अब भी ऊपर जाता है।`)); } else if (!S.ringed) c.say(T2(`Day ${v}: water goes up, food goes down. The plant is fine.`, `दिन ${v}: पानी ऊपर जाता है, खाना नीचे। पौधा ठीक है।`)); }
    },
    keys() { return { targets: ['view:dye', 'view:ring', 'slider:time', 'slice', 'phloem', 'ring', 'slider:days', 'reset'], events: ['view:dye', 'view:ring', 'moved', 'rising', 'rose', 'sliced', 'xylem:red', 'sugar', 'ringed', 'water-up', 'swelling', 'reset'] }; },
  };
  function dyeScene(c) {
    const S = c.st, t = c.t, h = dyeH(S.time), top = WATER_Y - h * (WATER_Y - LEAF_Y), vein = clamp((S.time - 3) / 2, 0, 1), red = '#DC2626';
    let g = `<rect width="640" height="400" fill="#F8FAFC"/><rect y="384" width="640" height="16" fill="#CBD5E1"/>`;
    // glass of red water
    g += `<path d="M120 270L130 384H250L260 270" fill="#E0F2FE" fill-opacity=".5" stroke="#64748B" stroke-width="3"/><path d="M123 ${WATER_Y}L131 382H249L257 ${WATER_Y}Z" fill="${red}" opacity=".55"/>`;
    // the stem: outer skin, phloem (pale) and xylem tubes (fill red up to the dye height)
    g += `<rect x="176" y="100" width="28" height="278" rx="6" fill="#86EFAC" stroke="#15803D" stroke-width="2"/>`;
    [181, 199].forEach((x) => { g += `<rect x="${x - 1.5}" y="100" width="3" height="276" fill="#FEF9C3"/>`; });
    [186, 194].forEach((x) => { g += `<rect x="${x - 2}" y="100" width="4" height="276" fill="#ECFCCB"/><rect x="${x - 2}" y="${r1(top)}" width="4" height="${r1(378 - top)}" fill="${red}"/>`; });
    // leaves and flower
    const leaf = (x, y, a, s) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path d="M0 0C20 -22 64 -20 84 0C64 20 20 22 0 0Z" fill="#4ADE80" stroke="#15803D" stroke-width="2"/><path d="M4 0H80M30 0l14 -9M30 0l14 9M54 0l12 -8M54 0l12 8" stroke="${mixHex('#15803D', red, vein)}" stroke-width="${r1(1.5 + vein * 1.5)}" fill="none"/></g>`;
    g += leaf(190, 150, -160, 0.9) + leaf(190, 168, -20, 0.95) + leaf(190, 128, -35, 0.75) + leaf(190, 136, -145, 0.7);
    for (let k = 0; k < 6; k++) { const a = k * 60; g += `<g transform="translate(190 92) rotate(${a})"><path d="M0 0C10 -10 10 -30 0 -36C-10 -30 -10 -10 0 0Z" fill="#fff" stroke="#E2E8F0" stroke-width="1.5"/><path d="M0 -4V-30" stroke="${red}" stroke-width="1.6" opacity="${r1(vein)}"/></g>`; }
    g += `<circle cx="190" cy="92" r="7" fill="#FDE047"/>`;
    if (h > 0 && h < 1) g += `<circle cx="190" cy="${r1(top)}" r="9" fill="none" stroke="${red}" stroke-width="2" class="${P}-pulse"/>`;
    // slice mark
    g += `<path d="M160 ${SLICE_Y}H222" stroke="#0F172A" stroke-width="2" stroke-dasharray="5 4"/><path d="M226 ${SLICE_Y - 10}l26 -6v12z" fill="#94A3B8" stroke="#475569"/>`;
    g += pill(80, SLICE_Y + 5, t(T2('Slice here', 'यहाँ काटो')), { size: 12 });
    // tube labels
    g += `<path d="M196 330H268M201 300H268" stroke="#334155" stroke-width="1.5"/>` + pill(300, 335, t(T2('Xylem', 'जाइलम')), { size: 12, bg: 'rgba(185,28,28,.9)' }) + pill(300, 305, t(T2('Phloem', 'फ्लोएम')), { size: 12, bg: 'rgba(161,98,7,.9)' });
    g += pill(190, 34, t(T2('After ', '')) + fx(S.time, 1) + t(T2(' hours', ' घंटे बाद')), { size: 15, bg: 'rgba(30,58,138,.9)' });
    // cross-section panel
    g += `<rect x="344" y="24" width="280" height="348" rx="18" fill="#fff" stroke="#CBD5E1" stroke-width="2"/>`;
    if (!S.sliced) g += `<path d="M430 170l90 -22v44z" fill="#CBD5E1" stroke="#64748B" stroke-width="2"/><rect x="384" y="160" width="50" height="20" rx="5" fill="#A16207"/>` + wrapText(484, 236, t(T2('Cut a thin slice to look inside the stem', 'तने के अंदर देखने के लिए पतली परत काटो')), 22, { size: 15, fill: '#334155' });
    else {
      const sx = 484, sy = 186, rd = h * (WATER_Y - LEAF_Y) >= WATER_Y - SLICE_Y;
      g += `<circle cx="${sx}" cy="${sy}" r="118" fill="#BBF7D0" stroke="#15803D" stroke-width="5"/><circle cx="${sx}" cy="${sy}" r="104" fill="#DCFCE7"/><circle cx="${sx}" cy="${sy}" r="46" fill="#F0FDF4"/>`;
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + 0.2, x = sx + 74 * Math.cos(a), y = sy + 74 * Math.sin(a), xo = sx + 88 * Math.cos(a), yo = sy + 88 * Math.sin(a), xi = sx + 66 * Math.cos(a), yi = sy + 66 * Math.sin(a); g += `<circle cx="${r1(x)}" cy="${r1(y)}" r="19" fill="#FEF9C3" stroke="#CA8A04" stroke-width="1.5"/><circle cx="${r1(xo)}" cy="${r1(yo)}" r="7" fill="#FEF08A"/><circle cx="${r1(xi)}" cy="${r1(yi)}" r="9" fill="${rd ? red : '#ECFCCB'}" stroke="#7F1D1D" stroke-width="1"/>`; }
      g += pill(484, 330, t(rd ? T2('Red spots = xylem', 'लाल धब्बे = जाइलम') : T2('No red here yet', 'यहाँ अभी लाल नहीं')), { size: 13, bg: rd ? 'rgba(185,28,28,.92)' : 'rgba(71,85,105,.9)' }) + pill(484, 356, t(T2('Pale outer part = phloem', 'हल्का बाहरी भाग = फ्लोएम')), { size: 12, bg: 'rgba(161,98,7,.9)' });
      g += pill(484, 50, t(T2('Slice of the stem', 'तने की परत')), { size: 13, bg: 'rgba(15,23,42,.7)' });
    }
    c.set('scene', g);
    c.sync('slider:time', S.time); c.out('slider:time', fx(S.time, 1) + ' ' + t(T2('h', 'घंटे')));
    c.press('view:dye', true); c.press('view:ring', false);
    c.set('card', esc(t(h >= 1 ? T2('The colour went up only in the xylem tubes, all the way to the leaf veins and petals. Xylem carries water and minerals up.', 'रंग सिर्फ़ जाइलम नलियों में ऊपर गया, पत्तियों की शिराओं और पंखुड़ियों तक। जाइलम पानी और खनिज ऊपर ले जाता है।') : T2('Water with the red colour moves up the stem. Watch which tubes turn red.', 'लाल रंग वाला पानी तने में ऊपर चढ़ता है। देखो कौन-सी नलियाँ लाल होती हैं।'))));
  }
  function ringScene(c) {
    const S = c.st, t = c.t, tt = c.reduced() ? 0 : S._t, RY = 232, sw = S.ringed ? 13 * clamp(S.days / 20, 0, 1) : 0;
    let g = `<defs><linearGradient id="${c.uid}gs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E0F2FE"/><stop offset="1" stop-color="#F0FDF4"/></linearGradient></defs><rect width="640" height="400" fill="url(#${c.uid}gs)"/><circle cx="590" cy="50" r="28" fill="#FDE047"/><path d="M590 10v-8M630 50h8M562 22l-6 -6M618 22l6 -6" stroke="#F59E0B" stroke-width="3"/>`;
    // pot and roots
    g += `<path d="M262 330H378L366 394H274Z" fill="#C2410C" stroke="#7C2D12" stroke-width="3"/><rect x="256" y="322" width="128" height="14" rx="4" fill="#9A3412"/><path d="M320 336v40M320 350l-24 22M320 352l26 20M320 362l-14 22" stroke="#FDE68A" stroke-width="3" opacity=".8"/>`;
    // leaves
    [[250, 92, -20], [390, 86, 20], [228, 140, -40], [412, 136, 40], [300, 60, -10], [344, 58, 10]].forEach(([x, y, a]) => { g += `<ellipse cx="${x}" cy="${y}" rx="44" ry="20" transform="rotate(${a} ${x} ${y})" fill="#4ADE80" stroke="#15803D" stroke-width="2"/>`; });
    g += `<path d="M320 120L262 96M320 140L232 140M320 120L384 92M320 140L410 138M320 100L302 64M320 100L342 62" stroke="#78350F" stroke-width="6" stroke-linecap="round"/>`;
    // the stem: bark | phloem | xylem | phloem | bark, with a swelling just above the ring
    const L = 300, Rr = 340, by = RY - 18;
    const outline = `M${L} 96L${L} ${by - 34}C${L} ${by - 16} ${L - sw} ${by - 14} ${L - sw} ${by - 4}C${L - sw} ${by + 4} ${L} ${by + 6} ${L} ${by + 8}L${L} 330H${Rr}L${Rr} ${by + 8}C${Rr} ${by + 6} ${Rr + sw} ${by + 4} ${Rr + sw} ${by - 4}C${Rr + sw} ${by - 14} ${Rr} ${by - 16} ${Rr} ${by - 34}L${Rr} 96Z`;
    g += `<path d="${outline}" fill="#92400E" stroke="#78350F" stroke-width="2"/>`;
    g += `<rect x="306" y="96" width="28" height="234" fill="${S.showSugar ? '#FDBA74' : '#FED7AA'}"/>`;
    g += `<rect x="312" y="96" width="16" height="234" fill="#F5F5F4"/>`;
    if (sw > 0) g += `<ellipse cx="320" cy="${by - 6}" rx="${r1(20 + sw)}" ry="12" fill="#FDBA74" opacity=".9"/>`;
    if (S.ringed) g += `<rect x="298" y="${RY - 10}" width="44" height="20" fill="#E0F2FE"/><rect x="312" y="${RY - 10}" width="16" height="20" fill="#E7E5E4" stroke="#A8A29E"/><path d="M300 ${RY - 10}h40M300 ${RY + 10}h40" stroke="#78350F" stroke-width="2" stroke-dasharray="3 2"/>`;
    // water rising in the xylem (always, also across the ring)
    for (let i = 0; i < 9; i++) { const y = 330 - ((tt * 0.22 + i / 9) % 1) * 234; g += dot(320, y, 3.6, '#2563EB'); }
    // food going down the phloem
    for (let i = 0; i < 10; i++) {
      const f = (tt * 0.18 + i / 10) % 1; let y = 100 + f * 230;
      if (S.ringed && y > RY - 14) { y = RY - 14 - (i % 4) * 4; }
      [309, 331].forEach((x) => { g += dot(x, y, 3.2, '#EA580C'); });
    }
    if (S.ringed) for (let i = 0; i < Math.round(clamp(S.days / 20, 0, 1) * 10); i++) g += dot(304 + hash(i) * 32 + (i % 2 ? sw * 0.6 : -sw * 0.6), by - 10 + hash(i + 3) * 10, 3, '#EA580C');
    // labels
    g += `<path d="M334 290H420M326 270H420M302 250H220" stroke="#334155" stroke-width="1.5"/>`;
    g += pill(470, 295, t(T2('Phloem: food down', 'फ्लोएम: खाना नीचे')), { size: 12, bg: 'rgba(194,65,12,.92)' }) + pill(470, 270, t(T2('Xylem: water up', 'जाइलम: पानी ऊपर')), { size: 12, bg: 'rgba(29,78,216,.92)' }) + pill(176, 255, t(T2('Bark', 'छाल')), { size: 12, bg: 'rgba(120,53,15,.92)' });
    if (S.ringed) g += `<path d="M342 ${RY}H372" stroke="#334155" stroke-width="1.5"/>` + pill(486, RY + 5, t(T2('Ring: bark and phloem removed', 'छल्ला: छाल और फ्लोएम हटे')), { size: 12, bg: 'rgba(15,23,42,.8)' });
    if (sw > 4) g += pill(176, by - 2, t(T2('Swelling', 'सूजन')), { size: 12, bg: 'rgba(234,88,12,.95)' });
    g += pill(100, 34, t(T2('Day ', 'दिन ')) + S.days, { size: 15, bg: 'rgba(30,58,138,.9)' });
    c.set('scene', g);
    c.sync('slider:days', S.days); c.out('slider:days', String(S.days));
    c.press('view:dye', false); c.press('view:ring', true); c.press('phloem', S.showSugar); c.dis('ring', S.ringed);
    c.set('card', esc(t(S.ringed ? (S.days >= 10 ? T2('Food from the leaves piles up above the ring, so the stem swells there. The roots below get no food. Water still goes up through the xylem, so the leaves stay fresh.', 'पत्तियों का खाना छल्ले के ऊपर जमा होता है, इसलिए तना वहाँ फूल जाता है। नीचे की जड़ों को खाना नहीं मिलता। पानी अब भी जाइलम से ऊपर जाता है, इसलिए पत्तियाँ ताज़ा रहती हैं।') : T2('The phloem is cut at the ring. Move the days on and watch the stem just above it.', 'छल्ले पर फ्लोएम कट गया है। दिन आगे बढ़ाओ और छल्ले के ठीक ऊपर तने को देखो।')) : T2('Xylem (inside) carries water and minerals up. Phloem (just under the bark) carries food from the leaves to all parts.', 'जाइलम (अंदर) पानी और खनिज ऊपर ले जाता है। फ्लोएम (छाल के ठीक नीचे) पत्तियों का खाना सब हिस्सों तक ले जाता है।'))));
  }

  // ================================================================= gas: photosynthesis and respiration in a sealed jar
  const RESP = 3, PMAX = 10, CO2_CAP = 78; // units per second; light 30 % balances respiration
  const gasMode = {
    init() { return { light: 60, co2: 20, milk: 0, play: false, hour: 6, net: 0, live: T2('A potted plant and a dish of lime water are sealed in a glass jar.', 'गमले का एक पौधा और चूने के पानी की एक कटोरी काँच के जार में बंद हैं।') }; },
    view(c) {
      const t = c.t;
      const side = `${slider('slider:light', t(T2('Light on the plant', 'पौधे पर रोशनी')), 0, 100, 10, 60)}<div class="${P}-row">${btn('night', t(T2('Make it night', 'रात कर दो')))}${btn('play', t(T2('Run a day and a night', 'एक दिन और रात चलाओ')), { icon: ICON.play, pressed: false })}${btn('fresh', t(T2('Fresh air and lime water', 'ताज़ी हवा और चूने का पानी')), { icon: ICON.reset, cls: 'alt' })}</div>
        ${meter('co2', t(T2('Carbon dioxide in the jar', 'जार में कार्बन डाइऑक्साइड')))}${meter('o2', t(T2('Oxygen in the jar', 'जार में ऑक्सीजन')))}<div class="${P}-card" data-d="card"></div>`;
      return { scene: svgOpen(c, T2('A plant in a sealed glass jar with lime water', 'चूने के पानी के साथ बंद काँच के जार में पौधा')), side };
    },
    tick(c, dt) {
      const S = c.st;
      if (S.play) { S.hour += dt * 2; const h = S.hour % 24; S.light = Math.round(Math.max(0, Math.sin(Math.PI * (h - 6) / 12)) * 100); if (S.hour >= 30) { S.play = false; S.hour = 6; c.emit('cycle'); c.say(T2('One full day and night. In the day the plant took in carbon dioxide; at night it only gave it out.', 'एक पूरा दिन और रात। दिन में पौधे ने कार्बन डाइऑक्साइड ली; रात में सिर्फ़ छोड़ी।')); } }
      const P2 = PMAX * S.light / 100 * Math.min(1, S.co2 / 8);
      S.net = RESP - P2;
      S.co2 = clamp(S.co2 + S.net * dt, 0, CO2_CAP);
      if (S.co2 > 25) S.milk = Math.min(1, S.milk + 0.04 * (S.co2 - 25) * dt);
      if (S.net > 0.4 && S.co2 < CO2_CAP) pulse(c, 'co2:up');
      if (S.net < -0.4 && S.co2 > 0.5) pulse(c, 'co2:down');
      if (S.light > 0 && Math.abs(RESP - PMAX * S.light / 100) < 0.4) pulse(c, 'steady');
      if (S.milk > 0.5) { pulse(c, 'milky', 0.5); if (!S.milkSaid) { S.milkSaid = 1; c.say(T2('The lime water has turned milky: carbon dioxide has built up in the jar.', 'चूने का पानी दूधिया हो गया: जार में कार्बन डाइऑक्साइड बढ़ गई है।')); } }
    },
    refresh(c) {
      const S = c.st, t = c.t, tt = c.reduced() ? 0 : S._t, L = S.light / 100, O = clamp(80 - S.co2, 0, 100), P2 = PMAX * L * Math.min(1, S.co2 / 8);
      let g = `<rect width="640" height="400" fill="${mixHex('#1E1B4B', '#F1F5F9', Math.min(1, L * 1.4))}"/><rect y="345" width="640" height="55" fill="${mixHex('#3F3F46', '#D6D3D1', Math.min(1, L * 1.4))}"/>`;
      // lamp
      g += `<path d="M70 0V40" stroke="#475569" stroke-width="4"/><path d="M42 40h56l-12 26h-32z" fill="#334155"/>`;
      if (L > 0) g += `<circle cx="70" cy="74" r="${r1(20 + L * 60)}" fill="#FEF08A" opacity="${r1(0.25 + L * 0.35)}"/><path d="M90 80L180 160M70 90V170M108 70L200 110" stroke="#FDE047" stroke-width="${r1(2 + L * 8)}" opacity="${r1(0.3 + L * 0.5)}" stroke-linecap="round"/>`;
      g += `<circle cx="70" cy="74" r="12" fill="${L > 0 ? '#FDE047' : '#64748B'}"/>`;
      if (L === 0) g += `<path d="M446 22a16 16 0 1 0 14 26a13 13 0 1 1 -14 -26z" fill="#FDE68A"/>`;
      // jar contents: plant and lime water
      g += `<path d="M232 300L240 340H300L308 300Z" fill="#C2410C" stroke="#7C2D12" stroke-width="2"/><path d="M270 300C270 250 268 210 270 160" stroke="#15803D" stroke-width="6" fill="none"/>`;
      [[240, 236, -25], [300, 222, 25], [244, 190, -35], [298, 176, 30], [270, 152, 0]].forEach(([x, y, a]) => { g += `<ellipse cx="${x}" cy="${y}" rx="30" ry="13" transform="rotate(${a} ${x} ${y})" fill="${mixHex('#166534', '#4ADE80', 0.4 + L * 0.6)}" stroke="#14532D" stroke-width="2"/>`; });
      g += `<path d="M334 312h60v20a30 10 0 0 1 -60 0z" fill="${mixHex('#E0F2FE', '#F8FAFC', S.milk)}" stroke="#64748B" stroke-width="2"/><ellipse cx="364" cy="312" rx="30" ry="7" fill="${mixHex('#BAE6FD', '#FFFFFF', S.milk)}" stroke="#64748B" stroke-width="2"/>`;
      if (S.milk > 0.1) for (let i = 0; i < 8; i++) g += dot(342 + hash(i) * 44, 318 + hash(i + 5) * 16, 2.5, '#FFFFFF', S.milk);
      g += hit('lime', t(T2('Lime water', 'चूने का पानी')), `<rect x="326" y="296" width="76" height="48" fill="transparent"/>`);
      // gas particles in the jar
      const nC = Math.round(S.co2 / 4), nO = Math.round(O / 4);
      for (let i = 0; i < nC; i++) g += dot(176 + hash(i + 11) * 228 + Math.sin(tt + i) * 6, 92 + hash(i + 31) * 200 + Math.cos(tt * 0.8 + i) * 6, 4, CO2C, 0.85);
      for (let i = 0; i < nO; i++) g += dot(176 + hash(i + 71) * 228 + Math.cos(tt + i) * 6, 92 + hash(i + 91) * 200 + Math.sin(tt * 0.7 + i) * 6, 4, O2C, 0.85);
      // process arrows on the plant
      if (P2 > 0.2) g += `<path d="M190 130Q220 150 236 180" stroke="#16A34A" stroke-width="${r1(2 + P2 * 0.7)}" fill="none" marker-end="url(#${c.uid}ag)"/>` + pill(176, 112, t(T2('CO₂ in', 'CO₂ अंदर')), { size: 11, bg: 'rgba(21,128,61,.9)' });
      g += `<defs><marker id="${c.uid}ag" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#16A34A"/></marker><marker id="${c.uid}ao" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#EA580C"/></marker></defs>`;
      g += `<path d="M300 250Q330 236 352 214" stroke="#EA580C" stroke-width="4" fill="none" marker-end="url(#${c.uid}ao)"/>` + pill(376, 200, t(T2('CO₂ out', 'CO₂ बाहर')), { size: 11, bg: 'rgba(194,65,12,.9)' });
      // the glass jar
      g += `<path d="M160 336V150C160 70 220 50 290 50C360 50 420 70 420 150V336" fill="#E0F2FE" fill-opacity=".18" stroke="#94A3B8" stroke-width="4"/><path d="M182 150C182 100 210 80 250 74" stroke="#fff" stroke-width="5" opacity=".6" fill="none"/><rect x="146" y="336" width="288" height="12" rx="4" fill="#64748B"/>`;
      g += pill(290, 30, t(P2 > 0.2 ? (P2 > RESP + 0.4 ? T2('Photosynthesis: fast', 'प्रकाश संश्लेषण: तेज़') : T2('Photosynthesis: slow', 'प्रकाश संश्लेषण: धीमा')) : T2('Photosynthesis: stopped', 'प्रकाश संश्लेषण: बंद')), { size: 13, bg: P2 > 0.2 ? 'rgba(21,128,61,.95)' : 'rgba(71,85,105,.95)' });
      g += pill(290, 376, t(T2('Respiration: always on, day and night', 'श्वसन: हमेशा चालू, दिन और रात')), { size: 13, bg: 'rgba(194,65,12,.95)' });
      g += pill(364, 290, t(S.milk > 0.5 ? T2('Milky!', 'दूधिया!') : T2('Lime water', 'चूने का पानी')), { size: 12, bg: S.milk > 0.5 ? 'rgba(15,23,42,.85)' : 'rgba(3,105,161,.9)' });
      // gauges
      const gauge = (x, v, col, label, trend) => `<rect x="${x}" y="80" width="44" height="220" rx="12" fill="#fff" stroke="#94A3B8" stroke-width="2"/><rect x="${x + 6}" y="${r1(294 - v * 2.08)}" width="32" height="${r1(v * 2.08)}" rx="8" fill="${col}"/>${svgText(x + 22, 72, trend, { size: 20, fill: col })}${pill(x + 22, 326, label, { size: 12, bg: col })}`;
      const tr = S.net > 0.4 && S.co2 < CO2_CAP ? '▲' : S.net < -0.4 && S.co2 > 0.5 ? '▼' : '■';
      const trO = tr === '▲' ? '▼' : tr === '▼' ? '▲' : '■';
      g += gauge(470, S.co2, CO2C, 'CO₂', tr) + gauge(550, O, O2C, 'O₂', trO);
      if (S.play) g += pill(560, 360, (S.hour % 24 < 12 ? fx(S.hour % 12 || 12) + ' AM' : fx(S.hour % 12 || 12) + ' PM').replace('AM', t(T2('AM', 'सुबह'))).replace('PM', t(T2('PM', 'शाम'))), { size: 13, bg: 'rgba(30,58,138,.9)' });
      c.set('scene', g);
      c.sync('slider:light', S.light); c.out('slider:light', S.light === 0 ? t(T2('dark', 'अँधेरा')) : S.light + ' %');
      c.press('play', S.play);
      c.meter('co2', S.co2 / 80, fx(S.co2), '#6B7280'); c.meter('o2', O / 80, fx(O), '#2563EB');
      c.set('card', esc(t(S.net > 0.4 ? T2('Respiration is faster than photosynthesis, so carbon dioxide builds up and oxygen falls.', 'श्वसन प्रकाश संश्लेषण से तेज़ है, इसलिए कार्बन डाइऑक्साइड बढ़ती है और ऑक्सीजन घटती है।') : S.net < -0.4 ? T2('In good light, photosynthesis uses carbon dioxide faster than respiration gives it out. Oxygen goes up.', 'अच्छी रोशनी में प्रकाश संश्लेषण कार्बन डाइऑक्साइड को उससे तेज़ इस्तेमाल करता है जितनी श्वसन छोड़ता है। ऑक्सीजन बढ़ती है।') : T2('Photosynthesis and respiration are balanced: the plant uses as much carbon dioxide as it gives out.', 'प्रकाश संश्लेषण और श्वसन बराबर हैं: पौधा जितनी कार्बन डाइऑक्साइड छोड़ता है, उतनी ही इस्तेमाल करता है।'))));
    },
    act(c, key) {
      const S = c.st;
      if (key === 'night') { S.play = false; S.light = 0; c.emit('dark'); c.say(T2('Night: no light, so no photosynthesis. The plant still respires.', 'रात: रोशनी नहीं, इसलिए प्रकाश संश्लेषण नहीं। पौधा फिर भी श्वसन करता है।')); c.record(T2('Made it night', 'रात कर दी')); }
      if (key === 'play') { S.play = !S.play; if (S.play) { S.hour = 6; c.emit('play'); c.say(T2('Sunrise… watch the meters through a whole day and night.', 'सूरज उग रहा है… पूरे दिन और रात मीटर देखो।')); } }
      if (key === 'fresh') { S.co2 = 20; S.milk = 0; S.milkSaid = 0; c.emit('fresh'); c.say(T2('Fresh air and clear lime water in the jar.', 'जार में ताज़ी हवा और साफ़ चूने का पानी।')); }
      if (key === 'lime') { c.emit('looked:lime'); if (S.milk > 0.5) c.emit('milky'); c.say(S.milk > 0.5 ? T2('The lime water is milky. Carbon dioxide turns lime water milky.', 'चूने का पानी दूधिया है। कार्बन डाइऑक्साइड चूने के पानी को दूधिया कर देती है।') : T2('The lime water is still clear. Keep watching.', 'चूने का पानी अभी साफ़ है। देखते रहो।')); }
    },
    input(c, key, v) { const S = c.st; S.play = false; S.light = v; c.emit(v === 0 ? 'dark' : 'light'); },
    keys() { return { targets: ['slider:light', 'night', 'play', 'fresh', 'lime'], events: ['light', 'dark', 'co2:up', 'co2:down', 'steady', 'milky', 'cycle', 'play', 'fresh', 'looked:lime'] }; },
  };

  // ================================================================= plate: a thali for a growing body
  const GROUPS = {
    energy: { n: T2('Energy-giving', 'ऊर्जा देने वाले'), col: '#F59E0B', ex: T2('carbohydrates and fats', 'कार्बोहाइड्रेट और वसा') },
    body: { n: T2('Body-building', 'शरीर बनाने वाले'), col: '#DC2626', ex: T2('proteins', 'प्रोटीन') },
    protect: { n: T2('Protective', 'सुरक्षा देने वाले'), col: '#16A34A', ex: T2('vitamins and minerals', 'विटामिन और खनिज') },
    water: { n: T2('Water', 'पानी'), col: '#0EA5E9', ex: T2('keeps the body working', 'शरीर को चालू रखता है') },
    fibre: { n: T2('Fibre (roughage)', 'रेशा (रूक्षांश)'), col: '#92400E', ex: T2('helps food move through the gut', 'खाने को आँतों में आगे बढ़ने में मदद करता है') },
  };
  const GROUP_IDS = Object.keys(GROUPS);
  const ENOUGH = 2;
  const FOODS = {
    rice: { n: T2('Rice', 'चावल'), col: '#F8FAFC', g: { energy: 2, fibre: 0.3 }, gives: T2('carbohydrates for energy', 'ऊर्जा के लिए कार्बोहाइड्रेट') },
    roti: { n: T2('Roti', 'रोटी'), col: '#D6A35C', g: { energy: 2, body: 0.5, fibre: 1 }, gives: T2('carbohydrates for energy, and some fibre', 'ऊर्जा के लिए कार्बोहाइड्रेट, और थोड़ा रेशा') },
    ragi: { n: T2('Ragi', 'रागी'), col: '#7C4A2D', g: { energy: 2, protect: 1, fibre: 1 }, gives: T2('energy, and calcium for strong bones', 'ऊर्जा, और मज़बूत हड्डियों के लिए कैल्शियम') },
    dal: { n: T2('Dal', 'दाल'), col: '#FACC15', g: { body: 2, energy: 0.5, fibre: 0.5, water: 0.5 }, gives: T2('proteins to build and repair the body', 'शरीर बनाने और मरम्मत के लिए प्रोटीन') },
    paneer: { n: T2('Paneer', 'पनीर'), col: '#FEF9C3', g: { body: 2, protect: 0.5, energy: 0.5 }, gives: T2('proteins, and calcium for bones', 'प्रोटीन, और हड्डियों के लिए कैल्शियम') },
    egg: { n: T2('Egg', 'अंडा'), col: '#FDE68A', g: { body: 2, protect: 0.5 }, gives: T2('proteins for growth', 'बढ़त के लिए प्रोटीन') },
    curd: { n: T2('Curd', 'दही'), col: '#FFFFFF', g: { body: 1, protect: 1, water: 1 }, gives: T2('calcium for bones, some protein and water', 'हड्डियों के लिए कैल्शियम, थोड़ा प्रोटीन और पानी') },
    palak: { n: T2('Palak sabzi', 'पालक की सब्ज़ी'), col: '#15803D', g: { protect: 2, fibre: 1 }, gives: T2('iron, which helps make blood, and vitamins', 'आयरन, जो ख़ून बनाने में मदद करता है, और विटामिन') },
    salad: { n: T2('Salad', 'सलाद'), col: '#F97316', g: { protect: 1, fibre: 1.5, water: 1 }, gives: T2('fibre, vitamins and water', 'रेशा, विटामिन और पानी') },
    fruit: { n: T2('Seasonal fruit', 'मौसमी फल'), col: '#84CC16', g: { protect: 2, fibre: 1, water: 0.5 }, gives: T2('vitamins and minerals to stay healthy', 'स्वस्थ रहने के लिए विटामिन और खनिज') },
    water: { n: T2('Glass of water', 'पानी का गिलास'), col: '#7DD3FC', g: { water: 2 }, gives: T2('water the body needs every day', 'पानी, जो शरीर को रोज़ चाहिए') },
    ghee: { n: T2('A little ghee', 'थोड़ा घी'), col: '#FCD34D', g: { energy: 1 }, gives: T2('fat, a rich source of energy', 'वसा, ऊर्जा का भरपूर स्रोत') },
  };
  const FOOD_IDS = Object.keys(FOODS);
  const SLOTS = [[215, 212]].concat([-90, -30, 30, 90, 150, 210].map((a) => [215 + 106 * Math.cos(a * Math.PI / 180), 212 + 106 * Math.sin(a * Math.PI / 180)]));
  const MAXP = 7;
  function foodIcon(id, x, y) {
    const k = (inner, col) => `<ellipse cx="${x}" cy="${y + 6}" rx="38" ry="30" fill="#CBD5E1" stroke="#94A3B8" stroke-width="2"/><ellipse cx="${x}" cy="${y + 2}" rx="32" ry="24" fill="${col}"/>${inner || ''}`;
    let s = '';
    if (id === 'rice') { s = `<ellipse cx="${x + 3}" cy="${y + 10}" rx="40" ry="24" fill="#94A3B8" opacity=".45"/><ellipse cx="${x}" cy="${y + 6}" rx="40" ry="26" fill="#FFFFFF" stroke="#94A3B8" stroke-width="2"/>`; for (let i = 0; i < 14; i++) s += `<ellipse cx="${r1(x - 26 + hash(i) * 52)}" cy="${r1(y - 6 + hash(i + 4) * 22)}" rx="4.5" ry="2" fill="#CBD5E1" transform="rotate(${Math.round(hash(i + 8) * 180)} ${r1(x - 26 + hash(i) * 52)} ${r1(y - 6 + hash(i + 4) * 22)})"/>`; }
    else if (id === 'roti') s = `<circle cx="${x + 6}" cy="${y + 6}" r="36" fill="#C8924F"/><circle cx="${x}" cy="${y}" r="36" fill="#E2B26E" stroke="#B07A3B" stroke-width="2"/>` + [0, 1, 2, 3, 4].map((i) => dot(x - 18 + hash(i) * 36, y - 16 + hash(i + 3) * 30, 3, '#A0612A', 0.7)).join('');
    else if (id === 'ragi') s = `<circle cx="${x}" cy="${y}" r="30" fill="#7C4A2D" stroke="#5B3420" stroke-width="2"/><path d="M${x - 14} ${y - 14}q8 -6 16 -2" stroke="#A67554" stroke-width="3" fill="none"/>`;
    else if (id === 'dal') s = k(`<path d="M${x - 20} ${y}q10 -6 20 0t20 0" stroke="#CA8A04" stroke-width="2" fill="none"/>`, '#FACC15');
    else if (id === 'paneer') s = k([0, 1, 2, 3].map((i) => `<rect x="${x - 22 + (i % 2) * 24}" y="${y - 14 + Math.floor(i / 2) * 16}" width="18" height="13" rx="2" fill="#FEF9C3" stroke="#D6B656"/>`).join(''), '#F97316');
    else if (id === 'egg') s = [-18, 18].map((d) => `<ellipse cx="${x + d}" cy="${y}" rx="18" ry="24" fill="#fff" stroke="#E2E8F0" stroke-width="2"/><circle cx="${x + d}" cy="${y + 2}" r="9" fill="#FBBF24"/>`).join('');
    else if (id === 'curd') s = k(`<path d="M${x - 18} ${y - 4}q8 -8 16 0t16 0" stroke="#E2E8F0" stroke-width="2" fill="none"/>`, '#FFFFFF');
    else if (id === 'palak') s = k([0, 1, 2, 3, 4].map((i) => dot(x - 20 + hash(i + 2) * 40, y - 12 + hash(i + 6) * 24, 5, '#166534')).join(''), '#15803D');
    else if (id === 'salad') s = `<ellipse cx="${x}" cy="${y + 4}" rx="40" ry="28" fill="#DCFCE7"/>` + [[-16, -6, '#F97316'], [10, -10, '#86EFAC'], [-4, 10, '#EF4444'], [20, 8, '#86EFAC'], [-24, 12, '#F97316']].map(([dx, dy, col]) => `<circle cx="${x + dx}" cy="${y + dy}" r="10" fill="${col}" stroke="#fff" stroke-width="2"/>`).join('');
    else if (id === 'fruit') s = `<path d="M${x - 30} ${y + 4}C${x - 20} ${y + 30} ${x + 18} ${y + 26} ${x + 28} ${y - 6}C${x + 14} ${y + 12} ${x - 14} ${y + 14} ${x - 30} ${y + 4}Z" fill="#FDE047" stroke="#CA8A04" stroke-width="2"/><circle cx="${x + 6}" cy="${y - 10}" r="16" fill="#84CC16" stroke="#4D7C0F" stroke-width="2"/><circle cx="${x + 6}" cy="${y - 10}" r="9" fill="#FCA5A5"/>`;
    else if (id === 'water') s = `<path d="M${x - 18} ${y - 30}L${x - 14} ${y + 30}H${x + 14}L${x + 18} ${y - 30}Z" fill="#E0F2FE" stroke="#64748B" stroke-width="2"/><path d="M${x - 16} ${y - 12}L${x - 14} ${y + 28}H${x + 14}L${x + 16} ${y - 12}Z" fill="#7DD3FC"/>`;
    else if (id === 'ghee') s = `<ellipse cx="${x}" cy="${y + 4}" rx="22" ry="16" fill="#CBD5E1" stroke="#94A3B8" stroke-width="2"/><ellipse cx="${x}" cy="${y + 1}" rx="17" ry="11" fill="#FCD34D"/>`;
    return s;
  }
  const plateMode = {
    init(cfg) { return { list: cfg.foods || FOOD_IDS, plate: [], last: null, full: false, live: T2('Build a thali for a growing body. Tap foods to add or remove them.', 'बढ़ते शरीर के लिए एक थाली बनाओ। खाने पर टैप करके उसे जोड़ो या हटाओ।') }; },
    view(c) {
      const t = c.t, S = c.st;
      const side = `<p class="${P}-h">${esc(t(T2('Foods', 'खाने')))}</p><div class="${P}-row">${S.list.map((id) => chip('food:' + id, t(FOODS[id].n), false, FOODS[id].col)).join('')}</div>
        <div class="${P}-row">${btn('clear', t(T2('Clear the thali', 'थाली ख़ाली करो')), { icon: ICON.reset, cls: 'alt' })}</div><div class="${P}-card" data-d="card"></div>`;
      return { scene: svgOpen(c, T2('A thali and bars for each food group', 'एक थाली और हर खाद्य समूह के लिए पट्टियाँ')), side };
    },
    refresh(c) {
      const S = c.st, t = c.t, sum = plateSum(S.plate), bal = S.plate.length && GROUP_IDS.every((k) => sum[k] >= ENOUGH);
      let g = `<rect width="640" height="400" fill="#FEF3C7"/>`;
      for (let i = 0; i < 16; i++) g += `<rect x="${i * 40}" y="0" width="20" height="400" fill="#FDE68A" opacity=".35"/>`;
      g += `<defs><radialGradient id="${c.uid}th" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#F8FAFC"/><stop offset="1" stop-color="#94A3B8"/></radialGradient></defs>`;
      g += `<circle cx="219" cy="218" r="172" fill="#78716C" opacity=".25"/><circle cx="215" cy="212" r="172" fill="url(#${c.uid}th)" stroke="#64748B" stroke-width="3"/><circle cx="215" cy="212" r="152" fill="#E2E8F0" stroke="#CBD5E1" stroke-width="2"/>`;
      if (bal) g += `<circle cx="215" cy="212" r="168" fill="none" stroke="#22C55E" stroke-width="6" class="${P}-pulse"/>`;
      S.plate.forEach((id, i) => { const [x, y] = SLOTS[i]; g += foodIcon(id, r1(x), r1(y)) + pill(x, y + 50, t(FOODS[id].n), { size: 11, bg: 'rgba(15,23,42,.72)' }); });
      if (!S.plate.length) g += wrapText(215, 200, t(T2('Your thali is empty. Add foods from the list.', 'तुम्हारी थाली ख़ाली है। सूची से खाना जोड़ो।')), 22, { size: 16, fill: '#475569' });
      // food-group bars
      g += `<rect x="404" y="14" width="226" height="372" rx="16" fill="#fff" stroke="#E5E7EB" stroke-width="2"/>` + svgText(517, 42, t(T2('What your thali gives', 'तुम्हारी थाली क्या देती है')), { size: 15 });
      GROUP_IDS.forEach((k, i) => {
        const G = GROUPS[k], y = 58 + i * 58, v = sum[k], f = clamp(v / 3, 0, 1), ok = v >= ENOUGH;
        g += svgText(416, y + 12, t(G.n), { size: 13.5, anchor: 'start', fill: '#0F172A' });
        g += `<rect x="416" y="${y + 20}" width="202" height="16" rx="8" fill="#F1F5F9"/><rect x="416" y="${y + 20}" width="${r1(202 * f)}" height="16" rx="8" fill="${G.col}"/><path d="M${r1(416 + 202 * 2 / 3)} ${y + 16}V${y + 40}" stroke="#0F172A" stroke-width="2" stroke-dasharray="3 2"/>`;
        g += svgText(618, y + 12, ok ? t(T2('enough ✓', 'काफ़ी ✓')) : v > 0 ? t(T2('low', 'कम')) : t(T2('none', 'कुछ नहीं')), { size: 12, anchor: 'end', fill: ok ? '#15803D' : '#B45309' });
        g += svgText(416, y + 52, t(G.ex), { size: 11, anchor: 'start', fill: '#64748B', w: 600 });
      });
      g += bal ? pill(517, 376, t(T2('Balanced thali!', 'संतुलित थाली!')), { size: 14, bg: 'rgba(21,128,61,.95)' }) : pill(517, 376, t(T2('Dashed line = enough', 'डैश वाली रेखा = काफ़ी')), { size: 11, bg: 'rgba(71,85,105,.85)' });
      c.set('scene', g);
      S.list.forEach((id) => c.press('food:' + id, S.plate.includes(id)));
      const miss = GROUP_IDS.filter((k) => sum[k] < ENOUGH);
      const lf = S.last && FOODS[S.last];
      c.set('card', (lf ? `<b>${esc(t(lf.n))}</b>: ${esc(t(lf.gives))}<br>` : '') + (S.plate.length ? (bal ? esc(t(T2('Every bar is filled. A balanced diet has all the food groups in the right amounts.', 'हर पट्टी भर गई। संतुलित आहार में सभी खाद्य समूह सही मात्रा में होते हैं।'))) : esc(t(T2('Still low: ', 'अभी कम: '))) + miss.map((k) => esc(t(GROUPS[k].n))).join(', ')) : esc(t(T2('A growing body needs foods from every group, not just one.', 'बढ़ते शरीर को हर समूह का खाना चाहिए, सिर्फ़ एक का नहीं।')))));
    },
    act(c, key) {
      const S = c.st;
      if (key === 'clear') { S.plate = []; S.last = null; c.emit('cleared'); c.say(T2('The thali is empty again.', 'थाली फिर से ख़ाली है।')); return; }
      if (!key.startsWith('food:')) return;
      const id = key.slice(5), F = FOODS[id];
      if (S.plate.includes(id)) { S.plate = S.plate.filter((x) => x !== id); S.last = null; c.emit('removed:' + id); c.say(T2(F.n.en + ' taken off the thali.', F.n.hi + ' थाली से हटाया।')); }
      else if (S.plate.length >= MAXP) { c.say(T2('The thali is full. Take something off to add another food.', 'थाली भर गई है। कोई और खाना जोड़ने के लिए पहले कुछ हटाओ।')); return; }
      else { S.plate.push(id); S.last = id; c.emit('added:' + id); c.record(T2('Added ' + F.n.en, F.n.hi + ' जोड़ा')); }
      const sum = plateSum(S.plate), miss = GROUP_IDS.filter((k) => sum[k] < ENOUGH);
      if (S.plate.length && !miss.length) { c.emit('balanced'); c.say(T2('A balanced thali! Every food group is there.', 'संतुलित थाली! हर खाद्य समूह मौजूद है।')); }
      else if (S.plate.length) { miss.forEach((k) => c.emit('missing:' + k)); if (S.last === id) c.say(T2(`${F.n.en} gives ${F.gives.en}. Still low: ${miss.map((k) => GROUPS[k].n.en.toLowerCase()).join(', ')}.`, `${F.n.hi} देता है: ${F.gives.hi}। अभी कम: ${miss.map((k) => GROUPS[k].n.hi).join(', ')}।`)); }
    },
    input() {},
    keys(cfg) { const list = cfg.foods || FOOD_IDS; return { targets: list.map((x) => 'food:' + x).concat(['clear']), events: list.map((x) => 'added:' + x).concat(list.map((x) => 'removed:' + x), GROUP_IDS.map((k) => 'missing:' + k), ['balanced', 'cleared']) }; },
  };
  function plateSum(plate) { const s = {}; GROUP_IDS.forEach((k) => { s[k] = 0; }); plate.forEach((id) => { const g = FOODS[id].g; Object.keys(g).forEach((k) => { s[k] += g[k]; }); }); return s; }

  const IMPL = { absorb: absorbMode, animals: animalsMode, breathe: breatheMode, stem: stemMode, gas: gasMode, plate: plateMode };
  NCA_T.register({
    id: TID,
    css: BASE_CSS + `.${P}-scene{background:#F8FAFC}`,
    validate(c) {
      if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
      const e = checkKeys(c, ['mode', 'animals', 'foods']);
      if (!MODES.includes(c.mode)) { e.push('mode: one of ' + MODES.join(', ')); return e; }
      if (c.animals != null && c.mode !== 'breathe') e.push('animals: only for the breathe mode');
      if (c.foods != null && c.mode !== 'plate') e.push('foods: only for the plate mode');
      e.push(...checkList(c, 'animals', BR_IDS, 2, 5), ...checkList(c, 'foods', FOOD_IDS, 5, 12));
      return e;
    },
    keys(c) { const M = IMPL[c && c.mode]; return M ? M.keys(c) : { targets: [], events: [] }; },
    demo: { mode: 'absorb' },
    modes: MODES,
    mount(root, config, api) { return mountKit(root, config, api, IMPL); },
  });
})();
