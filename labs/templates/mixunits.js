// Template: Mixed army units. Four old tribes start in their own units of 12 soldiers. The child slides how many units are reorganised: the people in those units are pooled and shared out evenly. The drawing and the count of one-tribe units change by that rule.
//   { tribes: [{ id, label }] exactly 4, note }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const isBi = (x) => x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && x.en.trim() && x.hi.trim();
  const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

  function validate(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    Object.keys(c).forEach((k) => { if (!['tribes', 'note'].includes(k)) e.push('unknown key: ' + k); });
    if (!Array.isArray(c.tribes) || c.tribes.length !== 4 || !c.tribes.every((x) => x && /^[a-z0-9-]+$/.test(x.id) && isBi(x.label))) e.push('tribes: exactly 4 of { id, label }');
    if (!isBi(c.note)) e.push('note needs en and hi');
    return e;
  }

  function keys(c) { return { targets: ['slider:units', 'reset'], events: ['done:0', 'done:2', 'done:3', 'done:4'] }; }

  const css = `
.mixunits > * { flex: 0 0 auto; }
.mixunits { display: flex; flex-direction: column; gap: 10px; padding: 12px; }
.mixunits p { margin: 0; }
.mixunits svg { width: 100%; max-width: 420px; height: auto; align-self: center; }
.mixunits input { width: 100%; min-height: 44px; accent-color: #E8702A; }
.mixunits button { min-height: 44px; border-radius: 12px; border: 2px solid #E7E1D6; background: #FFFDF9; color: #1C1B1A; font-weight: 700; cursor: pointer; }
.mixunits-when { font-weight: 800; font-size: 17px; text-align: center; }
.mixunits-note { padding: 10px 12px; border-radius: 12px; background: #E3EEF9; color: #1C1B1A; font-weight: 700; }
.mixunits-small { font-size: 13px; }
`;

  function mount(root, c, api) {
    const t = (en, hi) => api.t({ en, hi });
    const KEY = 'slider:units', MIN = 0, MAX = 4, STEP = 1, START = 0;
    let x = START;
    const COL = ['#C2410C', '#0F766E', '#6D28D9', '#0369A1'];
    const mark = (i, cx, cy) => i === 0 ? `<circle cx="${cx}" cy="${cy}" r="7" fill="${COL[0]}"/>` : i === 1 ? `<rect x="${cx - 6}" y="${cy - 6}" width="12" height="12" fill="${COL[1]}"/>` : i === 2 ? `<path d="M${cx} ${cy - 8}l8 14h-16z" fill="${COL[2]}"/>` : `<path d="M${cx} ${cy - 8}l8 8l-8 8l-8-8z" fill="${COL[3]}"/>`;
    const done = () => (x < 2 ? 0 : x);
    const event = () => 'done:' + done();
    function view() {
      const k = done();
      const units = [0, 1, 2, 3].map((u) => Array.from({ length: 12 }, (_, n) => (u < k ? (u + n) % k : u)));
      const pure = units.filter((u) => new Set(u).size === 1).length;
      const svg = `<svg viewBox="0 0 360 250" role="img" aria-label="${esc(t(`Four units; ${pure} still hold one tribe only`, `चार टुकड़ियाँ; ${pure} में अभी एक ही क़बीला`))}">${units.map((u, n) => `<g transform="translate(${8 + n * 88} 8)"><rect width="80" height="168" rx="10" fill="#FFFDF9" stroke="#1C1B1A" stroke-width="${new Set(u).size > 1 ? 3 : 1.5}"/>${u.map((i, m) => mark(i, 22 + (m % 2) * 36, 20 + Math.floor(m / 2) * 26)).join('')}</g>`).join('')}${c.tribes.map((tr, i) => `${mark(i, 24 + (i % 2) * 180, 200 + Math.floor(i / 2) * 28)}<text x="${38 + (i % 2) * 180}" y="${205 + Math.floor(i / 2) * 28}" font-size="14" font-weight="700" fill="#1C1B1A">${esc(api.t(tr.label))}</text>`).join('')}</svg>`;
      return { head: t(`Units reorganised: ${k} of 4`, `दोबारा बनी टुकड़ियाँ: 4 में ${k}`), svg,
        note: (x === 1 ? t('One unit alone has nobody to mix with. Slide further. ', 'अकेली टुकड़ी के पास मिलाने को कोई नहीं। और खिसकाओ। ') : '') + t(`Units with only one tribe: ${pure}.`, `सिर्फ़ एक क़बीले वाली टुकड़ियाँ: ${pure}।`), small: api.t(c.note) };
    }
    function draw(focus) {
      const v = view();
      root.innerHTML = `<div class="mixunits"><p class="mixunits-when">${esc(v.head)}</p>${v.svg}
        <input type="range" data-key="${KEY}" min="${MIN}" max="${MAX}" step="${STEP}" value="${x}" aria-label="${esc(v.head)}">
        <p class="mixunits-note" aria-live="polite">${esc(v.note)}</p>
        <button type="button" data-key="reset">${esc(t('Start again', 'फिर से शुरू करो'))}</button>
        <p class="mixunits-small">${esc(v.small)}</p></div>`;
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

  const demo = { tribes: [{ id: 'a', label: t2('Clan A', 'क़बीला A') }, { id: 'b', label: t2('Clan B', 'क़बीला B') }, { id: 'c', label: t2('Clan C', 'क़बीला C') }, { id: 'd', label: t2('Clan D', 'क़बीला D') }], note: t2('A small model: 12 soldiers stand for a whole unit.', 'छोटा मॉडल: 12 सैनिक पूरी टुकड़ी के लिए हैं।') };

  NCA_T.register({
    id: 'mixunits', css, validate, keys, mount, demo,
    meta: {
      id: 'mixunits', colour: '#0F766E', tier: 'medium', name: t2('Mixing the army units', 'सेना की टुकड़ियाँ मिलाना'),
      about: t2('Slide how many units are reorganised and watch old tribes get shared out.', 'कितनी टुकड़ियाँ दोबारा बनें, खिसकाओ और पुराने क़बीले बँटते देखो।'),
      subjects: 'history, economics',
      config: '{ tribes: 4 of { id, label }, note }',
      targets: keys(demo).targets, events: keys(demo).events,
      notes: 'Model numbers, stated on screen.',
    },
  });
})();
