// Template: Dimension bench. Three jobs on one bench, all worked out from the powers of the base quantities.
//   build:  put kg, m, s (or M, L, T) above and below a line until they make the unit or dimensions of a quantity.
//   check:  weigh every term of an equation; unequal terms prove it wrong, equal terms only let it pass.
//   derive: change the powers in a product until its dimensions match; the pure number in front stays unknown.
// The powers are compared exactly (in halves). Nothing is drawn as true that the powers do not give. Config:
//   { mode: 'build', view: 'units'|'dimensions', quantities: [1-8 ids of QTY] }
//   { mode: 'check', equations: [1-8 ids of EQS] }
//   { mode: 'derive', system: an id of SYS }
(function () {
  const { esc } = window.NCA_LIB;
  const B = ['M', 'L', 'T', 'A', 'K'];
  const UNIT = { M: 'kg', L: 'm', T: 's', A: 'A', K: 'K' };
  const t2 = (en, hi) => ({ en, hi });
  // d: powers of M, L, T, A, K. how: where the quantity comes from.
  const QTY = {
    area: { d: [0, 2, 0], n: t2('Area', 'क्षेत्रफल'), how: t2('length × breadth', 'लंबाई × चौड़ाई') },
    volume: { d: [0, 3, 0], n: t2('Volume', 'आयतन'), how: t2('length × breadth × height', 'लंबाई × चौड़ाई × ऊँचाई') },
    speed: { d: [0, 1, -1], n: t2('Speed', 'चाल'), how: t2('distance ÷ time', 'दूरी ÷ समय') },
    acceleration: { d: [0, 1, -2], n: t2('Acceleration', 'त्वरण'), how: t2('change in velocity ÷ time', 'वेग में बदलाव ÷ समय') },
    density: { d: [1, -3, 0], n: t2('Density', 'घनत्व'), how: t2('mass ÷ volume', 'द्रव्यमान ÷ आयतन') },
    momentum: { d: [1, 1, -1], n: t2('Momentum', 'संवेग'), how: t2('mass × velocity', 'द्रव्यमान × वेग') },
    force: { d: [1, 1, -2], n: t2('Force', 'बल'), how: t2('mass × acceleration', 'द्रव्यमान × त्वरण'), si: 'N' },
    pressure: { d: [1, -1, -2], n: t2('Pressure', 'दाब'), how: t2('force ÷ area', 'बल ÷ क्षेत्रफल'), si: 'Pa' },
    work: { d: [1, 2, -2], n: t2('Work or energy', 'कार्य या ऊर्जा'), how: t2('force × distance', 'बल × दूरी'), si: 'J' },
    power: { d: [1, 2, -3], n: t2('Power', 'शक्ति'), how: t2('work ÷ time', 'कार्य ÷ समय'), si: 'W' },
    frequency: { d: [0, 0, -1], n: t2('Frequency', 'आवृत्ति'), how: t2('1 ÷ time period', '1 ÷ आवर्तकाल'), si: 'Hz' },
    gravitation: { d: [-1, 3, -2], n: t2('Constant G', 'नियतांक G'), how: t2('force × distance² ÷ mass²', 'बल × दूरी² ÷ द्रव्यमान²') },
    surfacetension: { d: [1, 0, -2], n: t2('Surface tension', 'पृष्ठ तनाव'), how: t2('force ÷ length', 'बल ÷ लंबाई') },
    viscosity: { d: [1, -1, -1], n: t2('Viscosity', 'श्यानता'), how: t2('stress ÷ velocity gradient', 'प्रतिबल ÷ वेग प्रवणता') },
    charge: { d: [0, 0, 1, 1], n: t2('Electric charge', 'विद्युत आवेश'), how: t2('current × time', 'धारा × समय'), si: 'C' },
    specificheat: { d: [0, 2, -2, 0, -1], n: t2('Specific heat capacity', 'विशिष्ट ऊष्मा धारिता'), how: t2('energy ÷ (mass × temperature change)', 'ऊर्जा ÷ (द्रव्यमान × ताप में बदलाव)') },
  };
  // terms: [label, powers, working]. The first term is the left side. sign: what joins a term to the one before it.
  const EQS = {
    motion: { s: ['', '=', '+', '+'], terms: [['x', [0, 1, 0], '[L]'], ['x₀', [0, 1, 0], '[L]'], ['v₀t', [0, 1, 0], '[L T⁻¹] × [T]'], ['½at²', [0, 1, 0], '[L T⁻²] × [T²]']], true: true },
    motionslip: { s: ['', '=', '+', '+'], terms: [['x', [0, 1, 0], '[L]'], ['x₀', [0, 1, 0], '[L]'], ['v₀t', [0, 1, 0], '[L T⁻¹] × [T]'], ['½at', [0, 1, -1], '[L T⁻²] × [T]']] },
    energy: { s: ['', '='], terms: [['½mv²', [1, 2, -2], '[M] × [L T⁻¹]²'], ['mgh', [1, 2, -2], '[M] × [L T⁻²] × [L]']], true: true },
    vsquared: { s: ['', '=', '+'], terms: [['v²', [0, 2, -2], '[L T⁻¹]²'], ['u²', [0, 2, -2], '[L T⁻¹]²'], ['2as', [0, 2, -2], '[L T⁻²] × [L]']], true: true },
    kcube: { s: ['', '='], terms: [['K', [1, 2, -2], '[M L² T⁻²]'], ['m²v³', [2, 3, -3], '[M]² × [L T⁻¹]³']] },
    kma: { s: ['', '='], terms: [['K', [1, 2, -2], '[M L² T⁻²]'], ['ma', [1, 1, -2], '[M] × [L T⁻²]']] },
    khalf: { s: ['', '='], terms: [['K', [1, 2, -2], '[M L² T⁻²]'], ['½mv²', [1, 2, -2], '[M] × [L T⁻¹]²']], true: true },
    ksixteen: { s: ['', '='], terms: [['K', [1, 2, -2], '[M L² T⁻²]'], ['(3/16)mv²', [1, 2, -2], '[M] × [L T⁻¹]²']] },
    kmixed: { s: ['', '=', '+'], terms: [['K', [1, 2, -2], '[M L² T⁻²]'], ['½mv²', [1, 2, -2], '[M] × [L T⁻¹]²'], ['ma', [1, 1, -2], '[M] × [L T⁻²]']] },
    pendulumslip: { s: ['', '='], terms: [['T', [0, 0, 1], '[T]'], ['2π√(g/l)', [0, 0, -1], '√([L T⁻²] ÷ [L])']] },
  };
  const SYS = {
    pendulum: { lhs: ['T', [0, 0, 1]], n: t2('Time period of a pendulum', 'लोलक का आवर्तकाल'), v: [['l', [0, 1, 0], t2('length', 'लंबाई')], ['g', [0, 1, -2], t2('gravity', 'गुरुत्वीय त्वरण')], ['m', [1, 0, 0], t2('mass of bob', 'गोलक का द्रव्यमान')]], sol: [1, -1, 0], out: 'T = k √(l/g)' },
    centripetal: { lhs: ['F', [1, 1, -2]], n: t2('Force in a circle', 'वृत्त में घुमाने वाला बल'), v: [['m', [1, 0, 0], t2('mass', 'द्रव्यमान')], ['v', [0, 1, -1], t2('speed', 'चाल')], ['r', [0, 1, 0], t2('radius', 'त्रिज्या')]], sol: [2, 4, -2], out: 'F = k mv²/r' },
    stringwave: { lhs: ['v', [0, 1, -1]], n: t2('Speed of a wave on a string', 'डोरी पर तरंग की चाल'), v: [['F', [1, 1, -2], t2('tension', 'तनाव')], ['μ', [1, -1, 0], t2('mass per length', 'प्रति लंबाई द्रव्यमान')]], sol: [1, -1], out: 'v = k √(F/μ)' },
  };
  const LISTS = { build: ['quantities', QTY], check: ['equations', EQS] };
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = [], ok = { build: ['mode', 'view', 'quantities'], check: ['mode', 'equations'], derive: ['mode', 'system'] }[c.mode];
    if (!ok) return ['mode must be build, check or derive'];
    Object.keys(c).forEach((k) => { if (!ok.includes(k)) e.push('unknown key: ' + k); });
    if (c.mode === 'derive') { if (!Object.prototype.hasOwnProperty.call(SYS, c.system)) e.push('system must be one of ' + Object.keys(SYS).join(', ')); return e; }
    if (c.mode === 'build' && !['units', 'dimensions'].includes(c.view)) e.push('view must be units or dimensions');
    const [k, lib] = LISTS[c.mode], a = c[k];
    if (!Array.isArray(a) || !a.length || a.length > 8) e.push(k + ': 1 to 8 ids');
    else a.forEach((x) => { if (!Object.prototype.hasOwnProperty.call(lib, x)) e.push(`${k}: "${x}" is not in the library (${Object.keys(lib).join(', ')})`); });
    return e;
  }
  const used = (c) => B.filter((_, i) => i < 3 || (c.quantities || []).some((q) => QTY[q] && QTY[q].d[i]));
  function keys(c) {
    if (c.mode === 'build') return { targets: [...c.quantities.map((q) => 'quantity:' + q), 'quantity:*', ...used(c).flatMap((b) => ['up:' + b, 'down:' + b]), 'up:*', 'down:*', 'brick:*', 'clear'], events: [...c.quantities.flatMap((q) => ['picked:' + q, 'built:' + q]), 'changed'] };
    if (c.mode === 'check') return { targets: [...c.equations.map((q) => 'equation:' + q), 'equation:*', 'term:*', 'say:pass', 'say:fail'], events: [...c.equations.map((q) => 'picked:' + q), 'weighed', 'weighed:all', 'verdict:right', 'verdict:wrong'] };
    const v = SYS[c.system].v.map((x) => x[0]);
    return { targets: [...v.flatMap((x) => ['up:' + x, 'down:' + x]), 'up:*', 'down:*', 'power:*', 'clear'], events: ['changed', 'matched'] };
  }
  const css = `
.dimx { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); } .dimx > * { flex: 0 0 auto; }
.dimx-row { display: flex; flex-wrap: wrap; gap: 8px; }
.dimx button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 14px; font: inherit; font-weight: 700; cursor: pointer; }
.dimx button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.dimx-h { margin: 0; font-weight: 700; font-size: 17px; }
.dimx-bench { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 14px 10px; color: #1C1B1A; }
.dimx-side { min-height: 54px; display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; align-items: center; }
.dimx-line { height: 4px; border-radius: 2px; background: #1C1B1A; margin: 8px 6px; }
.dimx-b { display: inline-grid; place-items: center; min-width: 44px; height: 44px; border-radius: 10px; font-weight: 800; font-size: 18px; color: #1C1B1A; border: 2px solid; animation: dimx-in .25s ease-out; }
.dimx-b.M { background: #FBE6E3; border-color: #B42318; } .dimx-b.L { background: #E3EEF9; border-color: #0369A1; } .dimx-b.T { background: #FBF1D3; border-color: #C2410C; } .dimx-b.A { background: #EFE9FB; border-color: #6D28D9; } .dimx-b.K { background: #E4F3EA; border-color: #0F766E; }
@keyframes dimx-in { from { transform: translateY(-10px); opacity: .2; } }
.dimx-res { text-align: center; font-size: 22px; font-weight: 800; margin: 10px 0 0; }
.dimx-step { display: flex; align-items: center; gap: 8px; padding: 4px 8px; border: 1.5px solid var(--line); border-radius: 14px; background: var(--surface); }
.dimx-step b { min-width: 34px; text-align: center; font-size: 18px; } .dimx-step span { font-size: 14px; }
.dimx-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.dimx-note.ok { background: #E4F3EA; color: #1C1B1A; } .dimx-note.no { background: #FBE6E3; color: #1C1B1A; }
.dimx-eq { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: center; font-size: 20px; font-weight: 800; }
.dimx-eq button { font-size: 19px; }
.dimx-w { display: grid; grid-template-columns: auto 1fr auto; gap: 6px 10px; margin-top: 12px; align-items: center; font-size: 15px; }
.dimx-w b { font-size: 17px; } .dimx-w b.same { color: #0F766E; } .dimx-w b.diff { color: #B42318; }
.dimx-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; text-align: center; }
.dimx-pair div { border-radius: 14px; padding: 10px 4px; background: #F4EFE7; font-weight: 700; } .dimx-pair .hit { background: #E4F3EA; outline: 2px solid #0F766E; }
.dimx sup { font-size: .68em; line-height: 0; }
@media (prefers-reduced-motion: reduce) { .dimx * { animation: none !important; transition: none !important; } }`;
  const half = (h) => (h < 0 ? '−' : '') + (h % 2 ? (Math.abs(h) === 1 ? '½' : Math.abs(h) + '/2') : Math.abs(h / 2)); // h is in halves
  const pw = (sym, h) => (h === 0 ? '' : sym + (h === 2 ? '' : `<sup>${half(h)}</sup>`));
  const dims = (d) => '[' + (B.map((b, i) => pw(b, (d[i] || 0) * 2)).filter(Boolean).join(' ') || '1') + ']';
  const same = (a, b) => B.every((_, i) => (a[i] || 0) === (b[i] || 0));

  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), T = (x) => esc(api.t(x));
    const S = { q: (c.quantities || c.equations || [])[0], p: {}, seen: [], said: null };
    let dead = false;
    const btn = (key, html, on, label) => `<button type="button" data-key="${esc(key)}"${on == null ? '' : ` aria-pressed="${!!on}"`}${label ? ` aria-label="${label}"` : ''}>${html}</button>`;
    const cur = () => B.map((b) => S.p[b] || 0);

    function build() {
      const u = c.view === 'units', q = QTY[S.q], d = cur(), done = same(d, q.d);
      const side = (s) => B.map((b, i) => Array.from({ length: Math.max(0, d[i] * s) }, () => `<span class="dimx-b ${b}">${u ? UNIT[b] : b}</span>`).join('')).join('') || `<span style="font-weight:700">1</span>`;
      const res = u ? B.map((b, i) => pw(UNIT[b], d[i] * 2)).filter(Boolean).join(' ') || '1' : dims(d);
      return `<div class="dimx-row" role="group" aria-label="${t('Quantities', 'राशियाँ')}">${c.quantities.map((x) => btn('quantity:' + x, T(QTY[x].n), x === S.q)).join('')}</div>
        <p class="dimx-h">${T(q.n)} = ${T(q.how)}</p>
        <div class="dimx-bench"><div class="dimx-side">${side(1)}</div><div class="dimx-line"></div><div class="dimx-side">${side(-1)}</div><p class="dimx-res">${res}</p></div>
        <div class="dimx-row">${used(c).map((b) => { const n = u ? UNIT[b] : b; return `<div class="dimx-step" data-key="brick:${b}"><b>${n}</b>${btn('down:' + b, '−', null, n + ' −')}<span aria-hidden="true">${half((S.p[b] || 0) * 2)}</span>${btn('up:' + b, '+', null, n + ' +')}</div>`; }).join('')}${btn('clear', t('Clear', 'साफ़ करो'))}</div>
        <p class="dimx-note ${done ? 'ok' : ''}" aria-live="polite">${done ? (u ? t('That is the SI unit.', 'यही SI मात्रक है।') + (q.si ? ' ' + t('Its short name:', 'इसका छोटा नाम:') + ' ' + q.si : '') : t('These are its dimensions.', 'यही इसकी विमाएँ हैं।')) : t('+ puts a piece above the line, − puts it below.', '+ से टुकड़ा लाइन के ऊपर जाता है, − से नीचे।')}</p>`;
    }
    function check() {
      const E = EQS[S.q], all = S.seen.length === E.terms.length, pass = E.terms.every((x) => same(x[1], E.terms[0][1]));
      let msg = t('Tap each term to weigh its dimensions.', 'हर पद पर टैप करके उसकी विमाएँ निकालो।'), cls = '';
      if (all && !S.said) msg = t('All terms are weighed. What do the dimensions say?', 'सारे पद हो गए। विमाएँ क्या बताती हैं?');
      if (S.said) {
        const right = (S.said === 'pass') === pass; cls = right ? 'ok' : 'no';
        const why = !pass ? t('The terms do not match, so this equation must be wrong.', 'पदों की विमाएँ बराबर नहीं हैं, इसलिए यह समीकरण पक्का ग़लत है।')
          : E.true ? t('Every term matches, so it passes. Here the physics agrees too.', 'हर पद बराबर है, इसलिए यह पास है। यहाँ भौतिकी भी यही कहती है।')
            : t('Every term matches, so it passes, yet the number in front is wrong. Dimensions cannot see pure numbers.', 'हर पद बराबर है, इसलिए यह पास है, फिर भी आगे की संख्या ग़लत है। विमाएँ शुद्ध संख्या को नहीं पकड़ सकतीं।');
        msg = (right ? t('Yes.', 'हाँ।') : t('Look at the list again.', 'लिस्ट फिर से देखो।')) + ' ' + why;
      }
      return `<div class="dimx-row" role="group" aria-label="${t('Equations', 'समीकरण')}">${c.equations.map((x, i) => btn('equation:' + x, t('Equation', 'समीकरण') + ' ' + (i + 1), x === S.q)).join('')}</div>
        <div class="dimx-bench"><div class="dimx-eq">${E.terms.map((x, i) => (E.s[i] ? `<span>${E.s[i]}</span>` : '') + btn('term:' + i, esc(x[0]), S.seen.includes(i))).join('')}</div>
        <div class="dimx-w">${S.seen.map((i) => `<b>${esc(E.terms[i][0])}</b><span>${esc(E.terms[i][2])}</span><b class="${all ? (same(E.terms[i][1], E.terms[0][1]) ? 'same' : 'diff') : ''}">${dims(E.terms[i][1])}${all ? (same(E.terms[i][1], E.terms[0][1]) ? ' ✓' : ' ✗') : ''}</b>`).join('')}</div></div>
        ${all ? `<div class="dimx-row">${btn('say:pass', t('Can be right', 'सही हो सकता है'), S.said === 'pass')}${btn('say:fail', t('Must be wrong', 'पक्का ग़लत है'), S.said === 'fail')}</div>` : ''}
        <p class="dimx-note ${cls}" aria-live="polite">${msg}</p>`;
    }
    const rhs = (Y) => B.map((_, i) => Y.v.reduce((s, x) => s + (x[1][i] || 0) * (S.p[x[0]] || 0), 0)); // in halves
    const hit = (Y) => rhs(Y).every((x, i) => x === (Y.lhs[1][i] || 0) * 2);
    function derive() {
      const Y = SYS[c.system], r = rhs(Y), ok = hit(Y);
      const rt = '[' + (B.map((b, i) => pw(b, r[i])).filter(Boolean).join(' ') || '1') + ']';
      return `<p class="dimx-h">${T(Y.n)}</p>
        <div class="dimx-bench"><p class="dimx-res" style="margin:0 0 12px">${esc(Y.lhs[0])} = k ${Y.v.map((x) => `${esc(x[0])}<sup>${half(S.p[x[0]] || 0)}</sup>`).join(' ')}</p>
        <div class="dimx-pair"><div class="${ok ? 'hit' : ''}">${t('Needed', 'चाहिए')}<br><span style="font-size:20px">${dims(Y.lhs[1])}</span></div><div class="${ok ? 'hit' : ''}">${t('You have', 'अभी है')}<br><span style="font-size:20px">${rt}</span></div></div></div>
        <div class="dimx-row">${Y.v.map((x) => `<div class="dimx-step" data-key="power:${esc(x[0])}"><b>${esc(x[0])}</b><span>${T(x[2])}<br>${dims(x[1])}</span>${btn('down:' + x[0], '−', null, esc(x[0]) + ' −')}<b>${half(S.p[x[0]] || 0)}</b>${btn('up:' + x[0], '+', null, esc(x[0]) + ' +')}</div>`).join('')}${btn('clear', t('Clear', 'साफ़ करो'))}</div>
        <p class="dimx-note ${ok ? 'ok' : ''}" aria-live="polite">${ok ? t('Both sides match:', 'दोनों तरफ़ बराबर:') + ' ' + esc(Y.out) + '. ' + t('The pure number k needs an experiment or a full theory.', 'शुद्ध संख्या k के लिए प्रयोग या पूरा सिद्धांत चाहिए।') : t('Each tap changes a power by ½. Make the two boxes equal.', 'हर टैप से घात ½ बदलती है। दोनों डिब्बे बराबर करो।')}</p>`;
    }
    const draw = () => { root.innerHTML = `<div class="dimx">${{ build, check, derive }[c.mode]()}</div>`; };
    function act(k) {
      const [a, v] = k.split(/:(.*)/), out = [];
      if (a === 'quantity' || a === 'equation') { S.q = v; S.p = {}; S.seen = []; S.said = null; out.push('picked:' + v); }
      else if (a === 'clear') { S.p = {}; out.push('changed'); }
      else if (a === 'up' || a === 'down') {
        const lim = 6, n = (S.p[v] || 0) + (a === 'up' ? 1 : -1);
        if (Math.abs(n) > lim) return;
        S.p[v] = n; out.push('changed');
        if (c.mode === 'build' && same(cur(), QTY[S.q].d)) { out.push('built:' + S.q); api.record(api.t(QTY[S.q].n) + ' ✓'); }
        if (c.mode === 'derive' && hit(SYS[c.system])) { out.push('matched'); api.record(SYS[c.system].out); api.celebrate(); }
      } else if (a === 'term') {
        if (!S.seen.includes(+v)) S.seen.push(+v);
        out.push('weighed'); if (S.seen.length === EQS[S.q].terms.length) out.push('weighed:all');
      } else if (a === 'say') {
        S.said = v; const pass = EQS[S.q].terms.every((x) => same(x[1], EQS[S.q].terms[0][1]));
        out.push((v === 'pass') === pass ? 'verdict:right' : 'verdict:wrong');
      } else return;
      draw(); out.forEach((e) => api.emit(e));
      const f = [...root.querySelectorAll('button')].find((x) => x.dataset.key === k); if (f) f.focus({ preventScroll: true });
    }
    const click = (ev) => {
      const b = ev.target.closest('button[data-key]'); if (!b || dead) return;
      const k = b.dataset.key, g = b.closest('.dimx-step');
      if (!api.allowed(k) && !(g && api.allowed(g.dataset.key))) { api.nudge(k); return; }
      act(k);
    };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'dimension', css, validate, keys, mount,
    demo: { mode: 'build', view: 'dimensions', quantities: ['speed', 'force', 'pressure', 'work'] },
    meta: {
      id: 'dimension', colour: '#0F766E', tier: 'medium', name: t2('Dimension bench', 'विमा बेंच'),
      about: t2('Build units and dimensions from kg, m and s, test an equation term by term, and find the powers in a formula.', 'kg, m और s से मात्रक और विमाएँ बनाओ, समीकरण का हर पद परखो, और सूत्र की घातें निकालो।'),
      subjects: 'physics 9–12 (units, dimensions, dimensional analysis)',
      config: "{ mode: 'build', view: 'units'|'dimensions', quantities: [id ×1–8] } | { mode: 'check', equations: [id ×1–8] } | { mode: 'derive', system: 'pendulum'|'centripetal'|'stringwave' }. Quantity ids: " + Object.keys(QTY).join(', ') + '. Equation ids: ' + Object.keys(EQS).join(', '),
      targets: ['quantity:<id>', 'up:<symbol>', 'down:<symbol>', 'brick:*', 'power:*', 'clear', 'equation:<id>', 'term:*', 'say:pass', 'say:fail'],
      events: ['picked:<id>', 'changed', 'built:<id>', 'weighed', 'weighed:all', 'verdict:right', 'verdict:wrong', 'matched'],
      notes: 'Powers are exact. brick:* and power:* allow every + and − in a guided step. In check mode, ksixteen passes the test but is not true physics.',
    },
  });
})();
