// Template: Who supplied the port. A drawn sea with a capital port and up to four supplying regions. The child slides
// through periods and ships and jars move from the regions that led in that period. What each period shows comes from
// the lab, which takes it from its chapter; the picture is a sketch, not a map. Config:
//   { port: {en,hi}, goods: {en,hi}, regions: [{ id, label: {en,hi} }] (2–4),
//     periods: [{ id, label: {en,hi}, leaders: [region ids], note: {en,hi} }] (2–5) }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const ID = /^[a-z][a-z0-9]{0,15}$/;
  const isBi = (x) => x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && x.en.trim() && x.hi.trim();
  const SPOTS = [[58, 60], [302, 60], [58, 226], [302, 226]];

  function validate(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    Object.keys(c).forEach((k) => { if (!['port', 'goods', 'regions', 'periods'].includes(k)) e.push('unknown key: ' + k); });
    if (!isBi(c.port) || !isBi(c.goods)) e.push('port and goods need en and hi');
    const r = Array.isArray(c.regions) ? c.regions : [], p = Array.isArray(c.periods) ? c.periods : [];
    if (r.length < 2 || r.length > 4) e.push('regions: 2 to 4');
    if (p.length < 2 || p.length > 5) e.push('periods: 2 to 5');
    const ids = new Set(r.map((x) => x && x.id));
    r.forEach((x, i) => { if (!x || !ID.test(String(x.id || '')) || !isBi(x.label)) e.push(`region ${i + 1}: id and label (en, hi) are needed`); });
    p.forEach((x, i) => { if (!x || !ID.test(String(x.id || '')) || !isBi(x.label) || !isBi(x.note) || !Array.isArray(x.leaders) || !x.leaders.length || x.leaders.some((l) => !ids.has(l))) e.push(`period ${i + 1}: id, label, note and leaders are needed`); });
    return e;
  }

  function keys(c) {
    return { targets: ['slider:period', 'reset'], events: ((c && c.periods) || []).map((p) => 'at:' + p.id) };
  }

  const css = `
.portshift > * { flex: 0 0 auto; }
.portshift { display: flex; flex-direction: column; gap: 10px; padding: 12px; }
.portshift p { margin: 0; }
.portshift svg { width: 100%; max-width: 460px; height: auto; align-self: center; }
.portshift input { width: 100%; min-height: 44px; accent-color: #E8702A; }
.portshift-when { font-weight: 800; font-size: 17px; text-align: center; }
.portshift-note { padding: 10px 12px; border-radius: 12px; background: #E3EEF9; color: #1C1B1A; font-weight: 600; }
.portshift button { min-height: 44px; border-radius: 12px; border: 2px solid #E7E1D6; background: #FFFDF9; color: #1C1B1A; font-weight: 700; cursor: pointer; }
.portshift-small { font-size: 13px; }
.portshift-ship { animation: portshift-go 3.5s linear infinite; }
@keyframes portshift-go { from { offset-distance: 0%; } to { offset-distance: 100%; } }
@media (prefers-reduced-motion: reduce) { .portshift-ship { animation: none; offset-distance: 45%; } }
`;

  const jar = (x, y, on) => `<path d="M${x - 4} ${y - 20}h8v4c8 4 8 12 3 16h-14c-5-4-5-12 3-16z" fill="${on ? '#FBF1D3' : '#FFFDF9'}" stroke="${on ? '#C2410C' : '#E7E1D6'}" stroke-width="2"/>`;

  function mount(root, c, api) {
    const t = (en, hi) => api.t({ en, hi });
    let i = 0;
    function svg(p) {
      const regions = c.regions.map((r, k) => {
        const [x, y] = SPOTS[k], on = p.leaders.includes(r.id);
        const route = `M${x} ${y} Q180 ${y < 140 ? 92 : 196} 180 144`;
        return `<path d="${route}" fill="none" stroke="${on ? '#C2410C' : '#E7E1D6'}" stroke-width="${on ? 3 : 2}" stroke-dasharray="5 6"/>
          <ellipse cx="${x}" cy="${y}" rx="56" ry="34" fill="${on ? '#FBF1D3' : '#FFFDF9'}" stroke="${on ? '#C2410C' : '#E7E1D6'}" stroke-width="${on ? 3 : 2}"/>
          ${[-24, 0, 24].map((d, n) => jar(x + d, y + 8, on || n === 0)).join('')}
          <foreignObject x="${x - 58}" y="${y < 140 ? y + 36 : y - 70}" width="116" height="34"><div xmlns="http://www.w3.org/1999/xhtml" style="font:700 13px/1.2 sans-serif;text-align:center;color:#1C1B1A">${esc(api.t(r.label))}</div></foreignObject>
          ${on ? `<g class="portshift-ship" style="offset-path:path('${route}');offset-rotate:0deg"><path d="M-18 0h36l-8 10h-20z" fill="#C2410C"/>${jar(-6, 0, true)}${jar(8, 0, true)}</g>` : ''}`;
      }).join('');
      return `<svg viewBox="0 0 360 286" role="img" aria-label="${esc(t('Sketch of ships carrying jars to the port', 'बंदरगाह तक घड़े ले जाते जहाज़ों का रेखाचित्र'))}"><rect width="360" height="286" rx="14" fill="#E3EEF9"/>${regions}
        <circle cx="180" cy="144" r="24" fill="#FFFDF9" stroke="#1C1B1A" stroke-width="2.5"/><path d="M168 152v-16h6v-6h12v6h6v16z" fill="#FBE6E3" stroke="#B42318" stroke-width="2"/>
        <text x="180" y="186" text-anchor="middle" font-size="14" font-weight="800" fill="#1C1B1A">${esc(api.t(c.port))}</text></svg>`;
    }
    function draw(focus) {
      const p = c.periods[i];
      root.innerHTML = `<div class="portshift"><p class="portshift-when">${esc(api.t(c.goods))}: ${esc(api.t(p.label))}</p>${svg(p)}
        <input type="range" data-key="slider:period" min="0" max="${c.periods.length - 1}" step="1" value="${i}" aria-label="${esc(t('Period', 'समय'))}">
        <p class="portshift-note" aria-live="polite">${esc(api.t(p.note))}</p>
        <button type="button" data-key="reset">${esc(t('Start again', 'फिर से शुरू करो'))}</button>
        <p class="portshift-small">${esc(t('Sketch, not a map. Lit regions led in this period; it does not mean the others sent nothing.', 'रेखाचित्र, नक्शा नहीं। रोशन इलाक़े इस दौर में आगे थे; इसका मतलब यह नहीं कि बाक़ी कुछ नहीं भेजते थे।'))}</p></div>`;
      if (focus) { const el = root.querySelector(`[data-key="${focus}"]`); if (el) el.focus(); }
    }
    function onInput(ev) {
      if (ev.target.getAttribute('data-key') !== 'slider:period') return;
      if (!api.allowed('slider:period')) { ev.target.value = i; api.nudge('slider:period'); return; }
      i = +ev.target.value;
      draw('slider:period');
      api.record(`moved to the period ${c.periods[i].id}`);
      api.emit('at:' + c.periods[i].id);
    }
    function onClick(ev) {
      const b = ev.target.closest('button[data-key="reset"]');
      if (!b || !root.contains(b)) return;
      if (!api.allowed('reset')) { api.nudge('reset'); return; }
      i = 0; draw('reset');
    }
    root.addEventListener('input', onInput);
    root.addEventListener('click', onClick);
    draw();
    return { destroy() { root.removeEventListener('input', onInput); root.removeEventListener('click', onClick); root.innerHTML = ''; } };
  }

  const demo = { port: t2('Rome', 'रोम'), goods: t2('Olive oil', 'जैतून का तेल'), regions: [{ id: 'spain', label: t2('Spain', 'स्पेन') }, { id: 'africa', label: t2('North Africa', 'उत्तरी अफ़्रीका') }],
    periods: [{ id: 'early', label: t2('140 to 160 CE', '140 से 160 CE'), leaders: ['spain'], note: t2('Spanish oil was at its peak.', 'स्पेन का तेल चरम पर था।') }, { id: 'later', label: t2('3rd and 4th centuries', 'तीसरी और चौथी सदी'), leaders: ['africa'], note: t2('North African estates led.', 'उत्तरी अफ़्रीका आगे था।') }] };

  NCA_T.register({
    id: 'portshift', css, validate, keys, mount, demo,
    meta: {
      id: 'portshift', colour: '#C2410C', tier: 'medium', name: t2('Who supplied the port', 'बंदरगाह को कौन भेजता था'),
      about: t2('Slide through periods and watch which regions’ ships and jars reach the port.', 'समय खिसकाओ और देखो किन इलाक़ों के जहाज़ और घड़े बंदरगाह पहुँचते हैं।'),
      subjects: 'history, economics, geography',
      config: '{ port, goods, regions: [{ id, label }] (2–4), periods: [{ id, label, leaders: [ids], note }] (2–5) }',
      targets: ['slider:period', 'reset'], events: ['at:<id>'],
      notes: 'A sketch, not a map; leaders come from the chapter.',
    },
  });
})();
