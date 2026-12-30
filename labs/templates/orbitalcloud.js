// Template: Orbital cloud. Pick n, the subshell and the direction; 700 dots are drawn from the real hydrogen |ψ|², with
// radial nodes ringed and the graph of |ψ| against distance below. f orbitals are named but not drawn.
//   Config: { orbital: '1s'|'2s'|…|'4d', turn?: 'x'|'y'|'z'|'xy'|'yz'|'xz'|'x2'|'z2' }
(function () {
  const { esc } = window.NCA_LIB, t2 = (en, hi) => ({ en, hi });
  const R = { '1s': (r) => Math.exp(-r), '2s': (r) => (2 - r) * Math.exp(-r / 2), '2p': (r) => r * Math.exp(-r / 2), '3s': (r) => (27 - 18 * r + 2 * r * r) * Math.exp(-r / 3), '3p': (r) => r * (6 - r) * Math.exp(-r / 3), '3d': (r) => r * r * Math.exp(-r / 3), '4s': (r) => (192 - 144 * r + 24 * r * r - r ** 3) * Math.exp(-r / 4), '4p': (r) => r * (80 - 20 * r + r * r) * Math.exp(-r / 4), '4d': (r) => r * r * (12 - r) * Math.exp(-r / 4) };
  const NODE = { '1s': [], '2s': [2], '2p': [], '3s': [1.902, 7.098], '3p': [6], '3d': [], '4s': [1.872, 6.611, 15.518], '4p': [5.528, 14.472], '4d': [12] };
  const A = { x: (x) => x, y: (x, y) => y, z: (x, y, z) => z, xy: (x, y) => 2 * x * y, yz: (x, y, z) => 2 * y * z, xz: (x, y, z) => 2 * x * z, x2: (x, y) => x * x - y * y, z2: (x, y, z) => (3 * z * z - 1) / 2, s: () => 1 };
  const TURN = { s: ['s'], p: ['x', 'y', 'z'], d: ['xy', 'yz', 'xz', 'x2', 'z2'] }, LAB = { x: 'pₓ', y: 'p<sub>y</sub>', z: 'p<sub>z</sub>', xy: 'd<sub>xy</sub>', yz: 'd<sub>yz</sub>', xz: 'd<sub>xz</sub>', x2: 'd<sub>x²−y²</sub>', z2: 'd<sub>z²</sub>' }, LV = { s: 0, p: 1, d: 2 };
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = Object.keys(c).filter((k) => !['orbital', 'turn'].includes(k)).map((k) => 'unknown key: ' + k), has = Object.prototype.hasOwnProperty.call(R, c.orbital);
    if (!has) e.push('orbital must be one of ' + Object.keys(R).join(', '));
    if (c.turn != null && !(has && TURN[c.orbital[1]].includes(c.turn))) e.push('turn does not fit this orbital');
    return e;
  }
  const T = ['shell:*', 'sub:*', 'turn:*', 'zoom'], EV = ['zoomed', 'refused', ...Object.keys(R).map((k) => 'orbital:' + k), ...Object.keys(LAB).map((k) => 'turn:' + k)];
  const css = `
.orbc > * { flex: 0 0 auto; }
.orbc { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.orbc-pad { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 8px; } .orbc svg { width: 100%; max-width: 440px; display: block; margin: 0 auto; }
.orbc-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; } .orbc button { min-height: 44px; min-width: 44px; flex: 1; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 8px; font: inherit; font-weight: 700; cursor: pointer; } .orbc button:disabled { opacity: .4; }
.orbc button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; } .orbc-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 64px; }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), S = { n: +c.orbital[0], l: c.orbital[1], m: c.turn || (c.orbital[1] === 'p' ? 'z' : TURN[c.orbital[1]][0]), same: false }; let dead = false;
    root.innerHTML = `<div class="orbc"><div class="orbc-pad"><svg viewBox="0 0 360 330" role="img" aria-label="${t('Dot cloud of the orbital and a graph of probability density', 'कक्षक का बिंदु-बादल और प्रायिकता घनत्व का ग्राफ़')}"></svg></div><div class="orbc-row"><b>n</b>${[1, 2, 3, 4].map((n) => `<button type="button" data-key="shell:${n}">${n}</button>`).join('')}</div><div class="orbc-row"><b>l</b>${['s', 'p', 'd'].map((l) => `<button type="button" data-key="sub:${l}">${LV[l]} (${l})</button>`).join('')}</div><div class="orbc-row turns"></div><p class="orbc-note" aria-live="polite"></p><button type="button" data-key="zoom"></button></div>`;
    const q = (s) => root.querySelector(s);
    function sample(o) {
      const f = R[o], N = 1200, max = 45, cdf = [0]; for (let i = 1; i <= N; i++) { const r = i * max / N; cdf.push(cdf[i - 1] + (r * f(r)) ** 2); } const tot = cdf[N]; let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      const inv = (u) => { let a = 0, b = N; while (a < b) { const k = (a + b) >> 1; if (cdf[k] < u * tot) a = k + 1; else b = k; } return a * max / N; }, g = A[S.l === 's' ? 's' : S.m], pts = [];
      while (pts.length < 700) { const z = 2 * rnd() - 1, p = 6.28318 * rnd(), s = Math.sqrt(1 - z * z), x = s * Math.cos(p), y = s * Math.sin(p); if (rnd() < g(x, y, z) ** 2) { const r = inv(rnd()); pts.push([x * r, y * r, z * r, g(x, y, z) * (f(r) >= 0 ? 1 : -1)]); } }
      return { pts, r90: inv(0.9) };
    }
    function draw() {
      const o = S.n + S.l, { pts, r90 } = sample(o), k = 88 / (S.same ? 34 : r90 * 1.12), tx = (s, x, y, a = 'middle', f = '#1C1B1A') => `<text x="${x}" y="${y}" font-size="13" font-weight="700" text-anchor="${a}" fill="${f}">${s}</text>`;
      const P = (x, y, z) => [180 + k * (0.94 * y - 0.42 * x), 106 - k * (z - 0.26 * x - 0.06 * y)], ax = (v, n) => { const f = 108 / k, a = P(...v.map((e) => -e * f)), b = P(...v.map((e) => e * f)), d = P(...v.map((e) => e * f * 1.08)); return `<path d="M${a.map((e) => e.toFixed(1)).join(' ')}L${b.map((e) => e.toFixed(1)).join(' ')}" stroke="#8A8175" stroke-width="1.3"/>${tx(n, d[0].toFixed(0), (d[1] + 4).toFixed(0))}`; };
      let s = ax([1, 0, 0], 'x') + ax([0, 1, 0], 'y') + ax([0, 0, 0.88], 'z');
      s += pts.map(([x, y, z, w]) => { const [a, b] = P(x, y, z); return a < 2 || a > 358 || b < 2 || b > 210 ? '' : `<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="1.9" fill="${w >= 0 ? '#C2410C' : '#6D28D9'}"/>`; }).join('');
      s += NODE[o].filter((r) => r * k < 104).map((r) => `<circle cx="180" cy="106" r="${(r * k).toFixed(1)}" fill="none" stroke="#0F766E" stroke-width="2" stroke-dasharray="6 4"/>`).join('') + '<circle cx="180" cy="106" r="3" fill="#1C1B1A"/>';
      const rm = S.same ? 34 : r90 * 1.3, f = R[o]; let mx = 0; for (let i = 0; i <= 200; i++) mx = Math.max(mx, f(i * rm / 200) ** 2); let p = ''; for (let i = 0; i <= 200; i++) { const v = Math.sqrt(f(i * rm / 200) ** 2 / mx); p += `${i ? 'L' : 'M'}${(40 + i * 1.5).toFixed(1)} ${(304 - 72 * v).toFixed(1)}`; }
      s += `<path d="M40 226V304H344" fill="none" stroke="#1C1B1A" stroke-width="2"/><path d="${p}" fill="none" stroke="#C2410C" stroke-width="3"/>` + NODE[o].map((r) => `<circle cx="${(40 + 300 * r / rm).toFixed(1)}" cy="304" r="5" fill="#0F766E"/>`).join('') + tx(t('|ψ|, outward from the nucleus', '|ψ|, नाभिक से बाहर की ओर'), 344, 232, 'end') + tx('0', 40, 322) + tx(`${Math.round(rm * 52.9)} pm`, 344, 322, 'end');
      q('svg').innerHTML = s;
      q('.turns').innerHTML = S.l === 's' ? '' : TURN[S.l].map((m) => `<button type="button" data-key="turn:${m}" aria-pressed="${m === S.m}">${S.n}${LAB[m]}</button>`).join('');
      root.querySelectorAll('[data-key^="shell:"],[data-key^="sub:"]').forEach((b) => { const [a, v] = b.dataset.key.split(':'); b.setAttribute('aria-pressed', String(a === 'shell' ? +v === S.n : v === S.l)); });
      q('[data-key="zoom"]').textContent = S.same ? api.t(t2('Fit this orbital to the picture', 'इस कक्षक को पूरे चित्र में दिखाओ')) : api.t(t2('Same scale for all orbitals', 'सब कक्षक एक ही पैमाने पर')); q('[data-key="zoom"]').setAttribute('aria-pressed', String(S.same));
      const l = LV[S.l], rn = S.n - l - 1; q('.orbc-note').innerHTML = `${o}: ${t('radial nodes', 'त्रिज्य नोड')} n − l − 1 = ${rn}, ${t('angular nodes', 'कोणीय नोड')} l = ${l}, ${t('total', 'कुल')} n − 1 = ${S.n - 1}. ${t('90% of the dots lie within', '90% बिंदु इतने के अंदर हैं')} ${Math.round(r90 * 52.9)} pm.${S.n === 4 ? ' ' + t('The 4f subshell also exists; it is not drawn here.', '4f उपकोश भी होता है; यहाँ नहीं बनाया है।') : ''}`;
    }
    const click = (ev) => {
      const b = ev.target.closest('button[data-key]'); if (!b || dead) return; const k = b.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; } const [a, v] = k.split(':');
      if (a === 'zoom') { S.same = !S.same; draw(); api.emit('zoomed'); return; }
      const n = a === 'shell' ? +v : S.n, l = a === 'sub' ? v : S.l;
      if (LV[l] > n - 1) { if (a === 'sub') { q('.orbc-note').innerHTML = `n = ${n}: ${t('l can only go up to n − 1, so there is no', 'l की सीमा n − 1 है, इसलिए नहीं होता')} ${n}${l}.`; api.emit('refused'); return; } S.n = n; S.l = 's'; S.m = 's'; draw(); api.emit('orbital:' + n + 's'); return; }
      S.n = n; if (l !== S.l) { S.l = l; S.m = l === 'p' ? 'z' : TURN[l][0]; } if (a === 'turn') S.m = v; draw(); if (a === 'turn') api.emit(k); else { api.emit('orbital:' + S.n + S.l); api.record(S.n + S.l); }
    };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({ id: 'orbitalcloud', css, validate, keys: () => ({ targets: T, events: EV }), mount, demo: { orbital: '2p', turn: 'z' },
    meta: { id: 'orbitalcloud', colour: '#C2410C', tier: 'light', name: t2('Orbital cloud', 'कक्षक का बादल'), about: t2('Choose quantum numbers and see where the electron is likely to be.', 'क्वांटम संख्याएँ चुनो और देखो कि इलेक्ट्रॉन कहाँ मिलने की संभावना है।'), subjects: 'chemistry 11–12 (orbitals, quantum numbers, nodes)', config: "{ orbital: '1s'…'4d', turn?: 'x'|'y'|'z'|'xy'|'yz'|'xz'|'x2'|'z2' }", targets: T, events: EV, notes: 'refused fires for a subshell the shell does not have. Dots come from the hydrogen wave functions; colour shows the sign of ψ; the graph shows |ψ|.' } });
})();
