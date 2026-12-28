// Template: Who reads the report? The child sets the figures of a yearly report with sliders and sees which readers say yes.
// Each reader decides by one stated rule, worked out from the figures as they stand:
//   supplier: cash now >= bills due now (liquidity)          bank: profit >= twice the yearly interest (can repay with interest)
//   investor: profit >= the wanted return on capital (percent)   union: profit >= last year's profit (room for a bonus)
// Config: { business: text, readers: [2-4 ids of the above], profit: { start, max }, cash: { start, max }, step, due, interest, capital,
//   want: percent, last }   amounts in whole rupees; due, interest, capital + want and last are needed by the readers that use them
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const grp = (n) => { const s = String(n); return s.length < 4 ? s : s.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',') + ',' + s.slice(-3); };
  const inr = (v) => '₹' + grp(v);
  const WHO = {
    supplier: { n: t2('Supplier', 'माल देने वाला'), on: 'cash', need: (c) => c.due, yes: t2('I will give goods on credit.', 'मैं उधार माल दूँगा।'), no: t2('No credit. My bill may not be paid on time.', 'उधार नहीं। मेरा बिल समय पर नहीं चुकेगा।'), rule: (c) => t2(`Cash must cover the bills due now: ${inr(c.due)}.`, `नकद इतना हो कि अभी के बिल चुक जाएँ: ${inr(c.due)}।`), col: '#C2410C', f: '#FBF1D3' },
    bank: { n: t2('Bank', 'बैंक'), on: 'profit', need: (c) => 2 * c.interest, yes: t2('I will give the loan.', 'मैं क़र्ज़ दूँगी।'), no: t2('No loan. The interest is not safe.', 'क़र्ज़ नहीं। ब्याज मिलना पक्का नहीं है।'), rule: (c) => t2(`Profit must be twice the yearly interest: 2 × ${inr(c.interest)}.`, `लाभ साल के ब्याज का दोगुना हो: 2 × ${inr(c.interest)}।`), col: '#0369A1', f: '#E3EEF9' },
    investor: { n: t2('Investor', 'निवेशक'), on: 'profit', need: (c) => (c.capital * c.want) / 100, yes: t2('I will buy a share.', 'मैं शेयर ख़रीदूँगा।'), no: t2('No. The return is too low for the risk.', 'नहीं। जोखिम के लिए कमाई कम है।'), rule: (c) => t2(`Profit must be ${c.want}% of the capital of ${inr(c.capital)}.`, `लाभ, ${inr(c.capital)} की पूँजी का ${c.want}% हो।`), col: '#6D28D9', f: '#EFE9FB' },
    union: { n: t2('Union', 'कर्मचारी संघ'), on: 'profit', need: (c) => c.last, yes: t2('We will ask for a bonus.', 'हम बोनस माँगेंगे।'), no: t2('Profit fell. Are our jobs safe?', 'लाभ घटा है। क्या नौकरी सुरक्षित है?'), rule: (c) => t2(`Profit must not be below last year’s ${inr(c.last)}.`, `लाभ पिछले साल के ${inr(c.last)} से कम न हो।`), col: '#0F766E', f: '#E4F3EA' },
  };
  const says = (c, s) => c.readers.filter((r) => s[WHO[r].on] >= WHO[r].need(c)).join('+') || 'none';
  const okT = (x) => !!(x && typeof x.en === 'string' && x.en.trim() && typeof x.hi === 'string' && x.hi.trim());
  const int = (v, lo) => Number.isInteger(v) && v >= lo && v <= 1e9;
  const USE = { supplier: ['due'], bank: ['interest'], investor: ['capital', 'want'], union: ['last'] };
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = []; if (!okT(c.business)) e.push('business: needs en and hi');
    if (!Array.isArray(c.readers) || c.readers.length < 2 || new Set(c.readers).size !== c.readers.length || !c.readers.every((r) => Object.prototype.hasOwnProperty.call(WHO, r))) return [...e, 'readers: 2 to 4 different ids of ' + Object.keys(WHO).join(', ')];
    if (!int(c.step, 1)) return [...e, 'step: whole rupees'];
    ['profit', 'cash'].forEach((k) => { const v = c[k]; if (!v || !int(v.start, 0) || !int(v.max, 1) || v.start > v.max || v.start % c.step || v.max % c.step) e.push(k + ': start and max on the step'); });
    c.readers.forEach((r) => USE[r].forEach((k) => { if (!int(c[k], 1)) e.push(`${k}: needed by ${r}`); }));
    if (!e.length) c.readers.forEach((r) => { const n = WHO[r].need(c); if (!Number.isInteger(n) || n > c[WHO[r].on].max || n % c.step) e.push(`${r}: the figure needed (${n}) must lie on the slider`); });
    return e;
  }
  function states(c) { const pts = (k) => [0, ...c.readers.filter((r) => WHO[r].on === k).map((r) => WHO[r].need(c))], o = new Set(); pts('profit').forEach((profit) => pts('cash').forEach((cash) => o.add(says(c, { profit, cash })))); return [...o]; }
  const keys = (c) => ({ targets: ['read:*', ...c.readers.map((r) => 'read:who:' + r), 'read:who:*', 'read:set:profit', 'read:set:cash', 'read:set:*'], events: [...c.readers.flatMap((r) => ['met:' + r, 'yes:' + r, 'no:' + r]), 'met:all', ...states(c).map((x) => 'says:' + x)] });
  const css = `
.wrds { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); } .wrds > * { flex: 0 0 auto; } .wrds h3 { margin: 0; font-size: 17px; }
.wrds-in { display: grid; gap: 4px; } .wrds-in label { display: flex; justify-content: space-between; font-weight: 700; } .wrds-in input { width: 100%; min-height: 44px; margin: 0; accent-color: #E8702A; }
.wrds-rep { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 6px; padding: 8px; color: #1C1B1A; } .wrds-rep svg { display: block; width: 100%; max-width: 480px; margin: auto; } .wrds-rep rect.b { transition: all .25s ease; }
.wrds-who { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; } .wrds-who button { font: inherit; font-size: 13px; font-weight: 800; padding: 6px 2px; border-radius: 12px; border: 2px solid #E7E1D6; background: #FFFDF9; color: #1C1B1A; cursor: pointer; min-width: 0; min-height: 44px; line-height: 1.2; overflow-wrap: anywhere; } .wrds-who button svg { display: block; width: 100%; max-width: 62px; margin: auto; } .wrds-who button.y { background: #E4F3EA; border-color: #0F766E; } .wrds-who button.n { background: #FBE6E3; border-color: #B42318; } .wrds-who button[aria-pressed="true"] { box-shadow: 0 0 0 3px #E8702A; }
.wrds-say { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 66px; } .wrds-say b { display: block; }
@media (prefers-reduced-motion: reduce) { .wrds * { transition: none !important; } }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), T = (x) => esc(api.t(x)); const S = { profit: c.profit.start, cash: c.cash.start, cur: null, met: {} }; let dead = false;
    const ok = (r) => S[WHO[r].on] >= WHO[r].need(c);
    const face = (r) => { const W = WHO[r], y = ok(r); return `<svg viewBox="0 0 62 62" aria-hidden="true"><path d="M6 61c0-16 11-22 25-22s25 6 25 22z" fill="${W.f}" stroke="${W.col}" stroke-width="2.2"/><circle cx="31" cy="22" r="16" fill="#FFFDF9" stroke="#1C1B1A" stroke-width="2.2"/><path d="M15 20C15 2 47 2 47 20 40 12 24 12 15 20z" fill="#1C1B1A"/><circle cx="25" cy="22" r="1.9" fill="#1C1B1A"/><circle cx="37" cy="22" r="1.9" fill="#1C1B1A"/><path d="${y ? 'M24 28q7 7 14 0' : 'M24 32q7-6 14 0'}" fill="none" stroke="#1C1B1A" stroke-width="2.2" stroke-linecap="round"/></svg>`; };
    function report() {
      const H = 140, B = 164, col = (k, x, f, st, name) => { const h = (H * S[k]) / c[k].max, rs = c.readers.filter((r) => WHO[r].on === k).sort((a, b) => WHO[a].need(c) - WHO[b].need(c)); let last = 999; return `<rect class="b" x="${x}" y="${(B - h).toFixed(1)}" width="44" height="${h.toFixed(1)}" fill="${f}" stroke="${st}" stroke-width="2"/>${rs.map((r) => { const y = B - (H * WHO[r].need(c)) / c[k].max; const ty = Math.min(y + 4, last - 15); last = ty; return `<path d="M${x - 8} ${y.toFixed(1)}h60l8 ${(ty - 4 - y).toFixed(1)}" fill="none" stroke="${WHO[r].col}" stroke-width="${S.cur === r ? 4 : 2}" stroke-dasharray="6 4"/><text x="${x + 63}" y="${ty.toFixed(1)}" font-size="13" font-weight="${S.cur === r ? 800 : 600}" fill="${WHO[r].col}">${T(WHO[r].n)}</text>`; }).join('')}<text x="${x + 22}" y="184" font-size="13" font-weight="800" text-anchor="middle" fill="#1C1B1A">${name}</text><text x="${x + 22}" y="201" font-size="13" font-weight="700" text-anchor="middle" fill="#1C1B1A">${inr(S[k])}</text>`; };
      return `<svg viewBox="0 0 340 208" role="img" aria-label="${t('Profit', 'लाभ')} ${inr(S.profit)}, ${t('cash', 'नकद')} ${inr(S.cash)}"><path d="M170 4v200" stroke="#E7E1D6" stroke-width="3"/>${col('profit', 34, '#EFE9FB', '#6D28D9', t('Profit of the year', 'साल का लाभ'))}${col('cash', 204, '#E4F3EA', '#0F766E', t('Cash now', 'अभी नकद'))}<path d="M8 ${B}H160M180 ${B}H334" stroke="#1C1B1A" stroke-width="2"/></svg>`;
    }
    const slide = (k, lab) => `<div class="wrds-in"><label for="wrds-${k}"><span>${lab}</span><b data-v="${k}">${inr(S[k])}</b></label><input id="wrds-${k}" type="range" data-key="read:set:${k}" min="0" max="${c[k].max}" step="${c.step}" value="${S[k]}"></div>`;
    root.innerHTML = `<div class="wrds"><h3>${T(c.business)}</h3><div class="wrds-rep"></div><div class="wrds-who" role="group" aria-label="${t('Readers', 'पढ़ने वाले')}">${c.readers.map((r) => `<button type="button" data-key="read:who:${r}"></button>`).join('')}</div><p class="wrds-say" aria-live="polite"></p>${slide('profit', t('Set the profit', 'लाभ बदलो'))}${slide('cash', t('Set the cash', 'नकद बदलो'))}</div>`;
    function draw() {
      root.querySelector('.wrds-rep').innerHTML = report();
      c.readers.forEach((r) => { const b = root.querySelector(`[data-key="read:who:${r}"]`); b.className = ok(r) ? 'y' : 'n'; b.setAttribute('aria-pressed', String(S.cur === r)); b.innerHTML = face(r) + T(WHO[r].n); b.setAttribute('aria-label', api.t(WHO[r].n) + ': ' + (ok(r) ? api.t(t2('yes', 'हाँ')) : api.t(t2('no', 'नहीं')))); });
      const w = S.cur && WHO[S.cur]; root.querySelector('.wrds-say').innerHTML = w ? `<b>“${T(ok(S.cur) ? w.yes : w.no)}”</b>${T(w.rule(c))}` : t('Tap a reader to hear the answer and the rule behind it.', 'किसी पढ़ने वाले पर टैप करो और उसका जवाब और नियम सुनो।');
      ['profit', 'cash'].forEach((k) => { root.querySelector(`[data-v="${k}"]`).textContent = inr(S[k]); });
    }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead) return; const k = b.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; } const r = k.slice(9); S.cur = r; S.met[r] = true; draw(); api.emit('met:' + r); if (c.readers.every((x) => S.met[x])) api.emit('met:all'); };
    const input = (ev) => { const k = ev.target.dataset.key; if (!k || dead) return; const f = k.slice(9); if (!api.allowed(k)) { ev.target.value = S[f]; api.nudge(k); return; } const was = c.readers.map(ok); S[f] = +ev.target.value; draw(); const now = c.readers.map(ok); let ch = false; c.readers.forEach((r, i) => { if (was[i] !== now[i]) { ch = true; api.emit((now[i] ? 'yes:' : 'no:') + r); } }); if (ch) { api.emit('says:' + says(c, S)); api.record(inr(S.profit) + ' / ' + inr(S.cash)); } };
    root.addEventListener('click', click); root.addEventListener('input', input); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.removeEventListener('input', input); root.innerHTML = ''; } };
  }
  NCA_T.register({ id: 'whoreads', css, validate, keys, mount,
    demo: { business: t2('Nafisa Shirts, yearly report', 'नफ़ीसा शर्ट्स, सालाना रिपोर्ट'), readers: ['supplier', 'bank', 'investor', 'union'], profit: { start: 160000, max: 200000 }, cash: { start: 50000, max: 200000 }, step: 10000, due: 80000, interest: 40000, capital: 1000000, want: 15, last: 110000 },
    meta: { id: 'whoreads', colour: '#6D28D9', tier: 'medium', name: t2('Who reads the report?', 'रिपोर्ट कौन पढ़ता है?'),
      about: t2('Change the profit and the cash of a report and see which readers say yes, each by a stated rule.', 'रिपोर्ट का लाभ और नकद बदलो और देखो कौन हाँ कहता है। हर एक का अपना नियम है।'),
      subjects: 'accountancy 11 (users, solvency, liquidity), accountancy 12 (ratios), business studies 11–12',
      config: "{ business: {en,hi}, readers: ['supplier'|'bank'|'investor'|'union' ×2–4], profit: { start, max }, cash: { start, max }, step, due, interest, capital, want: percent, last }",
      targets: ['read:*', 'read:who:<reader>', 'read:who:*', 'read:set:profit', 'read:set:cash', 'read:set:*'], events: ['met:<reader>', 'met:all', 'yes:<reader>', 'no:<reader>', 'says:<those who say yes, joined by +, or none>'],
      notes: 'yes, no and says fire only when an answer changes. The rules are simple teaching rules, not real lending rules.' } });
})();
