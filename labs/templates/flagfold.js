// NetCyberAI Labs: the school flagpole, and three folded strips of cloth on a table below it. The strips lie in a heap,
// not in a column, so their position never tells the child which band goes where. Tap a strip and it settles at the next
// free band from the top; if it is not the band for that place it does not go on. Three bands placed, then the brass
// chakra settles into the middle of the white band, the flag unfurls and begins to wave.
// Config: { hoist: true }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const ORDER = ['saffron', 'white', 'green'];
  const COLOUR = { saffron: '#FF7A1A', white: '#FFFFFF', green: '#1B7A2F' };
  const EDGE = { saffron: '#C0560E', white: '#C9C4B4', green: '#0F5220' };
  const NAME = {
    saffron: { en: 'saffron', hi: 'केसरिया' },
    white: { en: 'white', hi: 'सफ़ेद' },
    green: { en: 'green', hi: 'हरा' },
  };
  // the heap: deliberately not in flag order, either left to right or top to bottom
  const HEAP = { white: [130, 330, 8], green: [210, 322, -9], saffron: [290, 330, -4] };

  NCA_T.register({
    id: 'flagfold',
    meta: {
      colour: '#FF7A1A',
      tier: 'mid',
      name: { en: 'Hoist the flag', hi: 'झंडा फहराओ' },
      about: { en: 'Three folded strips of cloth and a brass chakra: put the bands on the mast in the right order, set the chakra in the white band, and the flag unfurls and waves.',
               hi: 'कपड़े की तीन मुड़ी पट्टियाँ और पीतल का चक्र: पट्टियों को सही क्रम में डंडे पर चढ़ाओ, चक्र को सफ़ेद पट्टी में बैठाओ, और झंडा खुलकर लहराने लगता है।' },
      subjects: 'evs 4-6 (our country, national symbols), social science 6 (our nation)',
      config: '{ hoist: true }',
      targets: ['strip:saffron', 'strip:white', 'strip:green', 'chakra', 'reset'],
      events: ['placed:saffron', 'placed:white', 'placed:green', 'wrong:saffron', 'wrong:white', 'wrong:green', 'chakra-in', 'hoisted', 'reset'],
      notes: 'The band order is the rule of the flag, held in the template, so a config cannot put green on top. The three strips lie in a heap at different angles, so the layout never shows the answer.',
    },
    css: `
.ff-hit { cursor: pointer; }
.ff-hit:focus-visible .ff-ring { stroke: #02CFF9; stroke-width: 4; }
@keyframes ffWave { 0%,100% { transform: skewY(0deg) } 50% { transform: skewY(1.4deg) } }
.ff-wave { animation: ffWave 3.6s ease-in-out infinite; transform-origin: 250px 88px; }
@media (prefers-reduced-motion: reduce) { .ff-wave { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.hoist !== undefined && c.hoist !== true) e.push('hoist must be true: this lab is about hoisting the flag');
      return e;
    },

    keys() {
      return {
        targets: ['strip:saffron', 'strip:white', 'strip:green', 'chakra', 'reset'],
        events: ['placed:saffron', 'placed:white', 'placed:green', 'wrong:saffron', 'wrong:white', 'wrong:green', 'chakra-in', 'hoisted', 'reset'],
      };
    },

    demo: { hoist: true },

    mount(root, config, api) {
      const placed = [];
      let chakra = false, hoisted = false;

      function stripArt(colour, x, y, rot) {
        let g = '<g transform="translate(' + x + ',' + y + ') rotate(' + rot + ')">';
        g += '<path d="M-38 0 h76 q4 0 4 4 v14 q0 4 -4 4 h-76 q-4 0 -4 -4 v-14 q0 -4 4 -4 z" fill="' + COLOUR[colour] + '" stroke="' + EDGE[colour] + '" stroke-width="2"/>';
        g += '<path d="M-30 5 q26 -6 56 0" fill="none" stroke="' + EDGE[colour] + '" stroke-width="1.2" opacity=".7"/>';
        g += '<path d="M-34 14 q24 -5 50 0" fill="none" stroke="' + EDGE[colour] + '" stroke-width="1.2" opacity=".5"/>';
        return g + '</g>';
      }
      function chakraArt(x, y, r) {
        let g = '<g transform="translate(' + x + ',' + y + ')">';
        g += '<circle r="' + r + '" fill="#1D4ED8" stroke="#12357F" stroke-width="1.4"/>';
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          g += '<path d="M0 0 L' + (Math.cos(a) * r * 0.86).toFixed(1) + ' ' + (Math.sin(a) * r * 0.86).toFixed(1) + '" stroke="#FFFFFF" stroke-width="0.9"/>';
        }
        g += '<circle r="' + (r * 0.2).toFixed(1) + '" fill="#FFFFFF"/>';
        return g + '</g>';
      }
      function scene() {
        let s = '<defs><linearGradient id="ffSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCF0FB"/><stop offset="1" stop-color="#F7FCFF"/></linearGradient></defs>';
        s += '<rect width="' + W + '" height="' + H + '" fill="url(#ffSky)"/>';
        s += '<rect x="0" y="300" width="' + W + '" height="' + (H - 300) + '" fill="#CFE3B4"/>';
        s += '<path d="M0 300 h' + W + '" stroke="#9DBA7C" stroke-width="2"/>';
        s += '<text x="14" y="24" font-size="10.5" font-weight="800" fill="#3B4A5C">' + esc(api.t({ en: 'the school flagpole', hi: 'स्कूल का झंडा डंडा' })) + '</text>';
        s += '<rect x="246" y="44" width="7" height="268" rx="3" fill="#B7C0C9" stroke="#5C6672" stroke-width="1.6"/>';
        s += '<circle cx="249.5" cy="40" r="7" fill="#F5B90A" stroke="#B98F1E" stroke-width="1.6"/>';
        s += '<path d="M232 312 h35 l-6 12 h-23 z" fill="#9AA5B1" stroke="#5C6672" stroke-width="1.6"/>';
        s += '<g class="' + (hoisted ? 'ff-wave' : '') + '">';
        placed.forEach((colour, i) => {
          const y = 60 + i * 20;
          s += '<rect x="253" y="' + y + '" width="96" height="20" fill="' + COLOUR[colour] + '" stroke="' + EDGE[colour] + '" stroke-width="1.4"/>';
        });
        if (chakra) s += chakraArt(301, 90, 8);
        s += '</g>';
        s += '<rect x="18" y="336" width="334" height="12" rx="3" fill="#C9A06A" stroke="#8A6B3A" stroke-width="2"/>';
        s += '<path d="M34 348 v30 M336 348 v30" stroke="#8A6B3A" stroke-width="3"/>';
        ORDER.forEach((colour) => {
          if (placed.indexOf(colour) >= 0) return;
          const p = HEAP[colour];
          s += '<g class="ff-hit" data-key="strip:' + colour + '" role="button" tabindex="0" aria-label="' + esc(api.t(NAME[colour])) + '">';
          s += '<rect class="ff-ring" x="' + (p[0] - 42) + '" y="' + (p[1] - 26) + '" width="84" height="40" fill="transparent"/>';
          s += stripArt(colour, p[0], p[1], p[2]);
          s += '</g>';
        });
        s += '<g class="ff-hit" data-key="chakra" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'the brass chakra', hi: 'पीतल का चक्र' })) + '">';
        s += '<ellipse class="ff-ring" cx="50" cy="326" rx="24" ry="15" fill="transparent"/>';
        if (!chakra) {
          s += '<ellipse cx="50" cy="330" rx="20" ry="6" fill="#DCA968" stroke="#6E3F16" stroke-width="1.6"/>';
          s += chakraArt(50, 322, 10);
        }
        s += '</g>';
        s += '<g class="ff-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="ff-ring" x="292" y="6" width="64" height="22" rx="4" fill="#DCA968" stroke="#6E3F16" stroke-width="1.8"/>';
        s += '<text x="324" y="21" text-anchor="middle" font-size="10.5" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A flagpole with a partly built flag, a table below holding three folded strips of cloth and a brass chakra on a tray',
            hi: 'झंडे का डंडा जिस पर अधूरा झंडा है, नीचे मेज़ पर कपड़े की तीन मुड़ी पट्टियाँ और पीतल की तश्तरी पर चक्र' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { placed.length = 0; chakra = false; hoisted = false; draw(); api.emit('reset'); return; }
        if (k.indexOf('strip:') === 0) {
          const colour = k.slice(6);
          if (!api.allowed('strip:' + colour)) { api.nudge('strip:' + colour); return; }
          const want = ORDER[placed.length];
          if (colour !== want) {
            api.emit('wrong:' + colour);
            api.nudge(api.t({ en: 'That band does not go next. The band on top is saffron.', hi: 'यह पट्टी अगली नहीं है। सबसे ऊपर केसरिया होती है।' }));
            return;
          }
          placed.push(colour); draw();
          api.emit('placed:' + colour);
          api.record(api.t({ en: NAME[colour].en + ' band in place.', hi: NAME[colour].hi + ' पट्टी लग गई।' }));
          return;
        }
        if (k === 'chakra') {
          if (!api.allowed('chakra')) { api.nudge('chakra'); return; }
          if (placed.length < 3) { api.nudge(api.t({ en: 'All three bands go on first.', hi: 'पहले तीनों पट्टियाँ चढ़ाओ।' })); return; }
          if (chakra) { api.record(api.t({ en: 'The chakra is already in the white band.', hi: 'चक्र सफ़ेद पट्टी में लगा है।' })); return; }
          chakra = true; draw();
          api.emit('chakra-in');
          api.record(api.t({ en: 'The chakra sits in the middle of the white band.', hi: 'चक्र सफ़ेद पट्टी के बीच में बैठता है।' }));
          if (!hoisted) { hoisted = true; draw(); api.emit('hoisted'); api.celebrate(); }
        }
      });
      root.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const t = e.target.closest('[data-key]');
        if (!t) return;
        e.preventDefault();
        t.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });
      return { destroy() {} };
    },
  });
})();
