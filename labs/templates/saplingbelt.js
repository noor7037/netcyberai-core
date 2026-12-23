// NetCyberAI Labs: the bare strip of ground along the school's boundary wall. Four young plants stand in four different
// containers on a plank - a neem in a clay pot, a peepal in a plastic bag, bamboo in a tin can, bougainvillea in a
// coconut shell - and four different markers sit in the dry soil: a flat stone, a half-buried brick, a broken pot rim
// and a small cairn. Plant a sapling at a marker, then turn the year dial: the plant grows, shade spreads on the ground
// and after three years birds and a butterfly arrive. Nothing is marked before it is done.
// Config: { plants: [{ id, kind: 'neem'|'peepal'|'bamboo'|'bougainvillea', marker }] }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const MARKER = { stone: { x: 62, y: 196 }, brick: { x: 140, y: 204 }, rim: { x: 218, y: 196 }, cairn: { x: 296, y: 204 } };
  const TRAY = [[52, 340], [132, 344], [212, 340], [292, 344]];
  const PLANT_NAME = {
    neem: { en: 'neem', hi: 'नीम' },
    peepal: { en: 'peepal', hi: 'पीपल' },
    bamboo: { en: 'bamboo', hi: 'बाँस' },
    bougainvillea: { en: 'bougainvillea', hi: 'बोगनवेलिया' },
  };

  NCA_T.register({
    id: 'saplingbelt',
    meta: {
      colour: '#15803D',
      tier: 'mid',
      name: { en: 'Plant the bare strip', hi: 'सूखी पट्टी पर पौधे लगाओ' },
      about: { en: 'Plant saplings along the school wall and turn the years: the bare strip turns into shade and birds come.',
               hi: 'स्कूल की दीवार के साथ पौधे लगाओ और साल आगे बढ़ाओ: सूखी पट्टी छाया बन जाती है और पक्षी आते हैं।' },
      subjects: 'evs 4-6 (plants, greenery, our school), science 6 (plants and their surroundings)',
      config: "{ plants: [{ id, kind: 'neem'|'peepal'|'bamboo'|'bougainvillea', marker }] }",
      targets: ['sapling:<id>', 'marker:<id>', 'years', 'reset'],
      events: ['picked:<id>', 'planted:<id>', 'grown:<n>', 'reset'],
      notes: 'Each plant is drawn as the plant it is - neem with its long compound leaves, peepal with heart-shaped leaves, bamboo as thin culms, bougainvillea with thorns and papery bracts - so the child can tell them apart with the label covered. The four containers and the four markers are all different shapes.',
    },
    css: `
.sl-hit { cursor: pointer; }
.sl-hit:focus-visible .sl-ring { stroke: #02CFF9; stroke-width: 4; }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const p = c.plants;
      if (!Array.isArray(p) || p.length < 2 || p.length > 4) e.push('plants must list 2 to 4 saplings');
      else {
        const ids = new Set(), marks = new Set(), kinds = new Set();
        p.forEach((x, i) => {
          if (!x || typeof x.id !== 'string' || !/^[a-z0-9-]+$/.test(x.id)) e.push('plant ' + (i + 1) + ' needs a short id');
          else if (ids.has(x.id)) e.push('plant id ' + x.id + ' is used twice'); else ids.add(x.id);
          if (!x || !PLANT_NAME[x.kind]) e.push('plant ' + (i + 1) + ' kind must be neem, peepal, bamboo or bougainvillea');
          else if (kinds.has(x.kind)) e.push('two plants are both ' + x.kind + ': each one is drawn differently, so use each kind once'); else kinds.add(x.kind);
          if (!x || !MARKER[x.marker]) e.push('plant ' + (i + 1) + ' needs a marker that is in the strip');
          else if (marks.has(x.marker)) e.push('two plants share the marker ' + x.marker); else marks.add(x.marker);
        });
      }
      return e;
    },

    keys(config) {
      const p = (config || {}).plants || [];
      return {
        targets: [...p.map((x) => 'sapling:' + x.id), ...p.map((x) => 'marker:' + x.marker), 'years', 'reset'],
        events: [...p.map((x) => 'picked:' + x.id), ...p.map((x) => 'planted:' + x.id), 'grown:1', 'grown:2', 'grown:3', 'grown:4', 'grown:5', 'reset'],
      };
    },

    demo: {
      plants: [
        { id: 'neem', kind: 'neem', marker: 'stone' },
        { id: 'peepal', kind: 'peepal', marker: 'brick' },
        { id: 'bamboo', kind: 'bamboo', marker: 'rim' }],
    },

    mount(root, config, api) {
      const c = config || {};
      const plants = (c.plants || []).slice(0, 4);
      const planted = {};      // marker id -> plant kind
      let picked = null, years = 0;

      function container(kind, x, y, sc) {
        const s = sc || 1;
        if (kind === 'neem') return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')"><path d="M-14 0 h28 l-4 18 h-20 z" fill="#C4703A" stroke="#8A4A1E" stroke-width="1.8"/><path d="M-16 -2 h32" stroke="#8A4A1E" stroke-width="2.4"/></g>';
        if (kind === 'peepal') return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')"><path d="M-13 -2 h26 l-3 20 h-20 z" fill="#E8EDF0" stroke="#9FB0B8" stroke-width="1.6" opacity=".95"/><path d="M-12 2 h24" stroke="#B7C6CC" stroke-width="1.2"/></g>';
        if (kind === 'bamboo') return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')"><path d="M-11 -2 h22 v18 h-22 z" fill="#B7C0C9" stroke="#5C6672" stroke-width="1.8"/><ellipse cx="0" cy="-2" rx="11" ry="3" fill="#D8DEE3" stroke="#5C6672" stroke-width="1.2"/></g>';
        return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')"><path d="M-13 2 q4 -14 13 -14 q9 0 13 14 q-6 6 -13 6 q-7 0 -13 -6" fill="#6B4A2A" stroke="#402B14" stroke-width="1.8"/></g>';
      }
      function shoot(kind, x, y, sc) {
        const s = sc || 1;
        let g = '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')">';
        if (kind === 'neem') {
          g += '<path d="M0 0 v-26" stroke="#5E7A3A" stroke-width="2.4"/>';
          [[-1, -14], [1, -20], [-1, -26]].forEach((p, i) => {
            const d = i % 2 ? 1 : -1;
            g += '<path d="M0 ' + p[1] + ' q' + (d * 10) + ' -4 ' + (d * 15) + ' 1 q-' + (d * 9) + ' 5 -' + (d * 15) + ' -1" fill="#4E8C34" stroke="#2F5E1C" stroke-width="1.2"/>';
          });
        } else if (kind === 'peepal') {
          g += '<path d="M0 0 v-22" stroke="#6B5A2A" stroke-width="2.2"/>';
          [[-9, -26], [8, -28], [0, -34]].forEach((p) => { g += '<path d="M' + p[0] + ' ' + p[1] + ' q6 -3 9 4 q-6 5 -9 -4" fill="#5C9A46" stroke="#2F5E1C" stroke-width="1.2"/>'; });
        } else if (kind === 'bamboo') {
          [-6, 0, 6].forEach((dx, i) => { g += '<path d="M' + dx + ' 0 v-' + (24 + i * 6) + '" stroke="#8CB84A" stroke-width="2.2"/><path d="M' + dx + ' -' + (14 + i * 5) + ' l' + (dx < 0 ? -7 : 7) + ' -4" stroke="#4E8C34" stroke-width="1.6"/>'; });
        } else {
          g += '<path d="M0 0 v-24" stroke="#7A5A3A" stroke-width="2.2"/>';
          g += '<path d="M-2 -12 l6 -4 M2 -18 l-6 -4" stroke="#8A5A2A" stroke-width="1.4"/>';
          [[-10, -26], [9, -24], [0, -32]].forEach((p) => { g += '<path d="M' + p[0] + ' ' + p[1] + ' q6 -5 10 2 q-7 6 -10 -2" fill="#C2338B" stroke="#8A1F62" stroke-width="1.2"/>'; });
        }
        return g + '</g>';
      }
      function markerArt(kind, x, y) {
        let g = '<g transform="translate(' + x + ',' + y + ')">';
        if (kind === 'stone') g += '<path d="M-16 4 q4 -10 16 -10 q12 0 16 10 q-16 6 -32 0" fill="#B7B2A4" stroke="#7C7768" stroke-width="1.8"/>';
        else if (kind === 'brick') g += '<path d="M-15 2 h30 v10 h-30 z" fill="#B4553F" stroke="#7C342A" stroke-width="1.8"/><path d="M-15 7 h30" stroke="#8A4232" stroke-width="1.2"/>';
        else if (kind === 'rim') g += '<path d="M-14 8 q0 -14 14 -14 q14 0 14 14" fill="none" stroke="#C4703A" stroke-width="4"/><path d="M-14 8 h28" stroke="#8A4A1E" stroke-width="2"/>';
        else g += '<circle cx="0" cy="6" r="9" fill="#A8A296" stroke="#6E685C" stroke-width="1.6"/><circle cx="1" cy="-4" r="6.5" fill="#B7B2A4" stroke="#6E685C" stroke-width="1.6"/><circle cx="0" cy="-12" r="4" fill="#C7C2B4" stroke="#6E685C" stroke-width="1.4"/>';
        return g + '</g>';
      }
      function grown(kind, x, y, yrs) {
        const h = 20 + yrs * 15, can = 1 + yrs;
        let g = '<g transform="translate(' + x + ',' + y + ')">';
        if (yrs >= 2) g += '<ellipse cx="0" cy="2" rx="' + (12 + yrs * 6) + '" ry="' + (4 + yrs * 1.6) + '" fill="#3B6B2C" opacity=".18"/>';
        if (kind === 'bamboo') {
          for (let i = 0; i < 3; i++) g += '<path d="M' + (-7 + i * 7) + ' 0 v-' + (h + i * 5) + '" stroke="#8CB84A" stroke-width="2.6"/><path d="M' + (-7 + i * 7) + ' -' + (h * 0.6) + ' l' + (i < 1 ? -9 : 9) + ' -6" stroke="#4E8C34" stroke-width="1.8"/>';
        } else {
          g += '<path d="M0 0 v-' + h + '" stroke="#6B5A2A" stroke-width="' + (2 + yrs * 0.6) + '"/>';
          for (let i = 0; i < can; i++) {
            const cx = (i % 2 ? 1 : -1) * (6 + i * 3), cy = -h + 4 + i * 5, r = 8 + yrs * 1.6 - i;
            g += '<circle cx="' + cx + '" cy="' + cy + '" r="' + Math.max(5, r) + '" fill="' + (kind === 'bougainvillea' ? '#C2338B' : '#4E8C34') + '" stroke="#2F5E1C" stroke-width="1.2"/>';
          }
          g += '<circle cx="0" cy="' + (-h - 4) + '" r="' + (7 + yrs) + '" fill="' + (kind === 'neem' ? '#5C9A46' : kind === 'bougainvillea' ? '#D46AA6' : '#4E8C34') + '" stroke="#2F5E1C" stroke-width="1.2"/>';
        }
        return g + '</g>';
      }

      function scene() {
        let s = '<defs><linearGradient id="slSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9F3FB"/><stop offset="1" stop-color="#FBFCFF"/></linearGradient></defs>';
        s += '<rect width="' + W + '" height="' + H + '" fill="url(#slSky)"/>';
        // the boundary wall
        s += '<rect x="0" y="0" width="' + W + '" height="56" fill="#E8CDA6" stroke="#B79A6C" stroke-width="2"/>';
        for (let x = 0; x < W; x += 46) s += '<path d="M' + x + ' 0 V56" stroke="#D3B892" stroke-width="1.2"/>';
        s += '<path d="M0 28 H' + W + '" stroke="#D3B892" stroke-width="1.2"/>';
        s += '<text x="12" y="46" font-size="10.5" font-weight="800" fill="#6E4A1E">' + esc(api.t({ en: 'the school boundary', hi: 'स्कूल की सीमा' })) + '</text>';
        // the dry strip
        s += '<rect x="0" y="56" width="' + W + '" height="248" fill="' + (years >= 2 ? '#C9BC93' : '#D8C9A2') + '"/>';
        for (let i = 0; i < 9; i++) s += '<path d="M' + (20 + i * 40) + ' ' + (70 + (i % 3) * 12) + ' l18 16 l-10 12" stroke="#BFAF86" stroke-width="1.2" fill="none" opacity=".8"/>';
        // the plants already in the ground
        Object.keys(planted).forEach((m) => {
          const p = MARKER[m];
          s += grown(planted[m], p.x, p.y, years);
        });
        // the four markers
        Object.keys(MARKER).forEach((m) => {
          if (planted[m]) return;
          s += '<g class="sl-hit" data-key="marker:' + m + '" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'a planting spot marked by a ' + m, hi: m + ' से चिह्नित लगाने की जगह' })) + '">';
          s += '<rect class="sl-ring" x="' + (MARKER[m].x - 20) + '" y="' + (MARKER[m].y - 20) + '" width="40" height="34" fill="transparent"/>' + markerArt(m, MARKER[m].x, MARKER[m].y) + '</g>';
        });
        // the year dial
        s += '<g class="sl-hit" data-key="years" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'turn the years', hi: 'साल आगे बढ़ाओ' })) + '">';
        s += '<circle class="sl-ring" cx="326" cy="130" r="26" fill="transparent"/>';
        s += '<circle cx="326" cy="130" r="21" fill="#DCA968" stroke="#6E3F16" stroke-width="2.4"/>';
        s += '<circle cx="326" cy="130" r="14" fill="#F0DCB4" stroke="#8A6B3A" stroke-width="1.2"/>';
        const a = -Math.PI / 2 + (years / 5) * 1.8 * Math.PI;
        s += '<path d="M326 130 L' + (326 + Math.cos(a) * 13).toFixed(1) + ' ' + (130 + Math.sin(a) * 13).toFixed(1) + '" stroke="#C4231B" stroke-width="2.4" stroke-linecap="round"/>';
        s += '<text x="326" y="164" text-anchor="middle" font-size="9.5" font-weight="800" fill="#6E3F16">' + esc(api.t({ en: 'years', hi: 'साल' })) + '</text>';
        s += '<text x="326" y="176" text-anchor="middle" font-size="11" font-weight="800" fill="#1B5E20">' + years + '</text>';
        s += '</g>';
        // birds and a butterfly once the strip is green
        if (years >= 3) {
          s += '<path d="M96 96 q6 -7 12 0 q6 -7 12 0" stroke="#3B2410" stroke-width="2" fill="none"/>';
          s += '<path d="M250 84 q6 -7 12 0 q6 -7 12 0" stroke="#3B2410" stroke-width="2" fill="none"/>';
          s += '<g transform="translate(176,118)"><path d="M0 0 q-7 -8 -12 0 q7 6 12 0" fill="#E8702A"/><path d="M0 0 q7 -8 12 0 q-7 6 -12 0" fill="#F5B90A"/></g>';
        }
        // the plank with the saplings still to plant
        s += '<rect x="14" y="304" width="342" height="76" rx="6" fill="#C9A06A" stroke="#8A6B3A" stroke-width="2.4"/>';
        s += '<text x="22" y="300" font-size="10" font-weight="700" fill="#6E4A1E">' + esc(api.t({ en: 'saplings to plant', hi: 'लगाने के पौधे' })) + '</text>';
        plants.forEach((p, i) => {
          if (Object.keys(planted).some((m) => planted[m] === p.kind)) return;
          const xy = TRAY[i] || TRAY[0];
          const up = picked === p.id ? -6 : 0;
          s += '<g class="sl-hit" data-key="sapling:' + esc(p.id) + '" role="button" tabindex="0" aria-label="' + esc(api.t(PLANT_NAME[p.kind])) + '">';
          s += '<rect class="sl-ring" x="' + (xy[0] - 20) + '" y="' + (xy[1] - 46) + '" width="40" height="56" fill="transparent"/>';
          s += '<g transform="translate(0,' + up + ')">' + container(p.kind, xy[0], xy[1], 1) + shoot(p.kind, xy[0], xy[1] - 2, 1) + '</g>';
          s += '<text x="' + xy[0] + '" y="' + (xy[1] + 28) + '" text-anchor="middle" font-size="9" font-weight="700" fill="#3B2410">' + esc(api.t(PLANT_NAME[p.kind])) + '</text>';
          s += '</g>';
        });
        s += '<g class="sl-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="sl-ring" x="14" y="8" width="64" height="22" rx="4" fill="#DCA968" stroke="#6E3F16" stroke-width="1.8"/>';
        s += '<text x="46" y="23" text-anchor="middle" font-size="10.5" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A bare strip of ground beside a brick boundary wall, four planting markers in the soil and a plank of saplings in pots, bags, a tin and a shell',
            hi: 'ईंट की सीमा-दीवार के पास सूखी ज़मीन, मिट्टी में चार निशान और तख़्ते पर गमले, थैली, टिन और खोल में पौधे' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { Object.keys(planted).forEach((m) => delete planted[m]); picked = null; years = 0; draw(); api.emit('reset'); return; }
        if (k.indexOf('sapling:') === 0) {
          const id = k.slice(8);
          if (!api.allowed('sapling:' + id)) { api.nudge('sapling:' + id); return; }
          picked = id; draw(); api.emit('picked:' + id);
          return;
        }
        if (k.indexOf('marker:') === 0) {
          const m = k.slice(7);
          if (!api.allowed('marker:' + m)) { api.nudge('marker:' + m); return; }
          const p = plants.find((x) => x.id === picked);
          if (!p) { api.nudge(api.t({ en: 'Pick a sapling off the plank first.', hi: 'पहले तख़्ते से एक पौधा उठाओ।' })); return; }
          planted[m] = p.kind; picked = null; draw();
          api.emit('planted:' + p.id);
          api.record(api.t({ en: PLANT_NAME[p.kind].en + ' planted.', hi: PLANT_NAME[p.kind].hi + ' लगाया।' }));
          return;
        }
        if (k === 'years') {
          if (!api.allowed('years')) { api.nudge('years'); return; }
          if (!Object.keys(planted).length) { api.nudge(api.t({ en: 'Plant a sapling first.', hi: 'पहले एक पौधा लगाओ।' })); return; }
          if (years >= 5) { api.record(api.t({ en: 'Five years on, the strip is a green belt.', hi: 'पाँच साल बाद पट्टी हरी पट्टी बन गई है।' })); return; }
          years += 1; draw();
          api.emit('grown:' + years);
          api.record(api.t({ en: 'Year ' + years + '.', hi: 'साल ' + years + '।' }));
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
