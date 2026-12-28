// Template: Life cycle and chromosome sets. The child moves a life cycle on one stage at a time; each stage is drawn with
// its nuclei (n, n+n or 2n) on a ring, and the reading says how many sets each cell has. Config: { cycles: [1-4 ids] }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  // [id, name, sets: 1 = n, 'd' = n+n, 2 = 2n, many cells]
  const st = (id, name, sets, many) => ({ id, name, sets, many: !!many });
  const fuseG = st('syngamy', t2('Gametes fuse', 'युग्मक मिलते हैं'), 2);
  const gam = st('gametes', t2('Gametes', 'युग्मक'), 1);
  const mei = st('meiosis', t2('Meiosis', 'अर्धसूत्री विभाजन'), 1);
  const CYCLE = {
    mould: { n: t2('Bread mould', 'ब्रेड की फफूँद'), s: [st('mycelium', t2('Mycelium', 'कवक जाल'), 1, true), st('plasmogamy', t2('Plasmogamy: cytoplasm joins', 'प्लैज़्मोगैमी: कोशिकाद्रव्य मिलता है'), 'd'), st('karyogamy', t2('Karyogamy: nuclei join', 'कैरियोगैमी: केंद्रक मिलते हैं'), 2), mei, st('spores', t2('Spores', 'बीजाणु'), 1)] },
    mushroom: { n: t2('Mushroom', 'मशरूम'), s: [st('mycelium', t2('Mycelium', 'कवक जाल'), 1, true), st('plasmogamy', t2('Plasmogamy: cytoplasm joins', 'प्लैज़्मोगैमी: कोशिकाद्रव्य मिलता है'), 'd'), st('dikaryon', t2('Dikaryon grows (n+n)', 'डाइकैरियॉन बढ़ता है (n+n)'), 'd', true), st('karyogamy', t2('Karyogamy in the basidium', 'बेसिडियम में कैरियोगैमी'), 2), mei, st('spores', t2('Basidiospores', 'बेसिडियोस्पोर'), 1)] },
    haplontic: { n: t2('Haplontic (many algae)', 'हैप्लॉन्टिक (कई शैवाल)'), s: [st('gametophyte', t2('Gametophyte: the main plant', 'युग्मकोद्भिद: मुख्य पौधा'), 1, true), gam, st('zygote', t2('Zygote', 'युग्मनज'), 2), mei, st('spores', t2('Spores', 'बीजाणु'), 1)] },
    diplontic: { n: t2('Diplontic (seed plants)', 'डिप्लॉन्टिक (बीज वाले पौधे)'), s: [st('sporophyte', t2('Sporophyte: the main plant', 'बीजाणुद्भिद: मुख्य पौधा'), 2, true), mei, st('gametophyte', t2('Gametophyte: a few cells', 'युग्मकोद्भिद: कुछ कोशिकाएँ'), 1), gam, st('zygote', t2('Zygote', 'युग्मनज'), 2)] },
    moss: { n: t2('Moss', 'मॉस'), s: [st('gametophyte', t2('Leafy gametophyte: main plant', 'पत्तेदार युग्मकोद्भिद: मुख्य पौधा'), 1, true), gam, st('zygote', t2('Zygote', 'युग्मनज'), 2), st('sporophyte', t2('Sporophyte: lives on the gametophyte', 'बीजाणुद्भिद: युग्मकोद्भिद पर टिका'), 2, true), mei, st('spores', t2('Spores', 'बीजाणु'), 1)] },
    fern: { n: t2('Fern', 'फ़र्न'), s: [st('sporophyte', t2('Sporophyte: the main plant', 'बीजाणुद्भिद: मुख्य पौधा'), 2, true), mei, st('spores', t2('Spores', 'बीजाणु'), 1), st('gametophyte', t2('Small free prothallus', 'छोटा स्वतंत्र प्रोथैलस'), 1, true), gam, st('zygote', t2('Zygote', 'युग्मनज'), 2)] },
  };
  const has = (id) => Object.prototype.hasOwnProperty.call(CYCLE, id);
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = Object.keys(c).filter((k) => k !== 'cycles').map((k) => 'unknown key: ' + k), a = c.cycles;
    if (!Array.isArray(a) || !a.length || a.length > 4) e.push('cycles: 1 to 4 ids');
    else a.forEach((x) => { if (!has(x)) e.push(`cycles: "${x}" is not in the library (${Object.keys(CYCLE).join(', ')})`); });
    return e;
  }
  const keys = (c) => ({ targets: [...c.cycles.map((x) => 'cycle:' + x), 'next'], events: [...c.cycles.map((x) => 'picked:' + x), ...[...new Set(c.cycles.flatMap((x) => (has(x) ? CYCLE[x].s.map((s) => s.id) : [])))].map((s) => 'at:' + s), 'round'] });
  const css = `
.plc > * { flex: 0 0 auto; }
.plc { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.plc-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.plc button { min-height: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 14px; font: inherit; font-weight: 700; cursor: pointer; }
.plc button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.plc svg { width: 100%; max-width: 420px; align-self: center; height: auto; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; cursor: pointer; }
.plc svg text { font: 700 13px var(--font-body, sans-serif); fill: #1C1B1A; }
.plc-new { animation: plc-in .6s ease-out; } @keyframes plc-in { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .plc-new { animation: none; } }
.plc-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; text-align: center; }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), T = (x) => esc(api.t(x));
    const S = { id: c.cycles[0], i: 0 };
    let dead = false;
    const nucleus = (x, y, r, two) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${two ? '#6D28D9' : '#0369A1'}"/>`;
    // one drawn cell with its nuclei: n = one small blue, n+n = two blue, 2n = one big violet
    const cell = (x, y, s, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${s === 2 ? '#EFE9FB' : '#E3EEF9'}" stroke="#1C1B1A" stroke-width="1.5"/>` + (s === 'd' ? nucleus(x - r * 0.35, y, r * 0.26) + nucleus(x + r * 0.35, y, r * 0.26) : nucleus(x, y, r * (s === 2 ? 0.45 : 0.3), s === 2));
    function draw() {
      const cy = CYCLE[S.id], n = cy.s.length, cur = cy.s[S.i];
      const pos = cy.s.map((s, k) => { const a = -Math.PI / 2 + (k * 2 * Math.PI) / n; return [180 + 120 * Math.cos(a), 160 + 112 * Math.sin(a)]; });
      const arcs = pos.map(([x, y], k) => { const [nx, ny] = pos[(k + 1) % n], mx = x + (nx - x) * 0.5, my = y + (ny - y) * 0.5, a = Math.atan2(ny - y, nx - x); return `<path d="M${x + (nx - x) * 0.3} ${y + (ny - y) * 0.3}L${x + (nx - x) * 0.66} ${y + (ny - y) * 0.66}" stroke="#E7E1D6" stroke-width="3" fill="none"/><path d="M${mx + 8 * Math.cos(a)} ${my + 8 * Math.sin(a)}l${-9 * Math.cos(a - 0.6)} ${-9 * Math.sin(a - 0.6)}M${mx + 8 * Math.cos(a)} ${my + 8 * Math.sin(a)}l${-9 * Math.cos(a + 0.6)} ${-9 * Math.sin(a + 0.6)}" stroke="#C2410C" stroke-width="2.5" fill="none"/>`; }).join('');
      const nodes = pos.map(([x, y], k) => { const s = cy.s[k], on = k === S.i, r = 17; const body = s.many ? cell(x - 13, y + 7, s.sets, r * 0.8) + cell(x + 13, y + 7, s.sets, r * 0.8) + cell(x, y - 13, s.sets, r * 0.8) : cell(x, y, s.sets, r); return `<g${on ? ' class="plc-new"' : ''} opacity="${on ? 1 : 0.5}">${on ? `<circle cx="${x}" cy="${y}" r="31" fill="none" stroke="#E8702A" stroke-width="4"/>` : ''}${body}</g>`; }).join('');
      const word = cur.sets === 'd' ? 'n + n' : cur.sets === 2 ? '2n' : 'n';
      const say = cur.sets === 'd' ? t('two nuclei, one set each', 'दो केंद्रक, हर एक में एक सेट') : cur.sets === 2 ? t('diploid: two sets', 'द्विगुणित: दो सेट') : t('haploid: one set', 'अगुणित: एक सेट');
      root.innerHTML = `<div class="plc">
        <div class="plc-row" role="group" aria-label="${t('Life cycle', 'जीवन चक्र')}">${c.cycles.map((x) => `<button type="button" data-key="cycle:${x}" aria-pressed="${x === S.id}">${T(CYCLE[x].n)}</button>`).join('')}</div>
        <svg viewBox="0 0 360 320" data-key="next" role="img" aria-label="${T(cur.name)}: ${word}">${arcs}${nodes}<text x="180" y="156" text-anchor="middle" style="font-size:30px">${word}</text><text x="180" y="180" text-anchor="middle">${say}</text></svg>
        <p class="plc-note" aria-live="polite">${S.i + 1}/${n} · ${T(cur.name)}</p>
        <div class="plc-row"><button type="button" data-key="next">${t('Next stage', 'अगला चरण')}</button></div></div>`;
    }
    function act(key) {
      const [a, v] = key.split(':'), out = [];
      if (a === 'cycle') { S.id = v; S.i = 0; out.push('picked:' + v); }
      else { S.i = (S.i + 1) % CYCLE[S.id].s.length; out.push('at:' + CYCLE[S.id].s[S.i].id); if (S.i === 0) { out.push('round'); api.record(api.t(CYCLE[S.id].n) + ' ✓'); } }
      draw(); out.forEach((e) => api.emit(e));
      const f = root.querySelector(`button[data-key="${key}"]`); if (f) f.focus({ preventScroll: true });
    }
    const click = (ev) => { const b = ev.target.closest('[data-key]'); if (!b || dead) return; const k = b.getAttribute('data-key'); if (!api.allowed(k)) { api.nudge(k); return; } act(k); };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'ploidy', css, validate, keys, mount, demo: { cycles: ['mould', 'mushroom'] },
    meta: { id: 'ploidy', colour: '#6D28D9', tier: 'medium', name: t2('Life cycle and chromosome sets', 'जीवन चक्र और गुणसूत्र सेट'), about: t2('Move a life cycle on stage by stage and watch n, n+n and 2n change.', 'जीवन चक्र को चरण-दर-चरण चलाओ और n, n+n, 2n बदलते देखो।'), subjects: 'biology 11 (fungi, plant kingdom), biology 12 (reproduction)', config: '{ cycles: [id ×1–4] } ids: ' + Object.keys(CYCLE).join(', '), targets: ['cycle:<id>', 'next'], events: ['picked:<id>', 'at:<stage>', 'round'], notes: 'Schematic cycles; cells stand for the whole stage.' },
  });
})();
