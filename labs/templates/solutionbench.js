// Template: Solution bench. Make a solution and read its concentration.
//   beaker: weigh solute and water → mass per cent, mole fraction, molality (all from masses, so exact).
//   flask:  weigh solute, fill to a mark → molarity; warm it and the volume grows, so molarity falls while moles stay.
//   dilute: move some stock into a flask and fill to the mark → M₁V₁ = M₂V₂.
//   Config: { mode: 'beaker', solutes, solute: {start,step,max}, water: {start,step,max} } (grams)
//           { mode: 'flask', solutes, solute: {start,step,max}, flasks: [mL], warm?: true }
//           { mode: 'dilute', stock: mol/L, take: {start,step,max} (mL), flasks: [mL] }
(function () {
  const { esc, sub } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const SOL = { naoh: ['NaOH', 40], nacl: ['NaCl', 58.5], glucose: ['C6H12O6', 180], sugar: ['C12H22O11', 342], urea: ['CO(NH2)2', 60], ethanol: ['C2H5OH', 46] };
  const FL = [100, 250, 500, 1000], GROW = 0.99705 / 0.97179; // density of water at 25 °C ÷ at 80 °C: how much the liquid swells
  const r9 = (v) => Math.round(v * 1e6) / 1e6, num = (v, p = 4) => String(+v.toPrecision(p));
  const rng = (s, k) => (!s || !['start', 'step', 'max'].every((q) => Number.isFinite(s[q]) && s[q] > 0) || s.start > s.max || s.max / s.step > 60 ? [k + ': start, step and max above 0, start not past max, at most 60 steps'] : []);
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const ok = { beaker: ['mode', 'solutes', 'solute', 'water'], flask: ['mode', 'solutes', 'solute', 'flasks', 'warm'], dilute: ['mode', 'stock', 'take', 'flasks'] }[c.mode];
    if (!ok) return ['mode must be beaker, flask or dilute'];
    const e = Object.keys(c).filter((k) => !ok.includes(k)).map((k) => 'unknown key: ' + k);
    if (c.mode !== 'dilute') { if (!Array.isArray(c.solutes) || !c.solutes.length || c.solutes.length > 6 || !c.solutes.every((s) => Object.prototype.hasOwnProperty.call(SOL, s))) e.push('solutes: 1 to 6 of ' + Object.keys(SOL).join(', ')); e.push(...rng(c.solute, 'solute')); }
    if (c.mode === 'beaker') e.push(...rng(c.water, 'water'));
    else if (!Array.isArray(c.flasks) || !c.flasks.length || !c.flasks.every((f) => FL.includes(f))) e.push('flasks: from ' + FL.join(', '));
    if (c.mode === 'dilute') { if (!(Number.isFinite(c.stock) && c.stock > 0 && c.stock <= 20)) e.push('stock must be above 0 and at most 20 mol/L'); e.push(...rng(c.take, 'take')); if (!e.length && c.take.max > Math.min(...c.flasks)) e.push('take.max must fit in the smallest flask'); }
    return e;
  }
  const keys = (c) => ({ targets: ['set:*', ...(c.mode === 'dilute' ? ['set:take:*'] : ['solute:*', 'set:solute:*']), ...(c.mode === 'beaker' ? ['set:water:*'] : ['set:flask:*']), ...(c.warm ? ['warm'] : [])], events: ['changed', ...(c.mode === 'beaker' ? ['percent:*', 'molal:*'] : ['molar:*', 'flask:*']), ...(c.solutes || []).map((s) => 'picked:' + s), ...(c.warm ? ['warmed', 'cooled'] : [])] });
  const css = `
.solb > * { flex: 0 0 auto; }
.solb { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.solb-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; } .solb button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 14px; font: inherit; font-weight: 700; cursor: pointer; }
.solb button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; } .solb-st { display: flex; align-items: center; gap: 8px; flex: 1 1 220px; justify-content: space-between; border: 1.5px solid var(--line); border-radius: 14px; padding: 6px 8px; background: var(--surface); font-weight: 700; } .solb-st b { min-width: 74px; text-align: center; font-size: 18px; }
.solb-pad { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 8px; } .solb svg { width: 100%; max-width: 420px; display: block; margin: 0 auto; }
.solb-out { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 8px; } .solb-out div { background: #E3EEF9; color: #1C1B1A; border-radius: 14px; padding: 8px; text-align: center; font-size: 14px; font-weight: 600; } .solb-out b { display: block; font-size: 20px; }
.solb-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), B = c.mode === 'beaker', D = c.mode === 'dilute';
    const S = { s: (c.solutes || [])[0], solute: B || !D ? c.solute.start : 0, water: B ? c.water.start : 0, take: D ? c.take.start : 0, flask: B ? 0 : c.flasks[0], warm: false }; let dead = false;
    function calc() {
      const M = D ? 0 : SOL[S.s][1], n = D ? c.stock * S.take / 1000 : S.solute / M, V = S.flask * (S.warm ? GROW : 1), nw = S.water / 18;
      return { M, n, V, nw, molar: B ? 0 : n / (V / 1000), pct: B ? 100 * S.solute / (S.solute + S.water) : 0, x: B ? n / (n + nw) : 0, molal: B ? n / (S.water / 1000) : 0 };
    }
    const dots = (n, x, y, w, h) => { let s = ''; const k = Math.max(1, Math.min(90, Math.round(n * 60))); for (let i = 0; i < k; i++) s += `<circle cx="${(x + 6 + ((i * 0.618034) % 1) * (w - 12)).toFixed(1)}" cy="${(y + 6 + ((i + 0.5) / k) * (h - 12)).toFixed(1)}" r="3.6" fill="#E8702A" stroke="#C2410C"/>`; return s; };
    function scene(r) {
      if (B) { const h = Math.min(130, 24 + 106 * S.water / c.water.max); return `<path d="M110 24V170a12 12 0 0 0 12 12H238a12 12 0 0 0 12 -12V24" fill="none" stroke="#1C1B1A" stroke-width="3"/><rect x="112" y="${180 - h}" width="136" height="${h}" rx="9" fill="#E3EEF9"/>${dots(r.n, 112, 180 - h, 136, h)}<text x="180" y="${168 - h}" font-size="15" font-weight="800" text-anchor="middle" fill="#0369A1">${num(S.solute + S.water)} g</text>`; }
      const k = { 100: 0.6, 250: 0.74, 500: 0.87, 1000: 1 }[S.flask], w = 130 * k, h = 100 * k, cx = D ? 235 : 180, y = 184 - h, mark = y - 36, up = S.warm ? 12 : 0;
      let s = `<path d="M${cx - 9} 16V${y + 4}L${cx - w / 2} ${182 - 8}Q${cx - w / 2} 184 ${cx - w / 2 + 12} 184H${cx + w / 2 - 12}Q${cx + w / 2} 184 ${cx + w / 2} ${174}L${cx + 9} ${y + 4}V16" fill="none" stroke="#1C1B1A" stroke-width="3"/><path d="M${cx - 7} ${mark - up}V${y + 6}L${cx - w / 2 + 3} 174Q${cx - w / 2 + 3} 181 ${cx - w / 2 + 13} 181H${cx + w / 2 - 13}Q${cx + w / 2 - 3} 181 ${cx + w / 2 - 3} 174L${cx + 7} ${y + 6}V${mark - up}Z" fill="#E3EEF9"/><path d="M${cx - 16} ${mark}H${cx + 16}" stroke="#B42318" stroke-width="3"/>`;
      s += `<svg x="${cx - w / 2}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${dots(r.n, w * 0.26, h * 0.4, w * 0.48, h * 0.55)}</svg><text x="${cx + 24}" y="${mark + 5}" font-size="14" font-weight="800" fill="#1C1B1A">${S.flask} mL</text>`;
      if (D) { const hh = 110 * S.take / c.take.max; s += `<rect x="60" y="54" width="34" height="122" rx="8" fill="#fff" stroke="#1C1B1A" stroke-width="3"/><rect x="62" y="${174 - hh}" width="30" height="${hh}" rx="6" fill="#FBF1D3"/>${dots(r.n, 62, 174 - hh, 30, hh)}<text x="77" y="44" font-size="14" font-weight="800" text-anchor="middle" fill="#C2410C">${num(S.take)} mL, ${c.stock} M</text><path d="M108 112H150M142 104l9 8l-9 8" fill="none" stroke="#C2410C" stroke-width="3"/>`; }
      return s;
    }
    const step = (k, label, v, u) => `<div class="solb-st" data-key="set:${k}"><span>${label}</span><button type="button" data-key="set:${k}:down" aria-label="${label} −">−</button><b>${num(v)} ${u}</b><button type="button" data-key="set:${k}:up" aria-label="${label} +">+</button></div>`;
    function draw() {
      const r = calc(), f = D ? '' : sub(SOL[S.s][0]);
      const box = (n, v, how) => `<div>${n}<b>${v}</b>${how}</div>`;
      root.innerHTML = `<div class="solb">${!D && c.solutes.length > 1 ? `<div class="solb-row" role="group" aria-label="${t('Solutes', 'विलेय')}">${c.solutes.map((s) => `<button type="button" data-key="solute:${s}" aria-pressed="${s === S.s}">${sub(SOL[s][0])}</button>`).join('')}</div>` : ''}
        <div class="solb-pad"><svg viewBox="0 0 360 192" role="img" aria-label="${t('The solution; dots show the solute', 'विलयन; बिंदु विलेय दिखाते हैं')}">${scene(r)}</svg></div>
        <div class="solb-row">${D ? step('take', t('Stock taken', 'लिया गया स्टॉक'), S.take, 'mL') : step('solute', `${t('Solute', 'विलेय')} ${f}`, S.solute, 'g')}${B ? step('water', t('Water', 'पानी'), S.water, 'g') : ''}</div>
        ${B ? '' : `<div class="solb-row" role="group" aria-label="${t('Flask', 'फ़्लास्क')}"><span style="font-weight:700">${t('Fill to the mark of', 'इस निशान तक भरो')}</span>${c.flasks.map((x) => `<button type="button" data-key="set:flask:${x}" aria-pressed="${x === S.flask}">${x} mL</button>`).join('')}${c.warm ? `<button type="button" data-key="warm" aria-pressed="${S.warm}">${S.warm ? t('Cool to 25 °C', '25 °C तक ठंडा करो') : t('Warm to 80 °C', '80 °C तक गर्म करो')}</button>` : ''}</div>`}
        <div class="solb-out">${B ? box(t('Mass per cent', 'द्रव्यमान प्रतिशत'), num(r.pct) + ' %', `${num(S.solute)} ÷ ${num(S.solute + S.water)} × 100`) + box(t('Mole fraction of solute', 'विलेय का मोल-अंश'), num(r.x, 3), `${num(r.n, 3)} ÷ (${num(r.n, 3)} + ${num(r.nw, 4)})`) + box(t('Molality', 'मोललता'), num(r.molal) + ' m', `${num(r.n, 4)} mol ÷ ${num(S.water / 1000)} kg`) : box(t('Moles of solute', 'विलेय के मोल'), num(r.n) + ' mol', D ? `${c.stock} × ${num(S.take / 1000)} L` : `${num(S.solute)} ÷ ${r.M}`) + box(t('Volume', 'आयतन'), num(r.V) + ' mL', '') + box(t('Molarity', 'मोलरता'), num(r.molar) + ' M', `${num(r.n)} mol ÷ ${num(r.V / 1000)} L`)}</div>
        <p class="solb-note" aria-live="polite">${B ? t('All three come from masses, so warming the beaker would not change them.', 'तीनों द्रव्यमान से निकले हैं, इसलिए बीकर गर्म करने से ये नहीं बदलते।') : S.warm ? t('The liquid swelled past the mark. Same moles, more volume, so lower molarity. (Swelling taken as for water.)', 'द्रव फैलकर निशान से ऊपर चला गया। मोल वही, आयतन ज़्यादा, इसलिए मोलरता कम। (फैलाव पानी जितना माना है।)') : D ? t('Water adds volume but no solute: the dots stay the same in number.', 'पानी से आयतन बढ़ता है, विलेय नहीं: बिंदु उतने ही रहते हैं।') : t('Molarity uses the volume of the whole solution, not of the water added.', 'मोलरता में पूरे विलयन का आयतन लेते हैं, डाले गए पानी का नहीं।')}</p></div>`;
    }
    function act(k) {
      const [a, b, d] = k.split(':'), out = [];
      if (a === 'solute') { S.s = b; S.solute = c.solute.start; out.push('picked:' + b); }
      else if (a === 'warm') { S.warm = !S.warm; out.push(S.warm ? 'warmed' : 'cooled'); }
      else if (b === 'flask') { S.flask = +d; S.warm = false; out.push('flask:' + d); }
      else { const s = c[b], v = r9(S[b] + (d === 'up' ? s.step : -s.step)); if (v <= 0 || v > s.max) return; S[b] = v; }
      const r = calc(); draw(); if (a !== 'warm') { out.push('changed'); if (B) out.push('percent:' + num(r.pct), 'molal:' + num(r.molal)); else out.push('molar:' + num(r.molar)); }
      if (!B) api.record(num(r.molar) + ' M'); out.forEach((e) => api.emit(e));
      const x = [...root.querySelectorAll('button')].find((y) => y.dataset.key === k); if (x) x.focus({ preventScroll: true });
    }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead) return; if (!api.allowed(b.dataset.key)) { api.nudge(b.dataset.key); return; } act(b.dataset.key); };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'solutionbench', css, validate, keys, mount, demo: { mode: 'flask', solutes: ['naoh', 'nacl', 'glucose'], solute: { start: 4, step: 1, max: 40 }, flasks: [250, 500, 1000], warm: true },
    meta: {
      id: 'solutionbench', colour: '#0369A1', tier: 'medium', name: t2('Solution bench', 'विलयन बेंच'),
      about: t2('Make, dilute and warm solutions; read mass per cent, mole fraction, molality and molarity.', 'विलयन बनाओ, तनु करो और गर्म करो; द्रव्यमान प्रतिशत, मोल-अंश, मोललता और मोलरता पढ़ो।'),
      subjects: 'chemistry 9–12 (concentration, dilution, volumetric analysis)',
      config: "{ mode: 'beaker', solutes, solute: { start, step, max }, water: { start, step, max } } | { mode: 'flask', solutes, solute, flasks: [100|250|500|1000], warm? } | { mode: 'dilute', stock: mol/L, take: { start, step, max } mL, flasks }. Solutes: " + Object.keys(SOL).join(', '),
      targets: ['solute:<id>', 'set:solute:<up|down>', 'set:water:<up|down>', 'set:take:<up|down>', 'set:flask:<mL>', 'set:*', 'warm'], events: ['changed', 'picked:<id>', 'percent:<value>', 'molal:<value>', 'molar:<value>', 'flask:<mL>', 'warmed', 'cooled'],
      notes: 'Values in events are rounded to 4 significant figures (molar:0.4). Warming uses the real swelling of water from 25 °C to 80 °C. Water has molar mass 18 here.',
    },
  });
})();
