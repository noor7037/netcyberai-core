// NetCyberAI Labs: अंकुर. A seed in a pot, and the child sees what makes it a plant: a root that goes down, a shoot
// that comes up, leaves that turn to the light, and food made only when light and water are both enough. Every
// drawing is computed from the state, so the root, the stem and the leaves always agree with the day and the sliders.
// Config: { mode: "stages" | "light" | "food", stages?: [{ id, label: {en,hi} }] (3-5), light?: 0-3, water?: 0-3 }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const isT = (x) => !!x && typeof x === 'object' && typeof x.en === 'string' && x.en.trim() && typeof x.hi === 'string' && x.hi.trim();

  NCA_T.register({
    id: 'ankur',
    meta: {
      colour: '#0F766E',
      tier: 'easy',
      name: { en: 'The sprouting seed', hi: 'अंकुर' },
      about: { en: 'A seed in a pot shows what a plant does: the root grows down, the shoot comes up, the leaves turn to the light, and the plant makes food only when light and water are both enough.', hi: 'गमले में पड़ा बीज दिखाता है कि पौधा क्या करता है: जड़ नीचे बढ़ती है, अंकुर ऊपर आता है, पत्तियाँ रोशनी की तरफ़ मुड़ती हैं, और पौधा खाना तभी बनाता है जब रोशनी और पानी दोनों काफ़ी हों।' },
      subjects: 'science 4-8, hindi 6 (पेड़ की बात)',
      config: '{ mode: "stages"|"light"|"food", stages?: [{id,label}], light?: 0-3, water?: 0-3 }',
      targets: ['reset', 'next', 'lamp:left', 'lamp:right', 'light:up', 'light:down', 'water:up', 'water:down'],
      events: ['day:1', 'day:2', 'day:3', 'day:4', 'bent:left', 'bent:right', 'light:up', 'light:down', 'water:up', 'water:down', 'food:made', 'food:none', 'reset'],
      notes: 'The root length, stem height, leaf count and the bend of the stem are all computed from the day and the sliders; food is made only when light and water are both at least two.',
    },
    css: `
.ak-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.ak-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.ak-tap { cursor: pointer; }
.ak-tap text { pointer-events: none; }
@media (prefers-reduced-motion: reduce) { .ak-sway { animation: none !important; } }
.ak-sway { animation: ak-sway 4s ease-in-out infinite; transform-origin: 180px 288px; }
@keyframes ak-sway { 0%,100% { transform: rotate(-1deg); } 50% { transform: rotate(1.4deg); } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (!['stages', 'light', 'food'].includes(c.mode)) { e.push('mode: "stages", "light" or "food"'); return e; }
      if (c.mode === 'stages') {
        if (!Array.isArray(c.stages) || c.stages.length < 3 || c.stages.length > 5) { e.push('stages: 3 to 5'); return e; }
        c.stages.forEach((s, i) => {
          if (!s || !s.id) e.push('stage ' + (i + 1) + ': needs an id');
          if (!isT(s && s.label)) e.push('stage ' + (i + 1) + ': label needs en and hi');
          else if (String(s.label.hi).length > 46) e.push('stage ' + (i + 1) + ': the label is too long for the band (two lines, 46 characters)');
        });
      }
      if (c.mode === 'light' && c.lamp != null && !['left', 'right'].includes(c.lamp)) e.push('lamp: "left" or "right"');
      ['light', 'water'].forEach((k) => { if (c[k] != null && !(Number.isInteger(c[k]) && c[k] >= 0 && c[k] <= 3)) e.push(k + ': 0 to 3'); });
      return e;
    },

    keys(config) {
      const m = (config || {}).mode;
      if (m === 'stages') return { targets: ['reset', 'next'], events: ['day:1', 'day:2', 'day:3', 'day:4', 'reset'] };
      if (m === 'light') return { targets: ['reset', 'lamp:left', 'lamp:right'], events: ['bent:left', 'bent:right', 'reset'] };
      return { targets: ['reset', 'light:up', 'light:down', 'water:up', 'water:down'], events: ['light:up', 'light:down', 'water:up', 'water:down', 'food:made', 'food:none', 'reset'] };
    },

    demo: {
      mode: 'stages',
      stages: [
        { id: 's1', label: { en: 'day 1: a seed in wet soil', hi: 'दिन 1: गीली मिट्टी में बीज' } },
        { id: 's2', label: { en: 'day 3: the root goes down, the shoot comes up', hi: 'दिन 3: जड़ नीचे, अंकुर ऊपर' } },
        { id: 's3', label: { en: 'day 6: two leaves open to the light', hi: 'दिन 6: दो पत्तियाँ रोशनी की तरफ़ खुलीं' } },
        { id: 's4', label: { en: 'day 10: a small plant with four leaves', hi: 'दिन 10: चार पत्तियों वाला छोटा पौधा' } },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const mode = c.mode || 'stages';
      const stages = Array.isArray(c.stages) ? c.stages : [];
      const calm = reducedMotion();
      const T = (o) => esc(api.t(o));
      let day = 0;
      let lamp = c.lamp === 'right' ? 'right' : 'left';
      let light = Number.isInteger(c.light) ? c.light : 1;
      let water = Number.isInteger(c.water) ? c.water : 1;
      const H = 421;
      const BASE = 258;

      function plant(opts) {
        const stemH = opts.stemH, rootLen = Math.min(opts.rootLen, 44), leaves = opts.leaves, bend = opts.bend || 0, glow = !!opts.glow;
        const topX = 180 + bend, topY = BASE - stemH;
        let s = '';
        s += '<path d="M126 218 h108 l-12 56 h-84 z" fill="#C2694B" stroke="#8E4630" stroke-width="1.6"/>';
        s += '<rect x="120" y="210" width="120" height="12" rx="3" fill="#D2765A" stroke="#8E4630" stroke-width="1.4"/>';
        s += '<rect x="130" y="222" width="100" height="10" fill="#4A3524"/>';
        if (rootLen > 0) {
          s += '<path d="M180 ' + (BASE - 4) + ' v' + rootLen + '" stroke="#7A5A2A" stroke-width="3" stroke-linecap="round" fill="none"/>';
          s += '<path d="M180 ' + (BASE - 4 + rootLen * 0.5) + ' l-10 ' + (rootLen * 0.4) + ' M180 ' + (BASE - 4 + rootLen * 0.55) + ' l10 ' + (rootLen * 0.35) + '" stroke="#7A5A2A" stroke-width="2" stroke-linecap="round" fill="none"/>';
        }
        if (stemH === 0 && rootLen === 0) s += '<ellipse cx="180" cy="' + (BASE - 2) + '" rx="7" ry="5" fill="#B08A4F" stroke="#7A5A2A" stroke-width="1.2"/>';
        if (stemH > 0) {
          const cx = 180 + bend * 0.35, cy = BASE - stemH * 0.55;
          s += '<path class="ak-sway" d="M180 ' + BASE + ' Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + topX.toFixed(1) + ' ' + topY.toFixed(1) + '" stroke="#2F7D32" stroke-width="4" fill="none" stroke-linecap="round"/>';
          for (let i = 1; i <= leaves; i++) {
            const t = i / (leaves + 1);
            const lx = 180 + (topX - 180) * t, ly = BASE - stemH * t;
            const side = i % 2 ? 1 : -1;
            s += '<ellipse cx="' + (lx + side * 16).toFixed(1) + '" cy="' + (ly - 4).toFixed(1) + '" rx="15" ry="7" fill="' + (glow ? '#4ADE80' : '#22C55E') + '" stroke="#15803D" stroke-width="1.1" transform="rotate(' + (side * -16) + ' ' + (lx + side * 16).toFixed(1) + ' ' + (ly - 4).toFixed(1) + ')"/>';
          }
        }
        if (glow) {
          s += '<circle cx="' + (topX + 2).toFixed(1) + '" cy="' + (topY - 18).toFixed(1) + '" r="3" fill="#FDE68A" stroke="#C9A227" stroke-width="1"/>';
          s += '<circle cx="' + (topX - 8).toFixed(1) + '" cy="' + (topY - 26).toFixed(1) + '" r="2.4" fill="#FDE68A" stroke="#C9A227" stroke-width="1"/>';
          s += '<circle cx="' + (topX + 12).toFixed(1) + '" cy="' + (topY - 28).toFixed(1) + '" r="2" fill="#FDE68A" stroke="#C9A227" stroke-width="1"/>';
        }
        return s;
      }

      function lampAt(x, on) {
        let s = '<rect x="' + (x - 14) + '" y="150" width="28" height="10" rx="3" fill="#4B5563"/>';
        s += '<path d="M' + (x - 9) + ' 160 q9 16 18 0 z" fill="' + (on ? '#FDE68A' : '#E5E7EB') + '" stroke="#8A6A38" stroke-width="1.2"/>';
        s += '<rect x="' + (x - 3) + '" y="134" width="6" height="16" rx="2" fill="#8A6A38"/>';
        if (on) for (let i = 0; i < 5; i++) {
          const a = (-50 + i * 25) * Math.PI / 180;
          s += '<path d="M' + (x + Math.sin(a) * 16).toFixed(1) + ' ' + (178 + Math.cos(a) * 16).toFixed(1) + ' l' + (Math.sin(a) * 10).toFixed(1) + ' ' + (Math.cos(a) * 10).toFixed(1) + '" stroke="#EAB308" stroke-width="1.6" stroke-linecap="round"/>';
        }
        return s;
      }

      function key(x, y, w, label, k, on) {
        return '<g class="ak-tap" data-key="' + k + '" role="button" tabindex="0" aria-label="' + esc(api.t(label)) + '">'
          + '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="26" rx="6" fill="' + (on ? '#E4F3EA' : '#EADFC4') + '" stroke="' + (on ? '#0F766E' : '#B08A4F') + '" stroke-width="1.4"/>'
          + '<text x="' + (x + w / 2) + '" y="' + (y + 17) + '" font-size="11" font-weight="700" text-anchor="middle" fill="#3B3325">' + esc(api.t(label)) + '</text></g>';
      }

      function render() {
        let scene = '', band = '', keys = '';
        if (mode === 'stages') {
          const s = Math.min(day, stages.length - 1);
          scene = plant({ stemH: [0, 40, 92, 138, 176][s], rootLen: [0, 26, 40, 52, 60][s], leaves: [0, 0, 2, 4, 4][s], bend: 0, glow: s >= 2 });
          band = api.t(stages[s].label);
          keys = key(20, 372, 150, { en: 'next day', hi: 'अगला दिन' }, 'next', day < stages.length - 1);
        } else if (mode === 'light') {
          const dx = lamp === 'left' ? -46 : 46;
          scene = plant({ stemH: 96, rootLen: 40, leaves: 4, bend: dx, glow: true }) + lampAt(lamp === 'left' ? 60 : 300, true);
          band = lamp === 'left'
            ? { en: 'The light comes from the left, so the shoot leans left.', hi: 'रोशनी बाईं तरफ़ से आ रही है, इसलिए अंकुर बाईं तरफ़ झुक गया।' }
            : { en: 'The light comes from the right, so the shoot leans right.', hi: 'रोशनी दाईं तरफ़ से आ रही है, इसलिए अंकुर दाईं तरफ़ झुक गया।' };
          keys = key(14, 372, 160, { en: 'lamp on the left', hi: 'लैंप बाईं तरफ़' }, 'lamp:left', lamp === 'left') + key(186, 372, 160, { en: 'lamp on the right', hi: 'लैंप दाईं तरफ़' }, 'lamp:right', lamp === 'right');
        } else {
          const food = light >= 2 && water >= 2;
          const m = Math.min(light, water);
          scene = plant({ stemH: food ? 40 + 16 * m : 40, rootLen: 20 + 6 * m, leaves: food ? 2 + m : 2, bend: 0, glow: food }) + lampAt(60, light > 0);
          band = food
            ? { en: 'Light ' + light + ' and water ' + water + ': the leaf is making food.', hi: 'रोशनी ' + light + ' और पानी ' + water + ': पत्ती खाना बना रही है।' }
            : { en: 'Light ' + light + ' and water ' + water + ': not enough for food yet.', hi: 'रोशनी ' + light + ' और पानी ' + water + ': खाना बनाने के लिए अभी कम है।' };
          const bx = 12;
          keys = '<text x="' + (bx + 8) + '" y="372" font-size="11" font-weight="700" fill="#3B3325">' + T({ en: 'light', hi: 'रोशनी' }) + ' ' + light + '</text>'
            + '<text x="' + (bx + 116) + '" y="372" font-size="11" font-weight="700" fill="#3B3325">' + T({ en: 'water', hi: 'पानी' }) + ' ' + water + '</text>'
            + key(bx, 376, 74, { en: 'less light', hi: 'कम रोशनी' }, 'light:down', false)
            + key(bx + 80, 376, 80, { en: 'more light', hi: 'ज़्यादा रोशनी' }, 'light:up', false)
            + key(bx + 168, 376, 74, { en: 'less water', hi: 'कम पानी' }, 'water:down', false)
            + key(bx + 248, 376, 80, { en: 'more water', hi: 'ज़्यादा पानी' }, 'water:up', false);
        }
        const bandText = typeof band === 'string' ? band : api.t(band);
        const bandLines = [];
        const words = String(bandText).split(' ');
        let line = '';
        words.forEach((w) => { const nx = line ? line + ' ' + w : w; if (nx.length * 11 * 0.62 > 322 && line) { bandLines.push(line); line = w; } else line = nx; });
        if (line) bandLines.push(line);
        root.innerHTML = '<div class="ak-wrap"><svg class="ak-stage" viewBox="0 0 370 ' + H + '" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">'
          + '<rect width="370" height="' + H + '" fill="#F1F6F3"/>'
          + '<rect x="0" y="0" width="370" height="26" fill="#DCEBE1"/>'
          + '<g transform="translate(5,0)">'
          + '<text x="12" y="18" font-size="12" font-weight="700" fill="#0B4A3F">' + T(mode === 'stages' ? { en: 'day ' + (day + 1) + ' of ' + stages.length, hi: 'दिन ' + (day + 1) + ' / ' + stages.length } : mode === 'light' ? { en: 'the lamp can move', hi: 'लैंप घूम सकता है' } : { en: 'light and water', hi: 'रोशनी और पानी' }) + '</text>'
          + '<g class="ak-tap" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से' })) + '">'
          + '<rect x="288" y="2" width="66" height="22" rx="7" fill="#FFFDF9" stroke="#B7CFC2" stroke-width="1.2"/>'
          + '<text x="321" y="17" font-size="12" font-weight="700" text-anchor="middle" fill="#0B4A3F">' + T({ en: 'again', hi: 'फिर से' }) + '</text></g>'
          + scene
          + '<rect x="8" y="316" width="344" height="' + (bandLines.length > 1 ? 44 : 28) + '" rx="6" fill="#FFFDF9" stroke="#B7CFC2" stroke-width="1.2"/>'
          + bandLines.map((ln, i) => '<text x="180" y="' + (334 + i * 15) + '" font-size="11.5" font-weight="700" text-anchor="middle" fill="#1F4A3D">' + esc(ln) + '</text>').join('')
          + keys
          + '</g></svg></div>';
      }

      function tap(key) {
        if (mode === 'stages') {
          if (key === 'next' && day < stages.length - 1) { day++; render(); api.emit('day:' + day); api.record(api.t({ en: 'Next day of the plant', hi: 'पौधे का अगला दिन' })); }
          return;
        }
        if (mode === 'light') {
          const side = key === 'lamp:left' ? 'left' : 'right';
          if (lamp === side) return;
          lamp = side; render(); api.emit('bent:' + side); api.record(api.t({ en: 'Moved the lamp', hi: 'लैंप हटाया' }));
          return;
        }
        if (key === 'light:up' && light < 3) light++;
        else if (key === 'light:down' && light > 0) light--;
        else if (key === 'water:up' && water < 3) water++;
        else if (key === 'water:down' && water > 0) water--;
        else return;
        render();
        api.emit(key);
        api.record(api.t({ en: 'Changed light or water', hi: 'रोशनी या पानी बदला' }));
        if (light >= 2 && water >= 2) api.emit('food:made'); else api.emit('food:none');
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reset') { day = 0; lamp = c.lamp === 'right' ? 'right' : 'left'; light = Number.isInteger(c.light) ? c.light : 1; water = Number.isInteger(c.water) ? c.water : 1; render(); api.emit('reset'); return; }
        tap(key);
      });
      root.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const b = e.target.closest && e.target.closest('[data-key]');
        if (!b) return;
        e.preventDefault();
        b.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });

      render();
      return { destroy() {}, state() { return { day, lamp, light, water }; } };
    },
  });
})();
