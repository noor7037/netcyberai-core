// Template: Bhasha, the language workbench (Class 7 Hindi; works for any language a lab writes in).
// One engine for the word and sentence work of a language lesson, built so every guided step can be done in the real
// engine: all taps share the key family "pick:*", so a do step with target "pick:*" lets the child finish the task,
// and a do step with one exact key ("pick:l:gurus", "pick:<id>") guides a single tap.
//   pairs  : tap a word on the left, then its partner on the right (meaning, synonym, standard form ...).
//   groups : tap a card, then the group it belongs to; every card explains itself once placed.
//   order  : tap the cards in the order things happen; a card that is not next stays and says so.
//   frame  : a page with labelled places (title, introduction, body ...); tap a piece, then its place.
//   build  : tap word tiles to build a sentence; a tile that cannot come next is sent back with a hint.
//   spot   : tap the words in a sentence that do a job (the verb, the describing word, the question word ...).
// Config: { mode, lang?: 'hi'|'en'|'sa', task?: {en,hi}, pairs? | bins?+cards? | items? | slots?+parts? }
(function () {
  'use strict';
  const P = 'hb', TID = 'bhasha';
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

  // ================================================================= Bhasha: the language workbench (Class 7)
  // Every task is one tap at a time and the template checks each tap itself, so a guided step can name one exact
  // card ("r:amma") to show the way, or a whole family ("r:*") to let the child finish the task alone.
  //   pairs  : the lit word on the left waits; tap its partner on the right. A line joins them.
  //   groups : one card waits on top; tap the group it belongs to. A wrong group explains the card.
  //   order  : a story map. Tap the event that comes next; it lands on the next stop of the road.
  //   frame  : a writing frame. The lit part of the page asks for its piece; tap the piece that belongs there.
  //   build  : tap the word tiles in order to build a sentence; finished sentences show the parts of the sentence.
  //   spot   : tap every word in the sentence that does the asked job (the verb, the describing word ...).
  const MODES = ['pairs', 'groups', 'order', 'frame', 'build', 'spot'];
  const W = 640;
  const PAPER = '#FFF8EC', INK = '#1E293B', INK2 = '#475569', LINE = '#CBD5E1', LIT = '#F59E0B', GOOD = '#0F766E', GOODT = '#CCFBF1', SOFT = '#FFFFFF';
  const isO = (x) => x && typeof x === 'object' && !Array.isArray(x);
  const isT = (x) => isO(x) && typeof x.en === 'string' && typeof x.hi === 'string' && x.en.trim() && x.hi.trim();
  const isS = (x) => typeof x === 'string' && x.trim().length > 0;
  // The label of a card in one language: its fixed word (the language item, same in both languages) or its text.
  const lab1 = (o, lang) => (o.word ? o.word : o.text ? (o.text[lang] || o.text.en) : '');
  const gloss1 = (o, lang) => { if (!o.word || !o.text) return ''; const g = o.text[lang] || o.text.en; return g === o.word ? '' : g; }; // the Hindi item stays; its gloss helps (none when it would repeat the item)
  const both = (fn) => ({ en: fn('en'), hi: fn('hi') });
  // Lines of about n characters, split at spaces (a long word stays whole).
  function lines(s, n) { const out = []; String(s).split(/\s+/).filter(Boolean).forEach((w) => { const l = out[out.length - 1]; if (l != null && (l + ' ' + w).length <= n) out[out.length - 1] = l + ' ' + w; else out.push(w); }); return out.length ? out : ['']; }
  const tline = (x, y, s, o) => svgText(x, y, s, o);
  function tblock(x, y, arr, o) { o = o || {}; const lh = (o.size || 15) + 4; return arr.map((l, i) => tline(x, y + i * lh, l, o)).join(''); }
  // A card: rounded box with the word (bold) and its gloss (smaller) wrapped inside. Returns { svg, h }.
  function cardMeasure(o, lang, wd, size) {
    const n = Math.max(8, Math.floor((wd - 20) / (size * 0.6)));
    const a = lines(lab1(o, lang), n), g = gloss1(o, lang) ? lines(gloss1(o, lang), Math.floor(n * 1.12)) : [];
    return { a, g, h: 14 + a.length * (size + 4) + g.length * (size + 1) + (g.length ? 2 : 0) };
  }
  function card(key, label, o, lang, x, y, wd, opt) {
    opt = opt || {};
    const size = opt.size || 15, m = cardMeasure(o, lang, wd, size), h = opt.h || m.h;
    const fill = opt.fill || SOFT, stroke = opt.stroke || LINE, sw = opt.sw || 2;
    const top = y + (h - m.h) / 2 + size + 5;
    const inner = `<rect x="${x}" y="${y}" width="${wd}" height="${h}" rx="12" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${opt.dash ? ' stroke-dasharray="6 5"' : ''}/>` +
      tblock(x + wd / 2, top, m.a, { size, fill: opt.ink || INK, w: 800 }) +
      (m.g.length ? tblock(x + wd / 2, top + m.a.length * (size + 4) + 1, m.g, { size: size - 2, fill: opt.ink2 || INK2, w: 600 }) : '');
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
  const svgOpen = (h, inner) => `<svg class="${P}-svg" viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc('Language workbench')}" xmlns="http://www.w3.org/2000/svg"><rect width="${W}" height="${h}" fill="${PAPER}"/>${inner}</svg>`;
  function side(c, title, prog) {
    const t = c.t, task = c.cfg.task;
    return `<p class="${P}-h">${esc(t(task || title))}</p>${meter('done', t(prog))}<div class="${P}-row">${btn('reset', t(T2('Start again', 'फिर से शुरू करो')), { cls: 'alt', icon: ICON.reset })}</div>`;
  }
  const MISS = T2('Not this one. ', 'यह नहीं। ');

  // ---------------------------------------------------------------- pairs
  const pairs = {
    init(cfg) { return { done: [], order: shuffle(cfg.pairs.length, 3) }; },
    lit(c) { return c.cfg.pairs.find((p) => !c.st.done.includes(p.id)); },
    view(c) {
      return { scene: `<div data-d="scene"></div>`, side: side(c, T2('Match each word with its partner', 'हर शब्द को उसके जोड़ीदार से मिलाओ'), T2('Pairs joined', 'जुड़े जोड़े')) };
    },
    layout(c, lang) {
      const P2 = c.cfg.pairs, cw = 272;
      const hs = P2.map((p) => Math.max(cardMeasure(p.a, lang, cw, 15).h, cardMeasure(p.b, lang, cw, 15).h, 46));
      const ys = []; let y = 46; hs.forEach((h) => { ys.push(y); y += h + 12; });
      return { cw, hs, ys, H: y + 14 };
    },
    refresh(c) {
      const S = c.st, P2 = c.cfg.pairs, lang = c.api.lang() === 'hi' ? 'hi' : 'en';
      const Lo = pairs.layout(c, lang), lit = pairs.lit(c);
      let g = tline(166, 30, c.t(T2('Word', 'शब्द')), { size: 14, fill: INK2 }) + tline(474, 30, c.t(T2('Tap its partner', 'जोड़ीदार चुनो')), { size: 14, fill: INK2 });
      // lines for joined pairs (drawn first, under the cards)
      P2.forEach((p, i) => {
        if (!S.done.includes(p.id)) return;
        const j = S.order.indexOf(i), y1 = Lo.ys[i] + Lo.hs[i] / 2, y2 = Lo.ys[j] + Lo.hs[j] / 2;
        g += `<path d="M${30 + Lo.cw} ${y1}C${320} ${y1} ${320} ${y2} ${338} ${y2}" fill="none" stroke="${GOOD}" stroke-width="4" stroke-linecap="round" class="${P}-draw"/>`;
      });
      P2.forEach((p, i) => {
        const on = lit && lit.id === p.id, ok = S.done.includes(p.id);
        g += card(null, '', p.a, lang, 30, Lo.ys[i], Lo.cw, { h: Lo.hs[i], fill: ok ? GOODT : on ? '#FEF3C7' : SOFT, stroke: ok ? GOOD : on ? LIT : LINE, sw: on ? 4 : 2, cls: on ? `${P}-pulse` : '' });
      });
      S.order.forEach((i, j) => {
        const p = P2[i], ok = S.done.includes(p.id);
        g += card('r:' + p.id, lab1(p.b, lang), p.b, lang, 338, Lo.ys[j], Lo.cw, { h: Lo.hs[j], fill: ok ? GOODT : SOFT, stroke: ok ? GOOD : '#94A3B8' });
      });
      c.set('scene', svgOpen(Lo.H, g));
      c.meter('done', S.done.length / P2.length, `${S.done.length} / ${P2.length}`);
    },
    act(c, key) {
      const S = c.st, P2 = c.cfg.pairs;
      if (key === 'reset') { S.done = []; c.say(''); c.emit('reset'); return; }
      const id = key.slice(2), p = P2.find((x) => x.id === id), lit = pairs.lit(c);
      if (!p || S.done.includes(id)) { if (p) c.say(T2('This one is already joined.', 'यह पहले से जुड़ा है।')); return; }
      if (!lit) return;
      if (id === lit.id) {
        S.done.push(id); c.emit('matched:' + id);
        c.say(both((lg) => `${lab1(p.a, lg)} → ${lab1(p.b, lg)}. ${p.why ? p.why[lg] : ''}`.trim()));
        if (S.done.length === P2.length) { c.emit('all-matched'); c.record(T2('Joined every pair.', 'सारे जोड़े मिला दिए।')); }
      } else {
        c.emit('miss');
        c.say(both((lg) => `${MISS[lg]}${lg === 'hi' ? `"${lab1(p.b, lg)}" का जोड़ीदार "${lab1(p.a, lg)}" है।` : `"${lab1(p.b, lg)}" goes with "${lab1(p.a, lg)}".`}`));
      }
    },
    input() {},
    keys(cfg) { const ids = (cfg.pairs || []).map((p) => p.id); return { targets: ['r:*', 'reset'].concat(ids.map((x) => 'r:' + x)), events: ['all-matched', 'miss', 'reset'].concat(ids.map((x) => 'matched:' + x)) }; },
  };

  // ---------------------------------------------------------------- groups
  const groups = {
    init(cfg) { return { done: [], order: cfg.cards.map((_, i) => i) }; }, // cards come one at a time in the lab's own order
    cur(c) { const S = c.st; const i = S.order.find((k) => !S.done.includes(c.cfg.cards[k].id)); return i == null ? null : c.cfg.cards[i]; },
    view(c) { return { scene: `<div data-d="scene"></div>`, side: side(c, T2('Put each card in its group', 'हर कार्ड को उसके समूह में रखो'), T2('Cards placed', 'रखे गए कार्ड')) }; },
    refresh(c) {
      const S = c.st, C = c.cfg, lang = c.api.lang() === 'hi' ? 'hi' : 'en', nb = C.bins.length;
      const bw = Math.floor((W - 24 - (nb - 1) * 12) / nb), chipSize = 13;
      const cur = groups.cur(c);
      const top = cur ? cardMeasure(cur, lang, 420, 17).h : 50;
      const per = C.bins.map((b) => C.cards.filter((k) => k.bin === b.id));
      const need = Math.max(...per.map((list) => list.reduce((s, k) => s + cardMeasure(k, lang, bw - 16, chipSize).h + 6, 0)));
      const biny = 40 + Math.max(top, 50) + 26, H = biny + 52 + need + 20;
      let g = cur ? card(null, '', cur, lang, 110, 30, 420, { size: 17, stroke: LIT, sw: 4, fill: '#FEF3C7', cls: `${P}-pulse` })
        : tline(W / 2, 62, c.t(T2('Every card has its group.', 'हर कार्ड अपने समूह में है।')), { size: 17, fill: GOOD });
      g += tline(W / 2, biny - 8, c.t(T2('Tap the group this card belongs to', 'यह कार्ड किस समूह का है? उस पर टैप करो')), { size: 13, fill: INK2 });
      C.bins.forEach((b, i) => {
        const x = 12 + i * (bw + 12);
        let inner = `<rect x="${x}" y="${biny}" width="${bw}" height="${H - biny - 12}" rx="14" fill="#F1F5F9" stroke="#64748B" stroke-width="2"/>` +
          `<rect x="${x}" y="${biny}" width="${bw}" height="44" rx="14" fill="${['#1D4ED8', '#B45309', '#7C3AED', '#0F766E'][i % 4]}"/>` +
          tblock(x + bw / 2, biny + 20, lines(b.word || c.t(b.name), Math.floor(bw / 9)).slice(0, 2), { size: 14, fill: '#fff', w: 800 });
        let y = biny + 52;
        per[i].filter((k) => S.done.includes(k.id)).forEach((k) => { const m = cardMeasure(k, lang, bw - 16, chipSize); inner += card(null, '', k, lang, x + 8, y, bw - 16, { size: chipSize, fill: GOODT, stroke: GOOD, cls: `${P}-pop` }); y += m.h + 6; });
        g += hit('bin:' + b.id, b.word || c.t(b.name), inner);
      });
      c.set('scene', svgOpen(H, g));
      c.meter('done', S.done.length / C.cards.length, `${S.done.length} / ${C.cards.length}`);
    },
    act(c, key) {
      const S = c.st, C = c.cfg;
      if (key === 'reset') { S.done = []; c.say(''); c.emit('reset'); return; }
      const cur = groups.cur(c); if (!cur) return;
      const bin = C.bins.find((b) => 'bin:' + b.id === key); if (!bin) return;
      if (cur.bin === bin.id) {
        S.done.push(cur.id); c.emit('sorted:' + cur.id); c.emit('into:' + bin.id);
        c.say(both((lg) => `${lab1(cur, lg)}: ${cur.why[lg]}`));
        if (S.done.length === C.cards.length) { c.emit('all-sorted'); c.record(T2('Sorted every card.', 'सारे कार्ड छाँट दिए।')); }
      } else { c.emit('miss'); c.say(both((lg) => `${MISS[lg]}${cur.why[lg]}`)); }
    },
    input() {},
    keys(cfg) { const b = (cfg.bins || []).map((x) => x.id), k = (cfg.cards || []).map((x) => x.id); return { targets: ['bin:*', 'reset'].concat(b.map((x) => 'bin:' + x)), events: ['all-sorted', 'miss', 'reset'].concat(k.map((x) => 'sorted:' + x), b.map((x) => 'into:' + x)) }; },
  };

  // ---------------------------------------------------------------- order (story map)
  const order = {
    init(cfg) { return { done: [], order: shuffle(cfg.items.length, 7) }; },
    view(c) { return { scene: `<div data-d="scene"></div>`, side: side(c, T2('Tap what happens next', 'आगे क्या होता है? उस पर टैप करो'), T2('Stops on the map', 'नक्शे के पड़ाव')) }; },
    refresh(c) {
      const S = c.st, I = c.cfg.items, n = I.length, lang = c.api.lang() === 'hi' ? 'hi' : 'en', cw = 282, size = 14;
      const hs = I.map((it) => Math.max(cardMeasure(it, lang, cw, size).h, 40));
      const tray = []; let y = 40; S.order.forEach((i) => { tray.push(y); y += hs[i] + 8; });
      const stopH = I.map((it) => Math.max(cardMeasure(it, lang, 240, 13).h, 38));
      const sy = []; let y2 = 40; stopH.forEach((h) => { sy.push(y2); y2 += h + 8; });
      const H = Math.max(y, y2) + 16;
      let g = tline(157, 26, c.t(T2('Events (mixed up)', 'घटनाएँ (उलझी हुई)')), { size: 13, fill: INK2 }) + tline(480, 26, c.t(T2('Story map', 'कहानी-नक्शा')), { size: 13, fill: INK2 });
      // the road: a dashed path through the stops
      const pts = sy.map((v, i) => [i % 2 ? 368 : 346, v + stopH[i] / 2]);
      g += `<path d="M${pts.map((p) => p.join(' ')).join(' L')}" fill="none" stroke="#D6B98C" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<path d="M${pts.map((p) => p.join(' ')).join(' L')}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="7 7"/>`;
      I.forEach((it, i) => {
        const on = i < S.done.length, [px, py] = pts[i];
        g += `<circle cx="${px}" cy="${py}" r="14" fill="${on ? GOOD : '#fff'}" stroke="${on ? GOOD : '#B08950'}" stroke-width="3"/>` + tline(px, py + 5, String(i + 1), { size: 14, fill: on ? '#fff' : '#7C5A2A' });
        if (on) g += card(null, '', it, lang, 386, sy[i], 240, { size: 13, h: stopH[i], fill: GOODT, stroke: GOOD, cls: i === S.done.length - 1 ? `${P}-pop` : '' });
        else g += `<rect x="386" y="${sy[i]}" width="240" height="${stopH[i]}" rx="12" fill="none" stroke="${i === S.done.length ? LIT : LINE}" stroke-width="2" stroke-dasharray="6 5"/>`;
      });
      if (S.done.length) { const [wx, wy] = pts[S.done.length - 1]; g += `<g class="${P}-pop" aria-hidden="true"><circle cx="${wx - 34}" cy="${wy - 8}" r="7" fill="#EA580C"/><path d="M${wx - 34} ${wy - 1}v12M${wx - 40} ${wy + 4}h12" stroke="#EA580C" stroke-width="3" stroke-linecap="round"/></g>`; }
      S.order.forEach((i, j) => {
        const it = I[i], on = S.done.includes(it.id);
        g += on ? `<rect x="16" y="${tray[j]}" width="${cw}" height="${hs[i]}" rx="12" fill="none" stroke="${LINE}" stroke-width="2" stroke-dasharray="4 6"/>`
          : card('card:' + it.id, lab1(it, lang), it, lang, 16, tray[j], cw, { size, h: hs[i], stroke: '#94A3B8' });
      });
      c.set('scene', svgOpen(H, g));
      c.meter('done', S.done.length / n, `${S.done.length} / ${n}`);
    },
    act(c, key) {
      const S = c.st, I = c.cfg.items;
      if (key === 'reset') { S.done = []; c.say(''); c.emit('reset'); return; }
      const it = I.find((x) => 'card:' + x.id === key); if (!it || S.done.includes(it.id)) return;
      const next = I[S.done.length];
      if (next && it.id === next.id) {
        S.done.push(it.id); c.emit('placed:' + it.id);
        c.say(both((lg) => (lg === 'hi' ? `पड़ाव ${S.done.length}: ${lab1(it, lg)}` : `Stop ${S.done.length}: ${lab1(it, lg)}`)));
        if (S.done.length === I.length) { c.emit('ordered'); c.record(T2('Put the whole story in order.', 'पूरी कहानी क्रम से लगा दी।')); }
      } else {
        c.emit('miss');
        const hint = it.hint ? it.hint : null;
        c.say(both((lg) => (lg === 'hi' ? 'अभी नहीं। इससे पहले कुछ और होता है।' : 'Not yet. Something else happens before this.') + (hint ? ' ' + hint[lg] : '')));
      }
    },
    input() {},
    keys(cfg) { const k = (cfg.items || []).map((x) => x.id); return { targets: ['card:*', 'reset'].concat(k.map((x) => 'card:' + x)), events: ['ordered', 'miss', 'reset'].concat(k.map((x) => 'placed:' + x)) }; },
  };

  // ---------------------------------------------------------------- frame (writing frame)
  const frame = {
    init(cfg) {
      const so = cfg.slots.map((s) => s.id);
      const queue = cfg.parts.slice().sort((a, b) => so.indexOf(a.slot) - so.indexOf(b.slot));
      return { done: [], queue: queue.map((p) => p.id), order: shuffle(cfg.parts.length, 9) };
    },
    litSlot(c) { const S = c.st, id = S.queue.find((q) => !S.done.includes(q)); if (!id) return null; const p = c.cfg.parts.find((x) => x.id === id); return c.cfg.slots.find((s) => s.id === p.slot); },
    view(c) { return { scene: `<div data-d="scene"></div>`, side: side(c, T2('Build the page part by part', 'पन्ने को हिस्सा-हिस्सा बनाओ'), T2('Parts in place', 'जगह पर लगे हिस्से')) }; },
    refresh(c) {
      const S = c.st, C = c.cfg, lang = c.api.lang() === 'hi' ? 'hi' : 'en', cw = 268, size = 14, pw = 300, px = 324;
      const hs = C.parts.map((p) => cardMeasure(p, lang, cw, size).h);
      const tray = []; let y = 40; S.order.forEach((i) => { tray.push(y); y += hs[i] + 8; });
      const lit = frame.litSlot(c);
      // the page: each slot is a labelled box sized for its pieces
      let pg = ''; let y2 = 58;
      C.slots.forEach((s) => {
        const mine = C.parts.filter((p) => p.slot === s.id);
        const inner = mine.reduce((a, p) => a + cardMeasure(p, lang, pw - 28, 13).h + 4, 0);
        const h = 26 + inner + 6, on = lit && lit.id === s.id;
        pg += `<rect x="${px + 12}" y="${y2}" width="${pw - 24}" height="${h}" rx="8" fill="${on ? '#FEF3C7' : '#FFFFFF'}" stroke="${on ? LIT : LINE}" stroke-width="${on ? 3 : 1.5}"${on ? ` class="${P}-pulse"` : ''}/>` +
          tline(px + 22, y2 + 18, c.t(s.name), { size: 13, fill: on ? '#92400E' : INK2, anchor: 'start', w: 800 });
        let yy = y2 + 26;
        mine.forEach((p) => { const m = cardMeasure(p, lang, pw - 28, 13); if (S.done.includes(p.id)) pg += card(null, '', p, lang, px + 14, yy, pw - 28, { size: 13, fill: GOODT, stroke: GOOD, cls: `${P}-pop` }); yy += m.h + 4; });
        y2 += h + 8;
      });
      const H = Math.max(y, y2 + 10) + 10;
      let g = tline(150, 26, c.t(T2('Pieces', 'टुकड़े')), { size: 13, fill: INK2 }) +
        `<rect x="${px}" y="14" width="${pw}" height="${H - 24}" rx="6" fill="#FFFFFF" stroke="#94A3B8" stroke-width="2"/>` +
        `<rect x="${px}" y="14" width="${pw}" height="34" rx="6" fill="#E0E7FF"/>` + tline(px + pw / 2, 37, c.t(C.kind), { size: 15, fill: '#3730A3', w: 800 }) + pg;
      S.order.forEach((i, j) => {
        const p = C.parts[i], on = S.done.includes(p.id);
        g += on ? `<rect x="16" y="${tray[j]}" width="${cw}" height="${hs[i]}" rx="12" fill="none" stroke="${LINE}" stroke-width="2" stroke-dasharray="4 6"/>`
          : card('piece:' + p.id, lab1(p, lang), p, lang, 16, tray[j], cw, { size, h: hs[i], stroke: '#94A3B8' });
      });
      c.set('scene', svgOpen(H, g));
      c.meter('done', S.done.length / C.parts.length, `${S.done.length} / ${C.parts.length}`);
    },
    act(c, key) {
      const S = c.st, C = c.cfg;
      if (key === 'reset') { S.done = []; c.say(''); c.emit('reset'); return; }
      const p = C.parts.find((x) => 'piece:' + x.id === key); if (!p || S.done.includes(p.id)) return;
      const lit = frame.litSlot(c); if (!lit) return;
      const mine = C.slots.find((s) => s.id === p.slot);
      if (p.slot === lit.id) {
        S.done.push(p.id); c.emit('put:' + p.id);
        const left = C.parts.filter((x) => x.slot === lit.id && !S.done.includes(x.id)).length;
        if (!left) c.emit('filled:' + lit.id);
        c.say(both((lg) => (lg === 'hi' ? `सही: यह ${lit.name.hi} का हिस्सा है।` : `Right: this belongs in the ${lit.name.en}.`) + (p.why ? ' ' + p.why[lg] : '')));
        if (S.done.length === C.parts.length) { c.emit('complete'); c.record(T2('Built the whole page.', 'पूरा पन्ना बना लिया।')); }
      } else {
        c.emit('miss');
        c.say(both((lg) => (lg === 'hi' ? `अभी नहीं। यह ${mine.name.hi} का हिस्सा है; पन्ने को अभी ${lit.name.hi} चाहिए।` : `Not yet. This piece is the ${mine.name.en}; the page needs its ${lit.name.en} now.`)));
      }
    },
    input() {},
    keys(cfg) { const s = (cfg.slots || []).map((x) => x.id), p = (cfg.parts || []).map((x) => x.id); return { targets: ['piece:*', 'reset'].concat(p.map((x) => 'piece:' + x)), events: ['complete', 'miss', 'reset'].concat(p.map((x) => 'put:' + x), s.map((x) => 'filled:' + x)) }; },
  };

  // ---------------------------------------------------------------- build (sentence from tiles)
  const tileW = (s) => Math.max(54, String(s).length * 10 + 24);
  function flow(words, x0, maxw, gap) { const pos = []; let x = x0, row = 0; words.forEach((w) => { const tw = tileW(w); if (x + tw > x0 + maxw && x > x0) { x = x0; row++; } pos.push([x, row, tw]); x += tw + gap; }); return { pos, rows: row + 1 }; }
  const build = {
    init(cfg) { return { s: 0, got: [], fin: [], orders: cfg.sentences.map((s, i) => shuffle(s.words.length, 11 + i)) }; },
    view(c) { return { scene: `<div data-d="scene"></div>`, side: side(c, T2('Tap the words in order to build the sentence', 'शब्दों को क्रम से टैप करके वाक्य बनाओ'), T2('Sentences built', 'बने वाक्य')) }; },
    refresh(c) {
      const S = c.st, C = c.cfg, n = C.sentences.length;
      let g = '', y = 24;
      // finished sentences, each word with its part of the sentence under it
      S.fin.forEach((k) => {
        const sn = C.sentences[k], f = flow(sn.words, 20, 600, 8);
        sn.words.forEach((w, i) => { const [x, r, tw] = f.pos[i]; const yy = y + r * 54; g += `<rect x="${x}" y="${yy}" width="${tw}" height="32" rx="8" fill="${GOODT}" stroke="${GOOD}" stroke-width="2"/>` + tline(x + tw / 2, yy + 22, w, { size: 16, fill: INK }); if (sn.roles && sn.roles[i]) g += tline(x + tw / 2, yy + 47, c.t(sn.roles[i]), { size: 13, fill: '#0F766E', w: 700 }); });
        y += f.rows * 54 + 10;
      });
      if (S.s < n) {
        const sn = C.sentences[S.s], ord = S.orders[S.s];
        // the sentence line being built
        g += `<rect x="12" y="${y}" width="616" height="${46}" rx="12" fill="#FFFFFF" stroke="${LIT}" stroke-width="3"/>`;
        let x = 22; S.got.forEach((i) => { const w = sn.words[i], tw = tileW(w); g += `<g class="${P}-pop"><rect x="${x}" y="${y + 7}" width="${tw}" height="32" rx="8" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2"/>${tline(x + tw / 2, y + 29, w, { size: 16, fill: INK })}</g>`; x += tw + 6; });
        if (!S.got.length) g += tline(W / 2, y + 29, c.t(T2('Your sentence grows here', 'तुम्हारा वाक्य यहाँ बनेगा')), { size: 14, fill: '#94A3B8' });
        y += 60;
        if (sn.gloss) { g += tline(W / 2, y + 2, c.t(T2('Meaning: ', 'अर्थ: ')) + c.t(sn.gloss), { size: 13, fill: INK2 }); y += 16; }
        const words = ord.map((i) => sn.words[i]), f = flow(words, 20, 600, 10);
        ord.forEach((i, j) => { const [tx0, r, tw] = f.pos[j], yy = y + 8 + r * 50; const used = S.got.includes(i); g += used ? `<rect x="${tx0}" y="${yy}" width="${tw}" height="38" rx="9" fill="none" stroke="${LINE}" stroke-dasharray="4 5" stroke-width="2"/>` : hit('tile:' + j, sn.words[i], `<rect x="${tx0}" y="${yy}" width="${tw}" height="38" rx="9" fill="#FFFFFF" stroke="#475569" stroke-width="2"/>${tline(tx0 + tw / 2, yy + 25, sn.words[i], { size: 17, fill: INK })}`); });
        y += 8 + f.rows * 50;
      } else g += tline(W / 2, y + 24, c.t(T2('Every sentence is built.', 'सारे वाक्य बन गए।')), { size: 17, fill: GOOD });
      c.set('scene', svgOpen(Math.max(y + 40, 240), g));
      c.meter('done', S.fin.length / n, `${S.fin.length} / ${n}`);
    },
    act(c, key) {
      const S = c.st, C = c.cfg;
      if (key === 'reset') { S.s = 0; S.got = []; S.fin = []; c.say(''); c.emit('reset'); return; }
      if (S.s >= C.sentences.length) return;
      const sn = C.sentences[S.s], ord = S.orders[S.s], j = +key.slice(5), i = ord[j];
      if (i == null || S.got.includes(i)) return;
      const want = sn.words[S.got.length];
      if (sn.words[i] === want) {
        // a repeated word: take the copy that stands at the wanted place
        const at = sn.words.findIndex((w, k) => w === want && !S.got.includes(k));
        S.got.push(at === -1 ? i : at); c.emit('tile-ok');
        if (S.got.length === sn.words.length) {
          S.fin.push(S.s); S.s++; S.got = []; c.emit('built:' + S.s);
          c.say(both((lg) => sn.words.join(' ') + (sn.note ? ' ' + sn.note[lg] : '')));
          if (S.s === C.sentences.length) { c.emit('built'); c.record(T2('Built every sentence.', 'सारे वाक्य बना लिए।')); }
        } else c.say('');
      } else { c.emit('miss'); c.say(both((lg) => `"${sn.words[i]}" ` + (lg === 'hi' ? 'अभी नहीं आता। ' : 'does not come next. ') + (sn.hint ? sn.hint[lg] : (lg === 'hi' ? 'अब तक बने हिस्से को पढ़ो: आगे कौन-सा शब्द बैठेगा?' : 'Read what you have so far: which word fits next?')))); }
    },
    input() {},
    keys(cfg) { const s = cfg.sentences || [], mx = Math.max(0, ...s.map((x) => (x.words || []).length)); const t = ['tile:*', 'reset']; for (let i = 0; i < mx; i++) t.push('tile:' + i); return { targets: t, events: ['built', 'tile-ok', 'miss', 'reset'].concat(s.map((x, i) => 'built:' + (i + 1))) }; },
  };

  // ---------------------------------------------------------------- spot (find the words that do a job)
  const spot = {
    init() { return { s: 0, found: [], fin: [] }; },
    view(c) { return { scene: `<div data-d="scene"></div>`, side: side(c, T2('Tap every word that does the job', 'काम करने वाले हर शब्द पर टैप करो'), T2('Sentences done', 'पूरे वाक्य')) }; },
    refresh(c) {
      const S = c.st, C = c.cfg, n = C.sentences.length, role = c.t(C.role);
      let g = `<rect x="12" y="10" width="616" height="34" rx="17" fill="#E0E7FF"/>` + tline(W / 2, 33, c.t(T2('Find: ', 'खोजो: ')) + role, { size: 15, fill: '#3730A3', w: 800 }), y = 58;
      S.fin.forEach((k) => {
        const sn = C.sentences[k], f = flow(sn.words, 20, 600, 8);
        sn.words.forEach((w, i) => { const [x, r, tw] = f.pos[i], yy = y + r * 50, on = sn.find.includes(i); g += `<rect x="${x}" y="${yy}" width="${tw}" height="30" rx="8" fill="${on ? GOODT : '#FFFFFF'}" stroke="${on ? GOOD : LINE}" stroke-width="2"/>` + tline(x + tw / 2, yy + 21, w, { size: 15, fill: INK }) + (on ? tline(x + tw / 2, yy + 44, C.short ? c.t(C.short) : '✓', { size: 13, fill: GOOD }) : ''); });
        y += f.rows * 50 + 8;
      });
      if (S.s < n) {
        const sn = C.sentences[S.s], f = flow(sn.words, 20, 600, 10);
        g += `<rect x="10" y="${y - 6}" width="620" height="${f.rows * 60 + 16}" rx="14" fill="#FFFFFF" stroke="${LIT}" stroke-width="3"/>`;
        sn.words.forEach((w, i) => {
          const [x, r, tw] = f.pos[i], yy = y + 4 + r * 60, on = S.found.includes(i);
          const inner = `<rect x="${x}" y="${yy}" width="${tw}" height="38" rx="9" fill="${on ? GOODT : '#F8FAFC'}" stroke="${on ? GOOD : '#475569'}" stroke-width="2"/>${tline(x + tw / 2, yy + 25, w, { size: 17, fill: INK })}` + (on ? tline(x + tw / 2, yy + 54, C.short ? c.t(C.short) : '✓', { size: 13, fill: GOOD }) : '');
          g += on ? `<g class="${P}-pop">${inner}</g>` : hit('w:' + i, w, inner);
        });
        y += f.rows * 60 + 24;
      } else g += tline(W / 2, y + 20, c.t(T2('All found.', 'सब मिल गए।')), { size: 17, fill: GOOD });
      c.set('scene', svgOpen(Math.max(y + 30, 220), g));
      c.meter('done', S.fin.length / n, `${S.fin.length} / ${n}`);
    },
    act(c, key) {
      const S = c.st, C = c.cfg;
      if (key === 'reset') { S.s = 0; S.found = []; S.fin = []; c.say(''); c.emit('reset'); return; }
      if (S.s >= C.sentences.length) return;
      const sn = C.sentences[S.s], i = +key.slice(2); if (!(i >= 0 && i < sn.words.length) || S.found.includes(i)) return;
      if (sn.find.includes(i)) {
        S.found.push(i); c.emit('found');
        if (S.found.length === sn.find.length) {
          S.fin.push(S.s); S.s++; S.found = []; c.emit('spotted:' + S.s);
          c.say(both((lg) => (sn.why ? sn.why[lg] : (lg === 'hi' ? 'इस वाक्य में सब मिल गए।' : 'Found them all in this sentence.'))));
          if (S.s === C.sentences.length) { c.emit('all-found'); c.record(T2('Found every word asked for.', 'माँगे गए सारे शब्द खोज लिए।')); }
        } else c.say(both((lg) => (lg === 'hi' ? `"${sn.words[i]}" सही। और भी है।` : `"${sn.words[i]}" is right. There is more.`)));
      } else { c.emit('miss'); c.say(both((lg) => `"${sn.words[i]}" ` + (lg === 'hi' ? `${C.role.hi} नहीं है। ` : `is not a ${C.role.en}. `) + (C.hint ? C.hint[lg] : ''))); }
    },
    input() {},
    keys(cfg) { const s = cfg.sentences || [], mx = Math.max(0, ...s.map((x) => (x.words || []).length)); const t = ['w:*', 'reset']; for (let i = 0; i < mx; i++) t.push('w:' + i); return { targets: t, events: ['all-found', 'found', 'miss', 'reset'].concat(s.map((x, i) => 'spotted:' + (i + 1))) }; },
  };

  const IMPL = { pairs, groups, order, frame, build, spot };
  const CSS = BASE_CSS + `
.${P}-scene{background:${PAPER}}
.${P}-pop{animation:${P}-pop .45s ease-out}
@keyframes ${P}-pop{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.${P}-draw{stroke-dasharray:420;stroke-dashoffset:0;animation:${P}-draw .5s ease-out}
@keyframes ${P}-draw{from{stroke-dashoffset:420}to{stroke-dashoffset:0}}
.${P}-hit rect{transition:filter .15s}
.${P}-hit:hover rect{filter:brightness(.97)}
@media (prefers-reduced-motion:reduce){.${P}-pop,.${P}-draw{animation:none}}
`;

  // ---------------------------------------------------------------- validation
  function vCard(o, where, e, needWhy) {
    if (!isO(o)) { e.push(where + ': must be an object'); return; }
    if (o.word != null && !isS(o.word)) e.push(where + '.word: a non-empty string');
    if (o.text != null && !isT(o.text)) e.push(where + '.text: {en, hi}');
    if (o.word == null && o.text == null) e.push(where + ': needs word or text');
    if (needWhy && !isT(o.why)) e.push(where + '.why: {en, hi}');
  }
  const ids = (list, where, e) => { const s = new Set(); list.forEach((x, i) => { if (!isO(x) || !isS(x.id) || !/^[a-z0-9-]+$/.test(x.id)) e.push(`${where}[${i}].id: lowercase letters, digits, -`); else if (s.has(x.id)) e.push(`${where}: id ${x.id} twice`); else s.add(x.id); }); return s; };
  function validate(c) {
    if (!isO(c)) return ['config must be an object'];
    const e = checkKeys(c, ['mode', 'task', 'pairs', 'bins', 'cards', 'items', 'kind', 'slots', 'parts', 'sentences', 'role', 'short', 'hint']);
    if (!MODES.includes(c.mode)) { e.push('mode: one of ' + MODES.join(', ')); return e; }
    if (c.task != null && !isT(c.task)) e.push('task: {en, hi}');
    const only = { pairs: ['pairs'], groups: ['bins', 'cards'], order: ['items'], frame: ['kind', 'slots', 'parts'], build: ['sentences'], spot: ['sentences', 'role', 'short', 'hint'] };
    ['pairs', 'bins', 'cards', 'items', 'kind', 'slots', 'parts', 'sentences', 'role', 'short', 'hint'].forEach((k) => { if (c[k] != null && !only[c.mode].includes(k)) e.push(`${k}: not for the ${c.mode} mode`); });
    const arr = (k, a, b) => { if (!Array.isArray(c[k]) || c[k].length < a || c[k].length > b) { e.push(`${k}: ${a} to ${b} entries`); return false; } return true; };
    if (c.mode === 'pairs' && arr('pairs', 2, 7)) { ids(c.pairs, 'pairs', e); c.pairs.forEach((p, i) => { vCard(p.a, `pairs[${i}].a`, e); vCard(p.b, `pairs[${i}].b`, e); if (p.why != null && !isT(p.why)) e.push(`pairs[${i}].why: {en, hi}`); }); }
    if (c.mode === 'groups') {
      if (arr('bins', 2, 4)) { ids(c.bins, 'bins', e); c.bins.forEach((b, i) => { if (!isT(b.name)) e.push(`bins[${i}].name: {en, hi}`); if (b.word != null && !isS(b.word)) e.push(`bins[${i}].word: string`); }); }
      if (arr('cards', 3, 10) && Array.isArray(c.bins)) { ids(c.cards, 'cards', e); const bs = c.bins.map((b) => b && b.id); c.cards.forEach((k, i) => { vCard(k, `cards[${i}]`, e, true); if (!bs.includes(k.bin)) e.push(`cards[${i}].bin: one of the bin ids`); }); bs.forEach((b) => { if (!c.cards.some((k) => k.bin === b)) e.push(`bins: ${b} has no card`); }); }
    }
    if (c.mode === 'order' && arr('items', 3, 8)) { ids(c.items, 'items', e); c.items.forEach((it, i) => { vCard(it, `items[${i}]`, e); if (it.hint != null && !isT(it.hint)) e.push(`items[${i}].hint: {en, hi}`); }); }
    if (c.mode === 'frame') {
      if (!isT(c.kind)) e.push('kind: {en, hi}, the name of the writing (article, notice ...)');
      if (arr('slots', 2, 7)) { ids(c.slots, 'slots', e); c.slots.forEach((s, i) => { if (!isT(s.name)) e.push(`slots[${i}].name: {en, hi}`); }); }
      if (arr('parts', 2, 9) && Array.isArray(c.slots)) { ids(c.parts, 'parts', e); const ss = c.slots.map((s) => s && s.id); c.parts.forEach((p, i) => { vCard(p, `parts[${i}]`, e); if (!ss.includes(p.slot)) e.push(`parts[${i}].slot: one of the slot ids`); if (p.why != null && !isT(p.why)) e.push(`parts[${i}].why: {en, hi}`); }); ss.forEach((s) => { if (!c.parts.some((p) => p.slot === s)) e.push(`slots: ${s} has no part`); }); }
    }
    if (c.mode === 'build' && arr('sentences', 1, 5)) c.sentences.forEach((s, i) => {
      if (!isO(s) || !Array.isArray(s.words) || s.words.length < 2 || s.words.length > 8 || !s.words.every(isS)) { e.push(`sentences[${i}].words: 2 to 8 words`); return; }
      if (s.roles != null && (!Array.isArray(s.roles) || s.roles.length !== s.words.length || !s.roles.every((r) => r === '' || isT(r)))) e.push(`sentences[${i}].roles: one {en, hi} (or "") per word`);
      ['gloss', 'hint', 'note'].forEach((k) => { if (s[k] != null && !isT(s[k])) e.push(`sentences[${i}].${k}: {en, hi}`); });
      if (new Set(s.words).size === s.words.length && s.words.length > 1 && shuffle(s.words.length, 11 + i).every((v, k) => v === k)) e.push(`sentences[${i}]: cannot be mixed up`);
    });
    if (c.mode === 'spot') {
      if (!isT(c.role)) e.push('role: {en, hi}, what to find (verb, describing word ...)');
      if (c.short != null && !isT(c.short)) e.push('short: {en, hi}, the badge under a found word');
      if (c.hint != null && !isT(c.hint)) e.push('hint: {en, hi}');
      if (arr('sentences', 1, 5)) c.sentences.forEach((s, i) => {
        if (!isO(s) || !Array.isArray(s.words) || s.words.length < 2 || s.words.length > 10 || !s.words.every(isS)) { e.push(`sentences[${i}].words: 2 to 10 words`); return; }
        if (!Array.isArray(s.find) || !s.find.length || s.find.length >= s.words.length || !s.find.every((k) => Number.isInteger(k) && k >= 0 && k < s.words.length) || new Set(s.find).size !== s.find.length) e.push(`sentences[${i}].find: word indexes to find (some, not all)`);
        if (s.why != null && !isT(s.why)) e.push(`sentences[${i}].why: {en, hi}`);
      });
    }
    return e;
  }

  NCA_T.register({
    id: TID,
    css: CSS,
    validate,
    keys(c) { const M = IMPL[c && c.mode]; if (!M) return { targets: [], events: [] }; try { return M.keys(c); } catch (err) { return { targets: [], events: [] }; } },
    demo: {
      mode: 'order', task: T2('Put the morning in order', 'सुबह को क्रम से लगाओ'),
      items: [
        { id: 'wake', text: T2('Mira wakes up', 'मीरा उठती है') },
        { id: 'brush', text: T2('She brushes her teeth', 'वह दाँत साफ़ करती है') },
        { id: 'eat', text: T2('She eats breakfast', 'वह नाश्ता करती है') },
        { id: 'walk', text: T2('She walks to school', 'वह पैदल स्कूल जाती है') },
      ],
    },
    modes: MODES,
    mount(root, config, api) { return mountKit(root, config, api, IMPL); },
  });
})();
