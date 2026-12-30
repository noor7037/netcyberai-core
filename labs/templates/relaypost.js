// Template: Relay courier. A message crosses a long road. The child slides how far apart the horse stations are. Rule (a made-up model): a horse slows the longer its stretch, so average speed = 100 - stretch/5 units a day, and each station keeps 10 horses. Closer stations deliver sooner but need more horses.
//   { distance: int 600-2400 in steps of 600, note }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const isBi = (x) => x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && x.en.trim() && x.hi.trim();
  const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

  function validate(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    Object.keys(c).forEach((k) => { if (!['distance', 'note'].includes(k)) e.push('unknown key: ' + k); });
    if (!int(c.distance, 600, 2400) || c.distance % 600) e.push('distance: 600, 1200, 1800 or 2400');
    if (!isBi(c.note)) e.push('note needs en and hi');
    return e;
  }

  function keys(c) { return { targets: ['slider:gap', 'reset'], events: ['gap:100', 'gap:200', 'gap:300', 'gap:400'] }; }

  const css = `
.relaypost > * { flex: 0 0 auto; }
.relaypost { display: flex; flex-direction: column; gap: 10px; padding: 12px; }
.relaypost p { margin: 0; }
.relaypost svg { width: 100%; max-width: 420px; height: auto; align-self: center; }
.relaypost input { width: 100%; min-height: 44px; accent-color: #E8702A; }
.relaypost button { min-height: 44px; border-radius: 12px; border: 2px solid #E7E1D6; background: #FFFDF9; color: #1C1B1A; font-weight: 700; cursor: pointer; }
.relaypost-when { font-weight: 800; font-size: 17px; text-align: center; }
.relaypost-note { padding: 10px 12px; border-radius: 12px; background: #E3EEF9; color: #1C1B1A; font-weight: 700; }
.relaypost-small { font-size: 13px; }
`;

  function mount(root, c, api) {
    const t = (en, hi) => api.t({ en, hi });
    const KEY = 'slider:gap', MIN = 100, MAX = 400, STEP = 100, START = 400;
    let x = START;
    const event = () => 'gap:' + x;
    function view() {
      const speed = 100 - x / 5, days = Math.round((c.distance / speed) * 10) / 10, stations = Math.ceil(c.distance / x) - 1, horses = stations * 10;
      const at = (u) => 20 + (320 * u) / c.distance;
      const hut = (px) => `<path d="M${px - 9} 92v-14l9-8l9 8v14z" fill="#FBF1D3" stroke="#C2410C" stroke-width="1.5"/>`;
      const horse = `<path d="M-18 0q3-10 16-8l8-12l9 4l6 7l-5 3l-7-2l-1 8v13h-4V3h-12v10h-4V2z" fill="#E8702A" stroke="#1C1B1A"/>`;
      const herd = Array.from({ length: Math.ceil(horses / 10) }, (_, k) => `<g transform="translate(${36 + (k % 8) * 40} ${168 + Math.floor(k / 8) * 34}) scale(.75)">${horse}</g>`).join('');
      const svg = `<svg viewBox="0 0 360 240" role="img" aria-label="${esc(t(`${stations} stations, ${horses} horses, ${days} days`, `${stations} चौकी, ${horses} घोड़े, ${days} दिन`))}"><path d="M20 92H340" stroke="#1C1B1A" stroke-width="3"/>${Array.from({ length: stations }, (_, k) => hut(at((k + 1) * x))).join('')}<g transform="translate(20 46)"><animateTransform attributeName="transform" type="translate" from="20 46" to="340 46" dur="${(days / 4).toFixed(2)}s" repeatCount="indefinite"/>${horse}</g><text x="20" y="116" font-size="14" font-weight="700" fill="#1C1B1A">${esc(t('Start', 'शुरू'))}</text><text x="340" y="116" text-anchor="end" font-size="14" font-weight="700" fill="#1C1B1A">${esc(t('Court', 'दरबार'))}</text><text x="20" y="142" font-size="14" font-weight="700" fill="#1C1B1A">${esc(t(`Each horse drawn = 10 horses kept: ${horses}`, `हर बना घोड़ा = रखे 10 घोड़े: ${horses}`))}</text>${herd}</svg>`;
      return { head: t(`Stations every ${x}: message takes ${days} days`, `हर ${x} पर चौकी: संदेश को ${days} दिन`), svg,
        note: t(`${stations} stations need ${horses} horses from the herds.`, `${stations} चौकियों को झुंडों से ${horses} घोड़े चाहिए।`), small: api.t(c.note) };
    }
    function draw(focus) {
      const v = view();
      root.innerHTML = `<div class="relaypost"><p class="relaypost-when">${esc(v.head)}</p>${v.svg}
        <input type="range" data-key="${KEY}" min="${MIN}" max="${MAX}" step="${STEP}" value="${x}" aria-label="${esc(v.head)}">
        <p class="relaypost-note" aria-live="polite">${esc(v.note)}</p>
        <button type="button" data-key="reset">${esc(t('Start again', 'फिर से शुरू करो'))}</button>
        <p class="relaypost-small">${esc(v.small)}</p></div>`;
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

  const demo = { distance: 1200, note: t2('Made-up model numbers, not measured distances.', 'मनगढ़ंत मॉडल अंक, नापी हुई दूरी नहीं।') };

  NCA_T.register({
    id: 'relaypost', css, validate, keys, mount, demo,
    meta: {
      id: 'relaypost', colour: '#0F766E', tier: 'medium', name: t2('Relay courier', 'घुड़-डाक'),
      about: t2('Slide how far apart the horse stations are and compare speed with the horses needed.', 'घोड़ा-चौकियों की दूरी खिसकाओ और रफ़्तार व ज़रूरी घोड़े तुलना करो।'),
      subjects: 'history, economics',
      config: '{ distance: 600–2400, note }',
      targets: keys(demo).targets, events: keys(demo).events,
      notes: 'Model numbers, stated on screen.',
    },
  });
})();
