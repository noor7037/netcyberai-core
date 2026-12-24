// Template: Equation picker. The skill of choosing a formula: read a problem, sort the quantities into known, asked and
// not needed, then pick the equation that leaves out the one that is not needed. Every answer is worked out in code from
// the chosen law, and a wrong equation says which unknown blocks it. Families of equations are listed in FAM, so a new
// family (rotation, gases, waves) needs only data. Config: { family: 'motion', problems: [1-6 ids of its problems] }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const num = (x) => String(Number(x.toPrecision(3))).replace('-', '−');
  const FAM = {
    motion: {
      q: { v0: ['v₀', 'm/s', t2('starting velocity', 'शुरुआती वेग')], v: ['v', 'm/s', t2('final velocity', 'आख़िरी वेग')], a: ['a', 'm/s²', t2('acceleration', 'त्वरण')], t: ['t', 's', t2('time', 'समय')], x: ['x', 'm', t2('displacement', 'विस्थापन')] },
      eq: { noX: ['v = v₀ + at', 'x'], noV: ['x = v₀t + ½at²', 'v'], noT: ['v² = v₀² + 2ax', 't'], noA: ['x = ½(v + v₀)t', 'a'] },
      // each problem: known values, what is asked, which quantity is neither, and the solution
      p: {
        scooter: { k: { v0: 0, a: 2, t: 6 }, ask: 'v', f: (k) => k.v0 + k.a * k.t, w: 'v = 0 + 2 × 6', s: t2('A scooter starts from rest and speeds up at 2 m/s² for 6 s. How fast is it going?', 'एक स्कूटर रुकी हालत से चलकर 6 s तक 2 m/s² से तेज़ होता है। उसका वेग कितना हो गया?') },
        train: { k: { v0: 10, a: 0.5, t: 20 }, ask: 'x', f: (k) => k.v0 * k.t + k.a * k.t * k.t / 2, w: 'x = 10 × 20 + ½ × 0.5 × 20²', s: t2('A train moving at 10 m/s speeds up at 0.5 m/s² for 20 s. How far does it go in this time?', '10 m/s से चलती ट्रेन 20 s तक 0.5 m/s² से तेज़ होती है। इतने समय में वह कितनी दूर जाती है?') },
        highway: { k: { v0: 35, v: 0, x: 200 }, ask: 'a', f: (k) => (k.v * k.v - k.v0 * k.v0) / (2 * k.x), w: 'a = (0² − 35²) ÷ (2 × 200)', s: t2('A car at 126 km/h (35 m/s) stops within 200 m. What is its acceleration?', '126 km/h (35 m/s) से चलती कार 200 m में रुक जाती है। उसका त्वरण कितना है?') },
        highwaytime: { k: { v0: 35, v: 0, x: 200 }, ask: 't', f: (k) => 2 * k.x / (k.v + k.v0), w: 't = 2 × 200 ÷ (0 + 35)', s: t2('The same car, 35 m/s to rest in 200 m. How long does it take to stop?', 'वही कार, 35 m/s से 200 m में रुकती है। रुकने में कितना समय लगता है?') },
        ball: { k: { v0: 20, v: 0, a: -10 }, ask: 'x', f: (k) => (k.v * k.v - k.v0 * k.v0) / (2 * k.a), w: 'x = (0² − 20²) ÷ (2 × (−10))', s: t2('A ball is thrown up at 20 m/s. Up is positive and a = −10 m/s². How high does it rise?', 'गेंद 20 m/s से ऊपर फेंकी जाती है। ऊपर धनात्मक है और a = −10 m/s²। वह कितना ऊपर जाती है?') },
        metro: { k: { v0: 0, v: 20, t: 25 }, ask: 'x', f: (k) => (k.v + k.v0) * k.t / 2, w: 'x = ½ × (20 + 0) × 25', s: t2('A metro train goes steadily from rest to 20 m/s in 25 s. What distance does it cover?', 'मेट्रो ट्रेन रुकी हालत से 25 s में एक जैसी तेज़ी से 20 m/s तक पहुँचती है। वह कितनी दूरी तय करती है?') },
      },
    },
  };
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = []; Object.keys(c).forEach((k) => { if (!['family', 'problems'].includes(k)) e.push('unknown key: ' + k); });
    if (!own(FAM, c.family)) return e.concat('family must be ' + Object.keys(FAM).join(', '));
    const P = FAM[c.family].p; if (!Array.isArray(c.problems) || !c.problems.length || c.problems.length > 6 || new Set(c.problems).size !== c.problems.length || !c.problems.every((x) => own(P, x))) e.push('problems: 1 to 6 different ids of ' + Object.keys(P).join(', '));
    return e;
  }
  const keys = (c) => { const F = FAM[c.family]; return { targets: [...c.problems.map((p) => 'problem:' + p), 'problem:*', ...Object.keys(F.q).map((q) => 'unused:' + q), 'unused:*', ...Object.keys(F.eq).map((q) => 'eq:' + q), 'eq:*'], events: [...c.problems.flatMap((p) => ['opened:' + p, 'solved:' + p]), 'unused:right', 'unused:wrong', 'eq:right', 'eq:wrong'] }; };
  const css = `
.eqp { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); max-width: 640px; margin: 0 auto; } .eqp > * { flex: 0 0 auto; }
.eqp-row { display: flex; flex-wrap: wrap; gap: 8px; }
.eqp button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 6px 14px; font: inherit; font-weight: 700; cursor: pointer; }
.eqp button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.eqp-p { margin: 0; padding: 14px; border-radius: 18px; background: #FFFDF9; border: 1.5px solid #E7E1D6; color: #1C1B1A; font-size: 17px; font-weight: 600; }
.eqp-q { display: grid; grid-template-columns: repeat(auto-fit, minmax(98px, 1fr)); gap: 8px; } .eqp-q button { display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 13px; padding: 8px 4px; color: #1C1B1A; background: #FFFDF9; } .eqp-q b { font-size: 20px; }
.eqp-q .known { background: #E3EEF9; border-color: #0369A1; } .eqp-q .ask { background: #FBF1D3; border-color: #C2410C; } .eqp-q .off { background: #FBE6E3; border-color: #B42318; border-style: dashed; }
.eqp-e { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; } .eqp-e button { font-size: 18px; min-height: 54px; }
.eqp-h { margin: 0; font-weight: 700; } .eqp-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; } .eqp-note.ok { background: #E4F3EA; color: #1C1B1A; } .eqp-note.no { background: #FBE6E3; color: #1C1B1A; } .eqp-note b { font-size: 18px; }`;
  function mount(root, c, api) {
    const F = FAM[c.family], t = (en, hi) => esc(api.t({ en, hi })), T = (x) => esc(api.t(x)); let dead = false;
    const S = { p: c.problems[0], off: null, eq: null, msg: '', cls: '' };
    const spare = (P) => Object.keys(F.q).find((q) => !own(P.k, q) && q !== P.ask);
    const fresh = () => { S.off = S.eq = null; S.cls = ''; S.msg = t('Blue is given, yellow is asked. Tap the one quantity that is neither.', 'नीली राशियाँ दी हैं, पीली पूछी है। वह एक राशि चुनो जो दोनों में नहीं है।'); };
    const draw = () => {
      const P = F.p[S.p];
      root.innerHTML = `<div class="eqp"><div class="eqp-row" role="group" aria-label="${t('Problems', 'सवाल')}">${c.problems.map((x, i) => `<button type="button" data-key="problem:${x}" aria-pressed="${x === S.p}">${t('Problem', 'सवाल')} ${i + 1}</button>`).join('')}</div>
        <p class="eqp-p">${T(P.s)}</p>
        <div class="eqp-q">${Object.entries(F.q).map(([id, q]) => { const kn = own(P.k, id), as = id === P.ask; return `<button type="button" data-key="unused:${id}" class="${kn ? 'known' : as ? 'ask' : S.off === id ? 'off' : ''}"><b>${q[0]}</b><span>${T(q[2])}</span><span>${kn ? num(P.k[id]) + ' ' + q[1] : as ? '= ?' : S.off === id ? t('not needed', 'नहीं चाहिए') : '–'}</span></button>`; }).join('')}</div>
        ${S.off ? `<p class="eqp-h">${t('Which equation does not have it?', 'किस समीकरण में यह राशि नहीं है?')}</p><div class="eqp-e">${Object.entries(F.eq).map(([id, e]) => `<button type="button" data-key="eq:${id}" aria-pressed="${S.eq === id}">${e[0]}</button>`).join('')}</div>` : ''}
        <p class="eqp-note ${S.cls}" aria-live="polite">${S.msg}</p></div>`;
    };
    const click = (ev) => {
      const b = ev.target.closest('button[data-key]'); if (!b || dead) return; const k = b.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; }
      const [a, id] = k.split(':'), P = F.p[S.p], out = [];
      if (a === 'problem') { S.p = id; fresh(); out.push('opened:' + id); }
      else if (a === 'unused') {
        if (id === spare(P)) { S.off = id; S.cls = 'ok'; S.msg = t(`Right. ${F.q[id][0]} is not given and not asked.`, `सही। ${F.q[id][0]} न दी है, न पूछी है।`); out.push('unused:right'); }
        else { S.cls = 'no'; S.msg = own(P.k, id) ? t('This one is given in the problem, so you will use it.', 'यह सवाल में दी हुई है, इसलिए काम आएगी।') : t('This is the one you have to find.', 'यही तो निकालनी है।'); out.push('unused:wrong'); }
      } else {
        const e = F.eq[id]; S.eq = id;
        if (e[1] === spare(P)) { const val = P.f(P.k), u = F.q[P.ask]; S.cls = 'ok'; S.msg = `${esc(P.w)}<br><b>${u[0]} = ${num(val)} ${u[1]}</b>`; out.push('eq:right', 'solved:' + S.p); api.record(`${S.p}: ${num(val)} ${u[1]}`); api.celebrate(); }
        else { S.cls = 'no'; const u = F.q[spare(P)][0]; S.msg = e[1] === P.ask ? t(`This equation does not contain ${F.q[P.ask][0]}, the quantity you want.`, `इस समीकरण में ${F.q[P.ask][0]} है ही नहीं, जो तुम्हें निकालनी है।`) : t(`This equation also needs ${u}, and you do not know it.`, `इस समीकरण में ${u} भी चाहिए, जो तुम्हें पता नहीं।`); out.push('eq:wrong'); }
      }
      draw(); out.forEach((x) => api.emit(x)); const f = root.querySelector(`[data-key="${k}"]`); if (f) f.focus({ preventScroll: true });
    };
    root.addEventListener('click', click); fresh(); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'eqpick', css, validate, keys, mount, demo: { family: 'motion', problems: ['scooter', 'train', 'highway'] },
    meta: {
      id: 'eqpick', colour: '#C2410C', tier: 'easy', name: t2('Equation picker', 'समीकरण चुनो'),
      about: t2('Sort what is given, asked and not needed, then pick the one equation that solves the problem.', 'देखो क्या दिया है, क्या पूछा है और क्या नहीं चाहिए, फिर वह समीकरण चुनो जिससे सवाल हल हो।'),
      subjects: 'physics 9–11 (equations of motion); other families can be added as data',
      config: "{ family: 'motion', problems: [id ×1–6] }. Problems: " + Object.keys(FAM.motion.p).join(', '),
      targets: ['problem:<id>', 'unused:<quantity>', 'unused:*', 'eq:<id>', 'eq:*'], events: ['opened:<id>', 'unused:right', 'unused:wrong', 'eq:right', 'eq:wrong', 'solved:<id>'],
      notes: 'Answers are computed from the chosen law. Quantities: v0, v, a, t, x. Equations: noX, noV, noT, noA, named by the quantity each leaves out.',
    },
  });
})();
