// Template: Factor chain. Change a unit by multiplying with factors that equal 1; matching units cancel.
//   The child picks a fact (1 in = 2.54 cm), chooses which way up it goes, and sees which units are left. Powers are
//   counted exactly, so cm³ needs three cm to cancel. The value is always start × factors: nothing is looked up.
//   Config: { problems: [1-8 ids of PROB] }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  // a fact: top amount, unit, power = bottom amount, unit, power
  const FACT = {
    incm: [2.54, 'cm', 1, 1, 'in', 1], mcm: [100, 'cm', 1, 1, 'm', 1], lcm: [1000, 'cm', 3, 1, 'L', 1], kgg: [1000, 'g', 1, 1, 'kg', 1],
    dayh: [24, 'h', 1, 1, 'day', 1], hmin: [60, 'min', 1, 1, 'h', 1], mins: [60, 's', 1, 1, 'min', 1], kmm: [1000, 'm', 1, 1, 'km', 1],
    ch4: [16, 'g CH₄', 1, 1, 'mol CH₄', 1], ch4co2: [1, 'mol CO₂', 1, 1, 'mol CH₄', 1], co2: [44, 'g CO₂', 1, 1, 'mol CO₂', 1], ch4h2o: [2, 'mol H₂O', 1, 1, 'mol CH₄', 1], h2o: [18, 'g H₂O', 1, 1, 'mol H₂O', 1],
    mno2: [87, 'g MnO₂', 1, 1, 'mol MnO₂', 1], hclmno2: [4, 'mol HCl', 1, 1, 'mol MnO₂', 1], hcl: [36.5, 'g HCl', 1, 1, 'mol HCl', 1],
  };
  const PROB = {
    inch: { v: 3, u: { in: 1 }, to: { cm: 1 }, f: ['incm', 'mcm'], n: t2('3 inches in cm', '3 इंच को cm में') },
    days: { v: 2, u: { day: 1 }, to: { s: 1 }, f: ['dayh', 'hmin', 'mins'], n: t2('2 days in seconds', '2 दिन को सेकंड में') },
    milk: { v: 2, u: { L: 1 }, to: { m: 3 }, f: ['lcm', 'mcm'], n: t2('2 L of milk in m³', '2 L दूध को m³ में') },
    density: { v: 1, u: { g: 1, cm: -3 }, to: { kg: 1, m: -3 }, f: ['kgg', 'mcm'], n: t2('Density of water in kg m⁻³', 'पानी का घनत्व kg m⁻³ में') },
    speed: { v: 18, u: { km: 1, h: -1 }, to: { m: 1, s: -1 }, f: ['kmm', 'hmin', 'mins'], n: t2('18 km/h in m/s', '18 km/h को m/s में') },
    methaneco2: { v: 8, u: { 'g CH₄': 1 }, to: { 'g CO₂': 1 }, f: ['ch4', 'ch4co2', 'co2'], n: t2('CO₂ from 8 g of CH₄', '8 g CH₄ से CO₂') },
    methanewater: { v: 16, u: { 'g CH₄': 1 }, to: { 'g H₂O': 1 }, f: ['ch4', 'ch4h2o', 'h2o'], n: t2('Water from 16 g of CH₄', '16 g CH₄ से पानी') },
    chlorine: { v: 5, u: { 'g MnO₂': 1 }, to: { 'g HCl': 1 }, f: ['mno2', 'hclmno2', 'hcl'], n: t2('HCl for 5 g of MnO₂', '5 g MnO₂ के लिए HCl') },
  };
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', sup = (n) => String(n).replace('-', '⁻').replace(/\d/g, (d) => SUP[d]);
  const num = (v) => { if (v === 0) return '0'; const a = Math.abs(v); if (a >= 1e-3 && a < 1e7) return String(+v.toPrecision(6)); const [m, e] = v.toExponential(5).split('e'); return +m + ' × 10' + sup(+e); };
  const uni = (u, p) => u + (p === 1 ? '' : sup(p));
  const left = (map) => Object.entries(map).filter((x) => x[1]).sort((a, b) => b[1] - a[1]).map(([u, p]) => uni(u, p)).join(' ') || '1';
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = Object.keys(c).filter((k) => k !== 'problems').map((k) => 'unknown key: ' + k);
    if (!Array.isArray(c.problems) || !c.problems.length || c.problems.length > 8) e.push('problems: 1 to 8 ids');
    else c.problems.forEach((p) => { if (!has(PROB, p)) e.push(`problems: "${p}" is not one of ${Object.keys(PROB).join(', ')}`); });
    return e;
  }
  const keys = (c) => ({ targets: ['problem:*', 'use:*', ...[...new Set(c.problems.flatMap((p) => PROB[p].f))].flatMap((f) => [`use:${f}:up`, `use:${f}:down`]), 'use:undo'], events: ['added', 'removed', ...c.problems.flatMap((p) => ['picked:' + p, 'solved:' + p])] });
  const css = `
.fchn > * { flex: 0 0 auto; }
.fchn { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.fchn-row { display: flex; flex-wrap: wrap; gap: 8px; }
.fchn button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 6px 12px; font: inherit; font-weight: 700; cursor: pointer; }
.fchn button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.fchn-pad { background: #FFFDF9; color: #1C1B1A; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 16px 8px; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: center; font-weight: 800; font-size: 18px; }
.fchn-f { display: inline-grid; text-align: center; } .fchn-f > span:first-child { border-bottom: 2.5px solid currentColor; padding: 0 4px 3px; } .fchn-f > span:last-child { padding: 3px 4px 0; }
.fchn-pad .fchn-f { background: #FBF1D3; border-radius: 10px; padding: 6px; animation: fchn-in .25s ease-out; }
.fchn .cut { color: #B42318; text-decoration: line-through; text-decoration-thickness: 3px; } .fchn .part { color: #C2410C; }
@keyframes fchn-in { from { transform: translateY(-10px); opacity: .2; } }
.fchn-card { border: 1.5px solid var(--line); border-radius: 16px; padding: 10px; background: var(--surface); flex: 1 1 150px; } .fchn-card p { margin: 0 0 8px; font-weight: 700; text-align: center; } .fchn-card div { display: flex; gap: 8px; justify-content: center; } .fchn-card button { flex: 1; }
.fchn-res { text-align: center; font-size: 24px; font-weight: 800; margin: 0; }
.fchn-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; } .fchn-note.ok { background: #E4F3EA; color: #1C1B1A; }
@media (prefers-reduced-motion: reduce) { .fchn * { animation: none !important; transition: none !important; } }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi }));
    const S = { p: c.problems[0], ch: [] }; let dead = false;
    const parts = (f, up) => { const x = FACT[f], a = [x[0], x[1], x[2]], b = [x[3], x[4], x[5]]; return up ? [a, b] : [b, a]; };
    function sum() {
      const P = PROB[S.p], m = { ...P.u }; let v = P.v; const pos = {}, neg = {};
      Object.entries(P.u).forEach(([u, p]) => { (p > 0 ? pos : neg)[u] = Math.abs(p); });
      S.ch.forEach(([f, up]) => { const [n, d] = parts(f, up); v = v * n[0] / d[0]; m[n[1]] = (m[n[1]] || 0) + n[2]; m[d[1]] = (m[d[1]] || 0) - d[2]; pos[n[1]] = (pos[n[1]] || 0) + n[2]; neg[d[1]] = (neg[d[1]] || 0) + d[2]; });
      const done = [...new Set([...Object.keys(m), ...Object.keys(P.to)])].every((u) => (m[u] || 0) === (P.to[u] || 0));
      return { v, m, pos, neg, done };
    }
    const look = (r, u) => (!r.pos[u] || !r.neg[u] ? '' : r.m[u] ? 'part' : 'cut');
    const bit = (r, n) => `${num(n[0])} <span class="${r ? look(r, n[1]) : ''}">${esc(uni(n[1], n[2]))}</span>`;
    const frac = (r, n, d) => `<span class="fchn-f"><span>${bit(r, n)}</span><span>${bit(r, d)}</span></span>`;
    function draw() {
      const P = PROB[S.p], r = sum(), top = Object.entries(P.u).filter((x) => x[1] > 0), bot = Object.entries(P.u).filter((x) => x[1] < 0);
      const us = (l) => l.map(([u, p]) => `<span class="${look(r, u)}">${esc(uni(u, Math.abs(p)))}</span>`).join(' ');
      root.innerHTML = `<div class="fchn"><div class="fchn-row" role="group" aria-label="${t('Problems', 'सवाल')}">${c.problems.map((p) => `<button type="button" data-key="problem:${p}" aria-pressed="${p === S.p}">${esc(api.t(PROB[p].n))}</button>`).join('')}</div>
        <div class="fchn-pad"><span class="fchn-f" style="background:#E3EEF9">${bot.length ? `<span>${P.v} ${us(top)}</span><span>${us(bot)}</span>` : `<span style="border:0">${P.v} ${us(top)}</span>`}</span>${S.ch.map(([f, up]) => '<span>×</span>' + frac(r, ...parts(f, up))).join('')}</div>
        <p class="fchn-res">= ${num(r.v)} ${esc(left(r.m))}</p>
        <div class="fchn-row">${P.f.map((f) => { const x = FACT[f]; return `<div class="fchn-card"><p>${num(x[3])} ${esc(uni(x[4], x[5]))} = ${num(x[0])} ${esc(uni(x[1], x[2]))}</p><div>${[1, 0].map((up) => `<button type="button" data-key="use:${f}:${up ? 'up' : 'down'}" aria-label="${esc(parts(f, up).map((n) => num(n[0]) + ' ' + uni(n[1], n[2])).join(' ÷ '))}">${frac(null, ...parts(f, up))}</button>`).join('')}</div></div>`; }).join('')}</div>
        <div class="fchn-row"><button type="button" data-key="use:undo">${t('Undo last factor', 'पिछला गुणक हटाओ')}</button></div>
        <p class="fchn-note ${r.done ? 'ok' : ''}" aria-live="polite">${r.done ? t('Only the unit you need is left, so the number is the answer.', 'सिर्फ़ वही मात्रक बचा जो चाहिए था, इसलिए संख्या ही जवाब है।') : t('Units left:', 'बचे मात्रक:') + ' ' + esc(left(r.m)) + '. ' + t('Units needed:', 'चाहिए:') + ' ' + esc(left(P.to)) + '.'}</p></div>`;
    }
    function act(k) {
      const out = [], [a, f, d] = k.split(':'), was = sum().done;
      if (a === 'problem') { S.p = f; S.ch = []; out.push('picked:' + f); }
      else if (f === 'undo') { if (!S.ch.length) return; S.ch.pop(); out.push('removed'); }
      else { if (S.ch.length >= 6) { api.toast(api.t(t2('Six factors are enough. Undo one first.', 'छह गुणक काफ़ी हैं। पहले एक हटाओ।'))); return; } S.ch.push([f, d === 'up']); out.push('added'); if (sum().done && !was) { out.push('solved:' + S.p); api.record(`${PROB[S.p].v} ${left(PROB[S.p].u)} = ${num(sum().v)} ${left(PROB[S.p].to)}`); } }
      draw(); out.forEach((e) => api.emit(e));
      const b = [...root.querySelectorAll('button')].find((x) => x.dataset.key === k); if (b) b.focus({ preventScroll: true });
    }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead) return; if (!api.allowed(b.dataset.key)) { api.nudge(b.dataset.key); return; } act(b.dataset.key); };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'factorchain', css, validate, keys, mount, demo: { problems: ['milk', 'inch', 'days', 'density'] },
    meta: {
      id: 'factorchain', colour: '#C2410C', tier: 'medium', name: t2('Factor chain', 'गुणक की चेन'),
      about: t2('Change units, or grams of one substance into grams of another, by multiplying with factors equal to 1.', '1 के बराबर वाले गुणकों से गुणा करके मात्रक बदलो, या एक पदार्थ के ग्राम से दूसरे के ग्राम निकालो।'),
      subjects: 'chemistry 9–12 (units, stoichiometry), physics 9–12, maths 6–9 (units)',
      config: '{ problems: [id ×1–8] }. Ids: ' + Object.keys(PROB).join(', '),
      targets: ['problem:<id>', 'use:<fact>:<up|down>', 'use:*', 'use:undo'], events: ['added', 'removed', 'picked:<id>', 'solved:<id>'],
      notes: 'Units cancel by exact powers. use:* allows every factor and Undo in one guided step.',
    },
  });
})();
