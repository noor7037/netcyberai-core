// Template: Two lights. Two small dots light up in turn. The child picks how long the gap is and reports what they
// see: two lights blinking in turn, one light moving, or both on together. Nothing is marked right or wrong: the
// report is the data. The lights are small and soft, start only on a tap, and can be stopped. Config:
//   { gaps: [2-4 different whole numbers of milliseconds, 100 to 1500] }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const SEE = [['turns', t2('Two dots taking turns', 'दो बिंदु बारी-बारी')], ['move', t2('One dot moving', 'एक बिंदु चलता हुआ')], ['both', t2('Both on together', 'दोनों साथ जलते')]];
  const validate = (c) => (c && Array.isArray(c.gaps) && c.gaps.length >= 2 && c.gaps.length <= 4 && new Set(c.gaps).size === c.gaps.length && c.gaps.every((g) => Number.isInteger(g) && g >= 100 && g <= 1500) && Object.keys(c).length === 1 ? [] : ['config is { gaps: 2 to 4 numbers from 100 to 1500 }']);
  const keys = (c) => ({ targets: [...(c.gaps || []).map((_, i) => 'gap:' + i), 'gap:*', 'see:*', 'stop'], events: ['started', 'reported', 'reported:all', 'stopped'] });
  const css = `
.fm { display: flex; flex-direction: column; gap: 8px; padding: 8px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.fm > * { flex: 0 0 auto; }
.fm button { min-height: 44px; border-radius: 12px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 4px 10px; font: inherit; font-weight: 700; cursor: pointer; }
.fm button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.fm svg { width: 100%; max-height: 110px; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 16px; }
.fm-row { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; } .fm-row button { flex: 1 1 90px; }
.fm-t { width: 100%; border-collapse: collapse; font-size: 14px; } .fm-t td { border-bottom: 1px solid var(--line); padding: 4px; }
.fm-note { margin: 0; padding: 6px 10px; border-radius: 12px; background: var(--sunk); font-weight: 600; font-size: 14px; }`;
  function mount(root, c, api) {
    const T = (x) => esc(api.t(x)), t = (en, hi) => T({ en, hi });
    const S = { g: null, on: 0, seen: {} };
    let timer = null;
    const halt = () => { clearInterval(timer); timer = null; };
    const light = () => root.querySelectorAll('.fm-dot').forEach((d, i) => d.setAttribute('fill', timer && i === S.on ? '#E8702A' : '#E7E1D6'));
    function draw() {
      const rows = c.gaps.map((g, i) => (S.seen[i] ? `<tr><td>${g} ms</td><td>${T(SEE.find((x) => x[0] === S.seen[i])[1])}</td></tr>` : '')).join('');
      root.innerHTML = `<div class="fm"><svg viewBox="0 0 300 90" role="img" aria-label="${t('Two small lights', 'दो छोटी बत्तियाँ')}"><circle class="fm-dot" cx="120" cy="45" r="13" fill="#E7E1D6"/><circle class="fm-dot" cx="180" cy="45" r="13" fill="#E7E1D6"/></svg>
        <div class="fm-row">${c.gaps.map((g, i) => `<button type="button" data-key="gap:${i}" aria-pressed="${S.g === i}">${t('Gap', 'अंतर')} ${g} ms</button>`).join('')}<button type="button" data-key="stop">${t('Stop', 'रोको')}</button></div>
        ${S.g == null ? `<p class="fm-note">${t('Pick a gap to start. If blinking lights trouble you, skip this lab.', 'शुरू करने के लिए एक अंतर चुनो। टिमटिमाती बत्ती से परेशानी हो तो यह लैब छोड़ दो।')}</p>` : `<p class="fm-note">${t('What do you see? There is no wrong answer.', 'तुम्हें क्या दिखता है? कोई जवाब ग़लत नहीं है।')}</p><div class="fm-row">${SEE.map(([k, l]) => `<button type="button" data-key="see:${k}" aria-pressed="${S.seen[S.g] === k}">${T(l)}</button>`).join('')}</div>`}
        ${rows ? `<table class="fm-t" aria-live="polite">${rows}</table>` : ''}</div>`;
      light();
    }
    const click = (ev) => {
      const b = ev.target.closest('button[data-key]'); if (!b) return;
      const k = b.dataset.key;
      if (!api.allowed(k)) { api.nudge(k); return; }
      const out = [];
      if (k.startsWith('gap:')) { halt(); S.g = +k.slice(4); S.on = 0; timer = setInterval(() => { S.on = 1 - S.on; light(); }, c.gaps[S.g]); out.push('started'); }
      else if (k === 'stop') { halt(); out.push('stopped'); }
      else if (S.g != null) {
        S.seen[S.g] = k.slice(4); out.push('reported'); api.record(c.gaps[S.g] + ' ms: ' + k.slice(4));
        if (Object.keys(S.seen).length === c.gaps.length) out.push('reported:all');
      }
      draw(); out.forEach((e) => api.emit(e));
    };
    root.addEventListener('click', click); draw();
    return { destroy() { halt(); root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'flashmotion', css, validate, keys, mount, demo: { gaps: [120, 300, 900] },
    meta: {
      id: 'flashmotion', colour: '#E8702A', tier: 'medium', name: t2('Two lights', 'दो बत्तियाँ'),
      about: t2('Change the gap between two blinking dots and report whether you see movement.', 'दो टिमटिमाते बिंदुओं के बीच का अंतर बदलो और बताओ कि चाल दिखी या नहीं।'),
      subjects: 'psychology 11–12 (Gestalt, apparent motion, introspection)', config: '{ gaps: [2-4 ms values, 100-1500] }',
      targets: ['gap:*', 'see:*', 'stop'], events: ['started', 'reported', 'reported:all', 'stopped'],
      notes: 'What is seen differs between people and screens, so no report is marked. Dots are small; starts only on a tap.',
    },
  });
})();
