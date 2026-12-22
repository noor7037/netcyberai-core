// NetCyberAI Labs: एक और अनेक. One thing stands alone on the shelf; somewhere beside it the same thing stands in
// a row. The child pairs them by looking at what is there, and only then do the two words appear on the tag.
// The pairing is made by the eye, not by reading two columns.
// Config: { pairs: [{ id, one: {en,hi}, many: {en,hi}, art }] }  3 to 5 pairs
//         art: statue | palanquin | bucket | splint
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const ARTS = ['statue', 'palanquin', 'bucket', 'splint'];

  NCA_T.register({
    id: 'anek',
    meta: {
      colour: '#7C3AED',
      tier: 'easy',
      name: { en: 'One and many', hi: 'एक और अनेक' },
      about: { en: 'One thing stands alone; the same thing stands in a row. Pair them, and the tag tells you both words.',
               hi: 'एक चीज़ अकेली खड़ी है; वही चीज़ कतार में खड़ी है। जोड़ो, तभी ताक पर दोनों शब्द लिखे आएँगे।' },
      subjects: 'hindi',
      config: '{ pairs: [{ id, one: {en,hi}, many: {en,hi}, art }] }  3 to 5 pairs; art: statue | palanquin | bucket | splint',
      targets: ['reset', 'one:<id>', 'many:<id>'],
      events: ['pair:right', 'pair:wrong', 'done', 'reset'],
      notes: 'Tap the single thing, then the row of the same thing. A right pair hangs its tag on the rack below.',
    },
    css: `
.an-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.an-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.an-card { cursor: pointer; }
.an-card text { pointer-events: none; }
.an-card.an-lift { animation: an-lift 1.2s ease-in-out infinite; }
@keyframes an-lift { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
.an-card.an-shake { animation: an-shake .34s ease-in-out 1; }
@keyframes an-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
.an-join { animation: an-join .45s ease-out 1; }
@keyframes an-join { 0% { opacity: 0; transform: translateY(-10px); } 100% { opacity: 1; transform: translateY(0); } }
@media (prefers-reduced-motion: reduce) { .an-card.an-lift, .an-card.an-shake, .an-join { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (!Array.isArray(c.pairs) || c.pairs.length < 3 || c.pairs.length > 5) e.push('pairs: 3 to 5');
      (c.pairs || []).forEach((p, i) => {
        if (!p.id) e.push('pair ' + (i + 1) + ': needs an id');
        if (ARTS.indexOf(p.art) < 0) e.push('pair ' + (i + 1) + ': art must be one of ' + ARTS.join(', '));
        ['one', 'many'].forEach((k) => {
          if (!p[k] || !p[k].en || !p[k].hi) e.push('pair ' + (i + 1) + ': ' + k + ' needs en and hi');
        });
      });
      const ids = (c.pairs || []).map((p) => p.id);
      if (new Set(ids).size !== ids.length) e.push('each pair once');
      return e;
    },

    keys(config) {
      const c = config || {};
      return {
        targets: ['reset', ...(c.pairs || []).flatMap((p) => ['one:' + p.id, 'many:' + p.id])],
        events: ['pair:right', 'pair:wrong', 'done', 'reset'],
      };
    },

    demo: {
      pairs: [
        { id: 'murti', one: { en: 'statue', hi: 'मूर्ति' }, many: { en: 'statues', hi: 'मूर्तियाँ' }, art: 'statue' },
        { id: 'palki', one: { en: 'palanquin', hi: 'पालकी' }, many: { en: 'palanquins', hi: 'पालकियाँ' }, art: 'palanquin' },
        { id: 'balti', one: { en: 'bucket', hi: 'बालटी' }, many: { en: 'buckets', hi: 'बालटियाँ' }, art: 'bucket' },
        { id: 'khapchi', one: { en: 'bamboo splint', hi: 'खपच्ची' }, many: { en: 'bamboo splints', hi: 'खपच्चियाँ' }, art: 'splint' },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const pairs = Array.isArray(c.pairs) ? c.pairs : [];
      const calm = reducedMotion();
      const T = (o) => esc(api.t(o));
      const paired = {};
      let heldOne = null;
      let shake = null;
      let fresh = null;

      // one drawn object, in its own box around (cx, cy), scaled by s
      function obj(kind, cx, cy, s, rot) {
        const p = (n) => (cx + n * s).toFixed(1);
        const q = (n) => (cy + n * s).toFixed(1);
        const d = (n) => (n * s).toFixed(1);
        let g = '';
        if (kind === 'statue') {
          g = '<path d="M' + p(0) + ' ' + q(4) + ' q-' + d(9) + ' 0 -' + d(9) + ' -' + d(14) + ' q' + d(9) + ' -' + d(6) + ' ' + d(18) + ' 0 q0 ' + d(14) + ' -' + d(9) + ' ' + d(14) + ' z" fill="#C9A227" stroke="#7A5810" stroke-width="1"/>'
            + '<circle cx="' + p(0) + '" cy="' + q(-14) + '" r="' + d(5) + '" fill="#E8C87A" stroke="#7A5810" stroke-width="1"/>'
            + '<rect x="' + p(-10) + '" y="' + q(4) + '" width="' + d(20) + '" height="' + d(4) + '" rx="1" fill="#B08A5A" stroke="#7A5810" stroke-width=".8"/>';
        } else if (kind === 'palanquin') {
          g = '<rect x="' + p(-11) + '" y="' + q(-10) + '" width="' + d(22) + '" height="' + d(16) + '" rx="2" fill="#C79A4E" stroke="#7A5810" stroke-width="1"/>'
            + '<path d="M' + p(-14) + ' ' + q(-10) + ' q' + d(14) + ' -' + d(10) + ' ' + d(28) + ' 0 z" fill="#8C3B2E"/>'
            + '<path d="M' + p(-16) + ' ' + q(8) + ' h' + d(32) + '" stroke="#5E3B12" stroke-width="' + d(2) + '" stroke-linecap="round"/>'
            + '<rect x="' + p(-4) + '" y="' + q(-8) + '" width="' + d(8) + '" height="' + d(12) + '" fill="#F7E1B0" opacity=".9"/>';
        } else if (kind === 'bucket') {
          g = '<path d="M' + p(-8) + ' ' + q(-6) + ' h' + d(16) + ' l-' + d(2) + ' ' + d(14) + ' h-' + d(12) + ' z" fill="#B98A4B" stroke="#6B4A22" stroke-width="1"/>'
            + '<ellipse cx="' + p(0) + '" cy="' + q(-5) + '" rx="' + d(8) + '" ry="' + d(2.4) + '" fill="#6FA8C7"/>'
            + '<path d="M' + p(-8) + ' ' + q(-8) + ' q' + d(8) + ' -' + d(9) + ' ' + d(16) + ' 0" stroke="#8A6A42" stroke-width="1.2" fill="none"/>';
        } else {
          // a bamboo splint: a long thin sliver with grain along it, split into two at one end
          g = '<path d="M' + p(-4) + ' ' + q(15) + ' L' + p(-1) + ' ' + q(-13) + ' L' + p(1) + ' ' + q(-13) + ' L' + p(-1) + ' ' + q(15) + ' z" fill="#E4D6B0" stroke="#8A7A3E" stroke-width=".9"/>'
            + '<path d="M' + p(2) + ' ' + q(-13) + ' L' + p(4) + ' ' + q(4) + ' L' + p(7) + ' ' + q(15) + ' L' + p(5) + ' ' + q(15) + ' L' + p(2) + ' ' + q(4) + ' z" fill="#D9CBA0" stroke="#8A7A3E" stroke-width=".9"/>'
            + '<path d="M' + p(-2) + ' ' + q(-4) + ' l' + d(1) + ' ' + d(12) + ' M' + p(0) + ' ' + q(-8) + ' l' + d(1) + ' ' + d(6) + '" stroke="#B8A672" stroke-width=".8"/>';
        }
        return '<g transform="rotate(' + rot + ' ' + cx + ' ' + cy + ')">' + g + '</g>';
      }

      // four places on the upper shelf for the rows, four on the lower shelf for the single ones
      const TOP = [52, 140, 228, 316];
      const LOW = [52, 140, 228, 316];

      function render() {
        const done = pairs.length > 0 && Object.keys(paired).length === pairs.length;

        // the rows: three of each thing standing together
        const rows = pairs.map((p, i) => {
          if (paired[p.id]) return '';
          const cx = TOP[i];
          const on = heldOne === p.id;
          const cls = 'an-card' + (shake === p.id ? ' an-shake' : '');
          const figs = [0, 1, 2].map((k) => obj(p.art, cx - 12 + k * 12, 118, 0.78, k === 0 ? -4 : k === 2 ? 4 : 0)).join('');
          return '<g class="' + cls + '" data-key="many:' + esc(p.id) + '" role="button" tabindex="0" aria-label="' + esc(api.t(p.many)) + '">'
            + '<rect x="' + (cx - 30) + '" y="86" width="60" height="56" rx="6" fill="' + (on ? '#F3EEFF' : 'transparent') + '"/>'
            + figs + '</g>';
        }).join('');

        // the single ones standing in front, each its own thing
        const order = [2, 0, 3, 1, 4].slice(0, pairs.length);
        const singles = order.map((pi, i) => {
          const p = pairs[pi];
          if (!p || paired[p.id]) return '';
          const cx = LOW[i];
          const on = heldOne === p.id;
          const cls = 'an-card' + (on ? ' an-lift' : '') + (shake === p.id && heldOne === p.id ? ' an-shake' : '');
          return '<g class="' + cls + '" data-key="one:' + esc(p.id) + '" role="button" tabindex="0" aria-label="' + esc(api.t(p.one)) + '">'
            + '<ellipse cx="' + cx + '" cy="212" rx="18" ry="4" fill="#3A2A5A" opacity=".35"/>'
            + obj(p.art, cx, 196, 1.25, i % 2 ? 5 : -4)
            + '</g>';
        }).join('');

        // the rack at the bottom: four pegs, and a tag on each peg that has been earned
        const pegs = pairs.map((p, i) => {
          const x = 42 + i * 80;
          const got = paired[p.id];
          const tag = got
            ? '<g class="' + (fresh === p.id ? 'an-join' : '') + '">'
              + '<path d="M' + x + ' 348 v8" stroke="#C9B48C" stroke-width="2"/>'
              + '<rect x="' + (x - 36) + '" y="356" width="72" height="40" rx="4" fill="#FFF3D0" stroke="#7C3AED" stroke-width="2"/>'
              + '<text x="' + x + '" y="372" font-size="12.5" font-weight="800" text-anchor="middle" fill="#3B1D7A">' + T(p.one) + '</text>'
              + '<text x="' + x + '" y="388" font-size="12.5" font-weight="800" text-anchor="middle" fill="#4C1D95">' + T(p.many) + '</text></g>'
            : '<path d="M' + x + ' 348 v8" stroke="#C9B48C" stroke-width="2"/>'
              + '<rect x="' + (x - 36) + '" y="356" width="72" height="40" rx="4" fill="#E4D6B8" stroke="#C9B48C" stroke-width="1.4"/>'
              + obj(p.art, x - 18, 376, 0.62, 0)
              + '<text x="' + (x + 14) + '" y="382" font-size="15" font-weight="800" text-anchor="middle" fill="#8A7A5E">?</text>';
          return tag;
        }).join('');

        root.innerHTML = '<div class="an-wrap"><svg class="an-stage" viewBox="0 0 360 430" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">'
          + '<defs><linearGradient id="an-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBF3E4"/><stop offset="1" stop-color="#EFE4CC"/></linearGradient>'
          + '<linearGradient id="an-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C89B62"/><stop offset="1" stop-color="#9A6E3A"/></linearGradient></defs>'
          + '<rect width="360" height="430" fill="url(#an-wall)"/>'
          + '<rect x="0" y="0" width="360" height="26" fill="#EFE4CC"/>'
          + '<text x="12" y="18" font-size="12" font-weight="800" fill="#3B1D7A">'
          + T(done ? { en: 'every tag is hung', hi: 'हर ताक पर नाम टँग गया' }
                  : (heldOne ? { en: 'now find its row', hi: 'अब उसकी कतार ढूँढ़ो' }
                             : { en: 'tap one thing, then its row', hi: 'पहले एक चीज़ छुओ, फिर उसकी कतार' }))
          + '</text>'
          + '<g class="an-card" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से' })) + '">'
          + '<rect x="288" y="2" width="66" height="22" rx="7" fill="#FFFDF9" stroke="#D9CDB4" stroke-width="1.2"/>'
          + '<text x="321" y="17" font-size="12" font-weight="700" text-anchor="middle" fill="#7A4E00">' + T({ en: 'again', hi: 'फिर से' }) + '</text></g>'
          // the shelf the rows stand on
          + '<rect x="0" y="140" width="360" height="14" fill="url(#an-wood)"/>'
          + '<path d="M0 142 q180 -3 360 0" stroke="#B08A5A" stroke-width="1.6" fill="none"/>'
          + '<text x="8" y="82" font-size="12" font-weight="800" fill="#4C1D95">' + T({ en: 'rows on the shelf', hi: 'ताक पर कतारें' }) + '</text>'
          + rows
          // the lower shelf, where the single ones stand
          + '<rect x="0" y="216" width="360" height="12" fill="url(#an-wood)"/>'
          + singles
          + '<text x="8" y="244" font-size="12" font-weight="800" fill="#4C1D95">' + T({ en: 'one at a time', hi: 'एक-एक' }) + '</text>'
          + '<rect x="0" y="266" width="360" height="8" rx="3" fill="#C89B62"/>'
          + '<text x="180" y="288" font-size="12" font-weight="700" text-anchor="middle" fill="#8A6A42">'
          + T({ en: 'look, then name: one and its many', hi: 'देखो, फिर नाम दो: एक और उसका अनेक' }) + '</text>'
          // the rack below
          + '<rect x="0" y="316" width="360" height="114" fill="#3B2A5A"/>'
          + '<rect x="8" y="322" width="344" height="8" rx="4" fill="#8A6A42"/>'
          + '<text x="180" y="414" font-size="12" font-weight="700" text-anchor="middle" fill="#DDD2F5">'
          + T({ en: 'a paired tag carries both words', hi: 'जुड़ी ताक पर दोनों शब्द लिखे आते हैं' }) + '</text>'
          + '<text x="180" y="340" font-size="12" font-weight="700" text-anchor="middle" fill="#DDD2F5">'
          + T({ en: 'the tag rack: one word and its many', hi: 'ताक: एक और उसका अनेक' })
          + '</text>'
          + pegs
          + '</svg></div>';
        fresh = null;
        void calm;
      }

      function pick(which, id) {
        if (which === 'one') {
          heldOne = id;
          shake = null;
          render();
          return;
        }
        if (!heldOne) {
          api.toast(api.t({ en: 'Tap one thing on the lower shelf first.', hi: 'पहले नीचे की ताक से एक चीज़ छुओ।' }));
          return;
        }
        if (heldOne === id) {
          paired[id] = true;
          fresh = id;
          heldOne = null;
          shake = null;
          render();
          api.emit('pair:right');
          const p = pairs.find((q) => q.id === id) || {};
          api.record(api.t({ en: 'Paired: ' + ((p.one || {}).en || id), hi: ((p.one || {}).hi || id) + ' जोड़ा' }));
          if (Object.keys(paired).length === pairs.length) { api.celebrate(); api.emit('done'); }
        } else {
          shake = heldOne;
          render();
          api.toast(api.t({
            en: 'That row is a different thing. Look at the shape, then at its row.',
            hi: 'वह कतार दूसरी चीज़ की है। आकार देखो, फिर उसकी कतार देखो।',
          }));
          api.emit('pair:wrong');
        }
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reset') {
          Object.keys(paired).forEach((k) => delete paired[k]);
          heldOne = null;
          shake = null;
          render();
          api.emit('reset');
          return;
        }
        if (key.indexOf('one:') === 0) { pick('one', key.slice(4)); return; }
        if (key.indexOf('many:') === 0) { pick('many', key.slice(5)); return; }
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
