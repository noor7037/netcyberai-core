// Template: Matter lab (Class 7 metals and non-metals). Results come from each material's real properties:
//   tests : hammer (malleable or brittle), pull (ductile or snaps), drop (rings or thuds, with sound where audio is on),
//           circuit (conducts or not) and a look inside (one kind of atom = element; two kinds mixed = alloy;
//           two kinds joined in a fixed pattern = compound). Graphite conducts, as the real non-metal does.
//   rust  : iron nails in tubes; rust = 1 - e^(-k * days), k set by air, water and salt; dry air, air-free water or paint
//           give k = 0.
//   uses  : switch a non-metal off and see what stops working.
// Config: { mode, samples?: ids (tests), tubes?: ids (rust), nonmetals?: ids (uses) }
(function () {
  'use strict';
  const P = 'mz', TID = 'matter';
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

  // ================================================================= Matter: metals and non-metals (Class 7)
  // tests : put a sample on the bench and test it: hammer (malleable or brittle), pull (ductile or snaps), drop it
  //         (rings or thuds, with a real sound where audio is on), circuit (conducts or not) and a look inside
  //         (one kind of atom = an element; two kinds mixed = an alloy; two kinds joined in a set pattern = a compound).
  // rust  : iron nails in tubes; rust grows as 1 - e^(-k t) with k set by air, water and salt; no air, no water or
  //         a coat of paint gives k = 0.
  // uses  : switch a non-metal off and see what stops working in everyday life.
  const MODES = ['tests', 'rust', 'uses'];
  const VB = 'viewBox="0 0 640 400"';

  // ---------------------------------------------------------------- samples
  // kind: metal | nonmetal | alloy | compound. mall: flattens under a hammer; duct: draws into wire; ring: sonorous; cond: conducts.
  const SAM = {
    iron: { n: T2('Iron', 'लोहा'), kind: 'metal', mall: 1, duct: 1, ring: 1, cond: 1, col: '#8D99A6', atoms: ['#64748B'] },
    copper: { n: T2('Copper', 'ताँबा'), kind: 'metal', mall: 1, duct: 1, ring: 1, cond: 1, col: '#C8743A', atoms: ['#B45309'] },
    aluminium: { n: T2('Aluminium', 'एल्युमिनियम'), kind: 'metal', mall: 1, duct: 1, ring: 1, cond: 1, col: '#CBD5E1', atoms: ['#94A3B8'] },
    zinc: { n: T2('Zinc', 'जस्ता'), kind: 'metal', mall: 1, duct: 1, ring: 1, cond: 1, col: '#A5B4C3', atoms: ['#7C8EA3'] },
    sulphur: { n: T2('Sulphur', 'गंधक'), kind: 'nonmetal', mall: 0, duct: 0, ring: 0, cond: 0, col: '#FACC15', atoms: ['#EAB308'] },
    graphite: { n: T2('Graphite (pencil lead)', 'ग्रेफ़ाइट (पेंसिल की लीड)'), kind: 'nonmetal', mall: 0, duct: 0, ring: 0, cond: 1, col: '#3F3F46', atoms: ['#27272A'] },
    charcoal: { n: T2('Charcoal', 'कोयला'), kind: 'nonmetal', mall: 0, duct: 0, ring: 0, cond: 0, col: '#1C1917', atoms: ['#292524'] },
    brass: { n: T2('Brass', 'पीतल'), kind: 'alloy', mall: 1, duct: 1, ring: 1, cond: 1, col: '#D4A72C', atoms: ['#B45309', '#7C8EA3'] },
    salt: { n: T2('Common salt', 'नमक'), kind: 'compound', mall: 0, duct: 0, ring: 0, cond: 0, col: '#F8FAFC', atoms: ['#7C3AED', '#16A34A'] },
  };
  const SAM_IDS = Object.keys(SAM);
  const TOOLS = {
    hammer: T2('Hammer it', 'हथौड़ा मारो'),
    pull: T2('Pull it into a wire', 'खींचकर तार बनाओ'),
    ring: T2('Drop it on the floor', 'फ़र्श पर गिराओ'),
    circuit: T2('Put it in a circuit', 'सर्किट में लगाओ'),
    inside: T2('Look inside', 'अंदर झाँको'),
  };
  const KINDN = {
    metal: T2('a metal (an element)', 'धातु (एक तत्व)'), nonmetal: T2('a non-metal (an element)', 'अधातु (एक तत्व)'),
    alloy: T2('an alloy: a mixture of metals, not an element', 'मिश्रधातु: धातुओं का मिश्रण, तत्व नहीं'), compound: T2('a compound: elements joined together, not an element', 'यौगिक: जुड़े हुए तत्व, तत्व नहीं'),
  };
  let AC = null;
  function sound(c, ring) {
    if (c.reduced && c.reduced()) return;
    try {
      const W = c.root.ownerDocument.defaultView; const A = W.AudioContext || W.webkitAudioContext; if (!A) return;
      AC = AC || new A(); const t0 = AC.currentTime, g = AC.createGain(); g.connect(AC.destination);
      if (ring) {
        [880, 2290, 3960].forEach((f, i) => { const o = AC.createOscillator(), gg = AC.createGain(); o.frequency.value = f; gg.gain.setValueAtTime(0.18 / (i + 1), t0); gg.gain.exponentialRampToValueAtTime(0.0005, t0 + 1.6 - i * 0.3); o.connect(gg); gg.connect(g); o.start(t0); o.stop(t0 + 1.7); });
        g.gain.value = 0.6;
      } else {
        const o = AC.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(140, t0); o.frequency.exponentialRampToValueAtTime(60, t0 + 0.12);
        g.gain.setValueAtTime(0.5, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.15); o.connect(g); o.start(t0); o.stop(t0 + 0.2);
      }
    } catch (e) { /* no audio: the picture still shows the result */ }
  }
  function samplePath(id, st) {
    // the sample's shape after a test (st: 'block' | 'flat' | 'broken' | 'wire' | 'snapped' | 'powder')
    const s = SAM[id], col = s.col, edge = mixHex(col, '#000000', 0.35);
    if (st === 'flat') return `<path d="M-120 -6h240l-10 12h-220z" fill="${col}" stroke="${edge}" stroke-width="2"/><path d="M-100 -4h120" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>`;
    if (st === 'broken' || st === 'powder') { let g = ''; for (let i = 0; i < 14; i++) { const x = -70 + (i * 37) % 140, y = -4 - (i * 13) % 18, r = 5 + (i * 7) % 9; g += `<path d="M${x} ${y}l${r} ${-r * 0.6} ${r * 0.8} ${r} ${-r * 1.2} ${r * 0.4}z" fill="${col}" stroke="${edge}"/>`; } return g; }
    if (st === 'wire') return `<path d="M-200 -4C-120 -24 -40 16 40 -4S170 -20 210 -4" fill="none" stroke="${edge}" stroke-width="7" stroke-linecap="round"/><path d="M-200 -4C-120 -24 -40 16 40 -4S170 -20 210 -4" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round"/>`;
    if (st === 'snapped') return `<rect x="-70" y="-30" width="56" height="30" rx="4" fill="${col}" stroke="${edge}" stroke-width="2" transform="rotate(-8 -40 -15)"/><rect x="14" y="-30" width="56" height="30" rx="4" fill="${col}" stroke="${edge}" stroke-width="2" transform="rotate(9 40 -15)"/>`;
    const shine = s.kind === 'metal' || s.kind === 'alloy' ? `<path d="M-46 -32h50" stroke="#fff" stroke-opacity=".75" stroke-width="5" stroke-linecap="round"/>` : '';
    return `<rect x="-60" y="-44" width="120" height="44" rx="6" fill="${col}" stroke="${edge}" stroke-width="2"/>${shine}`;
  }
  function atomsView(id) {
    const s = SAM[id]; let g = '<circle r="92" fill="#F8FAFC" stroke="#1E293B" stroke-width="6"/><clipPath id="mzc"><circle r="88"/></clipPath><g clip-path="url(#mzc)">';
    for (let r = -5; r <= 5; r++) for (let q = -5; q <= 5; q++) {
      const x = q * 22 + (r % 2 ? 11 : 0), y = r * 19;
      let col = s.atoms[0], rad = 9;
      if (s.kind === 'alloy') col = s.atoms[((q * 7 + r * 3 + 50) % 5) < 2 ? 1 : 0];
      if (s.kind === 'compound') { const k = (q + r + 20) % 2; col = s.atoms[k]; rad = k ? 10 : 7; }
      if (s.kind === 'nonmetal' && id === 'sulphur') { if ((q + 20) % 3 === 2) continue; }
      g += `<circle cx="${x}" cy="${y}" r="${rad}" fill="${col}" stroke="#fff" stroke-width="1.5"/>`;
    }
    return g + '</g>';
  }
  const testsMode = {
    init(cfg) { return { list: cfg.samples || ['iron', 'copper', 'sulphur', 'graphite', 'brass', 'salt'], sam: null, shape: 'block', tool: null, anim: 0, res: {}, live: T2('Pick a sample, then test it with each tool.', 'कोई नमूना चुनो, फिर हर औज़ार से जाँचो।') }; },
    view(c) {
      const t = c.t;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A test bench with a sample', 'नमूने के साथ जाँच की मेज़')))}"><rect width="640" height="400" fill="#F1F5F9"/><g data-d="scene"></g></svg>`;
      const side = `<p class="${P}-h">${esc(t(T2('Samples', 'नमूने')))}</p><div class="${P}-row">${c.st.list.map((id) => chip('sample:' + id, t(SAM[id].n), false, SAM[id].col)).join('')}</div>
        <p class="${P}-h">${esc(t(T2('Tests', 'जाँच')))}</p><div class="${P}-row">${Object.keys(TOOLS).map((k) => btn('tool:' + k, t(TOOLS[k]), { cls: k === 'inside' ? 'alt' : '' })).join('')}</div>
        <div class="${P}-card" data-d="card"></div><div data-d="table"></div>`;
      return { scene, side };
    },
    tick(c, dt) { if (c.st.anim > 0) c.st.anim = Math.max(0, c.st.anim - dt); },
    refresh(c) {
      const S = c.st, t = c.t, id = S.sam, s = id && SAM[id], a = S.anim, k = c.reduced() ? 0 : a;
      let g = `<rect x="0" y="300" width="640" height="100" fill="#CBD5E1"/><rect x="160" y="252" width="320" height="48" rx="6" fill="#475569"/><rect x="200" y="300" width="240" height="60" fill="#334155"/>`;
      if (!s) g += pill(320, 200, t(T2('Pick a sample', 'कोई नमूना चुनो')), { size: 16 });
      else {
        const y = S.tool === 'ring' && k > 0.5 ? 252 - (k - 0.5) * 300 : 252;
        g += `<g transform="translate(320 ${y})">${samplePath(id, S.shape)}</g>`;
        if (S.tool === 'hammer') { const ang = k > 0 ? -60 * Math.sin(k * Math.PI) : 0; g += `<g transform="translate(320 120) rotate(${ang} 120 0)"><rect x="-26" y="-22" width="70" height="44" rx="6" fill="#334155"/><rect x="40" y="-6" width="140" height="12" rx="4" fill="#A16207"/></g>`; }
        if (S.tool === 'pull' && S.shape === 'wire') g += `<g fill="#475569"><rect x="100" y="230" width="26" height="40" rx="5"/><rect x="514" y="230" width="26" height="40" rx="5"/></g>`;
        if (S.tool === 'ring') { const loud = s.ring; for (let i = 1; i <= (loud ? 4 : 1); i++) g += `<path d="M${320 + 60 + i * 22} ${200}a${i * 22} ${i * 30} 0 0 1 0 ${i * 40}M${320 - 60 - i * 22} ${200}a${i * 22} ${i * 30} 0 0 0 0 ${i * 40}" fill="none" stroke="${loud ? '#2563EB' : '#94A3B8'}" stroke-width="${loud ? 4 : 3}" opacity="${(1 - i * 0.18).toFixed(2)}" class="${P}-pulse"/>`; g += pill(320, 140, loud ? t(T2('Ting-g-g! It rings', 'टन-न-न! ये बजता है')) : t(T2('Thud. A dull sound', 'धप। धीमी आवाज़')), { bg: loud ? 'rgba(37,99,235,.9)' : 'rgba(71,85,105,.9)' }); }
        if (S.tool === 'circuit') {
          const on = s.cond;
          g += `<g><rect x="80" y="120" width="70" height="38" rx="6" fill="#1E293B"/><rect x="150" y="130" width="8" height="18" fill="#1E293B"/><text x="115" y="145" font-size="14" fill="#FACC15" text-anchor="middle" font-weight="800">+ −</text>
            <path d="M115 158V230H250M158 139H320V60M320 60H520V230H390" fill="none" stroke="${on ? '#F59E0B' : '#64748B'}" stroke-width="4"/>
            <circle cx="320" cy="60" r="${on ? 60 : 0}" fill="#FFF7C2" opacity=".55"/><circle cx="320" cy="48" r="20" fill="${on ? '#FFF3A8' : '#E2E8F0'}" stroke="#64748B" stroke-width="2"/><rect x="310" y="66" width="20" height="14" fill="#94A3B8"/>
            <circle cx="250" cy="232" r="7" fill="#DC2626"/><circle cx="390" cy="232" r="7" fill="#DC2626"/></g>`;
          if (on) for (let i = 0; i < 6; i++) { const p = ((S._t * 0.6 + i / 6) % 1); g += `<circle cx="${390 + 130 * Math.min(1, p * 3)}" cy="${232 - 172 * clamp(p * 3 - 1, 0, 1)}" r="4" fill="#F59E0B"/>`; }
          g += pill(320, 386, on ? t(T2('The bulb glows: it conducts electricity', 'बल्ब जलता है: इसमें से बिजली बहती है')) : t(T2('No glow: it does not conduct', 'बल्ब नहीं जलता: इसमें से बिजली नहीं बहती')), { bg: on ? 'rgba(217,119,6,.95)' : 'rgba(71,85,105,.95)' });
        }
        if (S.tool === 'inside') { g += `<g transform="translate(470 140)">${atomsView(id)}</g><path d="M360 230L400 200" stroke="#1E293B" stroke-width="6"/>` + pill(470, 262, t(KINDN[s.kind]), { size: 13 }); }
        g += svgText(320, 330, t(s.n), { size: 18, fill: '#fff' });
      }
      c.set('scene', g);
      S.list.forEach((x) => c.press('sample:' + x, S.sam === x));
      Object.keys(TOOLS).forEach((x) => c.dis('tool:' + x, !S.sam));
      const R = id ? S.res[id] || {} : {};
      const yes = T2('yes', 'हाँ'), no = T2('no', 'नहीं');
      c.set('card', s ? `<b>${esc(t(s.n))}</b><br>${esc(t(T2('Flattens when hammered', 'पीटने पर चपटा होता है')))}: ${R.hammer == null ? '…' : esc(t(R.hammer ? yes : no))}<br>${esc(t(T2('Draws into a wire', 'खींचकर तार बनता है')))}: ${R.pull == null ? '…' : esc(t(R.pull ? yes : no))}<br>${esc(t(T2('Rings when dropped', 'गिराने पर बजता है')))}: ${R.ring == null ? '…' : esc(t(R.ring ? yes : no))}<br>${esc(t(T2('Conducts electricity', 'बिजली बहने देता है')))}: ${R.circuit == null ? '…' : esc(t(R.circuit ? yes : no))}` : esc(t(T2('Metals are usually shiny, flatten into sheets, draw into wires, ring when struck and conduct electricity. Non-metals usually do not.', 'धातुएँ आमतौर पर चमकीली होती हैं, पीटकर चादर और खींचकर तार बनती हैं, टकराने पर बजती हैं और बिजली बहने देती हैं। अधातुएँ आमतौर पर ऐसा नहीं करतीं।'))));
      const done = S.list.filter((x) => S.res[x]);
      c.set('table', done.length ? `<table class="${P}-tbl"><tr><th>${esc(t(T2('Sample', 'नमूना')))}</th><th>${esc(t(T2('Hammer', 'हथौड़ा')))}</th><th>${esc(t(T2('Wire', 'तार')))}</th><th>${esc(t(T2('Ring', 'आवाज़')))}</th><th>${esc(t(T2('Current', 'बिजली')))}</th></tr>${done.map((x) => { const r = S.res[x]; const m = (v) => (v == null ? '–' : v ? '✓' : '✗'); return `<tr><td>${esc(t(SAM[x].n))}</td><td>${m(r.hammer)}</td><td>${m(r.pull)}</td><td>${m(r.ring)}</td><td>${m(r.circuit)}</td></tr>`; }).join('')}</table>` : '');
    },
    act(c, key) {
      const S = c.st;
      if (key.startsWith('sample:')) { S.sam = key.slice(7); S.shape = 'block'; S.tool = null; c.emit('picked:' + S.sam); c.say(T2(SAM[S.sam].n.en + ' is on the bench.', SAM[S.sam].n.hi + ' मेज़ पर है।')); return; }
      if (!key.startsWith('tool:') || !S.sam) return;
      const tool = key.slice(5), s = SAM[S.sam], nm = s.n; S.tool = tool; S.anim = 1; S.res[S.sam] = S.res[S.sam] || {};
      c.emit('tested:' + tool);
      if (tool === 'hammer') { S.shape = s.mall ? 'flat' : 'broken'; S.res[S.sam].hammer = s.mall; c.emit(s.mall ? 'flattened' : 'shattered'); c.say(s.mall ? T2(nm.en + ' flattens into a thin sheet: it is malleable.', nm.hi + ' पिटकर पतली चादर बन जाता है: ये आघातवर्ध्य है।') : T2(nm.en + ' breaks into pieces: it is brittle.', nm.hi + ' टूटकर टुकड़े हो जाता है: ये भंगुर है।')); }
      if (tool === 'pull') { S.shape = s.duct ? 'wire' : 'snapped'; S.res[S.sam].pull = s.duct; c.emit(s.duct ? 'wire' : 'snapped'); c.say(s.duct ? T2(nm.en + ' stretches into a long wire: it is ductile.', nm.hi + ' खिंचकर लंबा तार बन जाता है: ये तन्य है।') : T2(nm.en + ' snaps instead of stretching.', nm.hi + ' खिंचने की जगह टूट जाता है।')); }
      if (tool === 'ring') { S.shape = 'block'; S.res[S.sam].ring = s.ring; c.emit(s.ring ? 'rang' : 'thud'); sound(c, s.ring); c.say(s.ring ? T2(nm.en + ' rings: it is sonorous.', nm.hi + ' बजता है: ये ध्वानिक है।') : T2(nm.en + ' makes a dull thud.', nm.hi + ' धीमी धप की आवाज़ करता है।')); }
      if (tool === 'circuit') { S.shape = 'block'; S.res[S.sam].circuit = s.cond; c.emit(s.cond ? 'conducts' : 'insulates'); c.say(s.cond ? T2('The bulb glows: ' + nm.en.toLowerCase() + ' conducts electricity.', 'बल्ब जलता है: ' + nm.hi + ' बिजली बहने देता है।') : T2('The bulb stays off: ' + nm.en.toLowerCase() + ' does not conduct.', 'बल्ब नहीं जलता: ' + nm.hi + ' बिजली नहीं बहने देता।')); }
      if (tool === 'inside') { S.shape = 'block'; c.emit('inside:' + (s.kind === 'metal' || s.kind === 'nonmetal' ? 'element' : s.kind === 'alloy' ? 'mixture' : 'compound')); c.emit('kind:' + s.kind); c.say(T2(nm.en + ' is ' + KINDN[s.kind].en + '.', nm.hi + ': ' + KINDN[s.kind].hi + '।')); }
      c.record(T2(`${TOOLS[tool].en}: ${nm.en}`, `${TOOLS[tool].hi}: ${nm.hi}`));
    },
    input() {},
    keys(cfg) { const list = cfg.samples || SAM_IDS; return { targets: list.map((x) => 'sample:' + x).concat(Object.keys(TOOLS).map((k) => 'tool:' + k)), events: list.map((x) => 'picked:' + x).concat(Object.keys(TOOLS).map((k) => 'tested:' + k), ['flattened', 'shattered', 'wire', 'snapped', 'rang', 'thud', 'conducts', 'insulates', 'inside:element', 'inside:mixture', 'inside:compound', 'kind:metal', 'kind:nonmetal', 'kind:alloy', 'kind:compound']) }; },
  };

  // ---------------------------------------------------------------- rust
  // k per day: rust fraction = 1 - exp(-k * days). Air and water both needed; salt speeds it; paint or oil keeps them out.
  const TUBE = {
    wet: { n: T2('Air and water', 'हवा और पानी'), k: 0.22, water: 0.55 },
    dry: { n: T2('Dry air only', 'सिर्फ़ सूखी हवा'), k: 0, water: 0, dry: 1, cork: 1 },
    boiled: { n: T2('Boiled water, oil on top', 'उबला पानी, ऊपर तेल'), k: 0.004, water: 0.85, oil: 1 },
    salt: { n: T2('Salty water and air', 'नमकीन पानी और हवा'), k: 0.55, water: 0.55, salt: 1 },
    painted: { n: T2('Painted nail, air and water', 'पेंट की हुई कील, हवा और पानी'), k: 0, water: 0.55, paint: 1 },
  };
  const TUBE_IDS = Object.keys(TUBE);
  const rustOf = (id, d) => 1 - Math.exp(-TUBE[id].k * d);
  const rustMode = {
    init(cfg) { return { list: cfg.tubes || ['wet', 'dry', 'boiled', 'salt'], day: 0, play: false, acc: 0, seen: {}, live: T2('Each tube has an iron nail. Move the days forward and watch.', 'हर नली में लोहे की कील है। दिन आगे बढ़ाओ और देखो।') }; },
    view(c) {
      const t = c.t;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('Test tubes with iron nails', 'लोहे की कीलों वाली परखनलियाँ')))}"><rect width="640" height="400" fill="#F8FAFC"/><g data-d="scene"></g></svg>`;
      const side = `${slider('slider:days', t(T2('Days passed', 'बीते दिन')), 0, 10, 1, 0)}<div class="${P}-row">${btn('play', t(T2('Play the days', 'दिन चलाओ')), { icon: ICON.play, pressed: false })}${btn('reset', t(T2('Start again', 'फिर से')), { icon: ICON.reset, cls: 'alt' })}</div><div data-d="table"></div><div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    tick(c, dt) {
      const S = c.st; if (!S.play) return;
      S.acc += dt; if (S.acc >= 0.8) { S.acc = 0; if (S.day < 10) { setDay(c, S.day + 1); } else { S.play = false; } }
    },
    refresh(c) {
      const S = c.st, t = c.t, n = S.list.length, gap = 560 / n;
      let g = `<rect x="30" y="300" width="580" height="16" rx="5" fill="#A16207"/><rect x="30" y="130" width="580" height="12" rx="5" fill="#A16207" opacity=".85"/>`;
      S.list.forEach((id, i) => {
        const T = TUBE[id], x = 40 + gap * i + gap / 2, r = rustOf(id, S.day), top = 90, bot = 300, w = 46;
        g += `<path d="M${x - w / 2} ${top}V${bot - 20}a${w / 2} ${w / 2} 0 0 0 ${w} 0V${top}" fill="#E0F2FE" fill-opacity=".35" stroke="#64748B" stroke-width="3"/>`;
        if (T.water) { const wy = bot - (bot - top) * T.water; g += `<path d="M${x - w / 2 + 2} ${wy}V${bot - 20}a${w / 2 - 2} ${w / 2 - 2} 0 0 0 ${w - 4} 0V${wy}z" fill="${T.salt ? '#BAE6FD' : '#7DD3FC'}" opacity=".7"/>`; if (T.oil) g += `<rect x="${x - w / 2 + 2}" y="${wy - 12}" width="${w - 4}" height="12" fill="#FACC15" opacity=".8"/>`; if (T.salt) for (let k = 0; k < 6; k++) g += `<rect x="${x - 14 + k * 5}" y="${bot - 14 - (k % 3) * 6}" width="3" height="3" fill="#fff"/>`; }
        if (T.dry) { g += `<rect x="${x - w / 2 + 3}" y="${bot - 46}" width="${w - 6}" height="30" fill="#fff"/>`; for (let k = 0; k < 10; k++) g += `<circle cx="${x - 16 + (k * 9) % 34}" cy="${bot - 40 + Math.floor(k / 4) * 9}" r="3.5" fill="#E2E8F0" stroke="#94A3B8"/>`; }
        if (T.cork || T.oil) g += `<rect x="${x - w / 2 - 3}" y="${top - 22}" width="${w + 6}" height="26" rx="5" fill="#B45309"/>`;
        // the nail: grey iron with rust spots growing
        const nc = T.paint ? '#16A34A' : mixHex('#8D99A6', '#9A3412', clamp(r * 1.1, 0, 1));
        g += `<path d="M${x - 14} ${top + 6}h28v8h-10l-2 160l-2 12l-2 -12l-2 -160h-10z" fill="${nc}" stroke="#334155" stroke-width="1.5"/>`;
        if (!T.paint && r > 0.02) for (let k = 0; k < Math.round(r * 14); k++) g += `<circle cx="${x - 3 + ((k * 7) % 7)}" cy="${top + 30 + ((k * 37) % 150)}" r="${2 + (k % 3)}" fill="#C2410C" opacity=".85"/>`;
        if (!T.paint && r > 0.25 && T.water) g += `<path d="M${x - 20} ${bot - 24}h40" stroke="#C2410C" stroke-width="${Math.round(r * 8)}" opacity=".5"/>`;
        g += wrapText(x, 338, t(T.n), Math.max(10, Math.floor(gap / 8)), { size: 12, fill: '#0F172A' });
        g += pill(x, 76, fx(r * 100, 0) + ' %', { size: 12, bg: r > 0.3 ? 'rgba(194,65,12,.9)' : 'rgba(71,85,105,.8)' });
      });
      g += pill(320, 30, t(T2('Day ', 'दिन ')) + S.day, { size: 16, bg: 'rgba(30,58,138,.9)' });
      c.set('scene', g);
      c.sync('slider:days', S.day); c.out('slider:days', String(S.day));
      c.press('play', S.play);
      const word = (r) => t(r < 0.03 ? T2('none', 'बिल्कुल नहीं') : r < 0.3 ? T2('a little', 'थोड़ा') : r < 0.7 ? T2('a lot', 'काफ़ी') : T2('very rusty', 'बहुत ज़्यादा'));
      c.set('table', `<table class="${P}-tbl"><tr><th>${esc(t(T2('Tube', 'नली')))}</th><th>${esc(t(T2('Rust', 'ज़ंग')))}</th></tr>${S.list.map((id) => `<tr><td>${esc(t(TUBE[id].n))}</td><td>${esc(word(rustOf(id, S.day)))}</td></tr>`).join('')}</table>`);
      c.set('card', esc(t(S.day < 3 ? T2('Rust is a new, flaky substance. It forms when iron meets both air (oxygen) and water.', 'ज़ंग एक नया, भुरभुरा पदार्थ है। ये तब बनता है जब लोहा हवा (ऑक्सीजन) और पानी दोनों के संपर्क में आता है।') : T2('Only nails with both air and water rust. Salt makes it faster. Dry air, air-free water or a coat of paint stop it.', 'सिर्फ़ उन्हीं कीलों पर ज़ंग लगता है जिन्हें हवा और पानी दोनों मिलते हैं। नमक इसे तेज़ करता है। सूखी हवा, बिना हवा का पानी या पेंट की परत इसे रोकती है।'))));
    },
    act(c, key) {
      const S = c.st;
      if (key === 'play') { S.play = !S.play; S.acc = 0; if (S.play) { if (S.day >= 10) setDay(c, 0); c.emit('play'); c.say(T2('The days are passing…', 'दिन बीत रहे हैं…')); } }
      if (key === 'reset') { S.play = false; S.seen = {}; S.day = 0; c.emit('reset'); c.say(T2('New nails, day 0.', 'नई कीलें, दिन 0।')); }
    },
    input(c, key, v) { setDay(c, v); c.emit('moved'); },
    keys(cfg) { const list = cfg.tubes || TUBE_IDS; return { targets: ['slider:days', 'play', 'reset'], events: ['moved', 'play', 'reset', 'rusted', 'no-rust'].concat(list.map((x) => 'rusted:' + x), list.map((x) => 'no-rust:' + x)) }; },
  };
  function setDay(c, d) {
    const S = c.st; S.day = d;
    S.list.forEach((id) => {
      const r = rustOf(id, d);
      // events repeat on every change, so a guided step is met whenever the state holds, however far the slider jumped
      if (r > 0.3) { c.emit('rusted:' + id); c.emit('rusted'); if (!S.seen['r' + id]) { S.seen['r' + id] = 1; c.say(T2(`Day ${d}: the nail in "${TUBE[id].n.en}" is rusting.`, `दिन ${d}: "${TUBE[id].n.hi}" वाली कील पर ज़ंग लग रहा है।`)); } }
      if (d >= 7 && r < 0.05) { c.emit('no-rust:' + id); c.emit('no-rust'); if (!S.seen['n' + id]) { S.seen['n' + id] = 1; c.say(T2(`Day ${d}: still no rust in "${TUBE[id].n.en}".`, `दिन ${d}: "${TUBE[id].n.hi}" में अब भी ज़ंग नहीं।`)); } }
    });
  }

  // ---------------------------------------------------------------- uses (switch a non-metal off)
  const NM = {
    oxygen: { n: T2('Oxygen', 'ऑक्सीजन'), use: T2('We breathe it, and fuels need it to burn.', 'हम इसमें साँस लेते हैं, और ईंधन जलने के लिए इसकी ज़रूरत होती है।'), off: T2('No oxygen: people cannot breathe and the stove flame goes out.', 'ऑक्सीजन नहीं: लोग साँस नहीं ले पाते और चूल्हे की लौ बुझ जाती है।') },
    nitrogen: { n: T2('Nitrogen', 'नाइट्रोजन'), use: T2('Plants need it to grow; fertilisers supply it.', 'पौधों को बढ़ने के लिए इसकी ज़रूरत होती है; खाद इसे देती है।'), off: T2('No nitrogen: crops turn yellow and stay small.', 'नाइट्रोजन नहीं: फ़सल पीली पड़ जाती है और छोटी रह जाती है।') },
    carbon: { n: T2('Carbon', 'कार्बन'), use: T2('All living things and our food are built from carbon compounds.', 'सारे जीव और हमारा खाना कार्बन के यौगिकों से बने हैं।'), off: T2('No carbon: no food, no wood, no living things at all.', 'कार्बन नहीं: न खाना, न लकड़ी, न कोई जीव।') },
    chlorine: { n: T2('Chlorine', 'क्लोरीन'), use: T2('A little is added to water to kill germs.', 'पानी के कीटाणु मारने के लिए उसमें थोड़ी क्लोरीन मिलाई जाती है।'), off: T2('No chlorine: germs in the water tank can make people ill.', 'क्लोरीन नहीं: टंकी के पानी में कीटाणु लोगों को बीमार कर सकते हैं।') },
    iodine: { n: T2('Iodine', 'आयोडीन'), use: T2('Its solution keeps germs out of cuts. Iodised salt keeps us healthy.', 'इसका घोल घाव में कीटाणु नहीं आने देता। आयोडीन वाला नमक हमें स्वस्थ रखता है।'), off: T2('No iodine: a cut is harder to keep clean.', 'आयोडीन नहीं: घाव साफ़ रखना मुश्किल हो जाता है।') },
  };
  const NM_IDS = Object.keys(NM);
  function nmPanel(id, on, x, y) {
    const dim = on ? 1 : 0.35;
    let art = '';
    if (id === 'oxygen') art = `<circle cx="-24" cy="-12" r="12" fill="#FDBA74" opacity="${dim}"/><rect x="-34" y="0" width="20" height="30" rx="7" fill="#2563EB" opacity="${dim}"/><rect x="10" y="10" width="40" height="18" rx="3" fill="#475569"/>${on ? '<path d="M30 10c8 -10 6 -18 0 -26c-6 8 -8 16 0 26z" fill="#F97316"/><path d="M-10 -14q8 -4 14 0" stroke="#7DD3FC" stroke-width="3" fill="none"/>' : '<path d="M24 4q6 -8 2 -16" stroke="#94A3B8" stroke-width="3" fill="none"/>'}`;
    if (id === 'nitrogen') art = [0, 1, 2, 3].map((k) => `<path d="M${-36 + k * 24} 30v${on ? -40 : -18}" stroke="${on ? '#16A34A' : '#CA8A04'}" stroke-width="4"/><ellipse cx="${-30 + k * 24}" cy="${on ? -6 : 10}" rx="9" ry="5" fill="${on ? '#22C55E' : '#EAB308'}"/>`).join('');
    if (id === 'carbon') art = `<ellipse cx="0" cy="18" rx="44" ry="10" fill="#E5E7EB" opacity="${dim}"/><circle cx="0" cy="8" r="26" fill="#D97706" opacity="${on ? 1 : 0.08}"/><circle cx="-8" cy="2" r="3" fill="#92400E" opacity="${on ? 1 : 0}"/><circle cx="9" cy="12" r="3" fill="#92400E" opacity="${on ? 1 : 0}"/>${on ? '' : '<text x="0" y="16" font-size="26" text-anchor="middle" fill="#94A3B8">?</text>'}`;
    if (id === 'chlorine') art = `<rect x="-30" y="-24" width="60" height="54" rx="6" fill="#7DD3FC"/>${on ? '' : [0, 1, 2, 3, 4].map((k) => `<circle cx="${-18 + k * 9}" cy="${(k % 2 ? 0 : 14)}" r="4" fill="#65A30D"/><path d="M${-22 + k * 9} ${(k % 2 ? 0 : 14)}h8" stroke="#3F6212"/>`).join('')}`;
    if (id === 'iodine') art = `<rect x="-38" y="-8" width="60" height="26" rx="13" fill="#FDBA74"/><path d="M-20 4h24" stroke="#DC2626" stroke-width="4"/>${on ? '<rect x="28" y="-28" width="16" height="40" rx="4" fill="#7C2D12"/><path d="M-20 4h24" stroke="#92400E" stroke-width="6" opacity=".7"/>' : '<circle cx="-14" cy="-2" r="3" fill="#65A30D"/><circle cx="2" cy="10" r="3" fill="#65A30D"/>'}`;
    return `<g transform="translate(${x} ${y})"><rect x="-90" y="-70" width="180" height="140" rx="16" fill="${on ? '#FFFFFF' : '#F1F5F9'}" stroke="${on ? '#16A34A' : '#DC2626'}" stroke-width="3"/><g transform="translate(0 6)">${art}</g></g>`;
  }
  const usesMode = {
    init(cfg) { const list = cfg.nonmetals || NM_IDS; const on = {}; list.forEach((x) => { on[x] = true; }); return { list, on, last: null, live: T2('Switch a non-metal off and see what stops working.', 'कोई अधातु बंद करो और देखो क्या रुक जाता है।') }; },
    view(c) {
      const t = c.t;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('Everyday uses of non-metals', 'अधातुओं के रोज़ के उपयोग')))}"><rect width="640" height="400" fill="#F8FAFC"/><g data-d="scene"></g></svg>`;
      const side = `<p class="${P}-h">${esc(t(T2('Switch each non-metal off or on', 'हर अधातु को बंद या चालू करो')))}</p><div class="${P}-row">${c.st.list.map((id) => chip('nm:' + id, t(NM[id].n), true)).join('')}</div><div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, n = S.list.length;
      let g = '';
      S.list.forEach((id, i) => {
        const col = i % 3, row = Math.floor(i / 3), perRow = row === 0 ? Math.min(3, n) : n - 3;
        const x = 320 + (col - (perRow - 1) / 2) * 200, y = 100 + row * 190;
        g += nmPanel(id, S.on[id], x, y) + svgText(x, y + 92, t(NM[id].n) + (S.on[id] ? '' : ' ✗'), { size: 15, fill: S.on[id] ? '#166534' : '#B91C1C' });
      });
      c.set('scene', g);
      S.list.forEach((id) => c.press('nm:' + id, S.on[id]));
      const L2 = S.last && NM[S.last];
      c.set('card', L2 ? `<b>${esc(t(L2.n))}</b><br>${esc(t(S.on[S.last] ? L2.use : L2.off))}` : esc(t(T2('Non-metals are not shiny or strong like metals, but life depends on them.', 'अधातुएँ धातुओं की तरह चमकीली या मज़बूत नहीं होतीं, पर जीवन इन्हीं पर टिका है।'))));
    },
    act(c, key) {
      const S = c.st; if (!key.startsWith('nm:')) return;
      const id = key.slice(3); S.on[id] = !S.on[id]; S.last = id;
      c.emit((S.on[id] ? 'on:' : 'off:') + id);
      c.say(S.on[id] ? T2(NM[id].n.en + ' is back: ' + NM[id].use.en, NM[id].n.hi + ' वापस: ' + NM[id].use.hi) : NM[id].off);
      c.record(T2((S.on[id] ? 'Switched on ' : 'Switched off ') + NM[id].n.en, NM[id].n.hi + (S.on[id] ? ' चालू की' : ' बंद की')));
    },
    input() {},
    keys(cfg) { const list = cfg.nonmetals || NM_IDS; return { targets: list.map((x) => 'nm:' + x), events: list.map((x) => 'off:' + x).concat(list.map((x) => 'on:' + x)) }; },
  };

  const IMPL = { tests: testsMode, rust: rustMode, uses: usesMode };
  NCA_T.register({
    id: TID,
    css: BASE_CSS,
    validate(c) {
      if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
      const e = checkKeys(c, ['mode', 'samples', 'tubes', 'nonmetals']);
      if (!MODES.includes(c.mode)) { e.push('mode: one of ' + MODES.join(', ')); return e; }
      if (c.samples != null && c.mode !== 'tests') e.push('samples: only for the tests mode');
      if (c.tubes != null && c.mode !== 'rust') e.push('tubes: only for the rust mode');
      if (c.nonmetals != null && c.mode !== 'uses') e.push('nonmetals: only for the uses mode');
      e.push(...checkList(c, 'samples', SAM_IDS, 2, 8), ...checkList(c, 'tubes', TUBE_IDS, 2, 5), ...checkList(c, 'nonmetals', NM_IDS, 2, 5));
      return e;
    },
    keys(c) { const M = IMPL[c && c.mode]; return M ? M.keys(c) : { targets: [], events: [] }; },
    demo: { mode: 'tests', samples: ['iron', 'copper', 'sulphur', 'graphite', 'brass', 'salt'] },
    modes: MODES,
    mount(root, config, api) { return mountKit(root, config, api, IMPL); },
  });
})();
