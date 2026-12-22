// Template: special numbers. Four numbers in a box, and a shelf of reasons. A child taps a number, then taps the
// reason that makes that number special, and the template says whether the reason is true of that number. Every
// number in the box is special for a different reason, so the same four numbers teach four different ideas.
// Config: { numbers: [9, 16, 25, 43], reasons: [{ id, en, hi, holds: [0, 3] }, ...] }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (['numbers', 'reasons'].indexOf(k) < 0) e.push('unknown key: ' + k); });
    const numbers = c.numbers;
    if (!Array.isArray(numbers) || numbers.length !== 4) e.push('numbers: exactly four whole numbers');
    else numbers.forEach((v, i) => { if (!Number.isInteger(v) || v < 1 || v > 999) e.push('numbers[' + i + ']: a whole number from 1 to 999'); });
    const reasons = c.reasons;
    if (!Array.isArray(reasons) || reasons.length < 2 || reasons.length > 6) e.push('reasons: a list of 2 to 6 reasons');
    else reasons.forEach((r, i) => {
      if (!r || typeof r !== 'object') { e.push('reasons[' + i + ']: an object'); return; }
      if (!r.id || typeof r.id !== 'string') e.push('reasons[' + i + '].id: a short id');
      if (!r.en || !r.hi) e.push('reasons[' + i + ']: needs en and hi');
      if (!Array.isArray(r.holds)) e.push('reasons[' + i + '].holds: the indexes of the numbers it is true of');
      else r.holds.forEach((h) => { if (!Number.isInteger(h) || h < 0 || h > 3) e.push('reasons[' + i + '].holds: indexes 0 to 3'); });
    });
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { numbers: numbers.slice(), reasons: reasons.slice() } };
  }

  const CSS = `.sn{display:block;height:100%;min-height:0}.sn-svg{display:block;width:100%;height:100%;max-height:100%;min-height:0;touch-action:manipulation}.sn-svg text{font-family:var(--font-body,system-ui)}.sn-k{cursor:pointer}.sn-k:focus-visible{outline:3px solid #FF7A1A;outline-offset:3px;border-radius:12px}`;

  NCA_T.register({
    meta: {
      colour: '#7C2D12',
      tier: 'mid',
      name: { en: 'Special numbers', hi: 'ख़ास संख्याएँ' },
      about: { en: 'Four numbers in a box, and every one of them is special for a different reason: one is the only even number, one the only prime, one the only multiple of five. Tap a number, then tap the reason that makes it special.', hi: 'एक डिब्बे में चार संख्याएँ, और हर एक किसी अलग कारण से ख़ास है: कोई अकेली सम संख्या, कोई अकेली अभाज्य, कोई अकेली पाँच की गुणज। संख्या दबाओ, फिर वह कारण दबाओ जो उसे ख़ास बनाता है।' },
      subjects: 'maths 5-7 (factors, multiples, primes, squares)',
      config: '{ numbers: [9, 16, 25, 43], reasons: [...] }',
      targets: ['num:0', 'num:1', 'num:2', 'num:3', 'why:<id>', 'clear'],
      events: ['picked:0', 'picked:1', 'picked:2', 'picked:3', 'yes', 'no', 'cleared'],
      notes: 'Whether a reason is true of a number comes from the config holds list, and the tick or cross is drawn from the same answer, so the sentence and the mark cannot disagree.',
    },
    id: 'specialnumbers',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys(c) {
      const m = analyse(c).m;
      const targets = ['num:0', 'num:1', 'num:2', 'num:3', 'clear'];
      const events = ['picked:0', 'picked:1', 'picked:2', 'picked:3', 'yes', 'no', 'cleared'];
      if (m) m.reasons.forEach((r) => { targets.push('why:' + r.id); events.push('checked:' + r.id); });
      return { targets, events };
    },
    demo: {
      numbers: [9, 16, 25, 43],
      reasons: [
        { id: 'single', en: 'the only single-digit number', hi: 'अकेली एक अंक की संख्या', holds: [0] },
        { id: 'even', en: 'the only even number', hi: 'अकेली सम संख्या', holds: [1] },
        { id: 'five', en: 'the only multiple of 5', hi: 'अकेली ५ की गुणज', holds: [2] },
        { id: 'prime', en: 'the only prime number', hi: 'अकेली अभाज्य संख्या', holds: [3] },
        { id: 'square', en: 'the only number that is not a square', hi: 'अकेली संख्या जो वर्ग नहीं है', holds: [3] },
      ],
    },

    mount(root, config, api) {
      const dv = (s) => String(s).replace(/[0-9]/g, (d) => '\u0966\u0967\u0968\u0969\u096a\u096b\u096c\u096d\u096e\u096f'[+d]);
      const t = (x) => { const s = api.t(x); return api.lang() === 'hi' ? dv(s) : s; };
      const m = analyse(config).m;
      const WIN = { w: 370, h: 421 };
      let dead = false, picked = null, said = null;
      root.innerHTML = `<div class="sn"><svg class="sn-svg" role="group" aria-label="${esc(t(T('Special numbers', 'ख़ास संख्याएँ')))}"></svg></div>`;
      const svg = root.querySelector('svg');

      function draw() {
        if (dead) return;
        const W = WIN.w, H = WIN.h;
        const headH = 50, numTop = 56, numH = 46, keyH = 46;
        // The reasons start below the LAST row of numbers, not at a fixed y: a fixed 128 put the reason tiles over the
        // second row (25 and 43), so a child could never tap those two numbers at the reader's 370x421 window.
        const rows = Math.ceil(m.numbers.length / 2);
        const whyTop = numTop + rows * numH + (rows - 1) * 8 + 8;
        const ky = H - keyH;
        const whyH = Math.max(18, Math.min(30, (ky - 42 - whyTop) / m.reasons.length - 4));
        const cellW = (W - 34) / 2;
        let out = `<rect x="8" y="6" width="${W - 16}" height="${headH - 6}" rx="10" fill="#FFFFFF" stroke="#E7D3C4" stroke-width="1.4"/>
          <text x="${W / 2}" y="26" font-size="12" font-weight="800" text-anchor="middle" fill="#7C2D12">${esc(t(T('Tap a number, then the reason it is special', 'संख्या दबाओ, फिर वह कारण जो उसे ख़ास बनाता है')))}</text>
          <text x="${W / 2}" y="44" font-size="10" font-weight="700" text-anchor="middle" fill="#9A7B5A">${esc(t(T('every number here is special for a different reason', 'यहाँ हर संख्या किसी अलग कारण से ख़ास है')))}</text>`;
        m.numbers.forEach((v, i) => {
          const cx = 10 + (i % 2) * (cellW + 14), cy = numTop + Math.floor(i / 2) * (numH + 8);
          const on = picked === i;
          out += `<g class="sn-k" data-key="num:${i}" role="button" tabindex="0" aria-label="${esc(t(T('number ' + v, 'संख्या ' + v)))}"><rect x="${cx.toFixed(1)}" y="${cy}" width="${cellW.toFixed(1)}" height="${numH}" rx="12" fill="${on ? '#FEF3C7' : '#FFFFFF'}" stroke="${on ? '#B45309' : '#E7D3C4'}" stroke-width="${on ? 2.6 : 1.4}"/><text x="${(cx + cellW / 2).toFixed(1)}" y="${(cy + numH / 2 + 9).toFixed(1)}" font-size="24" font-weight="800" text-anchor="middle" fill="#1C1B1A">${esc(String(v))}</text></g>`;
        });
        m.reasons.forEach((r, j) => {
          const y = whyTop + j * (whyH + 4);
          const holds = picked != null && r.holds.indexOf(picked) >= 0;
          const marked = said && said.id === r.id;
          const fill = marked ? (holds ? '#ECFDF5' : '#FEF2F2') : '#F8FAFC';
          const stroke = marked ? (holds ? '#059669' : '#DC2626') : '#CBD5E1';
          out += `<g class="sn-k" data-key="why:${r.id}" role="button" tabindex="0" aria-label="${esc(t({ en: r.en, hi: r.hi }))}"><rect x="10" y="${y.toFixed(1)}" width="${W - 20}" height="${whyH.toFixed(1)}" rx="9" fill="${fill}" stroke="${stroke}" stroke-width="${marked ? 2.2 : 1.2}"/><text x="20" y="${(y + whyH / 2 + 4).toFixed(1)}" font-size="10.5" font-weight="700" fill="#1C1B1A">${esc(t({ en: r.en, hi: r.hi }))}</text>${marked ? `<text x="${W - 22}" y="${(y + whyH / 2 + 5).toFixed(1)}" font-size="13" font-weight="800" text-anchor="end" fill="${holds ? '#059669' : '#DC2626'}">${holds ? '\u2713' : '\u2717'}</text>` : ''}</g>`;
        });
        const fb = picked == null ? T('Pick a number first.', 'पहले एक संख्या चुनो।')
          : said == null ? T('Now tap the reason that makes it special.', 'अब वह कारण दबाओ जो उसे ख़ास बनाता है।')
            : (said.holds.indexOf(picked) >= 0 ? T('True of this number.', 'इस संख्या के लिए सही है।') : T('Not true of this number. Try another reason.', 'इस संख्या के लिए सही नहीं। दूसरा कारण आज़माओ।'));
        out += `<rect x="8" y="${(ky - 34).toFixed(1)}" width="${W - 16}" height="26" rx="8" fill="#FFF8EE" stroke="#F0D3AE" stroke-width="1.1"/>
          <text x="${W / 2}" y="${(ky - 17).toFixed(1)}" font-size="10" font-weight="800" text-anchor="middle" fill="#7C2D12">${esc(t(fb))}</text>`;
        out += `<g class="sn-k" data-key="clear" role="button" tabindex="0" aria-label="${esc(t(T('clear', 'हटाओ')))}"><rect x="10" y="${ky}" width="${W - 20}" height="${keyH - 8}" rx="11" fill="#F2D3A6" stroke="#8A5A2B" stroke-width="1.5"/><text x="${W / 2}" y="${(ky + 26).toFixed(1)}" font-size="12.5" font-weight="800" text-anchor="middle" fill="#3B2412">${esc(t(T('clear', 'हटाओ')))}</text></g>`;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        svg.innerHTML = out;
      }

      function tap(key) {
        if (dead) return;
        if (key === 'clear') { picked = null; said = null; draw(); api.emit('cleared'); return; }
        if (key.indexOf('num:') === 0) {
          picked = Number(key.slice(4)); said = null; draw();
          api.emit('picked:' + picked); return;
        }
        if (key.indexOf('why:') === 0) {
          const r = m.reasons.filter((x) => x.id === key.slice(4))[0];
          if (!r) return;
          if (picked == null) { api.nudge(key); return; }
          said = r;
          draw();
          api.emit('checked:' + r.id);
          const holds = r.holds.indexOf(picked) >= 0;
          api.emit(holds ? 'yes' : 'no');
          if (holds) api.celebrate();
          api.record(T('Said ' + r.en + ' of ' + m.numbers[picked], m.numbers[picked] + ' के लिए कहा: ' + r.hi));
        }
      }
      const keyOf = (ev) => { const el = ev.target && ev.target.closest ? ev.target.closest('[data-key]') : null; return el ? el.getAttribute('data-key') : null; };
      const onDown = (ev) => { const k = keyOf(ev); if (!k) return; ev.preventDefault(); tap(k); };
      const onKey = (ev) => { if (ev.key !== 'Enter' && ev.key !== ' ' && ev.key !== 'Spacebar') return; const k = keyOf(ev); if (!k) return; ev.preventDefault(); tap(k); };
      svg.addEventListener('pointerdown', onDown);
      svg.addEventListener('keydown', onKey);
      draw();
      return { destroy() { dead = true; svg.removeEventListener('pointerdown', onDown); svg.removeEventListener('keydown', onKey); }, state() { return { picked, said: said && said.id }; } };
    },
  });
})();
