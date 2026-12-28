// Template: Pair grid. Two sets drawn as a grid, A along the bottom and B up the side; every crossing is an ordered pair.
//   product:  tap every crossing to build A × B, swap to B × A, and count.
//   relation: tap only the pairs that obey a rule; the arrow diagram, domain and range grow from the pairs chosen.
//   function: choose pairs freely; the board says whether every member of A has exactly one image.
// Every verdict is worked out from the numbers. Config:
//   { mode: 'product', A, B } | { mode: 'relation', A, B, rules: [rule ×1–5] } | { mode: 'function', A, B, start?: [[a, b], …] }
//   A, B: 1–6 different whole numbers or short words. rule: { k: 'add', d } y = x + d | { k: 'times', m } y = mx |
//   { k: 'less' } x < y | { k: 'divides' } x divides y | { k: 'square' } y = x² | { k: 'root' } x = y² | { k: 'odd' } x − y is odd
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const mi = (n) => String(n).replace('-', '−');
  const isInt = Number.isInteger;
  const K = {
    add: [(r) => (x, y) => y === x + r.d, (r) => t2(`y = x ${r.d < 0 ? '−' : '+'} ${Math.abs(r.d)}`, `y = x ${r.d < 0 ? '−' : '+'} ${Math.abs(r.d)}`), (r) => isInt(r.d)],
    times: [(r) => (x, y) => y === r.m * x, (r) => t2(`y = ${mi(r.m)}x`, `y = ${mi(r.m)}x`), (r) => isInt(r.m)],
    less: [() => (x, y) => x < y, () => t2('x < y', 'x < y')],
    divides: [() => (x, y) => x !== 0 && y % x === 0, () => t2('x divides y exactly', 'x से y पूरा कटता है')],
    square: [() => (x, y) => y === x * x, () => t2('y = x²', 'y = x²')],
    root: [() => (x, y) => x === y * y, () => t2('x = y²', 'x = y²')],
    odd: [() => (x, y) => Math.abs(x - y) % 2 === 1, () => t2('x − y is odd', 'x − y विषम है')],
  };
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = [], ok = { product: [], relation: ['rules'], function: ['start'] }[c.mode];
    if (!ok) return ['mode must be product, relation or function'];
    Object.keys(c).forEach((k) => { if (!['mode', 'A', 'B', ...ok].includes(k)) e.push('unknown key: ' + k); });
    ['A', 'B'].forEach((k) => { const s = c[k]; if (!Array.isArray(s) || !s.length || s.length > 6 || new Set(s).size !== s.length || s.some((x) => !(isInt(x) || (typeof x === 'string' && x.length && x.length < 7)))) e.push(`${k}: 1 to 6 different whole numbers or short words`); });
    if (e.length) return e;
    if (c.mode === 'relation') {
      if ([...c.A, ...c.B].some((x) => !isInt(x))) return ['a relation needs whole numbers'];
      if (!Array.isArray(c.rules) || !c.rules.length || c.rules.length > 5) return ['rules: 1 to 5'];
      c.rules.forEach((r, i) => { const q = r && K[r.k]; if (!q || (q[2] && !q[2](r))) e.push(`rule ${i} is not known`); else if (!c.A.some((x) => c.B.some((y) => q[0](r)(x, y)))) e.push(`rule ${i} has no pair here`); });
    }
    if (c.start && !(Array.isArray(c.start) && c.start.every((p) => Array.isArray(p) && c.A.includes(p[0]) && c.B.includes(p[1])))) e.push('start: pairs [a, b] from A and B');
    return e;
  }
  const keys = (c) => ({ product: { targets: ['cell:*', 'swap', 'clear'], events: ['added', 'removed', 'all', 'swapped'] }, relation: { targets: ['cell:*', 'clear', ...(c.rules || []).map((_, i) => 'rule:' + i)], events: ['added', 'removed', 'refused', ...(c.rules || []).flatMap((_, i) => ['picked:' + i, 'done:' + i])] }, function: { targets: ['cell:*', 'clear'], events: ['added', 'removed', 'function', 'broken:two', 'broken:none'] } }[c.mode]);
  const css = `
.pgd > * { flex: 0 0 auto; }
.pgd { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.pgd-row { display: flex; flex-wrap: wrap; gap: 8px; }
.pgd button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 14px; font: inherit; font-weight: 700; font-size: 16px; cursor: pointer; }
.pgd button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.pgd-box { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 6px; } .pgd-box svg { display: block; width: 100%; max-width: 480px; margin: 0 auto; } .pgd-box [role="button"] { cursor: pointer; } .pgd-box [role="button"]:focus-visible circle { stroke: #1C1B1A; stroke-width: 3; }
.pgd-arrow { animation: pgd-in .5s ease-out; } @keyframes pgd-in { from { opacity: 0; } } @media (prefers-reduced-motion: reduce) { .pgd-arrow { animation: none; } }
.pgd-h { margin: 0; font-weight: 700; font-size: 18px; text-align: center; } .pgd-set { margin: 0; font-weight: 700; font-size: 16px; overflow-wrap: anywhere; }
.pgd-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; } .pgd-note.ok { background: #E4F3EA; color: #1C1B1A; } .pgd-note.no { background: #FBE6E3; color: #1C1B1A; }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), S = { i: 0, on: new Set(), swap: false, msg: null }; let dead = false;
    const id = (x, y) => c.A.indexOf(x) + '-' + c.B.indexOf(y);
    if (c.start) c.start.forEach(([a, b]) => S.on.add(id(a, b)));
    const pairs = () => c.A.flatMap((x, i) => c.B.flatMap((y, j) => (S.on.has(i + '-' + j) ? [[x, y]] : [])));
    const rule = () => K[c.rules[S.i].k][0](c.rules[S.i]);
    const goal = () => c.A.flatMap((x, i) => c.B.flatMap((y, j) => (c.mode === 'product' || rule()(x, y) ? [i + '-' + j] : [])));
    const full = () => { const g = goal(); return g.length === S.on.size && g.every((k) => S.on.has(k)); };
    const st = (s) => (s.length ? `{${s.map((v) => esc(mi(v))).join(', ')}}` : 'φ');
    const counts = () => c.A.map((_, i) => c.B.filter((_, j) => S.on.has(i + '-' + j)).length);
    function grid() {
      const [P, Q] = S.swap ? [c.B, c.A] : [c.A, c.B], w = 46, x0 = 62, y0 = 26 + Q.length * w, two = c.mode === 'function' ? counts() : null;
      const X = (i) => x0 + 26 + i * w, Y = (j) => y0 - 24 - j * w;
      return `<svg viewBox="0 0 360 ${y0 + 46}" role="group" aria-label="${t('Grid of ordered pairs', 'क्रमित युग्मों का जाल')}">
        ${P.map((v, i) => `${two && two[i] > 1 ? `<rect x="${X(i) - 21}" y="8" width="42" height="${y0 - 10}" rx="10" fill="#FBE6E3"/>` : ''}<path d="M${X(i)} 14V${y0}" stroke="#D9D2C5" stroke-width="1.5"/><text x="${X(i)}" y="${y0 + 22}" text-anchor="middle" font-size="16" font-weight="800" fill="#0369A1">${esc(mi(v))}</text>`).join('')}
        ${Q.map((v, j) => `<path d="M${x0} ${Y(j)}H${X(P.length - 1) + 22}" stroke="#D9D2C5" stroke-width="1.5"/><text x="${x0 - 10}" y="${Y(j) + 6}" text-anchor="end" font-size="16" font-weight="800" fill="#C2410C">${esc(mi(v))}</text>`).join('')}
        <path d="M${x0} 10V${y0}H${X(P.length - 1) + 26}" fill="none" stroke="#1C1B1A" stroke-width="2"/><text x="${X(P.length - 1) + 34}" y="${y0 + 6}" font-size="17" font-weight="800" fill="#0369A1">${S.swap ? 'B' : 'A'}</text><text x="${x0 - 26}" y="16" font-size="17" font-weight="800" fill="#C2410C">${S.swap ? 'A' : 'B'}</text>
        ${P.map((p, i) => Q.map((q, j) => { const k = S.swap ? j + '-' + i : i + '-' + j, on = S.on.has(k); return `<g role="button" tabindex="0" data-key="cell:${k}" aria-pressed="${on}" aria-label="(${esc(mi(p))}, ${esc(mi(q))})"><rect x="${X(i) - 23}" y="${Y(j) - 23}" width="46" height="46" fill="transparent"/><circle cx="${X(i)}" cy="${Y(j)}" r="${on ? 12 : 7}" fill="${on ? '#E8702A' : '#FFFDF9'}" stroke="${on ? '#C2410C' : '#8A8172'}" stroke-width="2"/></g>`; }).join('')).join('')}
        ${two ? two.map((n, i) => `<text x="${X(i)}" y="${y0 + 42}" text-anchor="middle" font-size="14" font-weight="800" fill="${n === 1 ? '#0F766E' : '#B42318'}">${n === 1 ? '1 ✓' : n}</text>`).join('') : ''}</svg>`;
    }
    function arrows() {
      const n = Math.max(c.A.length, c.B.length), h = n * 32 + 24, Y = (i, m) => 12 + (h - 24) * (i + 0.5) / m, by = Object.fromEntries([['A', 92, '#0369A1', '#E3EEF9'], ['B', 268, '#C2410C', '#FBF1D3']].map((q) => [q[0], q]));
      const el = ([L, x, s, f]) => `<ellipse cx="${x}" cy="${h / 2}" rx="46" ry="${h / 2 - 3}" fill="${f}" stroke="${s}" stroke-width="2"/><text x="${x + (L === 'A' ? -66 : 66)}" y="${h / 2 + 6}" text-anchor="middle" font-size="17" font-weight="800" fill="${s}">${L}</text>` + c[L].map((v, i) => `<text x="${x + (L === 'A' ? -12 : 12)}" y="${Y(i, c[L].length) + 5}" text-anchor="middle" font-size="16" font-weight="800" fill="#1C1B1A">${esc(mi(v))}</text>`).join('');
      return `<svg viewBox="0 0 360 ${h}" role="img" aria-label="${t('Arrow diagram', 'तीर आरेख')}"><defs><marker id="pgd-m" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1C1B1A"/></marker></defs>${el(by.A)}${el(by.B)}${pairs().map(([x, y]) => `<path class="pgd-arrow" d="M100 ${Y(c.A.indexOf(x), c.A.length)}L258 ${Y(c.B.indexOf(y), c.B.length)}" stroke="#1C1B1A" stroke-width="2" marker-end="url(#pgd-m)"/>`).join('')}</svg>`;
    }
    function draw() {
      const p = pairs(), f = c.mode === 'function' && counts(), isF = f && f.every((n) => n === 1), done = c.mode !== 'function' && full(), un = (s) => [...new Set(s)];
      const list = p.length ? `{${p.map(([x, y]) => (S.swap ? `(${esc(mi(y))}, ${esc(mi(x))})` : `(${esc(mi(x))}, ${esc(mi(y))})`)).join(', ')}}` : 'φ';
      const dom = c.A.filter((x) => p.some((q) => q[0] === x)), ran = c.B.filter((y) => p.some((q) => q[1] === y));
      const note = c.mode === 'function' ? (isF ? [t('A function: every member of A has exactly one image.', 'यह फलन है: A के हर अवयव का ठीक एक प्रतिबिंब है।'), 'ok'] : f.some((n) => n > 1) ? [`${c.A.filter((_, i) => f[i] > 1).map((v) => esc(mi(v))).join(', ')}: ${t('more than one image, so this is not a function.', 'एक से ज़्यादा प्रतिबिंब, इसलिए यह फलन नहीं है।')}`, 'no'] : [`${c.A.filter((_, i) => !f[i]).map((v) => esc(mi(v))).join(', ')}: ${t('no image yet, so this is not a function from A to B.', 'अभी कोई प्रतिबिंब नहीं, इसलिए यह A से B में फलन नहीं है।')}`, '']) : done ? [c.mode === 'product' ? `n(${S.swap ? 'B × A' : 'A × B'}) = ${S.swap ? c.B.length : c.A.length} × ${S.swap ? c.A.length : c.B.length} = ${p.length}` : t('Every pair that obeys the rule is here.', 'नियम मानने वाला हर युग्म आ गया।'), 'ok'] : S.msg || [c.mode === 'product' ? `${p.length} / ${c.A.length * c.B.length}` : t('Tap a crossing. Read x along A and y up B.', 'किसी मेल वाली जगह पर टैप करो। x को A पर और y को B पर पढ़ो।'), ''];
      root.innerHTML = `<div class="pgd">${c.mode === 'relation' && c.rules.length > 1 ? `<div class="pgd-row" role="group">${c.rules.map((r, i) => `<button type="button" data-key="rule:${i}" aria-pressed="${i === S.i}">${t('Rule', 'नियम')} ${i + 1}</button>`).join('')}</div>` : ''}
        ${c.mode === 'relation' ? `<p class="pgd-h">R = {(x, y) : ${esc(api.t(K[c.rules[S.i].k][1](c.rules[S.i])))}}</p>` : ''}
        <div class="pgd-box" data-key="cell:*">${grid()}</div>
        ${c.mode === 'product' ? '' : `<div class="pgd-box">${arrows()}</div>`}
        <p class="pgd-set">${c.mode === 'product' ? (S.swap ? 'B × A' : 'A × B') : c.mode === 'function' ? 'f' : 'R'} = ${list}</p>
        ${c.mode === 'product' ? '' : `<p class="pgd-set">${t('Domain', 'प्रांत')} = ${st(dom)}<br>${t('Range', 'परिसर')} = ${st(ran)}<br>${t('Codomain', 'सहप्रांत')} = ${st(c.B)}</p>`}
        <p class="pgd-note ${note[1]}" aria-live="polite">${note[0]}</p>
        <div class="pgd-row">${c.mode === 'product' ? `<button type="button" data-key="swap" aria-pressed="${S.swap}">${S.swap ? t('Show A × B', 'A × B दिखाओ') : t('Swap to B × A', 'B × A में बदलो')}</button>` : ''}<button type="button" data-key="clear">${t('Clear', 'साफ़ करो')}</button></div></div>`;
    }
    function act(k) {
      const [a, v] = [k.slice(0, k.indexOf(':') < 0 ? undefined : k.indexOf(':')), k.slice(k.indexOf(':') + 1)], out = [];
      if (a === 'rule') { S.i = +v; S.on.clear(); S.msg = null; out.push('picked:' + v); }
      else if (a === 'swap') { S.swap = !S.swap; out.push('swapped'); }
      else if (a === 'clear') { S.on.clear(); S.msg = null; }
      else if (a === 'cell') {
        const [i, j] = v.split('-').map(Number), x = c.A[i], y = c.B[j], had = S.on.has(v); S.msg = null;
        if (had) { S.on.delete(v); out.push('removed'); }
        else if (c.mode === 'relation' && !rule()(x, y)) { S.msg = [`(${esc(mi(x))}, ${esc(mi(y))}): ${t('does not obey the rule.', 'नियम नहीं मानता।')}`, 'no']; out.push('refused'); }
        else { S.on.add(v); out.push('added'); }
        if (c.mode === 'function') { const f = counts(); if (f.every((n) => n === 1)) { out.push('function'); api.record(pairs().map((p) => `(${p.join(', ')})`).join(' ')); } else if (f.some((n) => n > 1)) out.push('broken:two'); else if (had) out.push('broken:none'); }
        else if (!had && full()) { out.push(c.mode === 'product' ? 'all' : 'done:' + S.i); api.celebrate(); api.record(`${S.on.size} ✓`); }
      } else return;
      draw(); out.forEach((e) => api.emit(e));
      const f = [...root.querySelectorAll('[data-key]')].find((z) => z.dataset.key === k); if (f && f.focus) f.focus({ preventScroll: true });
    }
    const go = (ev) => {
      const b = ev.target.closest('button[data-key], [role="button"][data-key]'); if (!b || dead) return;
      if (ev.type === 'keydown') { if (b.tagName === 'BUTTON' || (ev.key !== 'Enter' && ev.key !== ' ')) return; ev.preventDefault(); }
      if (!api.allowed(b.dataset.key)) { api.nudge(b.dataset.key); return; } act(b.dataset.key);
    };
    root.addEventListener('click', go); root.addEventListener('keydown', go); draw();
    return { destroy() { dead = true; root.removeEventListener('click', go); root.removeEventListener('keydown', go); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'pairgrid', css, validate, keys, mount, demo: { mode: 'relation', A: [1, 2, 3, 4], B: [1, 2, 3, 4, 5], rules: [{ k: 'add', d: 1 }, { k: 'divides' }] },
    meta: {
      id: 'pairgrid', colour: '#C2410C', tier: 'mid', name: t2('Pair grid', 'युग्मों का जाल'),
      about: t2('Build A × B point by point, pick the pairs of a relation, and test when a relation is a function.', 'A × B एक-एक बिंदु से बनाओ, संबंध के युग्म चुनो, और देखो कि संबंध कब फलन होता है।'),
      subjects: 'maths 11–12 (Cartesian product, relations, functions, sample spaces of two trials)',
      config: "{ mode: 'product', A, B } | { mode: 'relation', A, B, rules: [{ k: 'add', d } | { k: 'times', m } | { k: 'less' | 'divides' | 'square' | 'root' | 'odd' } ×1–5] } | { mode: 'function', A, B, start?: [[a, b]] }; A and B: 1–6 whole numbers or short words",
      targets: ['cell:*', 'rule:<n>', 'swap', 'clear'], events: ['added', 'removed', 'refused', 'picked:<n>', 'done:<n>', 'all', 'swapped', 'function', 'broken:two', 'broken:none'],
      notes: 'cell:<i>-<j> counts positions in A and B from 0. In function mode the board counts the images under each member of A.',
    },
  });
})();
