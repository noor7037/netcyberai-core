// Template: Seat counter. Seats are worked out from numbers the child sets, by the rule printed on screen.
//   share: seats = population ÷ 10 lakh; the seats are shared among three groups in proportion to their population
//          (largest remainder). This is the Cabinet Mission ratio, on a sample province.
// Config: { mode: 'share', pop: start population in lakh, shares: [a, b] in per cent (the third group gets the rest) }.
(function () {
  const { esc } = window.NCA_LIB;
  const t = (en, hi) => ({ en, hi });
  const GROUPS = [t('General', 'सामान्य'), t('Muslims', 'मुसलमान'), t('Sikhs', 'सिख')];
  const FILL = ['#0369A1', '#0F766E', '#E8702A'];
  // largest remainder: whole parts first, then the left-over seats to the largest fractions
  function apportion(weights, seats) {
    const total = weights.reduce((a, b) => a + b, 0), exact = weights.map((w) => (w * seats) / total), out = exact.map(Math.floor);
    exact.map((x, i) => [x - out[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, seats - out.reduce((a, b) => a + b, 0)).forEach(([, i]) => { out[i]++; });
    return out;
  }
  const isInt = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
  function validate(c) {
    if (!c || c.mode !== 'share') return ['mode must be share'];
    const e = [];
    Object.keys(c).forEach((k) => { if (!['mode', 'pop', 'shares'].includes(k)) e.push('unknown key: ' + k); });
    if (!isInt(c.pop, 100, 600) || c.pop % 10) e.push('pop: 100 to 600 lakh in steps of 10');
    if (!Array.isArray(c.shares) || c.shares.length !== 2 || !c.shares.every((x) => isInt(x, 0, 100) && x % 5 === 0) || c.shares[0] + c.shares[1] > 100) e.push('shares: two percentages in steps of 5, together at most 100');
    return e;
  }
  const keys = () => ({ targets: ['up:pop', 'down:pop', 'up:g1', 'down:g1', 'up:g2', 'down:g2', 'up:*', 'down:*', 'count'], events: ['changed', 'changed:pop', 'changed:g1', 'changed:g2', 'counted'] });
  const css = `
.stn { display: flex; flex-direction: column; gap: 10px; padding: 10px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.stn p { margin: 0; }
.stn-step { display: grid; grid-template-columns: 1fr 44px 76px 44px; align-items: center; gap: 6px; font-weight: 700; font-size: 14px; } .stn-step output { text-align: center; font-size: 17px; }
.stn button { min-height: 44px; min-width: 44px; border-radius: 12px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); font: inherit; font-weight: 800; cursor: pointer; }
.stn .stn-run { border-color: #C2410C; background: #FBF1D3; color: #1C1B1A; }
.stn-seats { display: flex; flex-wrap: wrap; gap: 4px; min-height: 30px; padding: 8px; border-radius: 12px; border: 1.5px solid #E7E1D6; background: #FFFDF9; } .stn-seats i { width: 13px; height: 13px; border-radius: 50%; }
.stn-row { display: flex; justify-content: space-between; gap: 8px; font-weight: 700; } .stn-row b i { display: inline-block; width: 12px; height: 12px; border-radius: 50%; margin-right: 6px; }
.stn-out { border-radius: 14px; padding: 10px 12px; background: var(--sunk); font-weight: 700; }
.stn-note { font-size: 13px; }`;
  function mount(root, c, api) {
    const T = (x) => esc(api.t(x)), tr = (en, hi) => T(t(en, hi));
    const S = { pop: c.pop, g1: c.shares[0], g2: c.shares[1], counted: false };
    function draw() {
      const sh = [100 - S.g1 - S.g2, S.g1, S.g2], seats = Math.round(S.pop / 10), by = apportion(sh, seats);
      const step = (k, label, v) => `<div class="stn-step"><span>${label}</span><button type="button" data-key="down:${k}" aria-label="${label} −">−</button><output>${v}</output><button type="button" data-key="up:${k}" aria-label="${label} +">+</button></div>`;
      root.innerHTML = `<div class="stn">${step('pop', tr('Sample province: people', 'नमूना प्रांत: आबादी'), S.pop + ' ' + tr('lakh', 'लाख'))}${step('g1', T(GROUPS[1]) + ' %', S.g1 + '%')}${step('g2', T(GROUPS[2]) + ' %', S.g2 + '%')}
        <p>${T(GROUPS[0])}: <b>${sh[0]}%</b></p>
        <button type="button" class="stn-run" data-key="count">${tr('Share out the seats', 'सीटें बाँटो')}</button>
        <div class="stn-seats" aria-hidden="true">${S.counted ? by.map((n, g) => Array(n).fill(`<i style="background:${FILL[g]}"></i>`).join('')).join('') : ''}</div>
        <div class="stn-out" aria-live="polite">${S.counted ? `<p>${S.pop} ${tr('lakh', 'लाख')} ÷ 10 = <b>${seats} ${tr('seats', 'सीटें')}</b></p>${GROUPS.map((n, g) => `<div class="stn-row"><b><i style="background:${FILL[g]}"></i>${T(n)} ${sh[g]}%</b><span>${by[g]} ${tr('seats', 'सीटें')}</span></div>`).join('')}` : tr('Set the numbers, then share out the seats.', 'संख्याएँ तय करो, फिर सीटें बाँटो।')}</div>
        <p class="stn-note">${tr('Simplified model: 1 seat for about 10 lakh people; seats follow each group\'s share; left-over seats go to the largest fractions. The percentages are samples, not real data.', 'आसान मॉडल: लगभग 10 लाख लोगों पर 1 सीट; हर समूह को उसके हिस्से के हिसाब से; बची सीटें सबसे बड़े दशमलव हिस्सों को। प्रतिशत नमूने हैं, असली आँकड़े नहीं।')}</p></div>`;
    }
    const click = (ev) => {
      const b = ev.target.closest('button[data-key]'); if (!b) return;
      const k = b.dataset.key;
      if (!api.allowed(k)) { api.nudge(k); return; }
      const [a, v] = k.split(':'), out = [];
      if (a === 'count') { S.counted = true; out.push('counted'); api.record(api.t(t('Shared out the seats', 'सीटें बाँटीं')) + ': ' + Math.round(S.pop / 10)); }
      else {
        const d = a === 'up' ? 1 : -1;
        if (v === 'pop') S.pop = Math.min(600, Math.max(100, S.pop + d * 10));
        else S[v] = Math.min(100 - S[v === 'g1' ? 'g2' : 'g1'], Math.max(0, S[v] + d * 5));
        S.counted = false; out.push('changed:' + v, 'changed');
      }
      draw();
      const f = root.querySelector(`[data-key="${k}"]`); if (f) f.focus({ preventScroll: true });
      out.forEach((e) => api.emit(e));
    };
    root.addEventListener('click', click); draw();
    return { destroy() { root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'seatcount', css, validate, keys, mount,
    demo: { mode: 'share', pop: 300, shares: [25, 10] },
    meta: {
      id: 'seatcount', colour: '#0369A1', tier: 'mid', name: t('Seat counter', 'सीट काउंटर'),
      about: t('Change the numbers and see how seats are worked out and shared.', 'संख्याएँ बदलो और देखो कि सीटें कैसे निकलती और बँटती हैं।'),
      subjects: 'political science 11–12', config: "{ mode: 'share', pop: 100–600 (lakh), shares: [g1 %, g2 %] }",
      targets: ['up:pop', 'down:pop', 'count'], events: ['changed', 'counted'], notes: 'A simplified model on sample numbers; the rule is printed on screen.',
    },
  });
})();
