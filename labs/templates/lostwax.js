// Template: Cast it in metal. Each step needs the one before it: wax, clay, hole, heat, pour, cool, break.
// Config: { figure: 'bull'|'goat'|'girl' }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const isBi = (x) => x && typeof x.en === 'string' && x.en.trim() && typeof x.hi === 'string' && x.hi.trim();

  const FIG = {
    bull: 'M112 150q-6 -40 30 -44q30 -14 58 0l26 -26l20 10l-4 22l-20 8v72h-18l-6 -36h-44l-8 36h-18l-2 -40z',
    goat: 'M122 146q2 -30 40 -30h40l18 -34l22 8l-14 8l12 16l-22 6v72h-14l-6 -38h-36l-8 38h-14v-42z',
    girl: 'M180 62a15 15 0 1 1 -1 0zM170 92h22l6 50l18 16l-6 8l-20 -12l2 40l8 48h-12l-8 -44l-8 44h-12l6 -50v-48l-12 24l-10 -6l16 -40z',
  };
  const ORDER = ['wax', 'clay', 'hole', 'heat', 'pour', 'cool', 'break'];
  const NAME = { wax: t2('Model in wax', 'मोम से बनाओ'), clay: t2('Coat with clay', 'मिट्टी चढ़ाओ'), hole: t2('Make a small hole', 'छोटा छेद करो'), heat: t2('Heat it', 'गरम करो'), pour: t2('Pour molten metal', 'पिघली धातु डालो'), cool: t2('Let it cool', 'ठंडा होने दो'), break: t2('Break off the clay', 'मिट्टी तोड़ो') };
  const BAD = {
    wax: t2('There is already work on the bench.', 'बेंच पर पहले से काम है।'),
    clay: t2('There must be a wax model to coat, and it is coated once.', 'मिट्टी चढ़ाने के लिए मोम की आकृति चाहिए, और एक ही बार।'),
    hole: t2('The hole goes through a dried clay cover over wax.', 'छेद मोम पर चढ़े सूखे मिट्टी के खोल में होता है।'),
    heat: t2('Without a clay cover and a hole, heat only spoils the shape: the wax melts away or has no way out.', 'मिट्टी के खोल और छेद के बिना गरमी आकृति बिगाड़ती है: मोम बह जाता है या निकल नहीं पाता।'),
    pour: t2('The mould must be hollow first. Drain the wax before pouring.', 'साँचा पहले खोखला होना चाहिए। धातु से पहले मोम निकालो।'),
    cool: t2('There is no hot metal to cool.', 'ठंडी करने के लिए गरम धातु नहीं है।'),
    break: t2('Broken too soon: there is no solid metal inside yet, so the piece is lost.', 'बहुत जल्दी तोड़ दिया: अंदर अभी ठोस धातु नहीं, चीज़ गई।'),
  };
  const validate = (c) => (c && FIG[c.figure] && Object.keys(c).length === 1 ? [] : ['config: figure bull, goat or girl']);
  const keys = () => ({ targets: [...ORDER.map((s) => 'step:' + s), 'step:*', 'reset'], events: [...ORDER.map((s) => 'done:' + s), 'spoiled', 'statue', 'reset'] });
  function scene(c, api, T, t) {
    let n = 0, spoiled = false, note = '';
    return {
      html() {
        const d = FIG[c.figure], done = (s) => n > ORDER.indexOf(s);
        const mould = done('clay') && !done('break') ? `<path d="M84 62Q180 24 276 62L268 236Q180 256 92 236Z" fill="#B5651D" stroke="#5C5046" stroke-width="3"/><path d="${d}" fill="#EDE3D3" stroke="#EDE3D3" stroke-width="12" stroke-linejoin="round"/>` : '';
        let core = '';
        if (n > 0 && !done('heat')) core = `<path d="${d}" fill="#F2C14E" stroke="#8A6D1D" stroke-width="2"/>`;
        else if (done('pour') && !done('cool')) core = `<path class="lwx-hot" d="${d}" fill="#E8702A" stroke="#B42318" stroke-width="2"/>`;
        else if (done('cool')) core = `<path d="${d}" fill="#6E4B22" stroke="#3B2A12" stroke-width="2"/>`;
        const extra = (done('hole') && !done('break') ? '<circle cx="180" cy="238" r="7" fill="#1C1B1A"/>' : '')
          + (done('heat') && !done('pour') ? '<path class="lwx-drip" d="M180 246v14" stroke="#F2C14E" stroke-width="7" stroke-linecap="round"/><path d="M146 268q34 -16 68 0z" fill="#F2C14E"/><path class="lwx-hot" d="M96 270q8 -30 16 0q8 -26 16 0M232 270q8 -30 16 0q8 -26 16 0" fill="#E8702A"/>' : '')
          + (done('pour') && !done('cool') ? '<path d="M196 4h46l-12 30h-24z" fill="#5C5046"/><path class="lwx-drip" d="M208 32L184 60" stroke="#E8702A" stroke-width="6"/>' : '')
          + (done('break') ? '<path d="M56 262l22 -20l18 18zM264 262l16 -26l24 24zM110 266l14 -12l14 12z" fill="#B5651D"/>' : '')
          + (spoiled ? '<path d="M110 246q70 -34 140 0q-70 22 -140 0z" fill="#A08F7B"/>' : '');
        return `<svg viewBox="0 0 360 280" role="img" aria-label="${t('Cut-away view of the casting, a sketch', 'ढलाई का कटा हुआ दृश्य, एक स्केच')}"><rect width="360" height="280" fill="#EDE3D3"/>${spoiled ? '' : mould + core}${extra}</svg>
          <div class="lwx-row">${[3, 0, 6, 2, 5, 1, 4].map((i) => `<button type="button" data-key="step:${ORDER[i]}">${T(NAME[ORDER[i]])}</button>`).join('')}<button type="button" data-key="reset">${t('New wax', 'नया मोम')}</button></div>
          <p class="lwx-note" aria-live="polite">${note || t('Choose the first step.', 'पहला स्टेप चुनो।')}</p>`;
      },
      act(k) {
        if (k === 'reset') { n = 0; spoiled = false; note = ''; return ['reset']; }
        const s = k.slice(5), i = ORDER.indexOf(s); if (i < 0) return null;
        if (spoiled) { note = t('This piece is spoiled. Take new wax.', 'यह चीज़ बिगड़ गई। नया मोम लो।'); return []; }
        if (i !== n) {
          note = T(BAD[s]);
          if ((s === 'heat' && n > 0 && n < 3) || (s === 'break' && n >= 2 && n < 6)) { spoiled = true; return ['spoiled']; }
          return [];
        }
        n++; note = t('Done:', 'हो गया:') + ' ' + T(NAME[s]);
        if (n === ORDER.length) { note += ' · ' + t('A metal figure in the shape of the wax.', 'मोम के आकार की धातु की आकृति।'); api.record(api.t(NAME.break)); api.celebrate(); return ['done:' + s, 'statue']; }
        return ['done:' + s];
      },
    };
  }
  const css = `
.lwx { display: flex; flex-direction: column; gap: 10px; padding: 10px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.lwx > * { flex: 0 0 auto; }
.lwx svg { display: block; width: 100%; max-width: 420px; margin: 0 auto; border-radius: 16px; }
.lwx [data-key] { cursor: pointer; }
.lwx button { min-height: 44px; min-width: 44px; padding: 8px 12px; border-radius: 14px; border: 2px solid var(--line); background: var(--surface); color: var(--ink); font: inherit; font-weight: 700; cursor: pointer; }
.lwx-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.lwx-goal { margin: 0; font-weight: 800; }
.lwx-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.lwx-hot { animation: lwx-hot 1s ease-in-out infinite; } @keyframes lwx-hot { 50% { opacity: .65; } }
.lwx-drip { stroke-dasharray: 8 6; animation: lwx-drip .7s linear infinite; } @keyframes lwx-drip { to { stroke-dashoffset: -28; } }
@media (prefers-reduced-motion: reduce) { .lwx-hot, .lwx-drip { animation: none; } }`;
  function mount(root, c, api) {
    const T = (x) => esc(api.t(x)), t = (en, hi) => T({ en, hi });
    const view = scene(c, api, T, t);
    const draw = () => { root.innerHTML = `<div class="lwx">${view.html()}</div>`; };
    const press = (el) => {
      const k = el.getAttribute('data-key');
      if (!api.allowed(k)) { api.nudge(k); return; }
      const out = view.act(k);
      if (!out) return;
      draw(); out.forEach((e) => api.emit(e));
      const f = [...root.querySelectorAll('[data-key]')].find((x) => x.getAttribute('data-key') === k);
      if (f && f.focus) f.focus({ preventScroll: true });
    };
    const click = (ev) => { const b = ev.target.closest('[data-key]'); if (b && root.contains(b)) press(b); };
    const keydown = (ev) => { const b = ev.target.closest('g[data-key]'); if (b && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); press(b); } };
    root.addEventListener('click', click); root.addEventListener('keydown', keydown); draw();
    return { destroy() { root.removeEventListener('click', click); root.removeEventListener('keydown', keydown); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'lostwax', css, validate, keys, mount,
    demo: { figure: 'bull' },
    meta: {
      id: 'lostwax', colour: '#6E4B22', tier: 'mid', name: t2('Cast it in metal', 'धातु में ढालो'),
      about: t2('Do the steps of lost-wax casting on a cut-away mould; a step out of order spoils the piece.', 'कटे हुए साँचे पर लुप्त-मोम ढलाई के स्टेप करो; ग़लत क्रम से चीज़ बिगड़ जाती है।'),
      subjects: 'fine art 6–12, history (bronze casting), chemistry (melting and freezing)',
      config: "{ figure: 'bull'|'goat'|'girl' }",
      targets: ['step:wax', 'step:clay', 'step:hole', 'step:heat', 'step:pour', 'step:cool', 'step:break', 'reset'], events: ['done:<step>', 'spoiled', 'statue', 'reset'],
      notes: 'Each step needs the one before it: wax, clay, hole, heat, pour, cool, break.',
    },
  });
})();
