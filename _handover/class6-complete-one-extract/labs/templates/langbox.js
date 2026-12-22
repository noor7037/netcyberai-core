// Template: Language workbench (English, Classes 6–8). Every guided action is one tap, so each step can be done
// in the guided player. Four modes:
//   order   : a story map. Tap the event that comes next; it joins the path with its stage (beginning, middle, end).
//             A tap on an event that comes later is shown as "not yet", with the stage it belongs to.
//   sort    : one card at a time. Tap the box (bin) where the card belongs; the card flies into that shelf.
//             Bins can be kinds (simile or metaphor), senses, meanings, or the missing word of a sentence.
//   place   : a river scene with a kingfisher. Tap a preposition and the bird moves there (on the rock, under the
//             bridge, into the river ...). The sentence and the kind of word (place or movement) update with it.
//   compose : a writing frame. Choose the best line for each part of a letter, notice or diary page; the page
//             preview fills in the right place and the format checklist ticks off.
// Config: { mode, title?, cards (order, sort), bins (sort), words (place), kind, task, parts (compose) }
(function () {
  'use strict';
  const P = 'eb', TID = 'langbox';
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

  // ================================================================= Language workbench (English, Classes 6–8)
  // Every guided action is one tap (the guided player allows only the current step's control).
  const MODES = ['order', 'sort', 'place', 'compose'];
  const VW = 400;
  const INK = '#1C1B1A', SAF = '#E8702A', TEAL = '#0F766E', PLUM = '#6D28D9', BLUSH = '#B42318', SKY = '#0369A1';
  const TINT = { g: '#E4F3EA', y: '#FBF1D3', p: '#EFE9FB', r: '#FBE6E3', b: '#E3EEF9' };
  const PAPER = '#FFFDF9', LINE = '#E7E1D6';
  const BIN_COL = [[TEAL, TINT.g], [SAF, TINT.y], [PLUM, TINT.p], [SKY, TINT.b], [BLUSH, TINT.r], ['#8A5A2B', '#F3E9DC']];
  const STAGE = [T2('Beginning', 'शुरुआत'), T2('Middle', 'बीच'), T2('End', 'अंत')];
  const STAGE_COL = [[TEAL, TINT.g], [SAF, TINT.y], [PLUM, TINT.p]];
  const STAGE_IN = [T2('at the beginning of the story', 'कहानी की शुरुआत में'), T2('in the middle of the story', 'कहानी के बीच में'), T2('at the end of the story', 'कहानी के अंत में')];
  // A text that is the same in both languages (an English word or sentence) may be a plain string.
  const TX = (x) => (x == null ? T2('', '') : typeof x === 'string' ? T2(x, x) : x);
  const isText = (x) => (typeof x === 'string' && x.trim() !== '') || (x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && x.en.trim() !== '' && x.hi.trim() !== '');
  // Split text into lines of about n characters (keeps the author's line breaks).
  const lines = (s, n) => {
    const out = [];
    String(s).split('\n').forEach((para) => {
      let cur = '';
      para.split(/\s+/).filter(Boolean).forEach((w) => { if (cur && (cur + ' ' + w).length > n) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; });
      out.push(cur);
    });
    return out;
  };
  const T = (x, y, s, o) => { o = o || {}; return `<text x="${x}" y="${y}" font-size="${o.size || 15}" font-weight="${o.w || 600}" fill="${o.fill || INK}" text-anchor="${o.anchor || 'start'}"${o.italic ? ' font-style="italic"' : ''}>${esc(s)}</text>`; };
  const TL = (x, y, arr, o) => { o = o || {}; const lh = o.lh || (o.size || 15) + 5; return arr.map((l, i) => T(x, y + i * lh, l, o)).join(''); };
  // A fixed, mixed-up order (the same every time) so the card buttons never show the answer order.
  const mixed = (ids) => ids.map((id, i) => ({ id, k: ((i + 3) * 7919 + id.length * 104729 + id.charCodeAt(0) * 31) % 997 })).sort((a, b) => a.k - b.k).map((x) => x.id);
  const kingfisher = (x, y, flip, o) => {
    o = o || {};
    const s = flip ? -1 : 1;
    return `<g transform="translate(${fx(x, 1)} ${fx(y, 1)}) scale(${s} 1)"${o.op ? ` opacity="${o.op}"` : ''} aria-hidden="true">
      <path d="M-13 2 L-22 -1 L-21 5 Z" fill="${SKY}"/>
      <ellipse cx="0" cy="0" rx="13" ry="8.5" fill="${SKY}"/>
      <path d="M-6 3 Q2 10 10 3 Q4 8 -6 3Z" fill="${SAF}"/><ellipse cx="2" cy="4" rx="8" ry="4" fill="${SAF}"/>
      <circle cx="9" cy="-5" r="6.5" fill="${SKY}"/><circle cx="11" cy="-6" r="1.8" fill="#fff"/><circle cx="11.4" cy="-6" r="0.9" fill="${INK}"/>
      <path d="M14 -6 L25 -3.5 L14 -2.5 Z" fill="${INK}"/>
      <path d="M-6 -3 Q0 -9 6 -4" fill="none" stroke="#0B4F75" stroke-width="2" stroke-linecap="round"/>
      <path d="M-2 8 v4 M2 8 v4" stroke="${SAF}" stroke-width="1.6"/></g>`;
  };
  const OWN_CSS = `
.${P}-scene{background:${PAPER};box-shadow:0 8px 22px rgba(28,27,26,.14)}
.${P}-svg text{font-family:var(--font-body,system-ui,sans-serif)}
.${P}-list{display:flex;flex-direction:column;gap:8px}
.${P}-wide{justify-content:flex-start;text-align:left;width:100%;line-height:1.35;white-space:normal;background:var(--surface,#fff);color:var(--ink,#1C1B1A);border:2px solid var(--line,#E7E1D6);box-shadow:none}
.${P}-wide span{font-weight:600}
.${P}-wide[aria-pressed="true"]{border-color:${TEAL};background:${TINT.g}}
.${P}-bin{justify-content:flex-start;text-align:left;width:100%;white-space:normal;line-height:1.3}
.${P}-tick{display:grid;grid-template-columns:22px 1fr;gap:4px 6px;font-size:14px;line-height:1.35;margin:0;padding:0;list-style:none}
.${P}-tick b{color:${TEAL}}
.${P}-fb{min-height:1.4em}
.${P}-fb.bad{color:${BLUSH}}
.${P}-fb.ok{color:${TEAL}}
.${P}-pop{animation:${P}-pop .45s ease-out both;transform-box:fill-box;transform-origin:center}
@keyframes ${P}-pop{0%{opacity:0;transform:scale(.86)}100%{opacity:1;transform:scale(1)}}
.${P}-shake{animation:${P}-shake .4s ease-in-out;transform-box:fill-box;transform-origin:center}
@keyframes ${P}-shake{20%{transform:translateX(-7px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(3px)}}
.${P}-glow{animation:${P}-glow 1.4s ease-in-out infinite}
@keyframes ${P}-glow{50%{opacity:.45}}
@media (prefers-reduced-motion:reduce){.${P}-pop,.${P}-shake,.${P}-glow{animation:none}}
`;

  // ================================================================= order: build the story map
  const orderMode = {
    init(cfg) { return { n: 0, bad: null, pos: 0, fresh: -1, live: T2('Read the cards. Tap the event that happens first.', 'कार्ड पढ़ो। वह घटना छुओ जो सबसे पहले होती है।') }; },
    H(cfg) { return 52 + cfg.cards.length * 70 + 8; },
    stage(i, N) { return Math.min(2, Math.floor((i * 3) / N)); },
    pt(i) { return [i % 2 ? 46 : 30, 52 + i * 70 + 31]; },
    view(c) {
      const t = c.t, cfg = c.cfg, H = this.H(cfg);
      const title = cfg.title ? t(cfg.title) : t(T2('Story map', 'कहानी का नक्शा'));
      const scene = `<svg class="${P}-svg" viewBox="0 0 ${VW} ${H}" role="img" aria-label="${esc(title)}"><rect width="${VW}" height="${H}" fill="${PAPER}"/>${T(VW / 2, 30, title, { size: 18, w: 800, anchor: 'middle' })}<g data-d="road"></g><g data-d="map"></g><g data-d="mk"></g></svg>`;
      const side = `<p class="${P}-h">${esc(t(T2('Which event comes next?', 'आगे कौन-सी घटना आती है?')))}</p><div class="${P}-list" data-d="cards"></div><div class="${P}-card ${P}-fb" data-d="fb"></div><div class="${P}-row">${btn('reset', t(T2('Start again', 'फिर से शुरू')), { cls: 'alt', icon: ICON.reset })}</div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, cards = c.cfg.cards, N = cards.length;
      let road = '';
      for (let i = 0; i + 1 < N; i++) { const a = this.pt(i), b = this.pt(i + 1); road += `<path d="M${a[0]} ${a[1]} C${a[0]} ${a[1] + 40} ${b[0]} ${b[1] - 40} ${b[0]} ${b[1]}" fill="none" stroke="${i + 1 < S.n ? SAF : LINE}" stroke-width="4" stroke-dasharray="${i + 1 < S.n ? '0' : '6 7'}" stroke-linecap="round"/>`; }
      c.set('road', road);
      let g = '';
      cards.forEach((cd, i) => {
        const y = 52 + i * 70, st = this.stage(i, N), [col, tint] = STAGE_COL[st], [px, py] = this.pt(i), done = i < S.n;
        if (done) {
          const ls = lines(t(TX(cd.text)), 36).slice(0, 2);
          g += `<g${i === S.fresh ? ` class="${P}-pop"` : ''}><rect x="70" y="${y}" width="322" height="62" rx="12" fill="${tint}" stroke="${col}" stroke-width="2"/><rect x="70" y="${y}" width="7" height="62" rx="3" fill="${col}"/>`
            + T(384, y + 16, t(STAGE[st]), { size: 13, w: 700, fill: col, anchor: 'end' })
            + TL(86, y + (ls.length > 1 ? 34 : 42), ls, { size: 15, w: 600, lh: 19 }) + '</g>';
        } else {
          const next = i === S.n;
          g += `<g${next ? ` class="${P}-glow"` : ''}><rect x="70" y="${y}" width="322" height="62" rx="12" fill="#fff" stroke="${next ? SAF : LINE}" stroke-width="2" stroke-dasharray="7 6"/>`
            + T(231, y + 37, next ? t(T2('Which event comes next?', 'आगे कौन-सी घटना?')) : '?', { size: 15, w: 700, fill: next ? SAF : '#8A8378', anchor: 'middle' }) + '</g>';
        }
        g += `<circle cx="${px}" cy="${py}" r="15" fill="${done ? col : '#fff'}" stroke="${done ? col : LINE}" stroke-width="2.5"/>` + T(px, py + 5, String(i + 1), { size: 14, w: 800, fill: done ? '#fff' : '#8A8378', anchor: 'middle' });
      });
      c.set('map', g);
      if (S.n > 0) { const k = Math.min(S.pos, S.n - 1), i0 = Math.floor(k), f = k - i0, a = this.pt(i0), b = this.pt(Math.min(i0 + 1, N - 1)); const x = lerp(a[0], b[0], f), y = lerp(a[1], b[1], f); c.set('mk', `<circle cx="${fx(x, 1)}" cy="${fx(y, 1)}" r="20" fill="none" stroke="${SAF}" stroke-width="3" opacity=".9"/>`); } else c.set('mk', '');
      const left = mixed(cards.map((x) => x.id)).filter((id) => cards.findIndex((x) => x.id === id) >= S.n);
      c.set('cards', left.length ? left.map((id) => { const cd = cards.find((x) => x.id === id); return `<button type="button" class="${P}-btn ${P}-wide" data-key="card:${esc(id)}"${S.bad === id ? ' aria-pressed="false"' : ''}><span>${esc(t(TX(cd.text)))}</span></button>`; }).join('')
        : `<div class="${P}-card"><b>${esc(t(T2('The story map is complete.', 'कहानी का नक्शा पूरा हुआ।')))}</b><br>${esc(t(T2('Read it from top to bottom: each event leads to the next one.', 'इसे ऊपर से नीचे पढ़ो: हर घटना अगली घटना तक ले जाती है।')))}</div>`);
      const fb = S.fb;
      c.set('fb', fb ? `<span class="${fb.ok ? 'ok' : 'bad'}">${esc(t(fb.m))}</span>` : esc(t(T2('Tip: look for the problem first, then what happens because of it.', 'संकेत: पहले समस्या ढूँढो, फिर देखो उसकी वजह से क्या होता है।'))));
    },
    act(c, key) {
      const S = c.st, cards = c.cfg.cards, N = cards.length;
      if (key === 'reset') { S.n = 0; S.pos = 0; S.fb = null; S.bad = null; S.fresh = -1; c.say(T2('Start again: tap the event that happens first.', 'फिर से: वह घटना छुओ जो सबसे पहले होती है।')); return; }
      if (!key.startsWith('card:')) return;
      const id = key.slice(5), i = cards.findIndex((x) => x.id === id);
      if (i < 0 || i < S.n) return;
      const cd = cards[i];
      if (i === S.n) {
        S.n++; S.fresh = i; S.bad = null;
        const st = STAGE_IN[this.stage(i, N)];
        S.fb = { ok: true, m: T2(`Yes. Event ${i + 1}, ${st.en}.`, `हाँ। घटना ${i + 1}, ${st.hi}।`) };
        c.say(TX(cd.text)); c.record(T2('Placed event ' + (i + 1), 'घटना ' + (i + 1) + ' रखी'));
        c.emit('placed:' + id);
        if (S.n === N) { c.api.celebrate(); c.emit('ordered'); c.say(T2('Well done! The whole story is in order.', 'शाबाश! पूरी कहानी क्रम में है।')); }
      } else {
        S.bad = id; const st = STAGE_IN[this.stage(i, N)];
        S.fb = { ok: false, m: cd.hint ? cd.hint : T2(`Not yet. This happens later, ${st.en}. What must happen before it?`, `अभी नहीं। यह बाद में होता है, ${st.hi}। इससे पहले क्या होना चाहिए?`) };
        c.say(S.fb.m); c.emit('wrong:' + id);
      }
    },
    input() {},
    tick(c, dt) { const S = c.st, goal = Math.max(0, S.n - 1); if (S.pos !== goal) S.pos = c.reduced() ? goal : (Math.abs(goal - S.pos) < 0.02 ? goal : S.pos + (goal - S.pos) * Math.min(1, dt * 6)); },
    keys(cfg) { const ids = (cfg.cards || []).map((x) => x.id); return { targets: ids.map((x) => 'card:' + x).concat(['card:*', 'reset']), events: ids.map((x) => 'placed:' + x).concat(ids.map((x) => 'wrong:' + x), ['placed:*', 'wrong:*', 'ordered']) }; },
    validate(c) {
      const e = [];
      if (!Array.isArray(c.cards) || c.cards.length < 3 || c.cards.length > 8) return ['cards: 3 to 8 events, in story order'];
      c.cards.forEach((x, i) => { if (!x || !/^[a-z0-9-]+$/.test(x.id || '')) e.push(`cards[${i}].id: lower-case letters, digits or -`); if (!x || !isText(x.text)) e.push(`cards[${i}].text: a text`); if (x && x.hint != null && !isText(x.hint)) e.push(`cards[${i}].hint: a text`); if (x) e.push(...checkKeys(x, ['id', 'text', 'hint']).map((m) => `cards[${i}]: ${m}`)); });
      if (new Set(c.cards.map((x) => x && x.id)).size !== c.cards.length) e.push('cards: each id once');
      return e;
    },
  };

  // ================================================================= sort: one card at a time into its bin
  const sortMode = {
    init(cfg) { return { i: 0, got: {}, fly: null, tries: 0, fb: null, live: cfg.ask ? cfg.ask : T2('Read the card. Tap the box where it belongs.', 'कार्ड पढ़ो। उस डिब्बे को छुओ जहाँ यह जाता है।') }; },
    H(cfg) { return 150 + cfg.bins.length * 60; },
    chip(cd) { const s = cd.tag || (typeof cd.text === 'string' ? cd.text : cd.text.en); return s.length > 22 ? s.slice(0, 20).trim() + '…' : s; },
    binY(k) { return 146 + k * 60; },
    view(c) {
      const t = c.t, cfg = c.cfg, H = this.H(cfg);
      const scene = `<svg class="${P}-svg" viewBox="0 0 ${VW} ${H}" role="img" aria-label="${esc(t(cfg.title || T2('Sorting cards', 'कार्ड छाँटना')))}"><rect width="${VW}" height="${H}" fill="${PAPER}"/><g data-d="cur"></g><g data-d="bins"></g><g data-d="fly"></g></svg>`;
      const side = `<p class="${P}-h">${esc(t(cfg.title || T2('Where does this card go?', 'यह कार्ड कहाँ जाएगा?')))}</p><div class="${P}-list">${cfg.bins.map((b, k) => `<button type="button" class="${P}-btn ${P}-bin" data-key="bin:${esc(b.id)}" style="background:${BIN_COL[k % 6][0]}"><span>${esc(t(b.label))}</span></button>`).join('')}</div>${meter('done', t(T2('Cards sorted', 'छाँटे गए कार्ड')))}<div class="${P}-card ${P}-fb" data-d="fb"></div><div class="${P}-row">${btn('reset', t(T2('Start again', 'फिर से शुरू')), { cls: 'alt', icon: ICON.reset })}</div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, cfg = c.cfg, cards = cfg.cards, N = cards.length;
      const cd = cards[S.i];
      if (cd) {
        const ls = lines(t(TX(cd.text)), 30).slice(0, 4), lh = 23, y0 = 70 - ((ls.length - 1) * lh) / 2 + 6;
        c.set('cur', `<g data-n="${S.tries}"${S.tries ? ` class="${P}-shake"` : ''}><rect x="28" y="12" width="344" height="116" rx="16" fill="#fff" stroke="${S.tries ? BLUSH : INK}" stroke-width="2.5"/>`
          + T(44, 32, t(T2(`Card ${S.i + 1} of ${N}`, `कार्ड ${S.i + 1} / ${N}`)), { size: 13, w: 700, fill: '#6B655C' }) + TL(200, y0 + 8, ls, { size: 18, w: 700, anchor: 'middle', lh }) + '</g>');
      } else {
        c.set('cur', `<g class="${P}-pop"><rect x="28" y="12" width="344" height="116" rx="16" fill="${TINT.g}" stroke="${TEAL}" stroke-width="2.5"/>${T(200, 64, t(T2('All cards sorted!', 'सारे कार्ड छँट गए!')), { size: 20, w: 800, fill: TEAL, anchor: 'middle' })}${T(200, 94, t(T2('Look at each shelf: what do its cards share?', 'हर शेल्फ़ देखो: उसके कार्डों में क्या एक-सा है?')), { size: 14, w: 600, anchor: 'middle' })}</g>`);
      }
      let g = '';
      cfg.bins.forEach((b, k) => {
        const y = this.binY(k), [col, tint] = BIN_COL[k % 6], ls = lines(t(b.short || b.label), 13).slice(0, 2);
        g += `<rect x="8" y="${y}" width="384" height="52" rx="12" fill="${tint}" stroke="${col}" stroke-width="1.5"/><rect x="8" y="${y}" width="118" height="52" rx="12" fill="${col}"/>` + TL(67, y + (ls.length > 1 ? 22 : 31), ls, { size: 14, w: 800, fill: '#fff', anchor: 'middle', lh: 17 });
        let x = 134, row = 0;
        cards.forEach((q) => {
          if (S.got[q.id] !== b.id) return;
          const s = this.chip(q), w = Math.min(250, s.length * 7.9 + 18);
          if (x + w > 388) { x = 134; row++; }
          if (row > 1) return;
          g += `<g${S.last === q.id ? ` class="${P}-pop"` : ''}><rect x="${fx(x, 1)}" y="${y + 4 + row * 23}" width="${fx(w, 1)}" height="21" rx="10" fill="#fff" stroke="${col}" stroke-width="1.5"/>${T(fx(x + w / 2, 1), y + 19 + row * 23, s, { size: 13, w: 700, anchor: 'middle' })}</g>`;
          x += w + 6;
        });
      });
      c.set('bins', g);
      if (S.fly) { const f = S.fly, e = ease(Math.min(1, f.t)); c.set('fly', `<g opacity="${fx(1 - e * 0.6, 2)}"><rect x="${fx(lerp(f.x0, f.x1, e) - 60, 1)}" y="${fx(lerp(f.y0, f.y1, e) - 12, 1)}" width="120" height="24" rx="12" fill="#fff" stroke="${f.col}" stroke-width="2"/>${T(fx(lerp(f.x0, f.x1, e), 1), fx(lerp(f.y0, f.y1, e) + 5, 1), f.s, { size: 13, w: 700, anchor: 'middle' })}</g>`); } else c.set('fly', '');
      const n = Object.keys(S.got).length;
      c.meter('done', n / N, `${n} / ${N}`);
      c.set('fb', S.fb ? `<span class="${S.fb.ok ? 'ok' : 'bad'}">${esc(t(S.fb.m))}</span>` : esc(t(cfg.ask || T2('Read the card. Tap the box where it belongs.', 'कार्ड पढ़ो। उस डिब्बे को छुओ जहाँ यह जाता है।'))));
    },
    act(c, key) {
      const S = c.st, cfg = c.cfg, cards = cfg.cards;
      if (key === 'reset') { S.i = 0; S.got = {}; S.fly = null; S.tries = 0; S.fb = null; S.last = null; c.say(T2('Start again with the first card.', 'पहले कार्ड से फिर शुरू करो।')); return; }
      if (!key.startsWith('bin:')) return;
      const cd = cards[S.i]; if (!cd) return;
      const bid = key.slice(4), k = cfg.bins.findIndex((b) => b.id === bid), bin = cfg.bins[k];
      if (!bin) return;
      if (bid === cd.bin) {
        S.got[cd.id] = bid; S.last = cd.id; S.tries = 0; S.i++;
        S.fly = { t: c.reduced() ? 1 : 0, x0: 200, y0: 134, x1: 250, y1: this.binY(k) + 26, s: this.chip(cd), col: BIN_COL[k % 6][0] };
        S.fb = { ok: true, m: cd.why };
        c.say(cd.why); c.record(T2(`Sorted "${this.chip(cd)}" into ${bin.label.en}`, `"${this.chip(cd)}" को ${bin.label.hi} में रखा`));
        c.emit('correct:' + cd.id);
        if (S.i >= cards.length) { c.api.celebrate(); c.emit('sorted'); }
      } else {
        S.tries++;
        S.fb = { ok: false, m: bin.tip ? T2(`Not "${bin.label.en}". ${bin.tip.en} Read the card again.`, `"${bin.label.hi}" नहीं। ${bin.tip.hi} कार्ड फिर से पढ़ो।`) : T2(`Not "${bin.label.en}". Read the card again and look for the clue word.`, `"${bin.label.hi}" नहीं। कार्ड फिर पढ़ो और संकेत वाला शब्द ढूँढो।`) };
        c.say(S.fb.m); c.emit('wrong:' + cd.id);
      }
    },
    input() {},
    tick(c, dt) { const f = c.st.fly; if (f) { f.t += dt * 2.6; if (f.t >= 1.05) c.st.fly = null; } },
    keys(cfg) { const b = (cfg.bins || []).map((x) => 'bin:' + x.id), ids = (cfg.cards || []).map((x) => x.id); return { targets: b.concat(['bin:*', 'reset']), events: ids.map((x) => 'correct:' + x).concat(ids.map((x) => 'wrong:' + x), ['correct:*', 'wrong:*', 'sorted']) }; },
    validate(c) {
      const e = [];
      if (!Array.isArray(c.bins) || c.bins.length < 2 || c.bins.length > 6) return ['bins: 2 to 6 boxes'];
      if (!Array.isArray(c.cards) || c.cards.length < 3 || c.cards.length > 12) return ['cards: 3 to 12 cards'];
      const bids = c.bins.map((b) => b && b.id);
      c.bins.forEach((b, i) => { if (!b || !/^[a-z0-9-]+$/.test(b.id || '')) e.push(`bins[${i}].id: lower-case letters, digits or -`); if (!b || !b.label || typeof b.label !== 'object' || !isText(b.label)) e.push(`bins[${i}].label: { en, hi }`); if (b && b.short != null && !isText(b.short)) e.push(`bins[${i}].short: a text`); if (b && b.tip != null && (typeof b.tip !== 'object' || !isText(b.tip))) e.push(`bins[${i}].tip: { en, hi }`); if (b) e.push(...checkKeys(b, ['id', 'label', 'short', 'tip']).map((m) => `bins[${i}]: ${m}`)); });
      if (new Set(bids).size !== bids.length) e.push('bins: each id once');
      c.cards.forEach((x, i) => {
        if (!x || !/^[a-z0-9-]+$/.test(x.id || '')) e.push(`cards[${i}].id: lower-case letters, digits or -`);
        if (!x || !isText(x.text)) e.push(`cards[${i}].text: a text`);
        if (x && !bids.includes(x.bin)) e.push(`cards[${i}].bin: one of ${bids.join(', ')}`);
        if (!x || !x.why || typeof x.why !== 'object' || !isText(x.why)) e.push(`cards[${i}].why: { en, hi }`);
        if (x && x.tag != null && typeof x.tag !== 'string') e.push(`cards[${i}].tag: a short string`);
        if (x) e.push(...checkKeys(x, ['id', 'text', 'bin', 'why', 'tag']).map((m) => `cards[${i}]: ${m}`));
      });
      if (new Set(c.cards.map((x) => x && x.id)).size !== c.cards.length) e.push('cards: each id once');
      return e;
    },
  };

  // ================================================================= place: prepositions in a river scene
  // Each word moves the kingfisher to a real spot (place words) or along a real path (movement words).
  const PREP = {
    in: { kind: 'place', to: [72, 86], s: 'The kingfisher is in its nest.', m: T2('in: inside something', 'in: किसी चीज़ के अंदर') },
    on: { kind: 'place', to: [110, 176], s: 'The kingfisher is sitting on the rock.', m: T2('on: touching the top of something', 'on: किसी चीज़ के ऊपर, उसे छूते हुए') },
    under: { kind: 'place', to: [238, 204], s: 'The kingfisher is under the bridge.', m: T2('under: lower than something, with it above', 'under: किसी चीज़ के नीचे') },
    behind: { kind: 'place', to: [52, 156], s: 'The kingfisher is hiding behind the tree.', m: T2('behind: at the back of something, partly hidden', 'behind: किसी चीज़ के पीछे, थोड़ा छिपा हुआ') },
    beside: { kind: 'place', to: [336, 190], s: 'The kingfisher is standing beside the hut.', m: T2('beside: next to something, at its side', 'beside: किसी चीज़ के बग़ल में') },
    between: { kind: 'place', to: [85, 188], s: 'The kingfisher is between the tree and the rock.', m: T2('between: in the space in the middle of two things', 'between: दो चीज़ों के बीच की जगह में') },
    above: { kind: 'place', to: [60, 34], s: 'The kingfisher is flying above the tree.', m: T2('above: higher than something, not touching it', 'above: किसी चीज़ से ऊँचा, उसे छुए बिना') },
    into: { kind: 'move', path: [[214, 110], [216, 160], [218, 212], [220, 262]], s: 'The kingfisher dived into the river.', m: T2('into: moving from outside to inside', 'into: बाहर से अंदर की ओर जाना') },
    'out-of': { kind: 'move', path: [[250, 262], [252, 222], [256, 180], [262, 140]], s: 'The kingfisher flew out of the water.', m: T2('out of: moving from inside to outside', 'out of: अंदर से बाहर की ओर आना') },
    over: { kind: 'move', path: [[112, 150], [170, 116], [235, 106], [300, 118], [330, 150]], s: 'The kingfisher flew over the bridge.', m: T2('over: moving from one side to the other, higher than something', 'over: किसी चीज़ के ऊपर से एक ओर से दूसरी ओर जाना') },
    across: { kind: 'move', path: [[128, 164], [180, 164], [232, 164], [290, 164]], s: 'The kingfisher hopped across the bridge.', m: T2('across: from one side to the other side', 'across: एक किनारे से दूसरे किनारे तक') },
    through: { kind: 'move', path: [[294, 190], [306, 190], [318, 190], [332, 190]], s: 'The kingfisher walked through the reeds.', m: T2('through: in at one side and out at the other', 'through: एक ओर से अंदर और दूसरी ओर से बाहर') },
    towards: { kind: 'move', path: [[150, 120], [210, 136], [270, 156], [300, 168]], s: 'The kingfisher is flying towards the hut.', m: T2('towards: in the direction of something', 'towards: किसी चीज़ की दिशा में') },
  };
  const PREP_IDS = Object.keys(PREP);
  const PW = (id) => id.replace('-', ' ');
  const placeMode = {
    init(cfg) { return { prep: null, bx: 190, by: 120, flip: false, path: null, pt: 0, live: T2('Tap a word. Watch where the kingfisher goes.', 'कोई शब्द छुओ। देखो किंगफ़िशर कहाँ जाता है।') }; },
    view(c) {
      const t = c.t;
      const scene = `<svg class="${P}-svg" viewBox="0 0 ${VW} 346" role="img" aria-label="${esc(t(T2('A river with a bridge, a tree, a rock, reeds and a hut, and a kingfisher', 'नदी, पुल, पेड़, चट्टान, सरकंडे, झोपड़ी और एक किंगफ़िशर')))}"><g data-d="world"></g><g data-d="say"></g></svg>`;
      const side = `<p class="${P}-h">${esc(t(T2('Tap a preposition', 'एक preposition छुओ')))}</p><div class="${P}-row">${c.cfg.words.map((w) => chip('prep:' + w, PW(w), false)).join('')}</div><div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    world(c) {
      const S = c.st, p = S.prep, behind = p === 'behind', thr = p === 'through';
      const tree = `<g><rect x="44" y="112" width="22" height="90" rx="5" fill="#8A5A2B"/><circle cx="56" cy="86" r="38" fill="#3F8F5F"/><circle cx="34" cy="98" r="22" fill="#2F7A50"/><circle cx="80" cy="98" r="22" fill="#2F7A50"/><path d="M58 92 q14 10 28 0 q-4 12 -14 12 q-10 0 -14 -12z" fill="#A16207"/></g>`;
      const reeds = `<g stroke="#2F7A50" stroke-width="4" stroke-linecap="round" fill="none"><path d="M302 202 q-4 -22 2 -44"/><path d="M310 202 q2 -26 -2 -50"/><path d="M318 202 q-3 -22 4 -40"/><path d="M326 202 q2 -24 -3 -46"/><path d="M334 202 q-2 -18 3 -34"/></g><g fill="#8A5A2B"><ellipse cx="304" cy="156" rx="3" ry="7"/><ellipse cx="308" cy="150" rx="3" ry="7"/><ellipse cx="324" cy="154" rx="3" ry="7"/></g>`;
      const water = `<path d="M128 226 Q150 220 172 226 T216 226 T260 226 T304 226 L304 300 L128 300Z" fill="${SKY}" opacity=".42"/><path d="M140 246 q10 -5 20 0 M200 262 q10 -5 20 0 M250 244 q10 -5 20 0" stroke="#fff" stroke-width="2" fill="none" opacity=".8"/>`;
      let g = `<rect width="${VW}" height="300" fill="${TINT.b}"/><circle cx="350" cy="40" r="18" fill="${TINT.y}" stroke="${SAF}" stroke-width="3"/>`
        + `<path d="M0 202 H132 L140 226 L140 300 H0Z" fill="#CFE8D6"/><path d="M400 202 H300 L292 226 L292 300 H400Z" fill="#CFE8D6"/><path d="M0 202 H132 M300 202 H400" stroke="${TEAL}" stroke-width="2.5"/>`
        + `<path d="M128 226 L304 226 L304 300 L128 300Z" fill="#9CC3DE"/>`
        + `<g><rect x="118" y="172" width="196" height="10" rx="3" fill="#A16207"/><path d="M124 172 v-14 M164 172 v-14 M204 172 v-14 M244 172 v-14 M284 172 v-14 M310 172 v-14 M120 160 H314" stroke="#A16207" stroke-width="3" fill="none"/><rect x="130" y="182" width="8" height="44" fill="#8A5A2B"/><rect x="294" y="182" width="8" height="44" fill="#8A5A2B"/></g>`
        + `<ellipse cx="110" cy="196" rx="20" ry="11" fill="#9A948A"/><ellipse cx="104" cy="191" rx="8" ry="3" fill="#B8B2A8"/>`
        + `<g><path d="M346 150 L372 130 L398 150Z" fill="${BLUSH}"/><rect x="350" y="150" width="44" height="52" fill="${TINT.y}" stroke="#A16207" stroke-width="2"/><rect x="364" y="170" width="16" height="32" fill="#A16207"/></g>`;
      if (!behind) g += tree;
      if (!thr) g += reeds;
      const flying = S.path && S.pt < 1;
      const under = p === 'into' && !flying;
      g += kingfisher(S.bx, S.by, S.flip, { op: under ? '0.85' : null });
      if (behind) g += tree;
      if (thr) g += reeds;
      g += water;
      if (p === 'into' && !flying) g += `<g class="${P}-pop"><path d="M206 224 q-8 -14 -2 -20 M220 222 q0 -16 6 -22 M232 224 q8 -12 4 -20" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`;
      return g;
    },
    refresh(c) {
      const S = c.st, t = c.t, p = S.prep;
      c.set('world', this.world(c));
      if (p) {
        const P0 = PREP[p], s = P0.s, w = PW(p), i = s.indexOf(' ' + w + ' ');
        const a = s.slice(0, i + 1), b = s.slice(i + 1 + w.length);
        c.set('say', `<g><rect x="0" y="300" width="${VW}" height="46" fill="${PAPER}"/><rect x="8" y="304" width="384" height="38" rx="12" fill="#fff" stroke="${LINE}" stroke-width="1.5"/><text x="200" y="329" font-size="16" font-weight="600" fill="${INK}" text-anchor="middle">${esc(a)}<tspan font-weight="800" fill="${P0.kind === 'move' ? SAF : TEAL}">${esc(w)}</tspan>${esc(b)}</text></g>`);
        const kind = P0.kind === 'move' ? T2('Movement word: it tells where something goes.', 'गति वाला शब्द: बताता है कि कोई चीज़ कहाँ जाती है।') : T2('Place word: it tells where something is.', 'स्थान वाला शब्द: बताता है कि कोई चीज़ कहाँ है।');
        c.set('card', `<b style="color:${P0.kind === 'move' ? SAF : TEAL}">${esc(t(kind))}</b><br>${esc(t(P0.m))}<br><span style="color:#6B655C">${esc(t(T2('A preposition comes before a noun: ' + w + ' the ' + s.split(' the ').pop().replace('.', '') + '.', 'Preposition संज्ञा से पहले आता है: ' + w + ' the ' + s.split(' the ').pop().replace('.', '') + '।')))}</span>`);
      } else {
        c.set('say', `<rect x="0" y="300" width="${VW}" height="46" fill="${PAPER}"/>${T(200, 329, t(T2('Tap a word to move the kingfisher.', 'किंगफ़िशर को चलाने के लिए कोई शब्द छुओ।')), { size: 15, w: 700, fill: '#6B655C', anchor: 'middle' })}`);
        c.set('card', esc(t(T2('Prepositions such as in, on, under and into show where a thing is, or where it goes.', 'in, on, under और into जैसे preposition बताते हैं कि कोई चीज़ कहाँ है, या कहाँ जाती है।'))));
      }
      c.st.words = c.cfg.words; c.cfg.words.forEach((w) => c.press('prep:' + w, w === p));
    },
    act(c, key) {
      const S = c.st; if (!key.startsWith('prep:')) return;
      const id = key.slice(5), P0 = PREP[id]; if (!P0 || !c.cfg.words.includes(id)) return;
      S.prep = id;
      const from = [S.bx, S.by];
      let pts;
      if (P0.kind === 'move') pts = [from, ...P0.path];
      else { const to = P0.to, mid = [(from[0] + to[0]) / 2, Math.min(from[1], to[1]) - 40]; pts = [from, mid, to]; }
      S.path = pts; S.pt = 0;
      if (c.reduced()) { const e = pts[pts.length - 1]; S.bx = e[0]; S.by = e[1]; S.pt = 1; }
      c.say(T2(P0.s, P0.s));
      c.record(T2('Tried the word ' + PW(id), 'शब्द आज़माया: ' + PW(id)));
      c.emit('prep:' + id); c.emit(P0.kind === 'move' ? 'movement' : 'place');
    },
    input() {},
    tick(c, dt) {
      const S = c.st; if (!S.path || S.pt >= 1) return;
      S.pt = Math.min(1, S.pt + dt / 1.3);
      const pts = S.path, segs = pts.length - 1, u = ease(S.pt) * segs, k = Math.min(segs - 1, Math.floor(u)), f = u - k;
      const nx = lerp(pts[k][0], pts[k + 1][0], f), ny = lerp(pts[k][1], pts[k + 1][1], f);
      if (Math.abs(nx - S.bx) > 0.3) S.flip = nx < S.bx;
      S.bx = nx; S.by = ny;
    },
    keys(cfg) { const w = cfg.words || []; return { targets: w.map((x) => 'prep:' + x).concat(['prep:*']), events: w.map((x) => 'prep:' + x).concat(['prep:*', 'place', 'movement']) }; },
    validate(c) { return checkList(c, 'words', PREP_IDS, 3, 10).concat(Array.isArray(c.words) ? [] : ['words: 3 to 10 of ' + PREP_IDS.join(', ')]); },
  };

  // ================================================================= compose: a writing frame
  const KIND = {
    letter: { name: T2('Informal letter', 'अनौपचारिक पत्र'), slots: { address: 'right', date: 'right', greeting: 'left', body: 'body', closing: 'left', name: 'left' } },
    notice: { name: T2('Notice', 'सूचना (notice)'), slots: { school: 'centre', title: 'title', date: 'left', heading: 'centre', body: 'body', signer: 'left' } },
    diary: { name: T2('Diary entry', 'डायरी का पन्ना'), slots: { date: 'left', greeting: 'left', body: 'body', signer: 'right' } },
  };
  const composeMode = {
    init(cfg) { return { cur: 0, pick: {}, tries: {}, fb: null, fresh: null, live: cfg.task }; },
    best(p) { return p.options.find((o) => o.ok); },
    layout(c) {
      const cfg = c.cfg, K = KIND[cfg.kind];
      let y = cfg.kind === 'notice' ? 44 : 34; const out = [];
      cfg.parts.forEach((p) => {
        const al = K.slots[p.slot], o = c.st.pick[p.id] != null ? p.options[c.st.pick[p.id]] : this.best(p);
        const size = al === 'title' ? 18 : p.slot === 'school' || p.slot === 'heading' ? 16 : 14;
        const n = al === 'body' ? 46 : al === 'right' ? 22 : 40, ls = lines(o.text, n), lh = size + 6;
        if (al === 'body' || p.slot === 'closing' || p.slot === 'signer' && cfg.kind !== 'notice') y += 6;
        out.push({ p, al, ls, size, lh, y, h: ls.length * lh });
        y += ls.length * lh + (al === 'title' ? 10 : 6);
      });
      return { items: out, H: Math.max(240, y + 18) };
    },
    view(c) {
      const t = c.t, cfg = c.cfg, L2 = this.layout(c);
      const scene = `<svg class="${P}-svg" viewBox="0 0 ${VW} ${L2.H}" role="img" aria-label="${esc(t(KIND[cfg.kind].name))}"><rect width="${VW}" height="${L2.H}" fill="#EFE7DA"/><g data-d="page"></g></svg>`;
      const side = `<div class="${P}-card">${esc(t(cfg.task))}</div><p class="${P}-h" data-d="ask"></p><div class="${P}-list" data-d="opts"></div><div class="${P}-card ${P}-fb" data-d="fb"></div><div class="${P}-card"><b>${esc(t(T2('Format checklist', 'फ़ॉर्मेट की सूची')))}</b><ul class="${P}-tick" data-d="list"></ul></div><div class="${P}-row">${btn('reset', t(T2('Start again', 'फिर से शुरू')), { cls: 'alt', icon: ICON.reset })}</div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, cfg = c.cfg, L2 = this.layout(c);
      let g = `<rect x="14" y="10" width="372" height="${L2.H - 20}" rx="6" fill="#fff" stroke="${LINE}" stroke-width="1.5"/>`;
      if (cfg.kind === 'notice') g += `<rect x="24" y="20" width="352" height="${L2.H - 40}" fill="none" stroke="${INK}" stroke-width="1.5"/>`;
      L2.items.forEach((it, i) => {
        const done = S.pick[it.p.id] != null, x = it.al === 'right' ? 372 : it.al === 'centre' || it.al === 'title' ? 200 : 32, anchor = it.al === 'right' ? 'end' : it.al === 'centre' || it.al === 'title' ? 'middle' : 'start';
        if (done) {
          const w = it.al === 'title' || it.p.slot === 'school' || it.p.slot === 'heading' || it.p.slot === 'greeting' || it.p.slot === 'name' ? 800 : 500;
          g += `<g${S.fresh === it.p.id ? ` class="${P}-pop"` : ''}>${TL(x, it.y + it.size, it.ls, { size: it.size, w, anchor, lh: it.lh })}</g>`;
          if (it.al === 'title') { const tw = it.ls[0].length * 11 + 10; g += `<path d="M${200 - tw / 2} ${it.y + it.size + 5} H${200 + tw / 2}" stroke="${INK}" stroke-width="1.5"/>`; }
        } else {
          const cur = i === S.cur, bw = it.al === 'body' ? 336 : Math.min(336, Math.max(110, Math.max(...it.ls.map((l) => l.length)) * it.size * 0.55)), bx = anchor === 'end' ? 372 - bw : anchor === 'middle' ? 200 - bw / 2 : 32;
          g += `<g${cur ? ` class="${P}-glow"` : ''}><rect x="${fx(bx, 1)}" y="${it.y + 2}" width="${fx(bw, 1)}" height="${it.h}" rx="6" fill="${cur ? TINT.y : '#F6F2EA'}" stroke="${cur ? SAF : LINE}" stroke-width="1.5" stroke-dasharray="5 4"/>${T(fx(bx + bw / 2, 1), it.y + 2 + it.h / 2 + 5, t(it.p.label), { size: 13, w: 700, fill: cur ? SAF : '#8A8378', anchor: 'middle' })}</g>`;
        }
      });
      c.set('page', g);
      const p = cfg.parts[S.cur];
      if (p) {
        c.set('ask', esc(t(T2(`Part ${S.cur + 1} of ${cfg.parts.length}: ${p.label.en}. Which line fits best?`, `भाग ${S.cur + 1} / ${cfg.parts.length}: ${p.label.hi}। कौन-सी पंक्ति सबसे ठीक है?`))));
        c.set('opts', p.options.map((o, k) => `<button type="button" class="${P}-btn ${P}-wide" data-key="opt:${esc(p.id)}:${k}"${(S.tries[p.id] || []).includes(k) ? ' disabled' : ''}><span>${esc(o.text).replace(/\n/g, ', ')}</span></button>`).join(''));
      } else {
        c.set('ask', esc(t(T2('The page is complete!', 'पन्ना पूरा हो गया!'))));
        c.set('opts', `<div class="${P}-card">${esc(t(T2('Read the whole page once. Check that every part is in its place.', 'पूरा पन्ना एक बार पढ़ो। देखो हर भाग अपनी जगह पर है।')))}</div>`);
      }
      c.set('fb', S.fb ? `<span class="${S.fb.ok ? 'ok' : 'bad'}">${esc(t(S.fb.m))}</span>` : esc(t(T2('Choose a line. The page shows where it goes.', 'एक पंक्ति चुनो। पन्ना दिखाएगा वह कहाँ जाती है।'))));
      c.set('list', cfg.parts.map((q) => `<li><b>${S.pick[q.id] != null ? '✓' : '○'}</b><span>${esc(t(q.label))}</span></li>`).join(''));
    },
    act(c, key) {
      const S = c.st, cfg = c.cfg;
      if (key === 'reset') { S.cur = 0; S.pick = {}; S.tries = {}; S.fb = null; S.fresh = null; c.say(cfg.task); return; }
      if (!key.startsWith('opt:')) return;
      const [, pid, ks] = key.split(':'), k = Number(ks), i = cfg.parts.findIndex((q) => q.id === pid), p = cfg.parts[i];
      if (!p || i !== S.cur || !p.options[k]) return;
      const o = p.options[k];
      if (o.ok) {
        S.pick[pid] = k; S.fresh = pid; S.fb = { ok: true, m: o.why };
        S.cur = cfg.parts.findIndex((q) => S.pick[q.id] == null); if (S.cur < 0) S.cur = cfg.parts.length;
        c.say(o.why); c.record(T2('Chose the ' + p.label.en.toLowerCase(), p.label.hi + ' चुना'));
        c.emit('good:' + pid);
        if (S.cur >= cfg.parts.length) { c.api.celebrate(); c.emit('complete'); }
      } else {
        S.tries[pid] = (S.tries[pid] || []).concat([k]); S.fb = { ok: false, m: o.why };
        c.say(o.why); c.emit('weak:' + pid);
      }
    },
    input() {},
    keys(cfg) { const ps = cfg.parts || []; const tg = []; ps.forEach((p) => (p.options || []).forEach((o, k) => tg.push(`opt:${p.id}:${k}`))); return { targets: tg.concat(['opt:*', 'reset']), events: ps.map((p) => 'good:' + p.id).concat(ps.map((p) => 'weak:' + p.id), ['good:*', 'weak:*', 'complete']) }; },
    validate(c) {
      const e = [];
      if (!KIND[c.kind]) return ['kind: one of ' + Object.keys(KIND).join(', ')];
      if (!c.task || typeof c.task !== 'object' || !isText(c.task)) e.push('task: { en, hi }');
      if (!Array.isArray(c.parts) || c.parts.length < 3 || c.parts.length > 9) return e.concat(['parts: 3 to 9 parts']);
      const slots = Object.keys(KIND[c.kind].slots);
      c.parts.forEach((p, i) => {
        if (!p || !/^[a-z0-9-]+$/.test(p.id || '')) e.push(`parts[${i}].id: lower-case letters, digits or -`);
        if (p && !slots.includes(p.slot)) e.push(`parts[${i}].slot: one of ${slots.join(', ')}`);
        if (!p || !p.label || typeof p.label !== 'object' || !isText(p.label)) e.push(`parts[${i}].label: { en, hi }`);
        if (!p || !Array.isArray(p.options) || p.options.length < 2 || p.options.length > 3) { e.push(`parts[${i}].options: 2 or 3`); return; }
        if (p.options.filter((o) => o && o.ok === true).length !== 1) e.push(`parts[${i}].options: exactly one with ok: true`);
        p.options.forEach((o, k) => { if (!o || typeof o.text !== 'string' || !o.text.trim()) e.push(`parts[${i}].options[${k}].text: a string`); if (!o || !o.why || typeof o.why !== 'object' || !isText(o.why)) e.push(`parts[${i}].options[${k}].why: { en, hi }`); if (o) e.push(...checkKeys(o, ['text', 'ok', 'why']).map((m) => `parts[${i}].options[${k}]: ${m}`)); });
        if (p) e.push(...checkKeys(p, ['id', 'slot', 'label', 'options']).map((m) => `parts[${i}]: ${m}`));
      });
      if (new Set(c.parts.map((p) => p && p.id)).size !== c.parts.length) e.push('parts: each id once');
      return e;
    },
  };

  const IMPL = { order: orderMode, sort: sortMode, place: placeMode, compose: composeMode };
  const ALLOWED = { order: ['mode', 'title', 'cards'], sort: ['mode', 'title', 'ask', 'bins', 'cards'], place: ['mode', 'words'], compose: ['mode', 'kind', 'task', 'parts'] };
  NCA_T.register({
    id: TID,
    css: BASE_CSS + OWN_CSS,
    validate(c) {
      if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
      if (!MODES.includes(c.mode)) return ['mode: one of ' + MODES.join(', ')];
      const e = checkKeys(c, ALLOWED[c.mode]);
      if (c.title != null && (typeof c.title !== 'object' || !isText(c.title))) e.push('title: { en, hi }');
      if (c.ask != null && (typeof c.ask !== 'object' || !isText(c.ask))) e.push('ask: { en, hi }');
      return e.concat(IMPL[c.mode].validate(c));
    },
    keys(c) { const M = IMPL[c && c.mode]; return M ? M.keys(c) : { targets: [], events: [] }; },
    demo: { mode: 'place', words: ['in', 'on', 'under', 'behind', 'into', 'over', 'across', 'through'] },
    modes: MODES,
    mount(root, config, api) { return mountKit(root, config, api, IMPL); },
  });
})();
