// Template: Formula finder. From mass per cent to the empirical formula and then the molecular formula, one tap per step:
//   grams in 100 g → moles (÷ atomic mass) → ratio (÷ smallest) → whole numbers (× k) → molecule (× n = M ÷ empirical mass).
//   Every number is worked out from the sample's per cent values and atomic masses. Config: { samples: [1-6 ids of SAMPLE] }
(function () {
  const { esc, sub } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const AM = { H: 1.008, C: 12.01, N: 14.01, O: 16, Na: 22.99, S: 32.06, Cl: 35.45, Fe: 55.85 };
  const COL = { H: '#E3EEF9', C: '#E7E1D6', N: '#EFE9FB', O: '#FBE6E3', Na: '#FBF1D3', S: '#FBF1D3', Cl: '#E4F3EA', Fe: '#FBE6E3' };
  const SAMPLE = {
    chloride: { n: t2('Chlorine compound', 'क्लोरीन का यौगिक'), e: [['C', 24.27], ['H', 4.07], ['Cl', 71.65]], M: 98.96 },
    ironoxide: { n: t2('Oxide of iron', 'आयरन का ऑक्साइड'), e: [['Fe', 69.9], ['O', 30.1]], M: 159.7 },
    glucose: { n: t2('Sweet white solid', 'मीठा सफ़ेद ठोस'), e: [['C', 40], ['H', 6.71], ['O', 53.29]], M: 180.16 },
    weldgas: { n: t2('Welding gas', 'वेल्डिंग गैस'), e: [['C', 92.26], ['H', 7.74]], M: 26.04 },
    aceticacid: { n: t2('Acid in vinegar', 'सिरके का अम्ल'), e: [['C', 40], ['H', 6.71], ['O', 53.29]], M: 60.05 },
    sulphate: { n: t2('Sodium salt', 'सोडियम का लवण'), e: [['Na', 32.37], ['S', 22.58], ['O', 45.05]], M: 142.04 },
  };
  const mols = (s) => SAMPLE[s].e.map(([x, p]) => p / AM[x]);
  const ratio = (s) => { const m = mols(s), q = Math.min(...m); return m.map((v) => v / q); };
  const whole = (s, k) => ratio(s).every((v) => Math.abs(v * k - Math.round(v * k)) < 0.05 * k);
  const small = (s) => { let k = 1; while (k < 6 && !whole(s, k)) k++; return k; };
  const emp = (s) => ratio(s).map((v) => Math.round(v * small(s)));
  const emass = (s) => emp(s).reduce((a, n, i) => a + n * AM[SAMPLE[s].e[i][0]], 0);
  const need = (s) => Math.round(SAMPLE[s].M / emass(s));
  const form = (s, f) => SAMPLE[s].e.map(([x], i) => { const n = emp(s)[i] * f; return x + (n > 1 ? n : ''); }).join('');
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = Object.keys(c).filter((k) => k !== 'samples').map((k) => 'unknown key: ' + k);
    if (!Array.isArray(c.samples) || !c.samples.length || c.samples.length > 6) e.push('samples: 1 to 6 ids');
    else c.samples.forEach((s) => { if (!Object.prototype.hasOwnProperty.call(SAMPLE, s)) e.push(`samples: "${s}" is not one of ${Object.keys(SAMPLE).join(', ')}`); });
    return e;
  }
  const keys = (c) => ({ targets: ['sample:*', 'moles:*', 'by:*', 'times:*', 'times:up', 'times:down', 'units:*', 'units:up', 'units:down'], events: ['moles', 'moles:all', 'divided', 'divided:wrong', 'scaled', 'empirical', 'copies', 'molecular', ...c.samples.map((s) => 'picked:' + s)] });
  const css = `
.ffnd > * { flex: 0 0 auto; }
.ffnd { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.ffnd-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: center; } .ffnd button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 12px; font: inherit; font-weight: 700; cursor: pointer; }
.ffnd button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.ffnd-bar { display: flex; height: 44px; border-radius: 12px; overflow: hidden; border: 1.5px solid #1C1B1A; } .ffnd-bar span { display: grid; place-items: center; font-weight: 800; color: #1C1B1A; border-right: 1px solid #1C1B1A; min-width: 0; overflow: hidden; } .ffnd-bar span:last-child { border: 0; }
.ffnd table { width: 100%; border-collapse: collapse; background: #FFFDF9; color: #1C1B1A; border-radius: 14px; overflow: hidden; } .ffnd th, .ffnd td { padding: 7px 4px; text-align: center; border-bottom: 1px solid #E7E1D6; font-size: 15px; } .ffnd td b { font-size: 17px; } .ffnd td button { padding: 0 6px; font-size: 14px; width: 100%; background: #fff; color: #1C1B1A; } .ffnd tr.now { background: #FBF1D3; }
.ffnd-big { margin: 0; text-align: center; font-size: 24px; font-weight: 800; } .ffnd-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; } .ffnd-note.ok { background: #E4F3EA; color: #1C1B1A; } .ffnd-note.no { background: #FBE6E3; color: #1C1B1A; }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), S = {}; let dead = false;
    const reset = (s) => Object.assign(S, { s, got: [], div: false, bad: '', k: 1, n: 1 }); reset(c.samples[0]);
    const stage = () => (S.got.length < SAMPLE[S.s].e.length ? 1 : !S.div ? 2 : !whole(S.s, S.k) || S.k !== small(S.s) ? 3 : S.n !== need(S.s) ? 4 : 5);
    function draw() {
      const X = SAMPLE[S.s], m = mols(S.s), r = ratio(S.s), st = stage(), f2 = (v) => v.toFixed(2);
      const line = (i, label, cells) => `<tr class="${st === i ? 'now' : ''}"><th scope="row">${label}</th>${cells.map((x) => `<td>${x}</td>`).join('')}</tr>`;
      const step = (k, v) => `<div class="ffnd-row" data-key="${k}"><button type="button" data-key="${k}:down" aria-label="−">−</button><b style="font-size:20px">× ${v}</b><button type="button" data-key="${k}:up" aria-label="+">+</button></div>`;
      const say = { 1: t('Take 100 g, so per cent becomes grams. Divide each mass by the atomic mass.', '100 g लो, तो प्रतिशत ही ग्राम बन जाता है। हर द्रव्यमान को परमाणु द्रव्यमान से भाग दो।'), 2: t('Which number of moles is the smallest? Tap it to divide all by it.', 'सबसे कम मोल किसके हैं? उस पर टैप करो, सबको उसी से भाग देंगे।'), 3: t('Not all whole numbers yet. Multiply all by the same small number.', 'अभी सब पूर्ण संख्या नहीं हैं। सबको एक ही छोटी संख्या से गुणा करो।'), 4: t('Empirical formula found. How many of these units make the molar mass?', 'मूलानुपाती सूत्र मिल गया। ऐसी कितनी इकाइयों से मोलर द्रव्यमान बनता है?'), 5: t('The masses match, so this is the molecular formula.', 'द्रव्यमान मेल खा गया, इसलिए यही आण्विक सूत्र है।') }[st];
      root.innerHTML = `<div class="ffnd"><div class="ffnd-row" role="group" aria-label="${t('Samples', 'नमूने')}">${c.samples.map((s) => `<button type="button" data-key="sample:${s}" aria-pressed="${s === S.s}">${esc(api.t(SAMPLE[s].n))}</button>`).join('')}</div>
        <div class="ffnd-bar" aria-hidden="true">${X.e.map(([x, p]) => `<span style="width:${p}%;background:${COL[x]}">${p >= 7 ? x : ''}</span>`).join('')}</div>
        <table><thead><tr><th></th>${X.e.map(([x]) => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>
        ${line(0, t('In 100 g', '100 g में'), X.e.map(([, p]) => `<b>${p} g</b>`))}
        ${line(1, t('Moles', 'मोल'), X.e.map(([x], i) => (S.got.includes(x) ? `<b>${m[i].toFixed(3)}</b>` : `<button type="button" data-key="moles:${x}">÷ ${AM[x]}</button>`)))}
        ${st > 1 ? line(2, t('Divide by smallest', 'सबसे छोटे से भाग'), X.e.map(([x], i) => (S.div ? `<b>${f2(r[i])}</b>` : `<button type="button" data-key="by:${x}">÷ ${m[i].toFixed(3)}</button>`))) : ''}
        ${st > 2 ? line(3, `× ${S.k}`, r.map((v) => `<b>${whole(S.s, S.k) ? Math.round(v * S.k) : f2(v * S.k)}</b>`)) : ''}</tbody></table>
        ${st === 3 ? step('times', S.k) : ''}
        ${st > 3 ? `<p class="ffnd-big">${sub(form(S.s, 1))} = ${emass(S.s).toFixed(2)} g mol⁻¹</p>${step('units', S.n)}<p class="ffnd-big">${sub(form(S.s, S.n))} = ${(emass(S.s) * S.n).toFixed(2)} g mol⁻¹</p><p class="ffnd-note" style="min-height:0">${t('Measured molar mass', 'नापा हुआ मोलर द्रव्यमान')}: ${X.M} g mol⁻¹</p>` : ''}
        <p class="ffnd-note ${st === 5 ? 'ok' : S.bad ? 'no' : ''}" aria-live="polite">${S.bad ? t('That is not the smallest. Dividing by it would leave a number below 1.', 'यह सबसे छोटी नहीं है। इससे भाग देने पर 1 से छोटी संख्या बचेगी।') : say}</p></div>`;
    }
    function act(k) {
      const [a, v] = k.split(':'), out = [], was = stage(); S.bad = '';
      if (a === 'sample') { reset(v); out.push('picked:' + v); }
      else if (a === 'moles') { if (!S.got.includes(v)) S.got.push(v); out.push('moles'); if (stage() > 1) out.push('moles:all'); }
      else if (a === 'by') { const m = mols(S.s), i = SAMPLE[S.s].e.findIndex((x) => x[0] === v); if (m[i] > Math.min(...m) * 1.01) { S.bad = v; out.push('divided:wrong'); } else { S.div = true; out.push('divided'); } }
      else if (a === 'times') { S.k = Math.max(1, Math.min(6, S.k + (v === 'up' ? 1 : -1))); out.push('scaled'); }
      else if (a === 'units') { S.n = Math.max(1, Math.min(8, S.n + (v === 'up' ? 1 : -1))); out.push('copies'); }
      const st = stage(); if (was < 4 && st >= 4) { out.push('empirical'); api.record(form(S.s, 1)); } if (was < 5 && st === 5) { out.push('molecular'); api.record(form(S.s, S.n)); api.celebrate(); }
      draw(); out.forEach((e) => api.emit(e));
      const b = [...root.querySelectorAll('button')].find((x) => x.dataset.key === k); if (b) b.focus({ preventScroll: true });
    }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead) return; if (!api.allowed(b.dataset.key)) { api.nudge(b.dataset.key); return; } act(b.dataset.key); };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'formulafinder', css, validate, keys, mount, demo: { samples: ['ironoxide', 'chloride', 'glucose'] },
    meta: {
      id: 'formulafinder', colour: '#0369A1', tier: 'medium', name: t2('Formula finder', 'सूत्र खोजो'),
      about: t2('Go from mass per cent to the empirical and molecular formula, step by step.', 'द्रव्यमान प्रतिशत से मूलानुपाती सूत्र और आण्विक सूत्र तक स्टेप-स्टेप पहुँचो।'),
      subjects: 'chemistry 11–12 (percentage composition, empirical and molecular formula, organic analysis)',
      config: '{ samples: [id ×1–6] }. Ids: ' + Object.keys(SAMPLE).join(', '),
      targets: ['sample:<id>', 'moles:<element>', 'by:<element>', 'times:<up|down>', 'units:<up|down>'], events: ['picked:<id>', 'moles', 'moles:all', 'divided', 'divided:wrong', 'scaled', 'empirical', 'copies', 'molecular'],
      notes: 'empirical can fire together with divided when the ratio is already whole; the × k step then does not appear. glucose and aceticacid share one empirical formula.',
    },
  });
})();
