// Template: How much to take from the peasants. Five years of one village. Rule (a made-up model): harvest = 3 x seed sown (at most 30); the ruler takes the chosen share; the village eats 12; what is left, at most 10, is next year seed. The child slides the share and sees five harvests and the ruler total.
//   { note }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const isBi = (x) => x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && x.en.trim() && x.hi.trim();
  const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

  function validate(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    Object.keys(c).forEach((k) => { if (!['note'].includes(k)) e.push('unknown key: ' + k); });
    if (!isBi(c.note)) e.push('note needs en and hi');
    return e;
  }

  function keys(c) { return { targets: ['slider:share', 'reset'], events: ['share:0', 'share:10', 'share:20', 'share:30', 'share:40', 'share:50', 'share:60'] }; }

  const css = `
.seedleft > * { flex: 0 0 auto; }
.seedleft { display: flex; flex-direction: column; gap: 10px; padding: 12px; }
.seedleft p { margin: 0; }
.seedleft svg { width: 100%; max-width: 420px; height: auto; align-self: center; }
.seedleft input { width: 100%; min-height: 44px; accent-color: #E8702A; }
.seedleft button { min-height: 44px; border-radius: 12px; border: 2px solid #E7E1D6; background: #FFFDF9; color: #1C1B1A; font-weight: 700; cursor: pointer; }
.seedleft-when { font-weight: 800; font-size: 17px; text-align: center; }
.seedleft-note { padding: 10px 12px; border-radius: 12px; background: #E3EEF9; color: #1C1B1A; font-weight: 700; }
.seedleft-small { font-size: 13px; }
`;

  function mount(root, c, api) {
    const t = (en, hi) => api.t({ en, hi });
    const KEY = 'slider:share', MIN = 0, MAX = 60, STEP = 10, START = 60;
    let x = START;
    const event = () => 'share:' + x;
    function view() {
      let seed = 10, total = 0;
      const years = [0, 1, 2, 3, 4].map(() => { const h = Math.min(30, 3 * seed), take = (h * x) / 100; total += take; seed = Math.max(0, Math.min(10, h - take - 12)); return { h, take }; });
      total = Math.round(total);
      const svg = `<svg viewBox="0 0 360 230" role="img" aria-label="${esc(t(`Ruler's total over five years: ${total}`, `पाँच साल में शासक को कुल: ${total}`))}">${years.map((y, i) => { const px = 30 + i * 66, hh = y.h * 5, th = y.take * 5; return `<rect x="${px}" y="${180 - hh}" width="44" height="${hh}" fill="#E4F3EA" stroke="#0F766E" stroke-width="1.5"/><rect x="${px}" y="${180 - hh}" width="44" height="${th}" fill="#C2410C"/><text x="${px + 22}" y="200" text-anchor="middle" font-size="14" font-weight="700" fill="#1C1B1A">${esc(t(`Year ${i + 1}`, `साल ${i + 1}`))}</text>`; }).join('')}<path d="M20 180H350" stroke="#1C1B1A" stroke-width="2"/><rect x="30" y="212" width="14" height="14" fill="#C2410C"/><text x="50" y="224" font-size="13" fill="#1C1B1A">${esc(t('Taken', 'ले लिया'))}</text><rect x="180" y="212" width="14" height="14" fill="#E4F3EA" stroke="#0F766E"/><text x="200" y="224" font-size="13" fill="#1C1B1A">${esc(t('Left to village', 'गाँव के पास'))}</text></svg>`;
      return { head: t(`Ruler takes ${x}% each year`, `शासक हर साल ${x}% लेता है`), svg,
        note: t(`Over five years the ruler gets ${total}. Harvest in year 5: ${Math.round(years[4].h)}.`, `पाँच साल में शासक को ${total}। पाँचवें साल की फ़सल: ${Math.round(years[4].h)}।`), small: api.t(c.note) };
    }
    function draw(focus) {
      const v = view();
      root.innerHTML = `<div class="seedleft"><p class="seedleft-when">${esc(v.head)}</p>${v.svg}
        <input type="range" data-key="${KEY}" min="${MIN}" max="${MAX}" step="${STEP}" value="${x}" aria-label="${esc(v.head)}">
        <p class="seedleft-note" aria-live="polite">${esc(v.note)}</p>
        <button type="button" data-key="reset">${esc(t('Start again', 'फिर से शुरू करो'))}</button>
        <p class="seedleft-small">${esc(v.small)}</p></div>`;
      if (focus) { const el = root.querySelector(`[data-key="${focus}"]`); if (el) el.focus(); }
    }
    function onInput(ev) {
      if (ev.target.getAttribute('data-key') !== KEY) return;
      if (!api.allowed(KEY)) { ev.target.value = x; api.nudge(KEY); return; }
      x = +ev.target.value;
      draw(KEY);
      api.record(`set ${KEY} to ${x}`);
      api.emit(event());
    }
    function onClick(ev) {
      const b = ev.target.closest('button[data-key="reset"]');
      if (!b || !root.contains(b)) return;
      if (!api.allowed('reset')) { api.nudge('reset'); return; }
      x = START; draw('reset');
    }
    root.addEventListener('input', onInput);
    root.addEventListener('click', onClick);
    draw();
    return { destroy() { root.removeEventListener('input', onInput); root.removeEventListener('click', onClick); root.innerHTML = ''; } };
  }

  const demo = { note: t2('Made-up model: harvest is 3 times the seed, the village eats 12, at most 10 is sown.', 'मनगढ़ंत मॉडल: फ़सल बीज की 3 गुना, गाँव 12 खाता है, ज़्यादा से ज़्यादा 10 बोया जाता है।') };

  NCA_T.register({
    id: 'seedleft', css, validate, keys, mount, demo,
    meta: {
      id: 'seedleft', colour: '#0F766E', tier: 'medium', name: t2('What to take from the village', 'गाँव से कितना लें'),
      about: t2('Slide the share taken and watch five years of harvests.', 'लिया जाने वाला हिस्सा खिसकाओ और पाँच साल की फ़सल देखो।'),
      subjects: 'history, economics',
      config: '{ note }',
      targets: keys(demo).targets, events: keys(demo).events,
      notes: 'Model numbers, stated on screen.',
    },
  });
})();
