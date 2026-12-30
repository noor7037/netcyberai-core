// Template: Centre-of-mass bench. Two masses sit on a light rod; the child slides them and slides the pivot, and the bench
// works out the moments m₁(x₁ − p) and m₂(x₂ − p) and the centre of mass x = (m₁x₁ + m₂x₂)/(m₁ + m₂). The rod tips the way
// the net moment says and lies level only when the pivot is at the centre of mass, so nothing is drawn that the sums do not give.
// Config: { m1, m2 (kg), x1, x2 (m along a 2 m rod), p0 (starting pivot, m) }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const num = (x, d) => (Math.round(x * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d);
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = [];
    Object.keys(c).forEach((k) => { if (!['m1', 'm2', 'x1', 'x2', 'p0'].includes(k)) e.push('unknown key: ' + k); });
    [['m1', 0.1, 50], ['m2', 0.1, 50], ['x1', 0, 2], ['x2', 0, 2], ['p0', 0, 2]].forEach(([k, lo, hi]) => {
      if (!(typeof c[k] === 'number' && c[k] >= lo && c[k] <= hi)) e.push(`${k} must be a number from ${lo} to ${hi}`);
    });
    if (c.x1 === c.x2) e.push('x1 and x2 must differ');
    return e;
  }
  const keys = () => ({ targets: ['slider:pivot', 'slider:x1', 'slider:x2', 'level', 'reset'], events: ['moved:pivot', 'moved:x1', 'moved:x2', 'balanced', 'level', 'reset'] });
  const css = `
.cmb { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); max-width: 620px; margin: 0 auto; } .cmb > * { flex: 0 0 auto; }
.cmb svg { width: 100%; display: block; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; }
.cmb-row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.cmb-row label { font-weight: 700; min-width: 92px; }
.cmb-row input[type=range] { flex: 1 1 150px; min-height: 44px; }
.cmb button { min-height: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 16px; font: inherit; font-weight: 700; cursor: pointer; }
.cmb button[data-key="level"] { background: #0F766E; border-color: #0F766E; color: #fff; }
.cmb-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.cmb-read { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 10px; font-weight: 700; }
.cmb-read span { background: #EFE9FB; border-radius: 10px; padding: 6px 8px; }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi }));
    const S = { x1: c.x1, x2: c.x2, p: c.p0 };
    let dead = false;
    const com = () => (c.m1 * S.x1 + c.m2 * S.x2) / (c.m1 + c.m2);
    const net = () => c.m1 * (S.x1 - S.p) + c.m2 * (S.x2 - S.p);
    root.innerHTML = `<div class="cmb"><svg viewBox="0 0 360 220" role="img" aria-label="${t('Two masses on a rod resting on a pivot', 'धुरी पर टिकी छड़ पर दो द्रव्यमान')}"></svg>
      <div class="cmb-row"><label for="cmb-p">${t('Pivot p', 'धुरी p')}</label><input id="cmb-p" type="range" min="0" max="200" step="1" value="${Math.round(c.p0 * 100)}" data-key="slider:pivot"></div>
      <div class="cmb-row"><label for="cmb-x1">${t('Left mass', 'बायाँ द्रव्यमान')}</label><input id="cmb-x1" type="range" min="0" max="200" step="1" value="${Math.round(c.x1 * 100)}" data-key="slider:x1"></div>
      <div class="cmb-row"><label for="cmb-x2">${t('Right mass', 'दायाँ द्रव्यमान')}</label><input id="cmb-x2" type="range" min="0" max="200" step="1" value="${Math.round(c.x2 * 100)}" data-key="slider:x2"></div>
      <div class="cmb-row"><button type="button" data-key="level">${t('Put the pivot at the centre of mass', 'धुरी द्रव्यमान केंद्र पर रखो')}</button><button type="button" data-key="reset">${t('Reset', 'रीसेट')}</button></div>
      <div class="cmb-read" aria-live="polite"></div><p class="cmb-note" aria-live="polite"></p></div>`;
    const svg = root.querySelector('svg'), read = root.querySelector('.cmb-read'), note = root.querySelector('.cmb-note');
    const X = (m) => 20 + m * 160; // 0..2 m across 320 units
    const draw = () => {
      const n = net(), tilt = Math.max(-1, Math.min(1, n / 6)) * 7; // degrees, capped
      const px = X(S.p), py = 140;
      let g = `<path d="M${px - 14} ${py + 26}h28l-14 -26z" fill="#1C1B1A"/>`;
      g += `<g transform="rotate(${tilt.toFixed(2)} ${px} ${py})"><rect x="${X(0)}" y="${py - 5}" width="320" height="10" rx="5" fill="#FBF1D3" stroke="#C2410C" stroke-width="2"/>`;
      g += `<circle cx="${X(S.x1)}" cy="${py - 16}" r="${8 + c.m1 * 0.5}" fill="#C2410C"/><circle cx="${X(S.x2)}" cy="${py - 16}" r="${8 + c.m2 * 0.5}" fill="#0369A1"/>`;
      g += `<circle cx="${X(com())}" cy="${py}" r="5" fill="#0F766E"/></g>`;
      g += `<text x="${X(com())}" y="${py + 52}" text-anchor="middle" font-size="12" font-weight="700" fill="#0F766E">${esc(api.t(t2('centre of mass', 'द्रव्यमान केंद्र')))}</text>`;
      g += `<text x="14" y="20" font-size="12" font-weight="700" fill="#6D28D9">${esc(api.t(t2('Balance the rod: moments on the two sides must match', 'छड़ संतुलित करो: दोनों तरफ़ के आघूर्ण बराबर हों')))}</text>`;
      g += `<text x="14" y="206" font-size="12" font-weight="700" fill="#1C1B1A">m₁ = ${num(c.m1, 1)} kg, m₂ = ${num(c.m2, 1)} kg</text>`;
      svg.innerHTML = g;
    };
    const panel = () => {
      read.innerHTML = `<span>m₁(x₁ − p) = ${num(c.m1 * (S.x1 - S.p), 2)}</span><span>m₂(x₂ − p) = ${num(c.m2 * (S.x2 - S.p), 2)}</span><span>x = ${num(com(), 2)} m</span><span>p = ${num(S.p, 2)} m</span>`;
      if (Math.abs(net()) < 0.02) { note.innerHTML = t('Level: the pivot is at the centre of mass, so the two moments match.', 'सीधा: धुरी द्रव्यमान केंद्र पर है, इसलिए दोनों आघूर्ण बराबर हैं।'); api.emit('balanced'); }
      else note.innerHTML = net() > 0 ? t('It tips to the right: the right-hand moment is larger.', 'यह दाईं तरफ़ झुकता है: दाईं तरफ़ का आघूर्ण बड़ा है।') : t('It tips to the left: the left-hand moment is larger.', 'यह बाईं तरफ़ झुकता है: बाईं तरफ़ का आघूर्ण बड़ा है।');
    };
    const onInput = (ev) => {
      const el = ev.target.closest('input[data-key]'); if (!el || dead) return;
      const k = el.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; }
      const v = +el.value / 100;
      if (k === 'slider:pivot') { S.p = v; api.emit('moved:pivot'); }
      else if (k === 'slider:x1') { S.x1 = v; api.emit('moved:x1'); }
      else { S.x2 = v; api.emit('moved:x2'); }
      draw(); panel();
    };
    const onClick = (ev) => {
      const b = ev.target.closest('button[data-key]'); if (!b || dead) return;
      const k = b.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; }
      if (k === 'level') { S.p = Math.round(com() * 100) / 100; root.querySelector('#cmb-p').value = Math.round(S.p * 100); draw(); panel(); api.emit('level'); return; }
      S.x1 = c.x1; S.x2 = c.x2; S.p = c.p0; root.querySelector('#cmb-x1').value = Math.round(c.x1 * 100); root.querySelector('#cmb-x2').value = Math.round(c.x2 * 100); root.querySelector('#cmb-p').value = Math.round(c.p0 * 100); draw(); panel(); api.emit('reset');
    };
    root.addEventListener('input', onInput); root.addEventListener('click', onClick);
    draw(); panel();
    note.innerHTML = t('Slide the pivot until the rod lies level, then read where it had to be.', 'धुरी को तब तक सरकाओ जब तक छड़ सीधी न हो जाए, फिर देखो वह कहाँ रखनी पड़ी।');
    return { destroy() { dead = true; root.removeEventListener('input', onInput); root.removeEventListener('click', onClick); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'combench', css, validate, keys, mount,
    demo: { m1: 1, m2: 3, x1: 0.2, x2: 1.6, p0: 0.5 },
    meta: {
      id: 'combench', colour: '#0369A1', tier: 'easy', name: t2('Centre-of-mass bench', 'द्रव्यमान केंद्र बेंच'),
      about: t2('Slide two masses on a rod and slide the pivot until the rod lies level; the bench works out the moments and the centre of mass.', 'छड़ पर दो द्रव्यमान सरकाओ और धुरी को तब तक सरकाओ जब तक छड़ सीधी हो जाए; बेंच आघूर्ण और द्रव्यमान केंद्र निकालती है।'),
      subjects: 'physics 11 (centre of mass, principle of moments), physics 9 (turning effect)',
      config: '{ m1, m2, x1, x2, p0 }', targets: ['slider:pivot', 'slider:x1', 'slider:x2', 'level', 'reset'], events: ['moved:pivot', 'moved:x1', 'moved:x2', 'balanced', 'level', 'reset'],
      notes: 'The rod itself is taken as light. The tip is drawn from the net moment m₁(x₁ − p) + m₂(x₂ − p), capped at a small angle, so the picture and the numbers always agree.',
    },
  });
})();
