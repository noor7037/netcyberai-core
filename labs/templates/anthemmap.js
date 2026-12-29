// NetCyberAI Labs: the big rivers and ranges of India, four of them named in the National Anthem. A rough map of India carries two mountain ranges
// (the Himalaya along the top, the Vindhya across the middle) and five rivers (Ganga, Yamuna, Godavari, Krishna,
// Kaveri). The names wait as chips below the map. Pick a name, tap the shape it belongs to, and the name tags
// that shape: a river then runs a blue drop down its course to the sea, a range lifts its peaks.
// Config: { chips: [seven names] }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;

  const RIVERS = {
    ganga: { pts: [[150, 82], [172, 94], [200, 104], [228, 114], [262, 130]], tag: [203, 96] },
    yamuna: { pts: [[146, 76], [154, 96], [168, 101], [186, 99]], tag: [142, 108] },
    godavari: { pts: [[172, 160], [196, 174], [222, 184], [252, 196]], tag: [236, 176] },
    krishna: { pts: [[158, 178], [184, 192], [212, 202], [240, 214]], tag: [172, 202] },
    kaveri: { pts: [[168, 216], [186, 230], [210, 244]], tag: [188, 252] },
  };
  const RANGES = {
    himalaya: { path: 'M126 74 q46 -14 90 -4 q38 8 66 20', tag: [206, 62] },
    vindhya: { path: 'M146 142 q34 10 62 10', tag: [176, 132] },
  };
  const NAME = {
    ganga: { en: 'Ganga', hi: 'गंगा' },
    yamuna: { en: 'Yamuna', hi: 'यमुना' },
    godavari: { en: 'Godavari', hi: 'गोदावरी' },
    krishna: { en: 'Krishna', hi: 'कृष्णा' },
    kaveri: { en: 'Kaveri', hi: 'कावेरी' },
    himalaya: { en: 'Himalaya', hi: 'हिमालय' },
    vindhya: { en: 'Vindhya', hi: 'विंध्य' },
  };
  const ALL = ['ganga', 'yamuna', 'godavari', 'krishna', 'kaveri', 'himalaya', 'vindhya'];
  const OUTLINE = 'M118 58 L140 52 L168 60 L196 66 L222 74 L244 84 L258 92 L276 84 L292 86 L296 96 L280 104 L272 120 L266 140 L256 166 L242 192 L226 216 L212 240 L200 262 L188 240 L176 214 L166 190 L152 166 L138 144 L126 124 L112 100 L104 96 L96 88 L108 82 L114 72 Z';

  // a fixed shuffle so the chips never line up with the map, and the same on every visit
  function shuffled(list) {
    const a = list.slice();
    let h = 20260126;
    for (let i = a.length - 1; i > 0; i--) {
      h = (h * 1103515245 + 12345) & 0x7fffffff;
      const j = h % (i + 1);
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  const CHIP_ORDER = shuffled(ALL);

  NCA_T.register({
    id: 'anthemmap',
    meta: {
      colour: '#0E7490',
      tier: 'mid',
      name: { en: 'Rivers and mountains on the map', hi: 'नक्शे पर नदियाँ और पहाड़' },
      about: { en: 'Five big rivers and two mountain ranges. Pick a name, tap the shape on the map, and watch the name settle: rivers run, ranges lift their peaks.',
               hi: 'पाँच बड़ी नदियाँ और दो पर्वत। नाम चुनो, नक्शे पर उसका आकार दबाओ और देखो: नदी बहती है, पहाड़ अपनी चोटियाँ उठाते हैं।' },
      subjects: 'evs 4-6 (our country, water), social science 6-7 (physical map of India)',
      config: '{ chips: [seven names] }',
      targets: ['chip:ganga', 'chip:yamuna', 'chip:godavari', 'chip:krishna', 'chip:kaveri', 'chip:himalaya', 'chip:vindhya', 'map:ganga', 'map:yamuna', 'map:godavari', 'map:krishna', 'map:kaveri', 'map:himalaya', 'map:vindhya', 'reset'],
      events: ['picked:ganga', 'picked:yamuna', 'picked:godavari', 'picked:krishna', 'picked:kaveri', 'picked:himalaya', 'picked:vindhya', 'placed:ganga', 'placed:yamuna', 'placed:godavari', 'placed:krishna', 'placed:kaveri', 'placed:himalaya', 'placed:vindhya', 'wrong:ganga', 'wrong:yamuna', 'wrong:godavari', 'wrong:krishna', 'wrong:kaveri', 'wrong:himalaya', 'wrong:vindhya', 'all-placed', 'reset'],
      notes: 'The anthem names only the Yamuna, the Ganga, the Vindhya and the Himalaya; the Godavari, Krishna and Kaveri are other big rivers on the map. The config may only hold these seven names. Chips are shuffled away from the map order so a name is never in the place the answer sits, and the answer is the shape itself: a wavy line that reaches the edge of the land is a river, a band of peaks is a range.',
    },
    css: `
.am-hit { cursor: pointer; }
.am-hit:focus-visible .am-ring { stroke: #02CFF9; stroke-width: 4; }
.am-chip { cursor: pointer; }
.am-chip:focus-visible .am-cring { stroke: #02CFF9; stroke-width: 3.4; }
.am-chip[aria-pressed="true"] .am-cring { stroke: #B45309; stroke-width: 3.4; }
@keyframes amLift { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-3px) } }
.am-lift { animation: amLift 1.6s ease-in-out infinite; }
@keyframes amFlow { from { stroke-dashoffset: 100; } to { stroke-dashoffset: 0; } }
.am-flow { stroke-dasharray: 100; animation: amFlow 1.7s ease-out 1 both; }
@keyframes amRipple { 0% { r: 2; opacity: .9 } 70% { r: 8; opacity: .25 } 100% { r: 9; opacity: 0 } }
.am-ripple { animation: amRipple 1.7s ease-out 1 both; }
@media (prefers-reduced-motion: reduce) { .am-lift, .am-flow, .am-ripple { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.chips !== undefined) {
        if (!Array.isArray(c.chips) || c.chips.length !== 7) {
          e.push('chips must list exactly the seven names on the map: five rivers and two ranges');
        } else {
          const seen = {};
          c.chips.forEach((k) => {
            if (ALL.indexOf(k) < 0) e.push('unknown name "' + k + '": use Ganga, Yamuna, Godavari, Krishna, Kaveri, Himalaya, Vindhya');
            if (seen[k]) e.push('"' + k + '" is listed twice');
            seen[k] = 1;
          });
        }
      }
      return e;
    },

    keys() {
      const t = ALL.map((k) => 'chip:' + k).concat(ALL.map((k) => 'map:' + k)).concat(['reset']);
      const ev = [];
      ALL.forEach((k) => { ev.push('picked:' + k, 'placed:' + k, 'wrong:' + k); });
      ev.push('all-placed', 'reset');
      return { targets: t, events: ev };
    },

    demo: { chips: ['ganga', 'yamuna', 'godavari', 'krishna', 'kaveri', 'himalaya', 'vindhya'] },

    mount(root, config, api) {
      const chips = (config && Array.isArray(config.chips) && config.chips.length === 7) ? config.chips : CHIP_ORDER;
      const order = shuffled(chips);
      const placed = {};
      let picked = null;
      let newest = null;   // only the river just placed runs the flow, so a redraw never re-runs the others
      const nm = (k) => api.t(NAME[k]);

      // a tap counts for the line it lands on: the frames overlap, so they only show the keyboard focus
      const HIT = (d) => '<path d="' + d + '" fill="none" stroke="#000" stroke-opacity="0" stroke-width="16" stroke-linecap="round" pointer-events="stroke"/>';
      function ridge(kind, done) {
        const r = RANGES[kind];
        let g = HIT(r.path) + '<path d="' + r.path + '" fill="none" stroke="#8C6A4A" stroke-width="2.6" stroke-linecap="round"/>';
        const pts = kind === 'himalaya' ? [[130, 72], [154, 74], [178, 74], [202, 76], [226, 80], [248, 86], [266, 92]]
                                        : [[150, 144], [168, 148], [188, 150], [204, 150]];
        pts.forEach((p) => {
          const h = kind === 'himalaya' ? 16 : 9;
          g += '<path d="M' + (p[0] - 9) + ' ' + (p[1] + 3) + ' L' + p[0] + ' ' + (p[1] - h) + ' L' + (p[0] + 9) + ' ' + (p[1] + 3) + ' Z" fill="' + (done ? '#C9B79A' : '#BFAE94') + '" stroke="#8C6A4A" stroke-width="1.4"/>';
          if (done) g += '<path d="M' + p[0] + ' ' + (p[1] - h) + ' l-4 7 h8 z" fill="#FFFFFF"/>';
        });
        return g;
      }
      function riverLine(kind, done) {
        const r = RIVERS[kind];
        const d = r.pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ');
        const flow = done && newest === kind;
        return HIT(d) + '<path d="' + d + '" pathLength="100" class="' + (flow ? 'am-flow' : '') + '" fill="none" stroke="' + (done ? '#1D6FB8' : '#5B93C4') + '" stroke-width="' + (done ? 4.4 : 3) + '" stroke-linecap="round" stroke-linejoin="round"/>';
      }
      function scene() {
        let s = '<defs><linearGradient id="amSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCEFF7"/><stop offset="1" stop-color="#BFE0EF"/></linearGradient></defs>';
        s += '<rect width="' + W + '" height="' + H + '" fill="#DCEEF6"/>';
        // the sea: water all round the land, with wave marks along the coast
        s += '<g stroke="#8FC4DA" stroke-width="1.6" fill="none" opacity=".85">';
        [[300, 96], [306, 126], [300, 156], [286, 186], [268, 216], [246, 246], [214, 276], [176, 276], [148, 246], [126, 214], [110, 182], [96, 150], [86, 118]].forEach((p2) => {
          s += '<path d="M' + (p2[0] - 6) + ' ' + p2[1] + ' q3 -3 6 0 q3 3 6 0"/>';
        });
        s += '</g>';
        s += '<path d="M0 278 h' + W + '" stroke="#8FB6C6" stroke-width="1.4"/>';
        s += '<text x="14" y="22" font-size="10.5" font-weight="800" fill="#0E4F63">' + esc(api.t({ en: 'a map of India, the shape only', hi: 'भारत का नक्शा, सिर्फ़ आकार' })) + '</text>';
        s += '<path d="' + OUTLINE + '" fill="#E9EFDC" stroke="#6F8A5A" stroke-width="2.2"/>';
        s += '<text x="330" y="200" text-anchor="middle" font-size="11" font-weight="800" fill="#2E6A86">' + esc(api.t({ en: 'sea', hi: 'समुद्र' })) + '</text>';
        s += '<text x="60" y="140" text-anchor="middle" font-size="11" font-weight="800" fill="#2E6A86">' + esc(api.t({ en: 'sea', hi: 'समुद्र' })) + '</text>';
        // the two ranges
        Object.keys(RANGES).forEach((k) => {
          const on = !!placed[k];
          s += '<g class="am-hit" data-key="map:' + k + '" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'the ' + NAME[k].en + ' range', hi: NAME[k].hi + ' पर्वत' })) + '">';
          s += '<rect class="am-ring" pointer-events="none" x="' + (RANGES[k].tag[0] - 70) + '" y="' + (RANGES[k].tag[1] - 26) + '" width="150" height="46" fill="transparent"/>';
          s += '<g class="' + (on ? 'am-lift' : '') + '">' + ridge(k, on) + '</g>';
          if (on) s += '<text x="' + RANGES[k].tag[0] + '" y="' + RANGES[k].tag[1] + '" text-anchor="middle" font-size="10.5" font-weight="800" fill="#5B3A1E">' + esc(nm(k)) + '</text>';
          s += '</g>';
        });
        // the five rivers
        Object.keys(RIVERS).forEach((k) => {
          const on = !!placed[k];
          const r = RIVERS[k];
          s += '<g class="am-hit" data-key="map:' + k + '" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'a river', hi: 'एक नदी' })) + '">';
          const xs = r.pts.map((p) => p[0]), ys = r.pts.map((p) => p[1]);
          s += '<rect class="am-ring" pointer-events="none" x="' + (Math.min.apply(null, xs) - 10) + '" y="' + (Math.min.apply(null, ys) - 10) + '" width="' + (Math.max.apply(null, xs) - Math.min.apply(null, xs) + 20) + '" height="' + (Math.max.apply(null, ys) - Math.min.apply(null, ys) + 20) + '" fill="transparent"/>';
          s += riverLine(k, on);
          if (on) {
            const mouth = r.pts[r.pts.length - 1];
            s += '<circle class="am-ripple" cx="' + mouth[0] + '" cy="' + mouth[1] + '" r="2" fill="none" stroke="#1D6FB8" stroke-width="1.6"/>';
            s += '<text x="' + r.tag[0] + '" y="' + r.tag[1] + '" text-anchor="middle" font-size="10.5" font-weight="800" fill="#0B4A78">' + esc(nm(k)) + '</text>';
          }
          s += '</g>';
        });
        // the name chips
        order.forEach((k, i) => {
          const col = i % 4, row = Math.floor(i / 4);
          const x = 12 + col * 88, y = 292 + row * 32;
          const on = !!placed[k];
          s += '<g class="am-chip" data-key="chip:' + k + '" role="button" tabindex="0" aria-pressed="' + (picked === k ? 'true' : 'false') + '" aria-label="' + esc(nm(k)) + '">';
          s += '<rect class="am-cring" x="' + x + '" y="' + y + '" width="82" height="26" rx="5" fill="' + (on ? '#CFE6D6' : picked === k ? '#FBE7C6' : '#FFFFFF') + '" stroke="' + (on ? '#2F7A46' : '#5C6672') + '" stroke-width="1.8"/>';
          s += '<text x="' + (x + 41) + '" y="' + (y + 17) + '" text-anchor="middle" font-size="10.5" font-weight="800" fill="' + (on ? '#2F7A46' : '#2B2B2B') + '">' + esc(nm(k)) + '</text>';
          s += '</g>';
        });
        s += '<g class="am-chip" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect x="288" y="350" width="70" height="26" rx="5" fill="#DCEFF7" stroke="#3E6E86" stroke-width="1.8"/>';
        s += '<text x="323" y="367" text-anchor="middle" font-size="10.5" font-weight="800" fill="#0E4F63">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A rough map of India with two mountain ranges and five rivers, and name chips below it',
            hi: 'भारत का मोटा नक्शा, दो पर्वत और पाँच नदियाँ, और नीचे नाम की पट्टियाँ' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') {
          Object.keys(placed).forEach((x) => delete placed[x]);
          picked = null; if (stopTween) { stopTween(); stopTween = null; }
          draw(); api.emit('reset'); return;
        }
        if (k.indexOf('chip:') === 0) {
          const id = k.slice(5);
          if (placed[id]) { api.nudge(api.t({ en: 'That name is already on the map.', hi: 'वह नाम नक्शे पर लग चुका है।' })); return; }
          picked = (picked === id) ? null : id;
          draw();
          if (picked) api.emit('picked:' + id);
          return;
        }
        if (k.indexOf('map:') !== 0) return;
        const id = k.slice(4);
        if (placed[id]) { api.nudge(api.t({ en: 'That one is named already.', hi: 'उसका नाम लग चुका है।' })); return; }
        if (!picked) { api.nudge(api.t({ en: 'Pick a name first, then tap the shape it belongs to.', hi: 'पहले नाम चुनो, फिर उसका आकार दबाओ।' })); return; }
        if (picked !== id) {
          api.emit('wrong:' + picked);
          api.nudge(api.t({ en: 'Not this one. Is ' + NAME[picked].en + ' a river that reaches the sea, or a line of peaks?', hi: 'यह नहीं। ' + NAME[picked].hi + ' समुद्र तक जाने वाली नदी है या चोटियों की कतार?' }));
          picked = null; draw(); return;
        }
        placed[id] = true;
        picked = null;
        newest = RIVERS[id] ? id : null;
        draw();
        api.emit('placed:' + id);
        api.record(api.t({
          en: RIVERS[id] ? NAME[id].en + ' is a river: its water runs down to the sea.' : 'The ' + NAME[id].en + ' is a range of mountains: the anthem calls on its peaks.',
          hi: RIVERS[id] ? NAME[id].hi + ' नदी है: उसका पानी बहकर समुद्र तक जाता है।' : NAME[id].hi + ' पहाड़ों की कतार है: राष्ट्रगान उसकी चोटियों को पुकारता है।',
        }));
        if (Object.keys(placed).length === 7) { api.emit('all-placed'); api.celebrate(); }
      });
      root.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const t = e.target.closest('[data-key]');
        if (!t) return;
        e.preventDefault();
        t.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });
      return { destroy() { if (stopTween) stopTween(); } };
    },
  });
})();
