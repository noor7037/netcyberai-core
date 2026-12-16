// Template: Pada, the Sanskrit word-and-sentence bench (Class 7 Sanskrit; any lab that writes in Devanagari).
// Every move is one tap, so a guided step can name one exact card ("r:yaksha") to show the way, or the whole family
// ("r:*") to let the child finish alone. The template checks every tap itself and explains a wrong one.
//   pairs    : the lit word on the left waits; tap its meaning (or partner form) on the right. A line joins them.
//   order    : tap the card that comes next (a story, the order of creation, names through time); it lands on the next
//              numbered stop of a path. A card that is not next stays and says so.
//   build    : tap word tiles to build a Sanskrit sentence. With free: true any order of the right words is accepted,
//              because the endings carry the meaning; a wrong form (an extra tile) is sent back with its reason.
//   choose   : a sentence with a gap and a task (make it plural, make it future ...); tap the form that fits. The
//              sentence fills in with the new form lit and the rule shown.
//   vibhakti : one word of the sentence is lit at a time; tap its case (प्रथमा ... सप्तमी) or क्रिया / अव्यय. The
//              meaning of every case (doer, object, by/with, to/for, from, of, in/on) is built in.
// Config: { mode, task?: {en,hi}, pairs? (pairs: [{ id, left, right, why? }]), items? (order: [{ id, text, hint? }];
//           build: [{ id, answer, free?, extra?: [{ w, why }], gloss?, rule? }]; choose: [{ id, sentence (with ___),
//           task, options, answer, why, wrong? }]; vibhakti: [{ id, words, tags, gloss? }]), tagset? (vibhakti) }
// Targets: r:* r:<id> | c:* c:<id> | t:* t:<i> | o:* o:<i> | k:* k:<tag> | reset
// Events: matched:<id> all-matched | placed:<id> ordered | built:<id> done | answered:<id> done |
//         tagged:<id> done | miss | reset
(function () {
  'use strict';
  const P = 'kb', TID = 'pada';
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

  // ================================================================= Pada: the Sanskrit word-and-sentence bench
  // One tap per move. Each mode keeps its own state and draws one SVG scene; the side panel holds the task, a progress
  // meter and Start again. Sanskrit words are fixed text (the same in both languages); glosses switch language.
  const MODES = ['pairs', 'order', 'build', 'choose', 'vibhakti'];
  const W = 640;
  const PAPER = '#FFF7ED', INK = '#1E293B', INK2 = '#475569', LINE = '#CBD5E1', LIT = '#F59E0B', GOOD = '#0F766E', GOODT = '#CCFBF1', SOFT = '#FFFFFF', SAFF = '#C2410C';
  const isO = (x) => x && typeof x === 'object' && !Array.isArray(x);
  const isT = (x) => isO(x) && typeof x.en === 'string' && typeof x.hi === 'string' && x.en.trim() && x.hi.trim();
  const isS = (x) => typeof x === 'string' && x.trim().length > 0;
  const DEV = /[ऀ-ॿ]/;
  const both = (fn) => ({ en: fn('en'), hi: fn('hi') });
  const tx1 = (o, lang) => (typeof o === 'string' ? o : o ? o[lang] || o.en : '');
  // The cases and word classes a vibhakti lab may ask for, with what each one says.
  const CASES = {
    'प्रथमा': { c: '#1D4ED8', t: '#fff', d: T2('case 1: the doer', 'प्रथमा: कर्ता, काम करने वाला') },
    'द्वितीया': { c: '#7C3AED', t: '#fff', d: T2('case 2: the object, what the action is done to', 'द्वितीया: कर्म, जिस पर काम होता है') },
    'तृतीया': { c: '#0F766E', t: '#fff', d: T2('case 3: by, with (the means)', 'तृतीया: से, के द्वारा (साधन)') },
    'चतुर्थी': { c: '#EA580C', t: '#1E293B', d: T2('case 4: to, for (the receiver)', 'चतुर्थी: को, के लिए (पाने वाला)') },
    'पञ्चमी': { c: '#E11D48', t: '#fff', d: T2('case 5: from (moving away)', 'पञ्चमी: से (अलग होना)') },
    'षष्ठी': { c: '#0891B2', t: '#fff', d: T2('case 6: of (belonging)', 'षष्ठी: का, की, के (संबंध)') },
    'सप्तमी': { c: '#CA8A04', t: '#1E293B', d: T2('case 7: in, on (the place)', 'सप्तमी: में, पर (आधार)') },
    'संबोधन': { c: '#16A34A', t: '#1E293B', d: T2('calling someone: O ...!', 'संबोधन: किसी को पुकारना') },
    'क्रिया': { c: '#334155', t: '#fff', d: T2('the verb: what is done', 'क्रिया: जो काम होता है') },
    'अव्यय': { c: '#A16207', t: '#fff', d: T2('a word that never changes its form', 'अव्यय: जिसका रूप कभी नहीं बदलता') },
  };
  const TAGS = Object.keys(CASES);
  // ---------------------------------------------------------------- drawing helpers
  // Devanagari is wider per letter than the count of code points suggests for matras, narrower for conjuncts; 0.6 em
  // per code point (matras counted) is a safe width for wrapping.
  const em = (s) => [...String(s)].filter((ch) => !/[ा-्ँ-ः॑-॔]/.test(ch)).length;
  function lines(s, n) { const out = []; String(s).split(/\s+/).filter(Boolean).forEach((w) => { const l = out[out.length - 1]; if (l != null && em(l + ' ' + w) <= n) out[out.length - 1] = l + ' ' + w; else out.push(w); }); return out.length ? out : ['']; }
  const tline = (x, y, s, o) => svgText(x, y, s, o);
  function tblock(x, y, arr, o) { o = o || {}; const lh = (o.size || 15) + 5; return arr.map((l, i) => tline(x, y + i * lh, l, o)).join(''); }
  function measure(label, wd, size) { const n = Math.max(6, Math.floor((wd - 20) / (size * 0.62))); const a = lines(label, n); return { a, h: 16 + a.length * (size + 5) }; }
  function card(key, label, wd, x, y, opt) {
    opt = opt || {};
    const size = opt.size || 15, m = measure(label, wd, size), h = opt.h || m.h;
    const top = y + (h - m.h) / 2 + size + 6;
    const inner = `<rect x="${x}" y="${y}" width="${wd}" height="${h}" rx="12" fill="${opt.fill || SOFT}" stroke="${opt.stroke || LINE}" stroke-width="${opt.sw || 2}"${opt.dash ? ' stroke-dasharray="6 5"' : ''}/>` +
      tblock(x + wd / 2, top, m.a, { size, fill: opt.ink || INK, w: opt.w || 700 });
    return key ? hit(key, label, inner, opt.cls) : `<g aria-hidden="true"${opt.cls ? ` class="${opt.cls}"` : ''}>${inner}</g>`;
  }
  // A fixed shuffle: the same order on every visit, never the answer order, never the right one first.
  function shuffle(n, seed) {
    const idx = Array.from({ length: n }, (_, i) => i);
    idx.sort((a, b) => ((a * 37 + seed * 11 + 5) % 97) - ((b * 37 + seed * 11 + 5) % 97) || a - b);
    if (n > 1 && idx[0] === 0) idx.push(idx.shift());
    if (n > 2 && idx.every((v, i) => v === i)) idx.reverse();
    return idx;
  }
  const tileW = (s, size) => Math.max(56, em(s) * (size || 17) * 0.62 + 28);
  function flow(words, x0, maxw, gap, size) { const pos = []; let x = x0, row = 0; words.forEach((w) => { const tw = tileW(w, size); if (x + tw > x0 + maxw && x > x0) { x = x0; row++; } pos.push([x, row, tw]); x += tw + gap; }); return { pos, rows: row + 1 }; }
  const svgOpen = (h, inner) => `<svg class="${P}-svg" viewBox="0 0 ${W} ${Math.round(h)}" role="img" aria-label="${esc('Sanskrit word bench')}" xmlns="http://www.w3.org/2000/svg"><rect width="${W}" height="${Math.round(h)}" fill="${PAPER}"/>${inner}</svg>`;
  const banner = (s, y) => `<rect x="12" y="${y}" width="616" height="34" rx="17" fill="#FFEDD5"/>` + tline(W / 2, y + 23, s, { size: 15, fill: '#9A3412', w: 800 });
  function side(c, title, prog) {
    return `<p class="${P}-h">${esc(c.t(c.cfg.task || title))}</p>${meter('done', c.t(prog))}<div class="${P}-row">${btn('reset', c.t(T2('Start again', 'फिर से शुरू करो')), { cls: 'alt', icon: ICON.reset })}</div>`;
  }
  const NOTYET = T2('Not this one. ', 'यह नहीं। ');

  // ---------------------------------------------------------------- pairs
  const pairs = {
    init(cfg) { return { done: [], order: shuffle(cfg.pairs.length, 3) }; },
    lit(c) { return c.cfg.pairs.find((p) => !c.st.done.includes(p.id)); },
    view(c) { return { scene: `<div data-d="scene"></div>`, side: side(c, T2('Match each word with its meaning', 'हर शब्द को उसके अर्थ से मिलाओ'), T2('Pairs joined', 'जुड़े जोड़े')) }; },
    refresh(c) {
      const S = c.st, PP = c.cfg.pairs, lang = c.api.lang() === 'hi' ? 'hi' : 'en', cw = 272, lit = pairs.lit(c);
      const hs = PP.map((p) => Math.max(measure(tx1(p.left, lang), cw, 16).h, measure(tx1(p.right, lang), cw, 15).h, 48));
      const ys = []; let y = 46; hs.forEach((h) => { ys.push(y); y += h + 10; });
      let g = tline(166, 30, c.t(T2('Sanskrit word', 'संस्कृत शब्द')), { size: 14, fill: INK2 }) + tline(474, 30, c.t(T2('Tap its partner', 'जोड़ीदार चुनो')), { size: 14, fill: INK2 });
      PP.forEach((p, i) => {
        if (!S.done.includes(p.id)) return;
        const j = S.order.indexOf(i), y1 = ys[i] + hs[i] / 2, y2 = ys[j] + hs[j] / 2;
        g += `<path d="M${30 + cw} ${y1}C320 ${y1} 320 ${y2} 338 ${y2}" fill="none" stroke="${GOOD}" stroke-width="4" stroke-linecap="round" class="${P}-draw"/>`;
      });
      PP.forEach((p, i) => {
        const on = lit && lit.id === p.id, ok = S.done.includes(p.id);
        g += card(null, tx1(p.left, lang), cw, 30, ys[i], { h: hs[i], size: 16, w: 800, fill: ok ? GOODT : on ? '#FEF3C7' : SOFT, stroke: ok ? GOOD : on ? LIT : LINE, sw: on ? 4 : 2, cls: on ? `${P}-pulse` : '' });
      });
      S.order.forEach((i, j) => {
        const p = PP[i], ok = S.done.includes(p.id), lbl = tx1(p.right, lang);
        g += card('r:' + p.id, lbl, cw, 338, ys[j], { h: hs[j], fill: ok ? GOODT : SOFT, stroke: ok ? GOOD : '#94A3B8' });
      });
      c.set('scene', svgOpen(y + 12, g));
      c.meter('done', S.done.length / PP.length, `${S.done.length} / ${PP.length}`);
    },
    act(c, key) {
      const S = c.st, PP = c.cfg.pairs;
      if (key === 'reset') { S.done = []; c.say(''); c.emit('reset'); return; }
      const id = key.slice(2), p = PP.find((x) => x.id === id), lit = pairs.lit(c);
      if (!p) return;
      if (S.done.includes(id)) { c.say(T2('This one is already joined.', 'यह पहले से जुड़ा है।')); return; }
      if (!lit) return;
      if (id === lit.id) {
        S.done.push(id); c.emit('matched:' + id);
        c.say(both((lg) => `${tx1(p.left, lg)} = ${tx1(p.right, lg)}. ${p.why ? p.why[lg] : ''}`.trim()));
        if (S.done.length === PP.length) { c.emit('all-matched'); c.record(T2('Joined every pair.', 'सारे जोड़े मिला दिए।')); }
      } else {
        c.emit('miss');
        c.say(both((lg) => NOTYET[lg] + (lg === 'hi' ? `"${tx1(p.right, lg)}" का जोड़ीदार ${tx1(p.left, lg)} है। ${tx1(lit.left, lg)} का अर्थ फिर से सोचो।` : `"${tx1(p.right, lg)}" goes with ${tx1(p.left, lg)}. Think again about ${tx1(lit.left, lg)}.`)));
      }
    },
    keys(cfg) { const ids = (cfg.pairs || []).map((p) => p.id); return { targets: ['r:*', 'reset'].concat(ids.map((x) => 'r:' + x)), events: ['all-matched', 'miss', 'reset'].concat(ids.map((x) => 'matched:' + x)) }; },
  };

  // ---------------------------------------------------------------- order (a path of numbered stops)
  const order = {
    init(cfg) { return { done: [], order: shuffle(cfg.items.length, 7) }; },
    view(c) { return { scene: `<div data-d="scene"></div>`, side: side(c, T2('Tap what comes next', 'आगे क्या आता है? उस पर टैप करो'), T2('Stops on the path', 'रास्ते के पड़ाव')) }; },
    refresh(c) {
      const S = c.st, I = c.cfg.items, n = I.length, lang = c.api.lang() === 'hi' ? 'hi' : 'en', cw = 280, sw = 236;
      const hs = I.map((it) => Math.max(measure(tx1(it.text, lang), cw, 14).h, 42));
      const tray = []; let y = 42; S.order.forEach((i) => { tray.push(y); y += hs[i] + 8; });
      const sh = I.map((it) => Math.max(measure(tx1(it.text, lang), sw, 13).h, 40));
      const sy = []; let y2 = 42; sh.forEach((h) => { sy.push(y2); y2 += h + 8; });
      const H = Math.max(y, y2) + 14;
      let g = tline(156, 27, c.t(T2('Cards (mixed up)', 'कार्ड (उलझे हुए)')), { size: 14, fill: INK2 }) + tline(484, 27, c.t(T2('In order', 'क्रम से')), { size: 14, fill: INK2 });
      const pts = sy.map((v, i) => [i % 2 ? 368 : 348, v + sh[i] / 2]);
      if (pts.length > 1) g += `<path d="M${pts.map((p) => p.join(' ')).join(' L')}" fill="none" stroke="#FDBA74" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M${pts.map((p) => p.join(' ')).join(' L')}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="7 7"/>`;
      I.forEach((it, i) => {
        const on = i < S.done.length, [px, py] = pts[i];
        g += `<circle cx="${px}" cy="${py}" r="14" fill="${on ? GOOD : '#fff'}" stroke="${on ? GOOD : SAFF}" stroke-width="3"/>` + tline(px, py + 5, String(i + 1), { size: 14, fill: on ? '#fff' : SAFF });
        if (on) g += card(null, tx1(it.text, lang), sw, 390, sy[i], { size: 13, h: sh[i], fill: GOODT, stroke: GOOD, cls: i === S.done.length - 1 ? `${P}-pop` : '' });
        else g += `<rect x="390" y="${sy[i]}" width="${sw}" height="${sh[i]}" rx="12" fill="none" stroke="${i === S.done.length ? LIT : LINE}" stroke-width="2" stroke-dasharray="6 5"/>`;
      });
      S.order.forEach((i, j) => {
        const it = I[i];
        g += S.done.includes(it.id) ? `<rect x="16" y="${tray[j]}" width="${cw}" height="${hs[i]}" rx="12" fill="none" stroke="${LINE}" stroke-width="2" stroke-dasharray="4 6"/>`
          : card('c:' + it.id, tx1(it.text, lang), cw, 16, tray[j], { size: 14, h: hs[i], stroke: '#94A3B8' });
      });
      c.set('scene', svgOpen(H, g));
      c.meter('done', S.done.length / n, `${S.done.length} / ${n}`);
    },
    act(c, key) {
      const S = c.st, I = c.cfg.items;
      if (key === 'reset') { S.done = []; c.say(''); c.emit('reset'); return; }
      const it = I.find((x) => 'c:' + x.id === key); if (!it || S.done.includes(it.id)) return;
      const next = I[S.done.length];
      if (next && it.id === next.id) {
        S.done.push(it.id); c.emit('placed:' + it.id);
        c.say(both((lg) => (lg === 'hi' ? `पड़ाव ${S.done.length}: ` : `Stop ${S.done.length}: `) + tx1(it.text, lg)));
        if (S.done.length === I.length) { c.emit('ordered'); c.record(T2('Put every card in order.', 'सारे कार्ड क्रम से लगा दिए।')); }
      } else {
        c.emit('miss');
        c.say(both((lg) => (lg === 'hi' ? 'अभी नहीं। इससे पहले कुछ और आता है।' : 'Not yet. Something else comes before this.') + (it.hint ? ' ' + it.hint[lg] : '')));
      }
    },
    keys(cfg) { const k = (cfg.items || []).map((x) => x.id); return { targets: ['c:*', 'reset'].concat(k.map((x) => 'c:' + x)), events: ['ordered', 'miss', 'reset'].concat(k.map((x) => 'placed:' + x)) }; },
  };

  // ---------------------------------------------------------------- build (a sentence from tiles; free order allowed)
  const words = (it) => it.answer.trim().split(/\s+/);
  const build = {
    init(cfg) { return { s: 0, got: [], fin: [], said: [], orders: cfg.items.map((it, i) => shuffle(words(it).length + (it.extra || []).length, 11 + i)) }; },
    tiles(it) { return words(it).map((w) => ({ w, ok: true })).concat((it.extra || []).map((x) => ({ w: x.w, ok: false, why: x.why }))); },
    view(c) { return { scene: `<div data-d="scene"></div>`, side: side(c, T2('Tap the words to build the sentence', 'शब्दों पर टैप करके वाक्य बनाओ'), T2('Sentences built', 'बने वाक्य')) }; },
    refresh(c) {
      const S = c.st, C = c.cfg, n = C.items.length;
      let g = '', y = 16;
      S.fin.forEach((k, idx) => {
        const it = C.items[k], ws = S.said[idx], f = flow(ws, 20, 600, 8, 16);
        ws.forEach((w, i) => { const [x, r, tw] = f.pos[i], yy = y + r * 42; g += `<rect x="${x}" y="${yy}" width="${tw}" height="32" rx="8" fill="${GOODT}" stroke="${GOOD}" stroke-width="2"/>` + tline(x + tw / 2, yy + 22, w, { size: 16, fill: INK }); });
        y += f.rows * 42;
        if (it.gloss) { g += tline(W / 2, y + 6, c.t(it.gloss), { size: 13, fill: INK2 }); y += 16; }
        y += 8;
      });
      if (S.s < n) {
        const it = C.items[S.s], T = build.tiles(it), ord = S.orders[S.s];
        const got = S.got.map((i) => T[i].w), fl = flow(got.length ? got : ['.'], 22, 596, 6, 16);
        const lh = Math.max(1, fl.rows) * 42 + 8;
        g += `<rect x="12" y="${y}" width="616" height="${lh}" rx="12" fill="#FFFFFF" stroke="${LIT}" stroke-width="3"/>`;
        if (got.length) got.forEach((w, i) => { const [x, r, tw] = fl.pos[i], yy = y + 6 + r * 42; g += `<g class="${P}-pop"><rect x="${x}" y="${yy}" width="${tw}" height="32" rx="8" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2"/>${tline(x + tw / 2, yy + 22, w, { size: 16, fill: INK })}</g>`; });
        else g += tline(W / 2, y + 28, c.t(T2('Your sentence grows here', 'तुम्हारा वाक्य यहाँ बनेगा')), { size: 14, fill: '#94A3B8' });
        y += lh + 10;
        if (it.gloss) { g += tline(W / 2, y + 8, c.t(T2('Meaning: ', 'अर्थ: ')) + c.t(it.gloss), { size: 14, fill: INK2 }); y += 20; }
        if (it.free) { g += tline(W / 2, y + 8, c.t(T2('Any order of the right words works: the endings carry the meaning.', 'सही शब्द किसी भी क्रम में चलेंगे: अंत ही अर्थ बताते हैं।')), { size: 13, fill: SAFF }); y += 20; }
        const f = flow(ord.map((i) => T[i].w), 20, 600, 10, 17);
        ord.forEach((i, j) => {
          const [x0, r, tw] = f.pos[j], yy = y + 6 + r * 52;
          g += S.got.includes(i) ? `<rect x="${x0}" y="${yy}" width="${tw}" height="40" rx="9" fill="none" stroke="${LINE}" stroke-dasharray="4 5" stroke-width="2"/>`
            : hit('t:' + j, T[i].w, `<rect x="${x0}" y="${yy}" width="${tw}" height="40" rx="9" fill="#FFFFFF" stroke="#475569" stroke-width="2"/>${tline(x0 + tw / 2, yy + 26, T[i].w, { size: 17, fill: INK })}`);
        });
        y += 10 + f.rows * 52;
      } else g += tline(W / 2, y + 26, c.t(T2('Every sentence is built.', 'सारे वाक्य बन गए।')), { size: 17, fill: GOOD }), y += 44;
      c.set('scene', svgOpen(Math.max(y + 16, 220), g));
      c.meter('done', S.fin.length / n, `${S.fin.length} / ${n}`);
    },
    act(c, key) {
      const S = c.st, C = c.cfg;
      if (key === 'reset') { S.s = 0; S.got = []; S.fin = []; S.said = []; c.say(''); c.emit('reset'); return; }
      if (S.s >= C.items.length) return;
      const it = C.items[S.s], T = build.tiles(it), ord = S.orders[S.s], j = +key.slice(2), i = ord[j];
      if (i == null || S.got.includes(i)) return;
      const tile = T[i], ws = words(it);
      if (!tile.ok) { c.emit('miss'); c.say(both((lg) => `${tile.w}: ` + (tile.why ? tile.why[lg] : (lg === 'hi' ? 'यह रूप यहाँ नहीं बैठता।' : 'This form does not fit here.')))); return; }
      // which right words are still needed (a word may repeat)
      const left = ws.slice(); S.got.forEach((k) => { const p = left.indexOf(T[k].w); if (p >= 0) left.splice(p, 1); });
      const fits = it.free ? left.includes(tile.w) : left[0] === tile.w;
      if (!fits) { c.emit('miss'); c.say(both((lg) => `${tile.w}: ` + (lg === 'hi' ? 'यह शब्द अभी नहीं आता। अब तक बने हिस्से को पढ़ो।' : 'this word does not come next. Read what you have so far.'))); return; }
      S.got.push(i); c.emit('tile');
      if (S.got.length === ws.length) {
        const said = S.got.map((k) => T[k].w);
        S.fin.push(S.s); S.said.push(said); S.s++; S.got = []; c.emit('built:' + it.id);
        c.say(both((lg) => said.join(' ') + (it.rule ? '. ' + it.rule[lg] : '')));
        if (S.s === C.items.length) { c.emit('done'); c.record(T2('Built every sentence.', 'सारे वाक्य बना लिए।')); }
      } else c.say('');
    },
    keys(cfg) { const I = cfg.items || [], mx = Math.max(0, ...I.map((x) => (isS(x.answer) ? words(x).length : 0) + (Array.isArray(x.extra) ? x.extra.length : 0))); const t = ['t:*', 'reset']; for (let i = 0; i < mx; i++) t.push('t:' + i); return { targets: t, events: ['done', 'tile', 'miss', 'reset'].concat(I.map((x) => 'built:' + x.id)) }; },
  };

  // ---------------------------------------------------------------- choose (the form that fits the gap)
  const choose = {
    init(cfg) { return { s: 0, fin: [], tries: 0, out: cfg.items.map((it, i) => shuffle(it.options.length, 5 + i)) }; },
    view(c) { return { scene: `<div data-d="scene"></div>`, side: side(c, T2('Pick the form that fits', 'सही रूप चुनो'), T2('Sentences done', 'पूरे वाक्य')) }; },
    refresh(c) {
      const S = c.st, C = c.cfg, n = C.items.length;
      let g = '', y = 14;
      S.fin.forEach((k) => {
        const it = C.items[k], s = it.sentence.replace('___', it.options[it.answer]);
        g += `<rect x="20" y="${y}" width="600" height="34" rx="10" fill="${GOODT}" stroke="${GOOD}" stroke-width="2"/>` + tline(W / 2, y + 23, s, { size: 16, fill: INK });
        y += 42;
      });
      if (S.s < n) {
        const it = C.items[S.s], [pre, post] = it.sentence.split('___');
        g += banner(c.t(it.task), y + 4); y += 50;
        // the sentence with its gap, centred
        const gw = 150, lw = em(pre) * 11.5, rw = em(post) * 11.5, tot = lw + gw + rw, x0 = Math.max(20, (W - tot) / 2);
        g += `<rect x="12" y="${y}" width="616" height="62" rx="14" fill="#FFFFFF" stroke="${LIT}" stroke-width="3"/>` +
          tline(x0 + lw, y + 39, pre.trim(), { size: 19, fill: INK, anchor: 'end' }) +
          `<rect x="${x0 + lw + 8}" y="${y + 14}" width="${gw - 16}" height="34" rx="8" fill="#FEF3C7" stroke="${LIT}" stroke-width="2" stroke-dasharray="6 4" class="${P}-pulse"/>` +
          tline(x0 + lw + gw, y + 39, post.trim(), { size: 19, fill: INK, anchor: 'start' });
        y += 78;
        if (it.gloss) { g += tline(W / 2, y, c.t(it.gloss), { size: 14, fill: INK2 }); y += 18; }
        const ord = S.out[S.s], f = flow(ord.map((i) => it.options[i]), 20, 600, 12, 18);
        ord.forEach((i, j) => { const [x0b, r, tw] = f.pos[j], yy = y + 6 + r * 56; g += hit('o:' + j, it.options[i], `<rect x="${x0b}" y="${yy}" width="${tw}" height="44" rx="10" fill="#FFFFFF" stroke="#475569" stroke-width="2"/>${tline(x0b + tw / 2, yy + 29, it.options[i], { size: 18, fill: INK })}`); });
        y += 12 + f.rows * 56;
      } else g += tline(W / 2, y + 26, c.t(T2('Every sentence is done.', 'सारे वाक्य पूरे हो गए।')), { size: 17, fill: GOOD }), y += 44;
      c.set('scene', svgOpen(Math.max(y + 16, 220), g));
      c.meter('done', S.fin.length / n, `${S.fin.length} / ${n}`);
    },
    act(c, key) {
      const S = c.st, C = c.cfg;
      if (key === 'reset') { S.s = 0; S.fin = []; S.tries = 0; c.say(''); c.emit('reset'); return; }
      if (S.s >= C.items.length) return;
      const it = C.items[S.s], i = S.out[S.s][+key.slice(2)];
      if (i == null) return;
      if (i === it.answer) {
        S.fin.push(S.s); S.s++; S.tries = 0; c.emit('answered:' + it.id);
        c.say(both((lg) => it.sentence.replace('___', it.options[i]) + '. ' + it.why[lg]));
        if (S.s === C.items.length) { c.emit('done'); c.record(T2('Picked the right form every time.', 'हर बार सही रूप चुना।')); }
      } else {
        S.tries++; c.emit('miss');
        const w = it.wrong && it.wrong[i];
        c.say(both((lg) => NOTYET[lg] + `${it.options[i]}: ` + (isT(w) ? w[lg] : (lg === 'hi' ? 'इसका अंत काम के हिसाब से नहीं है।' : 'its ending does not do what the task asks.')) + (S.tries >= 2 ? ' ' + it.why[lg] : '')));
      }
    },
    keys(cfg) { const I = cfg.items || [], mx = Math.max(0, ...I.map((x) => (Array.isArray(x.options) ? x.options.length : 0))); const t = ['o:*', 'reset']; for (let i = 0; i < mx; i++) t.push('o:' + i); return { targets: t, events: ['done', 'miss', 'reset'].concat(I.map((x) => 'answered:' + x.id)) }; },
  };

  // ---------------------------------------------------------------- vibhakti (name the case of the lit word)
  const vibhakti = {
    init() { return { s: 0, k: 0, fin: [] }; },
    tagset(cfg) { return cfg.tagset || TAGS.filter((t) => cfg.items.some((it) => it.tags.includes(t))); },
    want(it) { return it.tags.map((t, i) => (t ? i : -1)).filter((i) => i >= 0); },
    view(c) {
      const ts = vibhakti.tagset(c.cfg);
      return { scene: `<div data-d="scene"></div>`, side: side(c, T2('What is the job of the lit word?', 'चमकते शब्द का काम क्या है?'), T2('Sentences done', 'पूरे वाक्य')) +
        `<div class="${P}-row ${P}-tags">${ts.map((t) => `<button type="button" class="${P}-chip" data-key="k:${esc(t)}"><i style="background:${CASES[t].c}" aria-hidden="true"></i>${esc(t)}</button>`).join('')}</div>` };
    },
    refresh(c) {
      const S = c.st, C = c.cfg, n = C.items.length;
      let g = '', y = 16;
      const row = (it, upto, litI, y0) => {
        const f = flow(it.words, 20, 600, 10, 18); let out = '';
        it.words.forEach((w, i) => {
          const [x, r, tw] = f.pos[i], yy = y0 + r * 74, t = it.tags[i], shown = t && upto.includes(i), lit = i === litI;
          const col = shown ? CASES[t].c : null;
          out += `<rect x="${x}" y="${yy}" width="${tw}" height="40" rx="9" fill="${shown ? '#FFFFFF' : lit ? '#FEF3C7' : '#F8FAFC'}" stroke="${col || (lit ? LIT : '#94A3B8')}" stroke-width="${lit || shown ? 3 : 2}"${lit ? ` class="${P}-pulse"` : ''}/>` + tline(x + tw / 2, yy + 26, w, { size: 18, fill: INK });
          if (shown) out += `<g class="${P}-pop"><rect x="${x + 4}" y="${yy + 46}" width="${tw - 8}" height="22" rx="11" fill="${col}"/>${tline(x + tw / 2, yy + 62, t, { size: 13, fill: CASES[t].t })}</g>`;
        });
        return { svg: out, h: f.rows * 74 };
      };
      S.fin.forEach((k) => { const it = C.items[k], r = row(it, vibhakti.want(it), -1, y); g += r.svg; y += r.h; if (it.gloss) { g += tline(W / 2, y + 12, c.t(it.gloss), { size: 13, fill: INK2 }); y += 24; } y += 8; });
      if (S.s < n) {
        const it = C.items[S.s], wn = vibhakti.want(it), litI = wn[S.k];
        g += `<rect x="10" y="${y}" width="620" height="4" rx="2" fill="${LIT}"/>`; y += 14;
        const r = row(it, wn.slice(0, S.k), litI, y); g += r.svg; y += r.h;
        if (it.gloss) { g += tline(W / 2, y + 14, c.t(T2('Meaning: ', 'अर्थ: ')) + c.t(it.gloss), { size: 14, fill: INK2 }); y += 26; }
        g += tline(W / 2, y + 16, c.t(T2('Pick the job of the lit word on the right.', 'चमकते शब्द का काम दाईं ओर से चुनो।')), { size: 14, fill: SAFF }); y += 26;
      } else g += tline(W / 2, y + 26, c.t(T2('Every word has its job.', 'हर शब्द का काम मिल गया।')), { size: 17, fill: GOOD }), y += 44;
      c.set('scene', svgOpen(Math.max(y + 16, 200), g));
      c.meter('done', S.fin.length / n, `${S.fin.length} / ${n}`);
    },
    act(c, key) {
      const S = c.st, C = c.cfg;
      if (key === 'reset') { S.s = 0; S.k = 0; S.fin = []; c.say(''); c.emit('reset'); return; }
      if (S.s >= C.items.length) return;
      const it = C.items[S.s], wn = vibhakti.want(it), i = wn[S.k], t = key.slice(2), right = it.tags[i];
      if (!CASES[t]) return;
      if (t === right) {
        S.k++; c.emit('case:' + t);
        c.say(both((lg) => `${it.words[i]}: ${CASES[t].d[lg]}`));
        if (S.k === wn.length) {
          S.fin.push(S.s); S.s++; S.k = 0; c.emit('tagged:' + it.id);
          if (S.s === C.items.length) { c.emit('done'); c.record(T2('Named the job of every word.', 'हर शब्द का काम पहचान लिया।')); }
        }
      } else {
        c.emit('miss');
        c.say(both((lg) => NOTYET[lg] + `${t} = ${CASES[t].d[lg]}. ` + (lg === 'hi' ? `${it.words[i]} का अंत फिर से देखो।` : `Look again at the ending of ${it.words[i]}.`)));
      }
    },
    keys(cfg) { const I = Array.isArray(cfg.items) ? cfg.items : []; let ts = cfg.tagset; if (!Array.isArray(ts)) { try { ts = vibhakti.tagset(cfg); } catch (e) { ts = []; } } return { targets: ['k:*', 'reset'].concat(ts.map((t) => 'k:' + t)), events: ['done', 'miss', 'reset'].concat(I.map((x) => 'tagged:' + x.id), ts.map((t) => 'case:' + t)) }; },
  };

  const IMPL = { pairs, order, build, choose, vibhakti };
  Object.values(IMPL).forEach((m) => { m.input = () => {}; });
  const CSS = BASE_CSS + `
.${P}-scene{background:${PAPER}}
.${P}-tags{gap:6px}
.${P}-pop{animation:${P}-pop .45s ease-out}
@keyframes ${P}-pop{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.${P}-draw{stroke-dasharray:420;stroke-dashoffset:0;animation:${P}-draw .5s ease-out}
@keyframes ${P}-draw{from{stroke-dashoffset:420}to{stroke-dashoffset:0}}
.${P}-hit rect{transition:filter .15s}
.${P}-hit:hover rect{filter:brightness(.96)}
@media (prefers-reduced-motion:reduce){.${P}-pop,.${P}-draw{animation:none}}
`;

  // ---------------------------------------------------------------- validation
  const okId = (x) => isS(x) && /^[a-z0-9-]{1,30}$/.test(x);
  const isW = (x) => (isS(x) && DEV.test(x)) || isT(x);
  function ids(list, where, e) { const s = new Set(); list.forEach((x, i) => { if (!isO(x) || !okId(x.id)) e.push(`${where}[${i}].id: lowercase letters, digits, - (30 at most)`); else if (s.has(x.id)) e.push(`${where}: id ${x.id} twice`); else s.add(x.id); }); }
  function validate(c) {
    if (!isO(c)) return ['config must be an object'];
    const e = checkKeys(c, ['mode', 'task', 'pairs', 'items', 'tagset']);
    if (!MODES.includes(c.mode)) { e.push('mode: one of ' + MODES.join(', ')); return e; }
    if (c.task != null && !isT(c.task)) e.push('task: {en, hi}');
    if (c.mode === 'pairs' ? c.items != null : c.pairs != null) e.push(c.mode === 'pairs' ? 'items: not for pairs (use pairs)' : 'pairs: only for the pairs mode');
    if (c.tagset != null && c.mode !== 'vibhakti') e.push('tagset: only for the vibhakti mode');
    const arr = (k, a, b) => { if (!Array.isArray(c[k]) || c[k].length < a || c[k].length > b) { e.push(`${k}: ${a} to ${b} entries`); return false; } return true; };
    if (c.mode === 'pairs' && arr('pairs', 2, 10)) {
      ids(c.pairs, 'pairs', e);
      c.pairs.forEach((p, i) => { if (!isW(p.left)) e.push(`pairs[${i}].left: a Devanagari word or {en, hi}`); if (!isW(p.right)) e.push(`pairs[${i}].right: a Devanagari word or {en, hi}`); if (p.why != null && !isT(p.why)) e.push(`pairs[${i}].why: {en, hi}`); });
    }
    if (c.mode === 'order' && arr('items', 3, 8)) { ids(c.items, 'items', e); c.items.forEach((it, i) => { if (!isW(it.text)) e.push(`items[${i}].text: {en, hi}`); if (it.hint != null && !isT(it.hint)) e.push(`items[${i}].hint: {en, hi}`); }); }
    if (c.mode === 'build' && arr('items', 1, 6)) {
      ids(c.items, 'items', e);
      c.items.forEach((it, i) => {
        const w = `items[${i}]`;
        if (!isS(it.answer) || !DEV.test(it.answer)) { e.push(`${w}.answer: the sentence in Devanagari, words split by spaces`); return; }
        const ws = words(it);
        if (ws.length < 2 || ws.length > 8) e.push(`${w}.answer: 2 to 8 words`);
        if (it.free != null && typeof it.free !== 'boolean') e.push(`${w}.free: true or false`);
        if (it.extra != null) {
          if (!Array.isArray(it.extra) || it.extra.length > 3) e.push(`${w}.extra: up to 3 wrong forms`);
          else it.extra.forEach((x, k) => { if (!isO(x) || !isS(x.w) || !DEV.test(x.w) || !isT(x.why)) e.push(`${w}.extra[${k}]: { w (Devanagari), why: {en, hi} }`); else if (ws.includes(x.w)) e.push(`${w}.extra[${k}]: ${x.w} is a word of the answer`); });
        }
        ['gloss', 'rule'].forEach((k) => { if (it[k] != null && !isT(it[k])) e.push(`${w}.${k}: {en, hi}`); });
        if (!it.free && (it.extra || []).length === 0 && ws.length > 1 && shuffle(ws.length, 11 + i).every((v, k) => v === k)) e.push(`${w}: the tiles cannot be mixed up`);
      });
    }
    if (c.mode === 'choose' && arr('items', 1, 6)) {
      ids(c.items, 'items', e);
      c.items.forEach((it, i) => {
        const w = `items[${i}]`;
        if (!isS(it.sentence) || it.sentence.split('___').length !== 2 || !DEV.test(it.sentence)) e.push(`${w}.sentence: Devanagari with one gap ___`);
        if (!isT(it.task)) e.push(`${w}.task: {en, hi}`);
        if (!Array.isArray(it.options) || it.options.length < 2 || it.options.length > 4 || !it.options.every((o) => isS(o) && DEV.test(o)) || new Set(it.options).size !== it.options.length) { e.push(`${w}.options: 2 to 4 different Devanagari forms`); return; }
        if (!Number.isInteger(it.answer) || it.answer < 0 || it.answer >= it.options.length) e.push(`${w}.answer: the index of the right option`);
        if (!isT(it.why)) e.push(`${w}.why: {en, hi}`);
        if (it.gloss != null && !isT(it.gloss)) e.push(`${w}.gloss: {en, hi}`);
        if (it.wrong != null && (!Array.isArray(it.wrong) || it.wrong.length !== it.options.length || !it.wrong.every((x, k) => (k === it.answer ? x === '' : isT(x))))) e.push(`${w}.wrong: one {en, hi} per option, "" at the answer`);
      });
    }
    if (c.mode === 'vibhakti') {
      if (c.tagset != null && (!Array.isArray(c.tagset) || c.tagset.length < 2 || c.tagset.length > 8 || !c.tagset.every((t) => TAGS.includes(t)) || new Set(c.tagset).size !== c.tagset.length)) e.push('tagset: 2 to 8 of ' + TAGS.join(', '));
      if (arr('items', 1, 6)) {
        ids(c.items, 'items', e);
        c.items.forEach((it, i) => {
          const w = `items[${i}]`;
          if (!Array.isArray(it.words) || it.words.length < 2 || it.words.length > 8 || !it.words.every((x) => isS(x) && DEV.test(x))) { e.push(`${w}.words: 2 to 8 Devanagari words`); return; }
          if (!Array.isArray(it.tags) || it.tags.length !== it.words.length) { e.push(`${w}.tags: one tag (or "") per word`); return; }
          it.tags.forEach((t, k) => { if (t !== '' && !TAGS.includes(t)) e.push(`${w}.tags[${k}]: one of ${TAGS.join(', ')} or ""`); else if (t && Array.isArray(c.tagset) && !c.tagset.includes(t)) e.push(`${w}.tags[${k}]: ${t} is not in the tagset`); });
          if (!it.tags.some(Boolean)) e.push(`${w}.tags: tag at least one word`);
          if (it.gloss != null && !isT(it.gloss)) e.push(`${w}.gloss: {en, hi}`);
        });
      }
    }
    return e;
  }

  NCA_T.register({
    id: TID,
    css: CSS,
    validate,
    keys(c) { const M = IMPL[c && c.mode]; if (!M) return { targets: [], events: [] }; try { return M.keys(c); } catch (err) { return { targets: [], events: [] }; } },
    demo: {
      mode: 'vibhakti', task: T2('Name the job of each word', 'हर शब्द का काम पहचानो'),
      items: [
        { id: 's1', words: ['बालकः', 'विद्यालयं', 'गच्छति'], tags: ['प्रथमा', 'द्वितीया', 'क्रिया'], gloss: T2('The boy goes to school.', 'बालक विद्यालय जाता है।') },
        { id: 's2', words: ['माता', 'बालिकायै', 'फलं', 'ददाति'], tags: ['प्रथमा', 'चतुर्थी', 'द्वितीया', 'क्रिया'], gloss: T2('The mother gives a fruit to the girl.', 'माँ बालिका को फल देती है।') },
      ],
    },
    modes: MODES,
    mount(root, config, api) { return mountKit(root, config, api, IMPL); },
  });
})();
