// Template: Share the income. A small business sells, pays for bought inputs, and the income it makes is shared as
// wages, rent, interest and profit. The child changes one amount and sees profit worked out by the rule
//   profit = sales − bought inputs − wages − rent − interest.
// Config: { sales, inputs, wages, rent, interest (rupees, whole), step (rupees) }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const F = ['sales', 'inputs', 'wages', 'rent', 'interest'];
  const NAME = { sales: t2('Sales', 'बिक्री'), inputs: t2('Bought inputs', 'ख़रीदा सामान'), wages: t2('Wages', 'मज़दूरी'), rent: t2('Rent', 'लगान'), interest: t2('Interest', 'ब्याज'), profit: t2('Profit', 'लाभ') };
  const COL = { wages: '#0F766E', rent: '#6D28D9', interest: '#0369A1', profit: '#C2410C' };
  const whole = (v) => Number.isInteger(v) && v >= 0 && v <= 1000000;
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = [];
    Object.keys(c).forEach((k) => { if (!F.includes(k) && k !== 'step') e.push('unknown key: ' + k); });
    F.forEach((k) => { if (!whole(c[k])) e.push(k + ': a whole number of rupees'); });
    if (!whole(c.step) || c.step < 1) e.push('step: a whole number of rupees, 1 or more');
    return e;
  }
  const keys = () => ({ targets: [...F.flatMap((k) => ['up:' + k, 'down:' + k]), 'reset'], events: ['changed', 'loss'] });
  const css = `
.incx { display: flex; flex-direction: column; gap: 8px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.incx > * { flex: 0 0 auto; }
.incx button { min-height: 44px; min-width: 44px; border-radius: 12px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); font: inherit; font-size: 20px; font-weight: 800; cursor: pointer; }
.incx .incx-reset { font-size: 15px; padding: 0 16px; align-self: flex-start; }
.incx-row { display: grid; grid-template-columns: 1fr 44px 74px 44px; gap: 6px; align-items: center; font-weight: 700; }
.incx-row output { text-align: center; }
.incx-bar { display: flex; height: 34px; border-radius: 10px; overflow: hidden; background: #FFFDF9; border: 1.5px solid #E7E1D6; }
.incx-bar i { display: block; height: 100%; transition: width .35s; }
.incx-key { display: flex; flex-wrap: wrap; gap: 4px 12px; font-weight: 700; font-size: 14px; }
.incx-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: #E4F3EA; color: #1C1B1A; font-weight: 700; }
.incx-note.no { background: #FBE6E3; }
@media (prefers-reduced-motion: reduce) { .incx * { transition: none !important; } }`;
  function mount(root, c, api) {
    const t = (en, hi) => api.t({ en, hi }), T = (v) => api.t(v);
    const fresh = () => Object.fromEntries(F.map((k) => [k, c[k]]));
    let S = fresh(), dead = false;
    function draw() {
      const made = S.sales - S.inputs, profit = made - S.wages - S.rent - S.interest;
      const parts = { wages: S.wages, rent: S.rent, interest: S.interest, profit: Math.max(0, profit) };
      const whole_ = Math.max(1, Object.values(parts).reduce((a, v) => a + v, 0));
      root.innerHTML = `<div class="incx">${F.map((k) => `<div class="incx-row"><span>${esc(T(NAME[k]))}</span><button type="button" data-key="down:${k}" aria-label="${esc(T(NAME[k]))} −">−</button><output>₹${S[k]}</output><button type="button" data-key="up:${k}" aria-label="${esc(T(NAME[k]))} +">+</button></div>`).join('')}
        <div class="incx-bar" aria-hidden="true">${Object.keys(parts).map((k) => `<i style="width:${(parts[k] / whole_) * 100}%;background:${COL[k]}"></i>`).join('')}</div>
        <div class="incx-key">${Object.keys(parts).map((k) => `<span style="color:${COL[k]};background:#FFFDF9;border-radius:6px;padding:1px 5px">■ ${esc(T(NAME[k]))} ₹${k === 'profit' ? Math.max(0, profit) : parts[k]}</span>`).join('')}</div>
        <p class="incx-note ${profit < 0 ? 'no' : ''}" aria-live="polite">${esc(t('Income made', 'बनी आय'))} = ₹${S.sales} − ₹${S.inputs} = ₹${made}<br>${esc(profit < 0 ? t('Loss', 'घाटा') : t('Profit', 'लाभ'))} = ₹${made} − ₹${S.wages} − ₹${S.rent} − ₹${S.interest} = ${profit < 0 ? '−' : ''}₹${Math.abs(profit)}</p>
        <button type="button" class="incx-reset" data-key="reset">${esc(t('Start again', 'फिर से शुरू करो'))}</button></div>`;
    }
    function act(k) {
      const [a, f] = k.split(':'), ev = ['changed'];
      if (a === 'reset') S = fresh();
      else { const v = S[f] + (a === 'up' ? c.step : -c.step); if (v < 0) return; S[f] = v; api.record(`${a} ${f}`); }
      if (S.sales - S.inputs - S.wages - S.rent - S.interest < 0) ev.push('loss');
      draw(); ev.forEach((e) => api.emit(e));
      const el = root.querySelector(`[data-key="${k}"]`); if (el) el.focus({ preventScroll: true });
    }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead) return; const k = b.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; } act(k); };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'incomeshare', css, validate, keys, mount,
    demo: { sales: 1000, inputs: 250, wages: 400, rent: 150, interest: 50, step: 50 },
    meta: {
      id: 'incomeshare', colour: '#C2410C', tier: 'easy', name: t2('Share the income', 'आय का बँटवारा'),
      about: t2('Change sales, inputs, wages, rent or interest and see the profit that is left.', 'बिक्री, सामान, मज़दूरी, लगान या ब्याज बदलो और देखो लाभ कितना बचता है।'),
      subjects: 'economics 9–12 (distribution of income, value added), business studies, accountancy',
      config: '{ sales, inputs, wages, rent, interest, step } in whole rupees',
      targets: ['up:<sales|inputs|wages|rent|interest>', 'down:<…>', 'reset'], events: ['changed', 'loss'],
      notes: 'profit = sales − inputs − wages − rent − interest. Sample amounts only.',
    },
  });
})();
