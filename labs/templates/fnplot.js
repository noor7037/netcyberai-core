// Template: Function tracer. The graph of a function appears only where the child has moved x, so the curve is made, not shown.
//   trace:   choose a function, drag x, read f(x); jumps and holes are drawn truthfully.
//   combine: two functions are on the plane; drag x to add, subtract, multiply or divide their heights point by point.
// Every height is computed. Config: { mode: 'trace', fns: [fn ×1–6], x: [min, max], y: [min, max] }
//   | { mode: 'combine', f: fn, g: fn, ops: ['+'|'−'|'×'|'÷' ×1–4], x, y }
//   fn: { k: 'line', a, b } ax + b | { k: 'square', a, b } ax² + b | { k: 'cube' } | { k: 'abs', h } |x − h| | { k: 'sign' } |
//       { k: 'floor' } [x] | { k: 'recip' } 1/x | { k: 'root', h } √(x − h) | { k: 'const', c }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const mi = (n) => String(Math.round(n * 100) / 100).replace('-', '−');
  const num = (v) => typeof v === 'number' && Number.isFinite(v);
  const co = (a, s) => (a === 1 ? s : a === -1 ? '−' + s : mi(a) + s), pl = (b) => (b ? ` ${b < 0 ? '−' : '+'} ${mi(Math.abs(b))}` : '');
  const K = {
    line: [(p) => (x) => p.a * x + p.b, (p) => (p.a ? co(p.a, 'x') + pl(p.b) : mi(p.b)), ['a', 'b']],
    square: [(p) => (x) => p.a * x * x + p.b, (p) => co(p.a, 'x²') + pl(p.b), ['a', 'b']],
    cube: [() => (x) => x ** 3, () => 'x³', []],
    abs: [(p) => (x) => Math.abs(x - p.h), (p) => `|x${pl(-p.h)}|`, ['h']],
    sign: [() => (x) => Math.sign(x), () => 'sgn x', []],
    floor: [() => (x) => Math.floor(x + 1e-9), () => '[x]', []],
    recip: [() => (x) => (Math.abs(x) < 1e-9 ? null : 1 / x), () => '1/x', []],
    root: [(p) => (x) => (x - p.h < -1e-9 ? null : Math.sqrt(Math.max(0, x - p.h))), (p) => (p.h ? `√(x${pl(-p.h)})` : '√x'), ['h']],
    const: [(p) => () => p.c, (p) => mi(p.c), ['c']],
  };
  const OPS = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b, '÷': (a, b) => (Math.abs(b) < 1e-9 ? null : a / b) };
  const badFn = (f) => (!f || !Object.prototype.hasOwnProperty.call(K, f.k) ? 'unknown function' : K[f.k][2].some((q) => !num(f[q])) ? `${f.k} needs ${K[f.k][2].join(', ')}` : '');
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = [], ok = { trace: ['fns'], combine: ['f', 'g', 'ops'] }[c.mode];
    if (!ok) return ['mode must be trace or combine'];
    Object.keys(c).forEach((k) => { if (!['mode', 'x', 'y', ...ok].includes(k)) e.push('unknown key: ' + k); });
    ['x', 'y'].forEach((k) => { const r = c[k]; if (!Array.isArray(r) || r.length !== 2 || !r.every(Number.isInteger) || r[1] - r[0] < 4 || r[1] - r[0] > 24 || r[0] > 0 || r[1] < 0) e.push(`${k}: [min, max] whole numbers round 0, 4 to 24 apart`); });
    if (c.mode === 'trace') { if (!Array.isArray(c.fns) || !c.fns.length || c.fns.length > 6) e.push('fns: 1 to 6'); else c.fns.forEach((f, i) => { const m = badFn(f); if (m) e.push(`fns ${i}: ${m}`); }); }
    else { ['f', 'g'].forEach((k) => { const m = badFn(c[k]); if (m) e.push(`${k}: ${m}`); }); if (!Array.isArray(c.ops) || !c.ops.length || c.ops.some((o) => !OPS[o])) e.push('ops: + − × ÷'); }
    return e;
  }
  const keys = (c) => { const n = (c.fns || c.ops || []).map((_, i) => i); return { targets: ['slider:x', 'draw', ...n.map((i) => 'fn:' + i)], events: ['moved', 'undefined', ...n.flatMap((i) => ['picked:' + i, 'drawn:' + i])] }; };
  const css = `
.fnp > * { flex: 0 0 auto; }
.fnp { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.fnp-row { display: flex; flex-wrap: wrap; gap: 8px; }
.fnp button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 12px; font: inherit; font-weight: 700; font-size: 16px; cursor: pointer; }
.fnp button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.fnp-box { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 6px; } .fnp-box svg { display: block; width: 100%; max-width: 520px; margin: 0 auto; }
.fnp input[type="range"] { width: 100%; height: 44px; margin: 0; accent-color: #E8702A; }
.fnp-v { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 700; font-size: 17px; min-height: 44px; } .fnp-v.no { background: #FBE6E3; color: #1C1B1A; } .fnp-v.ok { background: #E4F3EA; color: #1C1B1A; }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), ST = 0.25, n = Math.round((c.x[1] - c.x[0]) / ST), xs = Array.from({ length: n + 1 }, (_, i) => c.x[0] + i * ST);
    const S = { i: 0, j: 0, seen: new Set([0]) }; let dead = false;
    const F = c.mode === 'combine' ? K[c.f.k][0](c.f) : null, G = F && K[c.g.k][0](c.g);
    const fn = () => { if (!F) { const f = c.fns[S.i]; return K[f.k][0](f); } const o = OPS[c.ops[S.i]]; return (x) => { const a = F(x), b = G(x); return a === null || b === null ? null : o(a, b); }; };
    const H = 280, X = (x) => 14 + (x - c.x[0]) * 332 / (c.x[1] - c.x[0]), Y = (y) => H - 14 - (y - c.y[0]) * (H - 28) / (c.y[1] - c.y[0]);
    // a curve as line pieces; a piece ends at a hole or a jump
    function path(f, has) {
      const D = 5; let d = '', pen = false, last = null;
      for (let i = 0; i < n; i++) {
        if (!has(i) || !has(i + 1)) { pen = false; continue; }
        for (let k = 0; k <= D; k++) {
          const x = xs[i] + (ST * k) / D, y = f(k === D ? x - 1e-6 : x);
          if (y === null || Math.abs(y) > 1e4) { pen = false; last = null; continue; }
          const jump = last !== null && Math.abs(y - last) > (c.y[1] - c.y[0]) * 0.6 || (last !== null && step() && Math.abs(y - last) > 0.5);
          d += `${pen && !jump ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(Math.max(c.y[0] - 40, Math.min(c.y[1] + 40, y))).toFixed(1)}`; pen = true; last = y;
        }
      }
      return d;
    }
    const step = () => !F && ['floor', 'sign'].includes(c.fns[S.i].k);
    function svg() {
      const f = fn(), x = xs[S.j], y = f(x), sx = c.x[1] - c.x[0] > 12 ? 2 : 1, sy = c.y[1] - c.y[0] > 12 ? 2 : 1, g = [];
      for (let v = c.x[0]; v <= c.x[1]; v++) g.push(`<path d="M${X(v)} 8V${H - 8}" stroke="#EFE9DD"/>${v % sx || !v || Math.abs(v - x) < 0.3 ? '' : `<text x="${X(v)}" y="${Math.min(H - 2, Y(0) + 16)}" text-anchor="middle" font-size="13" font-weight="700" fill="#5B5546">${mi(v)}</text>`}`);
      for (let v = c.y[0]; v <= c.y[1]; v++) g.push(`<path d="M8 ${Y(v)}H352" stroke="#EFE9DD"/>${v % sy || !v ? '' : `<text x="${X(0) - 6}" y="${Y(v) + 5}" text-anchor="end" font-size="13" font-weight="700" fill="#5B5546">${mi(v)}</text>`}`);
      const inn = (v) => v !== null && v >= c.y[0] && v <= c.y[1], seg = (a, b, dx, col) => `<path d="M${X(x) + dx} ${Y(Math.max(c.y[0], Math.min(c.y[1], a)))}V${Y(Math.max(c.y[0], Math.min(c.y[1], b)))}" stroke="${col}" stroke-width="5"/>`;
      let extra = '';
      if (F) { const a = F(x), b = G(x); extra = `<path d="${path(F, () => true)}" fill="none" stroke="#0369A1" stroke-width="2.5"/><path d="${path(G, () => true)}" fill="none" stroke="#6D28D9" stroke-width="2.5"/>${a === null ? '' : seg(0, a, -5, '#0369A1')}${b === null ? '' : seg(0, b, 5, '#6D28D9')}`; }
      if (step()) for (let v = Math.ceil(c.x[0]); v <= c.x[1]; v++) { const jv = Math.round((v - c.x[0]) / ST), sg = c.fns[S.i].k === 'sign'; if ((sg && v) || !S.seen.has(jv)) continue; const lv = f(v - 0.01); extra += (inn(lv) && S.seen.has(jv - 1) ? `<circle cx="${X(v)}" cy="${Y(lv)}" r="5" fill="#FFFDF9" stroke="#C2410C" stroke-width="2.5"/>` : '') + (sg && S.seen.has(jv + 1) ? `<circle cx="${X(v)}" cy="${Y(1)}" r="5" fill="#FFFDF9" stroke="#C2410C" stroke-width="2.5"/>` : '') + (inn(f(v)) ? `<circle cx="${X(v)}" cy="${Y(f(v))}" r="5" fill="#C2410C"/>` : ''); }
      return `<svg viewBox="0 0 360 ${H}" role="img" aria-label="${t('Graph', 'आलेख')}"><defs><clipPath id="fnp-c"><rect x="8" y="8" width="344" height="${H - 16}"/></clipPath></defs>${g.join('')}<path d="M8 ${Y(0)}H352M${X(0)} 8V${H - 8}" stroke="#1C1B1A" stroke-width="2"/><g clip-path="url(#fnp-c)">${extra}<path d="${path(f, (i) => S.seen.has(i))}" fill="none" stroke="#C2410C" stroke-width="3.5" stroke-linejoin="round"/></g>
        ${y === null ? `<path d="M${X(x)} 8V${H - 8}" stroke="#B42318" stroke-width="3" stroke-dasharray="6 5"/>` : `<path d="M${X(x)} ${Y(0)}V${Y(Math.max(c.y[0], Math.min(c.y[1], y)))}" stroke="#E8702A" stroke-width="2" stroke-dasharray="4 4"/>${inn(y) ? `<circle cx="${X(x)}" cy="${Y(y)}" r="8" fill="#E8702A" stroke="#1C1B1A" stroke-width="2"/>` : ''}`}<path d="M${X(x)} ${Y(0)}l-6 8h12z" fill="#1C1B1A"/></svg>`;
    }
    const nm = (f) => esc(K[f.k][1](f));
    function value() {
      const x = xs[S.j], y = fn()(x), X1 = mi(x);
      const done = S.seen.size === n + 1;
      if (F) { const a = F(x), b = G(x), o = c.ops[S.i], z = (v) => (v === null ? t('not defined', 'परिभाषित नहीं') : v < 0 ? `(${mi(v)})` : mi(v)); return [`x = ${X1}: ${z(a)} ${o} ${z(b)} = ${y === null ? t('not defined', 'परिभाषित नहीं') : mi(y)}`, y === null ? 'no' : done ? 'ok' : '']; }
      return [y === null ? `f(${X1}): ${t('not defined, so this x is not in the domain.', 'परिभाषित नहीं, इसलिए यह x प्रांत में नहीं है।')}` : `f(${X1}) = ${mi(y)}`, y === null ? 'no' : done ? 'ok' : ''];
    }
    function paint() { root.querySelector('.fnp-box').innerHTML = svg(); const [h, k] = value(), v = root.querySelector('.fnp-v'); v.innerHTML = h; v.className = 'fnp-v ' + k; }
    function draw() {
      const list = c.fns ? c.fns.map((f) => 'f(x) = ' + nm(f)) : c.ops.map((o) => `f ${o} g`);
      root.innerHTML = `<div class="fnp">${list.length > 1 ? `<div class="fnp-row" role="group">${list.map((h, i) => `<button type="button" data-key="fn:${i}" aria-pressed="${i === S.i}">${h}</button>`).join('')}</div>` : `<p class="fnp-v">${list[0]}</p>`}
        ${F ? `<div class="fnp-row" style="font-weight:700"><span style="color:#0369A1">f(x) = ${nm(c.f)}</span><span style="color:#6D28D9">g(x) = ${nm(c.g)}</span></div>` : ''}<div class="fnp-box"></div>
        <label><b>x</b><input type="range" data-key="slider:x" min="0" max="${n}" step="1" value="${S.j}" aria-label="x"></label><p class="fnp-v" aria-live="polite"></p><div class="fnp-row"><button type="button" data-key="draw">${t('Draw the rest', 'बाक़ी खींच दो')}</button></div></div>`;
      root.querySelectorAll('.fnp-v').forEach((p, i, a) => { if (i < a.length - 1) p.classList.replace('fnp-v', 'fnp-name'); }); paint();
    }
    function mark(a, b, out) { const had = S.seen.size === n + 1; for (let i = Math.min(a, b); i <= Math.max(a, b); i++) S.seen.add(i); if (!had && S.seen.size === n + 1) { out.push('drawn:' + S.i); api.record('✓'); } }
    const input = (ev) => {
      const el = ev.target.closest('input[data-key]'); if (!el || dead) return;
      if (!api.allowed('slider:x')) { el.value = S.j; api.nudge('slider:x'); return; }
      const j = +el.value, out = ['moved']; mark(S.j, j, out); const f = fn(); for (let i = Math.min(S.j, j); i <= Math.max(S.j, j); i++) if (f(xs[i]) === null) { out.push('undefined'); break; }
      S.j = j; paint(); out.forEach((e) => api.emit(e));
    };
    const click = (ev) => {
      const b = ev.target.closest('button[data-key]'); if (!b || dead) return; const k = b.dataset.key, out = [];
      if (!api.allowed(k)) { api.nudge(k); return; }
      if (k === 'draw') { mark(0, n, out); paint(); } else { S.i = +k.slice(3); S.j = 0; S.seen = new Set([0]); out.push('picked:' + S.i); draw(); }
      out.forEach((e) => api.emit(e)); const f = [...root.querySelectorAll('button')].find((z) => z.dataset.key === k); if (f) f.focus({ preventScroll: true });
    };
    root.addEventListener('input', input); root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('input', input); root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'fnplot', css, validate, keys, mount, demo: { mode: 'trace', fns: [{ k: 'floor' }, { k: 'recip' }], x: [-4, 4], y: [-4, 4] },
    meta: {
      id: 'fnplot', colour: '#C2410C', tier: 'mid', name: t2('Function tracer', 'फलन का आलेख बनाओ'),
      about: t2('Drag x and make the graph appear; find jumps and holes; combine two functions height by height.', 'x को खिसकाओ और आलेख बनता देखो; छलाँग और छेद ढूँढो; दो फलनों की ऊँचाइयाँ जोड़ो, घटाओ, गुणा या भाग करो।'),
      subjects: 'maths 11–12 (real functions, domain and range, algebra of functions, limits)',
      config: "{ mode: 'trace', fns: [fn ×1–6], x: [min, max], y: [min, max] } | { mode: 'combine', f: fn, g: fn, ops: ['+','−','×','÷'], x, y }; fn: line {a,b}, square {a,b}, cube, abs {h}, sign, floor, recip, root {h}, const {c}",
      targets: ['slider:x', 'draw', 'fn:<n>'], events: ['moved', 'undefined', 'picked:<n>', 'drawn:<n>'],
      notes: 'The curve is drawn only between values of x that were visited; drawn:<n> fires when x has passed over the whole axis. undefined fires when x reaches a value outside the domain.',
    },
  });
})();
