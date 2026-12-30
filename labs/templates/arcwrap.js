// Template: Arc wrap. A string is laid along a circle and pulled straight, so an angle can be read from a length.
//   wrap: lay radius-long pieces of string round the circle, one tap at a time; each piece turns the angle by 1 radian.
//   arc:  change the radius and the angle; the arc is unrolled below and its length is worked out as radius × angle.
//   turn: turn a ray either way, past a full turn if needed, and read the measure and the place where it stops.
// Config: { mode: 'wrap' } | { mode: 'arc', r: [min, max], asks?: [{ len: k }] (make an arc of k × π) } | { mode: 'turn', asks?: [degrees ×1–5] }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const mi = (n, d = 2) => String(Math.round(n * 10 ** d) / 10 ** d).replace('-', '−');
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  const isInt = Number.isInteger;
  // degrees as a multiple of π in lowest terms
  function piOf(d, by = 180) { if (!d) return '0'; const g = gcd(d, by), n = Math.abs(d) / g, q = by / g; return `${d < 0 ? '−' : ''}${n === 1 ? '' : n}π${q === 1 ? '' : '/' + q}`; }
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = [], ok = { wrap: [], arc: ['r', 'asks'], turn: ['asks'] }[c.mode];
    if (!ok) return ['mode must be wrap, arc or turn'];
    Object.keys(c).forEach((k) => { if (!['mode', ...ok].includes(k)) e.push('unknown key: ' + k); });
    if (c.mode === 'arc') {
      if (!Array.isArray(c.r) || c.r.length !== 2 || !c.r.every(isInt) || c.r[0] < 1 || c.r[1] > 12 || c.r[1] - c.r[0] < 2) return [...e, 'r: [min, max] whole numbers from 1 to 12, at least 2 apart'];
      if (c.asks) { if (!Array.isArray(c.asks) || !c.asks.length || c.asks.length > 5) e.push('asks: 1 to 5'); else c.asks.forEach((q, i) => { let hit = false; for (let r = c.r[0]; r <= c.r[1]; r++) for (let d = 15; d <= 360; d += 15) if (q && Math.abs(r * d / 180 - q.len) < 1e-9) hit = true; if (!hit) e.push(`asks ${i}: this arc cannot be made`); }); }
    }
    if (c.mode === 'turn' && c.asks && !(Array.isArray(c.asks) && c.asks.length && c.asks.length < 6 && c.asks.every((d) => isInt(d) && d && d % 15 === 0 && Math.abs(d) <= 720))) e.push('asks: 1 to 5 angles, multiples of 15 from −720 to 720');
    return e;
  }
  const keys = (c) => ({ targets: { wrap: ['lay', 'clear'], arc: ['slider:*', 'slider:r', 'slider:angle'], turn: ['slider:angle'] }[c.mode].concat((c.asks || []).map((_, i) => 'ask:' + i)), events: (c.mode === 'wrap' ? ['laid', 'laid:1', 'laid:3', 'laid:6', 'full'] : ['changed']).concat(c.mode === 'turn' ? ['past', 'negative'] : [], (c.asks || []).flatMap((_, i) => ['picked:' + i, 'hit:' + i])) });
  const css = `
.arw > * { flex: 0 0 auto; }
.arw { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.arw-row { display: flex; flex-wrap: wrap; gap: 8px; }
.arw button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 14px; font: inherit; font-weight: 700; font-size: 16px; cursor: pointer; }
.arw button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; } .arw button.go { background: #E8702A; border-color: #E8702A; color: #1C1B1A; }
.arw-box { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 6px; } .arw-box svg { display: block; width: 100%; max-width: 480px; margin: 0 auto; }
.arw label { display: grid; gap: 2px; font-weight: 700; } .arw input[type="range"] { width: 100%; height: 44px; margin: 0; accent-color: #E8702A; }
.arw-h { margin: 0; font-weight: 700; font-size: 17px; } .arw-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 700; font-size: 17px; min-height: 44px; } .arw-note.ok { background: #E4F3EA; color: #1C1B1A; }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), S = { i: 0, n: 0, full: false, r: c.r ? Math.round((c.r[0] + c.r[1]) / 2) : 3, d: c.mode === 'arc' ? 60 : 45 }; let dead = false;
    const COL = ['#0369A1', '#C2410C', '#0F766E', '#6D28D9', '#B42318', '#E8702A'];
    const pt = (cx, cy, r, a) => `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy - r * Math.sin(a)).toFixed(1)}`;
    const arc = (cx, cy, r, a, b) => { const N = Math.max(2, Math.ceil(Math.abs(b - a) * 12)); return Array.from({ length: N + 1 }, (_, i) => (i ? 'L' : 'M') + pt(cx, cy, r, a + ((b - a) * i) / N)).join(''); };
    const T = (x, y, s, o = '') => `<text x="${x}" y="${y}" font-size="15" font-weight="800" fill="#1C1B1A" ${o}>${s}</text>`, mid = 'text-anchor="middle"';
    function wrap() {
      const R = 54, cx = 180, cy = 104, P = [], L = []; const rest = 2 * Math.PI - 6;
      for (let k = 0; k < S.n; k++) { P.push(`<path d="${arc(cx, cy, 82, k, k + 1)}" fill="none" stroke="${COL[k]}" stroke-width="8"/><path d="M${cx} ${cy}L${pt(cx, cy, 82, k + 1)}" stroke="${COL[k]}" stroke-width="1.5" stroke-dasharray="4 4"/>${T(cx + 62 * Math.cos(k + 0.5), cy - 62 * Math.sin(k + 0.5) + 5, k + 1, mid)}`); L.push(`<path d="M${14 + k * 52} 226h${50}" stroke="${COL[k]}" stroke-width="8"/>`); }
      if (S.full) { P.push(`<path d="${arc(cx, cy, 82, 6, 6 + rest)}" fill="none" stroke="#1C1B1A" stroke-width="8"/>`); L.push(`<path d="M${14 + 312} 226h${(rest * 52).toFixed(1)}" stroke="#1C1B1A" stroke-width="8"/>`); }
      return `<svg viewBox="0 0 360 250" role="img" aria-label="${t('String laid round a circle', 'वृत्त पर लिपटी डोरी')}"><circle cx="${cx}" cy="${cy}" r="82" fill="#FBF1D3" stroke="#8A8172" stroke-width="2"/>${P.join('')}<path d="M${cx} ${cy}H${cx + 82}" stroke="#1C1B1A" stroke-width="3"/><circle cx="${cx}" cy="${cy}" r="4" fill="#1C1B1A"/>${T(cx + 90, cy + 5, 'r')}<path d="M14 238H346" stroke="#D9D2C5" stroke-width="1.5"/>${L.join('')}${T(14, 212, t('The string, pulled straight', 'वही डोरी, सीधी करके'))}</svg>`;
    }
    function arcs() {
      const th = (S.d * Math.PI) / 180, u = Math.min(76 / c.r[1], 330 / (2 * Math.PI * c.r[1])) , big = 76 / c.r[1], R = S.r * big, cx = 180, cy = 92, len = S.r * th * u;
      return `<svg viewBox="0 0 360 250" role="img" aria-label="${t('An arc and its length', 'चाप और उसकी लंबाई')}"><circle cx="${cx}" cy="${cy}" r="${R}" fill="#FFFDF9" stroke="#D9D2C5" stroke-width="2"/><path d="M${cx} ${cy}${arc(cx, cy, R, 0, th).replace('M', 'L')}Z" fill="#FBF1D3" stroke="none"/><path d="M${cx + R} ${cy}H${cx}L${pt(cx, cy, R, th)}" fill="none" stroke="#1C1B1A" stroke-width="2.5"/><path d="${arc(cx, cy, R, 0, th)}" fill="none" stroke="#C2410C" stroke-width="7"/><path d="${arc(cx, cy, 15, 0, th)}" fill="none" stroke="#0F766E" stroke-width="3"/>
        <path d="M14 214h${len.toFixed(1)}" stroke="#C2410C" stroke-width="8"/>${Array.from({ length: Math.floor(th + 1e-9) + 1 }, (_, k) => `<path d="M${(14 + k * S.r * u).toFixed(1)} 204v20" stroke="#1C1B1A" stroke-width="2"/>`).join('')}${T(14, 196, t('The arc, pulled straight. Marks: one radius each', 'चाप, सीधी करके। निशान: एक-एक त्रिज्या'), 'style="font-size:13px"')}${T(14, 243, `l = ${piOf(S.r * S.d)} ≈ ${mi(S.r * th)} cm`)}</svg>`;
    }
    function turns() {
      const th = (S.d * Math.PI) / 180, cx = 180, cy = 110, N = Math.max(2, Math.ceil(Math.abs(S.d) / 6)), sp = Array.from({ length: N + 1 }, (_, i) => (i ? 'L' : 'M') + pt(cx, cy, 26 + (Math.abs(S.d) * i) / N / 16, (th * i) / N)).join('');
      return `<svg viewBox="0 0 360 226" role="img" aria-label="${mi(S.d)}°"><defs><marker id="arw-m" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#C2410C"/></marker></defs><path d="M60 ${cy}H300M${cx} 10V212" stroke="#D9D2C5" stroke-width="2"/><path d="M${cx} ${cy}H${cx + 96}" stroke="#0369A1" stroke-width="4"/><path d="M${cx} ${cy}L${pt(cx, cy, 96, th)}" stroke="#0F766E" stroke-width="4"/>${S.d ? `<path d="${sp}" fill="none" stroke="#C2410C" stroke-width="3.5" marker-end="url(#arw-m)"/>` : ''}<circle cx="${cx}" cy="${cy}" r="5" fill="#1C1B1A"/>${T(288, cy + 22, t('start', 'शुरू'), 'style="fill:#0369A1"')}</svg>`;
    }
    const q = () => c.asks && c.asks[S.i], ok = () => (c.mode === 'arc' ? c.asks && Math.abs(S.r * S.d / 180 - q().len) < 1e-9 : c.asks && S.d === q());
    const kpi = (k) => { const n = k * 12; return isInt(n) ? piOf(n, 12) : mi(k) + 'π'; };
    function words() {
      if (c.mode === 'wrap') return S.full ? t('Full circle: 6 radii and about 0.28 of a radius more. 2π ≈ 6.28 radians = 360°', 'पूरा चक्कर: 6 त्रिज्याएँ और लगभग 0.28 त्रिज्या और। 2π ≈ 6.28 रेडियन = 360°') : `${S.n} ${t('radian', 'रेडियन')} ≈ ${mi((S.n * 180) / Math.PI, 1)}°`;
      if (c.mode === 'arc') return `θ = ${S.d}° = ${piOf(S.d)} ${t('radian', 'रेडियन')}<br>l = r × θ = ${S.r} × ${piOf(S.d)} = ${piOf(S.r * S.d)} cm`;
      const m = ((S.d % 360) + 360) % 360, tn = Math.trunc(Math.abs(S.d) / 360);
      return `${mi(S.d)}° = ${piOf(S.d)} ${t('radian', 'रेडियन')}<br>${S.d < 0 ? t('Clockwise, so negative.', 'घड़ी की दिशा में, इसलिए ऋणात्मक।') : S.d ? t('Anticlockwise, so positive.', 'घड़ी से उल्टी दिशा में, इसलिए धनात्मक।') : ''} ${tn ? `${t('Full turns', 'पूरे चक्कर')}: ${tn}.` : ''} ${t('It stops where', 'यह वहीं रुकता है जहाँ')} ${m}° ${t('stops.', 'रुकता है।')}`;
    }
    function paint() { root.querySelector('.arw-box').innerHTML = { wrap, arc: arcs, turn: turns }[c.mode](); const v = root.querySelector('.arw-note'); v.innerHTML = words(); v.className = 'arw-note' + ((c.mode === 'wrap' ? S.full : ok()) ? ' ok' : ''); const l = root.querySelector('[data-r]'), a = root.querySelector('[data-a]'); if (l) l.textContent = `${S.r} cm`; if (a) a.textContent = `${mi(S.d)}°`; }
    function draw() {
      root.innerHTML = `<div class="arw">${c.asks && c.asks.length > 1 ? `<div class="arw-row" role="group">${c.asks.map((_, i) => `<button type="button" data-key="ask:${i}" aria-pressed="${i === S.i}">${i + 1}</button>`).join('')}</div>` : ''}${c.asks ? `<p class="arw-h">${c.mode === 'arc' ? `${t('Make an arc of length', 'इतनी लंबी चाप बनाओ:')} ${kpi(q().len)} cm` : `${t('Turn the ray to', 'किरण को इतना घुमाओ:')} ${mi(q())}°`}</p>` : ''}<div class="arw-box"></div><p class="arw-note" aria-live="polite"></p>
        ${c.mode === 'wrap' ? `<div class="arw-row"><button type="button" class="go" data-key="lay">${t('Lay one radius of string', 'एक त्रिज्या डोरी रखो')}</button><button type="button" data-key="clear">${t('Start again', 'फिर से')}</button></div>` : `${c.mode === 'arc' ? `<label><span>${t('Radius', 'त्रिज्या')} r = <b data-r></b></span><input type="range" data-key="slider:r" min="${c.r[0]}" max="${c.r[1]}" step="1" value="${S.r}"></label>` : ''}<label><span>${t('Angle', 'कोण')} θ = <b data-a></b></span><input type="range" data-key="slider:angle" min="${c.mode === 'arc' ? 15 : -720}" max="${c.mode === 'arc' ? 360 : 720}" step="15" value="${S.d}"></label>`}</div>`;
      paint();
    }
    const input = (ev) => {
      const el = ev.target.closest('input[data-key]'); if (!el || dead) return; const k = el.dataset.key, p = k === 'slider:r' ? 'r' : 'd';
      if (!api.allowed(k) && !api.allowed('slider:*')) { el.value = S[p]; api.nudge(k); return; }
      S[p] = +el.value; paint(); const out = ['changed']; if (c.mode === 'turn') { if (Math.abs(S.d) > 360) out.push('past'); if (S.d < 0) out.push('negative'); } if (ok()) { out.push('hit:' + S.i); api.record(c.mode === 'arc' ? `${S.r} × ${piOf(S.d)}` : `${S.d}°`); }
      out.forEach((e) => api.emit(e));
    };
    const click = (ev) => {
      const b = ev.target.closest('button[data-key]'); if (!b || dead) return; const k = b.dataset.key, out = []; if (!api.allowed(k)) { api.nudge(k); return; }
      if (k === 'lay') { if (S.full) return; if (S.n < 6) { S.n++; out.push('laid'); if ([1, 3, 6].includes(S.n)) out.push('laid:' + S.n); } else { S.full = true; out.push('full'); api.celebrate(); api.record('2π'); } paint(); }
      else if (k === 'clear') { S.n = 0; S.full = false; paint(); } else { S.i = +k.slice(4); out.push('picked:' + S.i); draw(); }
      out.forEach((e) => api.emit(e));
    };
    root.addEventListener('input', input); root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('input', input); root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'arcwrap', css, validate, keys, mount, demo: { mode: 'arc', r: [2, 8], asks: [{ len: 2 }, { len: 3 }] },
    meta: {
      id: 'arcwrap', colour: '#0F766E', tier: 'mid', name: t2('Arc wrap', 'चाप और डोरी'),
      about: t2('Lay radius-long string round a circle, unroll an arc to find its length, and turn a ray past a full turn.', 'वृत्त पर त्रिज्या जितनी डोरी रखो, चाप को सीधा करके लंबाई निकालो, और किरण को पूरे चक्कर से आगे घुमाओ।'),
      subjects: 'maths 10–11 (radian measure, arc length, angles of any size), physics (angular displacement)',
      config: "{ mode: 'wrap' } | { mode: 'arc', r: [min, max] (1–12), asks?: [{ len: k }] arc of k × π } | { mode: 'turn', asks?: [multiples of 15 from −720 to 720] }",
      targets: ['lay', 'clear', 'slider:*', 'slider:r', 'slider:angle', 'ask:<n>'], events: ['laid', 'laid:1', 'laid:3', 'laid:6', 'full', 'changed', 'past', 'negative', 'picked:<n>', 'hit:<n>'],
      notes: 'Six radius pieces fit and a small gap is left; the seventh tap closes it. Angles move in steps of 15°.',
    },
  });
})();
