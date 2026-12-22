// Template: Rachna, the Hindi reading-and-writing lab (Class 7 Hindi; fits any language book). Every interaction is
// one tap, so each guided step names one target; a trailing * lets the child try any card and learn from a wrong one.
// The template checks every answer itself; a lab only supplies the material:
//   map   : कहानी-नक्शा (story map). The events of a story sit shuffled in a list; tap the one that comes next and it
//           lands on the next stop of a winding road while a walker moves there. A card that is not next says so.
//   web   : शब्द-जाल (word web). A centre word with words around it; tap every word that belongs (same meaning, same
//           family, describes it ...). A right word is joined to the centre; a wrong one says why it does not fit.
//   parts : वाक्य के भाग. A sentence as word tiles; tap every word that plays the asked role (संज्ञा, सर्वनाम, विशेषण,
//           क्रिया, क्रियाविशेषण, योजक, मुहावरा, तुक, ध्वनि-शब्द, विराम चिह्न, उद्देश्य, विधेय). The meaning of each
//           role is built in; a found tile gets its label; the next sentence follows by itself.
//   sort  : one card at a time; tap the group it belongs to. A wrong group explains the card.
//   pairs : one line on the left is lit; tap its partner on the right (meaning, effect, speaker ...).
//   frame : लेखन-ढाँचा (writing frame). A page with the parts of a diary, letter, essay, story, speech or paragraph in
//           their real order; the lit part asks for its piece, so the child learns the shape of the writing.
// Config: { mode, ask?, events? (map), centre?, words? (web), role?, items? (parts), bins?, cards? (sort),
//           left?, right?, pairs? (pairs), kind?, pieces? (frame) }
// Targets: card:* | word:* | w:* | bin:* | right:* | piece:* (and each exact key) | reset
// Events: placed:<id> ordered | linked:<id> web-done | found:<id> all-found | sorted:<id> all-sorted |
//         matched:<id> all-matched | placed:<slot> complete | miss
(function () {
  'use strict';
  const P = 'ha', TID = 'rachna';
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

  // ================================================================= Rachna: Hindi reading and writing lab (Class 7)
  const MODES = ['map', 'web', 'parts', 'sort', 'pairs', 'frame'];
  const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/;
  const DEV = /[ऀ-ॿ]/;
  const COL = { ink: '#1C1B1A', saffron: '#E8702A', teal: '#0F766E', plum: '#6D28D9', blush: '#B42318', sky: '#0369A1', tG: '#E4F3EA', tY: '#FBF1D3', tP: '#EFE9FB', tR: '#FBE6E3', tB: '#E3EEF9', paper: '#FFFDF9', line: '#E7E1D6', mute: '#57534E' };
  const isBi = (x) => !!x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && x.en.trim() !== '' && x.hi.trim() !== '';
  const r1 = (v) => Math.round(v * 10) / 10;
  const hash = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  // a repeatable shuffle that never leaves the list in its first order
  function mix(list, seed) {
    const out = list.map((x, i) => ({ x, k: hash(i * 7.31 + (seed || 1) * 3.17) })).sort((a, b) => a.k - b.k).map((o) => o.x);
    if (out.length > 1 && out.every((x, i) => x === list[i])) out.push(out.shift());
    return out;
  }
  // emit an event at most once every `gap` seconds (state events re-fire while the state holds)
  function pulse(c, ev, gap) { const S = c.st; S._em = S._em || {}; if (S._em[ev] != null && S._t - S._em[ev] < (gap || 0.4)) return; S._em[ev] = S._t; c.emit(ev); }
  // split text into lines of about n characters (at spaces)
  function lines(s, n) {
    const out = [];
    String(s).split(/\s+/).filter(Boolean).forEach((w) => { const l = out[out.length - 1]; if (l != null && (l + ' ' + w).length <= n) out[out.length - 1] = l + ' ' + w; else out.push(w); });
    return out.length ? out : [''];
  }
  function txt(x, y, s, n, o) {
    o = o || {}; const size = o.size || 15, lh = o.lh || size + 4, ls = lines(s, n).slice(0, o.max || 4);
    const y0 = o.mid ? y - ((ls.length - 1) * lh) / 2 : y;
    return ls.map((l, i) => svgText(x, r1(y0 + i * lh), l, { size, w: o.w || 600, fill: o.fill || COL.ink, anchor: o.anchor || 'middle' })).join('');
  }
  const tag = (x, y, s, bg, o) => pill(x, y, s, Object.assign({ bg, size: 13 }, o || {}));
  const cut = (s, n) => (String(s).length > n ? String(s).slice(0, n - 1) + '…' : String(s));
  const shaking = (S, key) => S.shake && S.shake.key === key && S._t - S.shake.t < 0.5;
  const svgOpen = (c, label) => `<svg class="${P}-svg" viewBox="0 0 640 400" role="img" aria-label="${esc(c.t(label))}"><rect width="640" height="400" fill="${COL.paper}"/><g data-d="scene"></g><g data-d="fx"></g></svg>`;
  // a choice button: the Hindi always shows (it is the material); in English the meaning shows under it
  const pickBtn = (c, key, x, o) => { o = o || {}; const en = c.api.lang() === 'en'; return `<button type="button" class="${P}-pick${o.cls ? ' ' + o.cls : ''}" data-key="${esc(key)}"><span lang="hi">${esc(x.hi)}</span>${en && x.en ? `<small>${esc(x.en)}</small>` : ''}</button>`; };
  const resetRow = (c) => `<div class="${P}-row">${btn('reset', c.t(T2('Start again', 'फिर से करो')), { cls: 'alt', icon: ICON.reset })}</div>`;
  const head = (c, x) => `<p class="${P}-h">${esc(c.t(x))}</p>`;
  const biCheck = (e, w, x, max, needDev) => {
    if (!isBi(x)) { e.push(w + ': needs both en and hi text'); return; }
    if (needDev !== false && !DEV.test(x.hi)) e.push(w + ': the hi text must be written in Devanagari');
    if (max && x.hi.length > max) e.push(w + `: hi text too long (${x.hi.length} > ${max} characters)`);
    if (max && x.en.length > max * 2.2) e.push(w + ': en text too long');
  };
  const optBi = (e, w, x, max) => { if (x != null) biCheck(e, w, x, max); };
  const idList = (e, w, arr, min, max) => {
    const ids = new Set();
    if (!Array.isArray(arr) || arr.length < min || arr.length > max) { e.push(`${w}: an array of ${min} to ${max}`); return null; }
    arr.forEach((x, i) => {
      if (!x || typeof x !== 'object') { e.push(`${w}[${i}]: an object`); return; }
      if (typeof x.id !== 'string' || !ID.test(x.id)) e.push(`${w}[${i}]: id must be letters, digits, - or _`);
      else if (ids.has(x.id)) e.push(`${w}[${i}]: duplicate id ${x.id}`); else ids.add(x.id);
    });
    return ids;
  };
  const onlyKeys = (e, w, x, ok) => { if (x && typeof x === 'object') Object.keys(x).forEach((k) => { if (!ok.includes(k)) e.push(`${w}: unknown key ${k}`); }); };

  // ================================================================= map: कहानी-नक्शा
  function mapStops(n) {
    const k = Math.ceil(n / 2), m = n - k, pts = [];
    for (let i = 0; i < k; i++) pts.push([k === 1 ? 320 : 80 + (i * 480) / (k - 1), 150]);
    for (let j = 0; j < m; j++) pts.push([m === 1 ? 320 : 560 - (j * 480) / (m - 1), 282]);
    return { pts, k, w: Math.min(150, k > 1 ? 480 / (k - 1) - 10 : 200) };
  }
  const mapMode = {
    init(cfg) { return { placed: [], list: mix(cfg.events.map((e) => e.id), cfg.events.length), miss: 0, mk: [24, 150], live: T2('Tap the event that happens first in the story.', 'कहानी में सबसे पहले जो हुआ, उस पर टैप करो।') }; },
    view(c) {
      const t = c.t;
      const side = head(c, c.cfg.ask || T2('What happens next?', 'आगे क्या हुआ?')) + `<div class="${P}-picks" data-d="picks"></div><div class="${P}-card" data-d="card"></div>` + resetRow(c);
      return { scene: svgOpen(c, T2('A story map: a winding road with one stop for each event of the story', 'कहानी-नक्शा: घुमावदार रास्ता, कहानी की हर घटना के लिए एक पड़ाव')), side };
    },
    refresh(c) {
      const S = c.st, ev = c.cfg.events, n = ev.length, { pts, k, w } = mapStops(n), byId = {};
      ev.forEach((e) => { byId[e.id] = e; });
      const right = 612, left = 26;
      let road = `M${left} 150`;
      for (let i = 0; i < k; i++) road += ` L${r1(pts[i][0])} 150`;
      if (n > k) { road += ` L${right - 36} 150 Q${right} 150 ${right} 216 Q${right} 282 ${right - 36} 282`; for (let i = k; i < n; i++) road += ` L${r1(pts[i][0])} 282`; road += ` L${left} 282`; } else road += ` L${right} 150`;
      let g = `<path d="${road}" fill="none" stroke="${COL.line}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><path d="${road}" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-dasharray="9 9"/>`;
      g += tag(78, 30, c.t(T2('Story map', 'कहानी-नक्शा')), COL.plum);
      g += svgText(604, 30, `${S.placed.length} / ${n}`, { size: 15, fill: COL.mute, anchor: 'end' });
      pts.forEach((p, i) => {
        const id = S.placed[i], top = i < k, isNext = i === S.placed.length;
        if (id) {
          const e = byId[id], cy = top ? 52 : 302, h = 72, last = i === S.placed.length - 1;
          g += `<g class="${last ? P + '-pop' : ''}" style="transform-origin:${r1(p[0])}px ${p[1]}px"><line x1="${r1(p[0])}" y1="${top ? cy + h : p[1] + 14}" x2="${r1(p[0])}" y2="${top ? p[1] - 14 : cy}" stroke="${COL.teal}" stroke-width="2"/>`;
          g += `<rect x="${r1(p[0] - w / 2)}" y="${cy}" width="${r1(w)}" height="${h}" rx="12" fill="#FFFFFF" stroke="${COL.teal}" stroke-width="2"/>`;
          g += txt(p[0], cy + h / 2 + 5, e.text.hi, Math.max(10, Math.floor(w / 8.6)), { size: 14, mid: true, max: 3, lh: 18 }) + '</g>';
        }
        g += `<circle cx="${r1(p[0])}" cy="${p[1]}" r="15" fill="${id ? COL.teal : '#FFFFFF'}" stroke="${id ? COL.teal : isNext ? COL.saffron : COL.line}" stroke-width="3"${isNext ? ` class="${P}-glow"` : ''}/>`;
        g += svgText(p[0], p[1] + 5, String(i + 1), { size: 14, fill: id ? '#FFFFFF' : COL.mute });
      });
      if (S.placed.length === n) g += tag(320, 222, c.t(T2('The whole story, in order', 'पूरी कहानी, सही क्रम में')), COL.teal, { size: 15 });
      c.set('scene', g);
      const m = S.mk;
      c.set('fx', `<g transform="translate(${r1(m[0])} ${r1(m[1])})" aria-hidden="true"><circle r="11" fill="${COL.saffron}" stroke="#FFFFFF" stroke-width="3"/><circle cx="-3.5" cy="-2" r="1.6" fill="${COL.ink}"/><circle cx="3.5" cy="-2" r="1.6" fill="${COL.ink}"/><path d="M-4 3 Q0 6.5 4 3" fill="none" stroke="${COL.ink}" stroke-width="1.6" stroke-linecap="round"/></g>`);
      c.set('picks', S.list.filter((id) => !S.placed.includes(id)).map((id) => pickBtn(c, 'card:' + id, byId[id].text, { cls: shaking(S, id) ? P + '-shake' : '' })).join('') || `<p class="${P}-done">${esc(c.t(T2('All the events are on the map.', 'सारी घटनाएँ नक्शे पर आ गईं।')))}</p>`);
      const lastId = S.placed[S.placed.length - 1], le = lastId && byId[lastId];
      c.set('card', le ? `<b>${S.placed.length}. ${esc(le.text.hi)}</b>${c.api.lang() === 'en' ? `<br><span class="${P}-en">${esc(le.text.en)}</span>` : ''}${le.why ? `<br>${esc(c.t(le.why))}` : ''}` : esc(c.t(T2('A story map shows the events in the order they happen: start, middle and end.', 'कहानी-नक्शा घटनाओं को उसी क्रम में दिखाता है जिसमें वे होती हैं: शुरुआत, बीच और अंत।'))));
    },
    act(c, key) {
      const S = c.st, ev = c.cfg.events;
      if (key === 'reset') { Object.assign(S, mapMode.init(c.cfg)); c.say(S.live); return; }
      if (!key.startsWith('card:')) return;
      const id = key.slice(5), next = ev[S.placed.length];
      if (!next || S.placed.includes(id)) return;
      const e = ev.find((x) => x.id === id);
      if (id === next.id) {
        S.placed.push(id); c.emit('placed:' + id);
        c.record(T2('Placed: ' + e.text.en, 'रखा: ' + e.text.hi));
        if (S.placed.length === ev.length) { c.emit('ordered'); c.say(T2('Well done! Now read the map from stop 1 to the end: that is the story in order.', 'शाबाश! अब नक्शे को पड़ाव 1 से आख़िर तक पढ़ो: यही कहानी का सही क्रम है।')); }
        else c.say(T2(`Right, that is stop ${S.placed.length}. What happens after it?`, `सही, यह पड़ाव ${S.placed.length} है। इसके बाद क्या हुआ?`));
      } else {
        S.miss++; S.shake = { key: id, t: S._t }; c.emit('miss');
        c.say(T2('Not yet. This happens later in the story. What happens just after the last stop?', 'अभी नहीं। यह कहानी में बाद में आता है। पिछले पड़ाव के ठीक बाद क्या हुआ?'));
      }
    },
    tick(c, dt) {
      const S = c.st, { pts } = mapStops(c.cfg.events.length), i = S.placed.length - 1;
      const to = i < 0 ? [24, 150] : pts[i], m = S.mk, f = c.reduced() ? 1 : Math.min(1, dt * 4);
      S.mk = [m[0] + (to[0] - m[0]) * f, m[1] + (to[1] - m[1]) * f];
      if (S.placed.length === c.cfg.events.length) pulse(c, 'ordered', 0.5);
    },
    input() {},
    keys(cfg) { const ids = (cfg.events || []).map((e) => e.id); return { targets: ['card:*', 'reset'].concat(ids.map((x) => 'card:' + x)), events: ['ordered', 'miss', 'placed:*'].concat(ids.map((x) => 'placed:' + x)) }; },
    validate(cfg, e) {
      const ids = idList(e, 'events', cfg.events, 4, 8);
      if (ids) cfg.events.forEach((x, i) => { onlyKeys(e, `events[${i}]`, x, ['id', 'text', 'why']); biCheck(e, `events[${i}].text`, x.text, 50); optBi(e, `events[${i}].why`, x.why, 160); });
    },
    allowedKeys: ['events', 'ask'],
  };

  // ================================================================= web: शब्द-जाल
  function webPos(n, i) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [320 + 236 * Math.cos(a), 206 + 140 * Math.sin(a)]; }
  const webMode = {
    init() { return { linked: [], missed: [], last: null, live: T2('Tap every word that belongs with the word in the middle.', 'बीच वाले शब्द से जुड़ने वाले हर शब्द पर टैप करो।') }; },
    view(c) {
      const side = head(c, c.cfg.ask || T2('Which words belong here?', 'कौन-से शब्द यहाँ जुड़ेंगे?')) + meter('web', c.t(T2('Words joined', 'जुड़े शब्द'))) + `<div class="${P}-card" data-d="card"></div>` + resetRow(c);
      return { scene: svgOpen(c, T2('A word web: one word in the middle and words around it', 'शब्द-जाल: बीच में एक शब्द, चारों ओर शब्द')), side };
    },
    refresh(c) {
      const S = c.st, W = c.cfg.words, n = W.length, en = c.api.lang() === 'en', good = W.filter((x) => x.ok).length;
      let lines2 = '', nodes = '';
      W.forEach((x, i) => {
        const [px, py] = webPos(n, i), on = S.linked.includes(x.id), bad = S.missed.includes(x.id), wdt = Math.max(84, x.w.hi.length * 11 + 30), h = en ? 50 : 40;
        if (on) lines2 += `<line x1="320" y1="206" x2="${r1(px)}" y2="${r1(py)}" stroke="${COL.teal}" stroke-width="3"${x.id === S.last ? ` class="${P}-draw" pathLength="1"` : ''}/>`;
        else lines2 += `<line x1="320" y1="206" x2="${r1(px)}" y2="${r1(py)}" stroke="${COL.line}" stroke-width="1.5" stroke-dasharray="4 6"/>`;
        const inner = `<rect x="${r1(px - wdt / 2)}" y="${r1(py - h / 2)}" width="${r1(wdt)}" height="${h}" rx="${h / 2}" fill="${on ? COL.tG : bad ? COL.tR : '#FFFFFF'}" stroke="${on ? COL.teal : bad ? COL.blush : COL.line}" stroke-width="2.5"${bad ? ' stroke-dasharray="6 4"' : ''}/>` +
          svgText(px, py + (en ? -1 : 6), x.w.hi, { size: 17, fill: bad ? COL.blush : COL.ink }) + (en ? svgText(px, py + 16, cut(x.w.en, 16), { size: 13, w: 500, fill: COL.mute }) : '') + (on ? svgText(px + wdt / 2 - 12, py - h / 2 + 4, '✓', { size: 15, fill: COL.teal }) : '');
        nodes += hit('word:' + x.id, x.w.hi, `<g class="${shaking(S, x.id) ? P + '-shake' : ''}">${inner}</g>`);
      });
      const cw = c.cfg.centre;
      let g = lines2 + nodes + `<circle cx="320" cy="206" r="60" fill="${COL.tY}" stroke="${COL.saffron}" stroke-width="3"/>` + svgText(320, en ? 208 : 214, cw.hi, { size: 22, fill: COL.ink, w: 800 }) + (en ? svgText(320, 230, cut(cw.en, 14), { size: 13, w: 500, fill: COL.mute }) : '');
      g += tag(70, 26, c.t(T2('Word web', 'शब्द-जाल')), COL.plum);
      if (S.linked.length === good) g += tag(320, 392, c.t(T2('The web is complete', 'शब्द-जाल पूरा हुआ')), COL.teal, { size: 14 });
      c.set('scene', g);
      c.meter('web', S.linked.length / good, `${S.linked.length} / ${good}`);
      const lx = S.last && W.find((x) => x.id === S.last);
      c.set('card', lx ? `<b>${esc(lx.w.hi)}</b>${en ? ` <span class="${P}-en">(${esc(lx.w.en)})</span>` : ''}<br>${esc(c.t(lx.why))}` : esc(c.t(c.cfg.tip || T2('Read each word aloud and think: does it go with the word in the middle?', 'हर शब्द ज़ोर से पढ़ो और सोचो: क्या यह बीच वाले शब्द से जुड़ता है?'))));
    },
    act(c, key) {
      const S = c.st, W = c.cfg.words;
      if (key === 'reset') { Object.assign(S, webMode.init(c.cfg)); c.say(S.live); return; }
      if (!key.startsWith('word:')) return;
      const x = W.find((w) => w.id === key.slice(5)); if (!x) return;
      S.last = x.id;
      if (x.ok) {
        if (!S.linked.includes(x.id)) { S.linked.push(x.id); c.record(T2('Joined ' + x.w.en, 'जोड़ा: ' + x.w.hi)); }
        c.emit('linked:' + x.id);
        const good = W.filter((w) => w.ok).length;
        if (S.linked.length === good) { c.emit('web-done'); c.say(T2('Every word that belongs is joined. Read the web aloud.', 'जुड़ने वाले सारे शब्द जुड़ गए। अब शब्द-जाल ज़ोर से पढ़ो।')); }
        else c.say(T2(`Yes, it belongs. ${good - S.linked.length} more to find.`, `हाँ, यह जुड़ता है। ${good - S.linked.length} और ढूँढो।`));
      } else {
        if (!S.missed.includes(x.id)) S.missed.push(x.id);
        S.shake = { key: x.id, t: S._t }; c.emit('miss');
        c.say(T2('This one does not belong. Read why on the card.', 'यह शब्द नहीं जुड़ता। कार्ड पर कारण पढ़ो।'));
      }
    },
    tick(c) { const W = c.cfg.words; if (c.st.linked.length === W.filter((w) => w.ok).length) pulse(c, 'web-done', 0.5); },
    input() {},
    keys(cfg) { const ids = (cfg.words || []).map((e) => e.id); return { targets: ['word:*', 'reset'].concat(ids.map((x) => 'word:' + x)), events: ['web-done', 'miss', 'linked:*'].concat((cfg.words || []).filter((w) => w.ok).map((x) => 'linked:' + x.id)) }; },
    validate(cfg, e) {
      biCheck(e, 'centre', cfg.centre, 10);
      optBi(e, 'tip', cfg.tip, 160);
      const ids = idList(e, 'words', cfg.words, 4, 10);
      if (ids) {
        cfg.words.forEach((x, i) => { onlyKeys(e, `words[${i}]`, x, ['id', 'w', 'ok', 'why']); biCheck(e, `words[${i}].w`, x.w, 12); if (typeof x.ok !== 'boolean') e.push(`words[${i}].ok: true or false`); biCheck(e, `words[${i}].why`, x.why, 160); });
        const g = cfg.words.filter((x) => x.ok).length;
        if (g < 2 || g === cfg.words.length) e.push('words: at least 2 that belong (ok: true) and at least 1 that does not');
      }
    },
    allowedKeys: ['centre', 'words', 'ask', 'tip'],
  };

  // ================================================================= parts: वाक्य के भाग
  const ROLES = {
    sangya: { n: T2('Noun', 'संज्ञा'), col: COL.teal, tint: COL.tG, d: T2('A noun names a person, place, thing or feeling: Riya, river, joy.', 'संज्ञा किसी व्यक्ति, जगह, चीज़ या भाव का नाम है: रिया, नदी, ख़ुशी।') },
    sarvanam: { n: T2('Pronoun', 'सर्वनाम'), col: COL.plum, tint: COL.tP, d: T2('A pronoun stands in place of a noun: I, you, he, she, it, we, they.', 'सर्वनाम संज्ञा की जगह आता है: मैं, तुम, वह, हम, वे, यह।') },
    visheshan: { n: T2('Adjective', 'विशेषण'), col: COL.saffron, tint: COL.tY, d: T2('An adjective tells what a noun is like: which, how many, what kind.', 'विशेषण संज्ञा या सर्वनाम की ख़ूबी बताता है: कैसा, कितना, कौन-सा।') },
    kriya: { n: T2('Verb', 'क्रिया'), col: COL.sky, tint: COL.tB, d: T2('A verb tells what is done or what happens: runs, sings, fell.', 'क्रिया से पता चलता है कि कोई काम किया गया या हुआ: दौड़ता है, गाती है, गिरा।') },
    kriyavisheshan: { n: T2('Adverb', 'क्रियाविशेषण'), col: COL.blush, tint: COL.tR, d: T2('An adverb tells how, when, where or how much an action happens: slowly, today, here.', 'क्रियाविशेषण बताता है कि काम कैसे, कब, कहाँ या कितना हुआ: धीरे-धीरे, आज, यहाँ।') },
    yojak: { n: T2('Joining word', 'योजक'), col: COL.sky, tint: COL.tB, d: T2('A joining word links two words or two sentences: and, but, because, or.', 'योजक (समुच्चयबोधक) शब्द दो शब्दों या दो वाक्यों को जोड़ता है: और, पर, लेकिन, क्योंकि, या।') },
    muhavara: { n: T2('Idiom', 'मुहावरा'), col: COL.plum, tint: COL.tP, d: T2('An idiom is a group of words with a special meaning, not the meaning of each word.', 'मुहावरा ऐसा शब्द-समूह है जिसका ख़ास अर्थ होता है, हर शब्द का अलग अर्थ नहीं।') },
    tuk: { n: T2('Rhyming words', 'तुक'), col: COL.saffron, tint: COL.tY, d: T2('Rhyming words end with the same sound, like gaata and lutaata.', 'तुक वाले शब्दों की आख़िरी ध्वनि मिलती है, जैसे गाता और लुटाता।') },
    dhwani: { n: T2('Sound words', 'ध्वनि-शब्द'), col: COL.sky, tint: COL.tB, d: T2('Sound words copy a sound: tap-tap of rain, the rumble of clouds.', 'ध्वनि-शब्द किसी आवाज़ की नक़ल करते हैं: बारिश की टप-टप, बादलों की गड़गड़।') },
    viram: { n: T2('Punctuation', 'विराम चिह्न'), col: COL.ink, tint: COL.tY, d: T2('Punctuation marks show where to pause or what kind of sentence it is: । , ? !', 'विराम चिह्न बताते हैं कि कहाँ रुकना है और वाक्य कैसा है: पूर्ण विराम (।), अल्प विराम (,), प्रश्नवाचक (?), विस्मयादिबोधक (!)।') },
    uddeshya: { n: T2('Subject', 'उद्देश्य'), col: COL.teal, tint: COL.tG, d: T2('The subject is who or what the sentence is about.', 'उद्देश्य: वाक्य में जिसके बारे में बात हो रही है।') },
    vidheya: { n: T2('Predicate', 'विधेय'), col: COL.sky, tint: COL.tB, d: T2('The predicate is what the sentence says about the subject.', 'विधेय: उद्देश्य के बारे में वाक्य जो कहता है।') },
  };
  const ROLE_IDS = Object.keys(ROLES);
  function tileLayout(words) {
    const out = []; let x = 30, y = 116;
    words.forEach((w) => {
      const wd = Math.max(44, w.length * 13.5 + 26);
      if (x + wd > 612) { x = 30; y += 80; }
      out.push({ x, y, w: wd }); x += wd + 12;
    });
    // centre each row
    const rows = {}; out.forEach((t) => { (rows[t.y] = rows[t.y] || []).push(t); });
    Object.values(rows).forEach((r) => { const end = r[r.length - 1].x + r[r.length - 1].w, sh = (612 - end - 2) / 2; r.forEach((t) => { t.x += sh; }); });
    return out;
  }
  const partsMode = {
    init() { return { i: 0, found: [], missed: [], solvedAt: null, note: null, live: T2('Tap the words that do the job named at the top.', 'ऊपर लिखा काम करने वाले शब्दों पर टैप करो।') }; },
    view(c) {
      const side = head(c, c.cfg.ask || T2('Find the words', 'शब्द ढूँढो')) + `<div class="${P}-card" data-d="role"></div>` + meter('found', c.t(T2('Found in this sentence', 'इस वाक्य में मिले'))) + `<div class="${P}-card" data-d="card"></div>` + resetRow(c);
      return { scene: svgOpen(c, T2('A sentence as word tiles to tap', 'टैप करने के लिए शब्द-टाइलों में बँटा वाक्य')), side };
    },
    refresh(c) {
      const S = c.st, items = c.cfg.items, it = items[Math.min(S.i, items.length - 1)], role = ROLES[it.role || c.cfg.role], en = c.api.lang() === 'en';
      const lay = tileLayout(it.words), all = S.i >= items.length;
      let g = tag(150, 40, c.t(T2('Find: ', 'ढूँढो: ')) + role.n.hi + (en ? ' (' + role.n.en + ')' : ''), role.col, { size: 15 });
      g += svgText(610, 44, c.t(T2(`Sentence ${Math.min(S.i + 1, items.length)} of ${items.length}`, `वाक्य ${Math.min(S.i + 1, items.length)} / ${items.length}`)), { size: 14, fill: COL.mute, anchor: 'end' });
      it.words.forEach((w, j) => {
        const L2 = lay[j], on = S.found.includes(j) || all, bad = S.missed.includes(j);
        const r = `<rect x="${r1(L2.x)}" y="${L2.y}" width="${r1(L2.w)}" height="48" rx="12" fill="${on ? role.tint : bad ? COL.tR : '#FFFFFF'}" stroke="${on ? role.col : bad ? COL.blush : COL.line}" stroke-width="${on ? 3 : 2}"${bad ? ' stroke-dasharray="6 4"' : ''}/>` + svgText(L2.x + L2.w / 2, L2.y + 32, w, { size: 21, w: 600, fill: COL.ink });
        const lab = on ? tag(L2.x + L2.w / 2, L2.y - 6, role.n.hi, role.col) : '';
        g += hit('w:' + j, w, `<g class="${shaking(S, 'w' + j) ? P + '-shake' : ''}${on && S.found[S.found.length - 1] === j ? ' ' + P + '-pop' : ''}" style="transform-origin:${r1(L2.x + L2.w / 2)}px ${L2.y + 24}px">${r}</g>`) + lab;
      });
      const yb = lay.length ? lay[lay.length - 1].y + 84 : 200;
      if (en && it.en) g += txt(320, yb, it.en, 70, { size: 14, w: 500, fill: COL.mute, max: 2 });
      if (S.solvedAt != null || all) g += tag(320, 386, c.t(all ? T2('All sentences done!', 'सारे वाक्य पूरे!') : T2('All found! Next one soon…', 'सब मिल गए! अगला वाक्य आ रहा है…')), COL.teal, { size: 14 });
      c.set('scene', g);
      c.set('role', `<b>${esc(role.n.hi)}</b>${en ? ` (${esc(role.n.en)})` : ''}: ${esc(c.t(role.d))}`);
      c.meter('found', (all ? it.hits.length : S.found.length) / it.hits.length, `${all ? it.hits.length : S.found.length} / ${it.hits.length}`);
      c.set('card', S.note ? esc(c.t(S.note)) : esc(c.t(T2('Read the whole sentence first. Then tap the words one by one.', 'पहले पूरा वाक्य पढ़ो। फिर एक-एक करके शब्दों पर टैप करो।'))));
    },
    act(c, key) {
      const S = c.st, items = c.cfg.items;
      if (key === 'reset') { Object.assign(S, partsMode.init(c.cfg)); c.say(S.live); return; }
      if (!key.startsWith('w:') || S.i >= items.length || S.solvedAt != null) return;
      const it = items[S.i], j = +key.slice(2), role = ROLES[it.role || c.cfg.role];
      if (!(j >= 0 && j < it.words.length)) return;
      if (it.hits.includes(j)) {
        if (!S.found.includes(j)) S.found.push(j);
        S.note = (it.notes && it.notes[String(j)]) || T2(`"${it.words[j]}" is a ${role.n.en.toLowerCase()} here.`, `"${it.words[j]}" यहाँ ${role.n.hi} है।`);
        c.record(T2('Found ' + it.words[j], 'मिला: ' + it.words[j]));
        if (S.found.length === it.hits.length) {
          S.solvedAt = S._t; c.emit('found:' + it.id);
          if (it.why) S.note = it.why;
          if (S.i === items.length - 1) c.emit('all-found');
          c.say(T2('You found them all in this sentence.', 'इस वाक्य में तुमने सब ढूँढ लिए।'));
        } else c.say(T2(`Yes! ${it.hits.length - S.found.length} more in this sentence.`, `हाँ! इस वाक्य में ${it.hits.length - S.found.length} और।`));
      } else {
        if (!S.missed.includes(j)) S.missed.push(j);
        S.shake = { key: 'w' + j, t: S._t }; c.emit('miss');
        S.note = (it.notes && it.notes[String(j)]) || T2(`"${it.words[j]}" is not a ${role.n.en.toLowerCase()} here. Look at the meaning on top again.`, `"${it.words[j]}" यहाँ ${role.n.hi} नहीं है। ऊपर लिखा अर्थ फिर से पढ़ो।`);
        c.say(T2('Not this one. Read the card.', 'यह नहीं। कार्ड पढ़ो।'));
      }
    },
    tick(c) {
      const S = c.st, items = c.cfg.items;
      if (S.solvedAt != null) {
        if (S.i < items.length) pulse(c, 'found:' + items[S.i].id, 0.5);
        if (S.i === items.length - 1) pulse(c, 'all-found', 0.5);
        if (S._t - S.solvedAt > 2.2) {
          if (S.i < items.length - 1) { S.i++; S.found = []; S.missed = []; S.solvedAt = null; S.note = null; c.say(T2('A new sentence. Find the words again.', 'नया वाक्य। फिर से शब्द ढूँढो।')); }
          else { S.i = items.length; S.solvedAt = null; }
        }
      } else if (S.i >= items.length) pulse(c, 'all-found', 0.5);
    },
    input() {},
    keys(cfg) {
      const n = Math.max(1, ...(cfg.items || []).map((x) => (x.words || []).length));
      const t = ['w:*', 'reset']; for (let j = 0; j < n; j++) t.push('w:' + j);
      return { targets: t, events: ['all-found', 'miss'].concat((cfg.items || []).map((x) => 'found:' + x.id)) };
    },
    validate(cfg, e) {
      if (cfg.role != null && !ROLE_IDS.includes(cfg.role)) e.push('role: one of ' + ROLE_IDS.join(', '));
      const ids = idList(e, 'items', cfg.items, 1, 6);
      if (ids) cfg.items.forEach((x, i) => {
        const w = `items[${i}]`;
        onlyKeys(e, w, x, ['id', 'words', 'hits', 'role', 'en', 'notes', 'why']);
        if (!(x.role || cfg.role) || !ROLE_IDS.includes(x.role || cfg.role)) e.push(w + ': role (here or at the top) must be one of ' + ROLE_IDS.join(', '));
        if (!Array.isArray(x.words) || x.words.length < 2 || x.words.length > 14 || x.words.some((s) => typeof s !== 'string' || !s.trim() || s.length > 18)) { e.push(w + '.words: 2 to 14 non-empty tokens of up to 18 characters'); return; }
        if (x.words.some((s) => !DEV.test(s) && !/^[।,?!;:-]+$/.test(s))) e.push(w + '.words: every token is Devanagari or a punctuation mark');
        const rows = new Set(tileLayout(x.words).map((t) => t.y)); if (rows.size > 3) e.push(w + '.words: too long for three rows of tiles');
        if (!Array.isArray(x.hits) || !x.hits.length || x.hits.some((h) => !Number.isInteger(h) || h < 0 || h >= x.words.length) || new Set(x.hits).size !== x.hits.length) e.push(w + '.hits: indices of words, each once');
        else if (x.hits.length === x.words.length) e.push(w + '.hits: leave some words that are not hits');
        if (x.en != null && (typeof x.en !== 'string' || x.en.length > 140)) e.push(w + '.en: an English gloss of up to 140 characters');
        if (x.notes != null) { if (typeof x.notes !== 'object') e.push(w + '.notes: an object { index: {en,hi} }'); else Object.keys(x.notes).forEach((k) => { if (!(+k >= 0 && +k < x.words.length)) e.push(w + '.notes: unknown index ' + k); biCheck(e, w + '.notes.' + k, x.notes[k], 160); }); }
        optBi(e, w + '.why', x.why, 160);
      });
    },
    allowedKeys: ['role', 'items', 'ask'],
  };

  // ================================================================= sort: one card, tap its group
  const BIN_COL = [[COL.teal, COL.tG], [COL.saffron, COL.tY], [COL.plum, COL.tP]];
  const sortMode = {
    init(cfg) { return { list: mix(cfg.cards.map((x) => x.id), cfg.cards.length + 3), done: {}, last: null, wrongBin: null, live: T2('Read the card, then tap the group it belongs to.', 'कार्ड पढ़ो, फिर उस समूह पर टैप करो जिसमें यह आता है।') }; },
    view(c) {
      const side = head(c, c.cfg.ask || T2('Which group does this card belong to?', 'यह कार्ड किस समूह में जाएगा?')) + meter('sorted', c.t(T2('Cards sorted', 'छँटे कार्ड'))) + `<div class="${P}-card" data-d="card"></div>` + resetRow(c);
      return { scene: svgOpen(c, T2('One card at the top and groups to sort it into below', 'ऊपर एक कार्ड, नीचे समूह जिनमें उसे छाँटना है')), side };
    },
    cur(S) { return S.list.find((id) => !S.done[id]); },
    refresh(c) {
      const S = c.st, cards = c.cfg.cards, bins = c.cfg.bins, byId = {}, en = c.api.lang() === 'en';
      cards.forEach((x) => { byId[x.id] = x; });
      const curId = sortMode.cur(S), cur = curId && byId[curId], nb = bins.length, bw = (608 - (nb - 1) * 16) / nb;
      let g = '';
      if (cur) {
        g += `<g class="${S.last !== curId && S.wrongBin == null ? '' : ''}"><rect x="110" y="34" width="420" height="${en ? 116 : 100}" rx="16" fill="#FFFFFF" stroke="${COL.saffron}" stroke-width="3"/>`;
        g += txt(320, en ? 78 : 86, cur.text.hi, 34, { size: 19, mid: true, max: 3, lh: 24, w: 700 });
        if (en) g += txt(320, 134, cur.text.en, 58, { size: 13, w: 500, fill: COL.mute, max: 1 });
        g += '</g>' + `<path d="M320 ${en ? 154 : 138} L320 182" stroke="${COL.saffron}" stroke-width="3" stroke-dasharray="6 6" class="${P}-dash"/><path d="M312 174 L320 186 L328 174" fill="none" stroke="${COL.saffron}" stroke-width="3" stroke-linecap="round"/>`;
      } else g += `<rect x="110" y="40" width="420" height="96" rx="16" fill="${COL.tG}" stroke="${COL.teal}" stroke-width="3"/>` + svgText(320, 96, c.t(T2('All cards sorted ✓', 'सारे कार्ड छँट गए ✓')), { size: 20, fill: COL.teal });
      bins.forEach((b, i) => {
        const x = 16 + i * (bw + 16), [col, tint] = BIN_COL[i], inBin = S.list.filter((id) => S.done[id] && byId[id].bin === b.id);
        let inner = `<rect x="${r1(x)}" y="196" width="${r1(bw)}" height="192" rx="16" fill="${tint}" stroke="${col}" stroke-width="${S.wrongBin === b.id && shaking(S, 'bin' + b.id) ? 4 : 2.5}"/>` +
          `<rect x="${r1(x)}" y="196" width="${r1(bw)}" height="40" rx="16" fill="${col}"/><rect x="${r1(x)}" y="220" width="${r1(bw)}" height="16" fill="${col}"/>` + svgText(x + bw / 2, 223, cut(b.label.hi, Math.floor(bw / 10)), { size: 16, fill: '#FFFFFF' });
        if (en) inner += svgText(x + bw / 2, 254, cut(b.label.en, Math.floor(bw / 7.5)), { size: 13, w: 500, fill: COL.mute });
        inBin.slice(-5).forEach((id, k) => {
          const y = (en ? 266 : 250) + k * 24;
          inner += `<g class="${id === S.last ? P + '-pop' : ''}" style="transform-origin:${r1(x + bw / 2)}px ${y + 8}px"><rect x="${r1(x + 10)}" y="${y - 8}" width="${r1(bw - 20)}" height="21" rx="10" fill="#FFFFFF" stroke="${col}" stroke-width="1.5"/>` + svgText(x + bw / 2, y + 7, cut(byId[id].text.hi, Math.floor((bw - 30) / 7.6)), { size: 13, w: 600 }) + '</g>';
        });
        if (inBin.length > 5) inner += svgText(x + bw / 2, 384, '+' + (inBin.length - 5), { size: 13, fill: COL.mute });
        g += hit('bin:' + b.id, b.label.hi, `<g class="${S.wrongBin === b.id && shaking(S, 'bin' + b.id) ? P + '-shake' : ''}">${inner}</g>`);
      });
      g += tag(56, 20, c.t(T2('Sort', 'छाँटो')), COL.plum);
      c.set('scene', g);
      const nDone = Object.keys(S.done).length;
      c.meter('sorted', nDone / cards.length, `${nDone} / ${cards.length}`);
      const lx = S.last && byId[S.last];
      c.set('card', lx ? `<b>${esc(lx.text.hi)}</b>${en ? ` <span class="${P}-en">(${esc(lx.text.en)})</span>` : ''}<br>${esc(c.t(lx.why))}` : esc(c.t(T2('Think about what the card says before you tap a group.', 'समूह पर टैप करने से पहले सोचो कि कार्ड क्या कहता है।'))));
    },
    act(c, key) {
      const S = c.st, cards = c.cfg.cards;
      if (key === 'reset') { Object.assign(S, sortMode.init(c.cfg)); c.say(S.live); return; }
      if (!key.startsWith('bin:')) return;
      const id = sortMode.cur(S); if (!id) return;
      const card = cards.find((x) => x.id === id), bin = key.slice(4);
      if (card.bin === bin) {
        S.done[id] = 1; S.last = id; S.wrongBin = null; c.emit('sorted:' + id);
        c.record(T2('Sorted ' + card.text.en, 'छाँटा: ' + card.text.hi));
        if (!sortMode.cur(S)) { c.emit('all-sorted'); c.say(T2('Every card is in its group. Look at each group: what do its cards share?', 'हर कार्ड अपने समूह में है। हर समूह को देखो: उसके कार्डों में क्या एक जैसा है?')); }
        else c.say(T2('Right group! Here is the next card.', 'सही समूह! यह रहा अगला कार्ड।'));
      } else {
        S.wrongBin = bin; S.shake = { key: 'bin' + bin, t: S._t }; c.emit('miss');
        c.say(T2('Not this group. Read the card again: what is it really about?', 'यह समूह नहीं। कार्ड फिर से पढ़ो: असल में यह किस बारे में है?'));
      }
    },
    tick(c) { if (!sortMode.cur(c.st)) pulse(c, 'all-sorted', 0.5); },
    input() {},
    keys(cfg) { return { targets: ['bin:*', 'reset'].concat((cfg.bins || []).map((b) => 'bin:' + b.id)), events: ['all-sorted', 'miss', 'sorted:*'].concat((cfg.cards || []).map((x) => 'sorted:' + x.id)) }; },
    validate(cfg, e) {
      const bins = idList(e, 'bins', cfg.bins, 2, 3);
      if (bins) cfg.bins.forEach((b, i) => { onlyKeys(e, `bins[${i}]`, b, ['id', 'label']); biCheck(e, `bins[${i}].label`, b.label, 18); });
      const ids = idList(e, 'cards', cfg.cards, 4, 10);
      if (ids && bins) {
        cfg.cards.forEach((x, i) => { onlyKeys(e, `cards[${i}]`, x, ['id', 'text', 'bin', 'why']); biCheck(e, `cards[${i}].text`, x.text, 70); if (!bins.has(x.bin)) e.push(`cards[${i}].bin: one of the bin ids`); biCheck(e, `cards[${i}].why`, x.why, 170); });
        cfg.bins.forEach((b) => { if (!cfg.cards.some((x) => x.bin === b.id)) e.push(`bins: ${b.id} has no card`); });
      }
    },
    allowedKeys: ['bins', 'cards', 'ask'],
  };

  // ================================================================= pairs: the lit line finds its partner
  const pairsMode = {
    init(cfg) { return { i: 0, right: mix(cfg.pairs.map((x) => x.id), cfg.pairs.length + 5), done: [], last: null, wrong: null, live: T2('Read the lit line, then tap its partner on the right.', 'चमकती पंक्ति पढ़ो, फिर दाईं ओर उसका जोड़ा टैप करो।') }; },
    view(c) {
      const side = head(c, c.cfg.ask || T2('Find the partner', 'जोड़ा ढूँढो')) + meter('pairs', c.t(T2('Pairs made', 'बने जोड़े'))) + `<div class="${P}-card" data-d="card"></div>` + resetRow(c);
      return { scene: svgOpen(c, T2('Two columns: lines on the left, partners on the right', 'दो कॉलम: बाईं ओर पंक्तियाँ, दाईं ओर उनके जोड़े')), side };
    },
    refresh(c) {
      const S = c.st, pr = c.cfg.pairs, n = pr.length, rh = Math.min(64, 330 / n), y0 = 58, byId = {}, en = c.api.lang() === 'en';
      pr.forEach((x) => { byId[x.id] = x; });
      let g = svgText(156, 38, c.t(c.cfg.left || T2('Line', 'पंक्ति')), { size: 15, fill: COL.mute }) + svgText(484, 38, c.t(c.cfg.right || T2('Partner', 'जोड़ा')), { size: 15, fill: COL.mute });
      const ry = {}; S.right.forEach((id, k) => { ry[id] = y0 + k * rh; });
      let curves = '';
      pr.forEach((x, k) => {
        const y = y0 + k * rh, on = S.done.includes(x.id), cur = k === S.i;
        g += `<rect x="12" y="${r1(y)}" width="288" height="${r1(rh - 8)}" rx="12" fill="${on ? COL.tG : cur ? COL.tY : '#FFFFFF'}" stroke="${on ? COL.teal : cur ? COL.saffron : COL.line}" stroke-width="${cur ? 3 : 2}"${cur ? ` class="${P}-glow"` : ''}/>`;
        g += txt(156, y + (rh - 8) / 2 + 5, x.a.hi, 30, { size: 15, mid: true, max: 2, lh: 18 });
        if (cur) g += `<path d="M306 ${r1(y + (rh - 8) / 2)} l14 0 m-6 -6 l6 6 l-6 6" fill="none" stroke="${COL.saffron}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
        if (on) { const y2 = ry[x.id] + (rh - 8) / 2, y1 = y + (rh - 8) / 2; curves += `<path d="M300 ${r1(y1)} C320 ${r1(y1)} 320 ${r1(y2)} 340 ${r1(y2)}" fill="none" stroke="${COL.teal}" stroke-width="3"${x.id === S.last ? ` class="${P}-draw" pathLength="1"` : ''}/>`; }
      });
      S.right.forEach((id, k) => {
        const x = byId[id], y = y0 + k * rh, on = S.done.includes(id), bad = S.wrong === id && shaking(S, 'r' + id);
        const inner = `<rect x="340" y="${r1(y)}" width="288" height="${r1(rh - 8)}" rx="12" fill="${on ? COL.tG : bad ? COL.tR : '#FFFFFF'}" stroke="${on ? COL.teal : bad ? COL.blush : COL.line}" stroke-width="2"/>` + txt(484, y + (rh - 8) / 2 + 5, x.b.hi, 30, { size: 15, mid: true, max: 2, lh: 18 });
        g += hit('right:' + id, x.b.hi, `<g class="${bad ? P + '-shake' : ''}">${inner}</g>`);
      });
      g = curves + g;
      if (S.done.length === n) g += tag(320, 392, c.t(T2('All pairs made', 'सारे जोड़े बन गए')), COL.teal, { size: 14 });
      c.set('scene', g);
      c.meter('pairs', S.done.length / n, `${S.done.length} / ${n}`);
      const cur = pr[S.i], lx = S.last && byId[S.last];
      let card = '';
      if (cur) card += `<b>${esc(cur.a.hi)}</b>${en ? `<br><span class="${P}-en">${esc(cur.a.en)}</span>` : ''}`;
      if (lx) card += `${card ? '<hr>' : ''}✓ <b>${esc(lx.a.hi)}</b> → ${esc(lx.b.hi)}${en ? `<br><span class="${P}-en">${esc(lx.a.en)} → ${esc(lx.b.en)}</span>` : ''}${lx.why ? '<br>' + esc(c.t(lx.why)) : ''}`;
      c.set('card', card || esc(c.t(T2('Every line on the left has one partner on the right.', 'बाईं ओर की हर पंक्ति का दाईं ओर एक जोड़ा है।'))));
    },
    act(c, key) {
      const S = c.st, pr = c.cfg.pairs;
      if (key === 'reset') { Object.assign(S, pairsMode.init(c.cfg)); c.say(S.live); return; }
      if (!key.startsWith('right:') || S.i >= pr.length) return;
      const id = key.slice(6), cur = pr[S.i];
      if (S.done.includes(id)) return;
      if (id === cur.id) {
        S.done.push(id); S.last = id; S.wrong = null; S.i++; c.emit('matched:' + id);
        c.record(T2('Matched ' + cur.a.en, 'जोड़ा: ' + cur.a.hi));
        if (S.i >= pr.length) { c.emit('all-matched'); c.say(T2('Every line has found its partner.', 'हर पंक्ति को उसका जोड़ा मिल गया।')); }
        else c.say(T2('A pair! The next line is lit.', 'जोड़ा बना! अब अगली पंक्ति चमक रही है।'));
      } else {
        S.wrong = id; S.shake = { key: 'r' + id, t: S._t }; c.emit('miss');
        c.say(T2('That one belongs to another line. Read the lit line again.', 'वह किसी और पंक्ति का जोड़ा है। चमकती पंक्ति फिर से पढ़ो।'));
      }
    },
    tick(c) { if (c.st.i >= c.cfg.pairs.length) pulse(c, 'all-matched', 0.5); },
    input() {},
    keys(cfg) { const ids = (cfg.pairs || []).map((x) => x.id); return { targets: ['right:*', 'reset'].concat(ids.map((x) => 'right:' + x)), events: ['all-matched', 'miss', 'matched:*'].concat(ids.map((x) => 'matched:' + x)) }; },
    validate(cfg, e) {
      optBi(e, 'left', cfg.left, 20); optBi(e, 'right', cfg.right, 20);
      const ids = idList(e, 'pairs', cfg.pairs, 3, 6);
      if (ids) cfg.pairs.forEach((x, i) => { onlyKeys(e, `pairs[${i}]`, x, ['id', 'a', 'b', 'why']); biCheck(e, `pairs[${i}].a`, x.a, 56); biCheck(e, `pairs[${i}].b`, x.b, 56); optBi(e, `pairs[${i}].why`, x.why, 170); });
    },
    allowedKeys: ['left', 'right', 'pairs', 'ask'],
  };

  // ================================================================= frame: लेखन-ढाँचा
  const S_ = (id, n, al, hint) => ({ id, n, al, hint });
  const FRAMES = {
    diary: { n: T2('Diary entry', 'डायरी'), slots: [
      S_('date', T2('Date, day', 'तारीख़, दिन'), 'r', T2('A diary page starts with the date and the day, at the top.', 'डायरी का पन्ना सबसे ऊपर तारीख़ और दिन से शुरू होता है।')),
      S_('greet', T2('Greeting', 'संबोधन'), 'l', T2('Then greet your diary, like a friend.', 'फिर डायरी को दोस्त की तरह संबोधित करो।')),
      S_('what', T2('What happened', 'क्या हुआ'), 'f', T2('Now write what happened today, in order.', 'अब लिखो कि आज क्या हुआ, क्रम से।')),
      S_('feel', T2('My feelings', 'मन की बात'), 'f', T2('A diary also keeps your feelings and thoughts.', 'डायरी में अपनी भावनाएँ और विचार भी लिखते हैं।')),
      S_('sign', T2('Name', 'नाम'), 'r', T2('End with your name.', 'आख़िर में अपना नाम लिखो।')) ] },
    letter: { n: T2('Letter to a friend', 'मित्र को पत्र'), slots: [
      S_('place', T2('Place, date', 'स्थान, तारीख़'), 'r', T2('A letter begins with your place and the date, at the top.', 'पत्र सबसे ऊपर अपने स्थान और तारीख़ से शुरू होता है।')),
      S_('greet', T2('Greeting', 'संबोधन'), 'l', T2('Next comes the greeting: who are you writing to?', 'फिर संबोधन आता है: तुम किसे लिख रहे हो?')),
      S_('hello', T2('Asking after', 'कुशल-क्षेम'), 'f', T2('Ask how they are and tell how you are.', 'उनका हाल पूछो और अपना हाल बताओ।')),
      S_('main', T2('Main point', 'मुख्य बात'), 'f', T2('Now the main thing you want to say.', 'अब वह मुख्य बात जो तुम्हें कहनी है।')),
      S_('close', T2('Closing', 'अंत'), 'f', T2('Close with good wishes and regards to the family.', 'शुभकामनाओं और परिवार को प्रणाम के साथ पत्र ख़त्म करो।')),
      S_('sign', T2('Sign-off', 'तुम्हारा / तुम्हारी'), 'r', T2('Sign off: your friend, and your name.', 'अंत में: तुम्हारा मित्र या तुम्हारी सहेली, और नाम।')) ] },
    essay: { n: T2('Essay', 'निबंध'), slots: [
      S_('title', T2('Title', 'शीर्षक'), 'c', T2('An essay starts with a short title.', 'निबंध छोटे-से शीर्षक से शुरू होता है।')),
      S_('intro', T2('Introduction', 'भूमिका'), 'f', T2('The introduction tells what the essay is about.', 'भूमिका बताती है कि निबंध किस बारे में है।')),
      S_('body', T2('Main part', 'मुख्य भाग'), 'f', T2('The main part gives facts and reasons.', 'मुख्य भाग में तथ्य और कारण आते हैं।')),
      S_('example', T2('Example', 'उदाहरण'), 'f', T2('An example makes the point clear.', 'उदाहरण से बात साफ़ होती है।')),
      S_('end', T2('Conclusion', 'उपसंहार'), 'f', T2('The conclusion sums up and leaves a thought.', 'उपसंहार में बात समेटते हैं और एक विचार छोड़ते हैं।')) ] },
    story: { n: T2('Story', 'कहानी'), slots: [
      S_('title', T2('Title', 'शीर्षक'), 'c', T2('Give the story a title.', 'कहानी को एक शीर्षक दो।')),
      S_('start', T2('Beginning', 'शुरुआत'), 'f', T2('The beginning tells who, where and when.', 'शुरुआत बताती है: कौन, कहाँ, कब।')),
      S_('problem', T2('Problem', 'मुश्किल'), 'f', T2('Then a problem or a turn comes.', 'फिर कोई मुश्किल या मोड़ आता है।')),
      S_('end', T2('Ending', 'अंत'), 'f', T2('The ending tells how it was solved.', 'अंत बताता है कि मुश्किल कैसे सुलझी।')),
      S_('lesson', T2('Lesson', 'सीख'), 'f', T2('Many stories leave a lesson.', 'कई कहानियाँ एक सीख छोड़ जाती हैं।')) ] },
    speech: { n: T2('Short speech', 'छोटा भाषण'), slots: [
      S_('greet', T2('Greeting', 'संबोधन'), 'f', T2('A speech opens by greeting the listeners.', 'भाषण सुनने वालों को संबोधित करके शुरू होता है।')),
      S_('topic', T2('Topic', 'विषय'), 'f', T2('Say what you will talk about.', 'बताओ कि तुम किस बारे में बोलोगे।')),
      S_('point1', T2('First point', 'पहली बात'), 'f', T2('Give your first point with a reason.', 'पहली बात कारण के साथ कहो।')),
      S_('point2', T2('Second point', 'दूसरी बात'), 'f', T2('Add a second point or an example.', 'दूसरी बात या कोई उदाहरण जोड़ो।')),
      S_('thanks', T2('Thanks', 'धन्यवाद'), 'f', T2('End by thanking the listeners.', 'सुनने वालों को धन्यवाद देकर ख़त्म करो।')) ] },
    para: { n: T2('Paragraph', 'अनुच्छेद'), slots: [
      S_('main', T2('Main sentence', 'मुख्य वाक्य'), 'f', T2('A paragraph starts with the sentence that says its main idea.', 'अनुच्छेद मुख्य विचार वाले वाक्य से शुरू होता है।')),
      S_('more1', T2('Detail', 'ब्योरा'), 'f', T2('Then a sentence that adds a detail.', 'फिर एक वाक्य जो ब्योरा जोड़ता है।')),
      S_('more2', T2('Example', 'उदाहरण'), 'f', T2('Then an example.', 'फिर एक उदाहरण।')),
      S_('last', T2('Last sentence', 'आख़िरी वाक्य'), 'f', T2('The last sentence closes the idea.', 'आख़िरी वाक्य विचार को पूरा करता है।')) ] },
  };
  const FRAME_IDS = Object.keys(FRAMES);
  const BOX = { f: [128, 612], r: [420, 612], l: [128, 340], c: [230, 510] };
  const frameMode = {
    init(cfg) { return { placed: {}, list: mix(cfg.pieces.map((x) => x.id), cfg.pieces.length + 7), last: null, live: T2('The lit part of the page is waiting. Tap the piece that goes there.', 'पन्ने का चमकता हिस्सा इंतज़ार कर रहा है। जो टुकड़ा वहाँ आएगा, उस पर टैप करो।') }; },
    view(c) {
      const side = head(c, c.cfg.ask || T2('Which piece goes in the lit part?', 'चमकते हिस्से में कौन-सा टुकड़ा आएगा?')) + `<div class="${P}-card" data-d="hint"></div><div class="${P}-picks" data-d="picks"></div>` + resetRow(c);
      return { scene: svgOpen(c, T2('A page with the parts of a piece of writing in order', 'लिखावट के हिस्सों वाला पन्ना, क्रम से')), side };
    },
    curSlot(c) { return FRAMES[c.cfg.kind].slots.find((s) => !c.st.placed[s.id]); },
    refresh(c) {
      const S = c.st, F = FRAMES[c.cfg.kind], n = F.slots.length, en = c.api.lang() === 'en', byId = {};
      c.cfg.pieces.forEach((x) => { byId[x.id] = x; });
      const top = 48, gap = 8, h = Math.min(62, (340 - (n - 1) * gap) / n), cur = frameMode.curSlot(c);
      let g = `<rect x="116" y="12" width="508" height="380" rx="10" fill="#FFFFFF" stroke="${COL.line}" stroke-width="2"/>`;
      for (let y = 40; y < 390; y += 26) g += `<line x1="122" y1="${y}" x2="618" y2="${y}" stroke="#F3EEE4" stroke-width="1"/>`;
      g += `<line x1="122" y1="12" x2="122" y2="392" stroke="#F2C9C2" stroke-width="2"/>`;
      g += tag(58, 26, c.t(F.n), COL.plum);
      F.slots.forEach((s, k) => {
        const y = top + k * (h + gap), [x1, x2] = BOX[s.al], pid = S.placed[s.id], isCur = cur && cur.id === s.id;
        g += svgText(108, y + h / 2 + 5, cut(s.n.hi, 11), { size: 13, fill: isCur ? COL.saffron : COL.mute, anchor: 'end' });
        if (pid) {
          g += `<g class="${pid === S.last ? P + '-pop' : ''}" style="transform-origin:${(x1 + x2) / 2}px ${r1(y + h / 2)}px"><rect x="${x1}" y="${r1(y)}" width="${x2 - x1}" height="${r1(h)}" rx="8" fill="${COL.tG}" stroke="${COL.teal}" stroke-width="2"/>`;
          g += txt((x1 + x2) / 2, y + h / 2 + 5, byId[pid].text.hi, Math.floor((x2 - x1 - 16) / 8.2), { size: 14, mid: true, max: 3, lh: 17 }) + '</g>';
        } else g += `<rect x="${x1}" y="${r1(y)}" width="${x2 - x1}" height="${r1(h)}" rx="8" fill="${isCur ? COL.tY : '#FFFFFF'}" stroke="${isCur ? COL.saffron : COL.line}" stroke-width="${isCur ? 3 : 2}" stroke-dasharray="7 5"${isCur ? ` class="${P}-glow"` : ''}/>` + (isCur ? svgText((x1 + x2) / 2, y + h / 2 + 5, '?', { size: 20, fill: COL.saffron }) : '');
      });
      if (!cur) g += tag(370, 388, c.t(T2('The page is complete', 'पन्ना पूरा हुआ')), COL.teal, { size: 14 });
      c.set('scene', g);
      c.set('hint', cur ? `<b>${esc(cur.n.hi)}</b>${en ? ` (${esc(cur.n.en)})` : ''}: ${esc(c.t(cur.hint))}` : esc(c.t(T2('Read the whole page from top to bottom. This is the shape of the writing; now you can write your own.', 'पूरा पन्ना ऊपर से नीचे तक पढ़ो। यही इस लेखन का ढाँचा है; अब तुम अपना लिख सकते हो।'))));
      c.set('picks', S.list.filter((id) => !Object.values(S.placed).includes(id)).map((id) => pickBtn(c, 'piece:' + id, byId[id].text, { cls: shaking(S, id) ? P + '-shake' : '' })).join('') || `<p class="${P}-done">${esc(c.t(T2('Every piece is in its place.', 'हर टुकड़ा अपनी जगह पर है।')))}</p>`);
    },
    act(c, key) {
      const S = c.st;
      if (key === 'reset') { Object.assign(S, frameMode.init(c.cfg)); c.say(S.live); return; }
      if (!key.startsWith('piece:')) return;
      const cur = frameMode.curSlot(c); if (!cur) return;
      const p = c.cfg.pieces.find((x) => x.id === key.slice(6)); if (!p || Object.values(S.placed).includes(p.id)) return;
      if (p.slot === cur.id) {
        S.placed[cur.id] = p.id; S.last = p.id; c.emit('placed:' + cur.id);
        c.record(T2('Placed the ' + cur.n.en, cur.n.hi + ' रखा'));
        if (!frameMode.curSlot(c)) { c.emit('complete'); c.say(T2('The page is complete. Read it from top to bottom.', 'पन्ना पूरा हुआ। इसे ऊपर से नीचे तक पढ़ो।')); }
        else c.say(T2('Yes, it goes there. Look at the next lit part.', 'हाँ, यह वहीं आएगा। अगला चमकता हिस्सा देखो।'));
      } else {
        const F = FRAMES[c.cfg.kind], its = F.slots.find((s) => s.id === p.slot);
        S.shake = { key: p.id, t: S._t }; c.emit('miss');
        c.say(T2(`Not here. That piece is the ${its.n.en.toLowerCase()}; it comes in its own part.`, `यहाँ नहीं। यह टुकड़ा "${its.n.hi}" है; यह अपने हिस्से में आएगा।`));
      }
    },
    tick(c) { if (!frameMode.curSlot(c)) pulse(c, 'complete', 0.5); },
    input() {},
    keys(cfg) { const F = FRAMES[cfg.kind]; return { targets: ['piece:*', 'reset'].concat((cfg.pieces || []).map((x) => 'piece:' + x.id)), events: ['complete', 'miss', 'placed:*'].concat(F ? F.slots.map((s) => 'placed:' + s.id) : []) }; },
    validate(cfg, e) {
      if (!FRAME_IDS.includes(cfg.kind)) { e.push('kind: one of ' + FRAME_IDS.join(', ')); return; }
      const F = FRAMES[cfg.kind], ids = idList(e, 'pieces', cfg.pieces, F.slots.length, F.slots.length);
      if (!ids) return;
      const seen = new Set();
      cfg.pieces.forEach((x, i) => {
        onlyKeys(e, `pieces[${i}]`, x, ['id', 'slot', 'text']);
        const s = F.slots.find((q) => q.id === x.slot);
        if (!s) { e.push(`pieces[${i}].slot: one of ${F.slots.map((q) => q.id).join(', ')}`); return; }
        if (seen.has(x.slot)) e.push(`pieces[${i}].slot: ${x.slot} is used twice`); seen.add(x.slot);
        biCheck(e, `pieces[${i}].text`, x.text, s.al === 'f' ? 120 : 34);
      });
    },
    allowedKeys: ['kind', 'pieces', 'ask'],
  };

  const IMPL = { map: mapMode, web: webMode, parts: partsMode, sort: sortMode, pairs: pairsMode, frame: frameMode };
  const CSS = BASE_CSS + `
.${P}-scene{background:${COL.paper}}
.${P}-picks{display:flex;flex-direction:column;gap:8px}
.${P}-pick{min-height:48px;padding:8px 12px;border-radius:12px;border:2px solid ${COL.line};background:#FFFFFF;color:${COL.ink};font:600 16px/1.45 var(--font-body,system-ui,sans-serif);text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:2px;box-shadow:0 2px 0 rgba(28,27,26,.08)}
.${P}-pick:hover{border-color:${COL.saffron}}
.${P}-pick small{font-size:13px;font-weight:500;color:${COL.mute}}
.${P}-en{color:${COL.mute};font-size:13px}
.${P}-done{margin:0;font-weight:700;color:${COL.teal}}
.${P}-card hr{border:0;border-top:1px solid ${COL.line};margin:6px 0}
.${P}-pop{animation:${P}-pop .45s ease-out}
@keyframes ${P}-pop{0%{transform:scale(.6);opacity:0}70%{transform:scale(1.06);opacity:1}100%{transform:scale(1)}}
.${P}-shake{animation:${P}-shake .45s ease-in-out}
@keyframes ${P}-shake{20%{transform:translateX(-6px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(3px)}}
.${P}-glow{animation:${P}-glow 1.4s ease-in-out infinite}
@keyframes ${P}-glow{50%{stroke-opacity:.35}}
.${P}-draw{stroke-dasharray:1;stroke-dashoffset:1;animation:${P}-draw .6s ease-out forwards}
@keyframes ${P}-draw{to{stroke-dashoffset:0}}
@media (prefers-reduced-motion:reduce){.${P}-pop,.${P}-shake,.${P}-glow,.${P}-draw{animation:none}.${P}-draw{stroke-dashoffset:0}}
`;
  NCA_T.register({
    id: TID,
    css: CSS,
    validate(c) {
      if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
      if (!MODES.includes(c.mode)) return ['mode: one of ' + MODES.join(', ')];
      const M = IMPL[c.mode], e = checkKeys(c, ['mode'].concat(M.allowedKeys));
      if (c.ask != null) biCheck(e, 'ask', c.ask, 60);
      M.validate(c, e);
      return e;
    },
    keys(c) { const M = IMPL[c && c.mode]; return M ? M.keys(c) : { targets: [], events: [] }; },
    demo: { mode: 'parts', role: 'kriya', items: [{ id: 's1', words: ['मोर', 'वन', 'में', 'नाचते', 'हैं', '।'], hits: [3], en: 'Peacocks dance in the forest.' }] },
    modes: MODES,
    mount(root, config, api) { return mountKit(root, config, api, IMPL); },
  });
})();
