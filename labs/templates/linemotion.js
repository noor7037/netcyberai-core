// Template: Line motion bench. Everything about motion along one line, from the exact rules. Five jobs:
//   walk:   step forward and back on an axis; path length, displacement and the x–t graph grow with every step. The origin
//           can be moved, to show that position depends on it and displacement does not.
//   trip:   a journey in legs of steady velocity; slide the time to compare average speed with average velocity.
//   run:    choose v₀ and a, with either sign; the object, x–t, v–t and a–t graphs run together.
//   strobe: a falling body lit by flashes at equal times; the gaps between images are counted in units of the first.
//   stop:   a vehicle that brakes: distance covered while reacting + distance covered while braking.
// Config:
//   { mode: 'walk', min: -10..0, max: 5..30, goal?: metres, pattern?: [steps, …] (each −9..9, not 0), second?: place of the second origin }
//   { mode: 'trip', legs: [{ v: km/h (−60..60), t: minutes (5..60) } ×1–5] }
//   { mode: 'run', v0: −10..10, a: −4..4 }     { mode: 'strobe' }     { mode: 'stop', v: 5..40, a: 2..10, tr: 0..2 }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const INK = '#1C1B1A', SA = '#E8702A', DP = '#C2410C', TE = '#0F766E', PL = '#6D28D9', RE = '#B42318', SK = '#0369A1', LN = '#E7E1D6';
  const G = 9.8, RUN = 5;
  const num = (x, d = 1) => { let s = (Math.abs(x) < 1e-9 ? 0 : x).toFixed(d); if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, ''); return s === '-0' ? '0' : s.replace('-', '−'); };
  const inR = (x, a, b) => typeof x === 'number' && isFinite(x) && x >= a && x <= b;
  const KEYS = { walk: ['min', 'max', 'goal', 'pattern', 'second'], trip: ['legs'], run: ['v0', 'a'], strobe: [], stop: ['v', 'a', 'tr'] };
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    if (!Object.prototype.hasOwnProperty.call(KEYS, c.mode)) return ['mode must be ' + Object.keys(KEYS).join(', ')];
    const e = []; Object.keys(c).forEach((k) => { if (k !== 'mode' && !KEYS[c.mode].includes(k)) e.push('unknown key: ' + k); });
    if (c.mode === 'walk') {
      if (!Number.isInteger(c.min) || !inR(c.min, -10, 0) || !Number.isInteger(c.max) || !inR(c.max, 5, 30)) return e.concat('min must be a whole number −10..0 and max 5..30');
      const on = (x) => Number.isInteger(x) && x !== 0 && x >= c.min && x <= c.max;
      if (c.goal != null && !on(c.goal)) e.push('goal must be a whole number on the axis, not 0');
      if (c.second != null && !on(c.second)) e.push('second must be a whole number on the axis, not 0');
      if (c.pattern != null && (!Array.isArray(c.pattern) || !c.pattern.length || c.pattern.length > 6 || !c.pattern.every((x) => Number.isInteger(x) && x !== 0 && Math.abs(x) <= 9))) e.push('pattern: 1 to 6 whole numbers from −9 to 9, not 0');
    }
    if (c.mode === 'trip' && (!Array.isArray(c.legs) || !c.legs.length || c.legs.length > 5 || !c.legs.every((l) => l && inR(l.v, -60, 60) && Number.isInteger(l.t) && inR(l.t, 5, 60)))) e.push('legs: 1 to 5 of { v: −60..60 km/h, t: 5..60 whole minutes }');
    if (c.mode === 'run') { if (!inR(c.v0, -10, 10)) e.push('v0 must be −10..10'); if (!inR(c.a, -4, 4)) e.push('a must be −4..4'); }
    if (c.mode === 'stop') { if (!inR(c.v, 5, 40)) e.push('v must be 5..40'); if (!inR(c.a, 2, 10)) e.push('a must be 2..10'); if (!inR(c.tr, 0, 2)) e.push('tr must be 0..2'); }
    return e;
  }
  function keys(c) {
    if (c.mode === 'walk') return { targets: ['forward', 'back', 'step:*', 'clear', ...(c.pattern ? ['repeat'] : []), ...(c.second != null ? ['origin:first', 'origin:second', 'origin:*'] : [])], events: ['stepped', 'returned', 'cleared', ...(c.pattern ? ['repeated'] : []), ...(c.goal != null ? ['goal'] : []), ...(c.second != null ? ['origin:first', 'origin:second'] : [])] };
    if (c.mode === 'trip') return { targets: ['slider:time'], events: ['moved', ...c.legs.map((_, i) => 'leg:' + (i + 1)), 'returned'] };
    if (c.mode === 'run') return { targets: ['play', 'slider:v0', 'slider:a', 'slider:*'], events: ['v0:*', 'a:*', 'ran', 'ran:steady', 'ran:faster', 'ran:slower', 'ran:turned'] };
    if (c.mode === 'strobe') return { targets: ['flash', 'clear', 'slider:tau'], events: ['flashed', ...[1, 2, 3, 4, 5, 6].map((n) => 'flashed:' + n), 'cleared', 'tau:*'] };
    return { targets: ['drive', 'slider:v', 'slider:a', 'slider:tr', 'slider:*', 'clear'], events: ['v:*', 'a:*', 'tr:*', 'stopped', 'cleared'] };
  }
  const css = `
.lnm { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); max-width: 640px; margin: 0 auto; } .lnm > * { flex: 0 0 auto; }
.lnm svg { width: 100%; display: block; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; }
.lnm-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.lnm button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 14px; font: inherit; font-weight: 700; cursor: pointer; }
.lnm button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.lnm button.go { background: #C2410C; border-color: #C2410C; color: #fff; }
.lnm label { flex: 1 1 200px; font-weight: 700; font-size: 15px; } .lnm label output { float: right; }
.lnm input { width: 100%; min-height: 44px; accent-color: #C2410C; display: block; }
.lnm-c { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 8px; }
.lnm-c div { border: 1.5px solid var(--line); border-radius: 14px; padding: 8px 10px; background: var(--surface); font-size: 14px; } .lnm-c b { display: block; font-size: 19px; }
.lnm-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.lnm table { width: 100%; border-collapse: collapse; font-size: 15px; } .lnm td, .lnm th { border-bottom: 1.5px solid var(--line); padding: 6px 4px; text-align: center; }`;
  const txt = (s, x, y, o = {}) => `<text x="${x}" y="${y}" font-size="${o.s || 13}" font-weight="700" text-anchor="${o.a || 'middle'}" fill="${o.f || INK}">${s}</text>`;
  const ln = (x1, y1, x2, y2, c = INK, w = 2, d = '') => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${d ? ` stroke-dasharray="${d}"` : ''}/>`;
  const arrow = (x1, y1, x2, y2, c, w = 4) => { const L = Math.hypot(x2 - x1, y2 - y1); if (L < 3) return `<circle cx="${x1}" cy="${y1}" r="4" fill="${c}"/>`; const ux = (x2 - x1) / L, uy = (y2 - y1) / L, h = Math.min(10, L * 0.6), bx = x2 - ux * h, by = y2 - uy * h; return ln(x1, y1, bx, by, c, w) + `<path d="M${x2} ${y2}L${bx - uy * 6} ${by + ux * 6}L${bx + uy * 6} ${by - ux * 6}Z" fill="${c}"/>`; };
  const person = (x, y) => `<circle cx="${x}" cy="${y - 30}" r="6" fill="${SA}"/>` + ln(x, y - 24, x, y - 11, SA, 4) + ln(x, y - 11, x - 6, y, SA, 3) + ln(x, y - 11, x + 6, y, SA, 3) + ln(x - 7, y - 19, x + 7, y - 19, SA, 3);
  const house = (x, y) => `<path d="M${x - 11} ${y}V${y - 14}L${x} ${y - 25}L${x + 11} ${y - 14}V${y}Z" fill="#E3EEF9" stroke="${SK}" stroke-width="2"/>`;
  const tree = (x, y) => ln(x, y, x, y - 14, DP, 4) + `<circle cx="${x}" cy="${y - 22}" r="11" fill="#E4F3EA" stroke="${TE}" stroke-width="2"/>`;
  const car = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s || 1} 1)"><path d="M-17 -5V-12H-10L-5 -19H7L12 -12H17V-5Z" fill="#FBF1D3" stroke="${DP}" stroke-width="2"/><circle cx="-9" cy="-4" r="4" fill="${INK}"/><circle cx="9" cy="-4" r="4" fill="${INK}"/></g>`;

  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), still = () => window.NCA_LIB.reducedMotion();
    let dead = false, raf = 0, timer = 0;
    const btn = (k, s, o = {}) => `<button type="button" data-key="${k}"${o.go ? ' class="go"' : ''}${o.on == null ? '' : ` aria-pressed="${!!o.on}"`}>${s}</button>`;
    const slider = (k, name, min, max, step, v, unit) => `<label>${name}<output data-out="${k}">${num(v, 2)} ${unit}</output><input type="range" data-key="slider:${k}" min="${min}" max="${max}" step="${step}" value="${v}" aria-label="${name}"></label>`;
    const card = (n, v, col) => `<div><span>${n}</span><b style="${col ? 'border-left:6px solid ' + col + ';padding-left:8px' : ''}">${v}</b></div>`;
    const shell = (svgH, controls, label) => { root.innerHTML = `<div class="lnm"><svg viewBox="0 0 360 ${svgH}" role="img" aria-label="${label}"></svg><div class="lnm-row">${controls}</div><div class="lnm-c"></div><div class="lnm-t"></div><p class="lnm-note" aria-live="polite"></p></div>`; };
    const $ = (s) => root.querySelector(s);
    const set = (s, h) => { $(s).innerHTML = h; };
    const out = (k, v, u) => { const o = root.querySelector(`[data-out="${k}"]`); if (o) o.textContent = `${num(v, 2)} ${u}`; };
    const animate = (ms, frame, end) => { cancelAnimationFrame(raf); if (still()) { frame(1); end(); return; } const t0 = performance.now(); const f = (now) => { if (dead) return; const p = Math.min(1, (now - t0) / ms); frame(p); if (p < 1) raf = requestAnimationFrame(f); else end(); }; raf = requestAnimationFrame(f); };
    let act = () => {}, slide = () => {}, slid = () => {};

    if (c.mode === 'walk') {
      const S = { xs: [0], o: 0, busy: false, won: false };
      const X = (x) => 24 + (x - c.min) / (c.max - c.min) * 312;
      shell(330, [btn('back', '− 1 m'), btn('forward', '+ 1 m'), c.pattern ? btn('repeat', t('Pattern', 'पैटर्न') + ' ' + c.pattern.map((p) => (p > 0 ? '+' : '−') + Math.abs(p)).join(', '), { go: 1 }) : '', btn('clear', t('Start again', 'फिर से शुरू'))].join('') + (c.second != null ? btn('origin:first', t('Origin: house', 'मूल बिंदु: घर'), { on: true }) + btn('origin:second', t('Origin: tree', 'मूल बिंदु: पेड़'), { on: false }) : ''), t('A walk on a straight line and its position–time graph', 'सीधी रेखा पर चलना और उसका स्थिति–समय ग्राफ़'));
      const x = () => S.xs[S.xs.length - 1];
      const draw = () => {
        const n = S.xs.length - 1, cur = x(), path = n, step = (c.max - c.min) > 14 ? 5 : 2; let g = '';
        g += ln(14, 84, 346, 84, INK, 3); for (let i = c.min; i <= c.max; i++) { const lab = (i - S.o) % step === 0; g += ln(X(i), 84, X(i), lab ? 92 : 88, INK, lab ? 2 : 1); if (lab) g += txt(num(i - S.o), X(i), 106, { f: i === S.o ? DP : INK }); }
        g += house(X(0), 84); if (c.second != null) g += tree(X(c.second), 84); if (c.goal != null) g += `<path d="M${X(c.goal) - 7} 84V97H${X(c.goal) + 7}V84" fill="${INK}"/>`;
        g += person(X(cur), 84);
        // the path, one line lower for each turn
        let y = 118, from = 0, d = 0; for (let i = 1; i <= n; i++) { const e = Math.sign(S.xs[i] - S.xs[i - 1]); if (d && e !== d) { g += ln(X(from), y, X(S.xs[i - 1]), y, SA, 3); from = S.xs[i - 1]; y = Math.min(y + 4, 146); } d = e; } if (n) g += ln(X(from), y, X(cur), y, SA, 3);
        g += arrow(X(0), 158, X(cur), 158, TE, 4);
        const T = Math.max(10, n), gx = (k) => 44 + k / T * 296, gy = (v) => 312 - (v - c.min) / (c.max - c.min) * 118;
        g += ln(44, 190, 44, 314, INK, 1.5) + ln(44, gy(S.o), 344, gy(S.o), INK, 1.5) + txt('x (m)', 44, 184, { s: 13, a: 'start' }) + txt('t (s)', 344, gy(S.o) - 6, { a: 'end' }) + txt(num(c.max - S.o), 38, 198, { a: 'end' }) + txt('0', 38, gy(S.o) + 4, { a: 'end' });
        if (c.goal != null) g += ln(44, gy(c.goal), 344, gy(c.goal), RE, 1.5, '4 5');
        g += `<path d="M${S.xs.map((v, k) => `${gx(k).toFixed(1)} ${gy(v).toFixed(1)}`).join('L')}" fill="none" stroke="${SK}" stroke-width="3" stroke-linejoin="round"/><circle cx="${gx(n)}" cy="${gy(cur)}" r="5" fill="${SK}"/>`;
        $('svg').innerHTML = g;
        set('.lnm-c', card(t('Position x', 'स्थिति x'), num(cur - S.o) + ' m', SK) + card(t('Path length', 'पथ-लंबाई'), path + ' m', SA) + card(t('Displacement', 'विस्थापन'), num(cur) + ' m', TE) + card(t('Time', 'समय'), n + ' s'));
        set('.lnm-note', S.won ? t(`The pit is reached after ${n} s.`, `गड्ढा ${n} s बाद आता है।`) : !n ? t('Each step is 1 m and takes 1 s.', 'हर क़दम 1 m का है और 1 s लेता है।') : cur === 0 ? t('Back at the start: displacement 0, path length not 0.', 'वापस शुरुआत पर: विस्थापन 0 है, पथ-लंबाई 0 नहीं।') : path === Math.abs(cur) ? t('No turn yet, so path length = size of displacement.', 'अभी मुड़े नहीं, इसलिए पथ-लंबाई = विस्थापन का परिमाण।') : t('After a turn, path length is larger than the displacement.', 'मुड़ने के बाद पथ-लंबाई विस्थापन से ज़्यादा हो जाती है।'));
        root.querySelectorAll('[aria-pressed]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.key === 'origin:first') === (S.o === 0))));
      };
      const step = (d) => { const nx = x() + d; if (nx < c.min || nx > c.max || S.won || S.xs.length > 120) return false; S.xs.push(nx); if (c.goal === nx) S.won = true; return true; };
      act = (k) => {
        if (k.startsWith('origin:')) { S.o = k === 'origin:first' ? 0 : c.second; draw(); api.emit(k); return; }
        if (S.busy) return;
        if (k === 'clear') { S.xs = [0]; S.won = false; draw(); api.emit('cleared'); return; }
        if (k === 'forward' || k === 'back') { if (step(k === 'forward' ? 1 : -1)) { draw(); api.emit('stepped'); if (x() === 0) api.emit('returned'); if (S.won) { api.record(S.xs.length - 1 + ' s'); api.emit('goal'); } } return; }
        const q = c.pattern.flatMap((p) => Array(Math.abs(p)).fill(Math.sign(p))); S.busy = true;
        const end = () => { S.busy = false; draw(); api.emit('repeated'); if (S.won) { api.record(S.xs.length - 1 + ' s'); api.celebrate(); api.emit('goal'); } };
        const next = () => { if (dead) return; if (!q.length || !step(q.shift())) { end(); return; } if (still()) { next(); return; } draw(); timer = setTimeout(next, 130); };
        next();
      };
      draw();
    }

    if (c.mode === 'trip') {
      const L = c.legs, ends = L.reduce((a, l) => a.concat(a[a.length - 1] + l.t), [0]), TT = ends[ends.length - 1];
      const at = (m) => { let x = 0, p = 0; L.forEach((l, i) => { const d = Math.max(0, Math.min(l.t, m - ends[i])); x += l.v * d / 60; p += Math.abs(l.v) * d / 60; }); return { x, p }; };
      const K = ends.map((m) => at(m).x), lo = Math.min(...K, 0), hi = Math.max(...K, 0.1), S = { m: 0 };
      const X = (v) => 40 + (v - lo) / (hi - lo) * 280, gx = (m) => 50 + m / TT * 290, gy = (v) => 300 - (v - lo) / (hi - lo) * 150;
      shell(342, slider('time', t('Time', 'समय'), 0, TT, 1, 0, 'min'), t('A journey and its position–time graph', 'एक सफ़र और उसका स्थिति–समय ग्राफ़'));
      const draw = () => {
        const { x, p } = at(S.m), h = S.m / 60, sp = h ? p / h : 0, ve = h ? x / h : 0; let g = ln(20, 70, 340, 70, INK, 3) + house(X(0), 70);
        const far = Math.abs(hi) >= Math.abs(lo) ? hi : lo; g += `<rect x="${X(far) - 12}" y="48" width="24" height="22" fill="#FBF1D3" stroke="${DP}" stroke-width="2"/><path d="M${X(far) - 15} 48H${X(far) + 15}L${X(far) + 11} 40H${X(far) - 11}Z" fill="${DP}"/>` + person(X(x), 70) + txt('0', X(0), 88) + txt(num(far, 2) + ' km', X(far), 88) + arrow(X(0), 104, X(x), 104, TE);
        g += ln(50, 138, 50, 306, INK, 1.5) + ln(50, gy(0), 346, gy(0), INK, 1.5) + txt('x (km)', 50, 132, { a: 'start' }) + txt('t (min)', 200, 334);
        ends.slice(1).forEach((m) => { g += ln(gx(m), gy(0) - 3, gx(m), gy(0) + 3) + txt(m, gx(m), gy(0) + 17 > 318 ? 317 : gy(0) + 17, { a: m === TT ? 'end' : 'middle' }); });
        const pts = [[0, 0], ...ends.slice(1).filter((m) => m < S.m).map((m) => [m, at(m).x]), [S.m, x]];
        g += `<path d="M${ends.map((m) => gx(m) + ' ' + gy(at(m).x)).join('L')}" fill="none" stroke="${LN}" stroke-width="3"/><path d="M${pts.map((q) => gx(q[0]) + ' ' + gy(q[1])).join('L')}" fill="none" stroke="${SK}" stroke-width="3.5"/>`;
        if (S.m) g += ln(gx(0), gy(0), gx(S.m), gy(x), TE, 3, '6 6'); g += `<circle cx="${gx(S.m)}" cy="${gy(x)}" r="5.5" fill="${SK}"/>`;
        $('svg').innerHTML = g; out('time', S.m, 'min');
        set('.lnm-c', card(t('Path length', 'पथ-लंबाई'), num(p, 2) + ' km', SA) + card(t('Displacement', 'विस्थापन'), num(x, 2) + ' km', TE) + card(t('Average speed', 'औसत चाल'), S.m ? num(sp, 2) + ' km/h' : '–', SA) + card(t('Average velocity', 'औसत वेग'), S.m ? num(ve, 2) + ' km/h' : '–', TE));
        set('.lnm-note', !S.m ? t('Slide the time forward.', 'समय को आगे खिसकाओ।') : Math.abs(p - Math.abs(x)) < 1e-9 ? t('No turn yet: average speed = size of average velocity. The dashed line has this slope.', 'अभी मुड़े नहीं: औसत चाल = औसत वेग का परिमाण। टूटी लाइन की ढाल यही है।') : Math.abs(x) < 1e-6 ? t('Home again: average velocity 0, average speed not 0. The dashed line is flat.', 'फिर घर: औसत वेग 0, औसत चाल 0 नहीं। टूटी लाइन सपाट है।') : t('After the turn, average speed is larger than the size of average velocity.', 'मुड़ने के बाद औसत चाल, औसत वेग के परिमाण से ज़्यादा है।'));
      };
      slide = (k, v) => { S.m = v; draw(); };
      slid = () => { api.emit('moved'); ends.slice(1).forEach((m, i) => { if (S.m === m) api.emit('leg:' + (i + 1)); }); const q = at(S.m); if (S.m && Math.abs(q.x) < 1e-6 && q.p > 0) api.emit('returned'); };
      draw();
    }

    if (c.mode === 'run') {
      const S = { v0: c.v0, a: c.a, t: 0, done: false };
      shell(434, btn('play', t('Run 5 s', '5 s चलाओ'), { go: 1 }) + slider('v0', t('Starting velocity v₀', 'शुरुआती वेग v₀'), -10, 10, 1, S.v0, 'm/s') + slider('a', t('Acceleration a', 'त्वरण a'), -4, 4, 0.5, S.a, 'm/s²'), t('An object on a line with its position, velocity and acceleration graphs', 'रेखा पर एक चीज़ और उसके स्थिति, वेग और त्वरण के ग्राफ़'));
      const x = (s) => S.v0 * s + S.a * s * s / 2, v = (s) => S.v0 + S.a * s;
      const draw = () => {
        const tv = S.a ? -S.v0 / S.a : -1, xs = [0, x(RUN), tv > 0 && tv < RUN ? x(tv) : 0], m = Math.max(10, ...xs.map(Math.abs)), X = (p) => 180 + p / m * 150; let g = '';
        g += ln(14, 70, 346, 70, INK, 3) + ln(180, 64, 180, 76) + txt('0', 180, 90) + txt(num(m, 0) + ' m', X(m), 90, { a: 'middle' }) + txt('−' + num(m, 0) + ' m', X(-m), 90);
        const px = X(x(S.t)), vv = v(S.t); g += car(px, 70, vv < 0 || (vv === 0 && S.v0 < 0) ? -1 : 1); if (Math.abs(vv) > 0.05) g += arrow(px, 42, px + vv * 3, 42, TE) + txt('v', px + vv * 3 + Math.sign(vv) * 9, 46, { f: TE, s: 15 }); if (S.a) g += arrow(px, 22, px + S.a * 9, 22, RE) + txt('a', px + S.a * 9 + Math.sign(S.a) * 9, 26, { f: RE, s: 15 });
        [['x (m)', x, SK, m, 106], ['v (m/s)', v, TE, Math.max(10, Math.abs(v(RUN))), 216], ['a (m/s²)', () => S.a, RE, 4, 326]].forEach(([n, f, col, M, y0]) => {
          const gx = (s) => 54 + s / RUN * 284, gy = (q) => y0 + 48 - q / M * 40;
          if (n[0] === 'v') { const N = 50; for (let i = 0; i < N * S.t / RUN - 1e-9; i++) { const s = (i + .5) * RUN / N, pr = v(s) * S.a; if (pr) g += `<rect x="${gx(i * RUN / N)}" y="${y0 + 92}" width="${284 / N + .4}" height="8" fill="${pr > 0 ? TE : RE}"/>`; } }
          g += ln(54, y0 + 6, 54, y0 + 90, INK, 1.5) + ln(54, y0 + 48, 344, y0 + 48, INK, 1.5) + txt(n, 62, y0 + 13, { a: 'start', f: col }) + txt(num(M, 0), 48, y0 + 13, { a: 'end' }) + txt('−' + num(M, 0), 48, y0 + 92, { a: 'end' }) + txt('5 s', 344, y0 + 62, { a: 'end' });
          if (S.t) { let d = ''; for (let i = 0; i <= 50; i++) { const s = S.t * i / 50; d += (i ? 'L' : 'M') + gx(s).toFixed(1) + ' ' + gy(f(s)).toFixed(1); } g += `<path d="${d}" fill="none" stroke="${col}" stroke-width="3"/>`; } g += `<circle cx="${gx(S.t)}" cy="${gy(f(S.t))}" r="5" fill="${col}"/>`;
        });
        $('svg').innerHTML = g; set('.lnm-c', card('t', num(S.t, 1) + ' s') + card('x', num(x(S.t), 1) + ' m', SK) + card('v', num(v(S.t), 1) + ' m/s', TE) + card('a', num(S.a, 1) + ' m/s²', RE));
        const kd = kind(); set('.lnm-note', !S.done ? t('Green strip under v–t: speeding up. Red strip: slowing down.', 'v–t के नीचे हरी पट्टी: तेज़ हो रही है। लाल पट्टी: धीमी हो रही है।') : { steady: t('a = 0: the velocity never changes.', 'a = 0: वेग कभी नहीं बदलता।'), faster: t('v and a have the same sign all the time, so it speeds up.', 'v और a का चिह्न हर समय एक जैसा है, इसलिए यह तेज़ होती है।'), slower: t('v and a have opposite signs, so it slows down.', 'v और a के चिह्न उल्टे हैं, इसलिए यह धीमी होती है।'), turned: t(`v and a start with opposite signs: it slows down, stops for an instant at ${num(tv, 2)} s, then speeds up the other way.`, `v और a के चिह्न शुरू में उल्टे हैं: यह धीमी होती है, ${num(tv, 2)} s पर एक पल रुकती है, फिर दूसरी तरफ़ तेज़ होती है।`) }[kd]);
      };
      const kind = () => (!S.a ? 'steady' : S.v0 * S.a >= 0 ? 'faster' : v(RUN) * S.v0 < 0 ? 'turned' : 'slower');
      act = () => { S.done = false; animate(3600, (p) => { S.t = p * RUN; draw(); }, () => { S.done = true; draw(); api.record(`v0=${S.v0}, a=${S.a}: ${kind()}`); api.emit('ran'); api.emit('ran:' + kind()); }); };
      slide = (k, q) => { cancelAnimationFrame(raf); S[k] = q; S.t = 0; S.done = false; out(k, q, k === 'a' ? 'm/s²' : 'm/s'); draw(); };
      slid = (k, q) => api.emit(k + ':' + q);
      draw();
    }

    if (c.mode === 'strobe') {
      const S = { n: 0, tau: 0.2, f: 0 };
      shell(392, btn('flash', t('Next flash', 'अगला फ़्लैश'), { go: 1 }) + btn('clear', t('Start again', 'फिर से शुरू')) + slider('tau', t('Time between flashes τ', 'दो फ़्लैश के बीच का समय τ'), 0.1, 0.3, 0.05, S.tau, 's'), t('A falling ball seen at equal times', 'गिरती गेंद, बराबर समय पर दिखती हुई'));
      const Y = (n) => 24 + n * n * 9.6;
      const draw = () => {
        let g = ln(150, 24, 150, 372, LN, 2); for (let i = 0; i <= 36; i++) g += ln(144, 24 + i * 9.6, 156, 24 + i * 9.6, i % 5 ? LN : INK, 1.5);
        for (let i = 0; i <= S.n; i++) g += `<circle cx="110" cy="${Y(i)}" r="8" fill="${i === S.n ? SA : '#FBF1D3'}" stroke="${DP}" stroke-width="2"/>` + txt(i ? i + 'τ' : '0', 82, Y(i) + (i ? (i === 1 ? 11 : 5) : 0), { a: 'end', s: 14 });
        if (S.f > 0) g += `<circle cx="110" cy="${Y(S.f)}" r="8" fill="${SA}" stroke="${DP}" stroke-width="2"/>`;
        for (let i = 1; i <= S.n; i++) { const a = Y(i - 1), b = Y(i); g += `<rect x="172" y="${a + 1.5}" width="16" height="${b - a - 3}" rx="3" fill="${['#E3EEF9', '#E4F3EA', '#FBF1D3', '#EFE9FB', '#FBE6E3', '#E3EEF9'][i - 1]}" stroke="${INK}" stroke-width="1.5"/>`; g += txt(String(2 * i - 1), 206, (a + b) / 2 + 5, { s: 17, f: DP }); }
        const u = G * S.tau * S.tau / 2; $('svg').innerHTML = g + txt(t('1 unit =', '1 यूनिट ='), 290, 36) + txt(num(u * 100, 1) + ' cm', 290, 56, { s: 16 });
        set('.lnm-t', S.n ? `<table><tr><th>${t('Interval', 'अंतराल')}</th>${Array.from({ length: S.n }, (_, i) => `<td>${i + 1}</td>`).join('')}</tr><tr><th>${t('Fall in it', 'इसमें गिरी')}</th>${Array.from({ length: S.n }, (_, i) => `<td><b>${2 * i + 1}</b></td>`).join('')}</tr><tr><th>${t('Total fall', 'कुल गिरी')}</th>${Array.from({ length: S.n }, (_, i) => `<td>${(i + 1) ** 2}</td>`).join('')}</tr></table>` : '');
        set('.lnm-note', S.n ? t(`After ${S.n}τ the ball has fallen ${S.n * S.n} units = ${num(u * S.n * S.n, 2)} m, and its speed is ${num(G * S.tau * S.n, 2)} m/s.`, `${S.n}τ के बाद गेंद ${S.n * S.n} यूनिट = ${num(u * S.n * S.n, 2)} m गिर चुकी है, और उसकी चाल ${num(G * S.tau * S.n, 2)} m/s है।`) : t('The ball is held at rest. Each flash shows where it is after one more τ.', 'गेंद रुकी हुई है। हर फ़्लैश दिखाता है कि एक और τ के बाद वह कहाँ है।'));
        out('tau', S.tau, 's');
      };
      act = (k) => {
        if (S.f) return;
        if (k === 'clear') { S.n = 0; draw(); api.emit('cleared'); return; }
        if (S.n >= 6) { api.toast(api.t(t2('The ball has reached the bottom. Start again.', 'गेंद नीचे पहुँच गई। फिर से शुरू करो।'))); return; }
        const n = S.n; animate(500, (p) => { S.f = p < 1 ? n + p : 0; draw(); }, () => { S.f = 0; S.n = n + 1; draw(); api.emit('flashed'); api.emit('flashed:' + S.n); });
      };
      slide = (k, q) => { S.tau = q; draw(); }; slid = (k, q) => api.emit('tau:' + q);
      draw();
    }

    if (c.mode === 'stop') {
      const S = { v: c.v, a: c.a, tr: c.tr, p: 0, log: [] };
      shell(176, btn('drive', t('See the danger!', 'ख़तरा दिखा!'), { go: 1 }) + btn('clear', t('Clear the table', 'टेबल साफ़ करो')) + slider('v', t('Speed v₀', 'चाल v₀'), 5, 40, 5, S.v, 'm/s') + slider('a', t('Deceleration a', 'मंदन a'), 2, 10, 1, S.a, 'm/s²') + slider('tr', t('Reaction time', 'प्रतिक्रिया काल'), 0, 2, 0.1, S.tr, 's'), t('A car reacts, brakes and stops', 'कार: प्रतिक्रिया, ब्रेक और रुकना'));
      const draw = () => {
        const d1 = S.v * S.tr, d2 = S.v * S.v / (2 * S.a), D = d1 + d2, M = Math.max(50, Math.ceil(D / 50) * 50), X = (q) => 26 + q / M * 304, T = S.tr + S.v / S.a, tt = S.p * T;
        const x = tt <= S.tr ? S.v * tt : d1 + S.v * (tt - S.tr) - S.a * (tt - S.tr) ** 2 / 2;
        let g = ln(14, 74, 346, 74, INK, 3); for (let i = 0; i <= 5; i++) g += ln(X(M * i / 5), 74, X(M * i / 5), 80) + txt(num(M * i / 5, 0), X(M * i / 5), 96);
        g += `<rect x="${X(0)}" y="108" width="${Math.max(0, X(Math.min(x, d1)) - X(0))}" height="24" fill="#FBF1D3" stroke="${DP}" stroke-width="2"/><rect x="${X(d1)}" y="108" width="${Math.max(0, X(Math.max(x, d1)) - X(d1))}" height="24" fill="#FBE6E3" stroke="${RE}" stroke-width="2"/>` + car(X(x), 74) + txt(t('metres', 'मीटर'), 346, 62, { a: 'end' });
        if (S.p === 1) g += txt(t('reacting', 'प्रतिक्रिया') + ' ' + num(d1, 1) + ' m', 26, 156, { a: 'start', f: DP, s: 14 }) + txt(t('braking', 'ब्रेक') + ' ' + num(d2, 1) + ' m', 334, 156, { a: 'end', f: RE, s: 14 });
        $('svg').innerHTML = g;
        set('.lnm-c', card(t('Speed in km/h', 'km/h में चाल'), num(S.v * 3.6, 0)) + card(t('Stopping distance', 'अवरोधन दूरी'), S.p === 1 ? num(D, 1) + ' m' : '–', RE));
        set('.lnm-t', S.log.length ? `<table><tr><th>v₀</th><th>a</th><th>${t('reacting', 'प्रतिक्रिया')}</th><th>${t('braking', 'ब्रेक')}</th><th>${t('total', 'कुल')}</th></tr>${S.log.map((r) => `<tr>${r.map((q, i) => `<td>${num(q, 1)}${i > 1 ? ' m' : ''}</td>`).join('')}</tr>`).join('')}</table>` : '');
        set('.lnm-note', S.p === 1 ? t('While reacting the car keeps its full speed. Only then do the brakes work.', 'प्रतिक्रिया के दौरान कार पूरी चाल से चलती रहती है। ब्रेक उसके बाद ही काम करते हैं।') : t('Set the speed, the brakes and the reaction time. Then press the orange button.', 'चाल, ब्रेक और प्रतिक्रिया काल तय करो। फिर नारंगी बटन दबाओ।'));
      };
      act = (k) => { if (k === 'clear') { S.log = []; S.p = 0; draw(); api.emit('cleared'); return; } const r = [S.v, S.a, S.v * S.tr, S.v * S.v / (2 * S.a)]; r.push(r[2] + r[3]); animate(2200, (p) => { S.p = p; draw(); }, () => { S.log = [...S.log, r].slice(-4); draw(); api.record(`${S.v} m/s: ${num(r[4])} m`); api.emit('stopped'); }); };
      slide = (k, q) => { cancelAnimationFrame(raf); S[k] = q; S.p = 0; out(k, q, k === 'v' ? 'm/s' : k === 'a' ? 'm/s²' : 's'); draw(); };
      slid = (k, q) => api.emit(k + ':' + q);
      draw();
    }

    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead) return; const k = b.dataset.key; if (!api.allowed(k) && !((k === 'forward' || k === 'back') && api.allowed('step:' + k))) { api.nudge(k); return; } act(k); };
    root.querySelectorAll('input').forEach((i) => { i.dataset.was = i.value; });
    const input = (ev) => { const i = ev.target, k = i.dataset.key; if (!k || dead) return; if (!api.allowed(k)) { i.value = i.dataset.was; api.nudge(k); return; } i.dataset.was = i.value; slide(k.slice(7), +i.value); };
    const change = (ev) => { const i = ev.target, k = i.dataset.key; if (!k || dead || !api.allowed(k)) return; slid(k.slice(7), +i.value); };
    root.addEventListener('click', click); root.addEventListener('input', input); root.addEventListener('change', change);
    return { destroy() { dead = true; cancelAnimationFrame(raf); clearTimeout(timer); root.removeEventListener('click', click); root.removeEventListener('input', input); root.removeEventListener('change', change); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'linemotion', css, validate, keys, mount, demo: { mode: 'run', v0: 8, a: -2 },
    meta: {
      id: 'linemotion', colour: '#0369A1', tier: 'medium', name: t2('Line motion bench', 'सीधी रेखा की गति बेंच'),
      about: t2('Walk, travel, speed up, fall and brake along one line, and watch position, velocity and acceleration together.', 'एक सीधी रेखा पर चलो, सफ़र करो, तेज़ हो, गिरो और ब्रेक लगाओ, और स्थिति, वेग, त्वरण साथ-साथ देखो।'),
      subjects: 'physics 9–11 (path length and displacement, average velocity, signs of v and a, free fall, stopping distance), maths 7–8 (integers on a line)',
      config: "{ mode: 'walk', min: −10..0, max: 5..30, goal?, pattern?: [steps], second?: place of the second origin } | { mode: 'trip', legs: [{ v: km/h, t: min } ×1–5] } | { mode: 'run', v0: −10..10, a: −4..4 } | { mode: 'strobe' } | { mode: 'stop', v: 5..40, a: 2..10, tr: 0..2 }",
      targets: ['forward', 'back', 'step:*', 'repeat', 'origin:<first|second>', 'clear', 'play', 'flash', 'drive', 'slider:<time|v0|a|tau|v|tr>'],
      events: ['stepped', 'returned', 'repeated', 'goal', 'origin:<first|second>', 'moved', 'leg:<n>', 'ran', 'ran:<steady|faster|slower|turned>', 'flashed', 'flashed:<n>', 'stopped', 'cleared', '<slider>:<value>'],
      notes: 'Positions, distances and times come from the equations of motion with constant acceleration; g = 9.8 m/s², no air. A slider event fires when the child lets go. step:* allows both step buttons.',
    },
  });
})();
