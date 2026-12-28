// Template: Cell in salty water. A drawn cell in a beaker. The child drags the salt outside and taps the wall on or
// off; water moves toward the saltier side, so the cell swells, stays or shrinks, and only a wall stops a swollen cell
// bursting. Config: { rule: {en,hi}, inside: 1-3 (salt level inside the cell, outside goes 0-4) }
(function () {
  const { esc } = window.NCA_LIB;
  const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/;
  const DEV = /[\u0900-\u097F]/;
  const isBi = (x) => !!x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && !!x.en.trim() && DEV.test(x.hi);
  const arr = (x) => (Array.isArray(x) ? x : []);
  const b = (en, hi) => ({ en, hi });

  const stateOf = (inside, salt, wall) => (salt > inside ? 'shrunk' : salt === inside ? 'same' : salt === 0 ? (wall ? 'firm' : 'burst') : wall ? 'firm' : 'swollen');
  function validate(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object { rule, inside }'];
    Object.keys(c).forEach((k) => { if (!['rule', 'inside'].includes(k)) e.push('unknown key: ' + k); });
    if (!isBi(c.rule)) e.push('rule: {en, hi}');
    if (![1, 2, 3].includes(c.inside)) e.push('inside: 1, 2 or 3');
    return e;
  }
  function keys() {
    return { targets: ['salt', 'wall', 'reset'], events: ['salt:0', 'salt:1', 'salt:2', 'salt:3', 'salt:4', 'wall:on', 'wall:off', 'state:burst', 'state:firm', 'state:swollen', 'state:same', 'state:shrunk', 'reset'] };
  }
  function logic(config, api, t, hit, box, tx) {
    const now = (st) => stateOf(config.inside, st.salt, st.wall);
    return {
      height: 330,
      name: b('Cell in water', 'पानी में कोशिका'),
      fresh: () => ({ salt: config.inside, wall: false }),
      sliders: (st) => [{ key: 'salt', max: 4, value: st.salt, label: t('Salt outside: ', 'बाहर नमक: ') + st.salt + t('   (inside the cell: ', '   (कोशिका के अंदर: ') + config.inside + ')' }],
      slide(st, k, v) { st.salt = v; return ['salt:' + v, 'state:' + now(st)]; },
      act(st) { st.wall = !st.wall; return ['wall:' + (st.wall ? 'on' : 'off'), 'state:' + now(st)]; },
      scene(st) {
        const s0 = now(st), cx = 180, cy = 142;
        let s = `<path d="M22 24v222q0 24 24 24h268q24 0 24 -24V24" fill="#E3EEF9" stroke="#0369A1" stroke-width="3"/>`;
        for (let i = 0; i < st.salt * 12; i++) { let x = 34 + Math.round((i * 0.618034 % 1) * 292), y = 34 + Math.round((i * 0.414214 % 1) * 224); if (Math.abs(x - cx) < 100 && Math.abs(y - cy) < 92) x = x < cx ? 34 + (i * 7) % 40 : 286 + (i * 7) % 40; s += `<circle cx="${x}" cy="${y}" r="4" fill="#FFFDF9" stroke="#4B5563" stroke-width="1.5"/>`; }
        const r = { shrunk: 46, same: 62, swollen: 82, firm: 76, burst: 84 }[s0];
        const wallR = 78;
        if (st.wall) s += `<rect x="${cx - wallR - 4}" y="${cy - wallR - 4}" width="${2 * wallR + 8}" height="${2 * wallR + 8}" rx="30" fill="${s0 === 'shrunk' ? '#FFFDF9' : 'none'}" stroke="#0F766E" stroke-width="9"/>`;
        if (s0 === 'burst') {
          s += `<path d="M${cx - 76} ${cy - 30}q30 -62 90 -48l-6 26l30 -10q30 30 34 62l-30 4l24 22q-26 52 -82 46l2 -30l-24 24q-44 -18 -46 -60l28 -4z" fill="#FBE6E3" stroke="#B42318" stroke-width="4"/>`;
          [[96, 60], [284, 92], [266, 216], [100, 224], [180, 34]].forEach(([x, y]) => { s += `<circle cx="${x}" cy="${y}" r="6" fill="#B42318"/>`; });
        } else {
          const shape = s0 === 'shrunk' ? `M${cx - r} ${cy}q14 -14 8 -30q22 4 ${r - 8} -16q16 22 40 14q-6 24 ${r - 32} 32q-22 14 -10 34q-26 -4 -34 16q-20 -18 -40 -10q8 -26 ${-10} -40z` : `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
          s += `<path d="${shape}" fill="#FBF1D3" stroke="#C2410C" stroke-width="4"/><circle cx="${cx - 12}" cy="${cy - 6}" r="13" fill="#EFE9FB" stroke="#6D28D9" stroke-width="2.5"/>`;
          if (s0 !== 'same') { const inward = s0 !== 'shrunk'; [-1, 1].forEach((d) => { const a = cx + d * (inward ? r + 44 : r + 4), z = cx + d * (inward ? r + 10 : r + 40); s += `<path d="M${a} ${cy}H${z}M${z + (z > a ? -9 : 9)} ${cy - 8}L${z} ${cy}l${z > a ? -9 : 9} 8" stroke="#0369A1" stroke-width="4" fill="none"/>`; }); }
        }
        s += hit('wall', t('Cell wall', 'कोशिका भित्ति'), box(96, 278, 168, 46, st.wall ? '#E4F3EA' : '#FFFDF9', st.wall ? '#0F766E' : null) + tx(180, 306, st.wall ? t('cell wall: on', 'कोशिका भित्ति: है') : t('cell wall: off', 'कोशिका भित्ति: नहीं'), 14));
        return s;
      },
      message(st) {
        return ({
          shrunk: t('More salt outside: water leaves the cell and it shrinks.', 'बाहर नमक ज़्यादा: पानी कोशिका से निकलता है और वह सिकुड़ती है।'),
          same: t('Both sides are equally salty: the cell keeps its size.', 'दोनों तरफ़ बराबर नमक: कोशिका का आकार वही रहता है।'),
          swollen: t('Less salt outside: water enters and the cell swells.', 'बाहर नमक कम: पानी अंदर आता है और कोशिका फूलती है।'),
          firm: t('Water pushes in, the wall pushes back: the cell is firm but does not burst.', 'पानी अंदर धकेलता है, भित्ति वापस दबाती है: कोशिका तनी रहती है, फटती नहीं।'),
          burst: t('So much water entered that the cell with no wall burst.', 'इतना पानी घुसा कि बिना भित्ति वाली कोशिका फट गई।'),
        })[now(st)];
      },
    };
  }

  function mount(root, config, api) {
    const t = (en, hi) => api.t({ en, hi });
    const hit = (key, label, inner) => `<g class="os-hit" role="button" tabindex="0" data-key="${key}" aria-label="${esc(label)}">${inner}</g>`;
    const box = (x, y, w, h, fill, st, rx) => `<rect class="os-box" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx || 12}" fill="${fill}" stroke="${st || '#E7E1D6'}" stroke-width="2"/>`;
    const tx = (x, y, s, size, col) => `<text x="${x}" y="${y}" font-size="${size || 13}"${col ? ` style="fill:${col}"` : ''}>${esc(s)}</text>`;
    let dead = false;
    const g = logic(config, api, t, hit, box, tx);
    let st = g.fresh();
    const sliders = g.sliders ? g.sliders : () => [];
    function render() {
      root.innerHTML = `<div class="os-wrap"><p class="os-rule">${esc(api.t(config.rule))}</p>
<svg class="os-svg" viewBox="0 0 360 ${g.height}" role="group" aria-label="${esc(api.t(g.name))}"></svg>
${sliders(st).map((s) => `<label class="os-sl"><span data-l="${s.key}"></span><input type="range" min="0" max="${s.max}" step="1" value="${s.value}" data-key="${s.key}"></label>`).join('')}
<p class="os-out" aria-live="polite"></p><button type="button" data-key="reset">${esc(t('Start again', 'फिर से शुरू करो'))}</button></div>`;
      paint();
    }
    function paint() {
      const svg = root.querySelector('.os-svg');
      const active = svg.contains(document.activeElement) ? document.activeElement.getAttribute('data-key') : null;
      svg.innerHTML = g.scene(st);
      sliders(st).forEach((s) => { root.querySelector('[data-l="' + s.key + '"]').textContent = s.label; });
      root.querySelector('.os-out').textContent = g.message(st);
      if (active) { const el = svg.querySelector('[data-key="' + active + '"]'); if (el) el.focus({ preventScroll: true }); }
    }
    function act(k) {
      if (dead) return;
      if (!api.allowed(k)) { api.nudge(k); return; }
      if (k === 'reset') { st = g.fresh(); render(); api.emit('reset'); return; }
      const ev = g.act(st, k);
      paint();
      api.record(k);
      ev.forEach((x) => api.emit(x));
    }
    const onClick = (ev) => { const el = ev.target.closest('[data-key]'); if (el && el.tagName !== 'INPUT') act(el.getAttribute('data-key')); };
    const onKey = (ev) => { const el = ev.target.closest('g[data-key]'); if (el && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); act(el.getAttribute('data-key')); } };
    const onInput = (ev) => {
      const k = ev.target.getAttribute('data-key');
      const s = sliders(st).find((x) => x.key === k);
      if (dead || !s) return;
      if (!api.allowed(k)) { ev.target.value = s.value; api.nudge(k); return; }
      const out = g.slide(st, k, +ev.target.value);
      paint();
      api.record(k + ' ' + ev.target.value);
      out.forEach((x) => api.emit(x));
    };
    root.addEventListener('click', onClick);
    root.addEventListener('keydown', onKey);
    root.addEventListener('input', onInput);
    render();
    return { destroy() { dead = true; root.removeEventListener('click', onClick); root.removeEventListener('keydown', onKey); root.removeEventListener('input', onInput); root.innerHTML = ''; } };
  }

  NCA_T.register({
    id: 'osmocell',
    meta: { colour: '#0369A1', tier: 'mid', name: b('Cell in salty water', 'नमक वाले पानी में कोशिका'), about: b('Drag the salt outside and put a wall on or off: watch water move and the cell change.', 'बाहर का नमक बदलो और भित्ति लगाओ या हटाओ: पानी और कोशिका को बदलते देखो।'), subjects: 'science 8-9, biology 11, biotechnology 11 (osmosis, cell wall)', config: '{ rule, inside: 1-3 }', targets: ['salt', 'wall', 'reset'], events: ['salt:<n>', 'wall:<on|off>', 'state:<burst|firm|swollen|same|shrunk>'], notes: 'A model; salt levels are relative.' },
    demo: { rule: b('Water moves toward the saltier side.', 'पानी ज़्यादा नमक वाली तरफ़ जाता है।'), inside: 2 },
    css: `
.os-wrap { display: flex; flex-direction: column; gap: 10px; padding: 10px; color: var(--ink, #1C1B1A); }
.os-wrap > * { flex: 0 0 auto; }
.os-rule { margin: 0; padding: 10px 12px; border-radius: 12px; background: #E3EEF9; color: #1C1B1A; font-weight: 600; line-height: 1.5; }
.os-svg { width: 100%; max-width: 560px; height: auto; margin: 0 auto; display: block; background: #FFFDF9; border-radius: 16px; touch-action: manipulation; }
.os-svg text { fill: #1C1B1A; font-weight: 700; text-anchor: middle; }
.os-hit { cursor: pointer; }
.os-hit:focus-visible .os-box, .os-hit:hover .os-box { stroke: #E8702A; stroke-width: 3; }
.os-sl { display: block; font-weight: 800; }
.os-sl input { width: 100%; min-height: 44px; accent-color: #C2410C; }
.os-out { margin: 0; padding: 12px; border-radius: 12px; background: var(--sunk, #F4EFE7); font-weight: 700; line-height: 1.55; }
.os-wrap button { min-height: 44px; align-self: flex-start; border-radius: 14px; border: 2px solid var(--line, #E7E1D6); background: var(--surface, #FFFDF9); color: var(--ink, #1C1B1A); padding: 6px 14px; font: inherit; font-weight: 700; cursor: pointer; }
`,
    validate, keys, mount,
  });
})();
