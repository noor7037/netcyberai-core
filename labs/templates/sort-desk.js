// Template: Sorting desk. Facts, sources and examples come to the desk one card at a time, and the child decides
// where each one belongs. Every move is a single press, so a guided step is one tap and the next card is always the
// next one in the lab's own list (no random order, no drag needed). Three modes:
//   sort   file each card into one of 2 to 5 labelled trays (needs or wants, the field of a scholar, a kind of market)
//   match  find the partner of each card among the remaining answers (a word and its meaning, a mark and what it checks)
//   order  build a chain or a time line by picking which card comes next (a supply chain, the story of money)
// A wrong press never moves the card: the card shakes, the child is told why after a second try, and can try again.
// A right press files the card with a short animation and shows the reason the lab gives for it.
// Config:
//   { mode: 'sort'|'match'|'order', title?: {en,hi}, prompt?: {en,hi},
//     sort:  bins: [{ id, label: {en,hi} }] (2-5), cards: [{ id, text: {en,hi}, bin, why: {en,hi} }] (3-12)
//     match: pairs: [{ id, left: {en,hi}, right: {en,hi}, why: {en,hi} }] (3-8)
//     order: items: [{ id, text: {en,hi}, why?: {en,hi} }] (3-8, in the right order), kind?: 'chain'|'time' }
// Targets: bin:<id> (sort), opt:<pair id> (match), item:<id> (order), skip (put the card at the back), reset.
// Events: filed:<card id>, missed:<card id>, sorted (sort); matched:<pair id>, missed:<pair id>, matched (match);
// next:<item id>, missed:<item id>, ordered (order); skipped, reset.
(function () {
  'use strict';
  const P = 'sb', TID = 'sort-desk';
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

  // ---------------------------------------------------------------- sorting desk (one card at a time)
  const MODES = ['sort', 'match', 'order'];
  const IDRX = /^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/;
  const DEV = /[ऀ-ॿ]/;
  const isBi = (x) => x && typeof x === 'object' && !Array.isArray(x) && typeof x.en === 'string' && typeof x.hi === 'string' && x.en.trim() !== '' && x.hi.trim() !== '' && DEV.test(x.hi);
  // Soft tray colours: [stroke, fill, ink]
  const PAL = [['#0F766E', '#E4F3EA', '#0B4F49'], ['#C2410C', '#FDEBD9', '#7C2D12'], ['#6D28D9', '#EFE9FB', '#4C1D95'], ['#0369A1', '#E3EEF9', '#0C4A6E'], ['#B42318', '#FBE6E3', '#7A1A12']];
  const W = 640, H = 410;
  // A fixed, fair-looking order for the answer buttons (the same every time, so a lab is repeatable).
  const mix = (ids) => ids.map((id, i) => [((i * 7 + 3) % (ids.length + 2)) + i / 100, id]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const short = (s, n) => { s = String(s); if (s.length <= n) return s; const w = s.slice(0, n).split(' '); if (w.length > 1) w.pop(); return w.join(' ') + '…'; };
  const lines = (s, n, max) => { const out = []; String(s).split(/\s+/).forEach((w) => { const l = out[out.length - 1]; if (l != null && (l + ' ' + w).length <= n) out[out.length - 1] = l + ' ' + w; else out.push(w); }); if (out.length > max) { out.length = max; out[max - 1] = short(out[max - 1] + ' …', n); } return out; };
  const tlines = (x, y, s, n, max, o) => lines(s, n, max).map((l, i) => svgText(x, y + i * ((o.size || 15) + 4), l, o)).join('');

  function cardsOf(cfg) {
    if (cfg.mode === 'sort') return cfg.cards.map((d) => ({ id: d.id, text: d.text, goal: d.bin, why: d.why }));
    if (cfg.mode === 'match') return cfg.pairs.map((d) => ({ id: d.id, text: d.left, goal: d.id, ans: d.right, why: d.why }));
    return cfg.items.map((d, i) => ({ id: d.id, text: d.text, goal: i, why: d.why }));
  }

  const desk = () => `<defs><linearGradient id="${P}-dk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7F0E3"/><stop offset="1" stop-color="#E9DDC7"/></linearGradient><filter id="${P}-sh" x="-10%" y="-10%" width="120%" height="140%"><feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#5B4630" flood-opacity=".28"/></filter></defs><rect width="${W}" height="${H}" fill="url(#${P}-dk)"/>` +
    [70, 150, 260, 330].map((y) => `<path d="M0 ${y} C 160 ${y - 8}, 420 ${y + 10}, ${W} ${y - 4}" stroke="#DCCDB2" stroke-width="1.2" fill="none" opacity=".6"/>`).join('');

  const mode = {
    init(cfg) {
      const list = cardsOf(cfg);
      return { queue: list.map((d) => d.id), done: {}, wrongs: {}, last: null, shake: 0, fly: null, live: null, won: false, chain: [] };
    },
    view(c) {
      const cfg = c.cfg, t = c.t;
      const title = cfg.title ? t(cfg.title) : c.L(cfg.mode === 'sort' ? 'Sort the cards' : cfg.mode === 'match' ? 'Match the pairs' : 'Put them in order', cfg.mode === 'sort' ? 'कार्ड छाँटो' : cfg.mode === 'match' ? 'जोड़ियाँ मिलाओ' : 'क्रम में लगाओ');
      const prompt = cfg.prompt ? t(cfg.prompt) : c.L(cfg.mode === 'sort' ? 'Read the card on the desk, then tap the tray it belongs to.' : cfg.mode === 'match' ? 'Read the card on the desk, then tap its partner.' : 'Tap the card that comes next in the chain.', cfg.mode === 'sort' ? 'मेज़ पर रखा कार्ड पढ़ो, फिर उस ट्रे को छुओ जिसमें वो जाता है।' : cfg.mode === 'match' ? 'मेज़ पर रखा कार्ड पढ़ो, फिर उसकी जोड़ी को छुओ।' : 'वो कार्ड छुओ जो कड़ी में आगे आता है।');
      const scene = `<svg class="${P}-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}">${desk()}<g data-d="scene"></g></svg>`;
      const side = `<p class="${P}-h">${esc(title)}</p><div class="${P}-card">${esc(prompt)}</div>
<div class="${P}-opts" data-d="opts"></div>
${meter('prog', c.L('Done', 'हो गए'))}
<div class="${P}-card" data-d="why" aria-live="polite"></div>
<div class="${P}-row">${cfg.mode !== 'order' ? btn('skip', c.L('Put at the back', 'पीछे रखो'), { cls: 'alt' }) : ''}${btn('reset', c.L('Start again', 'फिर से शुरू'), { cls: 'alt', icon: ICON.reset })}</div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, cfg = c.cfg, t = c.t;
      const list = cardsOf(cfg), by = {}; list.forEach((d) => (by[d.id] = d));
      const n = list.length, nd = Object.keys(S.done).length;
      c.meter('prog', nd / n, nd + ' / ' + n);
      const cur = S.queue[0] ? by[S.queue[0]] : null;
      // ---- side: the answer buttons
      let opts = '';
      if (cfg.mode === 'sort') opts = cfg.bins.map((b, i) => `<button type="button" class="${P}-bin" data-key="bin:${esc(b.id)}" style="--c:${PAL[i % 5][0]};--f:${PAL[i % 5][1]}"${!cur ? ' disabled' : ''}><b aria-hidden="true">${i + 1}</b><span>${esc(t(b.label))}</span></button>`).join('');
      else if (cfg.mode === 'match') opts = mix(cfg.pairs.map((p) => p.id)).filter((id) => !S.done[id]).map((id) => `<button type="button" class="${P}-bin" data-key="opt:${esc(id)}" style="--c:#334155;--f:#FFFFFF"><span>${esc(t(by[id].ans))}</span></button>`).join('');
      else opts = mix(cfg.items.map((p) => p.id)).filter((id) => !S.done[id]).map((id) => `<button type="button" class="${P}-bin" data-key="item:${esc(id)}" style="--c:#334155;--f:#FFFFFF"><span>${esc(t(by[id].text))}</span></button>`).join('');
      if (!opts) opts = `<div class="${P}-card"><b>${esc(c.L('All done!', 'सब हो गया!'))}</b></div>`;
      c.set('opts', opts);
      const why = S.last && by[S.last];
      c.set('why', why && why.why ? `<b>${esc(c.L('Why:', 'क्यों:'))}</b> ${esc(t(why.why))}` : esc(c.L('The reason for each card shows here once it is placed.', 'हर कार्ड सही जगह पहुँचने पर उसकी वजह यहाँ दिखेगी।')));
      if (cfg.mode !== 'order') c.dis('skip', S.queue.length < 2);
      // ---- scene
      let g = '';
      const sx = S.shake > 0 && !c.reduced() ? Math.sin(S._t * 60) * 7 * S.shake : 0;
      g += `<g aria-hidden="true"><rect x="16" y="14" width="96" height="30" rx="15" fill="#1F2937" opacity=".85"/>${svgText(64, 35, nd + ' / ' + n, { size: 15, fill: '#FFFFFF' })}</g>`;
      if (cfg.mode === 'sort' || cfg.mode === 'match') {
        // the card on the desk
        if (cur) {
          const k = cfg.mode === 'sort' ? 0 : 3;
          const ch = cfg.mode === 'sort' ? 158 : 104;
          if (S.queue.length > 1) g += `<g aria-hidden="true"><rect x="168" y="${30 + ch - 6}" width="304" height="12" rx="6" fill="#FFFFFF" stroke="#D6C7AC"/><rect x="160" y="${26 + ch - 6}" width="320" height="12" rx="6" fill="#FFFFFF" stroke="#D6C7AC"/></g>` + svgText(530, 34 + ch, '+' + (S.queue.length - 1), { size: 15, fill: '#5B4630' });
          g += `<g transform="translate(${sx} 0)"><rect x="154" y="27" width="340" height="${ch}" rx="16" fill="#5B4630" opacity=".16"/><rect x="150" y="22" width="340" height="${ch}" rx="16" fill="#FFFFFF" stroke="${S.shake > 0 ? '#B42318' : '#D6C7AC'}" stroke-width="${S.shake > 0 ? 3 : 1.5}"/><rect x="150" y="22" width="340" height="10" rx="5" fill="${PAL[k][0]}"/>`;
          g += tlines(320, cfg.mode === 'sort' ? 74 : 62, t(cur.text), 30, cfg.mode === 'sort' ? 4 : 3, { size: 19, fill: '#1C1B1A' }) + '</g>';
        } else {
          g += `<rect x="150" y="${cfg.mode === 'sort' ? 40 : 18}" width="340" height="104" rx="16" fill="#E4F3EA" stroke="#0F766E" stroke-width="2"/>${svgText(320, cfg.mode === 'sort' ? 88 : 66, c.L('All done!', 'सब हो गया!'), { size: 24, fill: '#0B4F49' })}${svgText(320, cfg.mode === 'sort' ? 118 : 96, c.L('Start again to try it all once more.', 'फिर से शुरू करके दोबारा आज़माओ।'), { size: 14, w: 600, fill: '#0B4F49' })}`;
        }
      }
      if (cfg.mode === 'sort') {
        const nb = cfg.bins.length, gap = 10, bw = (W - 32 - gap * (nb - 1)) / nb, by0 = 214;
        cfg.bins.forEach((b, i) => {
          const x = 16 + i * (bw + gap), p = PAL[i % 5];
          const inside = list.filter((d) => S.done[d.id] === b.id);
          g += `<g><rect x="${x}" y="${by0}" width="${bw}" height="${H - by0 - 14}" rx="14" fill="${p[1]}" stroke="${p[0]}" stroke-width="2"/>`;
          g += `<rect x="${x}" y="${by0}" width="${bw}" height="54" rx="14" fill="${p[0]}"/><rect x="${x}" y="${by0 + 40}" width="${bw}" height="14" fill="${p[0]}"/>`;
          g += tlines(x + bw / 2, by0 + (lines(t(b.label), Math.max(8, Math.floor((bw - 12) / 8.6)), 2).length > 1 ? 22 : 33), t(b.label), Math.max(8, Math.floor((bw - 12) / 8.6)), 2, { size: 15, fill: '#FFFFFF' });
          const two = inside.length <= 3, rowH = two ? 38 : 25, nch = Math.max(8, Math.floor((bw - 16) / 7));
          inside.forEach((d, j) => {
            const yy = by0 + 60 + j * rowH; if (yy > H - 38) return;
            const ls = two ? lines(t(d.text), nch, 2) : [short(t(d.text), nch)];
            g += `<rect x="${x + 6}" y="${yy}" width="${bw - 12}" height="${rowH - 4}" rx="6" fill="#FFFFFF" stroke="${p[0]}" stroke-width="1"/>` + ls.map((l, q) => svgText(x + bw / 2, yy + (ls.length > 1 ? 14 + q * 14 : two ? 22 : 15), l, { size: 12, w: 600, fill: '#1C1B1A' })).join('');
          });
          if (inside.length) g += svgText(x + bw - 14, H - 24, String(inside.length), { size: 15, fill: p[2] });
          g += '</g>';
        });
      }
      if (cfg.mode === 'match') {
        const rows = list.filter((d) => S.done[d.id]);
        g += svgText(30, 156, c.L('Matched pairs', 'मिली हुई जोड़ियाँ'), { size: 15, anchor: 'start', fill: '#5B4630' });
        rows.forEach((d, j) => {
          const y = 166 + j * 34; if (y > H - 30) return;
          const rl = lines(t(d.ans), 50, 2);
          g += `<rect x="18" y="${y}" width="${W - 36}" height="30" rx="8" fill="#FFFFFF" stroke="#D6C7AC"/>` + svgText(28, y + 20, short(t(d.text), 24), { size: 13.5, anchor: 'start', fill: '#1C1B1A' }) + svgText(232, y + 20, '→', { size: 14, fill: '#0F766E' }) +
            rl.map((l, q) => svgText(248, y + (rl.length > 1 ? 13 + q * 13 : 20), l, { size: rl.length > 1 ? 11.5 : 13, w: 600, anchor: 'start', fill: '#0B4F49' })).join('');
        });
        if (!rows.length) g += svgText(320, 220, c.L('Pairs you match show up here.', 'जो जोड़ियाँ मिलाओगे, वो यहाँ दिखेंगी।'), { size: 14, w: 600, fill: '#8A7556' });
      }
      if (cfg.mode === 'order') {
        const per = n <= 4 ? n : Math.ceil(n / 2), bw = (W - 40 - 30 * (per - 1)) / per, bh = n <= 4 ? 150 : 128;
        const nextIdx = S.chain.length;
        g += svgText(320, 38, cfg.kind === 'time' ? c.L('Earliest first', 'सबसे पहले वाला पहले') : c.L('First step first', 'पहला क़दम पहले'), { size: 15, fill: '#5B4630' });
        list.forEach((d, i) => {
          const row = Math.floor(i / per), col = i % per, x = 20 + col * (bw + 30), y = 62 + row * (bh + 44);
          const filled = i < S.chain.length, p = PAL[i % 5];
          if (col < per - 1 && i < n - 1) g += `<path d="M${x + bw + 4} ${y + bh / 2} h22" stroke="#8A7556" stroke-width="2.5" marker-end="url(#${P}-ar)"/>`;
          if (col === per - 1 && i < n - 1) g += `<path d="M${x + bw / 2} ${y + bh + 4} v14 H${20 + bw / 2} v18" stroke="#8A7556" stroke-width="2.5" fill="none" marker-end="url(#${P}-ar)"/>`;
          if (filled) {
            const dd = by[S.chain[i]];
            g += `<g filter="url(#${P}-sh)"><rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="12" fill="${p[1]}" stroke="${p[0]}" stroke-width="2"/></g><circle cx="${x + 18}" cy="${y + 18}" r="12" fill="${p[0]}"/>${svgText(x + 18, y + 23, String(i + 1), { size: 13, fill: '#FFFFFF' })}` + tlines(x + bw / 2, y + 50, t(dd.text), Math.max(8, Math.floor(bw / 8.2)), bh > 140 ? 6 : 5, { size: 14, w: 600, fill: p[2] });
          } else {
            g += `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="12" fill="#FFFFFF" fill-opacity=".55" stroke="${i === nextIdx ? '#C2410C' : '#B8A68A'}" stroke-width="${i === nextIdx ? 3 : 1.5}" stroke-dasharray="7 6"${i === nextIdx ? ` class="${P}-pulse"` : ''}/>` + svgText(x + bw / 2, y + bh / 2 + 8, i === nextIdx ? '?' : String(i + 1), { size: 24, fill: i === nextIdx ? '#C2410C' : '#B8A68A' });
          }
        });
        g = `<defs><marker id="${P}-ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="#8A7556"/></marker></defs>` + g;
      }
      if (S.fly && !c.reduced()) {
        const f = S.fly, k = ease(clamp(f.t, 0, 1)), x = lerp(f.x0, f.x1, k), y = lerp(f.y0, f.y1, k), s = lerp(1, 0.35, k);
        g += `<g transform="translate(${x} ${y}) scale(${s * 0.5})" opacity="${0.9 - k * 0.6}"><rect x="-120" y="-40" width="240" height="80" rx="14" fill="${f.col}" fill-opacity=".25" stroke="${f.col}" stroke-width="4"/></g>`;
      }
      c.set('scene', g);
    },
    tick(c, dt) {
      const S = c.st;
      if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 2.2);
      if (S.fly) { S.fly.t += dt * 2.4; if (S.fly.t >= 1) S.fly = null; }
    },
    act(c, key) {
      const S = c.st, cfg = c.cfg, list = cardsOf(cfg), by = {}; list.forEach((d) => (by[d.id] = d));
      if (key === 'reset') { Object.assign(S, mode.init(cfg)); c.emit('reset'); c.say(T2('All cards are back on the desk.', 'सारे कार्ड मेज़ पर वापस आ गए।')); c.record(T2('Started again', 'फिर से शुरू किया')); return; }
      if (key === 'skip') { if (S.queue.length > 1) { S.queue.push(S.queue.shift()); c.emit('skipped'); c.say(T2('That card went to the back of the pile.', 'वो कार्ड ढेर में पीछे चला गया।')); } return; }
      const [kind, id] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)];
      const ok = (d, txt) => {
        S.done[d.id] = cfg.mode === 'sort' ? id : true; S.last = d.id;
        c.emit((cfg.mode === 'sort' ? 'filed:' : cfg.mode === 'match' ? 'matched:' : 'next:') + d.id);
        c.say(txt); c.record(txt);
        if (Object.keys(S.done).length === list.length) { S.won = true; c.emit(cfg.mode === 'sort' ? 'sorted' : cfg.mode === 'match' ? 'matched' : 'ordered'); if (c.api.celebrate) c.api.celebrate(); }
      };
      const bad = (d, txt, why) => {
        S.wrongs[d.id] = (S.wrongs[d.id] || 0) + 1; S.shake = 1;
        c.emit('missed:' + d.id);
        c.say(S.wrongs[d.id] >= 2 && why ? T2(txt.en + ' Hint: ' + why.en, txt.hi + ' संकेत: ' + why.hi) : txt);
        c.record(txt);
      };
      if (cfg.mode === 'sort' && kind === 'bin') {
        const d = by[S.queue[0]], bi = cfg.bins.findIndex((b) => b.id === id); if (!d || bi < 0) return;
        const b = cfg.bins[bi];
        if (d.goal === id) {
          const nb = cfg.bins.length, bw = (W - 32 - 10 * (nb - 1)) / nb;
          S.fly = { x0: 320, y0: 96, x1: 16 + bi * (bw + 10) + bw / 2, y1: 300, t: 0, col: PAL[bi % 5][0] };
          S.queue.shift();
          ok(d, T2('Right: "' + d.text.en + '" goes in ' + b.label.en + '.', 'सही: "' + d.text.hi + '" ' + b.label.hi + ' में जाता है।'));
        } else bad(d, T2('Not ' + b.label.en + '. Read the card again and try another tray.', b.label.hi + ' नहीं। कार्ड फिर से पढ़ो और दूसरी ट्रे आज़माओ।'), d.why);
      } else if (cfg.mode === 'match' && kind === 'opt') {
        const d = by[S.queue[0]], o = by[id]; if (!d || !o || S.done[id]) return;
        if (id === d.id) {
          S.fly = { x0: 320, y0: 70, x1: 320, y1: 180 + Object.keys(S.done).length * 34, t: 0, col: '#0F766E' };
          S.queue.shift();
          ok(d, T2('Matched: ' + d.text.en + ' → ' + d.ans.en + '.', 'जोड़ी मिली: ' + d.text.hi + ' → ' + d.ans.hi + '।'));
        } else bad(d, T2('"' + o.ans.en + '" is not the partner of this card. Try again.', '"' + o.ans.hi + '" इस कार्ड की जोड़ी नहीं है। फिर कोशिश करो।'), d.why);
      } else if (cfg.mode === 'order' && kind === 'item') {
        const d = by[id]; if (!d || S.done[id]) return;
        const want = list[S.chain.length];
        if (want && want.id === id) {
          S.chain.push(id); S.queue = S.queue.filter((x) => x !== id);
          ok(d, T2('Yes, step ' + S.chain.length + ': ' + d.text.en + '.', 'हाँ, क़दम ' + S.chain.length + ': ' + d.text.hi + '।'));
        } else bad(d, T2('Not yet: "' + d.text.en + '" does not come next. Think about what must happen first.', 'अभी नहीं: "' + d.text.hi + '" अगला नहीं है। सोचो पहले क्या होना ज़रूरी है।'), want && want.why);
      }
    },
    input() {},
  };

  function keysOf(c) {
    const ev = ['skipped', 'reset'];
    if (c.mode === 'sort') return { targets: c.bins.map((b) => 'bin:' + b.id).concat(['skip', 'reset']), events: c.cards.map((d) => 'filed:' + d.id).concat(c.cards.map((d) => 'missed:' + d.id), ['sorted'], ev) };
    if (c.mode === 'match') return { targets: c.pairs.map((p) => 'opt:' + p.id).concat(['skip', 'reset']), events: c.pairs.map((p) => 'matched:' + p.id).concat(c.pairs.map((p) => 'missed:' + p.id), ['matched'], ev) };
    return { targets: c.items.map((p) => 'item:' + p.id).concat(['reset']), events: c.items.map((p) => 'next:' + p.id).concat(c.items.map((p) => 'missed:' + p.id), ['ordered', 'reset']) };
  }

  const CSS = BASE_CSS + `
.${P}-scene{background:#F7F0E3}
.${P}-opts{display:flex;flex-direction:column;gap:8px}
.${P}-bin{min-height:48px;padding:8px 12px;border-radius:14px;border:2px solid var(--c);background:var(--f);color:#1C1B1A;font:700 15px var(--font-body,system-ui,sans-serif);display:flex;gap:10px;align-items:center;text-align:left;cursor:pointer;box-shadow:0 3px 0 rgba(15,23,42,.14);transition:transform .12s}
.${P}-bin:active{transform:translateY(2px);box-shadow:none}
.${P}-bin b{flex:none;width:26px;height:26px;border-radius:50%;background:var(--c);color:#fff;display:grid;place-items:center;font-size:14px}
.${P}-bin:disabled{opacity:.5;cursor:default}
@media (prefers-reduced-motion:reduce){.${P}-bin{transition:none}}
`;

  const IMPL = { sort: mode, match: mode, order: mode };
  NCA_T.register({
    id: TID,
    css: CSS,
    validate(c) {
      if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
      if (!MODES.includes(c.mode)) return ['mode: one of ' + MODES.join(', ')];
      const allowed = { sort: ['bins', 'cards'], match: ['pairs'], order: ['items', 'kind'] }[c.mode];
      const e = checkKeys(c, ['mode', 'title', 'prompt'].concat(allowed));
      ['title', 'prompt'].forEach((k) => { if (c[k] != null && !isBi(c[k])) e.push(k + ': {en, hi} with Hindi in Devanagari'); });
      const ids = (arr, name, min, max) => {
        if (!Array.isArray(arr) || arr.length < min || arr.length > max) { e.push(`${name}: ${min} to ${max} entries`); return false; }
        const seen = new Set();
        arr.forEach((x, i) => {
          if (!x || typeof x !== 'object' || !IDRX.test(x.id || '')) e.push(`${name}[${i}]: needs an id (letters, digits, - or _)`);
          else if (seen.has(x.id)) e.push(`${name}[${i}]: id ${x.id} used twice`); else seen.add(x.id);
        });
        return true;
      };
      const bi = (x, where) => { if (!isBi(x)) e.push(where + ': {en, hi} with Hindi in Devanagari'); };
      if (c.mode === 'sort') {
        const okB = ids(c.bins, 'bins', 2, 5), okC = ids(c.cards, 'cards', 3, 12);
        if (okB) c.bins.forEach((b, i) => { if (b) { bi(b.label, `bins[${i}].label`); const extra = Object.keys(b).filter((k) => !['id', 'label'].includes(k)); if (extra.length) e.push(`bins[${i}]: unknown key ${extra[0]}`); } });
        if (okB && okC) {
          const binIds = c.bins.map((b) => b && b.id);
          c.cards.forEach((d, i) => { if (!d) return; bi(d.text, `cards[${i}].text`); bi(d.why, `cards[${i}].why`); if (!binIds.includes(d.bin)) e.push(`cards[${i}].bin: one of ${binIds.join(', ')}`); const extra = Object.keys(d).filter((k) => !['id', 'text', 'bin', 'why'].includes(k)); if (extra.length) e.push(`cards[${i}]: unknown key ${extra[0]}`); });
          binIds.forEach((b) => { if (!c.cards.some((d) => d && d.bin === b)) e.push(`bins: tray ${b} has no card`); });
        }
      } else if (c.mode === 'match') {
        if (ids(c.pairs, 'pairs', 3, 8)) c.pairs.forEach((d, i) => { if (!d) return; bi(d.left, `pairs[${i}].left`); bi(d.right, `pairs[${i}].right`); bi(d.why, `pairs[${i}].why`); const extra = Object.keys(d).filter((k) => !['id', 'left', 'right', 'why'].includes(k)); if (extra.length) e.push(`pairs[${i}]: unknown key ${extra[0]}`); });
        if (Array.isArray(c.pairs) && new Set(c.pairs.map((d) => d && d.right && d.right.en)).size !== c.pairs.length) e.push('pairs: every answer must be different');
      } else {
        if (ids(c.items, 'items', 3, 8)) c.items.forEach((d, i) => { if (!d) return; bi(d.text, `items[${i}].text`); if (d.why != null) bi(d.why, `items[${i}].why`); const extra = Object.keys(d).filter((k) => !['id', 'text', 'why'].includes(k)); if (extra.length) e.push(`items[${i}]: unknown key ${extra[0]}`); });
        if (c.kind != null && !['chain', 'time'].includes(c.kind)) e.push("kind: 'chain' or 'time'");
      }
      return e;
    },
    keys(c) { return c && MODES.includes(c.mode) && (c.bins || c.pairs || c.items) ? keysOf(c) : { targets: [], events: [] }; },
    demo: { mode: 'sort', bins: [{ id: 'need', label: T2('Needs', 'ज़रूरतें') }, { id: 'want', label: T2('Wants', 'चाहतें') }],
      cards: [{ id: 'water', text: T2('Clean drinking water', 'पीने का साफ़ पानी'), bin: 'need', why: T2('We cannot live without water.', 'पानी के बिना हम जी नहीं सकते।') },
        { id: 'game', text: T2('A new video game', 'नया वीडियो गेम'), bin: 'want', why: T2('Nice to have, but we can live without it.', 'होना अच्छा है, पर इसके बिना भी जी सकते हैं।') },
        { id: 'home', text: T2('A safe place to live', 'रहने की सुरक्षित जगह'), bin: 'need', why: T2('Shelter keeps us safe from rain, heat and cold.', 'घर हमें बारिश, गर्मी और ठंड से बचाता है।') }] },
    modes: MODES,
    mount(root, config, api) { return mountKit(root, config, api, IMPL); },
  });
})();
