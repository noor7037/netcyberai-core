// Template: Base-60 bench. The child builds the square root of a number one base-60 place at a time, always taking the
// biggest digit whose square does not pass the number. The arithmetic is exact (whole numbers), so the digits are the
// true ones: for 2 they are 1;24,51,10, as on the Mesopotamian tablets. The method is a way to check the digits, not a
// claim about how the scribes found them. Config: { square: 2|3|5, places: 1–3 }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const SQ = [2, 3, 5];

  function validate(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    Object.keys(c).forEach((k) => { if (!['square', 'places'].includes(k)) e.push('unknown key: ' + k); });
    if (!SQ.includes(c.square)) e.push('square: 2, 3 or 5');
    if (![1, 2, 3].includes(c.places)) e.push('places: 1, 2 or 3');
    return e;
  }
  // whole-number test: is (num / 60^k)^2 at most n?
  const fits = (num, k, n) => num * num <= n * 60 ** (2 * k);
  function digits(n, places) {
    let num = Math.floor(Math.sqrt(n));
    const out = [];
    for (let k = 1; k <= places; k++) { let d = 0; while (d < 59 && fits(num * 60 + d + 1, k, n)) d++; num = num * 60 + d; out.push(d); }
    return out;
  }
  function keys(c) {
    const p = (c && c.places) || 3;
    return { targets: ['digit', 'reset'], events: ['moved', 'over', 'done'].concat(Array.from({ length: p }, (_, i) => 'locked:' + (i + 1))) };
  }

  const css = `
.sexagesimal > * { flex: 0 0 auto; }
.sexagesimal { display: flex; flex-direction: column; gap: 12px; padding: 12px; }
.sexagesimal p { margin: 0; }
.sexagesimal-ask { font-weight: 700; font-size: 17px; }
.sexagesimal-num { font-size: 24px; font-weight: 800; text-align: center; overflow-wrap: anywhere; }
.sexagesimal-sum { text-align: center; font-weight: 700; overflow-wrap: anywhere; }
.sexagesimal-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: center; }
.sexagesimal input { width: 100%; min-height: 44px; accent-color: #6D28D9; }
.sexagesimal button { min-height: 48px; min-width: 56px; border-radius: 999px; border: 2px solid #6D28D9; background: #FFFDF9; color: #1C1B1A; font-weight: 800; font-size: 18px; padding: 0 16px; cursor: pointer; }
.sexagesimal-note { padding: 10px 12px; border-radius: 12px; background: #EFE9FB; color: #1C1B1A; font-weight: 600; }
.sexagesimal-note.no { background: #FBE6E3; }
`;

  function mount(root, c, api) {
    const t = (en, hi) => api.t({ en, hi });
    const n = c.square, root0 = Math.floor(Math.sqrt(n)), right = digits(n, c.places);
    let locked = [], d = 0;
    function draw(focus) {
      const done = locked.length >= c.places, k = locked.length + 1;
      const all = done ? locked : locked.concat(d);
      const value = root0 + all.reduce((s, x, i) => s + x / 60 ** (i + 1), 0);
      const over = !done && !fits(all.reduce((s, x) => s * 60 + x, root0), k, n);
      const shown = `${root0};${all.join(',')}`;
      const sum = `${root0} ` + all.map((x, i) => `+ ${x}/60${['', '²', '³'][i]}`).join(' ');
      root.innerHTML = `<div class="sexagesimal">
        <p class="sexagesimal-ask">${done ? esc(t('Every place is filled.', 'हर स्थान भर गया।')) : esc(t(`Place ${k} of ${c.places}: find the biggest digit whose square does not pass ${n}.`, `स्थान ${k} (कुल ${c.places}): सबसे बड़ा अंक खोजो जिसका वर्ग ${n} से आगे न जाए।`))}</p>
        <p class="sexagesimal-num">${shown}</p><p class="sexagesimal-sum">${sum} = ${value.toFixed(8)}</p>
        <p class="sexagesimal-sum">${esc(t('Its square', 'इसका वर्ग'))} = ${(value * value).toFixed(8)}</p>
        ${done ? '' : `<div data-key="digit"><input type="range" min="0" max="59" step="1" value="${d}" data-slider aria-label="${esc(t('Digit from 0 to 59', '0 से 59 तक अंक'))}"><div class="sexagesimal-row"><button type="button" data-step="-1" aria-label="${esc(t('One less', 'एक कम'))}">−1</button><b>${esc(t('digit', 'अंक'))}: ${d}</b><button type="button" data-step="1" aria-label="${esc(t('One more', 'एक ज़्यादा'))}">+1</button></div></div>`}
        <p class="sexagesimal-note ${over ? 'no' : ''}" aria-live="polite">${esc(done ? t(`The square root of ${n} is about ${Math.sqrt(n).toFixed(8)}. Your base-60 places come very close.`, `${n} का वर्गमूल लगभग ${Math.sqrt(n).toFixed(8)} है। 60 के आधार वाले तुम्हारे स्थान बहुत पास पहुँचते हैं।`) : over ? t('Too big: the square has passed the number. Come down.', 'बड़ा हो गया: वर्ग संख्या से आगे निकल गया। नीचे आओ।') : t('The square is still not past the number. Can a bigger digit fit?', 'वर्ग अभी संख्या से आगे नहीं गया। क्या इससे बड़ा अंक आ सकता है?'))}</p>
        <div class="sexagesimal-row"><button type="button" data-key="reset">${esc(t('Start again', 'फिर से शुरू करो'))}</button></div></div>`;
      if (focus) { const el = root.querySelector(focus); if (el) el.focus(); }
    }
    function set(v, focus) {
      if (locked.length >= c.places) return;
      d = Math.max(0, Math.min(59, v));
      const k = locked.length + 1, num = locked.reduce((s, x) => s * 60 + x, root0) * 60 + d;
      const over = !fits(num, k, n);
      if (d === right[k - 1]) {
        locked.push(d); d = 0; api.record(`fixed base-60 place ${k} of the square root of ${n}`);
        draw(focus); api.emit('locked:' + k);
        if (locked.length === c.places) { api.emit('done'); api.celebrate(); }
        return;
      }
      draw(focus); api.emit(over ? 'over' : 'moved');
    }
    const gate = () => { if (api.allowed('digit')) return true; api.nudge('digit'); return false; };
    function onClick(ev) {
      const b = ev.target.closest('[data-step]');
      if (b) { if (gate()) set(d + +b.dataset.step, `[data-step="${b.dataset.step}"]`); return; }
      if (ev.target.closest('[data-key="reset"]')) { if (!api.allowed('reset')) { api.nudge('reset'); return; } locked = []; d = 0; draw(); }
    }
    function onChange(ev) {
      if (!ev.target.matches('[data-slider]')) return;
      if (gate()) set(+ev.target.value, '[data-slider]'); else ev.target.value = d;
    }
    root.addEventListener('click', onClick);
    root.addEventListener('change', onChange);
    draw();
    return { destroy() { root.removeEventListener('click', onClick); root.removeEventListener('change', onChange); root.innerHTML = ''; } };
  }

  NCA_T.register({
    id: 'sexagesimal', css, validate, keys, mount, demo: { square: 2, places: 3 },
    meta: {
      id: 'sexagesimal', colour: '#6D28D9', tier: 'medium', name: t2('Base-60 bench', '60-आधार बेंच'),
      about: t2('Build a square root place by place in base 60 and watch it close in.', '60 के आधार पर एक-एक स्थान करके वर्गमूल बनाओ और देखो वह कितना पास पहुँचता है।'),
      subjects: 'history 11 (Mesopotamia), maths 8–11 (number systems, square roots)',
      config: '{ square: 2|3|5, places: 1–3 }',
      targets: ['digit', 'reset'], events: ['moved', 'over', 'locked:<k>', 'done'],
      notes: 'Exact whole-number test for each digit.',
    },
  });
})();
