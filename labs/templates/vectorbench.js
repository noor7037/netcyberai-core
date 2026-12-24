// Template: Vector bench. Arrows on a grid whose tips are dragged (or moved with the arrow keys). Every sum, component and
// angle is computed from the two whole-number coordinates of each tip, so the drawing and the numbers always agree.
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const INK = '#1C1B1A', SA = '#E8702A', DP = '#C2410C', TE = '#0F766E', PL = '#6D28D9', RE = '#B42318', SK = '#0369A1', LN = '#E7E1D6', GR = '#E4F3EA', YE = '#FBF1D3', VI = '#EFE9FB', BL = '#FBE6E3', BU = '#E3EEF9';
  const RAD = Math.PI / 180, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const num = (x, d = 1) => { let s = (Math.abs(x) < 1e-9 ? 0 : x).toFixed(d); if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, ''); return s === '-0' ? '0' : s.replace('-', '−'); };
  const f1 = (x) => (Math.round(x * 10) / 10).toString();
  const txt = (s, x, y, o = {}) => `<text x="${f1(x)}" y="${f1(y)}" font-size="${o.s || 14}" font-weight="700" text-anchor="${o.a || 'middle'}" fill="${o.f || INK}">${s}</text>`;
  const ln = (x1, y1, x2, y2, c = INK, w = 2, d = '') => `<path d="M${f1(x1)} ${f1(y1)}L${f1(x2)} ${f1(y2)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${d ? ` stroke-dasharray="${d}"` : ''}/>`;
  const dot = (x, y, r, f, s = 'none') => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${f}" stroke="${s}" stroke-width="2"/>`;
  const box = (x, y, w, h, f, s, r = 3) => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(Math.max(0, w))}" height="${f1(Math.max(0, h))}" rx="${r}" fill="${f}" stroke="${s}" stroke-width="2"/>`;
  // an arrow with its own head; nothing is drawn when it is too short to have a direction
  const arr = (x1, y1, x2, y2, c, w = 4) => { const L = Math.hypot(x2 - x1, y2 - y1); if (L < 2) return ''; const u = (x2 - x1) / L, v = (y2 - y1) / L, h = Math.min(12, L * 0.6), bx = x2 - u * h, by = y2 - v * h; return ln(x1, y1, bx, by, c, w) + `<path d="M${f1(x2)} ${f1(y2)}L${f1(bx - v * 6)} ${f1(by + u * 6)}L${f1(bx + v * 6)} ${f1(by - u * 6)}Z" fill="${c}"/>`; };
  const U = 20, O = [180, 160]; // pixels in one unit; the common origin
  const px = (v, o = O) => [o[0] + v[0] * U, o[1] - v[1] * U], len = (v) => Math.hypot(v[0], v[1]), sum = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const deg = (v) => { const d = Math.atan2(v[1], v[0]) / RAD; return d < 0 ? d + 360 : d; };
  const grid = () => { let g = ''; for (let i = 0; i <= 18; i++) g += ln(i * U, 0, i * U, 320, i === 9 ? '#B9B2A5' : '#EFEAE0', 1); for (let i = 0; i <= 16; i++) g += ln(0, i * U, 360, i * U, i === 8 ? '#B9B2A5' : '#EFEAE0', 1); return g; };
  const put = (v, c, name, o = O, w = 4, k = 1) => { const a = o, b = px(v, o), L = len(v) || 1; return arr(a[0], a[1], b[0], b[1], c, w) + (len(v) ? txt(name, (a[0] + b[0]) / 2 - k * v[1] / L * 15, (a[1] + b[1]) / 2 - k * v[0] / L * 15 + 5, { f: c, s: 16 }) : ''); };
  const side = (v, r) => (v[0] * r[1] - v[1] * r[0] > 0 ? -1 : 1); // the side of v away from r
  const tip = (v, c, name) => { const L = len(v) || 1, p = px(v); return arr(O[0], O[1], p[0], p[1], c, 5) + txt(name, p[0] + v[0] / L * (10 + name.length * 4), p[1] - v[1] / L * 14 + 5, { f: c, s: 16 }); };
  const snap = (x, y, m) => { const q = (n, k) => Math.max(-k, Math.min(k, Math.round(n))); return [q((x - O[0]) / U, m), q((O[1] - y) / U, m)]; };
  const arc = (o, r, a, b, c) => { const n = 24; let d = ''; for (let i = 0; i <= n; i++) { const q = (a + (b - a) * i / n) * RAD; d += (i ? 'L' : 'M') + f1(o[0] + r * Math.cos(q)) + ' ' + f1(o[1] - r * Math.sin(q)); } return `<path d="${d}" fill="none" stroke="${c}" stroke-width="2"/>`; };
  const between = (a, b) => (len(a) && len(b) ? Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / len(a) / len(b)))) / RAD : 0);
  const MODES = {
    equal: {
      name: t2('A fixed arrow and one you can change', 'एक टिका हुआ तीर और एक जिसे तुम बदल सकते हो'), h: 320, own: { a: [-4, 4, [3, 2]], b: [-8, 8, [2, -1]] }, d: ['b'], dn: { b: t2('Tip of B', 'B का सिरा') }, evs: ['same', 'opposite', 'double', 'perpendicular', 'samesize'],
      o: [140, 260], at: (S) => px(S.b, MODES.equal.o), set: (S, k, x, y) => { const o = MODES.equal.o, q = (v, a, b) => Math.max(a, Math.min(b, Math.round(v))); S.b = [q((x - o[0]) / U, -6, 10), q((o[1] - y) / U, -2, 12)]; },
      ev: (S) => { const { a, b } = S, k = (n) => a[0] * n === b[0] && a[1] * n === b[1], o = []; if (!len(b)) return o; if (k(1)) o.push('same'); if (k(-1)) o.push('opposite'); if (k(2)) o.push('double'); if (a[0] * b[0] + a[1] * b[1] === 0) o.push('perpendicular'); if (Math.abs(len(a) - len(b)) < 1e-9) o.push('samesize'); return o; },
      draw: (S) => { let g = ''; for (let i = 0; i <= 18; i++) g += ln(i * U, 0, i * U, 320, '#EFEAE0', 1); for (let i = 0; i <= 16; i++) g += ln(0, i * U, 360, i * U, '#EFEAE0', 1); const o = MODES.equal.o; return g + dot(60, 120, 4, INK) + dot(o[0], o[1], 4, INK) + put(S.a, DP, 'A', [60, 120]) + put(S.b, SK, 'B', o); },
      cards: (S, t) => [['|A|', num(len(S.a), 2)], ['|B|', num(len(S.b), 2)], [t('Direction of A', 'A की दिशा'), num(deg(S.a), 0) + '°'], [t('Direction of B', 'B की दिशा'), len(S.b) ? num(deg(S.b), 0) + '°' : '–']],
      note: (S, t) => { const { a, b } = S, c = a[0] * b[1] - a[1] * b[0], d = a[0] * b[0] + a[1] * b[1]; if (len(b) && !c) { const k = num((d < 0 ? -1 : 1) * len(b) / len(a), 2); return k === '1' ? t('Same length and same direction: A = B, though they start at different places.', 'लंबाई और दिशा दोनों एक जैसी: A = B, चाहे शुरुआत अलग जगह से हो।') : `B = ${k} × A`; } return Math.abs(len(a) - len(b)) < 1e-9 ? t('Same length, but another direction. A and B are not equal.', 'लंबाई वही, पर दिशा अलग। A और B बराबर नहीं हैं।') : t('Drag the tip of B. The angles are measured from the right, anticlockwise.', 'B का सिरा खींचो। कोण दाईं तरफ़ से, घड़ी की उल्टी दिशा में नापे हैं।'); },
    },
    add: {
      name: t2('Two arrows on a grid and their sum', 'जाल पर दो तीर और उनका जोड़'), h: 320, own: { a: [-4, 4, [3, 1]], b: [-4, 4, [1, 3]] }, d: ['a', 'b'], dn: { a: t2('Tip of A', 'A का सिरा'), b: t2('Tip of B', 'B का सिरा') },
      b: [{ k: 'tri', n: t2('Head to tail', 'सिरे से पूँछ'), show: 'tri', e: 'shown:tri' }, { k: 'par', n: t2('Parallelogram', 'समांतर चतुर्भुज'), show: 'par', e: 'shown:par' }, { k: 'sub', n: t2('A − B', 'A − B'), show: 'sub', e: 'shown:sub' }],
      evs: ['null', 'longest', 'right', 'shortest'], at: (S, k) => px(S[k]), set: (S, k, x, y) => { S[k] = snap(x, y, 4); },
      ev: (S) => { const R = sum(S.a, S.b), L = len(R), A = len(S.a), B = len(S.b), o = []; if (!A || !B) return o; if (L < 1e-9) o.push('null'); if (Math.abs(L - A - B) < 1e-9) o.push('longest'); if (Math.abs(L - Math.abs(A - B)) < 1e-9) o.push('shortest'); if (Math.abs(S.a[0] * S.b[0] + S.a[1] * S.b[1]) < 1e-9) o.push('right'); return o; },
      draw: (S) => { const m = [-S.b[0], -S.b[1]], sub = S.show === 'sub', R = sum(S.a, sub ? m : S.b); let g = grid();
        if (S.show === 'par') { const A = px(S.a), B = px(S.b), C = px(R); g += `<path d="M${O.join(' ')}L${A.join(' ')}L${C.join(' ')}L${B.join(' ')}Z" fill="${GR}"/>` + ln(A[0], A[1], C[0], C[1], SK, 2, '6 5') + ln(B[0], B[1], C[0], C[1], DP, 2, '6 5'); }
        const k = side(S.a, R); g += put(S.a, DP, 'A', O, 4, S.show ? k : side(S.a, S.b)) + put(S.b, SK, S.show === 'tri' ? '' : 'B', O, 4, (S.a[0] * S.b[1] === S.a[1] * S.b[0] ? -1 : 1) * side(S.b, S.show ? R : S.a)); if (S.show === 'tri') g += put(S.b, SK, 'B', px(S.a), 4, side(S.b, [-S.a[0], -S.a[1]])); if (sub) g += put(m, PL, '−B', px(S.a), 4, side(m, [-S.a[0], -S.a[1]]));
        return g + (S.show && len(R) ? tip(R, TE, sub ? 'A − B' : 'R') : ''); },
      cards: (S, t) => { const sub = S.show === 'sub', R = sum(S.a, sub ? [-S.b[0], -S.b[1]] : S.b); return [['|A|', num(len(S.a), 2)], ['|B|', num(len(S.b), 2)], [sub ? '|A − B|' : '|A + B|', S.show ? num(len(R), 2) : '–'], [t('Angle between', 'बीच का कोण'), num(between(S.a, S.b), 0) + '°']]; },
      note: (S, t) => (!S.show ? t('Drag the orange tips. Then choose a way to join the arrows.', 'नारंगी सिरे खींचो। फिर तीर जोड़ने का तरीक़ा चुनो।') : S.show === 'tri' ? t('B is moved, without turning, so that its tail sits on the head of A. R goes from the first tail to the last head.', 'B को बिना घुमाए खिसकाया, ताकि उसकी पूँछ A के सिरे पर हो। R पहली पूँछ से आख़िरी सिरे तक जाता है।') : S.show === 'par' ? t('Both tails stay together. R is the diagonal from the common tail.', 'दोनों पूँछें साथ हैं। R उसी जगह से निकलने वाला विकर्ण है।') : t('A − B is A plus the reversed arrow −B.', 'A − B का मतलब है A में उल्टा तीर −B जोड़ना।')),
    },
    resolve: {
      name: t2('An arrow and its two components', 'एक तीर और उसके दो घटक'), h: 320, own: { a: [-7, 7, [4, 3]], tilt: [0, 60, 0] }, d: ['a'], dn: { a: t2('Tip of A', 'A का सिरा') },
      s: [{ k: 'tilt', n: t2('Turn the axes', 'अक्ष घुमाओ'), r: [0, 60, 5], u: '°' }], keep: true, evs: ['xzero', 'yzero', 'equal', 'negative'], at: (S) => px(S.a), set: (S, k, x, y) => { S.a = snap(x, y, 7); },
      parts: (S) => { const q = S.tilt * RAD; return [S.a[0] * Math.cos(q) + S.a[1] * Math.sin(q), -S.a[0] * Math.sin(q) + S.a[1] * Math.cos(q)]; },
      ev: (S) => { const [x, y] = MODES.resolve.parts(S), o = []; if (!len(S.a)) return o; if (Math.abs(x) < 0.005) o.push('xzero'); if (Math.abs(y) < 0.005) o.push('yzero'); if (Math.abs(x - y) < 0.005) o.push('equal'); if (x < -0.005 || y < -0.005) o.push('negative'); return o; },
      draw: (S) => { const [x, y] = MODES.resolve.parts(S), q = S.tilt * RAD, c = Math.cos(q), s = Math.sin(q), X = [x * c, x * s], Y = [-y * s, y * c], a = px(S.a), e = px(X), f = px(Y), E = 7.6 * U;
        return grid() + arr(O[0] - E * c, O[1] + E * s, O[0] + E * c, O[1] - E * s, INK, 1.6) + arr(O[0] + E * s, O[1] + E * c, O[0] - E * s, O[1] - E * c, INK, 1.6) + txt('x', O[0] + (E + 10) * c, O[1] - (E + 10) * s + 14) + txt('y', O[0] - (E - 4) * s + 13 * c, O[1] - (E - 4) * c - 13 * s + 5) + ln(a[0], a[1], e[0], e[1], '#6B6459', 1.6, '5 5') + ln(a[0], a[1], f[0], f[1], '#6B6459', 1.6, '5 5') + arr(O[0], O[1], e[0], e[1], TE, 5) + arr(O[0], O[1], f[0], f[1], PL, 5) + put(S.a, DP, 'A') + (len(S.a) ? arc(O, 26, S.tilt, S.tilt + (Math.atan2(y, x) / RAD), INK) : ''); },
      cards: (S) => { const [x, y] = MODES.resolve.parts(S), th = Math.atan2(y, x) / RAD; return [['A', num(len(S.a), 2)], ['θ', num(th, 1) + '°'], ['A cos θ', `<span style="color:${TE}">${num(x, 2)}</span>`], ['A sin θ', `<span style="color:${PL}">${num(y, 2)}</span>`]]; },
      note: (S, t) => { const [x, y] = MODES.resolve.parts(S); return t(`Check: √(${num(x, 2)}² + ${num(y, 2)}²) = ${num(len(S.a), 2)}. The components change when the axes turn; the arrow A does not.`, `जाँचो: √(${num(x, 2)}² + ${num(y, 2)}²) = ${num(len(S.a), 2)}। अक्ष घुमाने पर घटक बदलते हैं, तीर A नहीं।`).replace(/√\(−/, '√(−'); },
    },
    balance: {
      name: t2('Three ropes pull one ring', 'तीन रस्सियाँ एक छल्ले को खींचती हैं'), h: 320, own: { a: [-6, 6, [4, 2]], b: [-6, 6, [-3, 3]], c: [-7, 7, [1, -2]] }, d: ['c'], dn: { c: t2('Pull of the third rope', 'तीसरी रस्सी का खिंचाव') }, evs: ['balanced'],
      at: (S) => px(S.c), set: (S, k, x, y) => { S.c = snap(x, y, 7); }, ev: (S) => (len(sum(sum(S.a, S.b), S.c)) < 1e-9 ? ['balanced'] : []),
      draw: (S) => { const R = sum(sum(S.a, S.b), S.c); let g = grid(); [[S.a, DP], [S.b, SK], [S.c, PL]].forEach(([v]) => { const L = len(v) || 1, e = [O[0] + v[0] / L * 260, O[1] - v[1] / L * 260]; if (len(v)) g += ln(O[0], O[1], e[0], e[1], '#CDBFA6', 3); }); g += put(S.a, DP, 'F₁', O, 4, side(S.a, R)) + put(S.b, SK, 'F₂', O, 4, side(S.b, R)) + put(S.c, PL, 'F₃', O, 4, side(S.c, R)); if (len(R)) g += tip(R, RE, 'R'); return g + dot(O[0], O[1], 9, len(R) ? YE : GR, len(R) ? DP : TE); },
      cards: (S, t) => { const R = sum(sum(S.a, S.b), S.c); return [[t('Sum of x-parts', 'x-घटकों का जोड़'), num(R[0]) + ' N'], [t('Sum of y-parts', 'y-घटकों का जोड़'), num(R[1]) + ' N'], [t('Net force', 'कुल बल'), num(len(R), 2) + ' N']]; },
      note: (S, t) => (len(sum(sum(S.a, S.b), S.c)) < 1e-9 ? t('Net force is zero. The ring is in equilibrium.', 'कुल बल शून्य है। छल्ला संतुलन में है।') : t('The ring is pulled along the red arrow. Drag F₃ until the red arrow vanishes.', 'छल्ला लाल तीर की तरफ़ खिंचेगा। F₃ को खींचो, जब तक लाल तीर ग़ायब न हो जाए।')),
    },
  };
  const NAMES = { equal: 'a?: the fixed arrow −4..4; b?: the arrow that is dragged', add: 'a?, b?: tips of the arrows, −4..4', resolve: 'a?: tip −7..7; tilt?: 0..60, the axes turned', balance: 'a?, b?: the fixed forces −6..6; c?: the force that is dragged' };
  // A mode is { h, own: { key: [min, max, default] }, s: sliders, b: buttons, d: drag points, draw, cards, note, ev, play }.
  // Sliders draw on input and report on change; a drag point also moves with the arrow keys.
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    if (!has(MODES, c.mode)) return ['mode must be one of ' + Object.keys(MODES).join(', ')];
    const own = MODES[c.mode].own, e = [];
    Object.keys(c).forEach((k) => { if (k === 'mode') return; if (!has(own, k)) { e.push('unknown key: ' + k); return; } const [lo, hi, def] = own[k], v = c[k], ok = (q) => typeof q === 'number' && Number.isFinite(q) && q >= lo && q <= hi; if (Array.isArray(def) ? !(Array.isArray(v) && v.length === def.length && v.every(ok)) : !ok(v)) e.push(`${k} must be ${Array.isArray(def) ? def.length + ' numbers ' : ''}${lo}..${hi}`); });
    return e;
  }
  const keys = (c) => { const M = MODES[c.mode]; return { targets: [...(M.s || []).map((s) => 'slider:' + s.k), ...(M.b || []).map((b) => b.k), ...(M.d || []).map((k) => 'drag:' + k)], events: [...(M.s || []).map((s) => s.k + ':*'), ...(M.b || []).map((b) => b.e || b.k), ...((M.d || []).length ? ['dragged'] : []), ...M.evs] }; };
  const css = `
.vcb { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); max-width: 640px; margin: 0 auto; } .vcb > * { flex: 0 0 auto; }
.vcb svg { width: 100%; display: block; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; }
.vcb svg [data-key] { cursor: grab; touch-action: none; outline: none; } .vcb svg [data-key]:focus-visible circle { stroke: #1C1B1A; stroke-width: 4; }
.vcb-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; } .vcb-row:empty { display: none; }
.vcb button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 14px; font: inherit; font-weight: 700; cursor: pointer; }
.vcb button.go { background: #C2410C; border-color: #C2410C; color: #fff; } .vcb button[aria-pressed="true"] { background: #E4F3EA; border-color: #0F766E; color: #1C1B1A; }
.vcb label { flex: 1 1 200px; font-weight: 700; font-size: 15px; } .vcb label output { float: right; } .vcb input { width: 100%; min-height: 44px; accent-color: #C2410C; display: block; }
.vcb-c { display: grid; grid-template-columns: repeat(auto-fit, minmax(98px, 1fr)); gap: 8px; } .vcb-c div { border: 1.5px solid var(--line); border-radius: 14px; padding: 8px 10px; background: var(--surface); font-size: 14px; } .vcb-c b { display: block; font-size: 18px; }
.vcb-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }`;
  function mount(root, c, api) {
    const M = MODES[c.mode], S = { p: 0, on: false, show: '' }, t = (en, hi) => esc(api.t({ en, hi })); let dead = false, raf = 0, drag = '';
    Object.entries(M.own).forEach(([k, v]) => { const q = has(c, k) ? c[k] : v[2]; S[k] = Array.isArray(q) ? q.slice() : q; });
    root.innerHTML = `<div class="vcb"><svg viewBox="0 0 360 ${M.h}" role="img" aria-label="${esc(api.t(M.name))}"></svg><div class="vcb-row">${(M.b || []).map((b) => `<button type="button" data-key="${b.k}"${b.go ? ' class="go"' : ''}>${esc(api.t(b.n))}</button>`).join('')}</div>
      <div class="vcb-row">${(M.s || []).map((s) => `<label>${esc(api.t(s.n))}<output data-o="${s.k}"></output><input type="range" data-key="slider:${s.k}" min="${s.r[0]}" max="${s.r[1]}" step="${s.r[2]}" value="${S[s.k]}" aria-label="${esc(api.t(s.n))}"></label>`).join('')}</div><div class="vcb-c"></div><p class="vcb-note" aria-live="polite"></p></div>`;
    const svg = root.querySelector('svg');
    const draw = () => {
      const hold = document.activeElement && svg.contains(document.activeElement) ? document.activeElement.dataset.key : '';
      svg.innerHTML = M.draw(S, t) + (M.d || []).map((k) => { const [x, y] = M.at(S, k); return `<g data-key="drag:${k}" tabindex="0" role="button" aria-label="${esc(api.t(M.dn ? M.dn[k] : t2('Drag point', 'खींचने वाला बिंदु')))}">${dot(x, y, 20, 'rgba(232,112,42,.18)')}${dot(x, y, 8, SA, '#fff')}</g>`; }).join('');
      if (hold) { const h = svg.querySelector(`[data-key="${hold}"]`); if (h) h.focus(); }
      (M.s || []).forEach((s) => { root.querySelector(`[data-o="${s.k}"]`).textContent = num(S[s.k], 2) + (s.u ? ' ' + s.u : ''); });
      root.querySelector('.vcb-c').innerHTML = M.cards(S, t).map(([k, v]) => `<div>${k}<b>${v}</b></div>`).join('');
      root.querySelector('.vcb-note').innerHTML = M.note(S, t);
      root.querySelectorAll('button[data-key]').forEach((b) => { const m = M.b.find((q) => q.k === b.dataset.key); if (m.show) b.setAttribute('aria-pressed', String(S.show === m.show)); });
    };
    const tell = (first) => { first.concat(M.ev ? M.ev(S) : []).forEach((e) => { if (!dead) api.emit(e); }); };
    const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const play = (b) => {
      cancelAnimationFrame(raf); S.on = true; const T = (M.dur ? M.dur(S) : 2.4) * 1000, t0 = performance.now();
      const end = () => { S.p = 1; S.on = false; if (M.end) M.end(S); draw(); api.record(M.cards(S, (en, hi) => api.t({ en, hi })).slice(0, 3).map((q) => q.join(' ')).join(', ')); tell([b.e || b.k]); };
      if (still()) { end(); return; }
      const step = (now) => { if (dead) return; S.p = Math.min(1, (now - t0) / T); if (S.p >= 1) end(); else { draw(); raf = requestAnimationFrame(step); } }; raf = requestAnimationFrame(step);
    };
    const click = (ev) => { const el = ev.target.closest('button[data-key]'); if (!el || dead) return; const k = el.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; } const b = M.b.find((q) => q.k === k); if (b.play) { play(b); return; } if (b.show) S.show = S.show === b.show && b.off ? '' : b.show; if (b.do) b.do(S); draw(); tell([b.e || b.k]); };
    const input = (ev) => { const i = ev.target, k = i.dataset.key; if (!k || dead) return; const q = k.slice(7); if (!api.allowed(k)) { i.value = S[q]; api.nudge(k); return; } cancelAnimationFrame(raf); S.on = false; S[q] = +i.value; if (!M.keep) S.p = 0; draw(); };
    const change = (ev) => { const k = ev.target.dataset.key; if (!k || dead || !api.allowed(k)) return; tell([k.slice(7) + ':' + S[k.slice(7)]]); };
    const pt = (ev) => { const r = svg.getBoundingClientRect(); return [(ev.clientX - r.left) * 360 / r.width, (ev.clientY - r.top) * M.h / r.height]; };
    const down = (ev) => { const g = ev.target.closest('svg [data-key]'); if (!g || dead) return; const k = g.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; } drag = k.slice(5); try { svg.setPointerCapture(ev.pointerId); } catch (_) { /* a pointer that has already gone */ } ev.preventDefault(); };
    const move = (ev) => { if (!drag || dead) return; M.set(S, drag, ...pt(ev)); draw(); };
    const up = () => { if (!drag || dead) return; drag = ''; tell(['dragged']); };
    const key = (ev) => { const g = ev.target.closest && ev.target.closest('svg [data-key]'), D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key]; if (!g || !D || dead) return; ev.preventDefault(); const k = g.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; } const [x, y] = M.at(S, k.slice(5)), u = M.unit || 20; M.set(S, k.slice(5), x + D[0] * u, y + D[1] * u); draw(); tell(['dragged']); };
    root.addEventListener('click', click); root.addEventListener('input', input); root.addEventListener('change', change); root.addEventListener('keydown', key);
    svg.addEventListener('pointerdown', down); svg.addEventListener('pointermove', move); svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up); draw();
    return { destroy() { dead = true; cancelAnimationFrame(raf); root.removeEventListener('click', click); root.removeEventListener('input', input); root.removeEventListener('change', change); root.removeEventListener('keydown', key); root.innerHTML = ''; } };
  }
  const allOf = (k) => [...new Set(Object.keys(MODES).flatMap((m) => keys({ mode: m })[k]))];
  NCA_T.register({
    id: 'vectorbench', css, validate, keys, mount, demo: { mode: 'add' },
    meta: {
      id: 'vectorbench', colour: '#C2410C', tier: 'medium', name: t2('Vector bench', 'सदिश बेंच'),
      about: t2('Drag arrows on a grid to add, subtract, resolve and balance vectors.', 'जाल पर तीर खींचकर सदिश जोड़ो, घटाओ, घटकों में तोड़ो और संतुलित करो।'),
      subjects: 'physics 11–12 (vectors, forces in equilibrium), maths 11–12 (vectors), engineering drawing 11',
      config: Object.entries(NAMES).map(([k, v]) => `{ mode: '${k}', ${v} }`).join(' | '), targets: allOf('targets'), events: allOf('events').map((e) => e.replace(':*', ':<value>')),
      notes: 'Tips snap to whole units. The arrow keys move a focused tip by one unit.',
    },
  });
})();
