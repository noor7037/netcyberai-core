// Template: Rock paint bench. Make paint the way the book describes for the rock painters: take a coloured rock, grind it
// to powder, add water, add something sticky, then brush it on a rock with plant fibre. The colour comes only from the
// rock, from the table below. Config: { rocks: [1-3 of 'haematite'|'chalcedony'|'limestone'] }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const ROCK = {
    haematite: { name: t2('Haematite (geru)', 'हेमेटाइट (गेरू)'), colour: 'red', hex: '#B42318', note: t2('Haematite, called geru in India, gave red.', 'हेमेटाइट, जिसे भारत में गेरू कहते हैं, से लाल रंग मिला।') },
    chalcedony: { name: t2('Green chalcedony', 'हरा कैल्सेडनी'), colour: 'green', hex: '#0F766E', note: t2('A green kind of the stone chalcedony gave green.', 'कैल्सेडनी पत्थर की हरी क़िस्म से हरा रंग मिला।') },
    limestone: { name: t2('Limestone', 'चूना पत्थर'), colour: 'white', hex: '#FFFDF9', note: t2('White might have been made from limestone. This is a likely idea, not a sure fact.', 'सफ़ेद रंग शायद चूना पत्थर से बना था। यह एक अनुमान है, पक्की बात नहीं।') },
  };
  const BINDER = { fat: t2('Animal fat', 'जानवर की चर्बी'), gum: t2('Gum', 'गोंद'), resin: t2('Tree resin', 'पेड़ की राल') };
  function validate(c) {
    if (!c || !Array.isArray(c.rocks) || !c.rocks.length || c.rocks.length > 3) return ['rocks: 1 to 3 ids'];
    const e = [];
    Object.keys(c).forEach((k) => { if (k !== 'rocks') e.push('unknown key: ' + k); });
    c.rocks.forEach((r) => { if (!ROCK[r]) e.push(`rocks: "${r}" is not one of ${Object.keys(ROCK).join(', ')}`); });
    if (new Set(c.rocks).size !== c.rocks.length) e.push('rocks: each once');
    return e;
  }
  function keys(c) {
    const r = (c && c.rocks) || [];
    return { targets: ['rock:*', ...r.map((x) => 'rock:' + x), 'grind', 'water', 'binder:*', ...Object.keys(BINDER).map((b) => 'binder:' + b), 'paint', 'reset'], events: [...r.map((x) => 'picked:' + x), 'ground', 'powder', 'watered', 'bound', 'too-soon', 'painted', ...r.map((x) => 'painted:' + ROCK[x].colour), 'painted:all', 'reset'] };
  }
  const css = `
.pgm { display: flex; flex-direction: column; gap: 10px; padding: 10px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.pgm > * { flex: 0 0 auto; }
.pgm svg { display: block; width: 100%; max-width: 520px; margin: 0 auto; border-radius: 18px; }
.pgm-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.pgm button { min-height: 44px; padding: 6px 14px; border-radius: 14px; border: 2px solid var(--line); background: var(--surface); color: var(--ink); font: inherit; font-weight: 700; cursor: pointer; }
.pgm button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.pgm-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.pgm-note.ok { background: #E4F3EA; color: #1C1B1A; } .pgm-note.no { background: #FBE6E3; color: #1C1B1A; }`;

  function mount(root, c, api) {
    const T = (x) => esc(api.t(x)), t = (en, hi) => T({ en, hi });
    const fresh = () => ({ rock: null, grind: 0, water: false, binder: null, done: [], note: '', cls: '' });
    let S = fresh();
    const btn = (key, html, on) => `<button type="button" data-key="${esc(key)}"${on == null ? '' : ` aria-pressed="${on}"`}>${html}</button>`;
    function bowl() {
      const R = ROCK[S.rock];
      if (!R) return '';
      const f = R.hex;
      if (S.grind < 3) return [0, 1, 2, 3, 4].slice(0, 2 + S.grind).map((i) => `<circle cx="${50 + i * 17}" cy="${132 - (i % 2) * 8}" r="${18 - S.grind * 4}" fill="${f}" stroke="#1C1B1A"/>`).join('');
      if (!S.water) return `<path d="M48 144Q84 96 122 144Z" fill="${f}" stroke="#1C1B1A"/>`;
      return `<path d="M40 128H130Q122 ${S.binder ? 150 : 146} 85 152Q48 150 40 128Z" fill="${f}" stroke="#1C1B1A" opacity="${S.binder ? 1 : 0.6}"/>`;
    }
    function draw() {
      const marks = S.done.map((r, i) => `<path d="M${190 + i * 52} 60q22 14 0 34t0 34" fill="none" stroke="${ROCK[r].hex}" stroke-width="12" stroke-linecap="round"/>`).join('');
      root.innerHTML = `<div class="pgm">
        <svg viewBox="0 0 360 180" role="img" aria-label="${t('A stone bowl and a rock wall', 'पत्थर का कटोरा और चट्टान की दीवार')}"><rect width="360" height="180" fill="#EDE3D3"/><rect x="170" y="20" width="175" height="140" rx="26" fill="#B7A793"/>${marks}<path d="M24 116H146Q140 164 85 164Q30 164 24 116Z" fill="#8A7A68"/><ellipse cx="85" cy="116" rx="61" ry="10" fill="#6F6152"/>${bowl()}</svg>
        <div class="pgm-row">${c.rocks.map((r) => btn('rock:' + r, T(ROCK[r].name), S.rock === r)).join('')}</div>
        <div class="pgm-row">${btn('grind', t('Grind', 'पीसो') + ' (' + S.grind + '/3)')}${btn('water', t('Add water', 'पानी डालो'), S.water)}</div>
        <div class="pgm-row">${Object.keys(BINDER).map((b) => btn('binder:' + b, T(BINDER[b]), S.binder === b)).join('')}</div>
        <div class="pgm-row">${btn('paint', t('Brush it on (plant fibre)', 'रेशे के ब्रश से लगाओ'))}${btn('reset', t('Start again', 'फिर से शुरू'))}</div>
        <p class="pgm-note ${S.cls}" aria-live="polite">${S.note || t('Pick a rock to make paint from.', 'पेंट बनाने के लिए एक पत्थर चुनो।')}</p></div>`;
    }
    const say = (en, hi, cls) => { S.note = t(en, hi); S.cls = cls || ''; };
    function act(k) {
      const [a, v] = k.split(':'), out = [];
      const soon = (en, hi) => { say(en, hi, 'no'); out.push('too-soon'); };
      if (a === 'reset') { S = fresh(); out.push('reset'); }
      else if (a === 'rock') { S.rock = v; S.grind = 0; S.water = false; S.binder = null; say('A lump of rock cannot be brushed on. Grind it first.', 'पत्थर का टुकड़ा ब्रश से नहीं लग सकता। पहले इसे पीसो।'); out.push('picked:' + v); }
      else if (!S.rock) soon('Pick a rock first.', 'पहले एक पत्थर चुनो।');
      else if (a === 'grind') {
        if (S.grind >= 3) return;
        S.grind++; out.push('ground');
        if (S.grind === 3) { say('It is a fine powder now. Next, water.', 'अब यह बारीक पाउडर है। अब पानी।', 'ok'); out.push('powder'); } else say('Keep grinding.', 'और पीसो।');
      } else if (a === 'water') {
        if (S.grind < 3) soon('Grind it to powder first.', 'पहले पीसकर पाउडर बनाओ।');
        else { S.water = true; say('Powder and water are mixed. The painters may also have added something sticky.', 'पाउडर और पानी मिल गए। चित्रकारों ने शायद कोई चिपचिपी चीज़ भी मिलाई।', 'ok'); out.push('watered'); }
      } else if (a === 'binder') {
        if (!S.water) soon('Add water to the powder first.', 'पहले पाउडर में पानी डालो।');
        else { S.binder = v; S.note = T(BINDER[v]) + ' ' + t('is a binder: it is thick or sticky. Now brush it on.', 'बाइंडर है: यह गाढ़ा या चिपचिपा है। अब ब्रश से लगाओ।'); S.cls = 'ok'; out.push('bound'); }
      } else if (a === 'paint') {
        if (!S.binder) soon('The paint is not ready: grind, add water, then a sticky binder.', 'पेंट तैयार नहीं है: पीसो, पानी डालो, फिर चिपचिपा बाइंडर।');
        else {
          if (!S.done.includes(S.rock)) S.done.push(S.rock);
          S.note = T(ROCK[S.rock].note); S.cls = 'ok'; api.record(api.t(ROCK[S.rock].name) + ' → ' + api.t(BINDER[S.binder]));
          out.push('painted', 'painted:' + ROCK[S.rock].colour);
          if (S.done.length === c.rocks.length) { out.push('painted:all'); api.celebrate(); }
        }
      } else return;
      draw(); out.forEach((e) => api.emit(e));
      const f = [...root.querySelectorAll('button')].find((x) => x.dataset.key === k); if (f) f.focus({ preventScroll: true });
    }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b) return; const k = b.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; } act(k); };
    root.addEventListener('click', click); draw();
    return { destroy() { root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'pigment', css, validate, keys, mount,
    demo: { rocks: ['haematite', 'chalcedony', 'limestone'] },
    meta: {
      id: 'pigment', colour: '#C2410C', tier: 'mid', name: t2('Rock paint bench', 'चट्टानी पेंट बेंच'),
      about: t2('Grind a coloured rock, mix it with water and a sticky binder, and brush it on a rock wall.', 'रंगीन पत्थर पीसो, पानी और चिपचिपे बाइंडर में मिलाओ, और चट्टान पर ब्रश से लगाओ।'),
      subjects: 'fine art 11–12, history 6–12 (natural pigments, prehistoric painting)',
      config: "{ rocks: [1–3 of 'haematite'|'chalcedony'|'limestone'] }",
      targets: ['rock:<id>', 'grind', 'water', 'binder:fat|gum|resin', 'paint', 'reset'], events: ['picked:<id>', 'ground', 'powder', 'watered', 'bound', 'too-soon', 'painted', 'painted:<colour>', 'painted:all', 'reset'],
      notes: 'Colour comes only from the rock. White from limestone is shown as a likely idea, as the source states it.',
    },
  });
})();
