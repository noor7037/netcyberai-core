// Template: Word and ink. A real reaction-time experiment with two rounds: in round 1 each colour word is printed in
// its own colour, in round 2 in a different colour. The child taps the INK colour. The lab times both rounds and
// compares the child's own two averages. Colours are chosen to stay apart for most kinds of colour vision. Config:
//   { trials: 6-20 }   (words per round)
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const C = [['blue', '#0369A1', t2('BLUE', 'नीला')], ['orange', '#E8702A', t2('ORANGE', 'नारंगी')], ['purple', '#6D28D9', t2('PURPLE', 'बैंगनी')], ['black', '#1C1B1A', t2('BLACK', 'काला')]];
  const validate = (c) => (c && Number.isInteger(c.trials) && c.trials >= 6 && c.trials <= 20 && Object.keys(c).length === 1 ? [] : ['config is { trials: 6 to 20 }']);
  const keys = () => ({ targets: ['ink:*', 'again'], events: ['started:match', 'started:clash', 'done:match', 'done:clash'] });
  const css = `
.stp { display: flex; flex-direction: column; gap: 8px; padding: 8px; color: var(--ink); font-family: var(--font-body, sans-serif); text-align: center; }
.stp > * { flex: 0 0 auto; }
.stp-card { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 16px; min-height: 86px; display: grid; place-items: center; font-weight: 800; color: #1C1B1A; padding: 6px 10px; }
.stp-word { font-size: 40px; }
.stp-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.stp button { min-height: 48px; border-radius: 12px; border: 1.5px solid #E7E1D6; background: #FFFDF9; color: #1C1B1A; font: inherit; font-weight: 700; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; padding: 4px; }
.stp i { width: 26px; height: 10px; border-radius: 5px; display: block; }
.stp-res { display: grid; gap: 6px; text-align: left; }
.stp-bar { display: flex; align-items: center; gap: 6px; font-weight: 700; font-size: 14px; }
.stp-bar span:first-child { width: 92px; } .stp-bar b { display: block; height: 18px; border-radius: 6px; }
.stp-note { margin: 0; padding: 8px 10px; border-radius: 12px; background: var(--sunk); font-weight: 600; font-size: 14px; }`;
  function mount(root, c, api) {
    const T = (x) => esc(api.t(x)), t = (en, hi) => T({ en, hi });
    let S;
    const reset = () => { S = { round: 0, list: [], n: -1, t0: 0, ms: [], err: [0, 0], miss: false }; };
    const make = (clash) => {
      const out = []; let last = -1;
      for (let i = 0; i < c.trials; i++) {
        let w; do { w = Math.floor(Math.random() * 4); } while (w === last); last = w;
        out.push({ word: w, ink: clash ? (w + 1 + Math.floor(Math.random() * 3)) % 4 : w });
      }
      return out;
    };
    function result() {
      const [a, b] = S.ms, d = b - a, max = Math.max(a, b);
      const bar = (l, v, col) => `<div class="stp-bar"><span>${l}</span><b style="width:${Math.round((v / max) * 45)}%;background:${col}"></b>${(v / 1000).toFixed(2)} s</div>`;
      const say = d > a * 0.05 ? t('Today you were slower when word and ink clashed. Your data supports the hypothesis.', 'आज शब्द और स्याही टकराने पर तुम धीमे रहे। तुम्हारा डेटा परिकल्पना का साथ देता है।')
        : t('Today your two averages show no clear slowing. That is a result too. A scientist would repeat the test with more people.', 'आज तुम्हारे दोनों औसत में साफ़ धीमापन नहीं दिखा। यह भी एक रिज़ल्ट है। वैज्ञानिक और लोगों पर दोबारा टेस्ट करेगा।');
      return `<div class="stp-res" aria-live="polite"><b>${t('Average time per word', 'हर शब्द पर औसत समय')}</b>${bar(t('Matching', 'मेल वाले'), a, '#0F766E')}${bar(t('Clashing', 'टकराव वाले'), b, '#B42318')}<div>${t('Wrong taps', 'ग़लत टैप')}: ${S.err[0]} / ${S.err[1]}</div></div><p class="stp-note">${say}</p><button type="button" data-key="again">${t('Run again', 'फिर से करो')}</button>`;
    }
    function draw() {
      let h;
      if (S.round === 2) h = result();
      else {
        const x = S.list[S.n];
        h = `<p class="stp-note">${t('Round', 'राउंड')} ${S.round + 1} / 2 · ${t('Tap the colour of the ink, not the word.', 'स्याही का रंग टैप करो, शब्द नहीं।')}</p>
          <div class="stp-card" aria-live="polite">${x ? `<span class="stp-word" style="color:${C[x.ink][1]}">${T(C[x.word][2])}</span>` : `<span>${t('Ready? Tap any colour to start.', 'तैयार? शुरू करने के लिए कोई भी रंग टैप करो।')}</span>`}</div>
          <small>${x ? `${S.n + 1} / ${c.trials}${S.miss ? ' · ' + t('Look at the ink again', 'स्याही फिर देखो') : ''}` : '&nbsp;'}</small>
          <div class="stp-row">${C.map((k) => `<button type="button" data-key="ink:${k[0]}"><i style="background:${k[1]}"></i>${T(k[2])}</button>`).join('')}</div>`;
      }
      root.innerHTML = `<div class="stp">${h}</div>`;
    }
    const click = (ev) => {
      const b = ev.target.closest('button[data-key]'); if (!b) return;
      const k = b.dataset.key;
      if (!api.allowed(k)) { api.nudge(k); return; }
      const out = [], name = ['match', 'clash'][S.round];
      if (k === 'again') reset();
      else if (S.n < 0) { S.list = make(S.round === 1); S.n = 0; S.t0 = performance.now(); out.push('started:' + name); }
      else if (C[S.list[S.n].ink][0] !== k.slice(4)) { S.err[S.round]++; S.miss = true; }
      else {
        S.miss = false; S.n++;
        if (S.n >= c.trials) {
          S.ms[S.round] = (performance.now() - S.t0) / c.trials;
          api.record(name + ': ' + (S.ms[S.round] / 1000).toFixed(2) + ' s');
          out.push('done:' + name); S.round++; S.n = -1; S.list = [];
        }
      }
      draw(); out.forEach((e) => api.emit(e));
    };
    reset(); root.addEventListener('click', click); draw();
    return { destroy() { root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'stroop', css, validate, keys, mount, demo: { trials: 8 },
    meta: {
      id: 'stroop', colour: '#0369A1', tier: 'medium', name: t2('Word and ink', 'शब्द और स्याही'),
      about: t2('Time yourself naming ink colours when the word agrees and when it clashes.', 'शब्द से मेल और टकराव में स्याही का रंग पहचानने का अपना समय नापो।'),
      subjects: 'psychology 11–12 (experiment, attention, reaction time)', config: '{ trials: 6-20 }',
      targets: ['ink:*', 'again'], events: ['started:match', 'started:clash', 'done:match', 'done:clash'],
      notes: 'Times are measured in the browser. Compares only the child’s own two rounds; no norms, no score about the person.',
    },
  });
})();
