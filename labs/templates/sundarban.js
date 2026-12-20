// NetCyberAI Labs: who lives where in the Sundarbans. The forest is cut into three strips: the land, the mud among the
// stilt roots, and the creek water. Five animals wait in a tray. Tap an animal, then tap the strip where it lives: it
// moves there and stays. Tap the wrong strip and it goes back to the tray.
// Config: { animals: [five names] }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const BANDS = [
    { k: 'land', y0: 48, y1: 128, fill: '#BFDCA0', stroke: '#6F8A5A' },
    { k: 'mud', y0: 128, y1: 216, fill: '#C9A97A', stroke: '#8A6B3A' },
    { k: 'water', y0: 216, y1: 300, fill: '#9CCBDF', stroke: '#2E6A86' },
  ];
  const WHERE = { fish: 'water', crocodile: 'water', crab: 'mud', deer: 'land', tiger: 'land' };

  function icon(kind, x, y, sc, col) {
    const c = col || '#000';
    if (kind === 'fish') return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><path d="M-9 0 q5 -6 11 0 q-6 6 -11 0 z" fill="#F2A03A" stroke="#B45309" stroke-width="1.3"/><path d="M-9 0 l-5 -4 v8 z" fill="#F2A03A" stroke="#B45309" stroke-width="1.3"/><circle cx="0" cy="-1" r="1" fill="#3B2410"/></g>';
    if (kind === 'crocodile') return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><path d="M-12 0 q6 -5 14 -4 l8 1 q3 1 0 3 l-9 2 q-8 1 -13 -2 z" fill="#4E7A3A" stroke="#2F5223" stroke-width="1.2"/><circle cx="2" cy="-3" r="1.1" fill="#20301A"/><path d="M-4 3 l2 3 M2 3 l2 3" stroke="#2F5223" stroke-width="1.2"/></g>';
    if (kind === 'crab') return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><ellipse cx="0" cy="0" rx="7" ry="5" fill="#D9534F" stroke="#8A2B22" stroke-width="1.2"/><path d="M-7 -2 q-4 -4 -1 -6 q3 1 3 4 M7 -2 q4 -4 1 -6 q-3 1 -3 4" fill="none" stroke="#8A2B22" stroke-width="1.6"/><path d="M-6 4 l-4 3 M-2 5 l-2 4 M2 5 l2 4 M6 4 l4 3" stroke="#8A2B22" stroke-width="1.3"/><circle cx="-2" cy="-2" r=".9" fill="#20301A"/><circle cx="2" cy="-2" r=".9" fill="#20301A"/></g>';
    if (kind === 'deer') return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><path d="M-8 0 q4 -6 10 -4 l4 -2 l1 4 l-4 2 q-2 4 -7 4 z" fill="#B07A3E" stroke="#7A4F22" stroke-width="1.2"/><path d="M6 -6 l1 -5 M6 -8 l-3 -2 M6 -8 l3 -2" stroke="#7A4F22" stroke-width="1.2" fill="none"/><path d="M-6 3 v4 M2 3 v4" stroke="#7A4F22" stroke-width="1.3"/><circle cx="7" cy="-3" r=".9" fill="#20301A"/></g>';
    if (kind === 'tiger') return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')">'
      + '<path d="M-15 0 q-9 -2 -10 -10 q-1 -6 5 -7" fill="none" stroke="#9A5B12" stroke-width="2.8" stroke-linecap="round"/>'
      + '<path d="M-9 4 v8 M-4 4 v8 M6 4 v8 M10 4 v8" stroke="#9A5B12" stroke-width="2.8" stroke-linecap="round"/>'
      + '<ellipse cx="0" cy="0" rx="14" ry="7.5" fill="#E8A33D" stroke="#9A5B12" stroke-width="1.8"/>'
      + '<path d="M-9 -6 v7 M-4 -8 v10 M2 -7 v9" stroke="#5B3410" stroke-width="2" stroke-linecap="round"/>'
      + '<circle cx="13" cy="-5" r="6.6" fill="#E8A33D" stroke="#9A5B12" stroke-width="1.8"/>'
      + '<circle cx="9" cy="-11" r="2.7" fill="#E8A33D" stroke="#9A5B12" stroke-width="1.5"/>'
      + '<circle cx="16.5" cy="-11" r="2.7" fill="#E8A33D" stroke="#9A5B12" stroke-width="1.5"/>'
      + '<path d="M18 -3 q6 1 5 4 q-3 2 -6 0" fill="#F3D9A8" stroke="#9A5B12" stroke-width="1.4"/>'
      + '<circle cx="13.5" cy="-7" r="1.2" fill="#3B2410"/>'
      + '<path d="M6 -5 v5" stroke="#5B3410" stroke-width="1.6" stroke-linecap="round"/>'
      + '</g>';
    return '<circle cx="' + x + '" cy="' + y + '" r="4" fill="' + c + '"/>';
  }

  NCA_T.register({
    id: 'sundarban',
    meta: {
      colour: '#0E7490',
      tier: 'mid',
      name: { en: 'Who lives where in the Sundarbans', hi: 'सुंदरबन में कौन कहाँ रहता है' },
      about: { en: 'The Sundarbans is a forest that the tide floods twice a day. Put each animal in the strip where it lives: the land, the mud among the stilt roots, or the creek water.',
               hi: 'सुंदरबन ऐसा जंगल है जहाँ दिन में दो बार ज्वार आता है। हर जानवर को उसकी पट्टी में रखो: ज़मीन, ऊँची जड़ों की कीचड़, या खाड़ी का पानी।' },
      subjects: 'evs 4-6 (habitats, mangroves), science 6-8 (adaptation)',
      config: '{ animals: [five names] }',
      targets: ['fish', 'crocodile', 'crab', 'deer', 'tiger'],
      events: ['placed:fish', 'placed:crocodile', 'placed:crab', 'placed:deer', 'placed:tiger', 'wrong', 'all-placed', 'reset'],
      notes: 'The three strips are the whole point of the picture, so each strip has its own colour and pattern and the animals are drawn in outline as well as colour. A wrong tap never leaves an animal in the wrong strip, so the picture can never show a wrong answer.',
    },
    css: `
.sd-hit { cursor: pointer; }
.sd-hit:focus-visible .sd-ring { stroke: #02CFF9; stroke-width: 3.2; }
@keyframes sdShake { 0%,100% { transform: translateX(0) } 25% { transform: translateX(-5px) } 75% { transform: translateX(5px) } }
.sd-shake { animation: sdShake .36s ease-in-out 2; }
@keyframes sdDrop { 0% { transform: translateY(-14px); opacity: 0 } 100% { transform: translateY(0); opacity: 1 } }
.sd-drop { animation: sdDrop .45s ease-out both; }
@media (prefers-reduced-motion: reduce) { .sd-shake, .sd-drop { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.animals !== undefined) {
        if (!Array.isArray(c.animals) || c.animals.length !== 5) e.push('animals must list exactly the five animals to place');
        else {
          const seen = {};
          c.animals.forEach((k) => {
            if (!WHERE[k]) e.push('unknown animal "' + k + '": use fish, crocodile, crab, deer or tiger');
            if (seen[k]) e.push('"' + k + '" is listed twice');
            seen[k] = 1;
          });
          Object.keys(WHERE).forEach((k) => { if (!seen[k]) e.push('"' + k + '" is missing, so its strip can never be shown'); });
        }
      }
      return e;
    },

    keys() {
      return { targets: ['fish', 'crocodile', 'crab', 'deer', 'tiger'], events: ['placed:fish', 'placed:crocodile', 'placed:crab', 'placed:deer', 'placed:tiger', 'wrong', 'all-placed', 'reset'] };
    },

    demo: { animals: ['fish', 'crocodile', 'crab', 'deer', 'tiger'] },

    mount(root, config, api) {
      const ORDER = ['fish', 'crocodile', 'crab', 'deer', 'tiger'];
      const NAME = {
        fish: { en: 'fish', hi: 'मछली' },
        crocodile: { en: 'crocodile', hi: 'मगरमच्छ' },
        crab: { en: 'crab', hi: 'केकड़ा' },
        deer: { en: 'deer', hi: 'हिरण' },
        tiger: { en: 'tiger', hi: 'बाघ' },
      };
      let placed = {};
      let picked = null;
      let wrong = null;

      function scene() {
        let s = '';
        s += '<rect width="' + W + '" height="' + H + '" fill="#F3F8F1"/>';
        // the three strips
        BANDS.forEach((b) => {
          s += '<rect x="0" y="' + b.y0 + '" width="' + W + '" height="' + (b.y1 - b.y0) + '" fill="' + b.fill + '"/>';
          s += '<path d="M0 ' + b.y0 + ' H' + W + '" stroke="' + b.stroke + '" stroke-width="1.4" stroke-dasharray="7 5"/>';
        });
        // land strip: grass tufts and a deer path
        [30, 96, 168, 250, 320].forEach((x) => {
          s += '<path d="M' + x + ' 122 v-9 M' + (x - 5) + ' 122 v-6 M' + (x + 5) + ' 122 v-6" stroke="#5E8A46" stroke-width="1.8" stroke-linecap="round"/>';
        });
        // mud strip: three mangroves standing on arching stilt roots
        [52, 150, 244].forEach((x) => {
          s += '<path d="M' + x + ' 206 v-46" stroke="#6B4E2E" stroke-width="6" stroke-linecap="round"/>';
          s += '<ellipse cx="' + x + '" cy="154" rx="20" ry="12" fill="#4E8C5A" stroke="#2F6B3C" stroke-width="1.5"/>';
          s += '<ellipse cx="' + (x - 13) + '" cy="162" rx="12" ry="8" fill="#5A9A66" stroke="#2F6B3C" stroke-width="1.3"/>';
          s += '<ellipse cx="' + (x + 13) + '" cy="162" rx="12" ry="8" fill="#5A9A66" stroke="#2F6B3C" stroke-width="1.3"/>';
          [-16, -8, 8, 16].forEach((d) => {
            s += '<path d="M' + x + ' 190 q' + (d / 2) + ' 12 ' + d + ' 22" fill="none" stroke="#6B4E2E" stroke-width="3" stroke-linecap="round"/>';
          });
        });
        // water strip: a creek with ripples
        s += '<path d="M0 236 q20 -5 40 0 q20 5 40 0 q20 -5 40 0 q20 5 40 0 q20 -5 40 0 q20 5 40 0 q20 -5 40 0 q20 5 40 0" fill="none" stroke="#6FB2CC" stroke-width="2"/>';
        s += '<path d="M0 268 q20 -5 40 0 q20 5 40 0 q20 -5 40 0 q20 5 40 0 q20 -5 40 0 q20 5 40 0 q20 -5 40 0 q20 5 40 0" fill="none" stroke="#7FBED6" stroke-width="2"/>';
        // strip names, at the right edge
        s += '<text x="362" y="66" text-anchor="end" font-size="9.5" font-weight="800" fill="#3F5F2E">' + esc(api.t({ en: 'land', hi: 'ज़मीन' })) + '</text>';
        s += '<text x="362" y="146" text-anchor="end" font-size="9.5" font-weight="800" fill="#5B3A1E">' + esc(api.t({ en: 'mud and roots', hi: 'कीचड़ और जड़ें' })) + '</text>';
        s += '<text x="362" y="296" text-anchor="end" font-size="9.5" font-weight="800" fill="#12495E">' + esc(api.t({ en: 'creek water', hi: 'खाड़ी का पानी' })) + '</text>';
        // animals already in place, each at its own spot in its strip
        const spot = { fish: [96, 254], crocodile: [196, 232], crab: [180, 198], deer: [110, 92], tiger: [258, 78] };
        ORDER.forEach((k) => {
          if (!placed[k]) return;
          const p = spot[k];
          const big = k === 'tiger';
          s += '<g class="sd-drop">' + icon(k, p[0], p[1], big ? 1.9 : 1.35) + '</g>';
          if (big) s += '<text x="' + p[0] + '" y="' + (p[1] + 34) + '" text-anchor="middle" font-size="9" font-weight="700" fill="#243A2E">' + esc(api.t(NAME[k])) + '</text>';
          else s += '<text x="' + (p[0] + 22) + '" y="' + (p[1] + 4) + '" font-size="9" font-weight="700" fill="#243A2E">' + esc(api.t(NAME[k])) + '</text>';
        });
        // the tray of animals still to be placed
        const left = ORDER.filter((k) => !placed[k]);
        left.forEach((k, i) => {
          const x = 8 + i * 71;
          const on = picked === k;
          s += '<g class="sd-hit' + (wrong === k ? ' sd-shake' : '') + '" data-key="' + k + '" role="button" tabindex="0" aria-label="' + esc(api.t(NAME[k])) + '">';
          s += '<rect class="sd-ring" x="' + x + '" y="6" width="65" height="30" rx="6" fill="' + (on ? '#D7EDE8' : '#FFFFFF') + '" stroke="' + (on ? '#0F766E' : '#9CC7BF') + '" stroke-width="' + (on ? 2.6 : 1.6) + '"/>';
          s += icon(k, x + 15, 21, k === 'tiger' ? 0.82 : 1.05);
          s += '<text x="' + (x + 30) + '" y="25" font-size="8.6" font-weight="700" fill="#243A2E">' + esc(api.t(NAME[k])) + '</text></g>';
        });
        // the three strips are tap targets for placing
        if (picked) {
          BANDS.forEach((b) => {
            s += '<g class="sd-hit" data-key="band:' + b.k + '" role="button" tabindex="0" aria-label="' + esc(api.t({ en: b.k === 'mud' ? 'mud and roots' : b.k, hi: b.k === 'land' ? 'ज़मीन' : (b.k === 'mud' ? 'कीचड़ और जड़ें' : 'खाड़ी का पानी') })) + '">';
            s += '<rect class="sd-ring" x="4" y="' + (b.y0 + 3) + '" width="' + (W - 8) + '" height="' + (b.y1 - b.y0 - 6) + '" rx="8" fill="none" stroke="#0F766E" stroke-width="2" stroke-dasharray="8 6" opacity=".8"/></g>';
          });
        }
        // the card
        s += '<rect x="10" y="308" width="350" height="66" rx="8" fill="#FFFFFF" stroke="#9CC7BF" stroke-width="1.6"/>';
        let l1 = api.t({ en: 'Tap an animal, then tap the strip where it lives.', hi: 'जानवर दबाओ, फिर उसकी पट्टी दबाओ।' });
        let l2 = api.t({ en: 'Land, the mud among the roots, or the creek water.', hi: 'ज़मीन, जड़ों की कीचड़, या खाड़ी का पानी।' });
        if (picked) { l1 = api.t({ en: 'Where does the ' + NAME[picked].en + ' live?', hi: 'यह ' + NAME[picked].hi + ' कहाँ रहता है?' }); l2 = api.t({ en: 'Tap one of the three strips.', hi: 'तीनों में से एक पट्टी दबाओ।' }); }
        if (wrong) { l1 = api.t({ en: 'Not there. The ' + NAME[wrong].en + ' goes back to the tray.', hi: 'वहाँ नहीं। यह ' + NAME[wrong].hi + ' वापस चला।' }); l2 = api.t({ en: 'Look at the roots and the water before you choose.', hi: 'चुनने से पहले जड़ें और पानी देखो।' }); }
        const n = ORDER.filter((k) => placed[k]).length;
        if (n > 0 && !ORDER.every((k) => placed[k])) { l1 = api.t({ en: n + ' of five are home. Who is left?', hi: 'पाँच में से ' + n + ' अपनी जगह पर हैं। कौन बाकी है?' }); l2 = api.t({ en: 'Tap an animal in the tray, then its strip.', hi: 'तबेले से जानवर दबाओ, फिर उसकी पट्टी।' }); }
        const done = ORDER.every((k) => placed[k]);
        if (done) { l1 = api.t({ en: 'All five are home.', hi: 'पाँचों अपनी जगह पर हैं।' }); l2 = api.t({ en: 'The tide floods the roots twice a day, and each animal keeps to its own strip.', hi: 'ज्वार दिन में दो बार जड़ों तक आता है, और हर जानवर अपनी पट्टी में रहता है।' }); }
        s += '<text x="22" y="330" font-size="10" font-weight="700" fill="#0B4F49">' + esc(l1) + '</text>';
        s += '<text x="22" y="346" font-size="9.5" fill="#2F5C56">' + esc(l2) + '</text>';
        s += '<g data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect x="296" y="350" width="58" height="18" rx="4" fill="#D7EDE8" stroke="#0F766E" stroke-width="1.4"/>';
        s += '<text x="325" y="363" text-anchor="middle" font-size="9" font-weight="800" fill="#0B4F49">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A forest in three strips: green land above, mangrove trees on stilt roots in brown mud, and creek water below, with five animals in a tray at the top',
            hi: 'तीन पट्टियों वाला जंगल: ऊपर हरी ज़मीन, नीचे भूरी कीचड़ में ऊँची जड़ों वाले पेड़, और सबसे नीचे खाड़ी का पानी, ऊपर पाँच जानवर' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { placed = {}; picked = null; wrong = null; draw(); api.emit('reset'); return; }
        if (k.indexOf('band:') === 0) {
          if (!picked) return;
          const band = k.slice(5);
          if (WHERE[picked] === band) {
            const a = picked;
            placed[a] = 1; picked = null; wrong = null; draw();
            api.emit('placed:' + a);
            api.record(api.t({ en: 'The ' + NAME[a].en + ' belongs in the ' + (band === 'mud' ? 'mud among the roots' : band) + '.', hi: NAME[a].hi + ' की जगह ' + (band === 'land' ? 'ज़मीन' : (band === 'mud' ? 'जड़ों की कीचड़' : 'खाड़ी का पानी')) + ' है।' }));
            if (ORDER.every((x) => placed[x])) api.emit('all-placed');
          } else {
            wrong = picked; picked = null; draw();
            api.emit('wrong');
            api.record(api.t({ en: 'Not in the ' + (band === 'mud' ? 'mud among the roots' : band) + '. That animal lives in the ' + (WHERE[wrong] === 'mud' ? 'mud among the roots' : WHERE[wrong]) + '.', hi: 'वहाँ नहीं। वह जानवर ' + (WHERE[wrong] === 'land' ? 'ज़मीन' : (WHERE[wrong] === 'mud' ? 'जड़ों की कीचड़' : 'खाड़ी के पानी')) + ' में रहता है।' }));
          }
          return;
        }
        if (placed[k]) return;
        picked = picked === k ? null : k; wrong = null; draw();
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
