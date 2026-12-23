// NetCyberAI Labs: शब्द ढूँढ़ो. A line of the poem is painted on a wooden board; the child taps the one word in the
// line that does what the question asks. The choices are the words in the line itself, so nothing is a card.
// Config: { lines: [{ id, text (Devanagari), ask: {en,hi}, answer: index, why: {en,hi} }] }  2 to 5 lines
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;

  NCA_T.register({
    id: 'chhaan',
    meta: {
      colour: '#B45309',
      tier: 'easy',
      name: { en: 'Find the word', hi: 'शब्द ढूँढ़ो' },
      about: { en: 'Read the line on the board and tap the one word that does the work the question asks for.',
               hi: 'तख़्ती पर लिखी पंक्ति पढ़ो और वह एक शब्द छुओ जो सवाल का काम करता है।' },
      subjects: 'hindi',
      config: '{ lines: [{ id, text, ask: {en,hi}, answer, why: {en,hi} }] }  2 to 5 lines; answer is the word index',
      targets: ['reset', 'word:0', 'word:1', 'word:2', 'word:3', 'word:4', 'word:5', 'word:6', 'word:7', 'word:8', 'word:9'],
      events: ['found:right', 'found:wrong', 'done', 'reset'],
      notes: 'Tap the word the question asks for. A wrong word shakes; the right one lights gold and the next line comes.',
    },
    css: `
.ch-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.ch-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.ch-word { cursor: pointer; }
.ch-word text { pointer-events: none; }
.ch-word.ch-shake { animation: ch-shake .34s ease-in-out 1; }
@keyframes ch-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
.ch-glow { animation: ch-glow 1.1s ease-out 1; }
@keyframes ch-glow { 0% { opacity: .2; } 60% { opacity: 1; } 100% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .ch-word.ch-shake, .ch-glow { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (!Array.isArray(c.lines) || c.lines.length < 2 || c.lines.length > 5) e.push('lines: 2 to 5');
      (c.lines || []).forEach((l, i) => {
        const words = String(l.text || '').trim().split(/\s+/).filter(Boolean);
        if (words.length < 3) e.push('line ' + (i + 1) + ': needs at least 3 words');
        if (words.length > 10) e.push('line ' + (i + 1) + ': 10 words at most');
        if (!(l.answer >= 0 && l.answer < words.length)) e.push('line ' + (i + 1) + ': answer must be a word index');
        if (!l.ask || !l.ask.en || !l.ask.hi) e.push('line ' + (i + 1) + ': ask needs en and hi');
        if (!l.why || !l.why.en || !l.why.hi) e.push('line ' + (i + 1) + ': why needs en and hi');
        if (!l.id) e.push('line ' + (i + 1) + ': needs an id');
      });
      return e;
    },

    keys() {
      const w = [];
      for (let i = 0; i < 10; i++) w.push('word:' + i);
      return { targets: ['reset', ...w], events: ['found:right', 'found:wrong', 'done', 'reset'] };
    },

    demo: {
      lines: [
        { id: 'l1', text: 'खेतों में लाई है सोना', ask: { en: 'Which word tells you the fields turned gold?', hi: 'कौन-सा शब्द बताता है कि खेत सोने जैसे हो गए?' }, answer: 4, why: { en: 'सोना is the gold the poem says the fields have brought.', hi: 'सोना वही सुनहरापन है जो कविता कहती है खेतों में आया।' } },
        { id: 'l2', text: 'कोयल कुहकी गूँजे भौंरे', ask: { en: 'Which word is the bird?', hi: 'कौन-सा शब्द पक्षी है?' }, answer: 0, why: { en: 'कोयल is the bird that calls in the grove.', hi: 'कोयल वह पक्षी है जो बाग़ में बोलती है।' } },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const lines = Array.isArray(c.lines) ? c.lines : [];
      const calm = reducedMotion();
      const T = (o) => esc(api.t(o));
      let at = 0;
      let shake = null;
      let lit = -1;

      // words laid out across the board, wrapped when the line is long
      function layout(text) {
        const words = String(text || '').trim().split(/\s+/).filter(Boolean);
        const fs = 17;
        const rows = [];
        let row = [];
        let wsum = 0;
        words.forEach((w, i) => {
          const wd = w.length * fs * 0.56 + 12;
          if (wsum + wd > 316 && row.length) { rows.push(row); row = []; wsum = 0; }
          row.push({ w: w, i: i, wd: wd });
          wsum += wd;
        });
        if (row.length) rows.push(row);
        return { rows: rows, fs: fs, count: words.length };
      }

      function render() {
        const done = at >= lines.length;
        const line = done ? null : lines[at];
        const lay = line ? layout(line.text) : { rows: [], fs: 17, count: 0 };
        const boardH = 92 + Math.max(0, lay.rows.length - 1) * 34;
        let y = 130;
        const words = [];
        lay.rows.forEach((row) => {
          const total = row.reduce((a, r) => a + r.wd, 0);
          let x = 180 - total / 2;
          row.forEach((r) => {
            const on = lit === r.i;
            const cls = 'ch-word' + (shake === r.i ? ' ch-shake' : '');
            words.push('<g class="' + cls + '" data-key="word:' + r.i + '" role="button" tabindex="0" aria-label="' + esc(r.w) + '">'
              + '<rect x="' + x.toFixed(1) + '" y="' + (y - 24) + '" width="' + r.wd.toFixed(1) + '" height="32" rx="7" fill="' + (on ? '#FDE68A' : 'transparent') + '" stroke="' + (on ? '#B45309' : 'transparent') + '" stroke-width="1.6"/>'
              + '<text x="' + (x + r.wd / 2).toFixed(1) + '" y="' + (y - 2) + '" font-size="' + lay.fs + '" font-weight="700" text-anchor="middle" fill="' + (on ? '#2A1B0B' : '#FBF3E0') + '">' + esc(r.w) + '</text>'
              + '</g>');
            x += r.wd;
          });
          y += 34;
        });

        // the mat under the board: its top edge sits just below the reason slip
        const fy = 86 + boardH + 84;
        let weave = '';
        for (let wx = 26; wx < 344; wx += 18) {
          weave += '<path d="M' + wx + ' ' + (fy + 18) + ' v' + (430 - fy - 34) + '" stroke="#D9BC80" stroke-width="1" opacity=".8"/>';
        }

        root.innerHTML = '<div class="ch-wrap"><svg class="ch-stage" viewBox="0 0 360 430" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">'
          + '<defs><linearGradient id="ch-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7EEDC"/><stop offset="1" stop-color="#EADFC4"/></linearGradient>'
          + '<linearGradient id="ch-board" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3E3222"/><stop offset="1" stop-color="#2A2115"/></linearGradient></defs>'
          + '<rect width="360" height="430" fill="url(#ch-wall)"/>'
          + '<rect x="0" y="0" width="360" height="26" fill="#EADFC4"/>'
          + '<text x="12" y="18" font-size="12" font-weight="700" fill="#7A4E00">'
          + T(done ? { en: 'all the words found', hi: 'सारे शब्द मिल गए' } : { en: 'line ' + (at + 1) + ' of ' + lines.length, hi: 'पंक्ति ' + (at + 1) + ' / ' + lines.length })
          + '</text>'
          + '<g class="ch-word" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से' })) + '">'
          + '<rect x="288" y="2" width="66" height="22" rx="7" fill="#FFFDF9" stroke="#D9CDB4" stroke-width="1.2"/>'
          + '<text x="321" y="17" font-size="12" font-weight="700" text-anchor="middle" fill="#7A4E00">' + T({ en: 'again', hi: 'फिर से' }) + '</text></g>'
          // the question, on a paper slip pinned to the wall
          + '<rect x="12" y="34" width="336" height="44" rx="6" fill="#FFFDF9" stroke="#C9B48C" stroke-width="1.4"/>'
          + '<circle cx="24" cy="42" r="3" fill="#B45309"/>'
          + '<text x="180" y="' + (done ? 62 : 60) + '" font-size="12.5" font-weight="700" text-anchor="middle" fill="#33230F">'
          + T(done ? { en: 'every line answered', hi: 'हर पंक्ति का जवाब मिला' } : line.ask)
          + '</text>'
          // the board
          + '<rect x="8" y="' + 86 + '" width="344" height="' + boardH + '" rx="8" fill="url(#ch-board)" stroke="#5B4630" stroke-width="2"/>'
          + '<rect x="16" y="' + 94 + '" width="328" height="' + (boardH - 16) + '" rx="5" fill="none" stroke="#6B563C" stroke-width="1"/>'
          + words
          // the line under the board: the reason, once the word is found
          + '<rect x="12" y="' + (86 + boardH + 16) + '" width="336" height="60" rx="8" fill="#FFFDF9" stroke="#C9B48C" stroke-width="1.4"/>'
          + '<text x="180" y="' + (86 + boardH + 38) + '" font-size="12" font-weight="700" text-anchor="middle" fill="#4A3418">'
          + T(lit >= 0 && !done ? { en: 'that is the word', hi: 'यही शब्द है' } : { en: 'tap the word the question asks for', hi: 'सवाल जो शब्द पूछता है, उसे छुओ' })
          + '</text>'
          + '<text x="180" y="' + (86 + boardH + 56) + '" font-size="12" text-anchor="middle" fill="#6B6560">'
          + T(lit >= 0 && !done ? line.why : { en: 'the words are on the board, not in a list', hi: 'शब्द तख़्ती पर हैं, किसी सूची में नहीं' })
          + '</text>'
          // the floor the line is being said on: a woven mat, with the chalk, the duster, the water pot and a slate
          + '<rect x="0" y="' + fy + '" width="360" height="' + (430 - fy) + '" fill="#EFE4CC"/>'
          + '<rect x="0" y="' + fy + '" width="360" height="3" fill="#DCC9A0"/>'
          + '<rect x="14" y="' + (fy + 12) + '" width="332" height="' + (430 - fy - 22) + '" rx="12" fill="#E7CE96" stroke="#C9A96A" stroke-width="1.4"/>'
          + weave
          + '<g><rect x="34" y="' + (430 - 44) + '" width="66" height="16" rx="4" fill="#8C5A26" stroke="#5B3A14" stroke-width="1.1"/>'
          + '<rect x="34" y="' + (430 - 44) + '" width="66" height="6" rx="3" fill="#A9713A"/>'
          + '<rect x="42" y="' + (430 - 54) + '" width="30" height="7" rx="3.5" fill="#FFFDF9" stroke="#CFC4AC" stroke-width=".9"/>'
          + '<rect x="78" y="' + (430 - 52) + '" width="16" height="6" rx="3" fill="#FDE68A" stroke="#C9A227" stroke-width=".9"/></g>'
          + '<g><rect x="124" y="' + (430 - 40) + '" width="48" height="14" rx="4" fill="#A9713A" stroke="#6B4A22" stroke-width="1.1"/>'
          + '<rect x="124" y="' + (430 - 34) + '" width="48" height="8" rx="4" fill="#6B4A22"/></g>'
          + '<g><path d="M226 ' + (430 - 40) + ' q22 -10 44 0 q-6 14 -22 16 q-16 -2 -22 -16 z" fill="#E9E2D2" stroke="#B7AC94" stroke-width="1.2"/>'
          + '<path d="M236 ' + (430 - 36) + ' q10 8 24 2" stroke="#C9BFA8" stroke-width="1.4" fill="none"/></g>'
          + '</svg></div>';
      }

      function tap(i) {
        const line = lines[at];
        if (!line) return;
        if (i === line.answer) {
          lit = i;
          shake = null;
          render();
          api.emit('found:right');
          api.record(api.t({ en: 'Found the word', hi: 'शब्द मिला' }));
          setTimeout(() => {
            at++;
            lit = -1;
            render();
            if (at >= lines.length) { api.celebrate(); api.emit('done'); }
          }, calm ? 0 : 900);
        } else {
          shake = i;
          render();
          api.toast(api.t({ en: 'That word is doing something else. Read the whole line again.', hi: 'वह शब्द कुछ और कर रहा है। पूरी पंक्ति फिर पढ़ो।' }));
          api.emit('found:wrong');
        }
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reset') { at = 0; lit = -1; shake = null; render(); api.emit('reset'); return; }
        if (key.indexOf('word:') === 0) tap(parseInt(key.slice(5), 10));
      });
      root.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const b = e.target.closest && e.target.closest('[data-key]');
        if (!b) return;
        e.preventDefault();
        b.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });

      render();
      return { destroy() {} };
    },
  });
})();
