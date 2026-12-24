// Template: Cost of a worker over a year. Two ways of getting a job done: keep a worker all year (fed every month,
// plus a yearly share of the price paid) or hire one only for the months of work. The child slides the months of work
// and sees two stacks of coins grow by that stated rule. The coin figures are a made-up model and the screen says so.
//   { keep: {en,hi}, hire: {en,hi}, share: int (0–12), upkeep: int (1–5), wage: int (1–10) }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const isBi = (x) => x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && x.en.trim() && x.hi.trim();
  const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

  function validate(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    Object.keys(c).forEach((k) => { if (!['keep', 'hire', 'share', 'upkeep', 'wage'].includes(k)) e.push('unknown key: ' + k); });
    if (!isBi(c.keep) || !isBi(c.hire)) e.push('keep and hire need en and hi');
    if (!int(c.share, 0, 12)) e.push('share: whole number 0–12');
    if (!int(c.upkeep, 1, 5)) e.push('upkeep: whole number 1–5');
    if (!int(c.wage, 1, 10)) e.push('wage: whole number 1–10');
    if (!e.length && !(c.wage * 1 < c.share + c.upkeep * 12 && c.wage * 12 > c.share + c.upkeep * 12)) e.push('numbers must make hiring cheaper for few months and keeping cheaper for many');
    return e;
  }

  function keys() { return { targets: ['slider:months', 'reset'], events: ['cheaper:hire', 'cheaper:keep', 'cheaper:same'] }; }

  const css = `
.yearcost > * { flex: 0 0 auto; }
.yearcost { display: flex; flex-direction: column; gap: 10px; padding: 12px; }
.yearcost p { margin: 0; }
.yearcost svg { width: 100%; max-width: 420px; height: auto; align-self: center; }
.yearcost input { width: 100%; min-height: 44px; accent-color: #E8702A; }
.yearcost-when { font-weight: 800; font-size: 17px; text-align: center; }
.yearcost-note { padding: 10px 12px; border-radius: 12px; background: #E3EEF9; color: #1C1B1A; font-weight: 700; }
.yearcost button { min-height: 44px; border-radius: 12px; border: 2px solid #E7E1D6; background: #FFFDF9; color: #1C1B1A; font-weight: 700; cursor: pointer; }
.yearcost-small { font-size: 13px; }
`;

  function mount(root, c, api) {
    const t = (en, hi) => api.t({ en, hi });
    let m = 1;
    const costs = () => ({ keep: c.share + c.upkeep * 12, hire: c.wage * m });
    function svg() {
      const { keep, hire } = costs(), max = Math.max(keep, c.wage * 12), step = 170 / max;
      const stack = (x, n, col, fill, label) => `${Array.from({ length: n }, (_, k) => `<ellipse cx="${x}" cy="${(214 - k * step).toFixed(1)}" rx="34" ry="6" fill="${fill}" stroke="${col}" stroke-width="1.5"/>`).join('')}
        <text x="${x}" y="${(200 - n * step).toFixed(1)}" text-anchor="middle" font-size="16" font-weight="800" fill="#1C1B1A">${n}</text>
        <foreignObject x="${x - 80}" y="224" width="160" height="40"><div xmlns="http://www.w3.org/1999/xhtml" style="font:700 13px/1.25 sans-serif;text-align:center;color:#1C1B1A">${esc(label)}</div></foreignObject>`;
      const months = Array.from({ length: 12 }, (_, k) => `<rect x="${30 + k * 25}" y="270" width="22" height="18" rx="4" fill="${k < m ? '#0F766E' : '#E7E1D6'}"/>`).join('');
      return `<svg viewBox="0 0 360 294" role="img" aria-label="${esc(t(`Coins: keeping ${keep}, hiring ${hire}`, `सिक्के: रखना ${keep}, मज़दूरी ${hire}`))}">${stack(100, keep, '#C2410C', '#FBF1D3', api.t(c.keep))}${stack(260, hire, '#0F766E', '#E4F3EA', api.t(c.hire))}${months}</svg>`;
    }
    const cheaper = () => { const { keep, hire } = costs(); return hire < keep ? 'hire' : keep < hire ? 'keep' : 'same'; };
    function draw(focus) {
      const w = cheaper();
      const note = w === 'hire' ? t('Hiring costs less this year.', 'इस साल मज़दूर लेना सस्ता है।') : w === 'keep' ? t('Keeping a worker all year costs less.', 'साल भर रखना सस्ता है।') : t('Both cost the same.', 'दोनों बराबर।');
      root.innerHTML = `<div class="yearcost"><p class="yearcost-when">${esc(t('Months with work', 'काम वाले महीने'))}: ${m}</p>${svg()}
        <input type="range" data-key="slider:months" min="1" max="12" step="1" value="${m}" aria-label="${esc(t('Months with work', 'काम वाले महीने'))}">
        <p class="yearcost-note" aria-live="polite">${esc(note)}</p>
        <button type="button" data-key="reset">${esc(t('Start again', 'फिर से शुरू करो'))}</button>
        <p class="yearcost-small">${esc(t(`Made-up model coins. Keeping: ${c.share} for the price each year plus ${c.upkeep} a month for food, all 12 months. Hiring: ${c.wage} for each month of work.`, `मनगढ़ंत मॉडल सिक्के। रखना: हर साल दाम के ${c.share} और पूरे 12 महीने खाने के ${c.upkeep} हर महीना। मज़दूरी: काम वाले हर महीने ${c.wage}।`))}</p></div>`;
      if (focus) { const el = root.querySelector(`[data-key="${focus}"]`); if (el) el.focus(); }
    }
    function onInput(ev) {
      if (ev.target.getAttribute('data-key') !== 'slider:months') return;
      if (!api.allowed('slider:months')) { ev.target.value = m; api.nudge('slider:months'); return; }
      m = +ev.target.value;
      draw('slider:months');
      api.record(`compared costs at ${m} months of work`);
      api.emit('cheaper:' + cheaper());
    }
    function onClick(ev) {
      const b = ev.target.closest('button[data-key="reset"]');
      if (!b || !root.contains(b)) return;
      if (!api.allowed('reset')) { api.nudge('reset'); return; }
      m = 1; draw('reset');
    }
    root.addEventListener('input', onInput);
    root.addEventListener('click', onClick);
    draw();
    return { destroy() { root.removeEventListener('input', onInput); root.removeEventListener('click', onClick); root.innerHTML = ''; } };
  }

  const demo = { keep: t2('Keep a worker all year', 'साल भर मज़दूर रखो'), hire: t2('Hire for the work', 'काम पर मज़दूर लो'), share: 6, upkeep: 2, wage: 4 };

  NCA_T.register({
    id: 'yearcost', css, validate, keys, mount, demo,
    meta: {
      id: 'yearcost', colour: '#0F766E', tier: 'medium', name: t2('A year’s cost of labour', 'साल भर की मज़दूरी का ख़र्च'),
      about: t2('Slide the months of work and compare keeping a worker all year with hiring one.', 'काम के महीने खिसकाओ और साल भर रखने और मज़दूरी पर लेने की तुलना करो।'),
      subjects: 'history, economics',
      config: '{ keep, hire, share: 0–12, upkeep: 1–5, wage: 1–10 }',
      targets: ['slider:months', 'reset'], events: ['cheaper:hire', 'cheaper:keep', 'cheaper:same'],
      notes: 'Model coins, stated on screen.',
    },
  });
})();
