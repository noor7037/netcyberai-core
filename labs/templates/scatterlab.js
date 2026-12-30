// Template: Scatter graph. The child picks a set of pairs, taps the graph to add points, and the correlation
// coefficient r is worked out from the points on screen (Pearson). Rule: r >= 0.5 positive, r <= -0.5 negative,
// |r| < 0.3 near zero, otherwise weak. Config:
//   { x: {en,hi}, y: {en,hi}, sets: [{ id, label: {en,hi}, pts: [[0-10, 0-10] x 3-15] }] (1-3) }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const bi = (x) => x && typeof x.en === 'string' && typeof x.hi === 'string';
  function validate(c) {
    const e = [];
    if (!c || !bi(c.x) || !bi(c.y)) return ['x and y need {en, hi}'];
    if (!Array.isArray(c.sets) || c.sets.length < 1 || c.sets.length > 3) return ['sets: 1 to 3'];
    c.sets.forEach((s, i) => { if (!s || !s.id || !bi(s.label) || !Array.isArray(s.pts) || s.pts.length < 3 || s.pts.length > 15 || !s.pts.every((p) => Array.isArray(p) && p.length === 2 && p.every((v) => v >= 0 && v <= 10))) e.push('sets[' + i + ']: id, label, 3 to 15 pts from 0 to 10'); });
    return e;
  }
  const rOf = (p) => { const n = p.length, mx = p.reduce((a, q) => a + q[0], 0) / n, my = p.reduce((a, q) => a + q[1], 0) / n; let s = 0, a = 0, b = 0; p.forEach(([x, y]) => { s += (x - mx) * (y - my); a += (x - mx) ** 2; b += (y - my) ** 2; }); return a && b ? s / Math.sqrt(a * b) : 0; };
  const kind = (r) => (r >= 0.5 ? 'positive' : r <= -0.5 ? 'negative' : Math.abs(r) < 0.3 ? 'zero' : 'weak');
  const WORD = { positive: t2('Positive: as one goes up, the other tends to go up.', 'धनात्मक: एक बढ़े तो दूसरा भी बढ़ने की ओर।'), negative: t2('Negative: as one goes up, the other tends to go down.', 'ऋणात्मक: एक बढ़े तो दूसरा घटने की ओर।'), zero: t2('Near zero: no clear straight-line link.', 'लगभग शून्य: कोई साफ़ सीधी कड़ी नहीं।'), weak: t2('Weak: a slight tendency only.', 'कमज़ोर: बस हल्का सा रुझान।') };
  const keys = (c) => ({ targets: [...(c.sets || []).map((s) => 'set:' + s.id), 'set:*', 'plot'], events: ['shown', ...(c.sets || []).map((s) => 'shown:' + s.id), 'added', 'r:positive', 'r:negative', 'r:zero', 'r:weak'] });
  const css = `
.sc { display: flex; flex-direction: column; gap: 8px; padding: 8px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.sc > * { flex: 0 0 auto; }
.sc svg { width: 100%; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 16px; touch-action: manipulation; }
.sc-row { display: flex; flex-wrap: wrap; gap: 6px; } .sc-row button { flex: 1 1 90px; min-height: 44px; border-radius: 12px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); font: inherit; font-weight: 700; cursor: pointer; }
.sc-row button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.sc-note { margin: 0; font-size: 14px; font-weight: 700; text-align: center; }
.sc-dot { transition: cx .4s, cy .4s; }`;
  const X = (v) => 40 + v * 26, Y = (v) => 200 - v * 18;
  function mount(root, c, api) {
    const T = (x) => esc(api.t(x));
    const S = { i: 0, pts: c.sets[0].pts.slice() };
    function draw() {
      const r = rOf(S.pts), k = kind(r), n = S.pts.length;
      const mx = S.pts.reduce((a, q) => a + q[0], 0) / n, my = S.pts.reduce((a, q) => a + q[1], 0) / n;
      let sxy = 0, sxx = 0; S.pts.forEach(([x, y]) => { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; });
      const m = sxx ? sxy / sxx : 0, clip = (v) => Math.max(0, Math.min(10, v));
      root.innerHTML = `<div class="sc"><svg viewBox="0 0 320 236" role="img" aria-label="${T(c.y)} / ${T(c.x)}"><rect data-key="plot" x="40" y="20" width="260" height="180" fill="#FFFDF9"/>
        <path d="M40 16V200H306" fill="none" stroke="#1C1B1A" stroke-width="2" pointer-events="none"/><path d="M40 ${Y(clip(my - m * mx))}L300 ${Y(clip(my + m * (10 - mx)))}" stroke="#E8702A" stroke-width="3" stroke-dasharray="7 6" pointer-events="none"/>
        ${S.pts.map(([x, y]) => `<circle class="sc-dot" cx="${X(x)}" cy="${Y(y)}" r="6" fill="#6D28D9" pointer-events="none"/>`).join('')}
        <text x="170" y="226" font-size="13" font-weight="700" text-anchor="middle" fill="#1C1B1A">${T(c.x)} →</text><text transform="translate(18 110) rotate(-90)" font-size="13" font-weight="700" text-anchor="middle" fill="#1C1B1A">${T(c.y)} →</text></svg>
        <p class="sc-note" aria-live="polite">r = ${r.toFixed(2)} · ${T(WORD[k])}</p>
        <div class="sc-row">${c.sets.map((s, i) => `<button type="button" data-key="set:${esc(s.id)}" aria-pressed="${S.i === i}">${T(s.label)}</button>`).join('')}</div>
        <p class="sc-note">${T(t2('Tap the graph to add a point.', 'बिंदु जोड़ने के लिए ग्राफ़ पर टैप करो।'))}</p></div>`;
    }
    const click = (ev) => {
      const b = ev.target.closest('[data-key]'); if (!b) return;
      const k = b.getAttribute('data-key');
      if (!api.allowed(k)) { api.nudge(k); return; }
      const out = [];
      if (k === 'plot') {
        const svg = root.querySelector('svg'), m = svg.getScreenCTM(); if (!m || S.pts.length >= 24) return;
        const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
        S.pts.push([Math.max(0, Math.min(10, (p.x - 40) / 26)), Math.max(0, Math.min(10, (200 - p.y) / 18))]); out.push('added');
      } else { S.i = c.sets.findIndex((s) => 'set:' + s.id === k); S.pts = c.sets[S.i].pts.slice(); out.push('shown', 'shown:' + c.sets[S.i].id); }
      const kk = kind(rOf(S.pts)); out.push('r:' + kk); api.record('r = ' + rOf(S.pts).toFixed(2));
      draw(); out.forEach((e) => api.emit(e));
    };
    root.addEventListener('click', click); draw();
    return { destroy() { root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  const demo = { x: t2('Hours of study', 'पढ़ाई के घंटे'), y: t2('Score', 'अंक'), sets: [{ id: 'up', label: t2('Class A', 'कक्षा A'), pts: [[1, 2], [3, 3], [5, 6], [7, 6], [9, 9]] }, { id: 'flat', label: t2('Class B', 'कक्षा B'), pts: [[1, 5], [3, 8], [5, 3], [7, 8], [9, 5]] }] };
  NCA_T.register({ id: 'scatterlab', css, validate, keys, mount, demo, meta: { id: 'scatterlab', colour: '#6D28D9', tier: 'medium', name: t2('Scatter graph', 'बिखराव ग्राफ़'), about: t2('Add points and see the correlation change.', 'बिंदु जोड़ो और सहसंबंध बदलता देखो।'), subjects: 'psychology 11–12, economics, statistics', config: '{ x, y, sets: [{ id, label, pts }] (1-3) }', targets: ['set:*', 'plot'], events: ['shown', 'added', 'r:positive', 'r:negative', 'r:zero', 'r:weak'], notes: 'r is Pearson’s coefficient of the points shown. Example numbers are made up for practice.' } });
})();
