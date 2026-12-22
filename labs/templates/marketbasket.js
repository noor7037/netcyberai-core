// NetCyberAI Labs: a market stall with a striped awning and baskets of real produce. Pick the season on the brass plates,
// then fill the basket with what is ripe in that season; a fruit or vegetable out of season shakes back and says when it
// comes. The child learns that "in season" is a fact about the year, not a label on a shelf. Every control is drawn.
// Config: { items: [{ id, label, season: 'summer'|'winter'|'monsoon' }] (4-6) }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const SEASONS = ['summer', 'winter', 'monsoon'];
  const SEASON_LABEL = {
    summer: { en: 'summer', hi: 'गर्मी' },
    winter: { en: 'winter', hi: 'सर्दी' },
    monsoon: { en: 'monsoon', hi: 'बरसात' },
  };

  NCA_T.register({
    id: 'marketbasket',
    meta: {
      colour: '#22C55E',
      tier: 'easy',
      name: { en: 'Seasonal market basket', hi: 'मौसमी सब्ज़ी-बाज़ार' },
      about: { en: 'Choose a season, then fill the basket with the fruits and vegetables that are ripe in it.',
               hi: 'मौसम चुनो, फिर उस मौसम में पकी सब्ज़ियाँ और फल टोकरी में भरो।' },
      subjects: 'evs 5 (food, seasons, local produce), science 6 (plants)',
      config: "{ items: [{ id, label, season: 'summer'|'winter'|'monsoon' }] (4-6) }",
      targets: ['season:summer', 'season:winter', 'season:monsoon', 'item:<id>', 'reset'],
      events: ['season:summer', 'season:winter', 'season:monsoon', 'picked:<id>', 'wrong:<id>', 'basket-full', 'reset'],
      notes: 'Each fruit and vegetable is drawn as itself in its own basket, and only the ones in the chosen season go into the basket, so the season is something the child checks rather than a word to remember.',
    },
    css: `
.mb-hit { cursor: pointer; }
.mb-hit:focus-visible .mb-plate { stroke: #02CFF9; stroke-width: 4; }
@keyframes mb-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
.mb-bad { animation: mb-shake .4s; }
@media (prefers-reduced-motion: reduce) { .mb-bad { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const it = c.items;
      if (!Array.isArray(it) || it.length < 4 || it.length > 6) e.push('items must list 4 to 6 fruits or vegetables');
      else {
        const ids = new Set();
        it.forEach((x, i) => {
          if (!x || typeof x.id !== 'string' || !/^[a-z0-9-]+$/.test(x.id)) e.push('item ' + (i + 1) + ' needs a short id');
          else if (ids.has(x.id)) e.push('item id ' + x.id + ' is used twice'); else ids.add(x.id);
          if (!x || !x.label || !x.label.en || !x.label.hi) e.push('item ' + (i + 1) + ' needs a label in both languages');
          if (!x || !SEASONS.includes(x.season)) e.push('item ' + (i + 1) + ' season must be summer, winter or monsoon');
        });
      }
      return e;
    },

    keys(config) {
      const it = (config || {}).items || [];
      return {
        targets: [...SEASONS.map((s) => 'season:' + s), ...it.map((x) => 'item:' + x.id), 'reset'],
        events: [...SEASONS.map((s) => 'season:' + s), ...it.map((x) => 'picked:' + x.id), ...it.map((x) => 'wrong:' + x.id), 'basket-full', 'reset'],
      };
    },

    demo: {
      items: [
        { id: 'mango', label: { en: 'mango', hi: 'आम' }, season: 'summer' },
        { id: 'watermelon', label: { en: 'watermelon', hi: 'तरबूज़' }, season: 'summer' },
        { id: 'peas', label: { en: 'green peas', hi: 'हरी मटर' }, season: 'winter' },
        { id: 'cauliflower', label: { en: 'cauliflower', hi: 'फूलगोभी' }, season: 'winter' },
        { id: 'jamun', label: { en: 'jamun', hi: 'जामुन' }, season: 'monsoon' },
        { id: 'corn', label: { en: 'maize', hi: 'मक्का' }, season: 'monsoon' }],
    },

    mount(root, config, api) {
      const c = config || {};
      const items = (c.items || []).slice(0, 6);
      let season = null, bad = null;
      const basket = {};

      function produce(id, x, y, k) {
        const sc = k || 1;
        if (id === 'mango') return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><path d="M-13 3 q4 -15 17 -13 q13 2 11 15 q-2 13 -17 11 q-13 -2 -11 -13" fill="#F2B01E" stroke="#B87C0B" stroke-width="1.6"/><path d="M4 -12 q4 -6 9 -6" stroke="#4F7A2E" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>';
        if (id === 'watermelon') return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><ellipse rx="17" ry="13" fill="#2E7D32" stroke="#1B5E20" stroke-width="1.6"/><path d="M-12 -4 q12 -8 24 0" stroke="#66BB6A" stroke-width="2.4" fill="none"/></g>';
        if (id === 'peas') return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><path d="M-16 2 q16 -14 32 0 q-16 10 -32 0" fill="#7CB342" stroke="#4F7A2E" stroke-width="1.6"/><circle cx="-6" cy="1" r="3.4" fill="#9CCC65" stroke="#4F7A2E" stroke-width="1"/><circle cx="4" cy="2" r="3.4" fill="#9CCC65" stroke="#4F7A2E" stroke-width="1"/><circle cx="12" cy="1" r="3" fill="#9CCC65" stroke="#4F7A2E" stroke-width="1"/></g>';
        if (id === 'cauliflower') { // a bumpy head of florets sitting inside green leaves
          let g = '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')">';
          g += '<path d="M-17 13 q-3 -9 5 -12 q-1 -11 9 -11 q10 0 9 11 q8 3 5 12 z" fill="#4E8B3A" stroke="#2F5C21" stroke-width="1.5"/>';
          g += '<circle cx="-7" cy="-1" r="7.4" fill="#F4F6EA" stroke="#C6CDB2" stroke-width="1.2"/>';
          g += '<circle cx="7" cy="-1" r="7.4" fill="#F4F6EA" stroke="#C6CDB2" stroke-width="1.2"/>';
          g += '<circle cx="0" cy="-8" r="7.4" fill="#F8FAF0" stroke="#C6CDB2" stroke-width="1.2"/>';
          g += '<circle cx="0" cy="4" r="6.6" fill="#F4F6EA" stroke="#C6CDB2" stroke-width="1.2"/>';
          g += '<circle cx="-4" cy="-4" r="2" fill="#E7EBD9"/><circle cx="5" cy="-3" r="1.8" fill="#E7EBD9"/>';
          return g + '</g>';
        }
        if (id === 'jamun') return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><ellipse cx="-7" cy="0" rx="7" ry="9" fill="#4A2A6B" stroke="#2F1A47" stroke-width="1.4"/><ellipse cx="6" cy="3" rx="6" ry="8" fill="#5B3680" stroke="#2F1A47" stroke-width="1.4"/></g>';
        if (id === 'corn') return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><path d="M-8 -14 q10 -4 12 8 q2 12 -8 16 q-10 -4 -8 -16 q2 -8 4 -8" fill="#F2D14B" stroke="#B99A16" stroke-width="1.4"/><path d="M-10 2 q-6 8 0 14 q6 -6 0 -14" fill="#7CB342" stroke="#4F7A2E" stroke-width="1.2"/></g>';
        return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><circle r="12" fill="#E8E2D6" stroke="#A99F8C" stroke-width="1.6"/></g>';
      }

      function scene() {
        let s = '<defs>';
        s += '<linearGradient id="mbSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EAF3FA"/><stop offset="1" stop-color="#FFFDF9"/></linearGradient>';
        s += '<linearGradient id="mbBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6DFA4"/><stop offset=".45" stop-color="#DFBE6E"/><stop offset="1" stop-color="#B98F3F"/></linearGradient>';
        s += '<linearGradient id="mbWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCA968"/><stop offset="1" stop-color="#B0743A"/></linearGradient>';
        s += '</defs>';
        s += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#mbSky)"/>';
        // the stall awning, from the very top of the scene
        for (let i = 0; i < 8; i++) s += '<path d="M' + (i * 47) + ' 0 h47 l-6 62 h-35 z" fill="' + (i % 2 ? '#E7E2D6' : '#C4231B') + '" opacity=".92"/>';
        s += '<path d="M0 62 h' + W + '" stroke="#8A6A4A" stroke-width="2.6"/>';
        s += '<rect x="0" y="62" width="' + W + '" height="10" fill="#B0743A" opacity=".5"/>';
        // two rows of crates, each fruit or vegetable drawn at the size it would be on the stall
        items.forEach((it, i) => {
          const col = i % 3, row = Math.floor(i / 3);
          const x = 68 + col * 118, y = 116 + row * 96;
          const inSeason = season && it.season === season;
          const taken = basket[it.id];
          s += '<g class="mb-hit' + (bad === it.id ? ' mb-bad' : '') + '" data-key="item:' + esc(it.id) + '" role="button" tabindex="0" aria-label="' + esc(api.t(it.label)) + '">';
          // every food sits in or on its own thing, so the six are told apart before a word is read
          const vy = y + 26;
          if (i === 0) {
            s += '<path d="M' + (x - 46) + ' ' + vy + ' h92 l-6 24 h-80 z" fill="#C9A96A" stroke="#8A6A3E" stroke-width="2"/>';
            s += '<path d="M' + (x - 44) + ' ' + (vy + 9) + ' h88" stroke="#A9834E" stroke-width="1.6"/>';
          } else if (i === 1) {
            s += '<ellipse cx="' + x + '" cy="' + (vy + 12) + '" rx="48" ry="14" fill="#D8C48A" stroke="#A98A4E" stroke-width="2"/>';
            for (let k = 1; k < 4; k++) s += '<path d="M' + (x - 44 + k * 3) + ' ' + (vy + 6 + k * 4) + ' q44 -3 88 0" stroke="#BFA268" stroke-width="1.2" fill="none"/>';
          } else if (i === 2) {
            s += '<path d="M' + (x - 40) + ' ' + (vy + 2) + ' q10 -10 40 -10 q30 0 40 10 q-6 22 -40 22 q-34 0 -40 -22 z" fill="#E3D6B8" stroke="#A98A4E" stroke-width="2"/>';
            s += '<path d="M' + (x - 34) + ' ' + (vy + 4) + ' q34 10 68 0" stroke="#C9B98E" stroke-width="1.4" fill="none"/>';
          } else if (i === 3) {
            s += '<rect x="' + (x - 46) + '" y="' + (vy - 2) + '" width="92" height="26" rx="5" fill="url(#mbWood)" stroke="#6E3F16" stroke-width="2"/>';
            s += '<path d="M' + (x - 42) + ' ' + (vy + 5) + ' h84" stroke="#F5D2A6" stroke-width="1.1" opacity=".7"/>';
          } else if (i === 4) {
            s += '<path d="M' + (x - 34) + ' ' + (vy - 2) + ' q-4 26 34 26 q38 0 34 -26 z" fill="#C97C5D" stroke="#8A4B33" stroke-width="2"/>';
            s += '<ellipse cx="' + x + '" cy="' + (vy - 2) + '" rx="34" ry="9" fill="#D98F6E" stroke="#8A4B33" stroke-width="1.6"/>';
          } else {
            s += '<path d="M' + (x - 44) + ' ' + (vy - 4) + ' q44 30 88 0 l-8 28 h-72 z" fill="#C9A96A" stroke="#8A6A3E" stroke-width="2"/>';
            for (let k = 1; k < 4; k++) s += '<path d="M' + (x - 44 + k * 22) + ' ' + (vy - 2) + ' l-4 26" stroke="#A9834E" stroke-width="1.4"/>';
          }
          s += '<g opacity="' + (taken ? '.28' : inSeason ? '1' : '.86') + '">' + produce(it.id, x, y, 1.9) + '</g>';
          s += '<rect class="mb-plate" x="' + (x - 36) + '" y="' + (y + 46) + '" width="72" height="17" rx="3" fill="url(#mbWood)" stroke="' + (taken ? '#8A6B2A' : '#6E3F16') + '" stroke-width="' + (taken ? 2.4 : 1.6) + '"/>';
          s += '<text x="' + x + '" y="' + (y + 58) + '" text-anchor="middle" font-size="9" font-weight="800" fill="#3B2410">' + esc(api.t(it.label)) + '</text>';
          s += '</g>';
        });
        // the three season plates, on the stall rail
        // the three seasons are three different things, not three equal bars
        SEASONS.forEach((sn, i) => {
          const onNow = season === sn;
          const sw = onNow ? 3 : 2;
          s += '<g class="mb-hit" data-key="season:' + sn + '" role="button" tabindex="0" aria-label="' + esc(api.t(SEASON_LABEL[sn])) + '">';
          if (sn === 'summer') {
            s += '<circle class="mb-plate" cx="72" cy="298" r="28" fill="url(#mbBrass)" stroke="#8A6B2A" stroke-width="' + sw + '"/>';
            for (let k = 0; k < 8; k++) {
              const a = (k * Math.PI) / 4;
              s += '<path d="M' + (72 + Math.cos(a) * 30).toFixed(1) + ' ' + (298 + Math.sin(a) * 30).toFixed(1) + ' L' + (72 + Math.cos(a) * 38).toFixed(1) + ' ' + (298 + Math.sin(a) * 38).toFixed(1) + '" stroke="#B98F3F" stroke-width="2.2" stroke-linecap="round"/>';
            }
            s += '<text x="72" y="303" text-anchor="middle" font-size="10" font-weight="800" fill="#3E2C10">' + esc(api.t(SEASON_LABEL[sn])) + '</text>';
          } else if (sn === 'winter') {
            s += '<rect class="mb-plate" x="146" y="276" width="76" height="50" rx="4" fill="#DCE7EE" stroke="#5B7C90" stroke-width="' + sw + '"/>';
            s += '<path d="M185 292 v18 M176 301 h18 M178 294 l14 14 M192 294 l-14 14" stroke="#7FA6BC" stroke-width="1.8" stroke-linecap="round"/>';
            s += '<text x="184" y="319" text-anchor="middle" font-size="10" font-weight="800" fill="#2C4A5A">' + esc(api.t(SEASON_LABEL[sn])) + '</text>';
          } else {
            s += '<rect class="mb-plate" x="248" y="282" width="96" height="40" rx="4" fill="#5E6B72" stroke="#39434A" stroke-width="' + sw + '"/>';
            for (let k = 0; k < 3; k++) s += '<path d="M' + (264 + k * 22) + ' 298 q5 9 0 16 q-5 -7 0 -16" fill="#AFC7D4"/>';
            s += '<text x="296" y="316" text-anchor="middle" font-size="10" font-weight="800" fill="#EAF2F6">' + esc(api.t(SEASON_LABEL[sn])) + '</text>';
          }
          s += '</g>';
        });
        // the basket the child fills: a woven basket with its handle up
        s += '<path d="M136 344 q49 -20 98 0" stroke="#8A6A3E" stroke-width="5" fill="none" stroke-linecap="round"/>';
        s += '<path d="M126 342 h118 l-11 40 h-96 z" fill="#C9A96A" stroke="#8A6A3E" stroke-width="2.6"/>';
        for (let i = 1; i < 4; i++) s += '<path d="M' + (126 + i * 29) + ' 342 l-8 40" stroke="#A9834E" stroke-width="1.6" opacity=".85"/>';
        for (let i = 1; i < 3; i++) s += '<path d="M127 ' + (342 + i * 14) + ' h116" stroke="#A9834E" stroke-width="1.6" opacity=".85"/>';
        s += '<path d="M126 342 h118" stroke="#6E3F16" stroke-width="3"/>';
        const picked = items.filter((x) => basket[x.id]);
        picked.forEach((x, i) => { s += produce(x.id, 152 + (i % 4) * 24, 352 + Math.floor(i / 4) * 10, 0.8); });
        s += '<text x="185" y="379" text-anchor="middle" font-size="9" font-weight="800" fill="#3B2410">' + esc(api.t({ en: 'the basket', hi: 'टोकरी' })) + '</text>';
        // the start-again plaque
        s += '<g class="mb-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="mb-plate" x="300" y="344" width="64" height="24" rx="4" fill="url(#mbWood)" stroke="#6E3F16" stroke-width="2"/>';
        s += '<path d="M302 349 h60" stroke="#F5D2A6" stroke-width="1.2" opacity=".8"/>';
        s += '<text x="332" y="361" text-anchor="middle" font-size="10.5" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text>';
        s += '</g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A market stall with crates of fruit and vegetables, three season plates and a basket', hi: 'फल-सब्ज़ियों की टोकरियों वाला बाज़ार, मौसम की तीन प्लेटें और एक टोकरी' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div class="mb-wrap" style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();
      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { season = null; bad = null; Object.keys(basket).forEach((x) => delete basket[x]); api.emit('reset'); draw(); return; }
        if (k.indexOf('season:') === 0) {
          if (!api.allowed(k)) { api.nudge(k); return; }
          season = k.slice(7); draw(); api.emit(k);
          api.record(api.t({ en: 'It is ' + SEASON_LABEL[season].en + ' now. Which of these are ripe?', hi: 'अब ' + SEASON_LABEL[season].hi + ' है। इनमें से कौन पके हैं?' }));
          return;
        }
        if (k.indexOf('item:') === 0) {
          const id = k.slice(5);
          if (!api.allowed('item:' + id)) { api.nudge('item:' + id); return; }
          if (!season) { api.nudge({ en: 'Pick a season first, then the produce that is ripe in it.', hi: 'पहले मौसम चुनो, फिर उसमें पकी सब्ज़ी या फल।' }); return; }
          const it = items.find((x) => x.id === id);
          if (it.season === season) {
            basket[id] = true; draw(); api.emit('picked:' + id);
            api.record(api.t({ en: it.label.en + ' is in season now.', hi: it.label.hi + ' इस मौसम में मिलता है।' }));
            if (items.filter((x) => x.season === season).every((x) => basket[x.id])) { api.emit('basket-full'); api.celebrate(); }
          } else {
            bad = id; draw(); api.emit('wrong:' + id);
            api.nudge(api.t({ en: it.label.en + ' comes in ' + SEASON_LABEL[it.season].en + ', not now.', hi: it.label.hi + ' ' + SEASON_LABEL[it.season].hi + ' में आता है, अभी नहीं।' }));
            setTimeout(() => { bad = null; draw(); }, 500);
          }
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
