// Template: Guess first, or told first. Some cards ask for a guess before the finding is shown; others show the
// finding first and ask "would you have guessed it?". The lab counts both, so the child can see hindsight at work in
// their own answers. Config:
//   { cards: [{ id, mode: 'guess'|'told', q: {en,hi}, options: [2 texts], answer: 0|1, fact: {en,hi} }] (2-8) }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const bi = (x) => x && typeof x === 'object' && !!x.en && !!x.hi;
  function validate(c) {
    const e = [];
    if (!c || !Array.isArray(c.cards) || c.cards.length < 2 || c.cards.length > 8) return ['cards: 2 to 8'];
    c.cards.forEach((d, i) => {
      if (!/^[a-z0-9-]+$/.test(d.id || '') || !['guess', 'told'].includes(d.mode) || !bi(d.q) || !bi(d.fact)) e.push(`cards[${i}]: id, mode, q and fact`);
      if (!Array.isArray(d.options) || d.options.length !== 2 || !d.options.every(bi) || ![0, 1].includes(d.answer)) e.push(`cards[${i}]: 2 options and answer 0 or 1`);
    });
    if (!['guess', 'told'].every((m) => c.cards.some((d) => d.mode === m))) e.push('need at least one guess card and one told card');
    return e;
  }
  const keys = () => ({ targets: ['opt:*', 'know:*', 'next'], events: ['guessed', 'judged', 'next', 'done'] });
  const css = `
.hs { display: flex; flex-direction: column; gap: 10px; padding: 8px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.hs > * { flex: 0 0 auto; }
.hs button { min-height: 44px; border-radius: 12px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 6px 14px; font: inherit; font-weight: 700; cursor: pointer; }
.hs-card { background: #FFFDF9; color: #1C1B1A; border: 2px solid #E7E1D6; border-radius: 16px; padding: 12px; font-weight: 700; margin: 0; }
.hs-card.told { border-color: #6D28D9; } .hs-card.guess { border-color: #0369A1; }
.hs-fact { margin: 0; padding: 10px 12px; border-radius: 12px; background: #FBF1D3; color: #1C1B1A; font-weight: 600; font-size: 15px; }
.hs-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.hs-tag { margin: 0; font-size: 13px; font-weight: 800; color: var(--ink-2); }`;
  function mount(root, c, api) {
    const T = (x) => esc(api.t(x)), t = (en, hi) => T({ en, hi });
    const S = { i: 0, pick: null, right: 0, knew: 0, over: false };
    const G = c.cards.filter((d) => d.mode === 'guess').length, K = c.cards.length - G;
    const btn = (k, h) => `<button type="button" data-key="${k}">${h}</button>`;
    function draw() {
      const d = c.cards[S.i];
      let h;
      if (S.over) {
        h = `<div class="hs-card" aria-live="polite">${t('Guessing blind, you were right', 'बिना जाने अंदाज़ा लगाकर तुम सही रहे')}: ${S.right} / ${G}<br>${t('After hearing the result, you said “I would have known”', 'रिज़ल्ट सुनने के बाद तुमने कहा “मुझे पता होता”')}: ${S.knew} / ${K}</div>
          <p class="hs-fact">${S.knew / K > S.right / G ? t('“I knew it” came more often than your blind guesses were right. That is how hindsight can feel.', '“मुझे पता था” उतनी बार से ज़्यादा आया जितनी बार बिना जाने तुम्हारे अंदाज़े सही थे। पीछे मुड़कर देखना ऐसा ही लगता है।') : t('Today your “I knew it” did not run ahead of your blind guesses. Keep watching for it.', 'आज तुम्हारा “मुझे पता था” अंदाज़ों से आगे नहीं गया। आगे भी इस पर नज़र रखना।')} ${t('A few cards only show the idea; they do not prove it.', 'इतने कम कार्ड सिर्फ़ बात दिखाते हैं, साबित नहीं करते।')}</p>`;
      } else {
        const told = d.mode === 'told', shown = S.pick != null;
        h = `<p class="hs-tag">${S.i + 1} / ${c.cards.length} · ${told ? t('Told first', 'पहले बताया') : t('Guess first', 'पहले अंदाज़ा')}</p><p class="hs-card ${d.mode}">${T(d.q)}</p>`;
        if (told) h += `<p class="hs-fact">${T(d.fact)}</p>${shown ? '' : `<b>${t('Would you have guessed this?', 'क्या तुम यह पहले से बता देते?')}</b><div class="hs-row">${btn('know:yes', t('Yes, I knew', 'हाँ, पता था'))}${btn('know:no', t('Not sure', 'पक्का नहीं'))}</div>`}`;
        else h += shown ? `<p class="hs-fact" aria-live="polite">${S.pick === d.answer ? t('Your guess matched.', 'तुम्हारा अंदाज़ा मिला।') : t('The finding was different.', 'खोज कुछ और निकली।')} ${T(d.fact)}</p>` : `<div class="hs-row">${d.options.map((o, j) => btn('opt:' + j, T(o))).join('')}</div>`;
        if (shown) h += btn('next', S.i < c.cards.length - 1 ? t('Next card', 'अगला कार्ड') : t('See my result', 'मेरा रिज़ल्ट देखो'));
      }
      root.innerHTML = `<div class="hs">${h}</div>`;
    }
    const click = (ev) => {
      const b = ev.target.closest('button[data-key]'); if (!b) return;
      const k = b.dataset.key;
      if (!api.allowed(k)) { api.nudge(k); return; }
      const out = [], d = c.cards[S.i];
      if (k.startsWith('opt:')) { S.pick = +k.slice(4); if (S.pick === d.answer) S.right++; out.push('guessed'); }
      else if (k.startsWith('know:')) { S.pick = k; if (k === 'know:yes') S.knew++; out.push('judged'); }
      else if (k === 'next') {
        S.pick = null; out.push('next');
        if (S.i < c.cards.length - 1) S.i++; else { S.over = true; out.push('done'); api.record(`blind ${S.right}/${G}, knew-after ${S.knew}/${K}`); }
      }
      draw(); out.forEach((e) => api.emit(e));
    };
    root.addEventListener('click', click); draw();
    return { destroy() { root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'hindsight', css, validate, keys, mount,
    demo: { cards: [{ id: 'a', mode: 'guess', q: t2('Is a full week or one night of study better for remembering?', 'याद रखने के लिए हफ़्ते भर पढ़ना बेहतर या एक रात?'), options: [t2('A week', 'हफ़्ते भर'), t2('One night', 'एक रात')], answer: 0, fact: t2('Spreading study out usually helps memory.', 'पढ़ाई को फैलाने से आम तौर पर याद बेहतर रहती है।') }, { id: 'b', mode: 'told', q: t2('Testing yourself and re-reading', 'ख़ुद का टेस्ट और दोबारा पढ़ना'), options: [t2('Testing', 'टेस्ट'), t2('Re-reading', 'दोबारा पढ़ना')], answer: 0, fact: t2('Testing yourself usually helps more than re-reading.', 'ख़ुद का टेस्ट लेना आम तौर पर दोबारा पढ़ने से ज़्यादा मदद करता है।') }] },
    meta: {
      id: 'hindsight', colour: '#C2410C', tier: 'light', name: t2('Guess first', 'पहले अंदाज़ा'),
      about: t2('Guess some findings blind, hear others first, and compare how sure you felt.', 'कुछ खोजों का अंदाज़ा लगाओ, कुछ पहले सुनो, और अपना भरोसा मिलाओ।'),
      subjects: 'psychology, social science (common sense against evidence, hindsight)', config: "{ cards: [{ id, mode: 'guess'|'told', q, options: [2], answer, fact }] (2-8) }",
      targets: ['opt:*', 'know:*', 'next'], events: ['guessed', 'judged', 'next', 'done'],
      notes: 'The lab author supplies the findings; they must be true to the source. The summary says a few cards do not prove hindsight bias.',
    },
  });
})();
