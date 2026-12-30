// Template: Reaction bench. Set how much of two reactants you have, run the reaction, and see what forms and what is
// left. Amounts come from the balanced equation (the reactant that allows the fewest rounds stops it).
//   mass: grams, with the ratio that really reacted.  moles: moles, with a guess at the limiting reagent.
//   volume: gas volumes at one temperature and pressure; every box holds the same number of molecules.
//   Config: { mode, reactions: [1-4 ids of RX], a: { start, step, max }, b: { start, step, max }, box?: amount in one box }
(function () {
  const { esc, sub, eqHTML } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  // Rounded atomic masses (H 1, C 12, N 14, O 16, Cl 35.5). [formula, coefficient, molar mass, is it a gas here]
  const RX = {
    water: { l: [['H2', 2, 2, 1], ['O2', 1, 32, 1]], r: [['H2O', 2, 18, 1]] }, peroxide: { l: [['H2', 1, 2, 1], ['O2', 1, 32, 1]], r: [['H2O2', 1, 34, 0]] },
    co: { l: [['C', 2, 12, 0], ['O2', 1, 32, 1]], r: [['CO', 2, 28, 1]] }, co2: { l: [['C', 1, 12, 0], ['O2', 1, 32, 1]], r: [['CO2', 1, 44, 1]] },
    ammonia: { l: [['N2', 1, 28, 1], ['H2', 3, 2, 1]], r: [['NH3', 2, 17, 1]] }, methane: { l: [['CH4', 1, 16, 1], ['O2', 2, 32, 1]], r: [['CO2', 1, 44, 1], ['H2O', 2, 18, 1]] },
    hcl: { l: [['H2', 1, 2, 1], ['Cl2', 1, 71, 1]], r: [['HCl', 2, 36.5, 1]] },
  };
  // atoms of a small picture of each molecule: element, x, y
  const PIC = { H2: ['H', 11, 16, 'H', 21, 16], O2: ['O', 9, 16, 'O', 22, 16], N2: ['N', 9, 16, 'N', 22, 16], Cl2: ['Cl', 8, 16, 'Cl', 23, 16], C: ['C', 16, 16], CO: ['C', 9, 16, 'O', 22, 16], CO2: ['O', 6, 16, 'O', 26, 16, 'C', 16, 16], H2O: ['H', 7, 21, 'H', 25, 21, 'O', 16, 13], H2O2: ['H', 5, 9, 'H', 27, 23, 'O', 11, 16, 'O', 21, 16], NH3: ['H', 6, 20, 'H', 26, 20, 'H', 16, 26, 'N', 16, 13], CH4: ['H', 7, 8, 'H', 25, 8, 'H', 7, 25, 'H', 25, 25, 'C', 16, 16], HCl: ['Cl', 13, 16, 'H', 25, 16] };
  const ATOM = { H: ['#FFFDF9', 5], C: ['#1C1B1A', 7], N: ['#0369A1', 7], O: ['#B42318', 7], Cl: ['#0F766E', 8] };
  const U = { mass: 'g', moles: 'mol', volume: 'mL' }, MODES = Object.keys(U);
  const r9 = (v) => Math.round(v * 1e6) / 1e6, num = (v) => String(+r9(v).toPrecision(4));
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = Object.keys(c).filter((k) => !['mode', 'reactions', 'a', 'b', 'box'].includes(k)).map((k) => 'unknown key: ' + k);
    if (!MODES.includes(c.mode)) return e.concat('mode must be mass, moles or volume');
    if (!Array.isArray(c.reactions) || !c.reactions.length || c.reactions.length > 4) e.push('reactions: 1 to 4 ids');
    else c.reactions.forEach((x) => { const R = Object.prototype.hasOwnProperty.call(RX, x) && RX[x]; if (!R) e.push(`reactions: "${x}" is not one of ${Object.keys(RX).join(', ')}`); else if (c.mode === 'volume' && ![...R.l, ...R.r].every((s) => s[3])) e.push(`reactions: "${x}" is not all gases, so it has no volume lab`); });
    ['a', 'b'].forEach((k) => { const s = c[k]; if (!s || !['start', 'step', 'max'].every((q) => Number.isFinite(s[q]) && s[q] > 0)) e.push(k + ': start, step and max must be numbers above 0'); else if (s.start > s.max || s.max / s.step > 40) e.push(k + ': start must not pass max, and max is at most 40 steps'); });
    if (c.box != null && !(Number.isFinite(c.box) && c.box > 0)) e.push('box must be a number above 0');
    if (!e.length && c.mode !== 'mass' && Math.max(c.a.max, c.b.max) / (c.box || 1) > 12) e.push('at most 12 boxes in a jar: raise box or lower max');
    return e;
  }
  const keys = (c) => ({ targets: ['reaction:*', 'amount:*', 'amount:a:*', 'amount:b:*', 'run', ...(c.mode === 'moles' ? ['guess:a', 'guess:b', 'guess:none', 'guess:*'] : [])], events: ['changed', 'set:*', 'ran', 'ran:left-a', 'ran:left-b', 'ran:exact', ...c.reactions.map((r) => 'picked:' + r), ...(c.mode === 'moles' ? ['guess:right', 'guess:wrong'] : [])] });
  const css = `
.rxb > * { flex: 0 0 auto; }
.rxb { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.rxb-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.rxb button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 14px; font: inherit; font-weight: 700; cursor: pointer; }
.rxb button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; } .rxb button.go { background: #C2410C; border-color: #C2410C; color: #fff; flex: 1; }
.rxb-eq { margin: 0; text-align: center; font-size: 20px; font-weight: 800; }
.rxb-jars { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.rxb-jar { background: #FFFDF9; color: #1C1B1A; border: 2px solid #E7E1D6; border-radius: 6px 6px 18px 18px; padding: 10px 8px; text-align: center; min-width: 0; } .rxb-jar.p { grid-column: 1 / -1; background: #E4F3EA; border-color: #0F766E; }
.rxb-jar b { display: block; font-size: 17px; } .rxb-n { font-size: 22px; font-weight: 800; } .rxb-jar small { font-size: 14px; font-weight: 700; } .rxb-jar .lim { color: #B42318; }
.rxb-t { display: flex; flex-wrap: wrap; justify-content: center; gap: 3px; min-height: 36px; margin: 6px 0; } .rxb-t svg { width: 34px; height: 34px; background: #FBF1D3; border-radius: 8px; animation: rxb-in .35s ease-out; }
.rxb-bar { height: 18px; background: #F4EFE7; border-radius: 9px; overflow: hidden; margin: 8px 0; } .rxb-bar i { display: block; height: 100%; background: #E8702A; transition: width .5s; } .rxb-jar.p .rxb-bar i { background: #0F766E; }
@keyframes rxb-in { from { transform: scale(.4); opacity: 0; } }
.rxb-st { display: flex; justify-content: center; gap: 8px; }
.rxb-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; } .rxb-note.ok { background: #E4F3EA; color: #1C1B1A; } .rxb-note.no { background: #FBE6E3; color: #1C1B1A; }
.rxb table { width: 100%; border-collapse: collapse; font-size: 14px; } .rxb td, .rxb th { padding: 5px 3px; border-bottom: 1px solid var(--line); text-align: center; }
@media (prefers-reduced-motion: reduce) { .rxb * { animation: none !important; transition: none !important; } }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), u = U[c.mode], box = c.box || 1;
    const S = { r: c.reactions[0], a: c.a.start, b: c.b.start, ran: null, guess: null, log: [] }; let dead = false;
    const per = (s) => s[1] * (c.mode === 'mass' ? s[2] : 1); // how much one round uses or makes, in the shown unit
    function solve() {
      const [A, B] = RX[S.r].l, x = S.a / per(A), y = S.b / per(B), n = Math.min(x, y), same = Math.abs(x - y) < 1e-9;
      return { n, lim: same ? 'none' : x < y ? 'a' : 'b', a: r9(S.a - n * per(A)), b: r9(S.b - n * per(B)), ua: r9(n * per(A)), ub: r9(n * per(B)), out: RX[S.r].r.map((p) => r9(n * per(p))) };
    }
    const mol = (f, o) => { const p = PIC[f]; let s = ''; for (let i = 0; i < p.length; i += 3) s += `<circle cx="${p[i + 1]}" cy="${p[i + 2]}" r="${ATOM[p[i]][1]}" fill="${ATOM[p[i]][0]}" stroke="#1C1B1A" stroke-width="1.2"/>`; return `<svg viewBox="0 0 32 32" aria-hidden="true" style="opacity:${o}">${s}</svg>`; };
    const fill = (f, v, max) => (c.mode === 'mass' ? `<div class="rxb-bar"><i style="width:${Math.min(100, (v / max) * 100)}%"></i></div>` : `<div class="rxb-t">${Array.from({ length: Math.ceil(v / box - 1e-9) }, (_, i) => mol(f, v / box - i < 0.99 ? 0.45 : 1)).join('')}</div>`);
    const name = (k) => sub(RX[S.r].l[k === 'a' ? 0 : 1][0]);
    function jar(k) {
      const s = RX[S.r].l[k === 'a' ? 0 : 1], R = S.ran, v = R ? R[k] : S[k], max = c.mode === 'mass' ? c[k].max : 0;
      return `<div class="rxb-jar"><b>${sub(s[0])}</b><span class="rxb-n">${num(v)} ${u}</span><br><small class="${R && R.lim === k ? 'lim' : ''}">${R ? (v ? t('left over', 'बचा') : t('used up', 'ख़त्म')) : t('taken', 'लिया')}</small>${fill(s[0], v, max)}
        <div class="rxb-st" data-key="amount:${k}">${['down', 'up'].map((d) => `<button type="button" data-key="amount:${k}:${d}" aria-label="${esc(s[0])} ${d === 'up' ? '+' : '−'}${c[k].step} ${u}">${d === 'up' ? '+' : '−'}</button>`).join('')}</div></div>`;
    }
    function draw() {
      const X = RX[S.r], R = S.ran, eq = (l) => l.map((s) => (s[1] > 1 ? s[1] : '') + s[0]).join(' + '), pm = c.a.max + c.b.max; let msg, cls = '';
      if (!R) msg = S.guess ? t('Your guess is noted. Now run the reaction.', 'अंदाज़ा नोट हो गया। अब अभिक्रिया चलाओ।') : t('Set the two amounts, then run the reaction.', 'दोनों की मात्रा चुनो, फिर अभिक्रिया चलाओ।');
      else {
        msg = R.lim === 'none' ? t('Both were used up together: these amounts match the equation exactly.', 'दोनों साथ ख़त्म हुए: ये मात्राएँ समीकरण से बिल्कुल मेल खाती हैं।') : `${name(R.lim)} ${t('ran out first, so it is the limiting reagent.', 'पहले ख़त्म हुआ, इसलिए वही सीमांत अभिकर्मक है।')}`;
        if (c.mode === 'mass') msg = `${t('Reacted', 'अभिक्रिया में लगा')}: ${num(R.ua)} g : ${num(R.ub)} g = 1 : ${num(R.ub / R.ua)}. ${t('Total mass before and after', 'पहले और बाद में कुल द्रव्यमान')}: ${num(S.a + S.b)} g.`;
        if (c.mode === 'volume') msg = `${t('Volumes that reacted and formed', 'लगे और बने आयतन')}: ${[...X.l, ...X.r].map((s) => sub(s[0])).join(' : ')} = ${[...X.l, ...X.r].map((s) => s[1]).join(' : ')}.`;
        cls = 'ok';
        if (S.guess) { const ok = S.guess === R.lim; cls = ok ? 'ok' : 'no'; msg = (ok ? t('Your guess was right.', 'तुम्हारा अंदाज़ा सही था।') : t('Not that one this time.', 'इस बार वह नहीं।')) + ' ' + msg; }
      }
      root.innerHTML = `<div class="rxb">${c.reactions.length > 1 ? `<div class="rxb-row" role="group" aria-label="${t('Reactions', 'अभिक्रियाएँ')}">${c.reactions.map((r) => `<button type="button" data-key="reaction:${r}" aria-pressed="${r === S.r}">${RX[r].r.map((p) => sub(p[0])).join(' + ')}</button>`).join('')}</div>` : ''}
        <p class="rxb-eq">${eqHTML(eq(X.l) + ' -> ' + eq(X.r))}</p>
        <div class="rxb-jars">${jar('a')}${jar('b')}<div class="rxb-jar p">${X.r.map((p, i) => `<b>${sub(p[0])}</b><span class="rxb-n">${R ? num(R.out[i]) : 0} ${u}</span>${fill(p[0], R ? R.out[i] : 0, pm)}`).join('')}<small>${t('formed', 'बना')}</small></div></div>
        ${c.mode === 'moles' && !R ? `<div class="rxb-row" role="group" aria-label="${t('Which runs out first?', 'पहले क्या ख़त्म होगा?')}"><span style="font-weight:700">${t('Which runs out first?', 'पहले क्या ख़त्म होगा?')}</span>${[['a', name('a')], ['b', name('b')], ['none', t('both together', 'दोनों साथ')]].map(([k, h]) => `<button type="button" data-key="guess:${k}" aria-pressed="${S.guess === k}">${h}</button>`).join('')}</div>` : ''}
        <div class="rxb-row"><button type="button" class="go" data-key="run">${t('Run the reaction', 'अभिक्रिया चलाओ')}</button></div>
        <p class="rxb-note ${cls}" aria-live="polite">${msg}</p>
        ${S.log.length ? `<table><thead><tr><th>${t('Taken', 'लिया')}</th><th>${t('Reacted', 'लगा')}</th><th>${t('Formed', 'बना')}</th></tr></thead><tbody>${S.log.map((x) => `<tr>${x.map((y) => `<td>${y}</td>`).join('')}</tr>`).join('')}</tbody></table>` : ''}</div>`;
    }
    function act(k) {
      const [q, x, d] = k.split(':'), out = [];
      if (q === 'reaction') { S.r = x; S.ran = null; S.guess = null; S.a = c.a.start; S.b = c.b.start; out.push('picked:' + x); }
      else if (q === 'amount') { const s = c[x], v = r9(S[x] + (d === 'up' ? s.step : -s.step)); if (v <= 0 || v > s.max) return; S[x] = v; S.ran = null; S.guess = null; out.push('changed', `set:${x}:${v}`); }
      else if (q === 'guess') { S.guess = x; }
      else if (q === 'run') {
        const R = solve(), [A, B] = RX[S.r].l; S.ran = R;
        S.log = [[`${num(S.a)} + ${num(S.b)} ${u}`, `${num(R.ua)} : ${num(R.ub)}`, RX[S.r].r.map((p, i) => num(R.out[i]) + ' ' + sub(p[0])).join(', ')], ...S.log].slice(0, 4);
        out.push('ran', R.lim === 'none' ? 'ran:exact' : R.lim === 'a' ? 'ran:left-b' : 'ran:left-a');
        if (S.guess) out.push(S.guess === R.lim ? 'guess:right' : 'guess:wrong');
        api.record(`${S.a} ${u} ${A[0]} + ${S.b} ${u} ${B[0]} → ${RX[S.r].r.map((p, i) => num(R.out[i]) + ' ' + u + ' ' + p[0]).join(', ')}`);
      } else return;
      draw(); if (q === 'guess') out.push('changed'); out.forEach((e) => api.emit(e));
      const b = [...root.querySelectorAll('button')].find((y) => y.dataset.key === k); if (b) b.focus({ preventScroll: true });
    }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead) return; if (!api.allowed(b.dataset.key)) { api.nudge(b.dataset.key); return; } act(b.dataset.key); };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'reactionbench', css, validate, keys, mount, demo: { mode: 'moles', reactions: ['ammonia', 'water', 'methane'], a: { start: 2, step: 1, max: 6 }, b: { start: 3, step: 1, max: 12 } },
    meta: {
      id: 'reactionbench', colour: '#B42318', tier: 'medium', name: t2('Reaction bench', 'अभिक्रिया बेंच'),
      about: t2('Choose how much of two reactants to take, run the reaction, and see what forms, what is left and what ran out first.', 'दो अभिकारकों की मात्रा चुनो, अभिक्रिया चलाओ और देखो क्या बना, क्या बचा और पहले क्या ख़त्म हुआ।'),
      subjects: 'chemistry 9–12 (laws of combination, gas volumes, stoichiometry, limiting reagent)',
      config: "{ mode: 'mass'|'moles'|'volume', reactions: [id ×1–4], a: { start, step, max }, b: { start, step, max }, box?: amount shown by one box }. Reaction ids: " + Object.keys(RX).join(', '),
      targets: ['reaction:<id>', 'amount:<a|b>:<up|down>', 'amount:*', 'run', 'guess:<a|b|none>'], events: ['changed', 'set:<a|b>:<value>', 'ran', 'ran:left-a', 'ran:left-b', 'ran:exact', 'picked:<id>', 'guess:right', 'guess:wrong'],
      notes: 'Assumes the reaction goes to completion. Atomic masses are rounded (H 1, C 12, N 14, O 16, Cl 35.5). Changing an amount refills the jars. guess:right and guess:wrong fire on run.',
    },
  });
})();
