// Template: Slope and area bench. One curve, two jobs, both computed from the exact function:
//   slope: two points Δt apart on the curve. Halve Δt and the chord turns into the tangent; a magnifier shows the curve
//          becoming straight. The numbers are the real Δx/Δt, and the limit is the exact derivative.
//   area:  strips under a curve up to a time the child chooses. More strips come closer to the exact integral; area below
//          the axis counts as negative. A marker moves along a line by exactly this area.
// Config: { mode: 'slope', curve: 'cubic'|'square'|'throw'|'steady', at?: time } | { mode: 'area', curve: 'constant'|'ramp'|'turn'|'squarev', to?: time }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const INK = '#1C1B1A', SA = '#E8702A', DP = '#C2410C', TE = '#0F766E', RE = '#B42318', SK = '#0369A1', LN = '#E7E1D6';
  // f: the curve; d: its derivative; F: its integral from 0; T: last time; lo, hi: range of the graph.
  const CUR = {
    cubic: { m: 'slope', s: 'x = 0.08 t³', f: (t) => 0.08 * t ** 3, d: (t) => 0.24 * t * t, T: 6, lo: 0, hi: 18, at: 4 },
    square: { m: 'slope', s: 'x = 8.5 + 2.5 t²', f: (t) => 8.5 + 2.5 * t * t, d: (t) => 5 * t, T: 4, lo: 0, hi: 50, at: 2 },
    throw: { m: 'slope', s: 'x = 20 t − 5 t²', f: (t) => 20 * t - 5 * t * t, d: (t) => 20 - 10 * t, T: 4, lo: 0, hi: 24, at: 1 },
    steady: { m: 'slope', s: 'x = 3 t', f: (t) => 3 * t, d: () => 3, T: 6, lo: 0, hi: 20, at: 3 },
    constant: { m: 'area', s: 'v = 6', f: () => 6, F: (t) => 6 * t, T: 5, lo: 0, hi: 8, at: 3 },
    ramp: { m: 'area', s: 'v = 4 + 2 t', f: (t) => 4 + 2 * t, F: (t) => 4 * t + t * t, T: 5, lo: 0, hi: 16, at: 3 },
    turn: { m: 'area', s: 'v = 20 − 10 t', f: (t) => 20 - 10 * t, F: (t) => 20 * t - 5 * t * t, T: 4, lo: -20, hi: 20, at: 1 },
    squarev: { m: 'area', s: 'v = 0.6 t²', f: (t) => 0.6 * t * t, F: (t) => 0.2 * t ** 3, T: 5, lo: 0, hi: 16, at: 4 },
  };
  const DT = [2, 1, 0.5, 0.1, 0.01], NS = [1, 2, 4, 8, 16, 32, 64];
  const num = (x, d = 2) => { let s = (Math.abs(x) < 1e-9 ? 0 : x).toFixed(d); if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, ''); return s === '-0' ? '0' : s.replace('-', '−'); };
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    if (!['slope', 'area'].includes(c.mode)) return ['mode must be slope or area'];
    const e = [], own = c.mode === 'slope' ? 'at' : 'to'; Object.keys(c).forEach((k) => { if (!['mode', 'curve', own].includes(k)) e.push('unknown key: ' + k); });
    const C = Object.prototype.hasOwnProperty.call(CUR, c.curve) ? CUR[c.curve] : null;
    if (!C || C.m !== c.mode) return e.concat(`curve for ${c.mode} must be one of ${Object.keys(CUR).filter((k) => CUR[k].m === c.mode).join(', ')}`);
    const v = c[own], lo = c.mode === 'slope' ? 1 : 0.5, hi = c.mode === 'slope' ? C.T - 1 : C.T;
    if (v != null && !(typeof v === 'number' && v >= lo && v <= hi && Number.isInteger(v * 2))) e.push(`${own} must be ${lo} to ${hi} in halves`);
    return e;
  }
  const keys = (c) => (c.mode === 'slope' ? { targets: ['smaller', 'larger', 'tangent', 'slider:t'], events: ['smaller', 'larger', 'tiny', 'tangent', 't:*', 'flat'] } : { targets: ['more', 'fewer', 'exact', 'slider:t'], events: ['more', 'fewer', 'fine', 'exact', 't:*', 'negative', 'returned'] });
  const css = `
.sla { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); max-width: 640px; margin: 0 auto; } .sla > * { flex: 0 0 auto; }
.sla svg { width: 100%; display: block; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; }
.sla-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.sla button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 14px; font: inherit; font-weight: 700; cursor: pointer; }
.sla button.go { background: #C2410C; border-color: #C2410C; color: #fff; }
.sla label { flex: 1 1 200px; font-weight: 700; font-size: 15px; } .sla label output { float: right; } .sla input { width: 100%; min-height: 44px; accent-color: #C2410C; display: block; }
.sla table { width: 100%; border-collapse: collapse; font-size: 15px; } .sla td, .sla th { border-bottom: 1.5px solid var(--line); padding: 6px 4px; text-align: center; } .sla tr.now td { font-weight: 800; background: #FBF1D3; color: #1C1B1A; }
.sla-c { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 8px; } .sla-c div { border: 1.5px solid var(--line); border-radius: 14px; padding: 8px 10px; background: var(--surface); font-size: 14px; } .sla-c b { display: block; font-size: 19px; }
.sla-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }`;
  const txt = (s, x, y, o = {}) => `<text x="${x}" y="${y}" font-size="${o.s || 13}" font-weight="700" text-anchor="${o.a || 'middle'}" fill="${o.f || INK}">${s}</text>`;
  const ln = (x1, y1, x2, y2, c = INK, w = 2, d = '') => `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${d ? ` stroke-dasharray="${d}"` : ''}/>`;
  function mount(root, c, api) {
    const C = CUR[c.curve], t = (en, hi) => esc(api.t({ en, hi })), slope = c.mode === 'slope'; let dead = false;
    const S = { t: (slope ? c.at : c.to) || C.at, i: 0, tan: false, seen: [0], ex: false };
    const btn = (k, s, go) => `<button type="button" data-key="${k}"${go ? ' class="go"' : ''}>${s}</button>`;
    const H = slope ? 270 : 308, top = slope ? 24 : 74, bot = H - 38, gx = (q) => 46 + q / C.T * 290, gy = (v) => bot - (v - C.lo) / (C.hi - C.lo) * (bot - top);
    root.innerHTML = `<div class="sla"><svg viewBox="0 0 360 ${H}" role="img" aria-label="${slope ? t('A position–time curve with a chord', 'स्थिति–समय वक्र और उस पर एक लाइन') : t('A velocity–time curve with the area under it', 'वेग–समय वक्र और उसके नीचे का क्षेत्रफल')}"></svg>
      <div class="sla-row">${slope ? btn('smaller', t('Smaller Δt', 'Δt छोटा करो'), 1) + btn('larger', t('Larger Δt', 'Δt बड़ा करो')) + btn('tangent', t('Limit Δt → 0', 'सीमा Δt → 0')) : btn('more', t('More strips', 'ज़्यादा पट्टियाँ'), 1) + btn('fewer', t('Fewer strips', 'कम पट्टियाँ')) + btn('exact', t('Exact area', 'सही क्षेत्रफल'))}
      <label>${slope ? t('Instant t', 'पल t') : t('Area up to time t', 'समय t तक का क्षेत्रफल')}<output></output><input type="range" data-key="slider:t" min="${slope ? 1 : 0.5}" max="${slope ? C.T - 1 : C.T}" step="0.5" value="${S.t}" aria-label="${slope ? t('Instant t', 'पल t') : t('Area up to time t', 'समय t तक का क्षेत्रफल')}"></label></div>
      <div class="sla-b"></div><p class="sla-note" aria-live="polite"></p></div>`;
    const svg = root.querySelector('svg'), inp = root.querySelector('input'), set = (s, h) => { root.querySelector(s).innerHTML = h; };
    const curve = (a, b, X, Y) => { let d = ''; for (let i = 0; i <= 60; i++) { const q = a + (b - a) * i / 60; d += (i ? 'L' : 'M') + X(q).toFixed(1) + ' ' + Y(C.f(q)).toFixed(1); } return d; };
    const axes = (n) => ln(46, top - 8, 46, bot, INK, 1.5) + ln(46, gy(0), 344, gy(0), INK, 1.5) + txt(n, 52, top - 6 < 14 ? 16 : top - 6, { a: 'start', f: slope ? SK : TE }) + txt(num(C.hi), 40, top + 5, { a: 'end' }) + (C.lo ? txt(num(C.lo), 40, bot + 4, { a: 'end' }) : '') + Array.from({ length: C.T }, (_, i) => ln(gx(i + 1), gy(0) - 3, gx(i + 1), gy(0) + 3) + txt(i + 1, gx(i + 1), gy(0) + 17)).join('') + txt('t (s)', 346, C.lo ? gy(0) - 8 : bot + 32, { a: 'end' });
    const avg = (dt) => (C.f(S.t + dt / 2) - C.f(S.t - dt / 2)) / dt;
    function drawSlope() {
      const dt = DT[S.i], a = S.t - dt / 2, b = S.t + dt / 2, k = S.tan ? C.d(S.t) : avg(dt), x0 = C.f(S.t), base = S.tan ? x0 : (C.f(a) + C.f(b)) / 2;
      const line = (q) => base + k * (q - S.t);
      // keep the drawn line inside the graph
      let q1 = 0, q2 = C.T; if (Math.abs(k) > 1e-9) { const u = [(C.lo - base) / k + S.t, (C.hi - base) / k + S.t].sort((m, n) => m - n); q1 = Math.max(0, u[0]); q2 = Math.min(C.T, u[1]); }
      let g = axes('x (m)') + `<path d="${curve(0, C.T, gx, gy)}" fill="none" stroke="${SK}" stroke-width="3"/>` + ln(gx(q1), gy(line(q1)), gx(q2), gy(line(q2)), S.tan ? TE : SA, 2.5, S.tan ? '' : '7 5');
      if (!S.tan) { if (dt >= 0.5) g += ln(gx(a), gy(C.f(a)), gx(b), gy(C.f(a)), DP, 2) + ln(gx(b), gy(C.f(a)), gx(b), gy(C.f(b)), DP, 2); g += [a, b].map((q) => `<circle cx="${gx(q).toFixed(1)}" cy="${gy(C.f(q)).toFixed(1)}" r="5" fill="${SA}" stroke="#FFFDF9" stroke-width="1.5"/>`).join(''); }
      g += `<circle cx="${gx(S.t)}" cy="${gy(x0)}" r="4" fill="${INK}"/>`;
      // magnifier: the window is 1.6 Δt wide, so the two points always sit at the same places in the glass
      const lift = c.curve === 'throw', cx = lift ? 191 : 104, cy = lift ? 152 : 84, r = 44, w = (S.tan ? DT[4] : dt) * 0.8, k0 = C.d(S.t), sc = r / w, vs = Math.min(sc, r / (Math.max(Math.abs(k0), 0.3) * w) * 0.72);
      const mX = (q) => cx + (q - S.t) * sc, mY = (v) => cy - (v - x0) * vs;
      g += `<clipPath id="sla-g"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath><circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="2.5"/><g clip-path="url(#sla-g)"><path d="${curve(S.t - w, S.t + w, mX, mY)}" fill="none" stroke="${SK}" stroke-width="5"/>${ln(mX(S.t - w), mY(line(S.t - w)), mX(S.t + w), mY(line(S.t + w)), S.tan ? TE : SA, 2.5)}</g>` + txt(t('magnified', 'बड़ा करके'), cx, cy + r + 15);
      svg.innerHTML = g;
      set('.sla-b', `<table><tr><th>Δt (s)</th><th>Δx (m)</th><th>Δx/Δt (m/s)</th></tr>${S.seen.map((i) => `<tr class="${i === S.i && !S.tan ? 'now' : ''}"><td>${DT[i]}</td><td>${num(avg(DT[i]) * DT[i], 6)}</td><td>${num(avg(DT[i]), 4)}</td></tr>`).join('')}${S.tan ? `<tr class="now"><td>→ 0</td><td>→ 0</td><td>${num(C.d(S.t), 4)}</td></tr>` : ''}</table>`);
      set('.sla-note', esc(C.s) + '. ' + (S.tan ? t(`The line is now the tangent. Its slope is the instantaneous velocity at ${num(S.t)} s: ${num(C.d(S.t), 4)} m/s.`, `अब यह लाइन स्पर्श रेखा है। इसकी ढाल ${num(S.t)} s पर तात्क्षणिक वेग है: ${num(C.d(S.t), 4)} m/s।`) : t(`The dashed line joins two points ${dt} s apart. Its slope is the average velocity in that time.`, `टूटी लाइन ${dt} s की दूरी के दो बिंदु जोड़ती है। इसकी ढाल उतने समय का औसत वेग है।`)));
    }
    function drawArea() {
      const n = NS[S.i], w = S.t / n; let g = '', sum = 0;
      if (S.ex) { const cross = c.curve === 'turn' ? Math.min(2, S.t) : S.t, part = (a, b, f) => `<path d="${curve(a, b, gx, gy)}L${gx(b)} ${gy(0)}L${gx(a)} ${gy(0)}Z" fill="${f}"/>`; g += part(0, cross, '#E4F3EA') + (cross < S.t ? part(cross, S.t, '#FBE6E3') : ''); }
      for (let i = 0; i < n; i++) { const v = C.f(i * w); sum += v * w; if (!S.ex) g += `<rect x="${gx(i * w).toFixed(1)}" y="${Math.min(gy(v), gy(0)).toFixed(1)}" width="${(gx(w) - gx(0)).toFixed(1)}" height="${Math.abs(gy(v) - gy(0)).toFixed(1)}" fill="${v >= 0 ? '#E4F3EA' : '#FBE6E3'}" stroke="${v >= 0 ? TE : RE}" stroke-width="${n > 16 ? 0.6 : 1.5}"/>`; }
      const X = C.F(S.t), M = Math.max(...Array.from({ length: 9 }, (_, i) => Math.abs(C.F(C.T * i / 8)))), px = (q) => 40 + q / M * 280, at = S.ex ? X : sum;
      g += axes('v (m/s)') + `<path d="${curve(0, C.T, gx, gy)}" fill="none" stroke="${SK}" stroke-width="3"/>` + ln(gx(S.t), gy(0), gx(S.t), gy(C.f(S.t)), INK, 2, '4 4');
      g += ln(24, 34, 346, 34, INK, 3) + ln(40, 29, 40, 39) + txt('0', 40, 53) + txt(num(M) + ' m', 320, 53) + ln(320, 29, 320, 39) + `<circle cx="${Math.min(346, px(at)).toFixed(1)}" cy="24" r="8" fill="${SA}" stroke="${DP}" stroke-width="2"/>`;
      svg.innerHTML = g; const crossed = c.curve === 'turn' && S.t > 2, pathL = crossed ? 20 + (20 - X) : X;
      set('.sla-b', `<div class="sla-c"><div>${t('Strips', 'पट्टियाँ')}<b>${S.ex ? '∞' : n}</b></div><div>${S.ex ? t('Exact area', 'सही क्षेत्रफल') : t('Sum of strips', 'पट्टियों का जोड़')}<b>${num(at, 3)} m</b></div>${S.ex ? `<div>${t('Path length', 'पथ-लंबाई')}<b>${num(pathL, 3)} m</b></div>` : ''}</div>`);
      set('.sla-note', esc(C.s) + '. ' + (S.ex ? (crossed ? t('Area below the axis is negative: the object is coming back. Displacement = green − red.', 'अक्ष के नीचे का क्षेत्रफल ऋणात्मक है: चीज़ वापस आ रही है। विस्थापन = हरा − लाल।') : t(`The exact area is the displacement in ${num(S.t)} s.`, `सही क्षेत्रफल ही ${num(S.t)} s का विस्थापन है।`)) : t(`Each strip is velocity × ${num(w, 3)} s, a small displacement. The velocity is taken at the start of the strip.`, `हर पट्टी वेग × ${num(w, 3)} s है, यानी एक छोटा विस्थापन। वेग पट्टी की शुरुआत का लिया है।`)));
    }
    const draw = () => { (slope ? drawSlope : drawArea)(); root.querySelector('output').textContent = num(S.t) + ' s'; };
    const click = (ev) => {
      const b = ev.target.closest('button[data-key]'); if (!b || dead) return; const k = b.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; }
      const up = k === 'smaller' || k === 'more', list = slope ? DT : NS;
      if (k === 'tangent' || k === 'exact') { S.tan = S.ex = true; if (slope) { S.i = 4; S.seen = [0, 1, 2, 3, 4]; } } else { S.tan = S.ex = false; S.i = Math.max(0, Math.min(list.length - 1, S.i + (up ? 1 : -1))); if (slope && !S.seen.includes(S.i)) S.seen = [...S.seen, S.i].sort(); }
      draw(); api.emit(k); if (slope && S.i >= 3 && k === 'smaller') api.emit('tiny'); if (!slope && NS[S.i] >= 32 && k === 'more') api.emit('fine');
      if (slope && k === 'tangent') { api.record(`t = ${S.t} s: ${num(C.d(S.t), 4)} m/s`); if (Math.abs(C.d(S.t)) < 1e-9) api.emit('flat'); }
      if (!slope && k === 'exact') { api.record(`0–${S.t} s: ${num(C.F(S.t), 3)} m`); if (C.f(S.t) < 0) api.emit('negative'); if (Math.abs(C.F(S.t)) < 1e-9) api.emit('returned'); }
    };
    const input = () => { if (!api.allowed('slider:t')) { inp.value = S.t; api.nudge('slider:t'); return; } S.t = +inp.value; draw(); };
    const change = () => { if (dead || !api.allowed('slider:t')) return; api.emit('t:' + S.t); if (slope && S.tan && Math.abs(C.d(S.t)) < 1e-9) api.emit('flat'); if (!slope && S.ex) { if (C.f(S.t) < 0) api.emit('negative'); if (Math.abs(C.F(S.t)) < 1e-9) api.emit('returned'); } };
    root.addEventListener('click', click); inp.addEventListener('input', input); inp.addEventListener('change', change); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'slopearea', css, validate, keys, mount, demo: { mode: 'slope', curve: 'cubic', at: 4 },
    meta: {
      id: 'slopearea', colour: '#0F766E', tier: 'medium', name: t2('Slope and area bench', 'ढाल और क्षेत्रफल बेंच'),
      about: t2('Shrink a time interval until a chord becomes a tangent, or fill the area under a curve with thinner and thinner strips.', 'समय का अंतराल इतना छोटा करो कि लाइन स्पर्श रेखा बन जाए, या वक्र के नीचे पतली होती पट्टियाँ भरो।'),
      subjects: 'physics 11–12 (instantaneous velocity, displacement from a v–t graph), maths 11–12 (limits, derivative, definite integral)',
      config: "{ mode: 'slope', curve: 'cubic'|'square'|'throw'|'steady', at?: time in halves } | { mode: 'area', curve: 'constant'|'ramp'|'turn'|'squarev', to?: time in halves }. Curves: " + Object.entries(CUR).map(([k, v]) => `${k} ${v.s}`).join('; '),
      targets: ['smaller', 'larger', 'tangent', 'more', 'fewer', 'exact', 'slider:t'], events: ['smaller', 'larger', 'tiny', 'tangent', 'flat', 'more', 'fewer', 'fine', 'exact', 'negative', 'returned', 't:<value>'],
      notes: 'Δt goes 2, 1, 0.5, 0.1, 0.01 s, centred on the instant. Strips use the value at the start of each strip, so their sum is honest but not exact; "Exact area" uses the integral. tiny: Δt ≤ 0.1; fine: 32 strips or more.',
    },
  });
})();
