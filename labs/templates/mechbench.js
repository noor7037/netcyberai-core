// Template: Mechanics bench. One drawn scene for each mode, with sliders and a play button. Every position, speed, force and
// energy is worked out from the exact formula named in its mode, never from a table of answers.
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
  const G = 10;
  const ball = (x, y, f = SA, r = 9, o = 1) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${f}" fill-opacity="${o}" stroke="${DP}" stroke-width="2"/>`;
  const MODES = {
    // one ball dropped and one thrown sideways from the same height: y = h − gt²/2 for both, x = ut
    twoballs: {
      name: t2('One ball dropped, one thrown sideways', 'एक गेंद छोड़ी गई, एक सामने फेंकी गई'), h: 330, own: { u: [0, 20, 10], h: [20, 20, 20] }, s: [{ k: 'u', n: t2('Sideways speed u', 'सामने की चाल u'), r: [0, 20, 5], u: 'm/s' }], b: [{ k: 'play', n: t2('Let both go', 'दोनों छोड़ो'), go: 1, play: 1, e: 'done' }], evs: [], dur: () => 2.6,
      draw: (S, t) => { const T = 2, X = (x) => 66 + x * 6.6, Y = (y) => 292 - y * 12, q = S.p * T, n = Math.floor(q / 0.5 + 1e-6); let g = box(8, Y(20) + 9, 44, 292 - Y(20) - 9, BU, SK) + ln(0, 292, 360, 292, INK, 3);
        for (let i = 0; i <= n; i++) { const s = i * 0.5, y = 20 - 5 * s * s; g += ln(X(0), Y(y), X(S.u * s), Y(y), LN, 2, '5 5') + ball(X(0), Y(y), YE, 8, 0.8) + ball(X(S.u * s), Y(y), SA, 8, 0.5); }
        const y = 20 - 5 * q * q; g += ball(X(0), Y(y), YE) + ball(X(S.u * q), Y(y)); if (S.p > 0 && S.p < 1 && S.u) g += arr(X(S.u * q), Y(y), X(S.u * q) + S.u * 3, Y(y), TE, 3); if (q > 0.2 && S.p < 1) g += arr(X(S.u * q), Y(y), X(S.u * q), Y(y) + q * 26, RE, 3);
        return g + txt('20 m', 30, 180) + txt(t('ground', 'ज़मीन'), 330, 312, { s: 13 }) + (S.p === 1 ? txt(num(S.u * 2) + ' m', X(S.u * 2), 312, { f: DP }) : ''); },
      cards: (S, t) => [[t('Time', 'समय'), num(S.p * 2, 2) + ' s'], [t('Fallen', 'गिरी'), num(20 * S.p * S.p) + ' m'], [t('Gone sideways', 'सामने गई'), num(S.u * 2 * S.p) + ' m']],
      note: (S, t) => (S.p === 1 ? t('Both landed after 2 s. At each flash they were at the same height.', 'दोनों 2 s में ज़मीन पर पहुँचीं। हर फ़्लैश पर दोनों एक ही ऊँचाई पर थीं।') : t('The yellow ball is dropped. The orange ball is thrown sideways at the same moment.', 'पीली गेंद छोड़ी जाती है। नारंगी गेंद उसी पल सामने फेंकी जाती है।')),
    },
    // constant acceleration in a plane: r = v₀t + at²/2 along each axis on its own
    plane: {
      name: t2('A path with constant acceleration', 'एक जैसे त्वरण वाला पथ'), h: 320, own: { vx: [0, 6, 4], ay: [-2, 2, 1], t: [0, 6, 0] }, keep: true, evs: ['equal'], ev: (S) => (S.t && Math.abs(S.vx - Math.abs(S.ay) * S.t) < 1e-9 ? ['equal'] : []),
      s: [{ k: 't', n: t2('Time t', 'समय t'), r: [0, 6, 0.5], u: 's' }, { k: 'vx', n: t2('Velocity along x', 'x की तरफ़ वेग'), r: [0, 6, 1], u: 'm/s' }, { k: 'ay', n: t2('Acceleration along y', 'y की तरफ़ त्वरण'), r: [-2, 2, 0.5], u: 'm/s²' }],
      draw: (S) => { const k = 7.4, X = (x) => 40 + x * k, y0 = 160, Y = (y) => y0 - y * 3.9, P = (q) => [X(S.vx * q), Y(S.ay * q * q / 2)]; let d = '', g = arr(40, 306, 40, 14, INK, 1.6) + arr(24, y0, 348, y0, INK, 1.6) + txt('y (m)', 48, 22, { a: 'start' }) + txt('x (m)', 346, y0 + 32, { a: 'end' }); [10, 20, 30].forEach((q) => { g += ln(X(q), y0 - 3, X(q), y0 + 3) + txt(q, X(q), y0 + 18, { s: 13 }); });
        for (let i = 0; i <= 40; i++) d += (i ? 'L' : 'M') + P(6 * i / 40).map(f1).join(' '); g += `<path d="${d}" fill="none" stroke="${LN}" stroke-width="4"/>`; for (let s = 0; s <= S.t; s++) g += dot(...P(s), 4, SK); const [x, y] = P(S.t), vy = S.ay * S.t;
        const w = 8.5; return g + arr(x, y, x + S.vx * w, y, TE, 4) + arr(x, y, x, y - vy * w, PL, 4) + arr(x, y, x + S.vx * w, y - vy * w, DP, 4) + ball(x, y); },
      cards: (S, t) => { const vy = S.ay * S.t; return [['x, y', `${num(S.vx * S.t)}, ${num(S.ay * S.t * S.t / 2, 2)} m`], ['v<sub>x</sub>', `<span style="color:${TE}">${num(S.vx)} m/s</span>`], ['v<sub>y</sub>', `<span style="color:${PL}">${num(vy)} m/s</span>`], [t('Speed', 'चाल'), num(Math.hypot(S.vx, vy), 2) + ' m/s']]; },
      note: (S, t) => t('Green is the x-part of the velocity, purple the y-part, orange-red the velocity itself. It always lies along the path.', 'हरा वेग का x-घटक है, बैंगनी y-घटक, और गहरा नारंगी पूरा वेग। वह हमेशा पथ के साथ रहता है।'),
    },
    // uniform circular motion: Δv between two moments an angle Δθ apart; |Δv| = 2v sin(Δθ/2)
    deltav: {
      name: t2('Two velocities on a circle and their difference', 'वृत्त पर दो वेग और उनका अंतर'), h: 330, own: { d: [5, 90, 90] }, keep: true, evs: ['tiny'], ev: (S) => (S.d <= 10 ? ['tiny'] : []), s: [{ k: 'd', n: t2('Angle turned Δθ', 'घूमा कोण Δθ'), r: [5, 90, 5], u: '°' }],
      draw: (S, t) => { const C = [118, 186], R = 88, a = (90 + S.d / 2) * RAD, b = (90 - S.d / 2) * RAD, p = (q) => [C[0] + R * Math.cos(q), C[1] - R * Math.sin(q)], V = 62, v = (q) => [V * Math.sin(q), V * Math.cos(q)], A = p(a), B = p(b), va = v(a), vb = v(b), M = p(90 * RAD), dv = [vb[0] - va[0], vb[1] - va[1]], K = [252, 112], z = 84 / V;
        return `<circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="none" stroke="${INK}" stroke-width="2.5"/>` + ln(...C, ...A, '#6B6459', 1.6, '5 5') + ln(...C, ...B, '#6B6459', 1.6, '5 5') + dot(...C, 4, INK) + arr(...A, A[0] + va[0], A[1] + va[1], SK) + arr(...B, B[0] + vb[0], B[1] + vb[1], DP) + arr(...M, M[0] + dv[0], M[1] + dv[1], RE, 4) + ball(...A, YE, 7) + ball(...B, SA, 7) + txt('Δv', M[0] + 18, M[1] + 34, { f: RE }) + txt(t('centre', 'केंद्र'), C[0], C[1] + 20, { s: 13 })
          + arr(...K, K[0] + va[0] * z, K[1] + va[1] * z, SK) + arr(...K, K[0] + vb[0] * z, K[1] + vb[1] * z, DP) + arr(K[0] + va[0] * z, K[1] + va[1] * z, K[0] + vb[0] * z, K[1] + vb[1] * z, RE) + txt('v', K[0] + va[0] * z * 0.5 - 6, K[1] + va[1] * z * 0.5 - 9, { f: SK, s: 16 }) + txt('v′', K[0] + vb[0] * z * 0.5 - 6, K[1] + vb[1] * z * 0.5 + 20, { f: DP, s: 16 }) + txt(t('same tail', 'एक ही पूँछ'), 290, 222, { s: 13 }) + txt("v′ = v + Δv", 290, 244, { s: 14 }); },
      cards: (S) => { const r = S.d * RAD, q = 2 * Math.sin(r / 2); return [['|Δv| ÷ v', num(q, 4)], ['Δθ (rad)', num(r, 4)], ['|Δv| ÷ (v Δθ)', num(q / r, 4)]]; },
      note: (S, t) => (S.d <= 10 ? t('Δv points to the centre, and |Δv| is almost exactly v Δθ. Divide by Δt: a = v ω = v²/R.', 'Δv केंद्र की तरफ़ है, और |Δv| लगभग ठीक v Δθ है। Δt से भाग दो: a = v ω = v²/R।') : t('The speed is the same at both points. Only the direction has changed. Δv is drawn at the middle of the arc.', 'दोनों जगह चाल एक ही है। सिर्फ़ दिशा बदली है। Δv को चाप के बीच में बनाया है।')),
    },
  };
  // projectile from level ground, g = 10: T = 2v sinθ/g, H = v² sin²θ/2g, R = v² sin2θ/g; earlier paths stay on the screen
  MODES.launch = {
    name: t2('A ball launched at an angle', 'कोण पर छोड़ी गई गेंद'), h: 250, own: { v: [10, 30, 20], a: [15, 75, 30] }, keep: true, evs: ['best', 'pair'], dur: (S) => Math.max(1, 2 * S.v * Math.sin(S.a * RAD) / G * 0.6),
    s: [{ k: 'a', n: t2('Angle θ', 'कोण θ'), r: [15, 75, 5], u: '°' }, { k: 'v', n: t2('Speed v₀', 'चाल v₀'), r: [10, 30, 5], u: 'm/s' }], b: [{ k: 'play', n: t2('Launch', 'छोड़ो'), go: 1, play: 1, e: 'done' }, { k: 'clear', n: t2('Clear old paths', 'पुराने पथ हटाओ'), do: (S) => { S.old = []; S.p = 0; } }],
    fly: (v, a) => ({ T: 2 * v * Math.sin(a * RAD) / G, H: (v * Math.sin(a * RAD)) ** 2 / (2 * G), R: v * v * Math.sin(2 * a * RAD) / G }),
    end: (S) => { const F = MODES.launch.fly, k = (S.old || []).filter((q) => !(q[0] === S.v && q[1] === S.a)); S.pair = k.some((q) => Math.abs(F(...q).R - F(S.v, S.a).R) < 1e-6); S.old = k.concat([[S.v, S.a]]).slice(-5); S.last = `${S.v},${S.a}`; },
    ev: (S) => { const o = []; if (S.p === 1 && S.last === `${S.v},${S.a}`) { if (S.a === 45) o.push('best'); if (S.pair) o.push('pair'); } return o; },
    draw: (S, t) => { const X = (x) => 24 + x * 3.4, Y = (y) => 204 - y * 3.6, path = (v, a, f, c, w) => { const { T } = MODES.launch.fly(v, a); let d = ''; for (let i = 0; i <= 30; i++) { const q = T * f * i / 30; d += (i ? 'L' : 'M') + f1(X(v * Math.cos(a * RAD) * q)) + ' ' + f1(Y(v * Math.sin(a * RAD) * q - 5 * q * q)); } return `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`; };
      let g = ln(0, 204, 360, 204, INK, 2.5); for (let q = 0; q <= 90; q += 10) g += ln(X(q), 204, X(q), 210, INK, 1.5) + (q % 20 ? '' : txt(q, X(q), 226, { s: 13 })); g += txt('m', 350, 226, { s: 13 });
      (S.old || []).forEach(([v, a], i) => { const { R, H } = MODES.launch.fly(v, a); g += path(v, a, 1, '#B9B2A5', 2) + txt(a + '°', X(R / 2), Y(H) - 5, { s: 13, f: '#6B6459' }); });
      const on = S.on || (S.p === 1 && S.last === `${S.v},${S.a}`), f = on ? S.p : 0, F = MODES.launch.fly(S.v, S.a), q = F.T * f, u = [Math.cos(S.a * RAD), Math.sin(S.a * RAD)], L = 14 + S.v * 1.5; if (f) g += path(S.v, S.a, f, DP, 3.5);
      const x = X(S.v * u[0] * q), y = Y(S.v * u[1] * q - 5 * q * q); if (!f) g += arr(X(0), Y(0), X(0) + L * u[0], Y(0) - L * u[1], TE, 4); if (f && f < 1) g += arr(x, y, x + S.v * u[0] * 1.5, y, TE, 3) + arr(x, y, x, y - (S.v * u[1] - G * q) * 1.5, PL, 3);
      return g + ball(x, y - 0, SA, 7) + txt(t('Path of the ball', 'गेंद का पथ'), 350, 24, { a: 'end', s: 13 }); },
    cards: (S, t) => { const F = MODES.launch.fly(S.v, S.a), ok = S.p === 1 && S.last === `${S.v},${S.a}`; return [[t('Time of flight', 'उड़ान का समय'), ok ? num(F.T, 2) + ' s' : '–'], [t('Greatest height', 'सबसे ज़्यादा ऊँचाई'), ok ? num(F.H) + ' m' : '–'], [t('Range', 'परास'), ok ? num(F.R) + ' m' : '–']]; },
    note: (S, t) => (S.on ? t('Green: horizontal velocity, always the same. Purple: vertical velocity, changing by 10 m/s every second.', 'हरा: क्षैतिज वेग, हमेशा वही। बैंगनी: ऊर्ध्वाधर वेग, हर सेकंड 10 m/s बदलता है।') : t('No air resistance, g = 10 m/s². Grey paths are your earlier launches.', 'हवा की रुकावट नहीं, g = 10 m/s²। भूरे पथ तुम्हारी पहले की गेंदें हैं।')),
  };
  // two smooth planes: the ball always climbs back to the starting height (5 m); on the flat it goes on at 10 m/s
  MODES.galileo = {
    name: t2('A ball on two smooth slopes', 'दो चिकनी ढालों पर एक गेंद'), h: 230, own: { a: [0, 60, 60] }, evs: ['flat'], s: [{ k: 'a', n: t2('Angle of the second slope', 'दूसरी ढाल का कोण'), r: [0, 60, 15], u: '°' }], b: [{ k: 'play', n: t2('Release the ball', 'गेंद छोड़ो'), go: 1, play: 1, e: 'done' }],
    dur: (S) => MODES.galileo.T(S)[2] * 0.9, ev: (S) => (S.p === 1 && !S.a ? ['flat'] : []), T: (S) => { const down = 10 / (G * Math.SQRT1_2), up = S.a ? 10 / (G * Math.sin(S.a * RAD)) : 2.1; return [down, up, down + up]; },
    draw: (S, t) => { const k = 13, B = [92, 186], a = S.a * RAD, [d, u] = MODES.galileo.T(S), q = S.p * (d + u), H = 5 * k; let s, x, y; const E = S.a ? [B[0] + 6.4 * k / Math.tan(a), B[1] - 6.4 * k] : [360, B[1]];
      if (q < d) { s = 7.0711 - 0.5 * G * Math.SQRT1_2 * q * q; x = B[0] - s * k * Math.SQRT1_2; y = B[1] - s * k * Math.SQRT1_2; } else { const w = q - d; s = S.a ? 10 * w - 0.5 * G * Math.sin(a) * w * w : 10 * w; x = B[0] + s * k * Math.cos(a); y = B[1] - s * k * Math.sin(a); }
      return `<path d="M${B[0] - 6.4 * k} ${B[1] - 6.4 * k}L${B.join(' ')}L${E.join(' ')}V206H${B[0] - 6.4 * k}Z" fill="${BU}"/>` + ln(B[0] - 6.4 * k, B[1] - 6.4 * k, ...B, SK, 4) + ln(...B, ...E, SK, 4) + ln(0, B[1] - H, 360, B[1] - H, TE, 1.6, '6 5') + txt(t('dashed line: starting height, 5 m', 'टूटी लाइन: शुरू की ऊँचाई, 5 m'), 180, 28, { s: 14, f: TE }) + (S.a ? arc2(B, 30, S.a) + txt(S.a + '°', B[0] + 44 + (S.a < 20 ? 12 : 0), B[1] - (S.a < 20 ? 0 : 8) + (S.a < 20 ? 18 : 0), { s: 14 }) : '') + ball(Math.min(x, 350) - (q < d ? -6 : S.a ? 9 * Math.sin(a) : 0), y - (q < d ? 7 : 9 * Math.cos(a)), SA, 9); },
    cards: (S, t) => [[t('Speed at the bottom', 'सबसे नीचे चाल'), '10 m/s'], [t('Height reached', 'पहुँची ऊँचाई'), S.p < 1 ? '–' : S.a ? '5 m' : '0 m'], [t('Distance on the second part', 'दूसरे हिस्से पर दूरी'), S.p < 1 ? '–' : S.a ? num(5 / Math.sin(S.a * RAD)) + ' m' : t('no end', 'कोई अंत नहीं')]],
    note: (S, t) => (S.p === 1 && !S.a ? t('Nothing slows the ball on the smooth flat part. It keeps 10 m/s for ever.', 'चिकने समतल पर गेंद को कुछ धीमा नहीं करता। वह हमेशा 10 m/s से चलती रहेगी।') : t('No friction. The first slope never changes.', 'घर्षण नहीं है। पहली ढाल कभी नहीं बदलती।')),
  };
  const arc2 = (o, r, deg) => `<path d="M${o[0] + r} ${o[1]}A${r} ${r} 0 0 0 ${f1(o[0] + r * Math.cos(deg * RAD))} ${f1(o[1] - r * Math.sin(deg * RAD))}" fill="none" stroke="${INK}" stroke-width="2"/>`;
  // a 0.15 kg ball is stopped by the hands: average force = m v / T, so the area F × T is always m v
  MODES.impulse = {
    name: t2('A catch and its force–time graph', 'एक कैच और उसका बल–समय ग्राफ़'), h: 330, own: { v: [6, 18, 12], T: [0.02, 0.12, 0.02] }, evs: ['soft'], ev: (S) => (0.15 * S.v / S.T <= 15.01 ? ['soft'] : []), dur: () => 1.6,
    s: [{ k: 'T', n: t2('Time taken to stop the ball', 'गेंद रोकने में लगा समय'), r: [0.02, 0.12, 0.02], u: 's' }, { k: 'v', n: t2('Speed of the ball', 'गेंद की चाल'), r: [6, 18, 6], u: 'm/s' }], b: [{ k: 'play', n: t2('Throw the ball', 'गेंद फेंको'), go: 1, play: 1, e: 'done' }],
    draw: (S, t) => { const F = 0.15 * S.v / S.T, D = S.v * S.T / 2, X0 = 210, q = S.p; let x, g0 = 0; if (q < 0.5) x = 24 + (X0 - 24) * q / 0.5; else { const w = (q - 0.5) / 0.5; g0 = D * 110 * (1 - (1 - w) * (1 - w)); x = X0 + g0; }
      const X = (s) => 50 + s * 2250, Y = (f) => 296 - f * 0.95, hx = X0 + g0; let g = ln(0, 118, 360, 118, INK, 2) + ball(x, 60, SA, 11) + (q < 0.5 ? arr(x + 14, 60, x + 14 + S.v * 2.4, 60, TE, 4) : '') + `<path d="M${f1(hx + 13)} 36q14 24 0 48" fill="none" stroke="${DP}" stroke-width="7" stroke-linecap="round"/><path d="M${f1(hx + 20)} 60L346 74M346 74V117" fill="none" stroke="${DP}" stroke-width="8" stroke-linecap="round"/><circle cx="344" cy="40" r="13" fill="${YE}" stroke="${DP}" stroke-width="2"/>` + (q === 1 ? arr(X0, 104, X0 + D * 110, 104, PL, 3) + txt(num(D, 2) + ' m', X0 - 6, 109, { a: 'end', f: PL, s: 14 }) : '');
      const on = q < 0.5 ? 0 : (q - 0.5) / 0.5; g += box(X(0), Y(F), X(S.T) - X(0), F * 0.95, YE, DP, 0) + `<rect x="${X(0)}" y="${f1(Y(F))}" width="${f1((X(S.T) - X(0)) * on)}" height="${f1(F * 0.95)}" fill="${SA}" fill-opacity=".55"/>` + arr(50, 296, 50, 142, INK, 1.8) + arr(50, 296, 350, 296, INK, 1.8) + txt('F (N)', 58, 150, { a: 'start', s: 14 }) + txt('t (s)', 346, 270, { a: 'end', s: 14 });
      [0.04, 0.08, 0.12].forEach((s) => { g += ln(X(s), 296, X(s), 301, INK, 1.6) + txt(s, X(s), 316, { s: 13 }); }); [45, 90, 135].forEach((f) => { g += ln(46, Y(f), 50, Y(f), INK, 1.6) + txt(f, 43, Y(f) + 5, { a: 'end', s: 13 }); }); return g; },
    cards: (S, t) => [[t('Change in momentum', 'संवेग में बदलाव'), num(0.15 * S.v, 2) + ' N s'], [t('Average force', 'औसत बल'), num(0.15 * S.v / S.T, 1) + ' N'], [t('Area of the box', 'डिब्बे का क्षेत्रफल'), num(0.15 * S.v, 2) + ' N s']],
    note: (S, t) => t('The mass of the ball is 0.15 kg. The purple length shows how far the hands move back.', 'गेंद का द्रव्यमान 0.15 kg है। बैंगनी लंबाई बताती है कि हाथ कितना पीछे गए।'),
  };
  // scale in a lift: N − mg = ma with up positive, g = 10
  MODES.lift = {
    name: t2('A person on a scale in a lift', 'लिफ़्ट में वज़न मशीन पर खड़ा इंसान'), h: 320, own: { a: [-10, 6, 0], m: [20, 80, 50] }, keep: true, evs: ['weightless', 'steady'], ev: (S) => (S.a === -10 ? ['weightless'] : S.a === 0 ? ['steady'] : []),
    s: [{ k: 'a', n: t2('Acceleration of the lift (up is +)', 'लिफ़्ट का त्वरण (ऊपर +)'), r: [-10, 6, 1], u: 'm/s²' }, { k: 'm', n: t2('Mass of the person', 'इंसान का द्रव्यमान'), r: [20, 80, 10], u: 'kg' }],
    draw: (S, t) => { const N = S.m * (G + S.a), W = S.m * G, k = 0.115, cx = 118, fy = 246, ang = (-120 + 240 * Math.min(N, 1300) / 1300) * RAD, dx = 286, dy = 214, s = 0.85 + S.m / 400;
      let g = ln(cx, 0, cx, 34, '#6B6459', S.a === -10 ? 0 : 4) + box(30, 34, 176, 232, BU, SK, 8) + box(72, fy, 92, 14, YE, DP, 4); g += `<g transform="translate(${cx} ${fy}) scale(${s})"><circle cx="0" cy="-92" r="14" fill="${YE}" stroke="${INK}" stroke-width="2.5"/><path d="M0 -78V-34M0 -34L-12 0M0 -34L12 0M0 -66L-20 -44M0 -66L20 -44" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/></g>`;
      g += arr(58, 150, 58, 150 + W * k, PL, 5) + txt('mg', 50, 142, { f: PL }) + (N > 0 ? arr(180, 244, 180, 244 - N * k, TE, 5) : '') + txt('N', 192, 258 - 0 - (N > 0 ? 0 : 0), { f: TE }); if (S.a) g += arr(236, 90, 236, 90 - S.a * 5, RE, 5); g += txt('a', 252, 94, { f: RE, s: 16 }) + (S.a ? '' : txt('= 0', 262, 94, { a: 'start', f: RE }));
      g += dot(dx, dy, 46, '#FFFDF9', INK) + ln(dx, dy, dx + 36 * Math.sin(ang), dy - 36 * Math.cos(ang), DP, 4) + dot(dx, dy, 5, DP) + txt(num(N, 0) + ' N', dx, dy + 34, { s: 15 }) + txt(t('scale', 'मशीन'), dx, dy - 56, { s: 14 }); [0, 1, 2, 3, 4].forEach((i) => { const q = (-120 + 60 * i) * RAD; g += ln(dx + 40 * Math.sin(q), dy - 40 * Math.cos(q), dx + 45 * Math.sin(q), dy - 45 * Math.cos(q), INK, 2); }); return g; },
    cards: (S, t) => [[t('Weight mg', 'भार mg'), num(S.m * G, 0) + ' N'], [t('Scale reads N', 'मशीन का पाठ N'), num(S.m * (G + S.a), 0) + ' N'], [t('Net force N − mg', 'कुल बल N − mg'), num(S.m * S.a, 0) + ' N']],
    note: (S, t) => (S.a === -10 ? t('The lift falls freely. The scale falls with the person, so nothing presses on it.', 'लिफ़्ट मुक्त गिर रही है। मशीन भी साथ गिरती है, इसलिए उस पर कोई दबाव नहीं।') : S.a ? t('N − mg = ma. The scale shows N, not mg.', 'N − mg = ma। मशीन N दिखाती है, mg नहीं।') : t('At rest or at any steady speed: a = 0 and N = mg.', 'रुकी हो या किसी भी एक जैसी चाल पर: a = 0 और N = mg।')),
  };
  // car on a turn of radius 50 m, g = 10: friction needed per kg along the road f = (v²/R) cosθ − g sinθ, N = g cosθ + (v²/R) sinθ
  MODES.bank = {
    name: t2('A car on a level or banked turn', 'समतल या झुके मोड़ पर कार'), h: 330, own: { v: [5, 30, 10], b: [0, 30, 0], mu: [0, 0.8, 0.5] }, keep: true, evs: ['slips', 'holds', 'optimum'],
    s: [{ k: 'v', n: t2('Speed v', 'चाल v'), r: [5, 30, 1], u: 'm/s' }, { k: 'b', n: t2('Banking angle θ', 'झुकाव का कोण θ'), r: [0, 30, 5], u: '°' }, { k: 'mu', n: t2('Coefficient of friction μ', 'घर्षण गुणांक μ'), r: [0, 0.8, 0.1] }],
    q: (S) => { const c = S.v * S.v / 50, a = S.b * RAD, f = c * Math.cos(a) - G * Math.sin(a), N = G * Math.cos(a) + c * Math.sin(a); return { c, f, N, max: S.mu * N, out: f > S.mu * N + 1e-9, down: -f > S.mu * N + 1e-9 }; },
    ev: (S) => { const Q = MODES.bank.q(S), o = [Q.out || Q.down ? 'slips' : 'holds']; if (S.b && Math.abs(Q.f) < 0.35) o.push('optimum'); return o; },
    draw: (S, t) => { const Q = MODES.bank.q(S), a = S.b * RAD, c = Math.cos(a), s = Math.sin(a), bad = Q.out || Q.down, L = 128, A = [40, 270], P = [A[0] + 78 * c, A[1] - 78 * s], C = [P[0] - 22 * s, P[1] - 22 * c]; let g = '';
      g += `<path d="M${A.join(' ')}L${f1(A[0] + L * 1.25 * c)} ${f1(A[1] - L * 1.25 * s)}L${f1(A[0] + L * 1.25 * c)} 292H${A[0]}Z" fill="#EFEAE0"/>` + ln(...A, A[0] + L * 1.25 * c, A[1] - L * 1.25 * s, INK, 4) + (S.b ? arc2([A[0], A[1]], 26, S.b) + txt('θ = ' + S.b + '°', A[0] + 126, 286, { s: 13 }) : '');
      g += `<g transform="translate(${f1(P[0])} ${f1(P[1])}) rotate(${-S.b})"><path d="M-26 -8V-24L-18 -40H18L26 -24V-8Z" fill="${bad ? BL : YE}" stroke="${DP}" stroke-width="2.5"/><rect x="-25" y="-9" width="10" height="9" fill="${INK}"/><rect x="15" y="-9" width="10" height="9" fill="${INK}"/></g>`;
      const k = 6.5; g += arr(...C, C[0], C[1] + G * k, PL, 4) + txt('mg', C[0] + 18, C[1] + G * k + 2, { f: PL, s: 14 }) + arr(...C, C[0] - Q.N * k * s, C[1] - Q.N * k * c, SK, 4) + txt('N', C[0] - Q.N * k * s + 14, C[1] - Q.N * k * c + 4, { f: SK, s: 15 }); const fr = Math.sign(Q.f) * Math.min(Math.abs(Q.f), Q.max); if (Math.abs(fr) > 0.3) g += arr(...C, C[0] - fr * k * c, C[1] + fr * k * s, RE, 4) + txt('f', C[0] - fr * k * c - Math.sign(fr) * 10, C[1] + fr * k * s - 6, { f: RE, s: 15 });
      const O2 = [360, 250], R2 = 100; g += `<path d="M260 250A100 100 0 0 1 360 150" fill="none" stroke="#D8D1C3" stroke-width="22"/><path d="M260 250A100 100 0 0 1 360 150" fill="none" stroke="#FFFDF9" stroke-width="1.5" stroke-dasharray="6 6"/>`; const X = [O2[0] - R2 * Math.cos(0.7), O2[1] - R2 * Math.sin(0.7)];
      g += (bad ? `<path d="M${f1(X[0])} ${f1(X[1])}${Q.out ? 'Q300 150 316 118' : 'Q306 176 344 174'}" fill="none" stroke="${RE}" stroke-width="3" stroke-dasharray="7 5"/>` : '') + `<rect x="${f1(X[0] - 9)}" y="${f1(X[1] - 6)}" width="18" height="12" rx="3" fill="${SA}" stroke="${DP}" stroke-width="2" transform="rotate(-48 ${f1(X[0])} ${f1(X[1])})"/>` + txt(t('from above', 'ऊपर से'), 300, 278, { s: 13 }) + txt('R = 50 m', 300, 296, { s: 13 }) + txt(t('from behind', 'पीछे से'), 100, 312, { s: 13 }) + txt(t('← centre of the turn', '← मोड़ का केंद्र'), 14, 26, { a: 'start', s: 13 }) + txt(bad ? (Q.out ? t('SKIDS OUT', 'बाहर फिसली') : t('SLIDES DOWN', 'नीचे फिसली')) : t('HOLDS', 'टिकी है'), 346, 40, { a: 'end', f: bad ? RE : TE, s: 17 }); return g; },
    cards: (S, t) => { const Q = MODES.bank.q(S); return [[t('Needed: v²/R', 'चाहिए: v²/R'), num(Q.c, 2) + ' m/s²'], [t('Friction needed ÷ m', 'ज़रूरी घर्षण ÷ m'), num(Q.f, 2) + ' m/s²'], [t('Most friction ÷ m (μN/m)', 'ज़्यादा से ज़्यादा घर्षण ÷ m (μN/m)'), num(Q.max, 2) + ' m/s²']]; },
    note: (S, t) => { const Q = MODES.bank.q(S); return S.b && Math.abs(Q.f) < 0.35 ? t('Hardly any friction is needed: N alone turns the car. This is the best speed, √(R g tan θ).', 'घर्षण की लगभग ज़रूरत नहीं: अकेला N कार को मोड़ता है। यही सबसे सही चाल है, √(R g tan θ)।') : Q.f < 0 ? t('Below the best speed the car tends to slide down, so friction acts up the slope.', 'सही चाल से कम पर कार नीचे फिसलना चाहती है, इसलिए घर्षण ढाल पर ऊपर की तरफ़ है।') : t('Forces are drawn for each kilogram of the car. g = 10 m/s².', 'बल कार के हर किलोग्राम के लिए बने हैं। g = 10 m/s²।'); },
  };
  // a stone on a string: whirls once, then the string is let go at the chosen place and the stone keeps its velocity
  MODES.whirl = {
    name: t2('A stone whirled on a string, seen from above', 'डोरी से घुमाया पत्थर, ऊपर से देखा'), h: 320, own: { v: [2, 8, 4], q: [0, 330, 60] }, evs: [], dur: () => 3,
    s: [{ k: 'q', n: t2('Let go when the stone has turned', 'इतना घूमने पर डोरी छोड़ो'), r: [0, 330, 30], u: '°' }, { k: 'v', n: t2('Speed', 'चाल'), r: [2, 8, 2], u: 'm/s' }], b: [{ k: 'play', n: t2('Whirl and let go', 'घुमाओ और छोड़ो'), go: 1, play: 1, e: 'done' }],
    draw: (S, t) => { const C = [180, 160], R = 72, end = 360 + S.q, on = S.p < 0.65, a = (on ? end * S.p / 0.65 : end) * RAD, u = [-Math.sin(a), -Math.cos(a)], P0 = [C[0] + R * Math.cos(a), C[1] - R * Math.sin(a)], far = on ? 0 : (S.p - 0.65) / 0.35 * 88, P = [P0[0] + u[0] * far, P0[1] + u[1] * far], V = 14 + S.v * 5, qa = S.q * RAD, M = [C[0] + R * Math.cos(qa), C[1] - R * Math.sin(qa)];
      return `<circle cx="180" cy="160" r="${R}" fill="none" stroke="#CDBFA6" stroke-width="3" stroke-dasharray="7 6"/>` + dot(...C, 5, INK) + dot(...M, 12, 'none', PL) + (on ? ln(...C, ...P, INK, 2.5) + arr(...P, P[0] - Math.cos(a) * (10 + S.v * 5), P[1] + Math.sin(a) * (10 + S.v * 5), RE, 4) : ln(...C, C[0] + 34 * Math.cos(a), C[1] - 34 * Math.sin(a), INK, 2.5) + ln(...P0, ...P, SA, 3, '6 5')) + arr(...P, P[0] + u[0] * V, P[1] + u[1] * V, TE, 4) + ball(...P, SA, 9) + txt(t('ring: let go here', 'घेरा: यहाँ छोड़ो'), 12, 24, { a: 'start', s: 14, f: PL }) + txt('v', 338, 24, { f: TE, s: 17 }) + txt(on ? 'a' : 'a = 0', 348, 306, { a: 'end', f: RE, s: 17 }); },
    cards: (S, t) => [[t('Radius', 'त्रिज्या'), '2 m'], [t('While whirling: a = v²/R', 'घूमते समय: a = v²/R'), num(S.v * S.v / 2) + ' m/s²'], [t('After letting go: a', 'छोड़ने के बाद: a'), S.p === 1 ? '0' : '–']],
    note: (S, t) => (S.p === 1 ? t('No string, no pull to the centre. The stone goes straight, along the velocity it had at that moment.', 'डोरी नहीं, तो केंद्र की तरफ़ खिंचाव नहीं। पत्थर उस पल के वेग की दिशा में सीधा गया।') : t('Green: velocity. Red: acceleration, towards the centre.', 'हरा: वेग। लाल: त्वरण, केंद्र की तरफ़।')),
  };
  const NAMES = { whirl: 'v?: 2..8 m/s, q?: 0..330 degrees', galileo: 'a?: 0..60 degrees', impulse: 'v?: 6..18 m/s, T?: 0.02..0.12 s', lift: 'a?: −10..6 m/s², m?: 20..80 kg', bank: 'v?: 5..30 m/s, b?: 0..30 degrees, mu?: 0..0.8', launch: 'v?: 10..30 m/s, a?: 15..75 degrees', twoballs: 'u?: 0..20 m/s', plane: 'vx?: 0..6, ay?: −2..2, t?: 0..6', deltav: 'd?: 5..90 degrees' };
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
.mcb { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); max-width: 640px; margin: 0 auto; } .mcb > * { flex: 0 0 auto; }
.mcb svg { width: 100%; display: block; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; }
.mcb svg [data-key] { cursor: grab; touch-action: none; outline: none; } .mcb svg [data-key]:focus-visible circle { stroke: #1C1B1A; stroke-width: 4; }
.mcb-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; } .mcb-row:empty { display: none; }
.mcb button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 14px; font: inherit; font-weight: 700; cursor: pointer; }
.mcb button.go { background: #C2410C; border-color: #C2410C; color: #fff; } .mcb button[aria-pressed="true"] { background: #E4F3EA; border-color: #0F766E; color: #1C1B1A; }
.mcb label { flex: 1 1 200px; font-weight: 700; font-size: 15px; } .mcb label output { float: right; } .mcb input { width: 100%; min-height: 44px; accent-color: #C2410C; display: block; }
.mcb-c { display: grid; grid-template-columns: repeat(auto-fit, minmax(98px, 1fr)); gap: 8px; } .mcb-c div { border: 1.5px solid var(--line); border-radius: 14px; padding: 8px 10px; background: var(--surface); font-size: 14px; } .mcb-c b { display: block; font-size: 18px; }
.mcb-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }`;
  function mount(root, c, api) {
    const M = MODES[c.mode], S = { p: 0, on: false, show: '' }, t = (en, hi) => esc(api.t({ en, hi })); let dead = false, raf = 0, drag = '';
    Object.entries(M.own).forEach(([k, v]) => { const q = has(c, k) ? c[k] : v[2]; S[k] = Array.isArray(q) ? q.slice() : q; });
    root.innerHTML = `<div class="mcb"><svg viewBox="0 0 360 ${M.h}" role="img" aria-label="${esc(api.t(M.name))}"></svg><div class="mcb-row">${(M.b || []).map((b) => `<button type="button" data-key="${b.k}"${b.go ? ' class="go"' : ''}>${esc(api.t(b.n))}</button>`).join('')}</div>
      <div class="mcb-row">${(M.s || []).map((s) => `<label>${esc(api.t(s.n))}<output data-o="${s.k}"></output><input type="range" data-key="slider:${s.k}" min="${s.r[0]}" max="${s.r[1]}" step="${s.r[2]}" value="${S[s.k]}" aria-label="${esc(api.t(s.n))}"></label>`).join('')}</div><div class="mcb-c"></div><p class="mcb-note" aria-live="polite"></p></div>`;
    const svg = root.querySelector('svg');
    const draw = () => {
      const hold = document.activeElement && svg.contains(document.activeElement) ? document.activeElement.dataset.key : '';
      svg.innerHTML = M.draw(S, t) + (M.d || []).map((k) => { const [x, y] = M.at(S, k); return `<g data-key="drag:${k}" tabindex="0" role="button" aria-label="${esc(api.t(M.dn ? M.dn[k] : t2('Drag point', 'खींचने वाला बिंदु')))}">${dot(x, y, 20, 'rgba(232,112,42,.18)')}${dot(x, y, 8, SA, '#fff')}</g>`; }).join('');
      if (hold) { const h = svg.querySelector(`[data-key="${hold}"]`); if (h) h.focus(); }
      (M.s || []).forEach((s) => { root.querySelector(`[data-o="${s.k}"]`).textContent = num(S[s.k], 2) + (s.u ? ' ' + s.u : ''); });
      root.querySelector('.mcb-c').innerHTML = M.cards(S, t).map(([k, v]) => `<div>${k}<b>${v}</b></div>`).join('');
      root.querySelector('.mcb-note').innerHTML = M.note(S, t);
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
    id: 'mechbench', css, validate, keys, mount, demo: { mode: 'twoballs' },
    meta: {
      id: 'mechbench', colour: '#0F766E', tier: 'medium', name: t2('Mechanics bench', 'यांत्रिकी बेंच'),
      about: t2('Change a speed, a mass or an angle and watch the scene obey the laws of mechanics.', 'चाल, द्रव्यमान या कोण बदलो और देखो कि दृश्य यांत्रिकी के नियमों पर कैसे चलता है।'),
      subjects: 'physics 9–11 (motion in a plane, laws of motion, energy, rotation), physical education 11–12',
      config: Object.entries(NAMES).map(([k, v]) => `{ mode: '${k}', ${v} }`).join(' | '), targets: allOf('targets'), events: allOf('events').map((e) => e.replace(':*', ':<value>')),
      notes: 'g = 10 m/s² unless a mode says otherwise. Sliders report <key>:<value> when released; a play button reports done.',
    },
  });
})();
