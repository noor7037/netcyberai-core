// NetCyberAI Labs: ख़ाली जगह. A line of the poem stands on the slate with one word missing. Three torn paper
// slips lie on the desk under it, each with a word; the child taps the slip that belongs in the gap and the line
// reads whole. The slips are torn paper of different sizes lying at their own angles, not cards in a list.
// Config: { ask: {en,hi}, rounds: [{ id, before: {en,hi}, after: {en,hi}, why: {en,hi},
//           slips: [{ id, word: {en,hi} }] (3), answer: index }] }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const KEYS = ['slip:0', 'slip:1', 'slip:2'];
  const EVENTS = ['pick:right', 'pick:wrong', 'done'];
  // three slips of different sizes, at different angles: x, y, w, h, tilt
  const BEDS = [[16, 238, 112, 58, -5], [134, 246, 100, 52, 4], [246, 236, 104, 60, -3]];

  function torn(cx, cy, w, h, seed) {
    // a rectangle of paper with torn edges: the top and bottom wander, the sides are rough
    let s = seed;
    const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const x0 = cx - w / 2, y0 = cy - h / 2, n = 7, step = w / n;
    let d = 'M' + x0.toFixed(1) + ' ' + (y0 + (rnd() - 0.5) * 5).toFixed(1);
    for (let i = 0; i < n; i++) d += ' L' + (x0 + step * (i + 1)).toFixed(1) + ' ' + (y0 + (rnd() - 0.5) * 8).toFixed(1);
    for (let i = 1; i <= 3; i++) d += ' L' + (cx + w / 2 - rnd() * 6).toFixed(1) + ' ' + (y0 + (h * i) / 3).toFixed(1);
    for (let i = n; i > 0; i--) d += ' L' + (x0 + step * (i - 1)).toFixed(1) + ' ' + (y0 + h + (rnd() - 0.5) * 8).toFixed(1);
    for (let i = 3; i > 0; i--) d += ' L' + (x0 + rnd() * 6).toFixed(1) + ' ' + (y0 + (h * i) / 3).toFixed(1);
    return d + ' Z';
  }

  NCA_T.register({
    id: 'khaali',
    meta: {
      colour: '#7C3AED',
      tier: 'medium',
      name: { en: 'Fill the gap', hi: 'ख़ाली जगह भरो' },
      about: { en: 'One word is missing from the line. Tap the slip on the desk that belongs in the gap.', hi: 'पंक्ति में एक शब्द गायब है। मेज़ पर पड़ी उस पर्ची को छुओ जो ख़ाली जगह में बैठे।' },
      subjects: 'hindi',
      config: '{ ask: {en,hi}, rounds: [{ id, before: {en,hi}, after: {en,hi}, why: {en,hi}, slips: [{ id, word: {en,hi} }], answer }] }',
      targets: ['slip:0', 'slip:1', 'slip:2'],
      events: ['pick:right', 'pick:wrong', 'done'],
      notes: 'Tap the slip whose word fills the gap. A wrong slip shakes and stays on the desk; a right one lifts into the gap and the whole line reads.',
    },
    css: `
.kh-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.kh-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; }
.kh-hit { cursor: pointer; }
/* no pointer-events:none on the tap children: the handler resolves with closest([data-key]), and
   making the children transparent left the <g> with no painted area, so every tap fell through to the root svg. */
.kh-hit.kh-shake { animation: kh-shake .36s ease-in-out 1; transform-box: fill-box; transform-origin: center; }
@keyframes kh-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
.kh-fill { animation: kh-fill .45s cubic-bezier(.3,1.4,.5,1) 1; transform-box: fill-box; transform-origin: center; }
@keyframes kh-fill { 0% { transform: scale(.6); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .kh-hit.kh-shake, .kh-fill { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const rounds = c.rounds;
      if (!c.ask || !c.ask.en || !c.ask.hi) e.push('ask: needs en and hi');
      if (!Array.isArray(rounds) || rounds.length < 2 || rounds.length > 5) e.push('rounds: 2 to 5');
      (rounds || []).forEach((r, i) => {
        if (!r.id) e.push('round ' + (i + 1) + ': needs an id');
        if (!r.before || !r.before.en || !r.before.hi) e.push('round ' + (i + 1) + ': before needs en and hi');
        if (!r.after || !r.after.en || !r.after.hi) e.push('round ' + (i + 1) + ': after needs en and hi');
        if (!r.why || !r.why.en || !r.why.hi) e.push('round ' + (i + 1) + ': why needs en and hi');
        const s = r.slips;
        if (!Array.isArray(s) || s.length !== 3) e.push('round ' + (i + 1) + ': needs exactly 3 slips');
        (s || []).forEach((x, j) => {
          if (!x.word || !x.word.en || !x.word.hi) e.push('round ' + (i + 1) + ' slip ' + (j + 1) + ': word needs en and hi');
        });
        if (typeof r.answer !== 'number' || r.answer < 0 || r.answer > 2) e.push('round ' + (i + 1) + ': answer must be 0, 1 or 2');
      });
      return e;
    },

    keys() { return { targets: KEYS.slice(), events: EVENTS.slice() }; },

    demo: {
      ask: { en: 'Tap the slip that fills the gap', hi: 'जो पर्ची ख़ाली जगह भरे, उसे छुओ' },
      rounds: [
        {
          id: 'r1',
          before: { en: 'The painter sat alone in the jungle.', hi: 'चित्रकार जंगल में अकेला बैठा था।' },
          after: { en: 'was painting.', hi: 'चित्र बना रहा था।' },
          why: { en: 'The painter is one man, so वह goes in the gap.', hi: 'चित्रकार एक आदमी है, इसलिए ख़ाली जगह में वह बैठेगा।' },
          slips: [{ id: 's1', word: { en: 'he', hi: 'वह' } }, { id: 's2', word: { en: 'they', hi: 'वे' } }, { id: 's3', word: { en: 'I', hi: 'मैं' } }],
          answer: 0,
        },
        {
          id: 'r2',
          before: { en: 'Just then a lion came.', hi: 'तभी एक शेर आया।' },
          after: { en: 'seeing, the painter lost his wits.', hi: 'देखकर चित्रकार के होश उड़ गए।' },
          why: { en: 'The lion is the one being seen, so the line needs उसे.', hi: 'जिसे देखा गया वह शेर है, इसलिए पंक्ति में उसे आएगा।' },
          slips: [{ id: 's1', word: { en: 'to them', hi: 'उन्हें' } }, { id: 's2', word: { en: 'to him', hi: 'उसे' } }, { id: 's3', word: { en: 'to me', hi: 'मुझे' } }],
          answer: 1,
        },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const rounds = Array.isArray(c.rounds) ? c.rounds : [];
      const calm = reducedMotion();
      const T = (o) => esc(api.t(o));
      let at = 0;
      let shake = null;
      let filled = -1;

      const width = (s, fs) => String(s || '').length * fs * 0.56;

      function render() {
        const r = rounds[at] || { slips: [], before: {}, after: {}, why: {} };
        const done = rounds.length > 0 && at >= rounds.length;
        const slips = Array.isArray(r.slips) ? r.slips : [];
        const gapW = 78, fs = 13;
        const afterW = Math.min(width(api.t(r.after), fs), 214);
        const rowW = gapW + 10 + afterW;
        const startX = Math.max(20, (360 - rowW) / 2);
        const gapX = startX, afterX = startX + gapW + 10;
        const shown = filled >= 0 ? api.t(slips[filled] ? slips[filled].word : null) : '';

        const chips = slips.map((s, i) => {
          const bed = BEDS[i % BEDS.length];
          const cx = bed[0] + bed[2] / 2, cy = bed[1] + bed[3] / 2;
          const used = filled === i;
          return '<g class="kh-hit' + (shake === i ? ' kh-shake' : '') + '" data-key="slip:' + i + '" role="button" tabindex="0" aria-label="' + esc(api.t(s.word)) + '">'
            + '<g transform="rotate(' + bed[4] + ' ' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ')">'
            + '<path d="' + torn(cx, cy + 3, bed[2], bed[3], 11 + i * 17) + '" fill="#C9B896" opacity=".5"/>'
            + '<path d="' + torn(cx, cy, bed[2], bed[3], 11 + i * 17) + '" fill="' + (used ? '#DCFCE7' : '#FFFDF9') + '" stroke="' + (used ? '#15803D' : '#B39C74') + '" stroke-width="1.6"/>'
            + '<text x="' + cx.toFixed(1) + '" y="' + (cy + 5).toFixed(1) + '" font-size="15" font-weight="800" text-anchor="middle" fill="' + (used ? '#14532D' : '#3E3222') + '">' + T(s.word) + '</text>'
            + '</g></g>';
        }).join('');

        root.innerHTML = '<div class="kh-wrap"><svg class="kh-stage" viewBox="0 0 360 360" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">'
          + '<rect width="360" height="360" fill="#FFFDF9"/>'
          + '<rect x="0" y="0" width="360" height="34" fill="#EDE9FE"/>'
          + '<text x="12" y="22" font-size="12" font-weight="700" fill="#4C1D95">'
          + T(done ? { en: 'both lines read whole', hi: 'दोनों पंक्तियाँ पूरी पढ़ी गईं' } : (c.ask || { en: '', hi: '' }))
          + '</text>'
          // the slate
          + '<rect x="16" y="44" width="328" height="152" rx="10" fill="#2F3A36" stroke="#6B4A22" stroke-width="4"/>'
          + '<text x="180" y="98" font-size="13" font-weight="700" text-anchor="middle" fill="#F7E9D2">' + T(r.before) + '</text>'
          // the gap, and the line as it reads once the slip is in
          + '<rect x="' + gapX.toFixed(1) + '" y="128" width="' + gapW + '" height="30" rx="6" fill="' + (shown ? '#E1F3EF' : '#3B4642') + '" stroke="' + (shown ? '#0F766E' : '#8C7A5B') + '" stroke-width="2" stroke-dasharray="' + (shown ? '' : '6 5') + '"/>'
          + (shown
            ? '<g class="kh-fill"><text x="' + (gapX + gapW / 2).toFixed(1) + '" y="163" font-size="15" font-weight="800" text-anchor="middle" fill="#0B4F4A">' + shown + '</text></g>'
            : '<text x="' + (gapX + gapW / 2).toFixed(1) + '" y="148" font-size="13" font-weight="700" text-anchor="middle" fill="#9AA6A2">?</text>')
          + '<text x="' + afterX.toFixed(1) + '" y="149" font-size="13" font-weight="700" fill="#F7E9D2">' + T(r.after) + '</text>'
          + '<text x="' + (gapX + gapW / 2).toFixed(1) + '" y="180" font-size="11" text-anchor="middle" fill="#9AA6A2">'
          + T({ en: 'the gap', hi: 'ख़ाली जगह' }) + '</text>'
          // the desk
          + '<rect x="0" y="206" width="360" height="154" fill="#E8D9BC"/>'
          + '<path d="M0 206 h360" stroke="#C9B896" stroke-width="2"/>'
          + '<text x="180" y="224" font-size="11" font-weight="700" text-anchor="middle" fill="#7A6440">'
          + T({ en: 'the slips on the desk', hi: 'मेज़ पर पड़ी पर्चियाँ' })
          + '</text>'
          + chips
          + '</svg></div>';
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key.indexOf('slip:') !== 0) return;
        const i = parseInt(key.slice(5), 10);
        const r = rounds[at];
        if (!r) return;
        if (i === r.answer) {
          filled = i; shake = null; render();
          api.emit('pick:right');
          api.record(api.t({ en: 'Filled the gap: ', hi: 'ख़ाली जगह भरी: ' }) + api.t(r.slips[i].word));
          if (r.why) api.speak(api.t(r.why));
          setTimeout(() => { at += 1; filled = -1; shake = null; render(); if (at >= rounds.length) { api.celebrate(); api.emit('done'); } }, calm ? 1200 : 1500);
        } else {
          shake = i; render();
          api.emit('pick:wrong');
          api.nudge('slip:' + i);
          api.record(api.t({ en: 'Wrong slip: ', hi: 'ग़लत पर्ची: ' }) + api.t(r.slips[i].word));
          setTimeout(() => { shake = null; render(); }, 440);
        }
      });

      root.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const b = e.target.closest('[data-key]');
        if (!b) return;
        e.preventDefault();
        b.click();
      });

      render();

      // mount must hand the player an object back: a template that draws and returns nothing is
      // reported by the harness as a dead lab, which reads like a broken template rather than a
      // missing return. The listeners live on root, so destroy has nothing of its own to remove.
      return {
        destroy() {},
        state() { return { round: at, filled }; },
      };
    },
  });
})();
