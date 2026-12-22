// Template: Expression scale (Class 7 Ganita Prakash I: arithmetic expressions, terms, letters for numbers).
// Every expression is parsed into a tree and every number on screen is computed from that tree, never stored:
//   order    : evaluate an expression one operation at a time. Only an operation whose two sides are already numbers
//              can be done; tapping any other one explains what must come first (brackets, then × and ÷, then + and −,
//              left to right). Terms of the expression are boxed.
//   weigh    : two expressions on a balance. Guess, then weigh: the beam tilts to the side with the bigger value and
//              both sides are worked out step by step.
//   letters  : expressions with one or two letters. Sliders set the letters; each expression is drawn as a lane of
//              bars (a bar of length x for every x, small blocks for numbers), so equal expressions end at the same
//              point for every value. "Collect" slides like terms together.
//   calendar : a month calendar with a 2 × 2 or 3 × 3 square. Move the square: its dates are a, a + 1, a + 7, …
//              and their sum always equals the formula (4a + 16 or 9a + 72).
//   sequence : a growing pattern from a rule in n ('2n', '2n + 3', '0.25n') or 'fib' (each term the sum of the two
//              before). Show the next step or jump with a slider; a picture grows with it (L shapes of matchsticks,
//              rows of dots, filled quarter bars, or the rhythms of short and long beats), then the rule is shown.
//   deck     : one card at a time; tap its group (kind 'sort') or its partner (kind 'match'). One tap per card, so
//              a guided step can target put:* and the child still decides; a wrong tap shakes the card, and the
//              second wrong tap gives the card's own hint.
//   chain    : the steps of a method as mixed-up buttons; tap them in order. A wrong step is refused with a hint.
//              Optional pictures for the equilateral triangle and the set-square parallel line grow with each step.
// Config: { mode: 'order', exprs: [string] } | { mode: 'weigh', pairs: [{ id, left, right, note?, label? }] }
//       | { mode: 'letters', letters?: ['x'] | ['x','y'], min?, max?, start?, rows: [{ id, left, right?, say? }], collect? }
//       | { mode: 'calendar', size?: 2|3, start?: 0–6, days?: 28–31 }
//       | { mode: 'sequence', rule, seed?, picture?: 'none'|'L'|'dots'|'bar'|'beats', max?: 4–20, show?: 1..max−1 }
//       | { mode: 'deck', kind?: 'sort'|'match', bins: [{ id, label }], cards: [{ id, text, bin, why }] }
//       | { mode: 'chain', steps: [{ id, text, why? }] (right order), show: [ids, mixed up], picture?: 'none'|'equilateral'|'parallel' }
(function () {
  'use strict';
  const P = 'ga', TID = 'expr-scale';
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

  // ================================================================= Expression scale (Class 7 Ganita Prakash I)
  const MODES = ['order', 'weigh', 'letters', 'calendar', 'sequence', 'deck', 'chain'];
  const VB = 'viewBox="0 0 640 400"';
  const SYM = { '+': '+', '-': '−', '*': '×', '/': '÷' };
  const INK = '#0F172A';

  // ---------------------------------------------------------------- expressions: tokens, tree, values
  function tokenise(src) {
    const s = String(src).replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
    const out = []; let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (/[0-9.]/.test(ch)) { let j = i; while (j < s.length && /[0-9.]/.test(s[j])) j++; const raw = s.slice(i, j); if (!/^\d+(\.\d{1,3})?$|^\.\d{1,3}$/.test(raw)) throw new Error('bad number ' + raw); out.push({ k: 'n', v: +raw, raw: raw.includes('.') ? raw : null }); i = j; }
      else if (/[a-z]/.test(ch)) { out.push({ k: 'v', v: ch }); i++; }
      else if ('+-*/()'.includes(ch)) { out.push({ k: ch }); i++; }
      else throw new Error('character not allowed: ' + ch);
    }
    const r = [];
    out.forEach((t) => {
      const p = r[r.length - 1];
      if (p && (p.k === 'n' || p.k === 'v' || p.k === ')') && (t.k === 'v' || t.k === '(' || (t.k === 'n' && p.k !== 'n'))) r.push({ k: '*', imp: true });
      r.push(t);
    });
    let nid = 0;
    r.forEach((t) => { if ('+-*/'.includes(t.k)) t.id = 'o' + ++nid; });
    return r;
  }
  function parse(src) {
    const T = tokenise(src); let p = 0;
    const prim = () => {
      const t = T[p];
      if (!t) throw new Error('expression ends too soon');
      if (t.k === 'n') { p++; return t.raw ? { t: 'n', v: t.v, raw: t.raw } : { t: 'n', v: t.v }; }
      if (t.k === 'v') { p++; return { t: 'v', n: t.v }; }
      if (t.k === '(') { p++; const e = sum(); if (!T[p] || T[p].k !== ')') throw new Error('missing )'); p++; return Object.assign({}, e, { br: true }); }
      if (t.k === '-') { p++; return { t: 'neg', a: prim(), id: t.id }; }
      throw new Error('unexpected ' + t.k);
    };
    const prod = () => { let a = prim(); while (T[p] && (T[p].k === '*' || T[p].k === '/')) { const t = T[p++]; a = { t: 'op', o: t.k, a, b: prim(), id: t.id, imp: !!t.imp }; } return a; };
    const sum = () => { let a = prod(); while (T[p] && (T[p].k === '+' || T[p].k === '-')) { const t = T[p++]; a = { t: 'op', o: t.k, a, b: prod(), id: t.id }; } return a; };
    const e = sum();
    if (p !== T.length) throw new Error('extra text after the expression');
    return e;
  }
  const ev = (e, env) => {
    if (e.t === 'n') return e.v;
    if (e.t === 'v') return env[e.n];
    if (e.t === 'neg') return -ev(e.a, env);
    const a = ev(e.a, env), b = ev(e.b, env);
    const r = e.o === '+' ? a + b : e.o === '-' ? a - b : e.o === '*' ? a * b : a / b;
    return Math.round(r * 1e6) / 1e6;
  };
  const lettersOf = (e, set) => { set = set || new Set(); if (e.t === 'v') set.add(e.n); if (e.a) lettersOf(e.a, set); if (e.b) lettersOf(e.b, set); return set; };
  // Flat tokens for drawing: { s, k: 'num'|'var'|'op'|'un'|'imp'|'(' |')', id, term }
  function toks(e, right) {
    let r;
    if (e.t === 'n') r = e.v < 0 && right ? [{ s: '(', k: '(' }, { s: nf(e.v), k: 'num' }, { s: ')', k: ')' }] : [{ s: e.raw || nf(e.v), k: 'num' }];
    else if (e.t === 'v') r = [{ s: e.n, k: 'var' }];
    else if (e.t === 'neg') r = [{ s: '−', k: 'un', id: e.id }].concat(toks(e.a, true));
    else r = toks(e.a, false).concat([{ s: e.imp ? '' : SYM[e.o], k: e.imp ? 'imp' : 'op', id: e.id }], toks(e.b, true));
    if (e.br) r = [{ s: '(', k: '(' }].concat(r, [{ s: ')', k: ')' }]);
    return r;
  }
  const join = (ts) => ts.map((t) => (t.k === 'op' ? ' ' + t.s + ' ' : t.s)).join('').trim();
  const fmt = (e) => join(toks(e, false));
  // The same expression with every letter replaced by its value (implicit × made visible).
  const sub = (e, env) => {
    const put = (x) => (x.t === 'v' ? { t: 'n', v: env[x.n] } : x.t === 'n' ? x : Object.assign({}, x, { a: x.a && put(x.a), b: x.b && put(x.b), imp: false }));
    return fmt(put(e));
  };
  // The top-level terms (a sum chain not inside brackets).
  function terms(e) { const out = []; let r = e; while (r.t === 'op' && (r.o === '+' || r.o === '-') && !r.br) { out.unshift({ node: r.b, sign: r.o }); r = r.a; } out.unshift({ node: r, sign: '+' }); return out; }
  function termToks(e) {
    const ts = terms(e), out = [];
    ts.forEach((t, i) => {
      if (i > 0) out.push({ s: SYM[t.sign], k: 'op', id: opIdBefore(e, i, ts.length), term: -1 });
      toks(t.node, i > 0).forEach((x) => out.push(Object.assign(x, { term: i })));
    });
    return out;
  }
  function opIdBefore(e, i, n) { let r = e; for (let k = n - 1; k > i; k--) r = r.a; return r.id; }
  const isNum = (x) => x.t === 'n';
  function ready(e, acc) { acc = acc || []; if (e.t === 'op') { ready(e.a, acc); if (isNum(e.a) && isNum(e.b)) acc.push(e.id); ready(e.b, acc); } else if (e.t === 'neg') { if (isNum(e.a)) acc.push(e.id); else ready(e.a, acc); } return acc; }
  function findOp(e, id) { if (!e || e.t === 'n' || e.t === 'v') return null; if (e.id === id) return e; return findOp(e.a, id) || findOp(e.b, id); }
  function allOps(e, acc) { acc = acc || []; if (e.t === 'op') { allOps(e.a, acc); acc.push(e.id); allOps(e.b, acc); } else if (e.t === 'neg') { acc.push(e.id); allOps(e.a, acc); } return acc; }
  function reduce(e, id) {
    if (e.t === 'n' || e.t === 'v') return e;
    if (e.id === id) return { t: 'n', v: ev(e, {}) };
    return Object.assign({}, e, { a: e.a && reduce(e.a, id), b: e.b && reduce(e.b, id) });
  }
  // Every step of working out an expression, left to right, as lines of text.
  function stepsOf(e) { const out = [fmt(e)]; let cur = e, guard = 0; while (cur.t !== 'n' && guard++ < 30) { const r = ready(cur); cur = reduce(cur, r[0]); out.push(fmt(cur)); } return out; }
  // Why an operation cannot be done yet.
  function blockedWhy(op) {
    const kids = op.t === 'neg' ? [op.a] : [op.a, op.b];
    const k = kids.find((x) => !isNum(x));
    if (!k) return null;
    if (k.br) return T2(`First work out the bracket ${fmt(k)}. A bracket is always done first.`, `पहले कोष्ठक ${fmt(k)} हल करो। कोष्ठक हमेशा पहले हल होता है।`);
    if (k.t === 'op' && (k.o === '*' || k.o === '/') && (op.o === '+' || op.o === '-')) return T2(`${fmt(k)} is one term. Find the value of each term first, then add or subtract the terms.`, `${fmt(k)} एक पद है। पहले हर पद का मान निकालो, फिर पदों को जोड़ो या घटाओ।`);
    return T2(`Work from left to right: ${fmt(k)} comes first.`, `बाएँ से दाएँ हल करो: पहले ${fmt(k)} आता है।`);
  }
  const allIntSteps = (e, dec) => { let cur = e, guard = 0; while (cur.t !== 'n' && guard++ < 40) { const id = ready(cur)[0]; const v = ev(findOp(cur, id), {}); if (dec ? Math.abs(v * 1000 - Math.round(v * 1000)) > 1e-6 : !Number.isInteger(v)) return false; cur = reduce(cur, id); } return true; };
  const tryParse = (s) => { try { return { e: parse(s) }; } catch (err) { return { err: err.message }; } };
  // Indian grouping for big whole numbers: 86,400 and 1,00,000.
  const ind = (n) => { const s = String(n); if (s.length <= 4) return s; const last = s.slice(-3); let rest = s.slice(0, -3); const parts = []; while (rest.length > 2) { parts.unshift(rest.slice(-2)); rest = rest.slice(0, -2); } if (rest) parts.unshift(rest); return parts.join(',') + ',' + last; };
  const nf = (v) => { const a = Math.abs(v), s = Number.isInteger(a) ? ind(a) : String(Math.round(a * 1000) / 1000); return v < 0 ? '−' + s : s; };
  const textW = (s, size) => [...String(s)].reduce((w, ch) => w + (/[0-9a-z]/.test(ch) ? 0.6 : /[()]/.test(ch) ? 0.38 : ch === ' ' ? 0.3 : 0.7), 0) * size;

  const PAPER = `<defs><pattern id="${P}-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#E7E2D3" stroke-width="1"/></pattern></defs><rect width="640" height="400" fill="#FFFDF7"/><rect width="640" height="400" fill="url(#${P}-grid)"/>`;
  const tag = (x, y, str, o) => { o = o || {}; const sz = o.size || 14, w = String(str).length * sz * 0.64 + 22, h = sz + 12; return `<g aria-hidden="true"><rect x="${x - w / 2}" y="${y - h + 5}" width="${w}" height="${h}" rx="${h / 2}" fill="${o.bg || 'rgba(15,23,42,.72)'}"/>${svgText(x, y, str, { size: sz, fill: o.fill || '#fff' })}</g>`; };
  const TERMCOL = ['#DBEAFE', '#FCE7F3', '#DCFCE7', '#FEF3C7', '#EDE9FE', '#CFFAFE'];

  // ---------------------------------------------------------------- order: one operation at a time
  const orderMode = {
    init(cfg) { const s = { list: cfg.exprs, idx: 0 }; this.load(s); return s; },
    load(S) { S.e = parse(S.list[S.idx]); S.hist = []; S.hint = false; S.flash = null; S.live = T2('Tap the operation to do first. Only an operation with a number on each side can be done.', 'पहले होने वाली संक्रिया पर टैप करो। सिर्फ़ वही संक्रिया हो सकती है जिसके दोनों ओर संख्याएँ हों।'); },
    view(c) {
      const t = c.t, S = c.st;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('An expression worked out one step at a time', 'एक-एक क़दम में हल होता व्यंजक')))}">${PAPER}<g data-d="scene"></g></svg>`;
      const side = `${S.list.length > 1 ? `<p class="${P}-h">${esc(t(T2('Expressions', 'व्यंजक')))}</p><div class="${P}-row">${S.list.map((x, i) => chip('expr:' + (i + 1), fmt(parse(x)), i === S.idx)).join('')}</div>` : ''}
        <p class="${P}-h">${esc(t(T2('Which operation comes first?', 'पहले कौन-सी संक्रिया?')))}</p>
        <div class="${P}-row" data-d="ops"></div>
        <div class="${P}-row">${btn('reset', t(T2('Start again', 'फिर से शुरू')), { cls: 'alt', icon: ICON.reset })}</div>
        <div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t;
      const ts = termToks(S.e);
      const rd = ready(S.e);
      let size = 34, W = () => ts.reduce((w, x) => w + (x.k === 'op' ? textW(x.s, size) + 44 : x.k === 'un' ? textW(x.s, size) + 2 : x.k === 'imp' ? 0 : textW(x.s, size) + 2), 0);
      while (W() > 560 && size > 20) size -= 2;
      let x = 320 - W() / 2; const y = 96;
      const pos = ts.map((tk) => { const w = tk.k === 'op' ? textW(tk.s, size) + 44 : tk.k === 'imp' ? 0 : textW(tk.s, size) + 2; const p = { x, w }; x += w; return p; });
      let g = '';
      g += svgText(320, 36, t(T2('Expression', 'व्यंजक')), { size: 15, fill: '#64748B' });
      // term boxes
      const nt = Math.max(...ts.map((k) => k.term));
      if (S.e.t !== 'n') for (let i = 0; i <= nt; i++) {
        const idx = ts.map((k, j) => (k.term === i ? j : -1)).filter((j) => j >= 0);
        if (!idx.length) continue;
        const x0 = pos[idx[0]].x - 6, x1 = pos[idx[idx.length - 1]].x + pos[idx[idx.length - 1]].w + 6;
        g += `<rect x="${x0}" y="${y - size - 6}" width="${x1 - x0}" height="${size + 20}" rx="10" fill="${TERMCOL[i % 6]}" stroke="#94A3B8" stroke-dasharray="4 4"/>`;
        if (nt > 0) g += svgText((x0 + x1) / 2, y + 34, t(T2('term ', 'पद ')) + (i + 1), { size: 12, fill: '#475569', w: 600 });
      }
      ts.forEach((tk, j) => {
        const p = pos[j], cx = p.x + p.w / 2;
        if (tk.k === 'op' || tk.k === 'un') {
          const glow = S.hint && rd.includes(tk.id), bad = S.flash === tk.id;
          g += hit('op:' + tk.id, t(T2('Do this operation', 'यह संक्रिया करो')) + ' ' + tk.s, `<circle cx="${cx}" cy="${y - size * 0.32}" r="${size * 0.55}" fill="${bad ? '#FEE2E2' : glow ? '#FEF08A' : '#fff'}" stroke="${bad ? '#DC2626' : glow ? '#CA8A04' : '#1D4ED8'}" stroke-width="2.5"${glow ? ` class="${P}-pulse"` : ''}/>` + svgText(cx, y, tk.s, { size, fill: '#1D4ED8', w: 800 }));
        } else if (tk.k !== 'imp') g += svgText(cx, y, tk.s, { size, fill: INK, w: 800 });
      });
      // history
      const H = S.hist.slice(-5);
      H.forEach((h, i) => {
        const yy = 172 + i * 40, last = i === H.length - 1;
        g += `<rect x="70" y="${yy - 26}" width="500" height="34" rx="9" fill="${last ? '#ECFDF5' : '#fff'}" stroke="${last ? '#10B981' : '#E2E8F0'}"/>`;
        g += svgText(92, yy - 3, '=', { size: 20, fill: '#64748B', anchor: 'start' }) + svgText(118, yy - 3, h.expr, { size: 20, fill: INK, anchor: 'start' });
        g += svgText(552, yy - 4, h.note, { size: 14, fill: '#047857', anchor: 'end', w: 700 });
      });
      if (!H.length) g += wrapText(320, 200, t(T2('Each step will appear here.', 'हर क़दम यहाँ दिखेगा।')), 40, { size: 16, fill: '#94A3B8', w: 600 });
      // rule strip
      const RULES = [T2('1 Brackets', '1 कोष्ठक'), T2('2 × and ÷', '2 × और ÷'), T2('3 + and − (left to right)', '3 + और − (बाएँ से दाएँ)')];
      const nxt = rd.length ? findOp(S.e, rd[0]) : null;
      const stage = !nxt ? -1 : nxt.br || insideBracket(S.e, rd[0]) ? 0 : nxt.o === '*' || nxt.o === '/' ? 1 : 2;
      RULES.forEach((r, i) => { const xx = 120 + i * 200; g += `<g aria-hidden="true"><rect x="${xx - 92}" y="352" width="184" height="32" rx="16" fill="${S.hint && stage === i ? '#FDE68A' : '#F1F5F9'}" stroke="#CBD5E1"/>${svgText(xx, 373, t(r), { size: 13, fill: INK })}</g>`; });
      if (S.e.t === 'n') g += tag(320, 150, t(T2('Value: ', 'मान: ')) + nf(S.e.v), { bg: '#047857', size: 18 });
      c.set('scene', g);
      // side buttons: one per remaining operation, named by its neighbours
      const flat = toks(S.e, false);
      const ops = flat.map((tk, i) => ({ tk, i })).filter((o) => o.tk.k === 'op' || o.tk.k === 'un');
      const lab = (o) => { const L = flat[o.i - 1], R = flat[o.i + 1]; const l = o.tk.k === 'un' ? '' : !L ? '' : L.k === ')' ? '(…)' : L.s; const r = !R ? '' : R.k === '(' ? '(…)' : R.s; return (l ? l + ' ' : '') + o.tk.s + (o.tk.k === 'un' ? '' : ' ') + r; };
      c.set('ops', ops.length ? ops.map((o) => btn('op:' + o.tk.id, lab(o), { cls: S.hint && rd.includes(o.tk.id) ? 'warm' : '' })).join('') : `<span>${esc(t(T2('All done.', 'सब हो गया।')))}</span>`);
      S.list.forEach((x, i) => c.press('expr:' + (i + 1), i === S.idx));
      const tn = S.e.t === 'n' ? 1 : terms(S.e).length;
      c.set('card', `${esc(t(T2('Now: ', 'अभी: ')))}<b>${esc(fmt(S.e))}</b><br>${esc(t(S.e.t === 'n' ? T2('A single number: nothing left to do.', 'एक अकेली संख्या: कुछ बाक़ी नहीं।') : T2(`It has ${tn} term${tn > 1 ? 's' : ''}. A term is a part joined to the rest by + or − outside brackets.`, `इसमें ${tn} पद हैं। पद वह हिस्सा है जो कोष्ठक के बाहर + या − से बाक़ी से जुड़ा हो।`)))}`);
    },
    act(c, key) {
      const S = c.st;
      if (key === 'reset') { this.load(S); c.emit('reset'); return; }
      if (key.startsWith('expr:')) { S.idx = +key.slice(5) - 1; this.load(S); c.emit(key); c.redraw(); return; }
      if (!key.startsWith('op:')) return;
      const id = key.slice(3), op = findOp(S.e, id);
      if (!op) return;
      const why = blockedWhy(op);
      if (why) { S.hint = true; S.flash = id; c.emit('blocked:' + id); c.emit('blocked'); c.say({ en: 'Not yet. ' + why.en, hi: 'अभी नहीं। ' + why.hi }); c.record(T2('Tried an operation too early', 'कोई संक्रिया बहुत पहले करने की कोशिश की')); return; }
      const v = ev(op, {});
      const note = (op.t === 'neg' ? '−' + fmt(op.a) : fmt(Object.assign({}, op, { br: false }))) + ' = ' + nf(v);
      S.e = reduce(S.e, id); S.hint = false; S.flash = null;
      S.hist.push({ expr: fmt(S.e), note });
      c.emit('did:' + id); c.emit('step');
      c.record(T2('Worked out ' + note, note + ' हल किया'));
      if (S.e.t === 'n') { c.emit('value:' + S.e.v); c.emit('done'); c.api.celebrate(); c.say(T2(`Done. The value is ${nf(S.e.v)}.`, `हो गया। मान ${nf(S.e.v)} है।`)); }
      else c.say(T2(`${note}. Now the expression is ${fmt(S.e)}.`, `${note}। अब व्यंजक है ${fmt(S.e)}।`));
    },
    input() {},
    keys(cfg) { const ids = new Set(); (cfg.exprs || []).forEach((x) => { const r = tryParse(x); if (r.e) allOps(r.e).forEach((i) => ids.add(i)); }); const L = [...ids]; return { targets: ['reset'].concat(L.map((i) => 'op:' + i), (cfg.exprs || []).map((x, i) => 'expr:' + (i + 1))), events: ['step', 'blocked', 'done', 'reset', 'value:*'].concat(L.map((i) => 'did:' + i), L.map((i) => 'blocked:' + i), (cfg.exprs || []).map((x, i) => 'expr:' + (i + 1))) }; },
  };
  function insideBracket(e, id, inB) { if (!e || e.t === 'n' || e.t === 'v') return false; const b = inB || !!e.br; if (e.id === id) return b; return insideBracket(e.a, id, b) || insideBracket(e.b, id, b); }

  // ---------------------------------------------------------------- weigh: two expressions on a balance
  const weighMode = {
    init(cfg) { return { pairs: cfg.pairs.map((p) => Object.assign({}, p, { L: parse(p.left), R: parse(p.right) })), i: 0, guess: null, done: false, ang: 0, to: 0, live: T2('Which side has the bigger value? Guess, then weigh.', 'किस ओर का मान बड़ा है? अंदाज़ा लगाओ, फिर तौलो।') }; },
    view(c) {
      const t = c.t;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A balance with an expression on each pan', 'तराज़ू, हर पलड़े पर एक व्यंजक')))}">${PAPER}<g data-d="scene"></g></svg>`;
      const side = `<p class="${P}-h" data-d="count"></p>
        <p class="${P}-h">${esc(t(T2('Your guess', 'तुम्हारा अंदाज़ा')))}</p>
        <div class="${P}-row">${chip('guess:left', t(T2('Left is more', 'बायाँ ज़्यादा')), false)}${chip('guess:equal', t(T2('Equal', 'बराबर')), false)}${chip('guess:right', t(T2('Right is more', 'दायाँ ज़्यादा')), false)}</div>
        <div class="${P}-row">${btn('weigh', t(T2('Weigh', 'तौलो')), { cls: 'warm' })}${btn('next', t(T2('Next pair', 'अगली जोड़ी')), { cls: 'alt' })}</div>
        <div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, p = S.pairs[S.i];
      const th = S.ang * Math.PI / 180, cx = 320, cy = 120, h = 200;
      const ex = [cx - h * Math.cos(th), cx + h * Math.cos(th)], ey = [cy - h * Math.sin(th), cy + h * Math.sin(th)];
      let g = '';
      g += `<path d="M300 380h40l-6 -16h-28z" fill="#64748B"/><rect x="314" y="${cy}" width="12" height="246" fill="#94A3B8"/><path d="M250 380h140" stroke="#475569" stroke-width="6" stroke-linecap="round"/>`;
      g += `<line x1="${ex[0]}" y1="${ey[0]}" x2="${ex[1]}" y2="${ey[1]}" stroke="#334155" stroke-width="9" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="11" fill="#F59E0B" stroke="#92400E" stroke-width="2"/>`;
      const vals = [ev(p.L, {}), ev(p.R, {})];
      [p.L, p.R].forEach((e, k) => {
        const x = ex[k], y = ey[k] + 92, s = fmt(e);
        const size = Math.min(22, Math.floor(160 / Math.max(1, textW(s, 1))));
        g += `<path d="M${x} ${ey[k]}L${x - 72} ${y}M${x} ${ey[k]}L${x + 72} ${y}" stroke="#94A3B8" stroke-width="2"/>`;
        g += `<path d="M${x - 86} ${y}h172a86 22 0 0 1 -172 0z" fill="${k ? '#FCE7F3' : '#DBEAFE'}" stroke="#475569" stroke-width="2"/>`;
        g += `<rect x="${x - 84}" y="${y - 46}" width="168" height="42" rx="9" fill="#fff" stroke="${k ? '#DB2777' : '#2563EB'}" stroke-width="2"/>` + svgText(x, y - 18, s, { size, fill: INK });
        if (S.done) g += pill(x, y + 54, nf(vals[k]), { bg: k ? '#BE185D' : '#1D4ED8', size: 16 });
        g += svgText(x, 26, t(k ? T2('Right', 'दायाँ') : T2('Left', 'बायाँ')), { size: 14, fill: '#64748B' });
      });
      const sign = !S.done ? '?' : vals[0] > vals[1] ? '>' : vals[0] < vals[1] ? '<' : '=';
      g += `<circle cx="320" cy="52" r="26" fill="${S.done ? '#ECFDF5' : '#fff'}" stroke="${S.done ? '#10B981' : '#CBD5E1'}" stroke-width="2.5"/>` + svgText(320, 63, sign, { size: 30, fill: S.done ? '#047857' : '#94A3B8', w: 800 });
      c.set('scene', g);
      c.set('count', esc(t(T2(`Pair ${S.i + 1} of ${S.pairs.length}`, `जोड़ी ${S.i + 1}, कुल ${S.pairs.length} में से`))) + (p.label ? ': ' + esc(t(p.label)) : ''));
      ['left', 'equal', 'right'].forEach((k) => c.press('guess:' + k, S.guess === k));
      let card;
      if (S.done) {
        const sl = stepsOf(p.L), sr = stepsOf(p.R);
        card = `<b>${esc(t(T2('Left', 'बायाँ')))}:</b> ${esc(sl.join(' = '))}<br><b>${esc(t(T2('Right', 'दायाँ')))}:</b> ${esc(sr.join(' = '))}<br>${esc(fmt(p.L))} <b>${sign}</b> ${esc(fmt(p.R))}${p.note ? '<br>' + esc(t(p.note)) : ''}`;
      } else card = esc(t(T2('Compare the two sides. Can you tell without working out the full values?', 'दोनों ओर की तुलना करो। क्या पूरा मान निकाले बिना बता सकते हो?')));
      c.set('card', card);
    },
    tick(c, dt) { const S = c.st; S.ang += (S.to - S.ang) * Math.min(1, dt * (c.reduced() ? 60 : 5)); },
    act(c, key) {
      const S = c.st, p = S.pairs[S.i];
      if (key.startsWith('guess:')) { S.guess = key.slice(6); c.emit('guessed:' + S.guess); c.emit('guessed'); c.say(T2('Now weigh to check.', 'अब तौलकर जाँचो।')); return; }
      if (key === 'weigh') {
        const a = ev(p.L, {}), b = ev(p.R, {}), side = a > b ? 'left' : a < b ? 'right' : 'equal';
        S.done = true; S.to = side === 'equal' ? 0 : (side === 'left' ? -1 : 1) * Math.max(5, Math.min(14, Math.abs(a - b) / Math.max(1, Math.abs(a), Math.abs(b)) * 40));
        c.emit('weighed:' + p.id); c.emit('weighed'); c.emit(side);
        if (S.guess) c.emit(S.guess === side ? 'guess:right' : 'guess:wrong');
        const word = { left: T2('the left side is more', 'बायाँ ओर ज़्यादा है'), right: T2('the right side is more', 'दायाँ ओर ज़्यादा है'), equal: T2('both sides are equal', 'दोनों ओर बराबर हैं') }[side];
        c.say(T2(`${nf(a)} and ${nf(b)}: ${word.en}.${S.guess ? (S.guess === side ? ' Your guess was right.' : ' Your guess was different. Look at the steps.') : ''}`, `${nf(a)} और ${nf(b)}: ${word.hi}।${S.guess ? (S.guess === side ? ' तुम्हारा अंदाज़ा सही था।' : ' तुम्हारा अंदाज़ा अलग था। क़दम देखो।') : ''}`));
        c.record(T2(`Weighed ${fmt(p.L)} against ${fmt(p.R)}`, `${fmt(p.L)} को ${fmt(p.R)} से तौला`));
        return;
      }
      if (key === 'next') { S.i = (S.i + 1) % S.pairs.length; S.guess = null; S.done = false; S.to = 0; c.emit('pair:' + S.pairs[S.i].id); c.say(T2('A new pair. Guess first, then weigh.', 'नई जोड़ी। पहले अंदाज़ा, फिर तौलो।')); }
    },
    input() {},
    keys(cfg) { const ids = (cfg.pairs || []).map((p) => p.id); return { targets: ['guess:left', 'guess:equal', 'guess:right', 'weigh', 'next'], events: ['weighed', 'left', 'right', 'equal', 'guessed', 'guess:right', 'guess:wrong', 'guessed:left', 'guessed:equal', 'guessed:right'].concat(ids.map((i) => 'weighed:' + i), ids.map((i) => 'pair:' + i)) }; },
  };

  // ---------------------------------------------------------------- letters: expressions as lanes of bars
  const LCOL = { x: '#2563EB', y: '#9333EA', n: '#F59E0B', xy: '#0D9488' };
  function segs(e, env, letters, sign) {
    sign = sign || 1;
    if (e.t === 'n') return [{ kind: 'n', len: Math.abs(e.v), sign: e.v < 0 ? -sign : sign, label: String(Math.abs(e.v)) }];
    if (e.t === 'v') return [{ kind: letters.indexOf(e.n) === 1 ? 'y' : 'x', len: env[e.n], sign, label: e.n }];
    if (e.t === 'neg') return segs(e.a, env, letters, -sign);
    if (e.o === '+') return segs(e.a, env, letters, sign).concat(segs(e.b, env, letters, sign));
    if (e.o === '-') return segs(e.a, env, letters, sign).concat(segs(e.b, env, letters, -sign));
    if (e.o === '*') {
      const cst = isNum(e.a) ? e.a : isNum(e.b) ? e.b : null, oth = cst === e.a ? e.b : e.a;
      if (cst && Number.isInteger(cst.v) && cst.v > 0 && cst.v <= 12) { let r = []; for (let i = 0; i < cst.v; i++) r = r.concat(segs(oth, env, letters, sign)); return r; }
    }
    const v = ev(e, env);
    return [{ kind: 'xy', len: Math.abs(v), sign: v < 0 ? -sign : sign, label: fmt(Object.assign({}, e, { br: false })) }];
  }
  const ORDER = { x: 0, y: 1, xy: 2, n: 3 };
  function layout(list) { let pos = 0; return list.map((s) => { const a = s.sign > 0 ? pos : pos - s.len; pos += s.sign * s.len; return Object.assign({}, s, { a }); }); }
  function collected(list) { const sorted = list.map((s, i) => ({ s, i })).sort((p, q) => ORDER[p.s.kind] - ORDER[q.s.kind] || q.s.sign - p.s.sign || p.i - q.i); const lay = layout(sorted.map((o) => o.s)); const out = []; sorted.forEach((o, k) => { out[o.i] = lay[k].a; }); return out; }
  const lettersMode = {
    init(cfg) {
      const letters = cfg.letters || ['x'], env = {};
      letters.forEach((l) => { env[l] = cfg.start != null ? cfg.start : Math.max(cfg.min != null ? cfg.min : 1, 3); });
      return { letters, min: cfg.min != null ? cfg.min : 1, max: cfg.max != null ? cfg.max : 10, env, rows: cfg.rows.map((r) => Object.assign({}, r, { L: parse(r.left), R: r.right != null ? parse(r.right) : null })), ri: 0, tried: {}, bad: {}, k: 0, to: 0, live: T2('Move the slider to change the letter. Watch both lanes.', 'स्लाइडर से अक्षर का मान बदलो। दोनों पट्टियाँ देखो।') };
    },
    view(c) {
      const t = c.t, S = c.st;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('Expressions drawn as lanes of bars', 'पट्टियों की लेन के रूप में बने व्यंजक')))}">${PAPER}<defs><pattern id="${c.uid}-neg" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#FEE2E2"/><path d="M0 0V8" stroke="#DC2626" stroke-width="3"/></pattern></defs><g data-d="scene"></g></svg>`;
      const side = `${S.rows.length > 1 ? `<p class="${P}-h">${esc(t(T2('Pick a row', 'एक पंक्ति चुनो')))}</p><div class="${P}-row">${S.rows.map((r, i) => chip('row:' + r.id, r.say ? t(T2('Story ', 'कहानी ')) + (i + 1) : fmt(r.L), i === S.ri)).join('')}</div>` : ''}
        ${S.letters.map((l) => slider('slider:' + l, t(T2('Value of ', 'मान ')) + l, S.min, S.max, 1, S.env[l])).join('')}
        ${c.cfg.collect ? `<div class="${P}-row">${btn('collect', t(T2('Collect like terms', 'समान पद इकट्ठा करो')), { cls: 'warm' })}</div>` : ''}
        <div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    scale(S, r) {
      let lo = 0, hi = 1;
      const corners = S.letters.length === 2 ? [[S.min, S.min], [S.min, S.max], [S.max, S.min], [S.max, S.max]] : [[S.min], [S.max]];
      corners.forEach((cv) => { const env = {}; S.letters.forEach((l, i) => { env[l] = cv[i]; }); [r.L, r.R].filter(Boolean).forEach((e) => { let pos = 0; segs(e, env, S.letters).forEach((s) => { const a = s.sign > 0 ? pos : pos - s.len; lo = Math.min(lo, a); hi = Math.max(hi, a + s.len); pos += s.sign * s.len; }); }); });
      return { lo, hi };
    },
    refresh(c) {
      const S = c.st, t = c.t, r = S.rows[S.ri], u = c.uid;
      const { lo, hi } = this.scale(S, r);
      const X0 = 70, WID = 520, k = WID / (hi - lo), X = (v) => X0 + (v - lo) * k;
      const lanes = [r.L, r.R].filter(Boolean);
      const ys = lanes.length === 2 ? [150, 262] : [190];
      let g = '';
      const vals = lanes.map((e) => ev(e, S.env));
      lanes.forEach((e, li) => {
        const y = ys[li], list = segs(e, S.env, S.letters), lay = layout(list), col = collected(list);
        g += svgText(X0 - 4, y - 44, (li ? t(T2('Right: ', 'दायाँ: ')) : lanes.length === 2 ? t(T2('Left: ', 'बायाँ: ')) : '') + fmt(e) + '  →  ' + sub(e, S.env) + ' = ' + nf(vals[li]), { size: 16, fill: INK, anchor: 'start' });
        g += `<rect x="${X0}" y="${y - 20}" width="${WID}" height="40" rx="6" fill="#F8FAFC" stroke="#E2E8F0"/>`;
        lay.forEach((s, i) => {
          const a = s.a + (col[i] - s.a) * S.k, x = X(a), w = Math.max(1.5, s.len * k), neg = s.sign < 0;
          const yy = neg ? y + 5 : y - 18, hh = neg ? 13 : 21;
          if (s.kind === 'n' && s.len <= 15 && k >= 7) { for (let q = 0; q < s.len; q++) g += `<rect x="${x + q * k + 1}" y="${yy}" width="${k - 2}" height="${hh}" rx="2" fill="${neg ? `url(#${u}-neg)` : LCOL.n}" stroke="${neg ? '#DC2626' : '#B45309'}"/>`; }
          else g += `<rect x="${x + 1}" y="${yy}" width="${w - 2}" height="${hh}" rx="5" fill="${neg ? `url(#${u}-neg)` : LCOL[s.kind]}" stroke="${neg ? '#DC2626' : '#0F172A'}" stroke-opacity=".35"/>`;
          if (w > 18 && !neg && !(s.kind === 'n' && s.len <= 15 && k >= 7)) g += svgText(x + w / 2, yy + 16, s.label, { size: 13, fill: '#fff' });
          if (w > 18 && !neg && s.kind === 'n' && s.len <= 15 && k >= 7 && s.len > 1) g += svgText(x + w / 2, yy - 4, s.label, { size: 11, fill: '#92400E' });
          if (neg && w > 18) g += svgText(x + w / 2, yy + 27, '−' + s.label, { size: 11, fill: '#B91C1C' });
        });
        const ex = X(vals[li]);
        g += `<path d="M${ex} ${y + 22}l-7 12h14z" fill="#0F172A"/>` + svgText(ex, y + 50, nf(vals[li]), { size: 14, fill: INK });
      });
      if (r.say && lanes.length === 1) g += wrapText(320, 92, t(r.say), 62, { size: 15, fill: '#475569', w: 700 });
      if (lanes.length === 2) {
        const same = vals[0] === vals[1];
        if (same) g += `<path d="M${X(vals[0])} ${ys[0] - 24}V${ys[1] + 24}" stroke="#10B981" stroke-width="3" stroke-dasharray="7 5"/>` + tag(320, 360, t(T2('Same value: both lanes end together', 'मान वही: दोनों लेन एक साथ ख़त्म')), { bg: '#047857', size: 14 });
        else g += tag(320, 360, t(T2(`Different values: ${nf(vals[0])} and ${nf(vals[1])}`, `अलग मान: ${nf(vals[0])} और ${nf(vals[1])}`)), { bg: '#B91C1C', size: 14 });
      }
      // ruler
      const yR = lanes.length === 2 ? 318 : 262; let step = 1; while ((hi - lo) / step > 20) step *= (String(step)[0] === '1' ? 2 : String(step)[0] === '2' ? 2.5 : 2);
      g += `<path d="M${X0} ${yR}H${X0 + WID}" stroke="#94A3B8" stroke-width="1.5"/>`;
      for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) g += `<path d="M${X(v)} ${yR - 4}v8" stroke="#94A3B8"/>` + svgText(X(v), yR + 18, nf(v), { size: 11, fill: '#64748B', w: 600 });
      const lg = S.letters.map((l, i) => `<rect x="${70 + i * 150}" y="${24}" width="16" height="16" rx="3" fill="${LCOL[i ? 'y' : 'x']}"/>` + svgText(92 + i * 150, 37, t(T2(`bar = ${l} = ${S.env[l]}`, `पट्टी = ${l} = ${S.env[l]}`)), { size: 13, fill: INK, anchor: 'start' })).join('');
      g += lg + `<rect x="${70 + S.letters.length * 150}" y="24" width="12" height="16" rx="2" fill="${LCOL.n}"/>` + svgText(88 + S.letters.length * 150, 37, t(T2('block = 1', 'ब्लॉक = 1')), { size: 13, fill: INK, anchor: 'start' });
      c.set('scene', g);
      S.letters.forEach((l) => { c.sync('slider:' + l, S.env[l]); c.out('slider:' + l, l + ' = ' + S.env[l]); });
      S.rows.forEach((x, i) => c.press('row:' + x.id, i === S.ri));
      const tr = S.tried[r.id] ? S.tried[r.id].size : 0, bd = S.bad[r.id];
      let card = r.say ? `${esc(t(r.say))}<br>` : '';
      if (r.R) card += bd ? `${esc(t(T2(`Not the same: when ${bd}, the values differ. One value where they differ is enough to show it.`, `एक जैसे नहीं: जब ${bd}, मान अलग हैं। अलग होने के लिए एक मान काफ़ी है।`)))}` : tr >= 3 ? `<b>${esc(t(T2(`Equal for all ${tr} values you tried.`, `तुमने जो ${tr} मान आज़माए, सब में बराबर।`)))}</b> ${esc(t(T2('The bars match term by term, so they are equal for every value.', 'पट्टियाँ पद-दर-पद मिलती हैं, इसलिए हर मान पर बराबर।')))}` : esc(t(T2(`Equal so far for ${tr} value${tr === 1 ? '' : 's'}. Try more values.`, `अब तक ${tr} मान पर बराबर। और मान आज़माओ।`)));
      else card += esc(t(T2(`When ${S.letters.map((l) => l + ' = ' + S.env[l]).join(', ')}, the expression is ${nf(vals[0])}.`, `जब ${S.letters.map((l) => l + ' = ' + S.env[l]).join(', ')}, व्यंजक का मान ${nf(vals[0])} है।`)));
      c.set('card', card);
    },
    tick(c, dt) { const S = c.st; S.k += (S.to - S.k) * Math.min(1, dt * (c.reduced() ? 60 : 3.5)); },
    check(c) {
      const S = c.st, r = S.rows[S.ri];
      const a = ev(r.L, S.env);
      c.emit('value:' + a);
      if (!r.R) return;
      const b = ev(r.R, S.env), keyv = S.letters.map((l) => S.env[l]).join(',');
      if (a === b) { (S.tried[r.id] = S.tried[r.id] || new Set()).add(keyv); c.emit('equal:' + r.id); if (S.tried[r.id].size >= 3 && !S.bad[r.id]) c.emit('always:' + r.id); }
      else { if (!S.bad[r.id]) S.bad[r.id] = S.letters.map((l) => l + ' = ' + S.env[l]).join(', '); c.emit('differ:' + r.id); }
    },
    act(c, key) {
      const S = c.st;
      if (key.startsWith('row:')) { S.ri = Math.max(0, S.rows.findIndex((r) => r.id === key.slice(4))); S.to = 0; S.k = 0; c.emit(key); this.check(c); c.say(S.rows[S.ri].say || T2('Move the slider and watch the lanes.', 'स्लाइडर चलाओ और लेन देखो।')); }
      if (key === 'collect') { S.to = S.to ? 0 : 1; if (S.to) { c.emit('collected'); c.record(T2('Collected like terms', 'समान पद इकट्ठा किए')); c.say(T2('Like terms slide together: all the bars of one letter, then the number blocks. The total does not change.', 'समान पद पास आ जाते हैं: एक अक्षर की सारी पट्टियाँ, फिर संख्या वाले ब्लॉक। कुल नहीं बदलता।')); } else c.say(T2('Back to the order they were written in.', 'वापस लिखे हुए क्रम में।')); }
    },
    input(c, key, v) { const S = c.st, l = key.slice(7); S.env[l] = v; c.emit('moved'); c.emit('set:' + l + ':' + v); this.check(c); },
    keys(cfg) { const ids = (cfg.rows || []).map((r) => r.id), ls = cfg.letters || ['x']; return { targets: ls.map((l) => 'slider:' + l).concat(ids.map((i) => 'row:' + i), cfg.collect ? ['collect'] : []), events: ['moved', 'collected', 'value:*', 'set:*'].concat(ids.map((i) => 'row:' + i), ids.map((i) => 'equal:' + i), ids.map((i) => 'always:' + i), ids.map((i) => 'differ:' + i)) }; },
  };

  // ---------------------------------------------------------------- calendar: a square of dates
  const DAYS = [T2('Sun', 'रवि'), T2('Mon', 'सोम'), T2('Tue', 'मंगल'), T2('Wed', 'बुध'), T2('Thu', 'गुरु'), T2('Fri', 'शुक्र'), T2('Sat', 'शनि')];
  const calendarMode = {
    init(cfg) {
      const n = cfg.size || 2, start = cfg.start != null ? cfg.start : 3, days = cfg.days || 31, valid = [];
      for (let a = 1; a <= days; a++) { const col = (start + a - 1) % 7; if (col + n - 1 <= 6 && a + 7 * (n - 1) + n - 1 <= days) valid.push(a); }
      return { n, start, days, valid, pi: Math.min(4, valid.length - 1), added: false, diag: false, live: T2('Move the square with the slider. Then add its dates.', 'स्लाइडर से वर्ग खिसकाओ। फिर उसकी तारीख़ें जोड़ो।') };
    },
    cells(S) { const a = S.valid[S.pi], out = []; for (let r = 0; r < S.n; r++) for (let q = 0; q < S.n; q++) out.push({ d: a + 7 * r + q, off: 7 * r + q, r, q }); return out; },
    view(c) {
      const t = c.t, S = c.st;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A month calendar with a square of dates', 'तारीख़ों के वर्ग वाला महीने का कैलेंडर')))}">${PAPER}<g data-d="scene"></g></svg>`;
      const side = `${slider('slider:a', t(T2('Top-left date a', 'ऊपर-बाईं तारीख़ a')), 0, S.valid.length - 1, 1, S.pi)}
        <div class="${P}-row">${btn('add', t(T2('Add the dates', 'तारीख़ें जोड़ो')), { cls: 'warm' })}${btn('diag', t(T2('Corner pairs', 'कोनों के जोड़े')), { cls: 'alt' })}</div>
        <div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    rule(S) { const a = S.valid[S.pi]; return S.n === 2 ? { f: '4a + 16', v: 4 * a + 16, sub: `4 × ${a} + 16` } : { f: '9a + 72', v: 9 * a + 72, sub: `9 × ${a} + 72` }; },
    refresh(c) {
      const S = c.st, t = c.t, CW = 76, CH = 50, X0 = 54, Y0 = 84, a = S.valid[S.pi];
      let g = '';
      DAYS.forEach((d, i) => { g += svgText(X0 + i * CW + CW / 2, Y0 - 10, t(d), { size: 13, fill: i === 0 ? '#DC2626' : '#475569' }); });
      for (let d = 1; d <= S.days; d++) { const k = S.start + d - 1, col = k % 7, row = Math.floor(k / 7); g += `<rect x="${X0 + col * CW + 2}" y="${Y0 + row * CH + 2}" width="${CW - 4}" height="${CH - 4}" rx="7" fill="#fff" stroke="#E2E8F0"/>` + svgText(X0 + col * CW + CW / 2, Y0 + row * CH + 32, String(d), { size: 18, fill: '#334155', w: 600 }); }
      const k0 = S.start + a - 1, c0 = k0 % 7, r0 = Math.floor(k0 / 7);
      g += `<rect x="${X0 + c0 * CW - 2}" y="${Y0 + r0 * CH - 2}" width="${S.n * CW + 4}" height="${S.n * CH + 4}" rx="10" fill="rgba(251,146,60,.16)" stroke="#EA580C" stroke-width="4"/>`;
      this.cells(S).forEach((cl) => { const x = X0 + (c0 + cl.q) * CW, y = Y0 + (r0 + cl.r) * CH; g += `<rect x="${x + 4}" y="${y + 4}" width="${CW - 8}" height="${CH - 8}" rx="6" fill="#FFF7ED"/>`; });
      if (S.diag) { const p = (r, q) => [X0 + (c0 + q) * CW + CW / 2, Y0 + (r0 + r) * CH + CH / 2], m = S.n - 1, A = p(0, 0), B = p(m, m), C = p(0, m), D = p(m, 0); g += `<path d="M${A[0]} ${A[1]}L${B[0]} ${B[1]}" stroke="#2563EB" stroke-width="3" stroke-dasharray="6 5"/><path d="M${C[0]} ${C[1]}L${D[0]} ${D[1]}" stroke="#DB2777" stroke-width="3" stroke-dasharray="6 5"/>`; }
      this.cells(S).forEach((cl) => { const x = X0 + (c0 + cl.q) * CW, y = Y0 + (r0 + cl.r) * CH; g += svgText(x + CW / 2, y + 27, String(cl.d), { size: 20, fill: '#9A3412', w: 800, extra: 'paint-order="stroke" stroke="#FFF7ED" stroke-width="5"' }) + svgText(x + CW / 2, y + 43, cl.off ? 'a + ' + cl.off : 'a', { size: 11, fill: '#C2410C', w: 700 }); });
      const R = this.rule(S), cells = this.cells(S), sum = cells.reduce((s, x) => s + x.d, 0);
      if (S.added) g += tag(320, 40, cells.map((x) => x.d).join(' + ') + ' = ' + sum, { bg: '#9A3412', size: cells.length > 4 ? 13 : 16 });
      else g += svgText(320, 44, t(T2('Move the square, then add its dates', 'वर्ग खिसकाओ, फिर तारीख़ें जोड़ो')), { size: 15, fill: '#64748B' });
      c.set('scene', g);
      c.sync('slider:a', S.pi); c.out('slider:a', 'a = ' + a);
      const m = S.n - 1, cr = [a, a + 7 * m + m, a + m, a + 7 * m];
      c.set('card', `${S.added ? `${esc(t(T2('Sum of the dates', 'तारीख़ों का योग')))}: <b>${sum}</b><br>${esc(t(T2('Formula', 'सूत्र')))} ${R.f} = ${R.sub} = <b>${R.v}</b><br>` : esc(t(T2(`The dates in the square are a, a + 1, … where a = ${a}.`, `वर्ग की तारीख़ें a, a + 1, … हैं, जहाँ a = ${a}।`))) + '<br>'}${S.diag ? `${esc(t(T2('Corners', 'कोने')))}: ${cr[0]} + ${cr[1]} = ${cr[0] + cr[1]} = ${cr[2]} + ${cr[3]}` : ''}`);
    },
    act(c, key) {
      const S = c.st, a = S.valid[S.pi], R = this.rule(S), sum = this.cells(S).reduce((s, x) => s + x.d, 0);
      if (key === 'add') { S.added = true; c.emit('added'); c.emit('sum:' + sum); if (sum === R.v) c.emit('rule'); c.record(T2(`Added the dates of the square at ${a}: ${sum}`, `${a} वाले वर्ग की तारीख़ें जोड़ीं: ${sum}`)); c.say(T2(`Sum ${sum}. The formula ${R.f} gives ${R.sub} = ${R.v}. They match.`, `योग ${sum}। सूत्र ${R.f} से ${R.sub} = ${R.v}। दोनों मिलते हैं।`)); }
      if (key === 'diag') { S.diag = !S.diag; if (S.diag) { const m = S.n - 1; c.emit('corners'); c.say(T2(`Opposite corners: a + (a + ${8 * m}) = (a + ${m}) + (a + ${7 * m}). Both pairs make 2a + ${8 * m}.`, `आमने-सामने के कोने: a + (a + ${8 * m}) = (a + ${m}) + (a + ${7 * m})। दोनों जोड़े 2a + ${8 * m} बनाते हैं।`)); } }
    },
    input(c, key, v) {
      const S = c.st; S.pi = Math.round(v); c.emit('moved'); c.emit('at:' + S.valid[S.pi]);
      if (S.added) { const R = this.rule(S), sum = this.cells(S).reduce((s, x) => s + x.d, 0); c.emit('sum:' + sum); if (sum === R.v) c.emit('rule'); c.say(T2(`New square: sum ${sum}, formula ${R.sub} = ${R.v}.`, `नया वर्ग: योग ${sum}, सूत्र ${R.sub} = ${R.v}।`)); }
    },
    keys() { return { targets: ['slider:a', 'add', 'diag'], events: ['moved', 'added', 'rule', 'corners', 'sum:*', 'at:*'] }; },
  };

  // ---------------------------------------------------------------- sequence: a pattern, its picture and its rule
  const termOf = (cfg, e, n) => { if (cfg.rule === 'fib') { const sd = cfg.seed || [1, 2]; let a = sd[0], b = sd[1]; if (n === 1) return a; for (let i = 2; i < n; i++) { const c2 = a + b; a = b; b = c2; } return b; } return ev(e, { n }); };
  function beatsOf(len) { if (len === 0) return [[]]; if (len < 0) return []; return beatsOf(len - 1).map((r) => [1].concat(r)).concat(beatsOf(len - 2).map((r) => [2].concat(r))); }
  const seqMode = {
    init(cfg) { const e = cfg.rule === 'fib' ? null : parse(cfg.rule); const show = cfg.show || 3; return { e, k: show, n: show, ruled: false, max: cfg.max || 10, live: T2('Look at how each step grows. Predict the next one, then show it.', 'देखो हर क़दम कैसे बढ़ता है। अगले का अंदाज़ा लगाओ, फिर उसे दिखाओ।') }; },
    view(c) {
      const t = c.t, S = c.st;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A growing pattern, step by step', 'क़दम-दर-क़दम बढ़ता पैटर्न')))}">${PAPER}<g data-d="scene"></g></svg>`;
      const side = `<div class="${P}-row">${btn('next', t(T2('Show the next step', 'अगला क़दम दिखाओ')), { cls: 'warm' })}${btn('rule', t(T2('Show the rule', 'नियम दिखाओ')), { cls: 'alt' })}</div>
        ${slider('slider:n', t(T2('Look at step', 'क़दम देखो')), 1, S.max, 1, S.n)}
        <div class="${P}-card" data-d="card"></div>`;
      return { scene, side };
    },
    pic(c, n, v) {
      const pic = c.cfg.picture || 'none', t = c.t; let g = '';
      const X0 = 60, X1 = 580, Y0 = 128, Y1 = 330;
      if (pic === 'L') {
        const nL = v / 2, per = 9, sp = 58;
        for (let i = 0; i < nL; i++) { const x = 70 + (i % per) * sp, y = (nL > per ? 200 : 260) + Math.floor(i / per) * 110; g += `<line x1="${x}" y1="${y - 64}" x2="${x}" y2="${y - 4}" stroke="#B45309" stroke-width="6" stroke-linecap="round"/><circle cx="${x}" cy="${y - 64}" r="4.5" fill="#DC2626"/><line x1="${x + 4}" y1="${y}" x2="${x + 40}" y2="${y}" stroke="#B45309" stroke-width="6" stroke-linecap="round"/><circle cx="${x + 40}" cy="${y}" r="4.5" fill="#DC2626"/>`; }
        g += svgText(320, 126, t(T2(`${nL} L${nL > 1 ? 's' : ''} × 2 sticks = ${v} sticks`, `${nL} L × 2 तीलियाँ = ${v} तीलियाँ`)), { size: 17, fill: '#92400E' });
      } else if (pic === 'dots') {
        const a = termOf(c.cfg, c.st.e, 2) - termOf(c.cfg, c.st.e, 1), b = termOf(c.cfg, c.st.e, 1) - a;
        const cols = n + (b ? 1 : 0), rows = Math.max(a, b), u = Math.min(34, (X1 - X0 - 120) / Math.max(1, cols), (Y1 - Y0) / Math.max(1, rows)), r = Math.max(4, u * 0.34), ox = 90, oy = Y0 + 16;
        for (let q = 0; q < b; q++) g += `<circle cx="${ox}" cy="${oy + q * u}" r="${r}" fill="#F59E0B"/>`;
        const bx = ox + (b ? u * 1.4 : 0);
        for (let rr = 0; rr < a; rr++) for (let q = 0; q < n; q++) g += `<circle cx="${bx + q * u}" cy="${oy + rr * u}" r="${r}" fill="#2563EB"/>`;
        const ly = oy + (rows - 1) * u + r + 30;
        g += svgText(320, ly, t(T2(`${a} rows of ${n}${b ? ' + ' + b : ''} = ${v} dots`, `${n} की ${a} पंक्तियाँ${b ? ' + ' + b : ''} = ${v} बिंदु`)), { size: 16, fill: '#1D4ED8', anchor: 'middle' });
      } else if (pic === 'bar') {
        const step = termOf(c.cfg, c.st.e, 2) - termOf(c.cfg, c.st.e, 1), den = Math.round(1 / step), wholes = Math.max(1, Math.ceil(v - 1e-9)), w = Math.min(130, (X1 - X0) / wholes - 10);
        for (let i = 0; i < wholes; i++) { const x = X0 + i * (w + 10), fill = Math.max(0, Math.min(1, v - i)); g += `<rect x="${x}" y="190" width="${w}" height="50" rx="5" fill="#fff" stroke="${INK}" stroke-width="2"/><rect x="${x}" y="190" width="${w * fill}" height="50" rx="5" fill="#34D399"/>`; for (let q = 1; q < den; q++) g += `<path d="M${x + w * q / den} 190v50" stroke="#475569" stroke-width="1.2"/>`; g += svgText(x + w / 2, 266, String(i + 1), { size: 13, fill: '#64748B' }); }
        g += svgText(320, 160, t(T2(`${nf(v)} of a whole bar`, `पूरी पट्टी का ${nf(v)}`)), { size: 17, fill: '#047857' });
      } else if (pic === 'beats') {
        const pats = beatsOf(n), per = 11, colW = 250, uw = Math.min(26, 220 / n);
        pats.slice(0, 22).forEach((pt, i) => { const cx = 70 + Math.floor(i / per) * colW, cy = Y0 + (i % per) * 19; let x = cx; pt.forEach((b2) => { g += `<rect x="${x}" y="${cy}" width="${b2 * uw - 3}" height="14" rx="4" fill="${b2 === 1 ? '#60A5FA' : '#F472B6'}"/>`; x += b2 * uw; }); });
        g += svgText(590, 140, t(T2('short = 1 beat', 'छोटा = 1 मात्रा')), { size: 13, fill: '#2563EB', anchor: 'end' }) + svgText(590, 160, t(T2('long = 2 beats', 'लंबा = 2 मात्रा')), { size: 13, fill: '#DB2777', anchor: 'end' });
        g += svgText(590, 196, t(T2(`${pats.length} rhythms of ${n} beats`, `${n} मात्राओं की ${pats.length} लय`)), { size: 15, fill: INK, anchor: 'end' });
      }
      return g;
    },
    refresh(c) {
      const S = c.st, t = c.t, cfg = c.cfg;
      let g = '';
      const first = Math.max(1, S.k - 7);
      for (let i = first; i <= S.k; i++) {
        const x = 50 + (i - first) * 70, on = i === S.n;
        g += `<rect x="${x}" y="22" width="62" height="70" rx="10" fill="${on ? '#FEF3C7' : '#fff'}" stroke="${on ? '#D97706' : '#CBD5E1'}" stroke-width="2"/>` + svgText(x + 31, 42, t(T2('step ', 'क़दम ')) + i, { size: 11, fill: '#64748B' }) + svgText(x + 31, 74, nf(termOf(cfg, S.e, i)), { size: 20, fill: INK, w: 800 });
        if (cfg.rule === 'fib' && i > 2 && i === S.k) g += `<path d="M${x - 105} 98q70 22 136 0" fill="none" stroke="#DB2777" stroke-width="2" stroke-dasharray="4 4"/>` + svgText(x - 39, 116, '+', { size: 15, fill: '#DB2777' });
      }
      if (S.n > S.k) g += `<rect x="${50 + Math.min(8, S.k - first + 1) * 70}" y="22" width="62" height="70" rx="10" fill="#FEF3C7" stroke="#D97706" stroke-width="2" stroke-dasharray="5 4"/>` + svgText(50 + Math.min(8, S.k - first + 1) * 70 + 31, 42, t(T2('step ', 'क़दम ')) + S.n, { size: 11, fill: '#64748B' }) + svgText(50 + Math.min(8, S.k - first + 1) * 70 + 31, 74, nf(termOf(cfg, S.e, S.n)), { size: 20, fill: '#B45309', w: 800 });
      const v = termOf(cfg, S.e, S.n);
      g += this.pic(c, S.n, v);
      if (S.ruled) g += tag(320, 376, cfg.rule === 'fib' ? t(T2(`Each term = the two before added: ${nf(termOf(cfg, S.e, Math.max(3, S.n) - 2))} + ${nf(termOf(cfg, S.e, Math.max(3, S.n) - 1))} = ${nf(termOf(cfg, S.e, Math.max(3, S.n)))}`, `हर पद = पिछले दो का योग: ${nf(termOf(cfg, S.e, Math.max(3, S.n) - 2))} + ${nf(termOf(cfg, S.e, Math.max(3, S.n) - 1))} = ${nf(termOf(cfg, S.e, Math.max(3, S.n)))}`)) : t(T2(`Step n has ${fmt(S.e)}: `, `क़दम n में ${fmt(S.e)}: `)) + `${sub(S.e, { n: S.n })} = ${nf(v)}`, { bg: '#7C2D12', size: 15 });
      c.set('scene', g);
      c.sync('slider:n', S.n); c.out('slider:n', String(S.n)); c.dis('next', S.k >= S.max);
      c.set('card', esc(t(cfg.rule === 'fib' ? T2(`Step ${S.n}: ${nf(v)}.`, `क़दम ${S.n}: ${nf(v)}।`) : T2(`Step ${S.n}: ${nf(v)}. From one step to the next it grows by ${nf(termOf(cfg, S.e, 2) - termOf(cfg, S.e, 1))}.`, `क़दम ${S.n}: ${nf(v)}। हर अगले क़दम में ${nf(termOf(cfg, S.e, 2) - termOf(cfg, S.e, 1))} बढ़ता है।`))));
    },
    act(c, key) {
      const S = c.st, cfg = c.cfg;
      if (key === 'next' && S.k < S.max) { S.k++; S.n = S.k; const v = termOf(cfg, S.e, S.k); c.emit('extended'); c.emit('step:' + S.k); c.emit('term:' + S.k + ':' + v); c.record(T2(`Showed step ${S.k}: ${nf(v)}`, `क़दम ${S.k} दिखाया: ${nf(v)}`)); c.say(T2(`Step ${S.k} is ${nf(v)}.`, `क़दम ${S.k}: ${nf(v)}।`)); }
      if (key === 'rule') { S.ruled = true; c.emit('rule-found'); c.say(cfg.rule === 'fib' ? T2('Each new term is the sum of the two terms before it.', 'हर नया पद अपने पिछले दो पदों का योग है।') : T2(`The rule ${fmt(S.e)} gives any step at once, without drawing all the steps before it.`, `नियम ${fmt(S.e)} से कोई भी क़दम सीधे मिल जाता है, पिछले सारे क़दम बनाए बिना।`)); }
    },
    input(c, key, v) { const S = c.st, n = Math.round(v); S.n = n; const val = termOf(c.cfg, S.e, n); c.emit('moved'); c.emit('at:' + n); c.emit('term:' + n + ':' + val); },
    keys(cfg) { return { targets: ['next', 'rule', 'slider:n'], events: ['extended', 'rule-found', 'moved', 'step:*', 'term:*', 'at:*'] }; },
  };


  // ---------------------------------------------------------------- deck: one card at a time, tap its group (sort) or its partner (match)
  // One tap per card, so a guided step can name the card's right group as its target and the child still has to decide it
  // in the predict before it. Wrong taps (when all groups are open) shake the card and give a hint on the second try.
  const lines = (s, n) => { const out = []; String(s).split(/\s+/).forEach((w) => { const l = out[out.length - 1]; if (l && (l + ' ' + w).length <= n) out[out.length - 1] = l + ' ' + w; else out.push(w); }); return out; };
  const deckMode = {
    init(cfg) { return { i: 0, placed: {}, wrongs: {}, shake: 0, msg: null, kind: cfg.kind || 'sort', live: T2('Read the card, then tap where it belongs.', 'कार्ड पढ़ो, फिर टैप करो कि वह कहाँ जाएगा।') }; },
    view(c) {
      const t = c.t, cfg = c.cfg;
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('A card to place, and the cards placed so far', 'रखने के लिए एक कार्ड, और अब तक रखे गए कार्ड')))}">${PAPER}<g data-d="scene"></g></svg>`;
      const side = `<p class="${P}-h" data-d="count"></p>
        <div class="${P}-col">${cfg.bins.map((b) => btn('put:' + b.id, t(b.label), { cls: 'alt' })).join('')}</div>
        <div class="${P}-card" data-d="card"></div>
        <div class="${P}-row">${btn('again', t(T2('Start again', 'फिर से शुरू करो')), {})}</div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, cfg = c.cfg, cards = cfg.cards, done = S.i >= cards.length;
      let g = '';
      if (!done) {
        const cd = cards[S.i], ls = lines(t(cd.text), 26), sz = ls.length > 3 ? 17 : 20, dx = S.shake ? 6 * Math.sin(S.shake * 40) : 0, h = Math.max(96, ls.length * (sz + 6) + 46);
        g += `<g transform="translate(${dx.toFixed(1)} 0)"><rect x="140" y="22" width="360" height="${h}" rx="16" fill="#fff" stroke="#F59E0B" stroke-width="3"/>`;
        g += svgText(320, 46, t(T2(`Card ${S.i + 1}`, `कार्ड ${S.i + 1}`)), { size: 12, fill: '#B45309' });
        ls.forEach((l, k) => { g += svgText(320, 46 + 30 + k * (sz + 6), l, { size: sz, fill: INK }); });
        g += '</g>';
      } else {
        g += `<rect x="140" y="22" width="360" height="96" rx="16" fill="#ECFDF5" stroke="#10B981" stroke-width="3"/>` + svgText(320, 66, t(S.kind === 'match' ? T2('All matched!', 'सब जोड़े मिल गए!') : T2('All sorted!', 'सब छँट गए!')), { size: 24, fill: '#047857' }) + svgText(320, 96, t(T2(`${cards.filter((d) => !S.wrongs[d.id]).length} of ${cards.length} right on the first try`, `${cards.length} में से ${cards.filter((d) => !S.wrongs[d.id]).length} पहली बार में सही`)), { size: 14, fill: '#065F46' });
      }
      const top = 150;
      if (S.kind === 'match') {
        const done2 = cards.filter((d) => S.placed[d.id]);
        done2.forEach((d, k) => {
          const y = top + 10 + k * 30, b = cfg.bins.find((x) => x.id === d.bin);
          g += `<rect x="20" y="${y}" width="290" height="25" rx="7" fill="#DBEAFE"/><rect x="330" y="${y}" width="290" height="25" rx="7" fill="#FCE7F3"/><path d="M311 ${y + 12.5}h18" stroke="#334155" stroke-width="2"/>`;
          g += svgText(165, y + 17, lines(t(d.text), 40)[0] + (lines(t(d.text), 40).length > 1 ? ' …' : ''), { size: 12, fill: INK }) + svgText(475, y + 17, lines(t(b.label), 40)[0] + (lines(t(b.label), 40).length > 1 ? ' …' : ''), { size: 12, fill: INK });
        });
        if (!done2.length) g += svgText(320, top + 40, t(T2('Matched pairs will line up here.', 'मिले हुए जोड़े यहाँ दिखेंगे।')), { size: 14, fill: '#94A3B8', w: 600 });
      } else {
        const n = cfg.bins.length, gap = 10, w = (640 - 20 - gap * (n - 1)) / n;
        cfg.bins.forEach((b, k) => {
          const x = 10 + k * (w + gap), hl = lines(t(b.label), Math.max(8, Math.floor(w / 8.2))).slice(0, 2);
          g += `<rect x="${x}" y="${top}" width="${w}" height="${400 - top - 8}" rx="12" fill="#F1F5F9" stroke="#CBD5E1" stroke-width="1.5"/>`;
          hl.forEach((l, j) => { g += svgText(x + w / 2, top + 20 + j * 16, l, { size: 13, fill: '#334155' }); });
          cards.filter((d) => S.placed[d.id] === b.id).forEach((d, j) => {
            const y = top + 50 + j * 30, l = lines(t(d.text), Math.max(6, Math.floor((w - 10) / 6.6)));
            g += `<rect x="${x + 5}" y="${y}" width="${w - 10}" height="25" rx="7" fill="#fff" stroke="${S.wrongs[d.id] ? '#F59E0B' : '#10B981'}" stroke-width="1.6"/>` + svgText(x + w / 2, y + 17, l[0] + (l.length > 1 ? ' …' : ''), { size: 11, fill: INK });
          });
        });
      }
      c.set('scene', g);
      c.set('count', esc(t(done ? T2(`All ${cards.length} cards placed`, `सभी ${cards.length} कार्ड रखे गए`) : T2(`Card ${S.i + 1} of ${cards.length}: where does it go?`, `कार्ड ${S.i + 1}, कुल ${cards.length} में से: यह कहाँ जाएगा?`))));
      c.set('card', S.msg ? esc(t(S.msg)) : esc(t(cfg.kind === 'match' ? T2('Tap the partner of the card.', 'कार्ड का जोड़ीदार छुओ।') : T2('Tap the group the card belongs to.', 'वह समूह छुओ जिसमें कार्ड आता है।'))));
      cfg.bins.forEach((b) => c.dis('put:' + b.id, done || (S.kind === 'match' && cards.some((d) => d.bin === b.id) && cards.filter((d) => d.bin === b.id).every((d) => S.placed[d.id]))));
    },
    tick(c, dt) { if (c.st.shake) { c.st.shake = Math.max(0, c.st.shake - dt); return true; } },
    act(c, key) {
      const S = c.st, cards = c.cfg.cards;
      if (key === 'again') { S.i = 0; S.placed = {}; S.wrongs = {}; S.msg = null; c.emit('again'); c.say(T2('All cards are back. Start again.', 'सारे कार्ड वापस आ गए। फिर से शुरू करो।')); return; }
      if (!key.startsWith('put:')) return;
      const bin = key.slice(4); c.emit(key);
      if (S.i >= cards.length) { c.emit('sorted'); return; }
      const d = cards[S.i], b = c.cfg.bins.find((x) => x.id === bin), name = c.t(d.text);
      if (d.bin === bin) {
        S.placed[d.id] = bin; S.i++; S.msg = T2(`${d.text.en} → ${b.label.en}. ${d.why.en}`, `${d.text.hi} → ${b.label.hi}। ${d.why.hi}`);
        c.emit('placed:' + d.id); c.emit('correct:' + d.id); c.record(T2(`${d.text.en} put in ${b.label.en} (right)`, `${d.text.hi} को ${b.label.hi} में रखा (सही)`)); c.say(d.why);
        if (S.i >= cards.length) { c.emit('sorted'); c.say(T2('Every card is placed. Read the groups again.', 'हर कार्ड अपनी जगह पर है। समूहों को फिर से पढ़ो।')); }
      } else {
        S.wrongs[d.id] = (S.wrongs[d.id] || 0) + 1; S.shake = 0.45;
        S.msg = S.wrongs[d.id] >= 2 ? T2(`Not ${b.label.en}. Hint: ${d.why.en}`, `${b.label.hi} नहीं। संकेत: ${d.why.hi}`) : T2(`Not ${b.label.en}. Think again.`, `${b.label.hi} नहीं। फिर से सोचो।`);
        c.emit('placed:' + d.id); c.emit('wrong:' + d.id); c.record(T2(`${d.text.en} tried in ${b.label.en} (wrong)`, `${d.text.hi} को ${b.label.hi} में रखा (ग़लत)`)); c.say(S.msg);
      }
      void name;
    },
    input() {},
    keys(cfg) { const cs = (cfg.cards || []).map((d) => d.id); return { targets: ['put:*', 'again'].concat((cfg.bins || []).map((b) => 'put:' + b.id)), events: ['sorted', 'again', 'put:*'].concat(cs.map((i) => 'correct:' + i), cs.map((i) => 'wrong:' + i), cs.map((i) => 'placed:' + i)) }; },
  };


  // pictures for the chain mode: the construction after the first k steps
  function chainPic(pic, k, t) {
    let g = '<rect x="372" y="14" width="258" height="372" rx="14" fill="#fff" stroke="#E2E8F0" stroke-width="1.5"/>';
    const ln = (x1, y1, x2, y2, col, w, dash) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="${w || 3}" stroke-linecap="round"${dash ? ' stroke-dasharray="7 6"' : ''}/>`;
    const dot = (x, y, name, dx, dy) => `<circle cx="${x}" cy="${y}" r="5" fill="#DB2777"/>` + svgText(x + (dx || 0), y + (dy || 0), name, { size: 15, fill: INK });
    const arc = (cx, cy, r, a0, a1, col) => { const P1 = [cx + r * Math.cos(a0 * Math.PI / 180), cy - r * Math.sin(a0 * Math.PI / 180)], P2 = [cx + r * Math.cos(a1 * Math.PI / 180), cy - r * Math.sin(a1 * Math.PI / 180)]; return `<path d="M${P1[0].toFixed(1)} ${P1[1].toFixed(1)}A${r} ${r} 0 0 0 ${P2[0].toFixed(1)} ${P2[1].toFixed(1)}" fill="none" stroke="${col}" stroke-width="2.5"/>`; };
    if (pic === 'equilateral') {
      const A = [415, 300], Bp = [585, 300], r = 170, C = [500, 300 - r * Math.sqrt(3) / 2];
      if (k >= 1) g += ln(A[0], A[1], Bp[0], Bp[1], INK, 3.5) + dot(A[0], A[1], 'A', -4, 24) + dot(Bp[0], Bp[1], 'B', 4, 24) + svgText(500, 330, t(T2('5 cm', '5 सेमी')), { size: 13, fill: '#64748B' });
      if (k === 2) g += ln(A[0], A[1], 500, 215, '#64748B', 3) + ln(500, 215, Bp[0], Bp[1], '#64748B', 3) + `<circle cx="500" cy="215" r="7" fill="#64748B"/>` + svgText(500, 196, t(T2('compass open 5 cm', 'परकार 5 सेमी खुली')), { size: 13, fill: '#475569' });
      if (k >= 3) g += arc(A[0], A[1], r, 72, 48, '#7C3AED');
      if (k >= 4) g += arc(Bp[0], Bp[1], r, 132, 108, '#7C3AED') + dot(C[0], C[1], 'C', 0, -12);
      if (k >= 5) g += ln(A[0], A[1], C[0], C[1], '#2563EB', 3.5) + ln(Bp[0], Bp[1], C[0], C[1], '#2563EB', 3.5) + svgText(500, 360, t(T2('AB = BC = CA = 5 cm', 'AB = BC = CA = 5 सेमी')), { size: 14, fill: '#047857' });
      if (!k) g += svgText(500, 200, t(T2('Your drawing grows here', 'तुम्हारा चित्र यहाँ बनेगा')), { size: 13, fill: '#94A3B8', w: 600 });
    } else if (pic === 'parallel') {
      const y0 = 320, Py = 170, Px = 540;
      const sq = (y, ghost) => `<path d="M440 ${y}H560L440 ${y - 80}Z" fill="${ghost ? 'none' : 'rgba(14,165,233,.18)'}" stroke="#0284C7" stroke-width="2"${ghost ? ' stroke-dasharray="6 5"' : ''}/>`;
      if (k >= 1) g += ln(385, y0, 620, y0, INK, 3) + svgText(612, y0 - 10, 'l', { size: 16, fill: INK }) + dot(Px, Py, 'P', 14, -6);
      if (k === 2 || k === 3) g += sq(y0);
      if (k >= 3) g += `<rect x="424" y="70" width="16" height="276" rx="3" fill="#FDE68A" stroke="#B45309" stroke-width="1.5"/>` + svgText(410, 210, t(T2('ruler', 'रूलर')), { size: 12, fill: '#92400E', extra: 'transform="rotate(-90 410 210)"' });
      if (k >= 4) g += sq(y0, true) + sq(Py) + `<path d="M500 ${y0 - 40}V${Py + 30}" stroke="#0284C7" stroke-width="2.5"/><path d="M492 ${Py + 32}L500 ${Py + 18}L508 ${Py + 32}Z" fill="#0284C7"/>`;
      if (k >= 5) g += ln(385, Py, 620, Py, '#2563EB', 3) + svgText(500, 372, t(T2('the line through P is parallel to l', 'P से होकर रेखा l के समांतर है')), { size: 13, fill: '#047857' });
      if (!k) g += svgText(500, 200, t(T2('Your drawing grows here', 'तुम्हारा चित्र यहाँ बनेगा')), { size: 13, fill: '#94A3B8', w: 600 });
    }
    return g;
  }
  // ---------------------------------------------------------------- chain: put the steps of a method in order, one tap each
  const chainMode = {
    init(cfg) { return { got: [], wrongs: 0, msg: null, shake: 0, live: T2('Tap the step that comes next.', 'जो क़दम अगला है उसे छुओ।') }; },
    view(c) {
      const t = c.t, cfg = c.cfg, order = cfg.show || cfg.steps.map((x) => x.id);
      const scene = `<svg class="${P}-svg" ${VB} role="img" aria-label="${esc(t(T2('The steps put in order so far', 'अब तक क्रम में लगाए गए क़दम')))}">${PAPER}<g data-d="scene"></g></svg>`;
      const side = `<p class="${P}-h" data-d="count"></p>
        <div class="${P}-col">${order.map((id) => { const x = cfg.steps.find((q) => q.id === id); return btn('take:' + id, t(x.text), { cls: 'alt' }); }).join('')}</div>
        <div class="${P}-card" data-d="card"></div>
        <div class="${P}-row">${btn('again', t(T2('Start again', 'फिर से शुरू करो')), {})}</div>`;
      return { scene, side };
    },
    refresh(c) {
      const S = c.st, t = c.t, st = c.cfg.steps, n = st.length, pic = c.cfg.picture || 'none', narrow = pic !== 'none', rowH = Math.min(narrow ? 66 : 46, 360 / n), RW = narrow ? 300 : 556, WR = narrow ? 40 : 70;
      let g = narrow ? chainPic(pic, S.got.length, t) : '';
      st.forEach((x, k) => {
        const y = 22 + k * rowH, have = k < S.got.length, nowK = k === S.got.length, dx = nowK && S.shake ? 6 * Math.sin(S.shake * 40) : 0;
        g += `<g transform="translate(${dx.toFixed(1)} 0)"><circle cx="40" cy="${y + rowH / 2 - 3}" r="14" fill="${have ? '#10B981' : nowK ? '#F59E0B' : '#E2E8F0'}"/>` + svgText(40, y + rowH / 2 + 2, String(k + 1), { size: 14, fill: have || nowK ? '#fff' : '#64748B' });
        g += `<rect x="64" y="${y}" width="${RW}" height="${rowH - 8}" rx="9" fill="${have ? '#fff' : 'none'}" stroke="${have ? '#10B981' : nowK ? '#F59E0B' : '#CBD5E1'}" stroke-width="1.6"${have ? '' : ' stroke-dasharray="6 5"'}/>`;
        if (have) { const l = lines(t(st[k].text), WR), two = narrow && l.length > 1, sz = narrow ? 12 : 13; const l2 = two ? [l[0], l.slice(1).join(' ')] : [l[0]]; if (two && l2[1].length > WR) l2[1] = l2[1].slice(0, WR - 2) + ' …'; if (!narrow && l.length > 1) l2[0] += ' …'; l2.forEach((q, j) => { g += svgText(76, y + rowH / 2 + 2 + (two ? (j ? 8 : -8) : 0), q, { size: sz, fill: INK, anchor: 'start' }); }); }
        else if (nowK) g += svgText(76, y + rowH / 2 + 2, t(T2('? which step comes now', '? अब कौन-सा क़दम')), { size: 13, fill: '#B45309', anchor: 'start', w: 600 });
        g += '</g>';
      });
      c.set('scene', g);
      const done = S.got.length >= n;
      c.set('count', esc(t(done ? T2('All steps are in order', 'सारे क़दम क्रम में हैं') : T2(`Step ${S.got.length + 1} of ${n}: which comes now?`, `क़दम ${S.got.length + 1}, कुल ${n} में से: अब कौन-सा?`))));
      c.set('card', S.msg ? esc(t(S.msg)) : esc(t(T2('Read all the steps first. Then tap them in the order you would do them.', 'पहले सारे क़दम पढ़ो। फिर उन्हें उसी क्रम में छुओ जिसमें तुम करोगे।'))));
      st.forEach((x) => c.dis('take:' + x.id, S.got.includes(x.id)));
    },
    tick(c, dt) { if (c.st.shake) { c.st.shake = Math.max(0, c.st.shake - dt); return true; } },
    act(c, key) {
      const S = c.st, st = c.cfg.steps;
      if (key === 'again') { S.got = []; S.msg = null; c.emit('again'); c.say(T2('Start again from step 1.', 'क़दम 1 से फिर शुरू करो।')); return; }
      if (!key.startsWith('take:')) return;
      const id = key.slice(5); c.emit(key);
      if (S.got.length >= st.length) { c.emit('ordered'); return; }
      const want = st[S.got.length];
      if (want.id === id) {
        S.got.push(id); S.wrongs = 0; S.msg = want.why ? T2(`Step ${S.got.length}: ${want.why.en}`, `क़दम ${S.got.length}: ${want.why.hi}`) : null;
        c.emit('took:' + id); c.emit('next:' + S.got.length); c.record(T2(`Step ${S.got.length}: ${want.text.en}`, `क़दम ${S.got.length}: ${want.text.hi}`));
        if (want.why) c.say(want.why);
        if (S.got.length >= st.length) { c.emit('ordered'); c.say(T2('The whole method is in order. Read it from the top.', 'पूरा तरीक़ा क्रम में है। ऊपर से पढ़ो।')); }
      } else {
        S.wrongs++; S.shake = 0.45;
        S.msg = S.wrongs >= 2 && want.why ? T2(`Not yet. Hint: ${want.why.en}`, `अभी नहीं। संकेत: ${want.why.hi}`) : T2('Not yet. What must be done before that step?', 'अभी नहीं। उस क़दम से पहले क्या करना ज़रूरी है?');
        c.emit('wrong:' + id); c.record(T2('Tried a step too early', 'एक क़दम बहुत जल्दी चुना')); c.say(S.msg);
      }
    },
    input() {},
    keys(cfg) { const ids = (cfg.steps || []).map((x) => x.id); return { targets: ['take:*', 'again'].concat(ids.map((i) => 'take:' + i)), events: ['ordered', 'again', 'take:*'].concat(ids.map((i) => 'took:' + i), ids.map((i) => 'wrong:' + i), ids.map((_, k) => 'next:' + (k + 1))) }; },
  };
  const IMPL = { order: orderMode, weigh: weighMode, letters: lettersMode, calendar: calendarMode, sequence: seqMode, deck: deckMode, chain: chainMode };
  const CSS = BASE_CSS + `.${P}-scene{background:#FFFDF7}.${P}-col{display:flex;flex-direction:column;gap:8px;margin:6px 0}.${P}-col .${P}-btn{width:100%;text-align:left;justify-content:flex-start;white-space:normal;line-height:1.3}`;
  const isT = (x) => x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string';
  NCA_T.register({
    id: TID,
    css: CSS,
    validate(c) {
      if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
      const e = checkKeys(c, ['mode', 'exprs', 'pairs', 'letters', 'min', 'max', 'start', 'rows', 'collect', 'size', 'days', 'rule', 'seed', 'picture', 'show', 'kind', 'bins', 'cards', 'steps']);
      if (!MODES.includes(c.mode)) { e.push('mode: one of ' + MODES.join(', ')); return e; }
      const own = { order: ['exprs'], weigh: ['pairs'], letters: ['letters', 'min', 'max', 'start', 'rows', 'collect'], calendar: ['size', 'start', 'days'], sequence: ['rule', 'seed', 'picture', 'max', 'show'], deck: ['kind', 'bins', 'cards'], chain: ['steps', 'show', 'picture'] }[c.mode];
      Object.keys(c).forEach((k) => { if (k !== 'mode' && !own.includes(k)) e.push(k + ': not used by the ' + c.mode + ' mode'); });
      const numeric = (s, where, dec) => { const r = tryParse(s); if (r.err) { e.push(where + ': ' + r.err); return null; } if (lettersOf(r.e).size) { e.push(where + ': numbers only (no letters)'); return null; } if (!allIntSteps(r.e, dec)) e.push(where + (dec ? ': every step must have at most 3 decimal places' : ': every step must give a whole number')); return r.e; };
      if (c.mode === 'order') { if (!Array.isArray(c.exprs) || c.exprs.length < 1 || c.exprs.length > 4) e.push('exprs: 1 to 4 expressions'); else c.exprs.forEach((x, i) => { const r = numeric(x, 'exprs[' + i + ']'); if (r && r.t === 'n') e.push('exprs[' + i + ']: needs at least one operation'); }); }
      if (c.mode === 'weigh') {
        if (!Array.isArray(c.pairs) || c.pairs.length < 1 || c.pairs.length > 8) e.push('pairs: 1 to 8 pairs');
        else { const ids = new Set(); c.pairs.forEach((p, i) => { if (!p || !p.id || ids.has(p.id)) e.push('pairs[' + i + ']: needs a unique id'); ids.add(p && p.id); numeric(p.left, 'pairs[' + i + '].left', true); numeric(p.right, 'pairs[' + i + '].right', true); if (p.note != null && !isT(p.note)) e.push('pairs[' + i + '].note: {en, hi}'); if (p.label != null && !isT(p.label)) e.push('pairs[' + i + '].label: {en, hi}'); }); }
      }
      if (c.mode === 'letters') {
        const ls = c.letters || ['x'];
        if (!Array.isArray(ls) || ls.length < 1 || ls.length > 2 || ls.some((l) => !/^[a-z]$/.test(l))) e.push('letters: one or two single letters');
        const mn = c.min != null ? c.min : 1, mx = c.max != null ? c.max : 10;
        if (!Number.isInteger(mn) || !Number.isInteger(mx) || mn < 0 || mx > 30 || mx - mn < 3) e.push('min/max: whole numbers 0–30, at least 3 apart');
        if (c.start != null && (!Number.isInteger(c.start) || c.start < mn || c.start > mx)) e.push('start: between min and max');
        if (!Array.isArray(c.rows) || c.rows.length < 1 || c.rows.length > 6) e.push('rows: 1 to 6 rows');
        else { const ids = new Set(); c.rows.forEach((r, i) => {
          if (!r || !r.id || ids.has(r.id)) e.push('rows[' + i + ']: needs a unique id'); ids.add(r && r.id);
          [r.left, r.right].forEach((s, k) => { if (s == null) { if (!k) e.push('rows[' + i + '].left: required'); return; } const p = tryParse(s); if (p.err) e.push('rows[' + i + ']: ' + p.err); else if ([...lettersOf(p.e)].some((l) => !ls.includes(l))) e.push('rows[' + i + ']: use only the letters ' + ls.join(', ')); });
          if (r.say != null && !isT(r.say)) e.push('rows[' + i + '].say: {en, hi}');
          if (r.right == null && !r.say) e.push('rows[' + i + ']: a row without right needs say');
        }); }
        if (c.collect != null && typeof c.collect !== 'boolean') e.push('collect: true or false');
      }
      if (c.mode === 'calendar') {
        if (c.size != null && ![2, 3].includes(c.size)) e.push('size: 2 or 3');
        if (c.start != null && (!Number.isInteger(c.start) || c.start < 0 || c.start > 6)) e.push('start: weekday of day 1, 0 (Sunday) to 6');
        if (c.days != null && (!Number.isInteger(c.days) || c.days < 28 || c.days > 31)) e.push('days: 28 to 31');
      }

      if (c.mode === 'deck') {
        const kind = c.kind || 'sort';
        if (!['sort', 'match'].includes(kind)) e.push('kind: sort or match');
        const bids = new Set();
        if (!Array.isArray(c.bins) || c.bins.length < 2 || c.bins.length > (kind === 'match' ? 8 : 4)) e.push(kind === 'match' ? 'bins: 2 to 8 partners' : 'bins: 2 to 4 groups');
        else c.bins.forEach((b, i) => { if (!b || typeof b.id !== 'string' || !/^[A-Za-z0-9_-]+$/.test(b.id) || bids.has(b.id)) e.push('bins[' + i + ']: needs a unique id (letters, digits, - or _)'); else bids.add(b.id); if (!b || !isT(b.label)) e.push('bins[' + i + '].label: {en, hi}'); });
        if (!Array.isArray(c.cards) || c.cards.length < 3 || c.cards.length > 10) e.push('cards: 3 to 10 cards');
        else { const ids = new Set(); c.cards.forEach((d, i) => { if (!d || typeof d.id !== 'string' || !/^[A-Za-z0-9_-]+$/.test(d.id) || ids.has(d.id)) e.push('cards[' + i + ']: needs a unique id'); ids.add(d && d.id); if (!d || !isT(d.text)) e.push('cards[' + i + '].text: {en, hi}'); if (!d || !isT(d.why)) e.push('cards[' + i + '].why: {en, hi}'); if (!d || !bids.has(d.bin)) e.push('cards[' + i + '].bin: one of the bin ids'); });
          if (kind === 'match' && Array.isArray(c.bins)) c.bins.forEach((b) => { if (c.cards.filter((d) => d && d.bin === b.id).length !== 1) e.push('match: each partner ' + b.id + ' must belong to exactly one card'); }); }
      }
      if (c.mode === 'chain') {
        if (!Array.isArray(c.steps) || c.steps.length < 3 || c.steps.length > 8) e.push('steps: 3 to 8 steps, in the right order');
        else { const ids = new Set(); c.steps.forEach((x, i) => { if (!x || typeof x.id !== 'string' || !/^[A-Za-z0-9_-]+$/.test(x.id) || ids.has(x.id)) e.push('steps[' + i + ']: needs a unique id'); ids.add(x && x.id); if (!x || !isT(x.text)) e.push('steps[' + i + '].text: {en, hi}'); if (x && x.why != null && !isT(x.why)) e.push('steps[' + i + '].why: {en, hi}'); });
          if (c.show != null && (!Array.isArray(c.show) || c.show.length !== c.steps.length || c.show.some((id) => !ids.has(id)) || new Set(c.show).size !== c.show.length)) e.push('show: the step ids in the order the buttons appear (a mix-up of all of them)');
          if (c.show == null) e.push('show: give the buttons in a mixed-up order, or the answer is on the screen');
          if (c.picture != null && !['none', 'equilateral', 'parallel'].includes(c.picture)) e.push('picture: none, equilateral or parallel');
          if (c.picture && c.picture !== 'none' && c.steps.length !== 5) e.push('picture: the equilateral and parallel pictures follow 5 steps'); }
      }

      if (c.mode === 'sequence') {
        const mx = c.max != null ? c.max : 10, sh = c.show != null ? c.show : 3, pic = c.picture || 'none';
        if (!Number.isInteger(mx) || mx < 4 || mx > 20) e.push('max: 4 to 20');
        if (!Number.isInteger(sh) || sh < 1 || sh >= mx) e.push('show: 1 to max − 1');
        if (!['none', 'L', 'dots', 'bar', 'beats'].includes(pic)) e.push('picture: none, L, dots, bar or beats');
        let ex = null;
        if (c.rule === 'fib') { if (c.seed != null && (!Array.isArray(c.seed) || c.seed.length !== 2 || !c.seed.every((x) => Number.isInteger(x) && x > 0))) e.push('seed: two whole numbers'); if (pic !== 'none' && pic !== 'beats') e.push('picture: fib takes none or beats'); if (pic === 'beats' && (mx > 7 || JSON.stringify(c.seed || [1, 2]) !== '[1,2]')) e.push('beats: seed [1, 2] and max at most 7'); }
        else if (typeof c.rule !== 'string') e.push("rule: an expression in n like '2n + 3', or 'fib'");
        else { const r = tryParse(c.rule); if (r.err) e.push('rule: ' + r.err); else if ([...lettersOf(r.e)].some((l) => l !== 'n')) e.push('rule: use only the letter n'); else ex = r.e; if (c.seed != null) e.push('seed: only for fib'); }
        if (ex) {
          const T = (n) => ev(ex, { n }), a = T(2) - T(1), b = T(1) - a;
          for (let n = 1; n <= mx; n++) if (Math.abs(T(n) * 1000 - Math.round(T(n) * 1000)) > 1e-6 || T(n) < 0) { e.push('rule: every term must be at least 0 with at most 3 decimal places'); break; }
          if (pic === 'L' && ([1, 2, 3].some((n) => T(n) !== 2 * n) || mx > 18)) e.push('L: the rule must be 2n (two sticks for each L), max at most 18');
          if (pic === 'dots' && (!Number.isInteger(a) || !Number.isInteger(b) || a < 1 || a > 4 || b < 0 || b > 6 || T(3) !== 3 * a + b)) e.push('dots: the rule must be a·n + b with a 1–4 and b 0–6');
          if (pic === 'bar' && (T(3) !== 3 * a + b || b !== 0 || !Number.isInteger(Math.round(1 / a)) || Math.abs(Math.round(1 / a) * a - 1) > 1e-9 || T(mx) > 4)) e.push('bar: the rule must be n × (1/k), like 0.25n, staying at most 4');
        }
      }
      return e;
    },
    keys(c) { const M = IMPL[c && c.mode]; return M ? M.keys(c) : { targets: [], events: [] }; },
    demo: { mode: 'order', exprs: ['50 - 3 * (4 + 6)', '12 - 5 + 3', '2 * 3 + 4 * 5'] },
    modes: MODES,
    mount(root, config, api) { return mountKit(root, config, api, IMPL); },
  });
})();
