// NetCyberAI Labs: चाल का शब्द. A figure crosses the courtyard one way, and three painted arrows on the ground
// carry three verbs. The child taps the word that names the movement they just watched, and the movement plays
// again in that word's own pace. The choices are arrows painted in the scene, not cards in a list.
// Config: { ask: {en,hi}, rounds: [{ id, move: 'arrive' | 'slip' | 'leave', why: {en,hi},
//           options: [{ id, verb: {en,hi} }] (3), answer: index }] }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const MOVES = ['arrive', 'slip', 'leave'];
  const KEYS = ['replay', 'word:0', 'word:1', 'word:2'];
  const EVENTS = ['pick:right', 'pick:wrong', 'done', 'replay'];

  // the three arrows: a long straight one, a short wavy one, a broken one. Different shapes, different colours.
  const ARROWS = [
    { x1: 16, y1: 344, x2: 112, y2: 344, ink: '#B45309', dash: '', bend: 0 },
    { x1: 134, y1: 344, x2: 214, y2: 344, ink: '#0F766E', dash: '', bend: -12 },
    { x1: 236, y1: 344, x2: 340, y2: 344, ink: '#7C3AED', dash: '9 7', bend: 0 },
  ];

  NCA_T.register({
    id: 'chaal',
    meta: {
      colour: '#0F766E',
      tier: 'medium',
      name: { en: 'Which word for the movement?', hi: 'चाल का शब्द' },
      about: { en: 'Watch the figure move, then tap the word painted on the ground that names that movement.', hi: 'आकृति को चलते देखो, फिर ज़मीन पर लिखे उस शब्द को छुओ जो इस चाल को कहता है।' },
      subjects: 'hindi',
      config: "{ ask: {en,hi}, rounds: [{ id, move: 'arrive'|'slip'|'leave', why: {en,hi}, options: [{ id, verb: {en,hi} }], answer }] }",
      targets: ['replay', 'word:0', 'word:1', 'word:2'],
      events: ['pick:right', 'pick:wrong', 'done', 'replay'],
      notes: 'Watch the figure, then tap the arrow carrying the verb that names the movement. A wrong arrow shakes; a right one is ringed and the movement plays again at its own pace.',
    },
    css: `
.ch-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.ch-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; }
.ch-hit { cursor: pointer; }
.ch-hit text, .ch-hit path { pointer-events: none; }
.ch-hit.ch-shake { animation: ch-shake .34s ease-in-out 1; transform-box: fill-box; transform-origin: center; }
@keyframes ch-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
.ch-fig.mv-arrive { animation: ch-arrive 1.5s ease-out both; }
.ch-fig.mv-slip { animation: ch-slip 2.2s ease-in-out both; }
.ch-fig.mv-leave { animation: ch-leave 1.1s ease-in both; }
@keyframes ch-arrive { 0% { transform: translateX(-92px); opacity: 0; } 65% { transform: translateX(0); opacity: 1; } 100% { transform: translateX(0); opacity: 1; } }
@keyframes ch-slip { 0% { transform: translateX(0); opacity: 1; } 100% { transform: translateX(44px); opacity: .22; } }
@keyframes ch-leave { 0% { transform: translateX(0); opacity: 1; } 100% { transform: translateX(116px); opacity: 0; } }
.ch-ring { animation: ch-ring .5s ease-out 1; transform-box: fill-box; transform-origin: center; }
@keyframes ch-ring { 0% { transform: scale(.7); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .ch-hit.ch-shake, .ch-ring { animation: none; } .ch-fig { animation: none !important; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const rounds = c.rounds;
      if (!c.ask || !c.ask.en || !c.ask.hi) e.push('ask: needs en and hi');
      if (!Array.isArray(rounds) || rounds.length < 2 || rounds.length > 5) e.push('rounds: 2 to 5');
      (rounds || []).forEach((r, i) => {
        if (!r.id) e.push('round ' + (i + 1) + ': needs an id');
        if (MOVES.indexOf(r.move) < 0) e.push('round ' + (i + 1) + ': move must be one of ' + MOVES.join(', '));
        if (!r.why || !r.why.en || !r.why.hi) e.push('round ' + (i + 1) + ': why needs en and hi');
        const o = r.options;
        if (!Array.isArray(o) || o.length !== 3) e.push('round ' + (i + 1) + ': needs exactly 3 options');
        (o || []).forEach((x, j) => {
          if (!x.verb || !x.verb.en || !x.verb.hi) e.push('round ' + (i + 1) + ' option ' + (j + 1) + ': verb needs en and hi');
        });
        if (typeof r.answer !== 'number' || r.answer < 0 || r.answer > 2) e.push('round ' + (i + 1) + ': answer must be 0, 1 or 2');
      });
      return e;
    },

    keys() { return { targets: KEYS.slice(), events: EVENTS.slice() }; },

    demo: {
      ask: { en: 'Watch the figure, then tap the word for that movement', hi: 'आकृति को देखो, फिर उस चाल का शब्द छुओ' },
      rounds: [
        {
          id: 'r1', move: 'arrive',
          why: { en: 'The lion came into the clearing and stopped. That is आ गया.', hi: 'शेर मैदान में आकर रुक गया। वही आ गया है।' },
          options: [{ id: 'a', verb: { en: 'came', hi: 'आ गया' } }, { id: 'b', verb: { en: 'slipped away', hi: 'खिसका' } }, { id: 'c', verb: { en: 'went off', hi: 'निकल गया' } }],
          answer: 0,
        },
        {
          id: 'r2', move: 'slip',
          why: { en: 'The painter moved aside slowly and quietly. That is खिसका, not a fast exit.', hi: 'चित्रकार धीरे-धीरे, चुपचाप एक ओर सरक गया। वही खिसका है, तेज़ी से निकलना नहीं।' },
          options: [{ id: 'a', verb: { en: 'went off', hi: 'निकल गया' } }, { id: 'b', verb: { en: 'came', hi: 'आ गया' } }, { id: 'c', verb: { en: 'slipped away', hi: 'खिसका' } }],
          answer: 2,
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
      let run = 0;
      let ring = -1;

      // the painter, small: head, shoulders, one arm out with a brush
      function figure(x, y, tone) {
        return '<g class="ch-fig mv-' + (rounds[at] ? rounds[at].move : 'arrive') + '">'
          + '<circle cx="' + x + '" cy="' + (y - 26) + '" r="6.4" fill="#F3C9A2" stroke="#B98A5E" stroke-width="1"/>'
          + '<path d="M' + (x - 8) + ' ' + y + ' q0 -17 8 -17 q8 0 8 17 z" fill="' + tone + '"/>'
          + '<path d="M' + (x + 7) + ' ' + (y - 11) + ' l11 -6" stroke="' + tone + '" stroke-width="2.6" stroke-linecap="round"/>'
          + '<path d="M' + (x + 18) + ' ' + (y - 17) + ' l3 -2" stroke="#1C1B1A" stroke-width="3" stroke-linecap="round"/>'
          + '</g>';
      }

      function render() {
        const r = rounds[at] || { options: [], move: 'arrive', why: {} };
        const done = rounds.length > 0 && at >= rounds.length;
        const opts = Array.isArray(r.options) ? r.options : [];
        const words = opts.map((o, i) => {
          const a = ARROWS[i % ARROWS.length];
          const on = ring === i;
          const mid = (a.x1 + a.x2) / 2;
          const d = a.bend
            ? 'M' + a.x1 + ' ' + a.y1 + ' q' + ((a.x2 - a.x1) / 2) + ' ' + a.bend + ' ' + (a.x2 - a.x1) + ' 0'
            : 'M' + a.x1 + ' ' + a.y1 + ' h' + (a.x2 - a.x1);
          return '<g class="ch-hit' + (shake === i ? ' ch-shake' : '') + '" data-key="word:' + i + '" role="button" tabindex="0" aria-label="' + esc(api.t(o.verb)) + '">'
            + '<rect x="' + (a.x1 - 6) + '" y="' + (a.y1 - 34) + '" width="' + (a.x2 - a.x1 + 12) + '" height="52" rx="9" fill="' + (on ? '#DCFCE7' : '#FFFDF9') + '" opacity="' + (on ? '1' : '.55') + '"/>'
            + '<path d="' + d + '" stroke="' + a.ink + '" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-dasharray="' + a.dash + '"/>'
            + '<path d="M' + a.x2 + ' ' + (a.y1 + (a.bend ? 0 : 0)) + ' l-9 -5 v10 z" fill="' + a.ink + '"/>'
            + '<text x="' + mid + '" y="' + (a.y1 - 12) + '" font-size="13" font-weight="800" text-anchor="middle" fill="' + a.ink + '">' + T(o.verb) + '</text>'
            + (on ? '<circle cx="' + mid + '" cy="' + (a.y1 - 18) + '" r="26" fill="none" stroke="#15803D" stroke-width="3" class="ch-ring"/>' : '')
            + '</g>';
        }).join('');

        root.innerHTML = '<div class="ch-wrap"><svg class="ch-stage" viewBox="0 0 360 400" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">'
          + '<rect width="360" height="400" fill="#FFFDF9"/>'
          + '<rect x="0" y="0" width="360" height="34" fill="#DCFCE7"/>'
          + '<text x="12" y="22" font-size="12" font-weight="700" fill="#14532D">'
          + T(done ? { en: 'all three movements, named', hi: 'तीनों चालें, नाम के साथ' } : (c.ask || { en: '', hi: '' }))
          + '</text>'
          + '<g class="ch-hit" data-key="replay" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'watch again', hi: 'फिर देखो' })) + '">'
          + '<rect x="282" y="6" width="72" height="22" rx="7" fill="#FFFDF9" stroke="#86EFAC" stroke-width="1.4"/>'
          + '<text x="318" y="21" font-size="12" font-weight="700" text-anchor="middle" fill="#14532D">' + T({ en: 'again', hi: 'फिर देखो' }) + '</text></g>'
          // the courtyard
          + '<rect x="0" y="34" width="360" height="150" fill="#E8F3E4"/>'
          + '<rect x="0" y="184" width="360" height="124" fill="#EFE3C8"/>'
          + '<path d="M0 184 h360" stroke="#D6C39A" stroke-width="2"/>'
          // the wall the painter slips behind
          + '<rect x="188" y="112" width="94" height="126" rx="5" fill="#D9C7A4" stroke="#B39C74" stroke-width="1.8"/>'
          + '<rect x="194" y="118" width="82" height="114" rx="3" fill="#E7D6B4" stroke="#C4B08A" stroke-width="1.2"/>'
          + '<path d="M198 132 h74 M198 148 h74 M198 164 h74 M198 180 h74 M198 196 h74 M198 212 h74" stroke="#CDBB97" stroke-width="1.2"/>'
          + '<path d="M188 112 h94" stroke="#A98F63" stroke-width="3"/>'
          // the trail: where the figure came from
          + (r.move === 'arrive'
            ? '<path d="M14 236 h' + (128 - 14) + '" stroke="#B39C74" stroke-width="2" stroke-dasharray="5 6" fill="none"/>'
            : r.move === 'slip'
              ? '<path d="M128 236 q26 4 44 -4" stroke="#B39C74" stroke-width="2" stroke-dasharray="5 6" fill="none"/>'
              : '<path d="M128 236 q52 8 116 -10" stroke="#B39C74" stroke-width="2" stroke-dasharray="5 6" fill="none"/>')
          + '<g transform="translate(128 240) scale(1.55) translate(-128 -240)">' + figure(128, 240, '#0F766E') + '</g>'
          + '<text x="180" y="298" font-size="11.5" font-weight="700" text-anchor="middle" fill="#6B6560">'
          + T(done ? { en: '', hi: '' } : { en: 'the figure has just moved', hi: 'आकृति अभी चली है' })
          + '</text>'
          + '<rect x="0" y="308" width="360" height="92" fill="#FFFDF9"/>'
          + words
          + '</svg></div>';
        if (calm) { const f = root.querySelector('.ch-fig'); if (f) f.setAttribute('class', 'ch-fig'); }
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'replay') { run += 1; ring = -1; render(); api.emit('replay'); return; }
        if (key.indexOf('word:') !== 0) return;
        const i = parseInt(key.slice(5), 10);
        const r = rounds[at];
        if (!r) return;
        if (i === r.answer) {
          ring = i; shake = null; render();
          api.emit('pick:right');
          api.record(api.t({ en: 'Named it: ', hi: 'नाम बताया: ' }) + api.t(r.options[i].verb));
          if (r.why) api.speak(api.t(r.why));
          setTimeout(() => { at += 1; ring = -1; shake = null; render(); if (at >= rounds.length) { api.celebrate(); api.emit('done'); } }, calm ? 1200 : 1500);
        } else {
          shake = i; ring = -1; render();
          api.emit('pick:wrong');
          api.nudge('word:' + i);
          api.record(api.t({ en: 'Wrong word: ', hi: 'ग़लत शब्द: ' }) + api.t(r.options[i].verb));
          setTimeout(() => { shake = null; render(); }, 420);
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
    },
  });
})();
