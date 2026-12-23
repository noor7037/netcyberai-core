// NetCyberAI Labs: चौराहे के तख़्ते. The मुहावरा is painted on a board with the line from the story under it, and the
// path splits into three signboards. Each signboard carries a small painted picture and a few words; the child taps
// the signboard whose picture shows what the मुहावरा means. The choices are things standing in the scene.
// Config: { rounds: [{ id, idiom: {en,hi}, line: {en,hi}, signs: [{ id, art, label: {en,hi} }], answer, why: {en,hi} }] }
//         art: ground | proud | shout | cowgold | cowthin | paildry | stare | glance | happy | heartfull
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const ARTS = ['ground', 'proud', 'shout', 'cowgold', 'cowthin', 'paildry', 'stare', 'glance', 'happy', 'heartfull'];
  const SLOTS = [[8, 176], [192, 176], [100, 300]];

  NCA_T.register({
    id: 'rasta',
    meta: {
      colour: '#7C2D12',
      tier: 'medium',
      name: { en: 'The signboards at the fork', hi: 'चौराहे के तख़्ते' },
      about: { en: 'Read the मुहावरा on the board, then tap the signboard that shows what it means.', hi: 'तख़्ते पर मुहावरा पढ़ो, फिर वह तख़्ता छुओ जो उसका अर्थ दिखाता है।' },
      subjects: 'hindi',
      config: '{ rounds: [{ id, idiom, line, signs: [{ id, art, label }], answer, why }] }  art: ground | proud | shout | cowgold | cowthin | paildry | stare | glance | happy | heartfull',
      targets: ['reset', 'sign:0', 'sign:1', 'sign:2'],
      events: ['pick:right', 'pick:wrong', 'done', 'reset'],
      notes: 'Three painted signboards at a fork. A wrong sign shakes; the right one lights and its reason appears.',
    },
    css: `
.rs-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.rs-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.rs-sign { cursor: pointer; }
.rs-sign text { pointer-events: none; }
.rs-sign.rs-shake { animation: rs-shake .34s ease-in-out 1; }
@keyframes rs-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
@media (prefers-reduced-motion: reduce) { .rs-sign.rs-shake { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const r = c.rounds;
      if (!Array.isArray(r) || r.length < 2 || r.length > 5) e.push('rounds: 2 to 5');
      (r || []).forEach((x, i) => {
        if (!x.id) e.push('round ' + (i + 1) + ': needs an id');
        if (!x.idiom || !x.idiom.en || !x.idiom.hi) e.push('round ' + (i + 1) + ': idiom needs en and hi');
        if (!x.line || !x.line.en || !x.line.hi) e.push('round ' + (i + 1) + ': line needs en and hi');
        if (!x.why || !x.why.en || !x.why.hi) e.push('round ' + (i + 1) + ': why needs en and hi');
        const s = x.signs || [];
        if (s.length !== 3) e.push('round ' + (i + 1) + ': exactly 3 signs');
        s.forEach((g, k) => {
          if (!g.id) e.push('round ' + (i + 1) + ' sign ' + (k + 1) + ': needs an id');
          if (ARTS.indexOf(g.art) < 0) e.push('round ' + (i + 1) + ' sign ' + (k + 1) + ': art must be one of ' + ARTS.join(', '));
          if (!g.label || !g.label.en || !g.label.hi) e.push('round ' + (i + 1) + ' sign ' + (k + 1) + ': label needs en and hi');
        });
        if (!(x.answer >= 0 && x.answer < s.length)) e.push('round ' + (i + 1) + ': answer must be a sign index');
      });
      return e;
    },

    keys() {
      return { targets: ['reset', 'sign:0', 'sign:1', 'sign:2'], events: ['pick:right', 'pick:wrong', 'done', 'reset'] };
    },

    demo: {
      rounds: [
        { id: 'r1', idiom: { en: 'लाज से गड़ जाना', hi: 'लाज से गड़ जाना' },
          line: { en: 'The master was pleased, and he sank with shame.', hi: 'सेठ खुश हुए, और वह लाज से गड़ गया।' },
          signs: [{ id: 's1', art: 'ground', label: { en: 'sunk with shame', hi: 'शर्म से धँस गया' } },
                  { id: 's2', art: 'proud', label: { en: 'stood up proud', hi: 'गर्व से खड़ा' } },
                  { id: 's3', art: 'shout', label: { en: 'shouted back', hi: 'चिल्ला पड़ा' } }], answer: 0,
          why: { en: 'लाज means shame, and गड़ जाना means to sink into the ground.', hi: 'लाज मतलब शर्म, और गड़ जाना मतलब ज़मीन में धँस जाना।' } },
        { id: 'r2', idiom: { en: 'दूध देने में कामधेनु', hi: 'दूध देने में कामधेनु' },
          line: { en: 'The cow gives so much milk it is like a wish granted.', hi: 'गाय इतना दूध देती है कि मुराद पूरी हो जाए।' },
          signs: [{ id: 's4', art: 'cowthin', label: { en: 'gives only a little', hi: 'थोड़ा दूध देती है' } },
                  { id: 's5', art: 'cowgold', label: { en: 'fills the pail', hi: 'बालटी भर देती है' } },
                  { id: 's6', art: 'paildry', label: { en: 'leaves the pail empty', hi: 'बालटी ख़ाली छोड़ देती है' } }], answer: 1,
          why: { en: 'कामधेनु is the wish-cow of old stories, so the phrase praises her milk.', hi: 'कामधेनु पुरानी कहानियों की मुराद पूरी करने वाली गाय है, इसलिए यह दूध की तारीफ़ है।' } },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const rounds = Array.isArray(c.rounds) ? c.rounds : [];
      const calm = reducedMotion();
      const T = (o) => esc(api.t(o));
      let at = 0, shake = null, lit = -1;

      function art(kind, x, y) {
        // one small painted picture inside a 56 x 44 box at (x, y)
        const cx = x + 28, cy = y + 24;
        if (kind === 'ground') {
          return '<rect x="' + (cx - 24) + '" y="' + (cy + 8) + '" width="48" height="12" fill="#C9A96A"/>'
            + '<circle cx="' + cx + '" cy="' + (cy - 2) + '" r="8" fill="#FCD34D"/>'
            + '<path d="M' + (cx - 9) + ' ' + (cy + 8) + ' q0 -8 9 -8 q9 0 9 8 z" fill="#0F766E"/>'
            + '<path d="M' + (cx - 26) + ' ' + (cy + 6) + ' q6 -4 8 0" stroke="#8C7A5B" stroke-width="1.4" fill="none"/>'
            + '<path d="M' + (cx + 18) + ' ' + (cy + 6) + ' q6 -4 8 0" stroke="#8C7A5B" stroke-width="1.4" fill="none"/>';
        }
        if (kind === 'proud') {
          return '<circle cx="' + cx + '" cy="' + (cy - 8) + '" r="7" fill="#FCD34D"/>'
            + '<path d="M' + (cx - 8) + ' ' + (cy + 16) + ' q0 -20 8 -20 q8 0 8 20 z" fill="#B45309"/>'
            + '<path d="M' + (cx - 8) + ' ' + (cy + 2) + ' q-6 4 -8 8 M' + (cx + 8) + ' ' + (cy + 2) + ' q6 4 8 8" stroke="#B45309" stroke-width="2" fill="none"/>';
        }
        if (kind === 'shout') {
          return '<circle cx="' + cx + '" cy="' + (cy - 6) + '" r="8" fill="#FCD34D"/>'
            + '<ellipse cx="' + cx + '" cy="' + (cy + 2) + '" rx="3.4" ry="2.6" fill="#B42318"/>'
            + '<path d="M' + (cx - 10) + ' ' + (cy + 18) + ' q0 -14 10 -14 q10 0 10 14 z" fill="#6D28D9"/>'
            + '<path d="M' + (cx + 14) + ' ' + (cy - 12) + ' h8 M' + (cx + 14) + ' ' + (cy - 4) + ' h10 M' + (cx + 14) + ' ' + (cy + 4) + ' h8" stroke="#B42318" stroke-width="1.8" stroke-linecap="round"/>';
        }
        if (kind === 'cowgold') {
          return '<circle cx="' + (cx + 2) + '" cy="' + (cy + 2) + '" r="20" fill="#FDE68A" opacity=".7"/>'
            + '<ellipse cx="' + (cx - 2) + '" cy="' + (cy + 2) + '" rx="14" ry="9" fill="#F5F0E6" stroke="#8C7A5B" stroke-width="1"/>'
            + '<circle cx="' + (cx + 10) + '" cy="' + (cy - 2) + '" r="5" fill="#F5F0E6" stroke="#8C7A5B" stroke-width="1"/>'
            + '<path d="M' + (cx - 12) + ' ' + (cy + 12) + ' h20 l-3 10 h-14 z" fill="#FFFDF9" stroke="#64748B" stroke-width="1"/>';
        }
        if (kind === 'cowthin') {
          return '<ellipse cx="' + (cx - 2) + '" cy="' + (cy + 2) + '" rx="14" ry="5" fill="#F5F0E6" stroke="#8C7A5B" stroke-width="1"/>'
            + '<circle cx="' + (cx + 10) + '" cy="' + (cy - 2) + '" r="4.4" fill="#F5F0E6" stroke="#8C7A5B" stroke-width="1"/>'
            + '<path d="M' + (cx - 12) + ' ' + (cy + 8) + ' h18 l-2 6 h-14 z" fill="#E2E8F0" stroke="#64748B" stroke-width="1"/>'
            + '<path d="M' + (cx - 6) + ' ' + (cy + 8) + ' v4 M' + (cx + 2) + ' ' + (cy + 8) + ' v4" stroke="#8C7A5B" stroke-width="1.4"/>';
        }
        if (kind === 'paildry') {
          return '<path d="M' + (cx - 14) + ' ' + (cy + 4) + ' h28 l-4 18 h-20 z" fill="#E2E8F0" stroke="#64748B" stroke-width="1.2"/>'
            + '<path d="M' + (cx - 10) + ' ' + (cy + 12) + ' h20" stroke="#94A3B8" stroke-width="1.2"/>'
            + '<path d="M' + (cx - 12) + ' ' + (cy - 2) + ' q12 -8 24 0" stroke="#64748B" stroke-width="1.4" fill="none"/>';
        }
        if (kind === 'stare') {
          return '<g><ellipse cx="' + (cx - 9) + '" cy="' + cy + '" rx="9" ry="6" fill="#FFFDF9" stroke="#1C1B1A" stroke-width="1.4"/>'
            + '<ellipse cx="' + (cx + 9) + '" cy="' + cy + '" rx="9" ry="6" fill="#FFFDF9" stroke="#1C1B1A" stroke-width="1.4"/>'
            + '<circle cx="' + (cx - 9) + '" cy="' + cy + '" r="3" fill="#1C1B1A"/><circle cx="' + (cx + 9) + '" cy="' + cy + '" r="3" fill="#1C1B1A"/></g>'
            + '<path d="M' + (cx - 18) + ' ' + (cy - 10) + ' h36" stroke="#1C1B1A" stroke-width="1.6"/>';
        }
        if (kind === 'glance') {
          return '<ellipse cx="' + (cx - 4) + '" cy="' + cy + '" rx="10" ry="6" fill="#FFFDF9" stroke="#1C1B1A" stroke-width="1.4"/>'
            + '<circle cx="' + (cx - 1) + '" cy="' + cy + '" r="3" fill="#1C1B1A"/>'
            + '<path d="M' + (cx + 10) + ' ' + (cy + 6) + ' q12 -2 14 -12" stroke="#0F766E" stroke-width="1.8" fill="none"/>'
            + '<path d="M' + (cx + 24) + ' ' + (cy - 6) + ' l-1 7 l-6 -3 z" fill="#0F766E"/>';
        }
        if (kind === 'happy') {
          return '<circle cx="' + cx + '" cy="' + cy + '" r="14" fill="#FDE68A" stroke="#EAB308" stroke-width="1.4"/>'
            + '<circle cx="' + (cx - 5) + '" cy="' + (cy - 3) + '" r="2" fill="#1C1B1A"/><circle cx="' + (cx + 5) + '" cy="' + (cy - 3) + '" r="2" fill="#1C1B1A"/>'
            + '<path d="M' + (cx - 6) + ' ' + (cy + 4) + ' q6 6 12 0" stroke="#1C1B1A" stroke-width="1.8" fill="none"/>';
        }
        return '<path d="M' + cx + ' ' + (cy + 12) + ' q-16 -10 -16 -18 q0 -9 8 -9 q5 0 8 6 q3 -6 8 -6 q8 0 8 9 q0 8 -16 18 z" fill="#FBE6E3" stroke="#B42318" stroke-width="1.4"/>'
          + '<path d="M' + (cx - 6) + ' ' + (cy - 8) + ' q6 4 12 0" stroke="#B42318" stroke-width="1.2" fill="none"/>'
          + '<circle cx="' + (cx - 3) + '" cy="' + (cy - 12) + '" r="1.6" fill="#FFFDF9"/>';
      }

      function render() {
        const done = at >= rounds.length;
        const r = done ? null : rounds[at];
        let signs = '';
        if (r) {
          r.signs.forEach((g, i) => {
            const slot = SLOTS[i % SLOTS.length];
            const x = slot[0], y = slot[1];
            const on = lit === i;
            signs += '<g class="rs-sign' + (shake === i ? ' rs-shake' : '') + '" data-key="sign:' + i + '" role="button" tabindex="0" aria-label="' + esc(api.t(g.label)) + '">'
              + '<rect x="' + (x + 70) + '" y="' + (y + 92) + '" width="10" height="22" rx="3" fill="#6B4A2A"/>'
              + '<rect x="' + x + '" y="' + y + '" width="160" height="94" rx="8" fill="' + (on ? '#FDE68A' : '#E7CE96') + '" stroke="' + (on ? '#0F766E' : '#8C5A26') + '" stroke-width="' + (on ? 2.6 : 1.6) + '"/>'
              + '<rect x="' + (x + 6) + '" y="' + (y + 6) + '" width="148" height="82" rx="5" fill="#FBF7EF" stroke="#C9B48C" stroke-width="1"/>'
              + art(g.art, x + 52, y + 10)
              + '<text x="' + (x + 80) + '" y="' + (y + 74) + '" font-size="11.5" font-weight="700" text-anchor="middle" fill="#33230F">' + T(g.label) + '</text>'
              + '</g>';
          });
        }

        root.innerHTML = '<div class="rs-wrap"><svg class="rs-stage" viewBox="0 0 360 430" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">'
          + '<rect width="360" height="430" fill="#FFFDF9"/>'
          + '<rect x="0" y="0" width="360" height="30" fill="#FEF3C7"/>'
          + '<text x="12" y="20" font-size="12" font-weight="700" fill="#854D0E">'
          + T(done ? { en: 'every मुहावरा read', hi: 'हर मुहावरा पढ़ लिया' } : { en: 'round ' + (at + 1) + ' of ' + rounds.length, hi: 'दौर ' + (at + 1) + ' / ' + rounds.length })
          + '</text>'
          + '<g class="rs-sign" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से' })) + '">'
          + '<rect x="288" y="4" width="66" height="22" rx="7" fill="#FFFDF9" stroke="#D9CDB4" stroke-width="1.2"/>'
          + '<text x="321" y="19" font-size="12" font-weight="700" text-anchor="middle" fill="#7A4E00">' + T({ en: 'again', hi: 'फिर से' }) + '</text></g>'
          // the painted board with the मुहावरा, and the story line under it
          + '<rect x="10" y="36" width="340" height="46" rx="7" fill="#3E3222" stroke="#5B4630" stroke-width="2"/>'
          + '<text x="180" y="65" font-size="17" font-weight="800" text-anchor="middle" fill="#FBF3E0">'
          + (r ? esc(r.idiom.hi) : '') + '</text>'
          + '<rect x="10" y="88" width="340" height="34" rx="6" fill="#FFFDF9" stroke="#C9B48C" stroke-width="1.4"/>'
          + '<text x="180" y="110" font-size="11.5" text-anchor="middle" fill="#4A3418">'
          + T(done ? { en: 'all three read', hi: 'तीनों पढ़ लिए' } : r.line) + '</text>'
          // the fork
          + '<path d="M180 128 l-70 44 M180 128 l70 44 M180 128 v40" stroke="#C9A96A" stroke-width="2.4" fill="none"/>'
          + signs
          // the reason line at the foot
          + '<rect x="10" y="398" width="340" height="24" rx="6" fill="#FBF1D3"/>'
          + '<text x="180" y="414" font-size="11.5" font-weight="700" text-anchor="middle" fill="#7A4E00">'
          + T(lit >= 0 && !done ? r.why : { en: 'tap the signboard that shows the meaning', hi: 'वह तख़्ता छुओ जो अर्थ दिखाता है' })
          + '</text>'
          + '</svg></div>';
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reset') { at = 0; lit = -1; shake = null; render(); api.emit('reset'); return; }
        if (key.indexOf('sign:') !== 0) return;
        const i = parseInt(key.slice(5), 10);
        const r = rounds[at];
        if (!r) return;
        if (i === r.answer) {
          lit = i;
          shake = null;
          render();
          api.emit('pick:right');
          api.record(api.t({ en: 'Read the मुहावरा', hi: 'मुहावरा पढ़ा' }));
          setTimeout(() => {
            at += 1;
            lit = -1;
            render();
            if (at >= rounds.length) { api.celebrate(); api.emit('done'); }
          }, calm ? 0 : 1200);
        } else {
          shake = i;
          render();
          api.toast(api.t({ en: 'That picture shows something else. Read the line again.', hi: 'वह चित्र कुछ और दिखाता है। पंक्ति फिर पढ़ो।' }));
          api.emit('pick:wrong');
        }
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
