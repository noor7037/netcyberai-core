// Template: Reaction time test. A metre stick drops after a wait the child cannot guess; a tap catches it. The time is
// measured by the device clock and the distance fallen is ½gt² for that same time, so the child's own reaction time can be
// read back from the distance, as in the ruler activity. Tapping early or missing the stick is reported, never scored.
// Config: { tries?: 3-8 (how many results are kept, default 5) }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi }), G = 9.8, LEN = 1; // metres
  const num = (x, d) => x.toFixed(d);
  function validate(c) { if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object']; const e = []; Object.keys(c).forEach((k) => { if (k !== 'tries') e.push('unknown key: ' + k); }); if (c.tries != null && !(Number.isInteger(c.tries) && c.tries >= 3 && c.tries <= 8)) e.push('tries must be 3 to 8'); return e; }
  const keys = () => ({ targets: ['hand', 'clear'], events: ['ready', 'caught', 'caught:3', 'early', 'missed', 'cleared'] });
  const css = `
.rfx { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); max-width: 560px; margin: 0 auto; } .rfx > * { flex: 0 0 auto; }
.rfx svg { width: 100%; display: block; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; }
.rfx button { min-height: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 14px; font: inherit; font-weight: 700; cursor: pointer; }
.rfx button.hand { min-height: 72px; font-size: 20px; background: #C2410C; border-color: #C2410C; color: #fff; touch-action: manipulation; } .rfx button.hand.wait { background: #0F766E; border-color: #0F766E; }
.rfx table { width: 100%; border-collapse: collapse; } .rfx td, .rfx th { border-bottom: 1.5px solid var(--line); padding: 6px 4px; text-align: center; }
.rfx-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), max = c.tries || 5, S = { on: 'idle', d: 0, t0: 0, log: [], n: 0 }; let dead = false, raf = 0, timer = 0;
    root.innerHTML = `<div class="rfx"><svg viewBox="0 0 360 330" role="img" aria-label="${t('A metre stick above an open hand', 'खुले हाथ के ऊपर एक मीटर स्केल')}"></svg><button type="button" class="hand" data-key="hand"></button><p class="rfx-note" aria-live="polite"></p><div class="rfx-t"></div><button type="button" data-key="clear">${t('Clear the results', 'रिज़ल्ट साफ़ करो')}</button></div>`;
    const svg = root.querySelector('svg'), hand = root.querySelector('.hand'), say = (x) => { root.querySelector('.rfx-note').innerHTML = x; };
    const scene = () => { // the stick is 260 units long; its zero mark starts level with the fingers at y = 280
      const y = 280 + S.d * 260; let g = `<g><rect x="160" y="${y - 260}" width="40" height="260" fill="#FBF1D3" stroke="#C2410C" stroke-width="2"/>`;
      for (let i = 0; i <= 20; i++) g += `<path d="M160 ${y - i * 13}h${i % 2 ? 8 : 14}" stroke="#1C1B1A" stroke-width="1.5"/>` + (i % 2 || !i || i === 20 ? '' : `<text x="196" y="${y - i * 13 + 4}" text-anchor="end" font-size="12" font-weight="700" fill="#1C1B1A">${i * 5}</text>`);
      g += `</g><path d="M70 268h72q10 0 10 6t-10 6H70z M290 268h-72q-10 0 -10 6t10 6h72z" fill="#E3EEF9" stroke="#0369A1" stroke-width="2"/><path d="M40 274H340" stroke="#0F766E" stroke-width="1.5" stroke-dasharray="4 5"/>`;
      if (S.on === 'got') g += `<text x="290" y="256" text-anchor="middle" font-size="18" font-weight="700" fill="#C2410C">${num(S.d * 100, 1)} cm</text>`;
      svg.innerHTML = g;
    };
    const panel = () => {
      hand.textContent = api.t(S.on === 'wait' || S.on === 'fall' ? t2('Catch!', 'पकड़ो!') : S.n ? t2('Try again', 'फिर से') : t2('Get ready', 'तैयार')); hand.classList.toggle('wait', S.on === 'wait' || S.on === 'fall');
      const m = S.log.length ? S.log.reduce((a, r) => a + r, 0) / S.log.length : 0;
      root.querySelector('.rfx-t').innerHTML = S.log.length ? `<table><tr><th>${t('Fall d', 'गिरा d')}</th>${S.log.map((r) => `<td>${num(G * r * r * 50, 1)} cm</td>`).join('')}</tr><tr><th>√(2d/g)</th>${S.log.map((r) => `<td>${num(r, 2)} s</td>`).join('')}</tr></table><p class="rfx-note">${t('Mean of your tries:', 'तुम्हारी कोशिशों का औसत:')} ${num(m, 2)} s</p>` : '';
    };
    const fall = () => { if (dead || S.on !== 'fall') return; S.d = G * ((performance.now() - S.t0) / 1000) ** 2 / 2; if (S.d >= LEN) { S.on = 'idle'; S.n++; S.d = 1.2; scene(); panel(); say(t('The stick got past. That happens to everyone. Try again.', 'स्केल निकल गया। सबके साथ होता है। फिर से करो।')); api.emit('missed'); return; } scene(); raf = requestAnimationFrame(fall); };
    const press = (k) => {
      if (k === 'clear') { clearTimeout(timer); cancelAnimationFrame(raf); S.log = []; S.n = 0; S.on = 'idle'; S.d = 0; scene(); panel(); start(); api.emit('cleared'); return; }
      if (S.on === 'wait') { clearTimeout(timer); S.on = 'idle'; panel(); say(t('Too early: the stick had not dropped. Wait until you see it move.', 'जल्दी कर दी: स्केल अभी गिरा नहीं था। हिलता दिखे तब दबाओ।')); api.emit('early'); return; }
      if (S.on === 'fall') { const s = (performance.now() - S.t0) / 1000; cancelAnimationFrame(raf); S.d = Math.min(LEN, G * s * s / 2); S.on = 'got'; S.n++; S.log = [...S.log, s].slice(-max); scene(); panel(); say(t(`The stick fell ${num(S.d * 100, 1)} cm before you caught it. So t = √(2 × ${num(S.d, 3)} ÷ 9.8) = ${num(s, 2)} s.`, `पकड़ने से पहले स्केल ${num(S.d * 100, 1)} cm गिरा। यानी t = √(2 × ${num(S.d, 3)} ÷ 9.8) = ${num(s, 2)} s।`)); api.record(num(s, 2) + ' s'); api.emit('caught'); if (S.log.length >= 3) api.emit('caught:3'); return; }
      S.on = 'wait'; S.d = 0; scene(); panel(); say(t('Keep your finger on the button. Watch the stick, not the button.', 'उँगली बटन पर रखो। स्केल को देखो, बटन को नहीं।')); api.emit('ready');
      timer = setTimeout(() => { if (dead) return; S.on = 'fall'; S.t0 = performance.now(); fall(); }, 1500 + Math.random() * 2000);
    };
    const start = () => say(t('Press once to get ready. When the stick drops, press again to catch it.', 'तैयार होने के लिए एक बार दबाओ। स्केल गिरे तो पकड़ने के लिए फिर दबाओ।'));
    // pointerdown, not click: a click waits for the finger to lift, which would add to the measured time
    const down = (ev) => { const b = ev.target.closest('button[data-key="hand"]'); if (!b || dead || (ev.button != null && ev.button > 0)) return; if (!api.allowed('hand')) { api.nudge('hand'); return; } press('hand'); };
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead) return; const k = b.dataset.key; if (k === 'hand' && ev.detail > 0) return; if (!api.allowed(k)) { api.nudge(k); return; } press(k); };
    root.addEventListener('pointerdown', down); root.addEventListener('click', click); scene(); panel(); start();
    return { destroy() { dead = true; clearTimeout(timer); cancelAnimationFrame(raf); root.removeEventListener('pointerdown', down); root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'reflex', css, validate, keys, mount, demo: { tries: 5 },
    meta: {
      id: 'reflex', colour: '#B42318', tier: 'easy', name: t2('Reaction time test', 'प्रतिक्रिया काल टेस्ट'),
      about: t2('Catch a falling metre stick and work out your own reaction time from how far it fell.', 'गिरता मीटर स्केल पकड़ो और वह कितना गिरा, उससे अपना प्रतिक्रिया काल निकालो।'),
      subjects: 'physics 9–11 (free fall, stopping distance), biology 10–11 (reflex and response), psychology 11, maths 9–11 (mean of real data)',
      config: '{ tries?: 3–8 }', targets: ['hand', 'clear'], events: ['ready', 'caught', 'caught:3', 'early', 'missed', 'cleared'],
      notes: 'The time is the real time between the drop and the press, so it includes a few hundredths of a second of screen delay. The stick falls at the true rate even under reduced motion, because the fall is the measurement.',
    },
  });
})();
