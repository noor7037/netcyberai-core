// Template: Paint a panel. The child sets the features of a rock painting and the bench says which period of Bhimbetka
// that description fits, and why not the other. The rules are the textbook's descriptions, fixed here:
//   Period I (Upper Palaeolithic): a huge animal drawn in lines with patterns; green or dark red; in green the people
//     dance, in red they hunt.
//   Period II (Mesolithic): smaller figures and many people and themes; hunting in groups leads, with dance and food
//     preparation too.
// Config: { goals: [1-3 of 'p1-hunt'|'p1-dance'|'p2-hunt'|'p2-food'] }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const SET = {
    size: { label: t2('Animal size', 'जानवर का साइज़'), v: { huge: t2('huge', 'विशाल'), small: t2('small', 'छोटा') } },
    draw: { label: t2('Drawing', 'बनावट'), v: { lines: t2('lines and patterns', 'लाइनें और पैटर्न'), solid: t2('filled solid', 'पूरा भरा') } },
    colour: { label: t2('Colour', 'रंग'), v: { green: t2('green', 'हरा'), red: t2('dark red', 'गहरा लाल'), white: t2('white', 'सफ़ेद') } },
    people: { label: t2('People are', 'लोग क्या कर रहे हैं'), v: { hunt: t2('hunting', 'शिकार'), dance: t2('dancing', 'डांस'), food: t2('making food', 'खाना बनाना') } },
    crowd: { label: t2('How many', 'कितने लोग'), v: { few: t2('one or two', 'एक-दो'), many: t2('a group', 'टोली') } },
  };
  const GOALS = {
    'p1-hunt': t2('Paint a Period I panel with hunters', 'शिकारियों वाला काल I का पैनल बनाओ'),
    'p1-dance': t2('Paint a Period I panel with dancers', 'डांसरों वाला काल I का पैनल बनाओ'),
    'p2-hunt': t2('Paint a Period II group hunt', 'काल II का टोली-शिकार बनाओ'),
    'p2-food': t2('Paint a Period II food scene', 'काल II का खाना बनाने वाला सीन बनाओ'),
  };
  function judge(s) {
    const p1 = [], p2 = [];
    if (s.size !== 'huge') p1.push(t2('Period I animals are huge.', 'काल I के जानवर विशाल होते हैं।'));
    if (s.draw !== 'lines') p1.push(t2('Period I figures are line drawings, mostly with patterns inside.', 'काल I की आकृतियाँ रेखा-चित्र हैं, ज़्यादातर अंदर पैटर्न वाली।'));
    if (s.colour === 'white') p1.push(t2('Period I uses green and dark red.', 'काल I में हरा और गहरा लाल है।'));
    else if (s.people === 'food') p1.push(t2('Period I people are dancers (green) or hunters (red).', 'काल I के लोग डांसर (हरे) या शिकारी (लाल) हैं।'));
    else if ((s.colour === 'green') !== (s.people === 'dance')) p1.push(t2('In Period I green shows dancers and red shows hunters.', 'काल I में हरे से डांसर और लाल से शिकारी बने हैं।'));
    if (s.size !== 'small') p2.push(t2('Period II paintings are smaller.', 'काल II के चित्र छोटे हैं।'));
    if (s.crowd !== 'many') p2.push(t2('Period II scenes are full of people and groups.', 'काल II के सीन लोगों और टोलियों से भरे हैं।'));
    return { period: !p1.length ? 'p1' : !p2.length ? 'p2' : 'none', p1, p2 };
  }
  const meets = (g, s, j) => j.period === g.slice(0, 2) && s.people === g.slice(3);
  function validate(c) {
    if (!c || !Array.isArray(c.goals) || !c.goals.length || c.goals.length > 3) return ['goals: 1 to 3'];
    const e = [];
    Object.keys(c).forEach((k) => { if (k !== 'goals') e.push('unknown key: ' + k); });
    c.goals.forEach((g) => { if (!GOALS[g]) e.push(`goal "${g}" is not one of ${Object.keys(GOALS).join(', ')}`); });
    return e;
  }
  function keys(c) {
    const set = Object.entries(SET).flatMap(([k, d]) => Object.keys(d.v).map((v) => `set:${k}:${v}`));
    return { targets: [...set, 'set:*', 'check'], events: ['changed', 'fits:p1', 'fits:p2', 'fits:none', ...((c && c.goals) || []).map((g) => 'goal:' + g), 'all-goals'] };
  }
  const css = `
.rkp { display: flex; flex-direction: column; gap: 8px; padding: 10px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.rkp > * { flex: 0 0 auto; }
.rkp svg { display: block; width: 100%; max-width: 420px; margin: 0 auto; border-radius: 16px; }
.rkp-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.rkp-row b { min-width: 100%; font-size: 14px; }
.rkp button { min-height: 44px; min-width: 44px; padding: 6px 12px; border-radius: 14px; border: 2px solid var(--line); background: var(--surface); color: var(--ink); font: inherit; font-weight: 700; cursor: pointer; }
.rkp button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.rkp-goal { margin: 0; font-weight: 800; }
.rkp-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.rkp-note.ok { background: #E4F3EA; color: #1C1B1A; } .rkp-note.no { background: #FBE6E3; color: #1C1B1A; }`;
  const HEX = { green: '#0F766E', red: '#8C1B12', white: '#FFFDF9' };
  const POSE = { hunt: 'M0 -40V-18M0 -18L-10 0M0 -18L10 0M0 -34L14 -40M-6 -48L30 -28', dance: 'M0 -40V-18M0 -18L-10 0M0 -18L10 0M-18 -24L0 -34L18 -24', food: 'M0 -34L-4 -14M-4 -14L12 -8L4 0M-4 -14L-14 0M0 -28L18 -12M10 -6H30' };
  function art(s) {
    const c = HEX[s.colour], k = s.size === 'huge' ? 1.35 : 0.55;
    const body = 'M-70 -30C-62 -76 -6 -92 34 -74L60 -84L82 -66L74 -48L52 -44L48 0L38 0L32 -34L-34 -30L-46 0L-56 0L-54 -28L-70 -10Z';
    const fill = s.draw === 'solid' ? `fill="${c}"` : 'fill="none"';
    const lines = s.draw === 'lines' ? '<path d="M-52 -34L-30 -70M-30 -34L-6 -76M-8 -36L16 -72M14 -38L34 -68"/>' : '';
    const beast = `<g transform="translate(${s.size === 'huge' ? 120 : 70} 178) scale(${k})" ${fill} stroke="${c}" stroke-width="${4 / k + 1}" stroke-linejoin="round"><path d="${body}"/>${lines}</g>`;
    const xs = s.crowd === 'few' ? [300] : [222, 258, 294, 330];
    const who = xs.map((x, i) => `<g transform="translate(${x} ${i % 2 ? 196 : 178})" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"><circle cy="-47" r="6" fill="${c}" stroke="none"/><path d="${POSE[s.people]}"/></g>`).join('');
    return beast + who;
  }
  function mount(root, c, api) {
    const T = (x) => esc(api.t(x)), t = (en, hi) => T({ en, hi });
    const s = { size: 'small', draw: 'solid', colour: 'white', people: 'food', crowd: 'few' };
    const done = new Set();
    let note = '', cls = '';
    const goal = () => c.goals.find((g) => !done.has(g));
    function draw() {
      const g = goal();
      root.innerHTML = `<div class="rkp">
        <p class="rkp-goal">${g ? t('Task:', 'काम:') + ' ' + T(GOALS[g]) : t('All tasks done. Try any mix.', 'सारे काम हो गए। कोई भी मेल आज़माओ।')}</p>
        <svg viewBox="0 0 360 210" role="img" aria-label="${t('Your rock panel, a schematic sketch', 'तुम्हारा चट्टान पैनल, एक स्केच')}"><rect width="360" height="210" fill="#C9B9A4"/>${art(s)}</svg>
        ${Object.entries(SET).map(([k, d]) => `<div class="rkp-row" role="group" aria-label="${T(d.label)}"><b>${T(d.label)}</b>${Object.entries(d.v).map(([v, l]) => `<button type="button" data-key="set:${k}:${v}" aria-pressed="${s[k] === v}">${T(l)}</button>`).join('')}</div>`).join('')}
        <div class="rkp-row"><button type="button" data-key="check">${t('Which period does this fit?', 'यह किस काल से मिलता है?')}</button></div>
        <p class="rkp-note ${cls}" aria-live="polite">${note || t('Change the features, then check.', 'ख़ासियतें बदलो, फिर जाँचो।')}</p></div>`;
    }
    function act(k) {
      const out = [];
      if (k === 'check') {
        const j = judge(s), g = goal();
        const name = j.period === 'p1' ? t('This fits Period I, Upper Palaeolithic.', 'यह काल I, उच्च पुरापाषाण से मिलता है।') : j.period === 'p2' ? t('This fits Period II, Mesolithic.', 'यह काल II, मध्यपाषाण से मिलता है।') : t('This fits neither description.', 'यह दोनों में से किसी से नहीं मिलता।');
        // say what to change: the rules of the period the task asks for
        const want = g ? g.slice(0, 2) : (j.p1.length <= j.p2.length ? 'p1' : 'p2');
        const why = j.period === want ? '' : (j[want] || []).map(T).join(' ');
        out.push('fits:' + j.period);
        if (g && meets(g, s, j)) { done.add(g); out.push('goal:' + g); cls = 'ok'; note = name + ' ' + t('Task done.', 'काम पूरा।'); api.record(api.t(GOALS[g]) + ' ✓'); if (done.size === c.goals.length) { out.push('all-goals'); api.celebrate(); } }
        else { cls = 'no'; note = name + ' ' + (why || (g ? t('Look at what the people should be doing.', 'देखो लोगों को क्या करना चाहिए।') : '')); }
      } else {
        const [, key, v] = k.split(':');
        if (!SET[key] || !SET[key].v[v]) return;
        s[key] = v; note = ''; cls = ''; out.push('changed');
      }
      draw(); out.forEach((e) => api.emit(e));
      const f = [...root.querySelectorAll('button')].find((x) => x.dataset.key === k); if (f) f.focus({ preventScroll: true });
    }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b) return; const k = b.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; } act(k); };
    root.addEventListener('click', click); draw();
    return { destroy() { root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'rockpanel', css, validate, keys, mount,
    demo: { goals: ['p1-hunt', 'p2-hunt'] },
    meta: {
      id: 'rockpanel', colour: '#8C1B12', tier: 'mid', name: t2('Paint a rock panel', 'चट्टान पैनल बनाओ'),
      about: t2('Set size, drawing, colour and activity, and see which Bhimbetka period the panel fits.', 'साइज़, बनावट, रंग और काम तय करो और देखो पैनल भीमबेटका के किस काल से मिलता है।'),
      subjects: 'fine art 11, history 6–11 (rock art of Bhimbetka)',
      config: "{ goals: [1–3 of 'p1-hunt'|'p1-dance'|'p2-hunt'|'p2-food'] }",
      targets: ['set:size:huge|small', 'set:draw:lines|solid', 'set:colour:green|red|white', 'set:people:hunt|dance|food', 'set:crowd:few|many', 'check'], events: ['changed', 'fits:p1', 'fits:p2', 'fits:none', 'goal:<id>', 'all-goals'],
      notes: 'The period rules are the NCERT descriptions for Periods I and II and live in the template.',
    },
  });
})();
