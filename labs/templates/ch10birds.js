// NetCyberAI Labs: which way does a travelling bird fly? A compass and a season decide the route; when both are right
// the flock lifts off along the dashed line from the cold north to India.
// Config: { route: { from, to, dir, season } }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const DIRS = ['north', 'south', 'east', 'west'];
  const SEASONS = ['winter', 'monsoon'];
  const NAME = {
    north: { en: 'north', hi: 'उत्तर' }, south: { en: 'south', hi: 'दक्षिण' },
    east: { en: 'east', hi: 'पूरब' }, west: { en: 'west', hi: 'पश्चिम' },
    winter: { en: 'winter', hi: 'सर्दी' }, monsoon: { en: 'monsoon', hi: 'वर्षा' },
  };

  NCA_T.register({
    id: 'ch10birds',
    meta: {
      colour: '#6D28D9', tier: 'mid',
      name: { en: 'Which way does the bird fly?', hi: 'पक्षी किस तरफ़ उड़ता है?' },
      about: { en: 'Set the compass to the direction the bird travels and pick the season it leaves, then send the flock.',
               hi: 'कम्पास को पक्षी की दिशा पर घुमाओ और वह मौसम चुनो जब वह उड़ता है, फिर झुंड को रवाना करो।' },
      subjects: 'evs 4-6 (birds, maps, seasons)',
      config: '{ route: { from, to, dir, season } }',
      targets: ['dir:*', 'season:*', 'fly'],
      events: ['set:*', 'picked:*', 'flew'],
      notes: 'The route is drawn on a map with a compass, so direction is a place on the page, not a word. The flock only lifts off when the direction and the season both match the route.',
    },
    css: `
.bd-hit { cursor: pointer; }
.bd-hit:focus-visible .bd-ring { stroke: #02CFF9; stroke-width: 3.4; }
@keyframes bdFly { 0% { transform: translate(0,0) } 100% { transform: translate(150px,132px) } }
.bd-flock { animation: bdFly 4s ease-in-out infinite alternate; }
@media (prefers-reduced-motion: reduce) { .bd-flock { animation: none; } }
`,
    validate(config) {
      const e = [];
      const r = (config && config.route) || {};
      if (config && config.route) {
        if (DIRS.indexOf(r.dir) < 0) e.push('route.dir must be north, south, east or west');
        if (SEASONS.indexOf(r.season) < 0) e.push('route.season must be winter or monsoon');
      }
      return e;
    },
    keys(config) {
      return { targets: DIRS.map((d) => 'dir:' + d).concat(SEASONS.map((s) => 'season:' + s), ['fly']),
               events: DIRS.map((d) => 'set:' + d).concat(SEASONS.map((s) => 'picked:' + s), ['flew']) };
    },
    demo: { route: { from: 'siberia', to: 'india', dir: 'south', season: 'winter' } },

    mount(root, config, api) {
      const route = (config && config.route) || { dir: 'south', season: 'winter' };
      let dir = null, season = null, flew = false;

      function scene() {
        const ready = dir === route.dir && season === route.season;
        let s = '<rect width="' + W + '" height="' + H + '" fill="#EFF6FB"/>';
        s += '<text x="14" y="24" font-size="11" font-weight="800" fill="#0B3E62">' + esc(api.t({ en: 'the bird\'s map', hi: 'पक्षी का नक्शा' })) + '</text>';
        s += '<rect x="14" y="34" width="240" height="250" rx="8" fill="#DCEBF3" stroke="#9CBFDC" stroke-width="1.6"/>';
        s += '<path d="M120 60 q26 -14 44 4 q10 14 -8 22 q-26 8 -38 -6 q-6 -12 2 -20 z" fill="#CFE3B4" stroke="#7FA05A" stroke-width="1.4"/>';
        s += '<text x="142" y="52" text-anchor="middle" font-size="9.5" font-weight="800" fill="#14532D">' + esc(api.t({ en: 'cold north', hi: 'ठंडा उत्तर' })) + '</text>';
        s += '<path d="M128 214 q28 -12 46 6 q10 18 -14 22 q-30 2 -36 -12 q-2 -10 4 -16 z" fill="#E8D48A" stroke="#A08A5E" stroke-width="1.4"/>';
        s += '<text x="150" y="252" text-anchor="middle" font-size="9.5" font-weight="800" fill="#5A4A2E">' + esc(api.t({ en: 'India', hi: 'भारत' })) + '</text>';
        s += '<path d="M148 84 q-6 40 4 74 q6 24 -2 46" fill="none" stroke="#6D28D9" stroke-width="2" stroke-dasharray="5 6"/>';
        s += '<g class="bd-flock" style="' + (flew ? '' : 'display:none') + '">';
        s += '<path d="M-8 0 q8 -7 16 0 q-8 -3 -16 0 z" fill="#3B2410"/><path d="M6 8 q8 -7 16 0 q-8 -3 -16 0 z" fill="#3B2410"/>';
        s += '</g>';
        // compass
        s += '<circle cx="310" cy="140" r="52" fill="#FFFDF9" stroke="#9CBFDC" stroke-width="2"/>';
        DIRS.forEach((d, i) => {
          const a = [-Math.PI / 2, Math.PI / 2, 0, Math.PI][i];
          const cx = 310 + Math.cos(a) * 34, cy = 140 + Math.sin(a) * 34;
          const on = dir === d;
          s += '<g class="bd-hit" data-key="dir:' + d + '" role="button" tabindex="0" aria-label="' + esc(api.t(NAME[d])) + '">';
          s += '<circle class="bd-ring" cx="' + cx + '" cy="' + cy + '" r="17" fill="' + (on ? '#FFD23F' : '#EEF4F8') + '" stroke="' + (on ? '#C99A00' : '#9CBFDC') + '" stroke-width="1.8"/>';
          s += '<text x="' + cx + '" y="' + (cy + 4) + '" text-anchor="middle" font-size="10" font-weight="800" fill="#0B3E62">' + esc(api.t(NAME[d])) + '</text>';
          s += '</g>';
        });
        // seasons
        SEASONS.forEach((id, i) => {
          const x = 14 + i * 122, on = season === id;
          s += '<g class="bd-hit" data-key="season:' + id + '" role="button" tabindex="0" aria-label="' + esc(api.t(NAME[id])) + '">';
          s += '<rect class="bd-ring" x="' + x + '" y="292" width="112" height="30" rx="6" fill="' + (on ? '#FFD23F' : '#FFFDF9') + '" stroke="' + (on ? '#C99A00' : '#9CBFDC') + '" stroke-width="1.8"/>';
          s += '<text x="' + (x + 56) + '" y="312" text-anchor="middle" font-size="10.5" font-weight="800" fill="#0B3E62">' + esc(api.t(NAME[id])) + '</text>';
          s += '</g>';
        });
        s += '<g class="bd-hit" data-key="fly" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'send the flock', hi: 'झुंड भेजो' })) + '">';
        s += '<rect x="256" y="292" width="100" height="30" rx="6" fill="' + (ready ? '#DCA968' : '#E7E1D6') + '" stroke="#6E3F16" stroke-width="1.8"/>';
        s += '<text x="306" y="312" text-anchor="middle" font-size="10.5" font-weight="800" fill="#3B2410">' + esc(api.t({ en: 'send the flock', hi: 'झुंड भेजो' })) + '</text></g>';
        s += '<rect x="14" y="330" width="342" height="42" rx="6" fill="#FFFDF9" stroke="#9CBFDC" stroke-width="1.6"/>';
        s += '<text x="24" y="356" font-size="9.5" fill="#2F5C56">' + esc(api.t(
          { en: 'Direction: ' + (dir ? NAME[dir].en : 'not set') + ' · Season: ' + (season ? NAME[season].en : 'not set'),
            hi: 'दिशा: ' + (dir ? NAME[dir].hi : 'तय नहीं') + ' · मौसम: ' + (season ? NAME[season].hi : 'तय नहीं') })) + '</text>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A map with a cold place at the top and India at the bottom, a dashed route between them, and a compass with four directions',
            hi: 'ऊपर ठंडी जगह और नीचे भारत वाला नक्शा, बीच में बिंदुदार रास्ता, और चार दिशाओं वाला कम्पास' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (!api.allowed(k)) { api.nudge(k); return; }
        if (k.indexOf('dir:') === 0) { dir = k.slice(4); api.record(api.t({ en: 'Compass set to ' + NAME[dir].en + '.', hi: 'कम्पास ' + NAME[dir].hi + ' पर घुमाया।' })); draw(); api.emit('set:' + dir); return; }
        if (k.indexOf('season:') === 0) { season = k.slice(7); api.record(api.t({ en: 'Season: ' + NAME[season].en + '.', hi: 'मौसम: ' + NAME[season].hi + '।' })); draw(); api.emit('picked:' + season); return; }
        if (k === 'fly') {
          if (dir !== route.dir || season !== route.season) { api.nudge(k); return; }
          flew = true; draw();
          api.record(api.t({ en: 'The flock flew south for the winter.', hi: 'झुंड सर्दी के लिए दक्षिण उड़ गया।' }));
          api.emit('flew');
        }
      });
      root.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { const g = e.target.closest('[data-key]'); if (g) { e.preventDefault(); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); } } });
      return { destroy() {} };
    },
  });
})();
