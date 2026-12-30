// Template: Proportion bench. An animal is drawn from a body, a head and legs whose sizes the child sets. The rule:
// proportion is the size of a part compared with the body (head ÷ body, legs ÷ body). The drawing is in proportion when
// both equal those of the model animal (1.00), at any overall size. Config: { start: { body, head, legs } } in percent,
// each 50-200 in steps of 25.
(function () {
  const { esc } = window.NCA_LIB;
  const PARTS = { body: { en: 'Body', hi: 'शरीर' }, head: { en: 'Head', hi: 'सिर' }, legs: { en: 'Legs', hi: 'टाँगें' } };
  const okv = (v) => Number.isInteger(v) && v >= 50 && v <= 200 && v % 25 === 0;
  function validate(c) {
    if (!c || !c.start) return ['config needs start'];
    const e = [];
    Object.keys(c).forEach((k) => { if (k !== 'start') e.push('unknown key: ' + k); });
    Object.keys(PARTS).forEach((p) => { if (!okv(c.start[p])) e.push(`start.${p}: 50 to 200 in steps of 25`); });
    if (!e.length && c.start.head === c.start.body && c.start.legs === c.start.body) e.push('start: must begin out of proportion');
    return e;
  }
  function keys() {
    return { targets: [...Object.keys(PARTS).flatMap((p) => ['up:' + p, 'down:' + p]), 'up:*', 'down:*'], events: ['changed', 'in-proportion', 'huge-in-proportion'] };
  }
  const css = `
.prp { display: flex; flex-direction: column; gap: 10px; padding: 10px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.prp > * { flex: 0 0 auto; }
.prp svg { display: block; width: 100%; max-width: 460px; margin: 0 auto; border-radius: 16px; }
.prp-row { display: grid; grid-template-columns: 1fr auto auto auto; gap: 8px; align-items: center; font-weight: 700; }
.prp button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 2px solid var(--line); background: var(--surface); color: var(--ink); font: inherit; font-weight: 800; cursor: pointer; }
.prp-ratio { display: flex; flex-wrap: wrap; gap: 8px; font-weight: 800; }
.prp-ratio span { padding: 6px 10px; border-radius: 10px; background: #FBE6E3; color: #1C1B1A; }
.prp-ratio span.ok { background: #E4F3EA; }
.prp-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }`;
  function mount(root, c, api) {
    const T = (x) => esc(api.t(x)), t = (en, hi) => T({ en, hi });
    const s = { ...c.start };
    const good = () => s.head === s.body && s.legs === s.body;
    // every size is in "percent of the model", drawn at 0.6 px per percent so that 200% still fits
    function animal(x, y, b, h, l, colour) {
      const B = b * 0.0062, H = h * 0.0062, L = l * 0.0062;
      const top = y - 46 * L;
      return `<g fill="${colour}" stroke="${colour}" stroke-linecap="round">
        <path d="${[-34, -22, 22, 34].map((d) => `M${x + d * B} ${top - 8 * B}L${x + d * B} ${y}`).join('')}" stroke-width="${3 + 4 * B}" fill="none"/>
        <ellipse cx="${x}" cy="${top - 24 * B}" rx="${50 * B}" ry="${27 * B}"/>
        <g transform="translate(${x + 44 * B} ${top - 34 * B}) scale(${H})"><path d="M-6 6Q4 -30 28 -32L50 -16L44 -2L20 2L10 14Z"/><path d="M22 -30Q18 -52 0 -48M34 -26Q54 -40 42 -54" fill="none" stroke-width="5"/></g></g>`;
    }
    function draw() {
      const r = (p) => (s[p] / s.body).toFixed(2);
      root.innerHTML = `<div class="prp">
        <svg viewBox="0 0 360 200" role="img" aria-label="${t('Model animal on the left, your animal on the right. A sketch.', 'बाएँ नमूना जानवर, दाएँ तुम्हारा। एक स्केच।')}"><rect width="360" height="200" fill="#C9B9A4"/><path d="M0 182H360" stroke="#5C5046" stroke-width="3"/>${animal(52, 180, 100, 100, 100, '#5C5046')}${animal(218, 180, s.body, s.head, s.legs, '#B42318')}</svg>
        ${Object.entries(PARTS).map(([p, l]) => `<div class="prp-row"><span>${T(l)}</span><button type="button" data-key="down:${p}" aria-label="${T(l)} −">−</button><span>${s[p]}%</span><button type="button" data-key="up:${p}" aria-label="${T(l)} +">+</button></div>`).join('')}
        <div class="prp-ratio" aria-live="polite">${['head', 'legs'].map((p) => `<span class="${s[p] === s.body ? 'ok' : ''}">${T(PARTS[p])} ÷ ${T(PARTS.body)} = ${r(p)}</span>`).join('')}</div>
        <p class="prp-note" aria-live="polite">${good() ? t('In proportion: the parts relate as in the model, whatever the overall size.', 'अनुपात में: हिस्सों का रिश्ता नमूने जैसा है, पूरा साइज़ चाहे जो हो।') : t('Out of proportion. Make both numbers 1.00.', 'अनुपात बिगड़ा है। दोनों संख्याएँ 1.00 करो।')}</p></div>`;
    }
    const click = (ev) => {
      const b = ev.target.closest('button[data-key]'); if (!b) return;
      const k = b.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; }
      const [a, p] = k.split(':'), n = s[p] + (a === 'up' ? 25 : -25);
      if (!okv(n)) return;
      s[p] = n; draw();
      api.emit('changed');
      if (good()) { api.emit('in-proportion'); api.record('1.00 · ' + s.body + '%'); if (s.body === 200) { api.emit('huge-in-proportion'); api.celebrate(); } }
      const f = [...root.querySelectorAll('button')].find((x) => x.dataset.key === k); if (f) f.focus({ preventScroll: true });
    };
    root.addEventListener('click', click); draw();
    return { destroy() { root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  const t2 = (en, hi) => ({ en, hi });
  NCA_T.register({
    id: 'proportion', css, validate, keys, mount,
    demo: { start: { body: 100, head: 150, legs: 75 } },
    meta: {
      id: 'proportion', colour: '#B42318', tier: 'mid', name: t2('Proportion bench', 'अनुपात बेंच'),
      about: t2('Set the body, head and legs of an animal and watch the part-to-body ratios that make it in proportion.', 'जानवर के शरीर, सिर और टाँगें तय करो और देखो कौन-से हिस्सा-शरीर अनुपात उसे सही बनाते हैं।'),
      subjects: 'fine art 6–12 (proportion in drawing and sculpture), maths 6–8 (ratio)',
      config: '{ start: { body, head, legs } } percent, 50–200 in steps of 25, out of proportion',
      targets: ['up:body|head|legs', 'down:body|head|legs'], events: ['changed', 'in-proportion', 'huge-in-proportion'],
      notes: 'The model animal is the reference; the ratios are part size ÷ body size.',
    },
  });
})();
