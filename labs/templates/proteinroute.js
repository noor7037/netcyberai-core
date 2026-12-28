// Template: Send the protein. A drawn cell. The child taps which ribosome makes the protein (free in the cytoplasm
// or stuck on the rough ER), taps where it should end up and taps Send. The protein travels the drawn path, or stops
// if the rule does not allow that pair. Config: { rule: {en,hi}, cargo: {en,hi} (what the protein is called) }
(function () {
  const { esc } = window.NCA_LIB;
  const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/;
  const DEV = /[\u0900-\u097F]/;
  const isBi = (x) => !!x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && !!x.en.trim() && DEV.test(x.hi);
  const arr = (x) => (Array.isArray(x) ? x : []);
  const b = (en, hi) => ({ en, hi });

  const GOALS = { nucleus: 'free', mito: 'free', lyso: 'bound', outside: 'bound' };
  function validate(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object { rule, cargo }'];
    Object.keys(c).forEach((k) => { if (!['rule', 'cargo'].includes(k)) e.push('unknown key: ' + k); });
    if (!isBi(c.rule)) e.push('rule: {en, hi}');
    if (!isBi(c.cargo)) e.push('cargo: {en, hi}');
    return e;
  }
  function keys() {
    const g = Object.keys(GOALS);
    return { targets: ['rib:free', 'rib:bound', ...g.map((x) => 'goal:' + x), 'send', 'reset'], events: ['rib:free', 'rib:bound', ...g.flatMap((x) => ['goal:' + x, 'arrived:' + x, 'lost:' + x]), 'early', 'reset'] };
  }
  function logic(config, api, t, hit, box, tx) {
    const NAME = { nucleus: b('nucleus', 'केंद्रक'), mito: b('mitochondrion', 'माइटोकॉन्ड्रिया'), lyso: b('lysosome', 'लाइसोसोम'), outside: b('out of the cell', 'कोशिका के बाहर') };
    const PATH = { nucleus: 'M70 296Q40 220 82 150', mito: 'M70 296Q150 330 270 316', lyso: 'M168 104L246 104Q290 130 296 182', outside: 'M168 104L246 104Q330 80 340 28' };
    const STOP = { free: 'M70 296q30 -30 60 -10', bound: 'M168 104L204 104' };
    const rib = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="11" ry="7" fill="#6D28D9"/><ellipse cx="${x}" cy="${y - 8}" rx="8" ry="5" fill="#9F7AEA"/>`;
    const mark = (on) => [on ? '#E4F3EA' : '#FFFDF9', on ? '#0F766E' : '#E7E1D6'];
    return {
      height: 372,
      name: b('Cell map', 'कोशिका का नक्शा'),
      fresh: () => ({ rib: null, goal: null, res: null }),
      act(st, k) {
        if (k.startsWith('rib:')) { st.rib = k.slice(4); st.res = null; return [k]; }
        if (k.startsWith('goal:')) { st.goal = k.slice(5); st.res = null; return [k]; }
        if (!st.rib || !st.goal) return ['early'];
        st.res = GOALS[st.goal] === st.rib ? 'ok' : 'no';
        if (st.res === 'ok' && api.celebrate) api.celebrate();
        return [(st.res === 'ok' ? 'arrived:' : 'lost:') + st.goal];
      },
      scene(st) {
        let s = `<rect x="6" y="50" width="348" height="316" rx="60" fill="#FFF6EC" stroke="#C2410C" stroke-width="4"/>`;
        s += hit('goal:outside', api.t(NAME.outside), box(196, 4, 160, 38, ...mark(st.goal === 'outside')) + tx(272, 28, api.t(NAME.outside), 12));
        const n = mark(st.goal === 'nucleus');
        s += hit('goal:nucleus', api.t(NAME.nucleus), `<circle class="@P-box" cx="82" cy="150" r="56" fill="${st.goal === 'nucleus' ? '#E4F3EA' : '#EFE9FB'}" stroke="${st.goal === 'nucleus' ? n[1] : '#6D28D9'}" stroke-width="4"/>` + tx(82, 155, api.t(NAME.nucleus), 13));
        s += hit('rib:bound', t('Ribosome on rough ER', 'खुरदरी ER पर राइबोसोम'), box(140, 74, 76, 112, st.rib === 'bound' ? '#E4F3EA' : 'transparent', st.rib === 'bound' ? '#0F766E' : '#E7E1D6') + `<path d="M150 112q30 -16 56 0M150 138q30 -16 56 0M150 164q30 -16 56 0" stroke="#0369A1" stroke-width="7" fill="none" stroke-linecap="round"/>` + rib(164, 98) + rib(192, 124) + rib(170, 152));
        s += tx(178, 204, t('rough ER', 'खुरदरी ER'), 12);
        s += `<path d="M236 82q14 22 0 44M250 78q16 26 0 52M264 82q14 22 0 44" stroke="#E8702A" stroke-width="7" fill="none" stroke-linecap="round"/>` + tx(264, 150, t('Golgi', 'गॉल्जी'), 12);
        const l = st.goal === 'lyso';
        s += hit('goal:lyso', api.t(NAME.lyso), `<circle class="@P-box" cx="298" cy="204" r="32" fill="${l ? '#E4F3EA' : '#FBE6E3'}" stroke="${l ? '#0F766E' : '#B42318'}" stroke-width="3"/>` + tx(294, 254, api.t(NAME.lyso), 12));
        const m = st.goal === 'mito';
        s += hit('goal:mito', api.t(NAME.mito), `<ellipse class="@P-box" cx="278" cy="314" rx="52" ry="28" fill="${m ? '#E4F3EA' : '#FBF1D3'}" stroke="${m ? '#0F766E' : '#C2410C'}" stroke-width="3"/><path d="M240 314q10 -20 18 0t18 0t18 0t18 0" stroke="#C2410C" stroke-width="2.5" fill="none"/>` + tx(214, 354, api.t(NAME.mito), 12));
        s += hit('rib:free', t('Free ribosome', 'मुक्त राइबोसोम'), box(26, 272, 92, 66, st.rib === 'free' ? '#E4F3EA' : '#FFFDF9', st.rib === 'free' ? '#0F766E' : null) + rib(70, 300) + tx(72, 328, t('free', 'मुक्त'), 12));
        if (st.res) {
          const d = st.res === 'ok' ? PATH[st.goal] : STOP[st.rib];
          s += `<path d="${d}" fill="none" stroke="${st.res === 'ok' ? '#0F766E' : '#B42318'}" stroke-width="3" stroke-dasharray="7 6"/><circle r="10" fill="#C2410C" stroke="#FFFDF9" stroke-width="2"><animateMotion dur="1.6s" fill="freeze" path="${d}"/></circle>`;
        }
        s += hit('send', t('Send', 'भेजो'), `<rect class="@P-box" x="142" y="228" width="92" height="44" rx="22" fill="#C2410C" stroke="#C2410C"/>` + tx(188, 255, t('Send ▶', 'भेजो ▶'), 14, '#fff'));
        return s;
      },
      message(st) {
        const c = api.t(config.cargo);
        if (!st.res) return (!st.rib ? t('Tap the ribosome that makes it: free, or on the rough ER. ', 'बनाने वाला राइबोसोम दबाओ: मुक्त, या खुरदरी ER वाला। ') : '') + (!st.goal ? t('Tap where it should go. ', 'जहाँ पहुँचाना है उसे दबाओ। ') : '') + (st.rib && st.goal ? t('Now tap Send: ', 'अब "भेजो" दबाओ: ') + c + ' → ' + api.t(NAME[st.goal]) : '');
        if (st.res === 'ok') return st.rib === 'free' ? t('Made free in the cytoplasm, it went straight to its place.', 'साइटोप्लाज़्म में मुक्त बना प्रोटीन सीधे अपनी जगह पहुँचा।') : t('Made on the rough ER, it went into the ER, was processed in the Golgi and was sent on.', 'खुरदरी ER पर बना प्रोटीन ER में गया, गॉल्जी में तैयार हुआ और आगे भेजा गया।');
        return st.rib === 'free' ? t('A protein from a free ribosome does not enter the ER pathway, so it never gets there.', 'मुक्त राइबोसोम का प्रोटीन ER वाले रास्ते में नहीं जाता, इसलिए वहाँ नहीं पहुँचता।') : t('A protein made on the rough ER goes into the ER pathway, so it does not get there.', 'खुरदरी ER पर बना प्रोटीन ER वाले रास्ते में जाता है, इसलिए वहाँ नहीं पहुँचता।');
      },
    };
  }

  function mount(root, config, api) {
    const t = (en, hi) => api.t({ en, hi });
    const hit = (key, label, inner) => `<g class="pr-hit" role="button" tabindex="0" data-key="${key}" aria-label="${esc(label)}">${inner}</g>`;
    const box = (x, y, w, h, fill, st, rx) => `<rect class="pr-box" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx || 12}" fill="${fill}" stroke="${st || '#E7E1D6'}" stroke-width="2"/>`;
    const tx = (x, y, s, size, col) => `<text x="${x}" y="${y}" font-size="${size || 13}"${col ? ` style="fill:${col}"` : ''}>${esc(s)}</text>`;
    let dead = false;
    const g = logic(config, api, t, hit, box, tx);
    let st = g.fresh();
    const sliders = g.sliders ? g.sliders : () => [];
    function render() {
      root.innerHTML = `<div class="pr-wrap"><p class="pr-rule">${esc(api.t(config.rule))}</p>
<svg class="pr-svg" viewBox="0 0 360 ${g.height}" role="group" aria-label="${esc(api.t(g.name))}"></svg>
${sliders(st).map((s) => `<label class="pr-sl"><span data-l="${s.key}"></span><input type="range" min="0" max="${s.max}" step="1" value="${s.value}" data-key="${s.key}"></label>`).join('')}
<p class="pr-out" aria-live="polite"></p><button type="button" data-key="reset">${esc(t('Start again', 'फिर से शुरू करो'))}</button></div>`;
      paint();
    }
    function paint() {
      const svg = root.querySelector('.pr-svg');
      const active = svg.contains(document.activeElement) ? document.activeElement.getAttribute('data-key') : null;
      svg.innerHTML = g.scene(st);
      sliders(st).forEach((s) => { root.querySelector('[data-l="' + s.key + '"]').textContent = s.label; });
      root.querySelector('.pr-out').textContent = g.message(st);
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
    id: 'proteinroute',
    meta: { colour: '#C2410C', tier: 'mid', name: b('Send the protein', 'प्रोटीन भेजो'), about: b('Choose the ribosome and the destination, then watch which way the protein can go.', 'राइबोसोम और मंज़िल चुनो, फिर देखो प्रोटीन किस रास्ते जा सकता है।'), subjects: 'biotechnology 11, biology 11 (protein sorting, endomembrane system)', config: '{ rule, cargo }', targets: ['rib:free', 'rib:bound', 'goal:<nucleus|mito|lyso|outside>', 'send', 'reset'], events: ['rib:<r>', 'goal:<g>', 'arrived:<g>', 'lost:<g>'], notes: 'Simplified to two starting points and four destinations.' },
    demo: { rule: b('Free ribosomes supply the nucleus and mitochondria. Rough ER ribosomes feed the ER and Golgi route.', 'मुक्त राइबोसोम केंद्रक और माइटोकॉन्ड्रिया को देते हैं। खुरदरी ER के राइबोसोम ER और गॉल्जी वाले रास्ते को।'), cargo: b('digestive enzyme', 'पाचक एंज़ाइम') },
    css: `
.pr-wrap { display: flex; flex-direction: column; gap: 10px; padding: 10px; color: var(--ink, #1C1B1A); }
.pr-wrap > * { flex: 0 0 auto; }
.pr-rule { margin: 0; padding: 10px 12px; border-radius: 12px; background: #E3EEF9; color: #1C1B1A; font-weight: 600; line-height: 1.5; }
.pr-svg { width: 100%; max-width: 560px; height: auto; margin: 0 auto; display: block; background: #FFFDF9; border-radius: 16px; touch-action: manipulation; }
.pr-svg text { fill: #1C1B1A; font-weight: 700; text-anchor: middle; }
.pr-hit { cursor: pointer; }
.pr-hit:focus-visible .pr-box, .pr-hit:hover .pr-box { stroke: #E8702A; stroke-width: 3; }
.pr-sl { display: block; font-weight: 800; }
.pr-sl input { width: 100%; min-height: 44px; accent-color: #C2410C; }
.pr-out { margin: 0; padding: 12px; border-radius: 12px; background: var(--sunk, #F4EFE7); font-weight: 700; line-height: 1.55; }
.pr-wrap button { min-height: 44px; align-self: flex-start; border-radius: 14px; border: 2px solid var(--line, #E7E1D6); background: var(--surface, #FFFDF9); color: var(--ink, #1C1B1A); padding: 6px 14px; font: inherit; font-weight: 700; cursor: pointer; }
`,
    validate, keys, mount,
  });
})();
