// Template: Mole bench. Weigh a substance and read moles and particles at once: n = mass ÷ molar mass, N = n × 6.022 × 10²³.
//   Every box on the shelf is one mole and holds the same number of particles, whatever it weighs.
//   Config: { substances: [1-8 ids of SUB], start?: grams on the pan }
(function () {
  const { esc, sub } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi }), NA = 6.022e23;
  // formula, molar mass (school values), atoms in one particle, colour, name, kind of particle
  const SUB = {
    water: ['H2O', 18, 3, '#E3EEF9', t2('Water', 'पानी'), 'm'], carbon: ['C', 12, 1, '#1C1B1A', t2('Carbon', 'कार्बन'), 'a'], salt: ['NaCl', 58.5, 2, '#FFFDF9', t2('Common salt', 'नमक'), 'f'],
    iron: ['Fe', 56, 1, '#8A8178', t2('Iron', 'आयरन'), 'a'], oxygen: ['O2', 32, 2, '#FBE6E3', t2('Oxygen gas', 'ऑक्सीजन गैस'), 'm'], co2: ['CO2', 44, 3, '#E7E1D6', t2('Carbon dioxide', 'कार्बन डाइऑक्साइड'), 'm'],
    glucose: ['C6H12O6', 180, 24, '#FFFDF9', t2('Glucose', 'ग्लूकोज़'), 'm'], sodium: ['Na', 23, 1, '#D8D2C8', t2('Sodium', 'सोडियम'), 'a'], lithium: ['Li', 7, 1, '#D8D2C8', t2('Lithium', 'लिथियम'), 'a'], gold: ['Au', 197, 1, '#E0A92E', t2('Gold', 'सोना'), 'a'], methane: ['CH4', 16, 5, '#FBF1D3', t2('Methane', 'मेथेन'), 'm'],
  };
  const KIND = { m: t2('molecules', 'अणु'), a: t2('atoms', 'परमाणु'), f: t2('formula units', 'सूत्र इकाइयाँ') };
  const STEP = [100, 10, 1, 0.5], MARK = [0.25, 0.5, 1, 1.5, 2, 3, 4, 5, 10];
  const SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹', sci = (v) => { if (!v) return '0'; const [m, e] = v.toExponential(3).split('e'); return `${m} × 10${String(+e).replace('-', '⁻').replace(/\d/g, (d) => SUPS[d])}`; };
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = Object.keys(c).filter((k) => !['substances', 'start'].includes(k)).map((k) => 'unknown key: ' + k);
    if (!Array.isArray(c.substances) || !c.substances.length || c.substances.length > 8) e.push('substances: 1 to 8 ids');
    else c.substances.forEach((s) => { if (!Object.prototype.hasOwnProperty.call(SUB, s)) e.push(`substances: "${s}" is not one of ${Object.keys(SUB).join(', ')}`); });
    if (c.start != null && !(Number.isFinite(c.start) && c.start >= 0 && c.start <= 500 && Number.isInteger(c.start * 2))) e.push('start must be 0 to 500 g in steps of 0.5');
    return e;
  }
  const keys = (c) => ({ targets: ['substance:*', 'pan:*', ...STEP.flatMap((s) => ['pan:+' + s, 'pan:-' + s]), 'pan:empty'], events: ['weighed', 'emptied', ...MARK.map((m) => 'mole:' + m), ...c.substances.map((s) => 'picked:' + s)] });
  const css = `
.molb > * { flex: 0 0 auto; }
.molb { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.molb-row { display: flex; flex-wrap: wrap; gap: 8px; } .molb button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 12px; font: inherit; font-weight: 700; cursor: pointer; }
.molb button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; } .molb-g { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; } .molb-g button { padding: 0 4px; }
.molb-pad { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 8px; } .molb svg { width: 100%; max-width: 440px; display: block; margin: 0 auto; }
.molb-out { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; } .molb-out div { background: #E3EEF9; color: #1C1B1A; border-radius: 14px; padding: 8px; text-align: center; font-size: 14px; font-weight: 600; } .molb-out b { display: block; font-size: 19px; }
.molb-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; } .molb-note.ok { background: #E4F3EA; color: #1C1B1A; }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), T = (x) => esc(api.t(x)), S = { s: c.substances[0], g: c.start || 0 }; let dead = false;
    function scene(M, n, col) {
      const w = Math.min(120, 14 + Math.sqrt(S.g) * 7), h = w * 0.42; let s = '';
      if (S.g) s += `<path d="M${120 - w / 2} 106Q120 ${106 - h * 2} ${120 + w / 2} 106Z" fill="${col}" stroke="#1C1B1A" stroke-width="2"/>`;
      s += `<rect x="46" y="106" width="148" height="9" rx="4" fill="#8A8178"/><path d="M60 122H180L196 176H44Z" fill="#0F766E"/><rect x="72" y="132" width="96" height="32" rx="6" fill="#1C1B1A"/><text x="120" y="155" font-size="19" font-weight="800" text-anchor="middle" fill="#E4F3EA">${S.g} g</text>`;
      const full = Math.min(8, Math.ceil(n - 1e-9) || 1); // shelf of one-mole boxes
      for (let i = 0; i < full; i++) { const x = 210 + (i % 3) * 49, y = 20 + Math.floor(i / 3) * 52, f = Math.max(0, Math.min(1, n - i)); s += `<rect x="${x}" y="${y}" width="45" height="42" rx="6" fill="#fff" stroke="#6D28D9" stroke-width="2"/><rect x="${x + 2}" y="${y + 2 + 38 * (1 - f)}" width="41" height="${38 * f}" rx="4" fill="${f > 0.999 ? '#6D28D9' : '#E8702A'}"/><text x="${x + 22.5}" y="${y + 17}" font-size="13" font-weight="800" text-anchor="middle" fill="${f > 0.7 ? '#fff' : '#1C1B1A'}">1 mol</text>`; }
      return `<svg viewBox="0 0 360 184" role="img" aria-label="${t('A balance and boxes of one mole each', 'एक तराज़ू और एक-एक मोल के डिब्बे')}">${s}</svg>`;
    }
    function draw() {
      const [f, M, k, col, , kd] = SUB[S.s], n = S.g / M, N = n * NA, one = Math.abs(n - 1) < 1e-9;
      root.innerHTML = `<div class="molb"><div class="molb-row" role="group" aria-label="${t('Substances', 'पदार्थ')}">${c.substances.map((s) => `<button type="button" data-key="substance:${s}" aria-pressed="${s === S.s}">${T(SUB[s][4])}</button>`).join('')}</div>
        <div class="molb-pad">${scene(M, n, col)}</div>
        <div class="molb-out"><div>${t('Molar mass of', 'मोलर द्रव्यमान:')} ${sub(f)}<b>${M} g mol⁻¹</b></div><div>${t('Moles', 'मोल')} = ${S.g} ÷ ${M}<b>${+n.toPrecision(4)} mol</b></div><div>${T(KIND[kd])}<b>${sci(N)}</b></div><div>${kd === 'f' ? t('Ions in all', 'कुल आयन') : t('Atoms in all', 'कुल परमाणु')} (× ${k})<b>${sci(N * k)}</b></div></div>
        <div class="molb-g" data-key="pan">${STEP.map((s) => `<button type="button" data-key="pan:+${s}">+${s} g</button>`).join('')}${STEP.map((s) => `<button type="button" data-key="pan:-${s}">−${s} g</button>`).join('')}</div>
        <div class="molb-row"><button type="button" data-key="pan:empty">${t('Empty the pan', 'पलड़ा ख़ाली करो')}</button></div>
        <p class="molb-note ${one ? 'ok' : ''}" aria-live="polite">${one ? t('Exactly one mole: one full box, 6.022 × 10²³ particles.', 'ठीक एक मोल: एक पूरा डिब्बा, 6.022 × 10²³ कण।') : S.g ? t('Each full box is one mole. All boxes hold the same number of particles.', 'हर भरा डिब्बा एक मोल है। सब डिब्बों में कणों की संख्या बराबर है।') : t('Add mass with the + buttons.', '+ वाले बटन से द्रव्यमान रखो।')}</p></div>`;
    }
    function act(k) {
      const [a, v] = k.split(/:(.*)/), out = [];
      if (a === 'substance') { S.s = v; S.g = 0; out.push('picked:' + v); }
      else if (v === 'empty') { S.g = 0; out.push('emptied'); }
      else { const g = Math.round((S.g + +v) * 2) / 2; if (g < 0 || g > 1000) return; S.g = g; out.push('weighed'); const n = g / SUB[S.s][1], m = MARK.find((x) => Math.abs(n - x) < 1e-9); if (m) { out.push('mole:' + m); api.record(`${g} g ${SUB[S.s][0]} = ${m} mol`); } }
      draw(); out.forEach((e) => api.emit(e));
      const b = [...root.querySelectorAll('button')].find((x) => x.dataset.key === k); if (b) b.focus({ preventScroll: true });
    }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead) return; if (!api.allowed(b.dataset.key)) { api.nudge(b.dataset.key); return; } act(b.dataset.key); };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'molebench', css, validate, keys, mount, demo: { substances: ['water', 'carbon', 'salt', 'iron'], start: 9 },
    meta: {
      id: 'molebench', colour: '#6D28D9', tier: 'medium', name: t2('Mole bench', 'मोल बेंच'),
      about: t2('Weigh a substance and read its moles and its number of particles.', 'पदार्थ तौलो और उसके मोल और कणों की संख्या पढ़ो।'),
      subjects: 'chemistry 9–12 (mole, molar mass, Avogadro constant)',
      config: '{ substances: [id ×1–8], start?: grams }. Ids: ' + Object.keys(SUB).join(', '),
      targets: ['substance:<id>', 'pan:<+|-><100|10|1|0.5>', 'pan:*', 'pan:empty'], events: ['weighed', 'emptied', 'picked:<id>', 'mole:<0.25|0.5|1|1.5|2|3|4|5|10>'],
      notes: 'School molar masses (Fe 56, Cl 35.5). Changing the substance empties the pan. pan:* allows every mass button in one guided step.',
    },
  });
})();
