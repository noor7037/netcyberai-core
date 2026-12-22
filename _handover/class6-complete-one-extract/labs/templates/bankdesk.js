// Template: Bank desk (Class 7 Social Science, banks and finance). Everyday banking you can try safely:
//   desk    : one customer at a time walks into a bank hall; send them to the right counter (deposit or loan, which
//             account, the RBI or your own bank). Counters fill up and each case says why.
//   fraud   : messages and calls pop up on a phone; mark each Safe or Fraud. A bank never asks for an OTP or PIN.
//   passbook: enter each transaction as a credit (money in) or a debit (money out) and watch the running balance.
//   cheque  : fill the fields of a blank cheque (date, payee, amount in words and figures, signature) and present it.
//   upi     : pay by UPI step by step (scan, amount, check the name, PIN) and watch the request travel from the payer's
//             bank through NPCI to the payee's bank.
//   shares  : a company is a big chapati cut into equal pieces (shares); buy or sell pieces and see a good or a bad
//             year change the price and the value of what you own.
// Config: { mode, title?: {en,hi}, desks?: [{id, label}] (2-4), cases?: [{id, text, desk, why}] (3-10) (desk, fraud),
//           opening?: rupees, rows?: [{id, text, amount, type: 'credit'|'debit', why}] (passbook),
//           payee?: {en,hi}, amount?: rupees, words?: {en,hi} (cheque, upi), payer?: {en,hi} (upi),
//           company?: {en,hi}, pieces?: 4-12, price?: rupees, cash?: rupees (shares) }
(function () {
  'use strict';
  const P = 'sd', TID = 'bankdesk';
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

  // ================================================================= Bank desk (Class 7 Social Science: banks and finance)
  const MODES = ['desk', 'fraud', 'passbook', 'cheque', 'upi', 'shares'];
  const VB = 'viewBox="0 0 640 400"';
  const INK = '#1C1B1A', SAF = '#E8702A', TEAL = '#0F766E', PLUM = '#6D28D9', RED = '#B42318', SKY = '#0369A1', PAPER = '#FFFDF9', LINE = '#E7E1D6';
  const W = {
    again: T2('Start again', 'फिर से शुरू'),
    done: T2('All done! Tap a card in the scene to read it again.', 'सब हो गया! दोबारा पढ़ने के लिए दृश्य में कोई कार्ड छुओ।'),
    right: T2('Right.', 'सही।'),
    notThere: T2('Not there. Read the case again and try another one.', 'वहाँ नहीं। केस फिर पढ़ो और कोई दूसरा चुनो।'),
    now: T2('Now at the bank', 'अभी बैंक में'),
  };
  const rs = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
  const trunc = (s, n) => (s.length > n ? s.slice(0, Math.max(1, n - 1)).trimEnd() + '…' : s);
  // a pill sized for bold text and kept inside the 640-wide scene
  const bpill = (x, y, s, o) => { o = o || {}; const z = o.size || 14, w = Math.max(30, String(s).length * z * 0.64 + 22), h = z + 12, cx = Math.min(634 - w / 2, Math.max(6 + w / 2, x)); return `<g aria-hidden="true"><rect x="${(cx - w / 2).toFixed(1)}" y="${y - h + 5}" width="${w.toFixed(1)}" height="${h}" rx="${h / 2}" fill="${o.bg || 'rgba(15,23,42,.72)'}"/>${svgText(cx, y, s, { size: z, fill: o.fill || '#fff', w: o.w || 700 })}</g>`; };
  function zonesOf(n) { const gap = 14, w = (600 - gap * (n - 1)) / n; return Array.from({ length: n }, (_, i) => ({ x: 20 + i * (w + gap), w })); }
  const bi = (x) => x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && x.en.trim() && x.hi.trim();
  const ID_RE = /^[a-z0-9-]+$/;

  // ---------------------------------------------------------------- shared: one case at a time, send it to the right place
  // keys: put:<desk>, case:<id> (reread), again. events: placed:<case> (right), wrong:<case>, all-placed.
  function assignMode(theme) {
    return {
      init(cfg) { return { i: 0, placed: {}, tries: {}, first: 0, last: null, wrong: 0, fly: null, live: theme.start }; },
      view(c) {
        const t = c.t, cfg = c.cfg;
        const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(theme.aria))}">${theme.bg(c)}<g data-d="scene"></g></svg>`;
        const side = `<p class="${P}-h">${esc(t(cfg.title || theme.ask))}</p><div class="${P}-card" data-d="now"></div><div class="${P}-row">${cfg.desks.map((d) => btn('put:' + d.id, t(d.label), { cls: theme.btnCls ? theme.btnCls(d.id) : 'alt' })).join('')}</div><div class="${P}-card" data-d="why"></div><div class="${P}-row">${btn('again', t(W.again), { cls: 'alt', icon: ICON.reset })}</div>`;
        return { scene, side };
      },
      refresh(c) {
        const S = c.st, t = c.t, cfg = c.cfg, cases = cfg.cases, cur = cases[S.i];
        const Z = zonesOf(cfg.desks.length);
        let g = '';
        cfg.desks.forEach((d, k) => {
          const z = Z[k], mine = cases.filter((x) => S.placed[x.id] === d.id);
          g += theme.zone(c, d, z, k, mine.length);
          mine.forEach((x, j) => {
            const y = theme.tokenTop + j * 30, n = cases.indexOf(x) + 1, label = n + '. ' + trunc(t(x.text), Math.floor((z.w - 24) / 8.6));
            const fly = S.fly && S.fly.id === x.id;
            const style = fly ? ` style="--dx:${(320 - (z.x + z.w / 2)).toFixed(0)}px;--dy:${(70 - y).toFixed(0)}px"` : '';
            g += hit('case:' + x.id, t(x.text), `<g class="${fly ? P + '-fly' : ''}"${style}><rect x="${z.x + 8}" y="${y}" width="${z.w - 16}" height="25" rx="8" fill="#fff" stroke="${theme.col(k)}" stroke-width="2"/>${svgText(z.x + 16, y + 17, label, { size: 13, w: 700, anchor: 'start', fill: INK })}</g>`);
          });
        });
        g += theme.top(c, cur, S);
        c.set('scene', g);
        c.set('now', cur ? `<b>${esc(t(theme.caseLabel))} ${S.i + 1} / ${cases.length}</b><br>${esc(t(cur.text))}` : `<b>${esc(t(W.done))}</b>`);
        const L2 = S.last && cases.find((x) => x.id === S.last);
        c.set('why', L2 ? `<b>${esc(t(L2.text))}</b><br>→ ${esc(t(cfg.desks.find((d) => d.id === L2.desk).label))}. ${esc(t(L2.why))}` : esc(t(theme.tip)));
        cfg.desks.forEach((d) => c.dis('put:' + d.id, !cur));
      },
      act(c, key) {
        const S = c.st, cfg = c.cfg, cases = cfg.cases;
        if (key === 'again') { Object.assign(S, theme.reset ? theme.reset() : {}, { i: 0, placed: {}, tries: {}, first: 0, last: null, wrong: 0, fly: null }); c.say(theme.start); return; }
        if (key.startsWith('case:')) { S.last = key.slice(5); S.fly = null; return; }
        if (!key.startsWith('put:')) return;
        const cur = cases[S.i]; if (!cur) return;
        const desk = key.slice(4);
        if (cur.desk === desk) {
          S.placed[cur.id] = desk; S.last = cur.id; S.fly = { id: cur.id, at: S._t };
          if (!S.tries[cur.id]) S.first++;
          S.i++;
          c.emit('placed:' + cur.id);
          c.say(T2(W.right.en + ' ' + cur.why.en, W.right.hi + ' ' + cur.why.hi));
          c.record(T2(cur.text.en + ' → ' + cfg.desks.find((d) => d.id === desk).label.en, cur.text.hi + ' → ' + cfg.desks.find((d) => d.id === desk).label.hi));
          if (theme.onRight) theme.onRight(c, cur);
          if (S.i >= cases.length) { c.emit('all-placed'); c.say(T2(`All ${cases.length} done, ${S.first} right on the first try. ` + W.done.en, `सभी ${cases.length} हो गए, ${S.first} पहली बार में सही। ` + W.done.hi)); }
        } else {
          S.tries[cur.id] = (S.tries[cur.id] || 0) + 1; S.wrong++;
          c.emit('wrong:' + cur.id);
          c.say(S.tries[cur.id] >= 2 ? T2(W.notThere.en + ' Hint: ' + cur.why.en, W.notThere.hi + ' संकेत: ' + cur.why.hi) : W.notThere);
        }
      },
      input() {},
      tick(c) { const S = c.st; if (S.fly && S._t - S.fly.at > 0.8) S.fly = null; },
      keys(cfg) { const cs = cfg.cases || [], ds = cfg.desks || []; return { targets: ds.map((d) => 'put:' + d.id).concat(cs.map((x) => 'case:' + x.id), ['again']), events: cs.map((x) => 'placed:' + x.id).concat(cs.map((x) => 'wrong:' + x.id), ['all-placed']) }; },
    };
  }
  function checkAssign(c, e, maxDesks) {
    if (!Array.isArray(c.desks) || c.desks.length < 2 || c.desks.length > maxDesks) { e.push(`desks: 2 to ${maxDesks}`); return; }
    const ds = new Set();
    c.desks.forEach((d, i) => { if (!d || !ID_RE.test(d.id || '') || ds.has(d.id)) e.push(`desks ${i + 1}: id (lower-case, unique)`); else ds.add(d.id); if (!bi(d && d.label)) e.push(`desks ${i + 1}: label {en, hi}`); else if (d.label.en.length > 26) e.push(`desks ${i + 1}: label at most 26 characters`); });
    if (!Array.isArray(c.cases) || c.cases.length < 3 || c.cases.length > 10) { e.push('cases: 3 to 10'); return; }
    const cs = new Set();
    c.cases.forEach((x, i) => {
      const w = 'cases ' + (i + 1);
      if (!x || !ID_RE.test(x.id || '') || cs.has(x.id)) e.push(w + ': id (lower-case, unique)'); else cs.add(x.id);
      if (!bi(x && x.text)) e.push(w + ': text {en, hi}'); else if (x.text.en.length > 110) e.push(w + ': text at most 110 characters');
      if (!bi(x && x.why)) e.push(w + ': why {en, hi}');
      if (!ds.has(x && x.desk)) e.push(w + ': desk must be one of the desk ids');
    });
    c.desks.forEach((d) => { if (!c.cases.some((x) => x.desk === d.id)) e.push('desk ' + d.id + ' has no case'); });
  }

  // ---------------------------------------------------------------- desk: a bank hall with counters
  const DESK_COL = [TEAL, SAF, PLUM, SKY];
  const bankTheme = {
    aria: T2('A bank hall with counters', 'काउंटरों वाला बैंक हॉल'),
    ask: T2('Send each customer to the right counter', 'हर ग्राहक को सही काउंटर पर भेजो'),
    caseLabel: T2('Customer', 'ग्राहक'),
    start: T2('A customer is waiting at the door. Read what they want, then pick a counter.', 'दरवाज़े पर एक ग्राहक खड़ा है। पढ़ो वह क्या चाहता है, फिर काउंटर चुनो।'),
    tip: T2('A bank keeps people’s deposits safe and lends money to others who need it.', 'बैंक लोगों की जमा रक़म सुरक्षित रखता है और ज़रूरतमंदों को उधार देता है।'),
    tokenTop: 262,
    col: (k) => DESK_COL[k % 4],
    bg(c) {
      const t = c.t;
      return `<rect width="640" height="400" fill="${PAPER}"/><rect y="150" width="640" height="250" fill="#F4EEE3"/>${Array.from({ length: 16 }, (_, i) => `<path d="M${i * 40} 400 L${320 + (i * 40 - 320) * 0.55} 150" stroke="${LINE}" stroke-width="1"/>`).join('')}<path d="M0 150 H640" stroke="${LINE}" stroke-width="2"/>${bpill(320, 140, t(T2('Bank hall', 'बैंक हॉल')), { size: 13, bg: INK })}`;
    },
    zone(c, d, z, k, n) {
      const t = c.t, col = DESK_COL[k % 4], cx = z.x + z.w / 2;
      return `<g aria-hidden="true"><rect x="${z.x}" y="160" width="${z.w}" height="236" rx="14" fill="#fff" stroke="${col}" stroke-width="2.5"/><rect x="${z.x}" y="160" width="${z.w}" height="46" rx="14" fill="${col}"/><rect x="${z.x}" y="190" width="${z.w}" height="16" fill="${col}"/>${wrapText(cx, 179, t(d.label), Math.max(10, Math.floor(z.w / 9)), { size: 14, fill: '#fff' })}<circle cx="${cx}" cy="226" r="11" fill="#F2C9A0"/><path d="M${cx - 16} 252 q16 -22 32 0" fill="${col}"/><rect x="${z.x + 10}" y="248" width="${z.w - 20}" height="8" rx="3" fill="#C8B9A4"/>${svgText(z.x + z.w - 14, 232, String(n), { size: 15, fill: col, anchor: 'end' })}</g>`;
    },
    top(c, cur, S) {
      const t = c.t;
      if (!cur) return bpill(320, 80, t(W.done).split('!')[0] + '!', { size: 16, bg: TEAL });
      const shake = S.wrong ? ` class="${P}-shake${S.wrong % 2}"` : '';
      return `<g${shake}><rect x="80" y="18" width="480" height="104" rx="16" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="122" cy="56" r="17" fill="#F2C9A0"/><path d="M98 104 q24 -34 48 0" fill="${SAF}"/>${wrapText(350, 52, t(cur.text), 44, { size: 16, w: 700, fill: INK })}</g>`;
    },
  };
  // ---------------------------------------------------------------- fraud: a phone with messages
  const phoneTheme = {
    aria: T2('A phone with a new message', 'नए संदेश वाला फ़ोन'),
    ask: T2('Is this message safe or a fraud?', 'यह संदेश सुरक्षित है या ठगी?'),
    caseLabel: T2('Message', 'संदेश'),
    start: T2('A message has arrived. Read it carefully, then mark it Safe or Fraud.', 'एक संदेश आया है। ध्यान से पढ़ो, फिर उसे सुरक्षित या ठगी चुनो।'),
    tip: T2('A bank never asks for your OTP, PIN or password. If money is lost to fraud, call helpline 1930 at once.', 'बैंक कभी ओटीपी, पिन या पासवर्ड नहीं माँगता। ठगी में पैसा जाए तो तुरंत हेल्पलाइन 1930 पर फ़ोन करो।'),
    tokenTop: 250,
    col: (k) => [TEAL, RED, PLUM, SKY][k % 4],
    btnCls: (id) => (/fraud|scam/.test(id) ? 'warm' : 'good'),
    bg() { return `<rect width="640" height="400" fill="#EEF2F7"/>`; },
    zone(c, d, z, k, n) {
      const t = c.t, col = [TEAL, RED, PLUM, SKY][k % 4], cx = z.x + z.w / 2, bad = /fraud|scam/.test(d.id);
      const icon = bad ? `<path d="M${cx - 14} 222 l14 -24 l14 24 z" fill="${RED}"/><path d="M${cx} 206 v8" stroke="#fff" stroke-width="3"/><circle cx="${cx}" cy="218" r="1.8" fill="#fff"/>` : `<path d="M${cx - 13} 196 h26 v12 q0 14 -13 20 q-13 -6 -13 -20 z" fill="${TEAL}"/><path d="M${cx - 6} 208 l4 5 l8 -9" stroke="#fff" stroke-width="3" fill="none"/>`;
      return `<g aria-hidden="true"><rect x="${z.x}" y="160" width="${z.w}" height="236" rx="14" fill="#fff" stroke="${col}" stroke-width="2.5"/>${svgText(cx, 184, t(d.label), { size: 15, fill: col })}${icon}${svgText(z.x + z.w - 14, 184, String(n), { size: 15, fill: col, anchor: 'end' })}</g>`;
    },
    top(c, cur, S) {
      const t = c.t;
      if (!cur) return bpill(320, 80, t(W.done).split('!')[0] + '!', { size: 16, bg: TEAL });
      const shake = S.wrong ? ` class="${P}-shake${S.wrong % 2}"` : '';
      return `<g${shake}><rect x="150" y="8" width="340" height="140" rx="22" fill="${INK}"/><rect x="162" y="22" width="316" height="112" rx="12" fill="#F8FAFC"/><rect x="176" y="34" width="288" height="88" rx="14" fill="#E3EEF9"/>${wrapText(320, 58, t(cur.text), 32, { size: 14, w: 700, fill: INK })}</g>`;
    },
  };
  const deskMode = assignMode(bankTheme);
  const fraudMode = assignMode(phoneTheme);

  // ---------------------------------------------------------------- passbook: credits, debits and a running balance
  const passMode = {
    init(cfg) { return { i: 0, bal: cfg.opening != null ? cfg.opening : 1000, done: [], last: null, wrong: 0, live: T2('Read the next transaction. Is money coming in (credit) or going out (debit)?', 'अगला लेन-देन पढ़ो। पैसा आ रहा है (क्रेडिट) या जा रहा है (डेबिट)?') }; },
    view(c) {
      const t = c.t;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A bank passbook page', 'बैंक पासबुक का पन्ना')))}"><rect width="640" height="400" fill="#E9E2D3"/><rect x="18" y="14" width="604" height="372" rx="12" fill="${PAPER}" stroke="#C8B9A4" stroke-width="2"/><rect x="18" y="14" width="604" height="44" rx="12" fill="${SKY}"/><rect x="18" y="44" width="604" height="14" fill="${SKY}"/>${svgText(320, 43, t(T2('Savings account passbook', 'बचत खाते की पासबुक')), { size: 17, fill: '#fff' })}<g data-d="scene"></g></svg>`;
      const side = `<p class="${P}-h">${esc(t(T2('Enter each line in the passbook', 'हर लाइन पासबुक में चढ़ाओ')))}</p><div class="${P}-card" data-d="now"></div><div class="${P}-row">${btn('cr', t(T2('Credit: money in', 'क्रेडिट: पैसा आया')), { cls: 'good' })}${btn('dr', t(T2('Debit: money out', 'डेबिट: पैसा गया')), { cls: 'warm' })}</div>${meter('bal', t(T2('Balance', 'बाक़ी रक़म')))}<div class="${P}-row">${btn('again', t(W.again), { cls: 'alt', icon: ICON.reset })}</div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, rows = c.cfg.rows, cur = rows[S.i];
      const cols = [36, 300, 410, 510];
      let g = `<g aria-hidden="true">${[T2('Particulars', 'विवरण'), T2('Debit (out)', 'डेबिट (गया)'), T2('Credit (in)', 'क्रेडिट (आया)'), T2('Balance', 'बाक़ी')].map((h, k) => svgText(cols[k] + (k ? 50 : 0), 82, t(h), { size: 14, fill: INK, anchor: k ? 'middle' : 'start' })).join('')}<path d="M30 92 H610" stroke="${INK}" stroke-width="1.5"/>${[290, 400, 500].map((x) => `<path d="M${x} 66 V378" stroke="${LINE}" stroke-width="1.5"/>`).join('')}`;
      g += svgText(36, 116, t(T2('Opening balance', 'शुरुआती रक़म')), { size: 14, w: 600, fill: '#57534E', anchor: 'start' }) + svgText(560, 116, rs(c.cfg.opening != null ? c.cfg.opening : 1000), { size: 14, fill: INK });
      let bal = c.cfg.opening != null ? c.cfg.opening : 1000;
      S.done.forEach((r, j) => {
        const y = 146 + j * 28; bal += r.type === 'credit' ? r.amount : -r.amount;
        const fresh = j === S.done.length - 1 && S.last === r.id;
        g += `<g class="${fresh ? P + '-pop' : ''}">${svgText(36, y, trunc(t(r.text), 34), { size: 14, w: 600, fill: INK, anchor: 'start' })}${r.type === 'debit' ? svgText(350, y, rs(r.amount), { size: 14, fill: RED }) : ''}${r.type === 'credit' ? svgText(450, y, rs(r.amount), { size: 14, fill: TEAL }) : ''}${svgText(560, y, rs(bal), { size: 14, fill: INK })}</g><path d="M30 ${y + 9} H610" stroke="${LINE}"/>`;
      });
      if (cur) { const y = 146 + S.done.length * 28; g += `<rect x="30" y="${y - 18}" width="580" height="26" rx="6" fill="#FBF1D3" class="${P}-pulse"/>${svgText(36, y, trunc(t(cur.text), 34) + '  ' + rs(cur.amount), { size: 14, w: 700, fill: '#92400E', anchor: 'start' })}${svgText(560, y, '?', { size: 15, fill: '#92400E' })}`; }
      g += '</g>';
      c.set('scene', g);
      c.set('now', cur ? `<b>${esc(t(T2('Line', 'लाइन')))} ${S.i + 1} / ${rows.length}:</b> ${esc(t(cur.text))} <b>${rs(cur.amount)}</b>` : `<b>${esc(t(T2('Passbook up to date.', 'पासबुक पूरी हो गई।')))}</b> ${esc(t(T2('Closing balance', 'आख़िरी बाक़ी रक़म')))} ${rs(S.bal)}`);
      const top = Math.max(S.bal, ...rows.map((r) => r.amount)) * 1.4 || 1;
      c.meter('bal', S.bal / top, rs(S.bal));
      c.dis('cr', !cur); c.dis('dr', !cur);
    },
    act(c, key) {
      const S = c.st, rows = c.cfg.rows;
      if (key === 'again') { Object.assign(S, passMode.init(c.cfg)); return; }
      const cur = rows[S.i]; if (!cur || (key !== 'cr' && key !== 'dr')) return;
      const type = key === 'cr' ? 'credit' : 'debit';
      if (type === cur.type) {
        S.bal += type === 'credit' ? cur.amount : -cur.amount; S.done.push(cur); S.last = cur.id; S.i++;
        c.emit('entered:' + cur.id);
        c.say(T2(`${type === 'credit' ? 'Credit' : 'Debit'} ${rs(cur.amount)}. ${cur.why.en} Balance now ${rs(S.bal)}.`, `${type === 'credit' ? 'क्रेडिट' : 'डेबिट'} ${rs(cur.amount)}। ${cur.why.hi} अब बाक़ी ${rs(S.bal)}।`));
        c.record(T2(cur.text.en + ': ' + type, cur.text.hi + ': ' + (type === 'credit' ? 'क्रेडिट' : 'डेबिट')));
        if (S.i >= rows.length) c.emit('balanced');
      } else {
        S.wrong++; c.emit('wrong:' + cur.id);
        c.say(T2('Think again: does this put money into the account, or take it out? ' + cur.why.en, 'फिर सोचो: इससे खाते में पैसा आता है या जाता है? ' + cur.why.hi));
      }
    },
    input() {},
    keys(cfg) { const r = cfg.rows || []; return { targets: ['cr', 'dr', 'again'], events: r.map((x) => 'entered:' + x.id).concat(r.map((x) => 'wrong:' + x.id), ['balanced']) }; },
  };

  // ---------------------------------------------------------------- cheque: fill the fields and present it
  const CQ = [
    { id: 'date', n: T2('Date', 'तारीख़'), why: T2('The date shows the day the cheque is issued. A bank pays a cheque only for a few months after its date.', 'तारीख़ बताती है कि चेक किस दिन जारी हुआ। बैंक तारीख़ के कुछ महीने बाद तक ही चेक का भुगतान करता है।') },
    { id: 'payee', n: T2('Pay (payee’s name)', 'भुगतान पाने वाले का नाम'), why: T2('Only the person or business named here can receive the money.', 'पैसा सिर्फ़ यहाँ लिखा व्यक्ति या व्यवसाय पा सकता है।') },
    { id: 'words', n: T2('Rupees in words', 'रक़म शब्दों में'), why: T2('Writing the amount in words makes it hard to change and avoids mistakes.', 'रक़म शब्दों में लिखने से उसे बदलना मुश्किल होता है और ग़लती नहीं होती।') },
    { id: 'figures', n: T2('Amount in figures', 'रक़म अंकों में'), why: T2('The figures must match the words exactly.', 'अंक शब्दों से ठीक-ठीक मिलने चाहिए।') },
    { id: 'sign', n: T2('Signature', 'हस्ताक्षर'), why: T2('The account holder signs to say “I agree to pay”. The bank checks it against its records.', 'खाताधारक हस्ताक्षर करके कहता है “मैं भुगतान के लिए सहमत हूँ”। बैंक इसे अपने रिकॉर्ड से मिलाता है।') },
    { id: 'cross', n: T2('Two lines: A/c payee', 'दो लकीरें: A/c payee'), why: T2('Two lines across the corner (a crossed cheque) mean the money can only go into the payee’s bank account, not be paid in cash.', 'कोने पर दो लकीरें (क्रॉस चेक) का मतलब है पैसा सिर्फ़ पाने वाले के बैंक खाते में जाएगा, नकद नहीं मिलेगा।') },
  ];
  const NEED = ['date', 'payee', 'words', 'figures', 'sign'];
  const chequeMode = {
    init() { return { f: {}, last: null, paid: false, live: T2('Tap each part of the cheque to fill it in, then present it at the bank.', 'चेक का हर हिस्सा छूकर भरो, फिर बैंक में जमा करो।') }; },
    view(c) {
      const t = c.t;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A blank cheque', 'एक ख़ाली चेक')))}"><rect width="640" height="400" fill="#EFE9FB"/><g data-d="scene"></g></svg>`;
      const side = `<p class="${P}-h">${esc(t(T2('Fill in the cheque', 'चेक भरो')))}</p><div class="${P}-row">${CQ.map((q) => chip('field:' + q.id, t(q.n), false)).join('')}</div><div class="${P}-card" data-d="card"></div><div class="${P}-row">${btn('present', t(T2('Present at the bank', 'बैंक में जमा करो')), { cls: 'good' })}${btn('again', t(W.again), { cls: 'alt', icon: ICON.reset })}</div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, f = S.f, cfg = c.cfg;
      const box = (id, x, y, w, h) => hit('field:' + id, t(CQ.find((q) => q.id === id).n), `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${f[id] ? '#E4F3EA' : 'rgba(232,112,42,.10)'}" stroke="${f[id] ? TEAL : SAF}" stroke-width="2" stroke-dasharray="${f[id] ? '0' : '6 4'}"/>`);
      const fill = (id, x, y, s, o) => (f[id] ? `<g class="${S.last === id ? P + '-pop' : ''}">${svgText(x, y, s, Object.assign({ size: 16, w: 600, fill: '#1E3A8A', anchor: 'start' }, o || {}))}</g>` : '');
      let g = `<rect x="24" y="60" width="592" height="270" rx="12" fill="#FDFBF5" stroke="#9A8F7C" stroke-width="2"/><rect x="24" y="60" width="592" height="38" rx="12" fill="#E3EEF9"/><rect x="24" y="86" width="592" height="12" fill="#E3EEF9"/>${svgText(40, 86, t(T2('Sahyog Bank (a pretend bank)', 'सहयोग बैंक (काल्पनिक बैंक)')), { size: 15, fill: SKY, anchor: 'start' })}`;
      g += box('date', 452, 106, 150, 32) + svgText(446, 128, t(T2('Date', 'तारीख़')), { size: 13, w: 600, fill: '#57534E', anchor: 'end' }) + fill('date', 462, 128, cfg.date || '12-08-2026');
      g += box('payee', 92, 148, 510, 34) + svgText(40, 171, t(T2('Pay', 'भुगतान करें')), { size: 14, fill: INK, anchor: 'start' }) + fill('payee', 102, 171, t(cfg.payee)) + svgText(596, 196, t(T2('or bearer', 'या धारक')), { size: 12, w: 600, fill: '#57534E', anchor: 'end' });
      g += box('words', 112, 204, 330, 46) + svgText(40, 226, t(T2('Rupees', 'रुपये')), { size: 14, fill: INK, anchor: 'start' }) + (f.words ? wrapText(120, 222, t(cfg.words) + ' ' + t(T2('only', 'मात्र')), 40, { size: 13, w: 600, fill: '#1E3A8A', anchor: 'start' }) : '');
      g += box('figures', 462, 210, 140, 36) + svgText(474, 234, '₹', { size: 16, fill: INK, anchor: 'start' }) + fill('figures', 492, 235, Math.round(cfg.amount).toLocaleString('en-IN') + '/-');
      g += svgText(40, 280, t(T2('A/c No. 0000 0000 00 (pretend)', 'खाता नं. 0000 0000 00 (काल्पनिक)')), { size: 13, w: 600, fill: '#57534E', anchor: 'start' });
      g += box('sign', 432, 262, 170, 48) + svgText(517, 324, t(T2('Signature', 'हस्ताक्षर')), { size: 12, w: 600, fill: '#57534E' }) + (f.sign ? `<path class="${S.last === 'sign' ? P + '-draw' : ''}" d="M446 296 c10 -26 18 18 30 -8 s14 -14 22 6 s18 -16 28 -2 s20 4 34 -10" fill="none" stroke="#1E3A8A" stroke-width="2.5" pathLength="1"/>` : '');
      g += hit('field:cross', t(CQ[5].n), `<rect x="30" y="100" width="70" height="44" fill="${f.cross ? '#E4F3EA' : 'rgba(232,112,42,.08)'}" rx="4"/>` + (f.cross ? `<path d="M34 140 L70 104 M48 142 L86 104" stroke="#1E3A8A" stroke-width="2"/>${svgText(64, 128, 'A/c payee', { size: 11, w: 700, fill: '#1E3A8A', extra: 'transform="rotate(-45 64 124)"' })}` : ''));
      const miss = NEED.filter((x) => !f[x]);
      if (S.paid) g += bpill(320, 372, t(T2('Accepted: money goes to the payee', 'स्वीकार: पैसा पाने वाले को जाएगा')), { size: 15, bg: TEAL });
      else g += bpill(320, 372, miss.length ? t(T2(`${miss.length} part(s) still blank`, `अभी ${miss.length} हिस्से ख़ाली`)) : t(T2('Ready to present', 'जमा करने के लिए तैयार')), { size: 14, bg: miss.length ? '#57534E' : SKY });
      g += svgText(320, 40, t(T2('Pay to:', 'भुगतान:')) + ' ' + t(cfg.payee) + '  ·  ' + rs(cfg.amount), { size: 15, fill: PLUM });
      c.set('scene', g);
      CQ.forEach((q) => c.press('field:' + q.id, !!f[q.id]));
      const L2 = S.last && CQ.find((q) => q.id === S.last);
      c.set('card', L2 ? `<b>${esc(t(L2.n))}</b><br>${esc(t(L2.why))}` : esc(t(T2('A cheque is a written order to your bank to pay someone from your account.', 'चेक अपने बैंक को लिखा आदेश है कि तुम्हारे खाते से किसी को भुगतान करे।'))));
    },
    act(c, key) {
      const S = c.st;
      if (key === 'again') { Object.assign(S, chequeMode.init()); return; }
      if (key.startsWith('field:')) {
        const id = key.slice(6); if (!CQ.some((q) => q.id === id)) return;
        S.f[id] = true; S.last = id; S.paid = false;
        c.emit('filled:' + id);
        c.say(CQ.find((q) => q.id === id).why);
        c.record(T2('Filled ' + CQ.find((q) => q.id === id).n.en, CQ.find((q) => q.id === id).n.hi + ' भरा'));
        return;
      }
      if (key === 'present') {
        const miss = NEED.filter((x) => !S.f[x]);
        if (miss.length) { S.paid = false; c.emit('missing'); c.say(T2('The bank returns it: ' + miss.map((x) => CQ.find((q) => q.id === x).n.en).join(', ') + ' is blank.', 'बैंक चेक लौटा देता है: ' + miss.map((x) => CQ.find((q) => q.id === x).n.hi).join(', ') + ' ख़ाली है।')); }
        else { S.paid = true; c.emit('paid'); c.say(S.f.cross ? T2('Accepted. Because it is crossed, the money goes into the payee’s bank account.', 'स्वीकार। क्रॉस होने के कारण पैसा पाने वाले के बैंक खाते में जाएगा।') : T2('Accepted. The bank pays the payee from your account.', 'स्वीकार। बैंक तुम्हारे खाते से पाने वाले को भुगतान करता है।')); c.record(T2('Cheque accepted', 'चेक स्वीकार हुआ')); }
      }
    },
    input() {},
    keys() { return { targets: CQ.map((q) => 'field:' + q.id).concat(['present', 'again']), events: CQ.map((q) => 'filled:' + q.id).concat(['missing', 'paid']) }; },
  };

  // ---------------------------------------------------------------- upi: pay step by step, then watch the request travel
  const US = [
    { id: 'scan', n: T2('Scan the QR code', 'क्यूआर कोड स्कैन करो') },
    { id: 'amount', n: T2('Type the amount', 'रक़म लिखो') },
    { id: 'check', n: T2('Check the name', 'नाम जाँचो') },
    { id: 'pin', n: T2('Type your UPI PIN', 'अपना यूपीआई पिन डालो') },
  ];
  const HOPS = [T2('Your bank', 'तुम्हारा बैंक'), T2('NPCI', 'एनपीसीआई'), T2('Payee’s bank', 'पाने वाले का बैंक')];
  const upiMode = {
    init(cfg) { return { k: 0, sent: false, p: 0, bal1: 2000, bal2: 500, done: false, live: T2('Pay by UPI. Do the steps in order, starting with the QR code.', 'यूपीआई से भुगतान करो। कदम क्रम से करो, क्यूआर कोड से शुरू।') }; },
    view(c) {
      const t = c.t;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A UPI payment travelling between banks', 'बैंकों के बीच जाता यूपीआई भुगतान')))}"><rect width="640" height="400" fill="${PAPER}"/><g data-d="scene"></g></svg>`;
      const side = `<p class="${P}-h">${esc(t(T2('Pay by UPI', 'यूपीआई से भुगतान')))}</p><div class="${P}-row">${US.map((s) => btn('step:' + s.id, t(s.n), { cls: 'alt' })).join('')}${btn('pay', t(T2('Pay', 'भुगतान करो')), { cls: 'good' })}</div><div class="${P}-card" data-d="card"></div><div class="${P}-row">${btn('again', t(W.again), { cls: 'alt', icon: ICON.reset })}</div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, cfg = c.cfg, amt = cfg.amount || 150;
      const scr = ['', 'scan', 'amount', 'check', 'pin'][S.k];
      let ph = `<rect x="22" y="30" width="170" height="330" rx="24" fill="${INK}"/><rect x="32" y="52" width="150" height="286" rx="12" fill="#fff"/>`;
      const lines = [];
      if (S.k === 0) { ph += `<rect x="62" y="110" width="90" height="90" fill="#fff" stroke="${INK}" stroke-width="3"/>${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${70 + (i % 3) * 26}" y="${118 + Math.floor(i / 3) * 40}" width="18" height="18" fill="${INK}"/>`).join('')}`; lines.push(t(T2('Point at the QR code', 'क्यूआर कोड पर कैमरा रखो'))); }
      if (S.k >= 1) lines.push(t(T2('To:', 'को:')) + ' ' + t(cfg.payee));
      if (S.k >= 2) lines.push(rs(amt));
      if (S.k >= 3) lines.push(t(T2('Name checked ✓', 'नाम जाँचा ✓')));
      if (S.k >= 4) lines.push('PIN ● ● ● ●');
      if (S.done) lines.push(t(T2('Paid ✓', 'भुगतान हुआ ✓')));
      lines.forEach((l, i) => { ph += svgText(107, (S.k === 0 ? 236 : 96) + i * 34, l, { size: 14, fill: i === lines.length - 1 && S.done ? TEAL : INK }); });
      ph += svgText(107, 76, t(cfg.payer || T2('You', 'तुम')), { size: 13, fill: SKY });
      const xs = [270, 410, 550], y = 120;
      let fl = '';
      xs.forEach((x, i) => { const lit = S.sent && S.p >= i / 2; fl += `<rect x="${x - 60}" y="${y - 30}" width="120" height="60" rx="12" fill="${lit ? '#E3EEF9' : '#fff'}" stroke="${i === 1 ? PLUM : SKY}" stroke-width="2.5"/>${wrapText(x, y - 4, t(HOPS[i]), 14, { size: 14, fill: INK })}`; if (i < 2) fl += `<path d="M${x + 62} ${y} H${xs[i + 1] - 64}" stroke="${LINE}" stroke-width="4"/>`; });
      fl += `<path d="M192 ${y} H208" stroke="${LINE}" stroke-width="4"/>`;
      if (S.sent && !S.done) { const px = 200 + S.p * 350; fl += `<circle cx="${px}" cy="${y}" r="9" fill="${SAF}"/>`; }
      fl += svgText(270, 200, t(T2('Your balance', 'तुम्हारी बाक़ी रक़म')), { size: 13, w: 600, fill: '#57534E' }) + svgText(270, 222, rs(S.bal1), { size: 17, fill: INK });
      fl += svgText(550, 200, t(cfg.payee) + ': ' + t(T2('balance', 'बाक़ी')), { size: 13, w: 600, fill: '#57534E' }) + svgText(550, 222, rs(S.bal2), { size: 17, fill: INK });
      fl += wrapText(410, 270, t(T2('NPCI runs UPI. It passes the request between the two banks; the money moves from one bank account to the other.', 'एनपीसीआई यूपीआई चलाता है। यह दोनों बैंकों के बीच अनुरोध पहुँचाता है; पैसा एक बैंक खाते से दूसरे में जाता है।')), 48, { size: 13, w: 600, fill: '#57534E' });
      c.set('scene', ph + fl);
      US.forEach((s, i) => { c.dis('step:' + s.id, S.sent); c.press('step:' + s.id, S.k > i); });
      c.dis('pay', S.sent);
      c.set('card', esc(t(S.k >= 4 ? T2('Only you type your PIN, hidden as dots. Never tell anyone your PIN or OTP, not even someone who says they are from the bank.', 'पिन सिर्फ़ तुम डालते हो, बिंदुओं में छिपा। अपना पिन या ओटीपी किसी को मत बताओ, बैंक का नाम लेने वाले को भी नहीं।') : T2('UPI lets you pay from your bank account using a phone, any time of day.', 'यूपीआई से तुम फ़ोन के ज़रिए अपने बैंक खाते से कभी भी भुगतान कर सकते हो।'))));
      void scr;
    },
    act(c, key) {
      const S = c.st;
      if (key === 'again') { Object.assign(S, upiMode.init(c.cfg)); return; }
      if (key.startsWith('step:')) {
        const i = US.findIndex((s) => s.id === key.slice(5)); if (i < 0 || S.sent) return;
        if (i > S.k) { c.say(T2('Not yet. First: ' + US[S.k].n.en + '.', 'अभी नहीं। पहले: ' + US[S.k].n.hi + '।')); return; }
        S.k = Math.max(S.k, i + 1);
        c.emit('did:' + US[i].id);
        const msg = [T2('The QR code tells the app whom to pay.', 'क्यूआर कोड ऐप को बताता है कि किसे भुगतान करना है।'), T2('Type the amount carefully.', 'रक़म ध्यान से लिखो।'), T2('Always check the name on the screen before paying.', 'भुगतान से पहले स्क्रीन पर नाम ज़रूर जाँचो।'), T2('Your PIN is secret. It shows only as dots.', 'तुम्हारा पिन गुप्त है। यह सिर्फ़ बिंदुओं में दिखता है।')][i];
        c.say(msg); return;
      }
      if (key === 'pay') {
        if (S.k < 4) { c.say(T2('Not yet. First: ' + US[S.k].n.en + '.', 'अभी नहीं। पहले: ' + US[S.k].n.hi + '।')); return; }
        if (S.sent) return;
        S.sent = true; S.p = 0; c.emit('paid');
        c.say(T2('The request goes to your bank, then NPCI, then the payee’s bank.', 'अनुरोध तुम्हारे बैंक, फिर एनपीसीआई, फिर पाने वाले के बैंक जाता है।'));
        c.record(T2('Paid by UPI', 'यूपीआई से भुगतान किया'));
      }
    },
    tick(c, dt) {
      const S = c.st; if (!S.sent || S.done) return;
      S.p = Math.min(1, S.p + dt * (c.reduced() ? 5 : 0.45));
      if (S.p >= 1) { S.done = true; const a = c.cfg.amount || 150; S.bal1 -= a; S.bal2 += a; c.emit('credited'); c.say(T2(`Done in seconds: ${rs(a)} left your account and reached ${c.cfg.payee.en}’s account.`, `कुछ ही पलों में: ${rs(a)} तुम्हारे खाते से निकलकर ${c.cfg.payee.hi} के खाते में पहुँचे।`)); }
    },
    input() {},
    keys() { return { targets: US.map((s) => 'step:' + s.id).concat(['pay', 'again']), events: US.map((s) => 'did:' + s.id).concat(['paid', 'credited']) }; },
  };

  // ---------------------------------------------------------------- shares: a company as a chapati cut into pieces
  const sharesMode = {
    init(cfg) { const price = cfg.price || 100; return { own: 0, cash: cfg.cash != null ? cfg.cash : 300, price, hist: [price], last: null, live: T2('The company is cut into equal pieces called shares. Buy a piece to own a part of it.', 'कंपनी बराबर टुकड़ों में बँटी है जिन्हें शेयर कहते हैं। एक टुकड़ा ख़रीदो और उसके हिस्सेदार बनो।') }; },
    view(c) {
      const t = c.t;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A company shown as a chapati cut into shares', 'शेयरों में कटी रोटी जैसी कंपनी')))}"><rect width="640" height="400" fill="${PAPER}"/><g data-d="scene"></g></svg>`;
      const side = `<p class="${P}-h">${esc(t(c.cfg.company))}</p><div class="${P}-row">${btn('buy', t(T2('Buy 1 share', '1 शेयर ख़रीदो')), { cls: 'good' })}${btn('sell', t(T2('Sell 1 share', '1 शेयर बेचो')), { cls: 'alt' })}</div><div class="${P}-row">${btn('news:good', t(T2('A good year', 'अच्छा साल')), { cls: 'alt' })}${btn('news:bad', t(T2('A bad year', 'बुरा साल')), { cls: 'warm' })}</div>${meter('val', t(T2('Your shares are worth', 'तुम्हारे शेयरों का मूल्य')))}<div class="${P}-row">${btn('again', t(W.again), { cls: 'alt', icon: ICON.reset })}</div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, n = c.cfg.pieces || 10, cx = 170, cy = 200, r = 130;
      let g = `<circle cx="${cx}" cy="${cy}" r="${r + 6}" fill="#E9C58E"/>`;
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2;
        const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0), x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
        const mine = i < S.own;
        g += `<path d="M${cx} ${cy} L${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z" fill="${mine ? SAF : '#F3D9A9'}" stroke="#B7791F" stroke-width="2"/>`;
        if (mine) { const am = (a0 + a1) / 2; g += svgText((cx + r * 0.66 * Math.cos(am)).toFixed(0), (cy + r * 0.66 * Math.sin(am) + 5).toFixed(0), t(T2('You', 'तुम')), { size: 13, fill: '#fff' }); }
      }
      g += svgText(cx, 46, t(T2(`${n} equal shares`, `${n} बराबर शेयर`)), { size: 16, fill: INK });
      g += svgText(cx, 376, t(T2(`You own ${S.own} of ${n} = ${Math.round((S.own / n) * 100)}% of the company`, `तुम्हारे पास ${n} में से ${S.own} = कंपनी का ${Math.round((S.own / n) * 100)}%`)), { size: 14, fill: INK });
      const bx = 350, by = 70, bw = 260, bh = 150, hs = S.hist.slice(-8), mx = Math.max(...hs) * 1.2, mn = 0;
      g += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="10" fill="#fff" stroke="${LINE}" stroke-width="2"/>${svgText(bx + bw / 2, by - 12, t(T2('Price of one share', 'एक शेयर का दाम')) + ': ' + rs(S.price), { size: 15, fill: INK })}`;
      const pts = hs.map((v, i) => [bx + 20 + (hs.length < 2 ? 0 : (i * (bw - 40)) / (hs.length - 1)), by + bh - 15 - ((v - mn) / (mx - mn)) * (bh - 30)]);
      g += `<polyline points="${pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}" fill="none" stroke="${SKY}" stroke-width="3"/>${pts.map((p) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4" fill="${SKY}"/>`).join('')}`;
      g += svgText(bx + bw / 2, 260, t(T2('Cash in hand', 'हाथ में नकद')) + ': ' + rs(S.cash), { size: 15, fill: INK });
      g += svgText(bx + bw / 2, 290, t(T2('Shares worth', 'शेयरों का मूल्य')) + ': ' + rs(S.own * S.price), { size: 15, fill: SAF });
      g += wrapText(bx + bw / 2, 324, t(T2('A share price goes up when the company does well and down when it does badly. Owners share both.', 'कंपनी अच्छा करे तो शेयर का दाम बढ़ता है, बुरा करे तो घटता है। हिस्सेदार दोनों में साझेदार हैं।')), 36, { size: 13, w: 600, fill: '#57534E' });
      c.set('scene', g);
      c.meter('val', (S.own * S.price) / Math.max(1, (c.cfg.pieces || 10) * Math.max(...S.hist) * 0.5), rs(S.own * S.price));
    },
    act(c, key) {
      const S = c.st, n = c.cfg.pieces || 10;
      if (key === 'again') { Object.assign(S, sharesMode.init(c.cfg)); return; }
      if (key === 'buy') {
        if (S.own >= n) { c.say(T2('You already own every share.', 'सारे शेयर पहले से तुम्हारे हैं।')); return; }
        if (S.cash < S.price) { c.emit('short'); c.say(T2('Not enough cash for one more share.', 'एक और शेयर के लिए नकद काफ़ी नहीं।')); return; }
        S.own++; S.cash -= S.price; c.emit('bought'); c.say(T2(`You bought one share for ${rs(S.price)}. You now own ${S.own} of ${n} pieces.`, `तुमने ${rs(S.price)} में एक शेयर ख़रीदा। अब ${n} में से ${S.own} टुकड़े तुम्हारे हैं।`)); c.record(T2('Bought a share', 'एक शेयर ख़रीदा')); return;
      }
      if (key === 'sell') {
        if (!S.own) { c.say(T2('You have no share to sell.', 'बेचने के लिए कोई शेयर नहीं।')); return; }
        S.own--; S.cash += S.price; c.emit('sold'); c.say(T2(`You sold one share for ${rs(S.price)}.`, `तुमने ${rs(S.price)} में एक शेयर बेचा।`)); return;
      }
      if (key === 'news:good' || key === 'news:bad') {
        const up = key === 'news:good', old = S.price;
        S.price = Math.max(5, Math.round(S.price * (up ? 1.25 : 0.8)));
        S.hist.push(S.price);
        c.emit(up ? 'rose' : 'fell');
        c.say(up ? T2(`Good year: the company sold more, so its share price rose from ${rs(old)} to ${rs(S.price)}.`, `अच्छा साल: कंपनी ने ज़्यादा बेचा, इसलिए शेयर का दाम ${rs(old)} से बढ़कर ${rs(S.price)} हुआ।`) : T2(`Bad year: sales fell, so the share price dropped from ${rs(old)} to ${rs(S.price)}. Share owners lose value too.`, `बुरा साल: बिक्री घटी, इसलिए शेयर का दाम ${rs(old)} से गिरकर ${rs(S.price)} हुआ। हिस्सेदारों का मूल्य भी घटता है।`));
        c.record(T2(up ? 'A good year' : 'A bad year', up ? 'अच्छा साल' : 'बुरा साल'));
      }
    },
    input() {},
    keys() { return { targets: ['buy', 'sell', 'news:good', 'news:bad', 'again'], events: ['bought', 'sold', 'rose', 'fell', 'short'] }; },
  };

  const CSS = BASE_CSS + `
.${P}-fly{animation:${P}-fly .7s cubic-bezier(.2,.8,.3,1) both}
@keyframes ${P}-fly{from{transform:translate(var(--dx),var(--dy));opacity:.3}}
.${P}-shake0,.${P}-shake1{transform-box:fill-box;transform-origin:center}
.${P}-shake0{animation:${P}-sh0 .45s}
.${P}-shake1{animation:${P}-sh1 .45s}
@keyframes ${P}-sh0{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
@keyframes ${P}-sh1{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
.${P}-pop{animation:${P}-pop .5s ease-out both}
@keyframes ${P}-pop{from{opacity:0;transform:translateY(6px)}}
.${P}-draw{stroke-dasharray:1;animation:${P}-draw 1s ease-out both}
@keyframes ${P}-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@media (prefers-reduced-motion:reduce){.${P}-fly,.${P}-shake0,.${P}-shake1,.${P}-pop,.${P}-draw{animation:none}}
`;
  const IMPL = { desk: deskMode, fraud: fraudMode, passbook: passMode, cheque: chequeMode, upi: upiMode, shares: sharesMode };
  const ALLOWED = { desk: ['title', 'desks', 'cases'], fraud: ['title', 'desks', 'cases'], passbook: ['opening', 'rows'], cheque: ['payee', 'amount', 'words', 'date'], upi: ['payer', 'payee', 'amount'], shares: ['company', 'pieces', 'price', 'cash'] };
  NCA_T.register({
    id: TID,
    css: CSS,
    validate(c) {
      if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
      if (!MODES.includes(c.mode)) return ['mode: one of ' + MODES.join(', ')];
      const e = checkKeys(c, ['mode'].concat(ALLOWED[c.mode]));
      if (c.title != null && !bi(c.title)) e.push('title: {en, hi}');
      if (c.mode === 'desk' || c.mode === 'fraud') checkAssign(c, e, c.mode === 'desk' ? 4 : 2);
      if (c.mode === 'passbook') {
        if (c.opening != null && !(Number.isFinite(c.opening) && c.opening >= 0 && c.opening <= 1e6)) e.push('opening: rupees 0 to 1000000');
        if (!Array.isArray(c.rows) || c.rows.length < 3 || c.rows.length > 8) e.push('rows: 3 to 8');
        else {
          let bal = c.opening != null ? c.opening : 1000; const ids = new Set();
          c.rows.forEach((r, i) => {
            const w = 'rows ' + (i + 1);
            if (!r || !ID_RE.test(r.id || '') || ids.has(r.id)) e.push(w + ': id'); else ids.add(r.id);
            if (!bi(r && r.text)) e.push(w + ': text {en, hi}'); if (!bi(r && r.why)) e.push(w + ': why {en, hi}');
            if (!(r && Number.isFinite(r.amount) && r.amount > 0)) e.push(w + ': amount > 0');
            if (!(r && ['credit', 'debit'].includes(r.type))) e.push(w + ': type credit or debit');
            else { bal += r.type === 'credit' ? r.amount : -r.amount; if (bal < 0) e.push(w + ': the balance would go below zero'); }
          });
        }
      }
      if (c.mode === 'cheque' || c.mode === 'upi') {
        if (!bi(c.payee)) e.push('payee: {en, hi}');
        if (!(Number.isFinite(c.amount) && c.amount > 0 && c.amount <= 100000)) e.push('amount: rupees 1 to 100000');
      }
      if (c.mode === 'cheque' && !bi(c.words)) e.push('words: the amount in words {en, hi}');
      if (c.mode === 'cheque' && c.date != null && !/^\d{2}-\d{2}-\d{4}$/.test(c.date)) e.push('date: DD-MM-YYYY');
      if (c.mode === 'upi' && c.payer != null && !bi(c.payer)) e.push('payer: {en, hi}');
      if (c.mode === 'shares') {
        if (!bi(c.company)) e.push('company: {en, hi}');
        if (c.pieces != null && !(Number.isInteger(c.pieces) && c.pieces >= 4 && c.pieces <= 12)) e.push('pieces: 4 to 12');
        if (c.price != null && !(Number.isFinite(c.price) && c.price >= 5 && c.price <= 5000)) e.push('price: 5 to 5000');
        if (c.cash != null && !(Number.isFinite(c.cash) && c.cash >= 0)) e.push('cash: 0 or more');
      }
      return e;
    },
    keys(c) { const M = IMPL[c && c.mode]; return M ? M.keys(c || {}) : { targets: [], events: [] }; },
    demo: { mode: 'passbook', opening: 1000, rows: [
      { id: 'salary', text: T2('Salary arrives', 'वेतन आया'), amount: 5000, type: 'credit', why: T2('Money coming in is a credit.', 'आने वाला पैसा क्रेडिट है।') },
      { id: 'atm', text: T2('Cash taken out at an ATM', 'एटीएम से नकद निकाला'), amount: 2000, type: 'debit', why: T2('Money going out is a debit.', 'जाने वाला पैसा डेबिट है।') },
      { id: 'interest', text: T2('The bank adds interest', 'बैंक ने ब्याज जोड़ा'), amount: 40, type: 'credit', why: T2('Interest from the bank is money in.', 'बैंक का ब्याज आने वाला पैसा है।') },
    ] },
    modes: MODES,
    mount(root, config, api) { return mountKit(root, config, api, IMPL); },
  });
})();
