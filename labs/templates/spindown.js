// Template: Spin it down. A drawn centrifuge tube holds ribosomes. The child drags the spinning time and the
// particles sink in proportion to their S value, and taps the switches to split a ribosome into its two subunits or to
// change the kind of cell, so that S values are seen not to add up. Config:
//   { rule: {en,hi}, kinds: [{ id, label, whole, large, small }] (2) }
(function () {
  const { esc } = window.NCA_LIB;
  const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/;
  const DEV = /[\u0900-\u097F]/;
  const isBi = (x) => !!x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && !!x.en.trim() && DEV.test(x.hi);
  const arr = (x) => (Array.isArray(x) ? x : []);
  const b = (en, hi) => ({ en, hi });

  function validate(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object { rule, kinds }'];
    Object.keys(c).forEach((k) => { if (!['rule', 'kinds'].includes(k)) e.push('unknown key: ' + k); });
    if (!isBi(c.rule)) e.push('rule: {en, hi}');
    if (arr(c.kinds).length !== 2) e.push('kinds: exactly 2');
    arr(c.kinds).forEach((x, i) => { if (!x || !ID.test(x.id || '') || !isBi(x.label) || !(x.small > 0 && x.large > x.small && x.whole > x.large && x.whole <= 100)) e.push('kinds[' + i + ']: id, label, small < large < whole <= 100'); });
    return e;
  }
  function keys(c) {
    const ids = arr(c && c.kinds).map((x) => x.id), ev = ['split', 'join', 'reset'];
    ids.forEach((i) => ev.push('kind:' + i));
    for (let h = 0; h <= 6; h++) ev.push('time:' + h);
    return { targets: ['time', 'split', 'kind', 'reset'], events: ev };
  }
  function logic(config, api, t, hit, box, tx) {
    const depth = (s, h) => 58 + Math.min(1, s * h / 480) * 262;
    const blob = (x, y, r, col) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.72}" fill="${col}" stroke="#1C1B1A" stroke-width="2"/>`;
    return {
      height: 380,
      name: b('Centrifuge tube', 'सेंट्रीफ़्यूज ट्यूब'),
      fresh: () => ({ h: 0, split: false, i: 0 }),
      sliders: (st) => [{ key: 'time', max: 6, value: st.h, label: t('Spinning time: ', 'घुमाने का समय: ') + st.h }],
      slide(st, k, v) { st.h = v; return ['time:' + v]; },
      act(st, k) {
        if (k === 'split') { st.split = !st.split; st.h = 0; const el = document.activeElement; if (el) el.blur(); return [st.split ? 'split' : 'join']; }
        st.i = 1 - st.i; st.h = 0; return ['kind:' + config.kinds[st.i].id];
      },
      scene(st) {
        const k = config.kinds[st.i];
        let s = `<path d="M70 30v290a44 44 0 0 0 88 0V30" fill="#E3EEF9" stroke="#0369A1" stroke-width="3"/><path d="M62 30h104" stroke="#0369A1" stroke-width="6" stroke-linecap="round"/>`;
        const list = st.split ? [[k.large, 96, '#EFE9FB'], [k.small, 134, '#FBF1D3']] : [[k.whole, 114, '#E4F3EA']];
        list.forEach(([v, x, col]) => {
          const y = depth(v, st.h), r = 10 + v / 8;
          s += blob(x, y, r, col);
          s += `<path d="M${x + r + 2} ${y}H180" stroke="#4B5563" stroke-width="1.5" stroke-dasharray="3 4"/>` + tx(204, y + 5, v + 'S', 15);
        });
        s += hit('kind', t('Change the cell', 'कोशिका बदलो'), box(236, 40, 116, 84, '#FFFDF9') + tx(294, 68, t('ribosome of', 'किसका राइबोसोम'), 12) + tx(294, 92, api.t(k.label), 13) + tx(294, 112, t('tap to change', 'बदलने को दबाओ'), 11));
        s += hit('split', t('Split or join', 'अलग करो या जोड़ो'), box(236, 140, 116, 84, st.split ? '#E4F3EA' : '#FFFDF9', st.split ? '#0F766E' : null) + (st.split ? blob(276, 170, 15, '#EFE9FB') + blob(316, 170, 11, '#FBF1D3') : blob(294, 170, 22, '#E4F3EA')) + tx(294, 210, st.split ? t('two subunits', 'दो हिस्से') : t('whole', 'पूरा'), 13));
        return s;
      },
      message(st) {
        const k = config.kinds[st.i];
        if (!st.h) return t('Drag the time and see how fast it sinks.', 'समय खिसकाओ और देखो कितनी तेज़ी से बैठता है।');
        if (st.split) return t('The two parts sink separately: ', 'दोनों हिस्से अलग-अलग बैठते हैं: ') + k.large + 'S + ' + k.small + 'S. ' + t('Together they are ', 'जुड़कर ये ') + k.whole + 'S' + t(', not ', ' होते हैं, ') + (k.large + k.small) + 'S' + t('.', ' नहीं।');
        return k.whole + 'S: ' + t('a bigger S sinks faster.', 'जितना बड़ा S, उतनी तेज़ी से बैठता है।');
      },
    };
  }

  function mount(root, config, api) {
    const t = (en, hi) => api.t({ en, hi });
    const hit = (key, label, inner) => `<g class="sp-hit" role="button" tabindex="0" data-key="${key}" aria-label="${esc(label)}">${inner}</g>`;
    const box = (x, y, w, h, fill, st, rx) => `<rect class="sp-box" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx || 12}" fill="${fill}" stroke="${st || '#E7E1D6'}" stroke-width="2"/>`;
    const tx = (x, y, s, size, col) => `<text x="${x}" y="${y}" font-size="${size || 13}"${col ? ` style="fill:${col}"` : ''}>${esc(s)}</text>`;
    let dead = false;
    const g = logic(config, api, t, hit, box, tx);
    let st = g.fresh();
    const sliders = g.sliders ? g.sliders : () => [];
    function render() {
      root.innerHTML = `<div class="sp-wrap"><p class="sp-rule">${esc(api.t(config.rule))}</p>
<svg class="sp-svg" viewBox="0 0 360 ${g.height}" role="group" aria-label="${esc(api.t(g.name))}"></svg>
${sliders(st).map((s) => `<label class="sp-sl"><span data-l="${s.key}"></span><input type="range" min="0" max="${s.max}" step="1" value="${s.value}" data-key="${s.key}"></label>`).join('')}
<p class="sp-out" aria-live="polite"></p><button type="button" data-key="reset">${esc(t('Start again', 'फिर से शुरू करो'))}</button></div>`;
      paint();
    }
    function paint() {
      const svg = root.querySelector('.sp-svg');
      const active = svg.contains(document.activeElement) ? document.activeElement.getAttribute('data-key') : null;
      svg.innerHTML = g.scene(st);
      sliders(st).forEach((s) => { root.querySelector('[data-l="' + s.key + '"]').textContent = s.label; });
      root.querySelector('.sp-out').textContent = g.message(st);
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
    id: 'spindown',
    meta: { colour: '#0F766E', tier: 'mid', name: b('Spin it down', 'घुमाकर बैठाओ'), about: b('Spin ribosomes in a tube and see why their S values do not add up.', 'ट्यूब में राइबोसोम घुमाओ और देखो S के मान क्यों नहीं जुड़ते।'), subjects: 'biotechnology 11, biology 11 (ribosomes, centrifugation)', config: '{ rule, kinds: [{id,label,whole,large,small}] }', targets: ['time', 'split', 'kind', 'reset'], events: ['time:<n>', 'split', 'join', 'kind:<id>'], notes: 'Sinking distance is drawn in proportion to S.' },
    demo: { rule: b('A bigger S value means it sinks faster.', 'बड़ा S मान मतलब तेज़ बैठना।'), kinds: [{ id: 'pro', label: b('bacterium', 'बैक्टीरिया'), whole: 70, large: 50, small: 30 }, { id: 'euk', label: b('human cell', 'इंसानी कोशिका'), whole: 80, large: 60, small: 40 }] },
    css: `
.sp-wrap { display: flex; flex-direction: column; gap: 10px; padding: 10px; color: var(--ink, #1C1B1A); }
.sp-wrap > * { flex: 0 0 auto; }
.sp-rule { margin: 0; padding: 10px 12px; border-radius: 12px; background: #E3EEF9; color: #1C1B1A; font-weight: 600; line-height: 1.5; }
.sp-svg { width: 100%; max-width: 560px; height: auto; margin: 0 auto; display: block; background: #FFFDF9; border-radius: 16px; touch-action: manipulation; }
.sp-svg text { fill: #1C1B1A; font-weight: 700; text-anchor: middle; }
.sp-hit { cursor: pointer; }
.sp-hit:focus-visible .sp-box, .sp-hit:hover .sp-box { stroke: #E8702A; stroke-width: 3; }
.sp-sl { display: block; font-weight: 800; }
.sp-sl input { width: 100%; min-height: 44px; accent-color: #C2410C; }
.sp-out { margin: 0; padding: 12px; border-radius: 12px; background: var(--sunk, #F4EFE7); font-weight: 700; line-height: 1.55; }
.sp-wrap button { min-height: 44px; align-self: flex-start; border-radius: 14px; border: 2px solid var(--line, #E7E1D6); background: var(--surface, #FFFDF9); color: var(--ink, #1C1B1A); padding: 6px 14px; font: inherit; font-weight: 700; cursor: pointer; }
`,
    validate, keys, mount,
  });
})();
