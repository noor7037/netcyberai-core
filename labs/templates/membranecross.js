// Template: Get it across the membrane. A drawn lipid bilayer with three ways through: the bare lipid, a protein
// carrier or channel, and a pump that runs on ATP. The child picks a molecule, taps a way through and sees whether it
// crosses. The rule on screen works the result out from what the molecule needs and which side has more of it. Config:
//   { rule: {en,hi}, molecules: [{ id, label, mark (1-3 letters), needs: 'lipid'|'protein', more: 'out'|'in', goal: 'out'|'in' }] (2-4) }
(function () {
  const { esc } = window.NCA_LIB;
  const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/;
  const DEV = /[\u0900-\u097F]/;
  const isBi = (x) => !!x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && !!x.en.trim() && DEV.test(x.hi);
  const arr = (x) => (Array.isArray(x) ? x : []);
  const b = (en, hi) => ({ en, hi });

  function validate(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object { rule, molecules }'];
    Object.keys(c).forEach((k) => { if (!['rule', 'molecules'].includes(k)) e.push('unknown key: ' + k); });
    if (!isBi(c.rule)) e.push('rule: {en, hi}');
    if (arr(c.molecules).length < 2 || arr(c.molecules).length > 4) e.push('molecules: 2 to 4');
    const seen = [];
    arr(c.molecules).forEach((m, i) => {
      if (!m || !ID.test(m.id || '') || seen.includes(m.id) || !isBi(m.label) || !(typeof m.mark === 'string' && m.mark.length > 0 && m.mark.length < 4)
        || !['lipid', 'protein'].includes(m.needs) || !['out', 'in'].includes(m.more) || !['out', 'in'].includes(m.goal)) e.push('molecules[' + i + ']: id, label, mark, needs, more, goal');
      else seen.push(m.id);
    });
    return e;
  }
  function keys(c) {
    const ids = arr(c && c.molecules).map((m) => m.id);
    return { targets: [...ids.map((i) => 'mol:' + i), 'door:lipid', 'door:carrier', 'door:pump', 'atp', 'reset'],
      events: [...ids.flatMap((i) => ['mol:' + i, 'crossed:' + i]), 'atp:on', 'atp:off', 'passive', 'facilitated', 'active', 'blocked', 'noatp', 'reset'] };
  }
  function logic(config, api, t, hit, box, tx) {
    const byId = (id) => config.molecules.find((m) => m.id === id);
    const result = (m, door, atp) => {
      const uphill = m.more === m.goal;
      if (door === 'lipid') return uphill ? 'up' : m.needs === 'protein' ? 'nolipid' : 'passive';
      if (door === 'carrier') return uphill ? 'up' : 'facilitated';
      return !uphill ? 'downpump' : atp ? 'active' : 'noatp';
    };
    const DOORX = { lipid: 62, carrier: 180, pump: 298 };
    const dots = (n, y0, col, mark) => Array.from({ length: n }, (_, i) => { const x = 20 + Math.round((i * 0.618034 % 1) * 320), y = y0 + Math.round((i * 0.414214 % 1) * 44); return `<circle cx="${x}" cy="${y}" r="11" fill="#FBF1D3" stroke="${col}" stroke-width="2"/><text x="${x}" y="${y + 4}" font-size="10">${esc(mark)}</text>`; }).join('');
    return {
      height: 444,
      name: b('Cell membrane', 'कोशिका झिल्ली'),
      fresh: () => ({ mol: null, atp: false, res: null, door: null }),
      act(st, k) {
        if (k === 'atp') { st.atp = !st.atp; st.res = null; return ['atp:' + (st.atp ? 'on' : 'off')]; }
        if (k.startsWith('mol:')) { st.mol = k.slice(4); st.res = null; st.door = null; return [k]; }
        if (!st.mol) return [];
        st.door = k.slice(5);
        st.res = result(byId(st.mol), st.door, st.atp);
        const ok = ['passive', 'facilitated', 'active'].includes(st.res);
        if (ok && api.celebrate) api.celebrate();
        return ok ? [st.res, 'crossed:' + st.mol] : [st.res === 'noatp' ? 'noatp' : 'blocked'];
      },
      scene(st) {
        let s = '';
        const n = config.molecules.length, w = 344 / n;
        config.molecules.forEach((m, i) => { const x = 8 + i * w; s += hit('mol:' + m.id, api.t(m.label), box(x + 3, 6, w - 6, 46, st.mol === m.id ? '#E4F3EA' : '#FFFDF9', st.mol === m.id ? '#0F766E' : null) + tx(x + w / 2, 34, api.t(m.label), 13)); });
        const m = st.mol && byId(st.mol);
        s += tx(52, 76, t('outside', 'बाहर'), 13) + tx(52, 338, t('inside', 'अंदर'), 13);
        if (m) s += dots(m.more === 'out' ? 9 : 2, 90, '#C2410C', m.mark) + dots(m.more === 'in' ? 9 : 2, 268, '#C2410C', m.mark);
        else s += tx(180, 116, t('Pick a molecule above', 'ऊपर से एक अणु चुनो'), 13);
        for (let x = 12; x < 352; x += 20) s += `<circle cx="${x}" cy="176" r="8" fill="#E8702A"/><path d="M${x - 4} 183v22M${x + 4} 183v22M${x - 4} 240v-22M${x + 4} 240v-22" stroke="#C2410C" stroke-width="2" fill="none"/><circle cx="${x}" cy="247" r="8" fill="#E8702A"/>`;
        s += hit('door:lipid', t('Lipid layer', 'लिपिड परत'), box(32, 164, 60, 96, 'transparent', '#1C1B1A') + tx(62, 362, t('lipid layer', 'लिपिड परत'), 12));
        s += hit('door:carrier', t('Protein carrier', 'प्रोटीन वाहक'), `<rect class="@P-box" x="150" y="162" width="60" height="100" rx="18" fill="#EFE9FB" stroke="#6D28D9" stroke-width="3"/><path d="M180 172v80" stroke="#FFFDF9" stroke-width="12" stroke-linecap="round"/>` + tx(180, 362, t('carrier protein', 'वाहक प्रोटीन'), 12));
        s += hit('door:pump', t('Pump', 'पंप'), `<circle class="@P-box" cx="298" cy="212" r="42" fill="#E4F3EA" stroke="#0F766E" stroke-width="3"/><path d="M282 212a16 16 0 1 0 8 -14M290 192v8h8" stroke="#0F766E" stroke-width="3" fill="none"/>` + tx(298, 362, t('pump', 'पंप'), 12));
        s += hit('atp', 'ATP', box(230, 380, 122, 52, st.atp ? '#FBF1D3' : '#FFFDF9', st.atp ? '#C2410C' : null) + `<path d="M252 392l-10 18h9l-4 14l14 -20h-9l6 -12z" fill="${st.atp ? '#E8702A' : '#E7E1D6'}"/>` + tx(306, 411, st.atp ? t('ATP on', 'ATP चालू') : t('ATP off', 'ATP बंद'), 13));
        if (m && st.res) {
          const x = DOORX[st.door], ok = ['passive', 'facilitated', 'active'].includes(st.res);
          const from = m.goal === 'in' ? 146 : 278, to = m.goal === 'in' ? 278 : 146;
          s += `<g><circle cx="${x}" cy="${ok ? to : from}" r="13" fill="#FBF1D3" stroke="#B42318" stroke-width="3"><animate attributeName="cy" values="${ok ? from + ';' + to : from + ';' + (from + (m.goal === 'in' ? 22 : -22)) + ';' + from}" dur="1.2s" fill="freeze"/></circle></g>`;
          if (!ok) s += `<path d="M${x - 14} 198l28 28M${x + 14} 198l-28 28" stroke="#B42318" stroke-width="6" stroke-linecap="round"/>`;
        }
        return s;
      },
      message(st) {
        if (!st.mol) return t('Pick a molecule, then tap a way through the membrane.', 'एक अणु चुनो, फिर झिल्ली पार करने का रास्ता दबाओ।');
        const m = byId(st.mol), goal = m.goal === 'in' ? t('into the cell', 'कोशिका के अंदर') : t('out of the cell', 'कोशिका के बाहर');
        if (!st.res) return t('Send it ', 'इसे भेजो: ') + goal + '. ' + (m.more === 'out' ? t('There is more of it outside.', 'यह बाहर ज़्यादा है।') : t('There is more of it inside.', 'यह अंदर ज़्यादा है।'));
        return ({
          passive: t('It slips through from crowded to less crowded. No protein and no energy: passive diffusion.', 'यह ज़्यादा से कम वाली तरफ़ ख़ुद निकल गया। न प्रोटीन, न ऊर्जा: निष्क्रिय विसरण।'),
          facilitated: t('The protein lets it move from crowded to less crowded, with no energy: facilitated movement.', 'प्रोटीन ने इसे ज़्यादा से कम वाली तरफ़ जाने दिया, बिना ऊर्जा: सुगम परिवहन।'),
          active: t('The pump used ATP to push it to the crowded side: active transport.', 'पंप ने ATP लगाकर इसे ज़्यादा वाली तरफ़ धकेला: सक्रिय परिवहन।'),
          nolipid: t('This molecule cannot cross the lipid layer by itself. It needs a protein.', 'यह अणु लिपिड परत को अकेले पार नहीं कर सकता। इसे प्रोटीन चाहिए।'),
          up: t('It will not go to the more crowded side by itself. That needs energy and a pump.', 'यह ज़्यादा वाली तरफ़ अपने आप नहीं जाएगा। इसके लिए ऊर्जा और पंप चाहिए।'),
          noatp: t('The pump has no ATP, so it cannot push.', 'पंप के पास ATP नहीं है, इसलिए धकेल नहीं सकता।'),
          downpump: t('This pump pushes uphill. This molecule can move downhill without it.', 'यह पंप चढ़ाई की तरफ़ धकेलता है। यह अणु ढलान की तरफ़ इसके बिना जा सकता है।'),
        })[st.res];
      },
    };
  }

  function mount(root, config, api) {
    const t = (en, hi) => api.t({ en, hi });
    const hit = (key, label, inner) => `<g class="mx-hit" role="button" tabindex="0" data-key="${key}" aria-label="${esc(label)}">${inner}</g>`;
    const box = (x, y, w, h, fill, st, rx) => `<rect class="mx-box" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx || 12}" fill="${fill}" stroke="${st || '#E7E1D6'}" stroke-width="2"/>`;
    const tx = (x, y, s, size, col) => `<text x="${x}" y="${y}" font-size="${size || 13}"${col ? ` style="fill:${col}"` : ''}>${esc(s)}</text>`;
    let dead = false;
    const g = logic(config, api, t, hit, box, tx);
    let st = g.fresh();
    const sliders = g.sliders ? g.sliders : () => [];
    function render() {
      root.innerHTML = `<div class="mx-wrap"><p class="mx-rule">${esc(api.t(config.rule))}</p>
<svg class="mx-svg" viewBox="0 0 360 ${g.height}" role="group" aria-label="${esc(api.t(g.name))}"></svg>
${sliders(st).map((s) => `<label class="mx-sl"><span data-l="${s.key}"></span><input type="range" min="0" max="${s.max}" step="1" value="${s.value}" data-key="${s.key}"></label>`).join('')}
<p class="mx-out" aria-live="polite"></p><button type="button" data-key="reset">${esc(t('Start again', 'फिर से शुरू करो'))}</button></div>`;
      paint();
    }
    function paint() {
      const svg = root.querySelector('.mx-svg');
      const active = svg.contains(document.activeElement) ? document.activeElement.getAttribute('data-key') : null;
      svg.innerHTML = g.scene(st);
      sliders(st).forEach((s) => { root.querySelector('[data-l="' + s.key + '"]').textContent = s.label; });
      root.querySelector('.mx-out').textContent = g.message(st);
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
    id: 'membranecross',
    meta: { colour: '#6D28D9', tier: 'mid', name: b('Across the membrane', 'झिल्ली के पार'), about: b('Pick a molecule and a way through the membrane, and see whether it crosses.', 'अणु और झिल्ली पार करने का रास्ता चुनो, देखो पार होता है या नहीं।'), subjects: 'biotechnology 11, biology 9-11 (membrane transport)', config: '{ rule, molecules: [{id,label,mark,needs,more,goal}] }', targets: ['mol:<id>', 'door:lipid', 'door:carrier', 'door:pump', 'atp', 'reset'], events: ['passive', 'facilitated', 'active', 'blocked', 'noatp', 'crossed:<id>'], notes: 'A model of the three routes.' },
    demo: { rule: b('A molecule moves by itself only from the side with more to the side with less.', 'अणु अपने आप सिर्फ़ ज़्यादा वाली तरफ़ से कम वाली तरफ़ जाता है।'), molecules: [{ id: 'o', label: b('Oxygen', 'ऑक्सीजन'), mark: 'O₂', needs: 'lipid', more: 'out', goal: 'in' }, { id: 'na', label: b('Sodium ion', 'सोडियम आयन'), mark: 'Na⁺', needs: 'protein', more: 'out', goal: 'out' }] },
    css: `
.mx-wrap { display: flex; flex-direction: column; gap: 10px; padding: 10px; color: var(--ink, #1C1B1A); }
.mx-wrap > * { flex: 0 0 auto; }
.mx-rule { margin: 0; padding: 10px 12px; border-radius: 12px; background: #E3EEF9; color: #1C1B1A; font-weight: 600; line-height: 1.5; }
.mx-svg { width: 100%; max-width: 560px; height: auto; margin: 0 auto; display: block; background: #FFFDF9; border-radius: 16px; touch-action: manipulation; }
.mx-svg text { fill: #1C1B1A; font-weight: 700; text-anchor: middle; }
.mx-hit { cursor: pointer; }
.mx-hit:focus-visible .mx-box, .mx-hit:hover .mx-box { stroke: #E8702A; stroke-width: 3; }
.mx-sl { display: block; font-weight: 800; }
.mx-sl input { width: 100%; min-height: 44px; accent-color: #C2410C; }
.mx-out { margin: 0; padding: 12px; border-radius: 12px; background: var(--sunk, #F4EFE7); font-weight: 700; line-height: 1.55; }
.mx-wrap button { min-height: 44px; align-self: flex-start; border-radius: 14px; border: 2px solid var(--line, #E7E1D6); background: var(--surface, #FFFDF9); color: var(--ink, #1C1B1A); padding: 6px 14px; font: inherit; font-weight: 700; cursor: pointer; }
`,
    validate, keys, mount,
  });
})();
