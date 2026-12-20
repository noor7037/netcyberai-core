// NetCyberAI Labs: a river's course on a slope, drawn as one tall scene. The hills stand at the top with snow on them,
// the river winds down through a rocky bed and a flat plain, and it opens into the sea at the bottom. The child taps the
// stages from the top, the water runs to each in turn, and tapping uphill of the water does nothing because water does
// not climb: the slope itself is the rule. Every control is a drawn plaque inside the scene.
// Config: { stages: [{ id, label, detail }] in order, source first (3-5) }
(function () {
  const { esc } = window.NCA_LIB;
  const INK = '#1C1B1A', TEAL = '#0F766E', SKY = '#0369A1', SAFFRON = '#E8702A', PLUM = '#6D28D9', BROWN = '#8a6a4a';
  const W = 370, H = 385;
  const SY = 0.70; // the art is drawn in a 430-tall frame and fitted to the 385-tall box

  // Where each stage sits, top to bottom, on the 370x430 scene. The river threads through these points.
  const PTS = [
    { x: 78, y: 96 },
    { x: 158, y: 176 },
    { x: 196, y: 268 },
    { x: 268, y: 352 },
    { x: 300, y: 392 },
  ];

  // where the stage boards hang. They are deliberately NOT in river order, so the next stage cannot be found by
  // reading down the page: the child has to know which stretch of a river comes next.
  const SLOTS = [
    { x: 10, y: 300 },
    { x: 250, y: 92 },
    { x: 10, y: 150 },
    { x: 250, y: 246 },
    { x: 10, y: 58 },
  ];

  NCA_T.register({
    id: 'rivercourse',
    meta: {
      colour: "#0369A1",
      tier: "mid",
      name: { en: "River course", hi: "नदी का रास्ता" },
      about: { en: "Tap the stages of a river from the hills down to the sea; the water runs to each in turn and cannot run uphill.", hi: "नदी के स्टेज पहाड़ों से समुद्र तक छुओ; पानी एक-एक करके पहुँचता है और ऊपर नहीं चढ़ सकता।" },
      subjects: "evs 4-5 (rivers, landforms), geography 6-8",
      config: "{ stages: [{ id, label: {en,hi}, detail: {en,hi} }] in order, source first (3-5) }",
      targets: ["stage:<id>", "reset"],
      events: ["reached:<id>", "blocked-uphill", "complete", "reset"],
      notes: "The river is traced backwards, from the delta at the sea up to the source. The stage boards hang out of river order, so the next stage has to be known, not read off the page. Only the stage immediately upstream of the one you are on accepts the tap. The scene is drawn at the measured stage box with brass plaques for the stages and a wooden plaque for start again.",
    },
    css: `
.rc-hit { cursor: pointer; }
.rc-hit:focus-visible { outline: none; }
.rc-hit:focus-visible .rc-plate { stroke: #02CFF9; stroke-width: 4; }
.rc-plate { transition: fill .2s, stroke .2s; }
@media (prefers-reduced-motion: reduce) { .rc-plate { transition: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const st = c.stages;
      if (!Array.isArray(st) || st.length < 3 || st.length > 5) e.push('stages must list 3 to 5 stages');
      else {
        const ids = new Set();
        st.forEach((s, i) => {
          if (!s || typeof s.id !== 'string' || !/^[a-z0-9-]+$/.test(s.id)) e.push('stage ' + (i + 1) + ' needs a short id');
          else if (ids.has(s.id)) e.push('stage id ' + s.id + ' is used twice'); else ids.add(s.id);
          if (!s || !s.label || !s.label.en || !s.label.hi) e.push('stage ' + (i + 1) + ' needs a label in both languages');
          if (!s || !s.detail || !s.detail.en || !s.detail.hi) e.push('stage ' + (i + 1) + ' needs a detail line in both languages');
        });
      }
      return e;
    },

    keys(config) {
      const st = (config || {}).stages || [];
      return { targets: [...st.map((s) => 'stage:' + s.id), 'reset'],
        events: [...st.map((s) => 'reached:' + s.id), 'blocked-uphill', 'complete', 'reset'] };
    },

    demo: { stages: [
      { id: 'source', label: { en: 'the source', hi: 'उद्गम' }, detail: { en: 'Snow and rain high in the hills start the river.', hi: 'पहाड़ों की बर्फ़ और बारिश से नदी शुरू होती है।' } },
      { id: 'rocks', label: { en: 'the rocky bed', hi: 'पथरीला तल' }, detail: { en: 'It runs fast and cuts through rock.', hi: 'वह तेज़ बहती है और पत्थर काटती है।' } },
      { id: 'plain', label: { en: 'the plain', hi: 'मैदान' }, detail: { en: 'It slows down and bends in wide loops.', hi: 'वह धीमी होकर चौड़े मोड़ लेती है।' } },
      { id: 'sea', label: { en: 'the sea', hi: 'समुद्र' }, detail: { en: 'It spreads into a delta and meets the sea.', hi: 'वह डेल्टा बनाकर समुद्र से मिलती है।' } }] },

    mount(root, config, api) {
      const c = config || {};
      const stages = (c.stages || []).slice(0, 5);
      const pts = PTS.slice(0, stages.length);
      let at = stages.length;

      const riverD = () => 'M' + pts.map((p, i) => (i ? 'Q' + (p.x - 34) + ' ' + (p.y - 26) + ' ' + p.x + ' ' + p.y : p.x + ' ' + p.y)).join(' ');

      function scene() {
        let s = '<defs>';
        s += '<linearGradient id="rcSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E8F4FD"/><stop offset="1" stop-color="#FFFDF9"/></linearGradient>';
        s += '<linearGradient id="rcSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FB6DD"/><stop offset="1" stop-color="#3D7EAB"/></linearGradient>';
        s += '<linearGradient id="rcHill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9B48A"/><stop offset="1" stop-color="#E7DCC6"/></linearGradient>';
        s += '<linearGradient id="rcBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6DFA4"/><stop offset=".45" stop-color="#DFBE6E"/><stop offset="1" stop-color="#B98F3F"/></linearGradient>';
        s += '<linearGradient id="rcWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCA968"/><stop offset="1" stop-color="#B0743A"/></linearGradient>';
        s += '</defs>';
        s += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#rcSky)"/>';
        s += '<g transform="scale(1,' + SY + ')">';
        // the slope: hills at the top left, land falling to the sea
        s += '<path d="M0 132 L84 44 L150 132 L230 214 L370 344 L370 430 L0 430 Z" fill="url(#rcHill)"/>';
        // the sea, filling the bottom right corner over the land
        s += '<path d="M40 430 Q190 372 370 322 L370 430 Z" fill="url(#rcSea)"/>';
        s += '<path d="M40 430 Q190 372 370 322" fill="none" stroke="#FFFFFF" stroke-width="3" opacity=".9"/>';
        // snow on the peaks
        s += '<path d="M84 44 L104 74 L94 72 L86 80 L76 72 L64 74 Z" fill="#FFFFFF"/>';
        // the plain: flat bands, wider apart than the hill lines
        // the river: bed first, then water, then the reached part in bright water
        s += '<path d="' + riverD() + '" fill="none" stroke="#B9A98A" stroke-width="26" stroke-linecap="round" opacity=".55"/>';
        s += '<path d="' + riverD() + '" fill="none" stroke="#CFE3F5" stroke-width="18" stroke-linecap="round"/>';
        if (at < stages.length) {
          const doneD = 'M' + pts.slice(at).map((p, i) => (i ? 'Q' + (p.x - 34) + ' ' + (p.y - 26) + ' ' + p.x + ' ' + p.y : p.x + ' ' + p.y)).join(' ');
          s += '<path d="' + doneD + '" fill="none" stroke="' + SKY + '" stroke-width="10" stroke-linecap="round" opacity=".85"/>';
        }
        // rocks in the rocky bed
        [[128, 148], [150, 160], [172, 186], [186, 200]].forEach((r) => { s += '<ellipse cx="' + r[0] + '" cy="' + r[1] + '" rx="7" ry="5" fill="#9AA5B1" stroke="#5c6672" stroke-width="1.4"/>'; });
        // the plain: a patchwork of flat fields beside the river, each one a real plot with furrows
        [[10, 306, 64, 302, 64, 336, 10, 340, '#9CC46F'],
         [70, 300, 124, 296, 124, 330, 70, 334, '#8FBF6A'],
         [10, 346, 64, 342, 64, 376, 10, 380, '#A8CE84'],
         [70, 340, 124, 336, 124, 370, 70, 374, '#7FB05E']].forEach((f) => {
          s += '<path d="M' + f[0] + ' ' + f[1] + ' L' + f[2] + ' ' + f[3] + ' L' + f[4] + ' ' + f[5] + ' L' + f[6] + ' ' + f[7] + ' Z" fill="' + f[8] + '" stroke="#5E8C43" stroke-width="1.6"/>';
          for (let k = 1; k < 4; k++) {
            const t = k / 4;
            s += '<path d="M' + (f[0] + (f[6] - f[0]) * t) + ' ' + (f[1] + (f[7] - f[1]) * t) + ' L' + (f[2] + (f[4] - f[2]) * t) + ' ' + (f[3] + (f[5] - f[3]) * t) + '" stroke="#6F9E4E" stroke-width="1" opacity=".7"/>';
          }
        });
        // sea waves
        for (let i = 0; i < 3; i++) s += '<path d="M' + (196 + i * 46) + ' ' + (398 + i * 10) + ' q14 -8 28 0 q14 8 28 0" fill="none" stroke="#FFFFFF" stroke-width="2.4" opacity=".8"/>';

        // the water drop, sitting where the water has reached
        if (at < stages.length) s += '<circle cx="' + pts[at].x + '" cy="' + pts[at].y + '" r="7" fill="' + SAFFRON + '" stroke="#FFFFFF" stroke-width="2.2"/>';

        // the drawn start-again plaque, top right
        s += '<g class="rc-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="rc-plate" x="288" y="10" width="72" height="28" rx="5" fill="url(#rcWood)" stroke="#7A4A1E" stroke-width="2"/>';
        s += '<path d="M290 15 h68 M290 22 h68 M290 29 h68" stroke="#8A5A2A" stroke-width="1" opacity=".45"/>';
        s += '<path d="M291 12.5 H357" stroke="#F0C795" stroke-width="1.4" opacity=".8"/>';
        s += '<text x="324" y="29" text-anchor="middle" font-size="12" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text>';
        s += '</g>';
        s += '</g>';


        // the stage boards sit in a neutral bank under the picture, clear of the land, so the only way to
        // order them is to read the river itself
        const bankY = 301;
        s += '<rect x="0" y="' + bankY + '" width="' + W + '" height="' + (H - bankY) + '" fill="#8A5A2A"/>';
        s += '<path d="M0 ' + bankY + ' h' + W + '" stroke="#4E2E10" stroke-width="3"/>';
        s += '<path d="M0 ' + (bankY + 4) + ' h' + W + '" stroke="#A9743E" stroke-width="1.2" opacity=".5"/>';
        const wOf = (st) => Math.max(74, Math.min(118, 20 + api.t(st.label).length * 6.8));
        const perRow = stages.length <= 3 ? [stages.length] : [Math.ceil(stages.length / 2), Math.floor(stages.length / 2)];
        let kk = 0;
        perRow.forEach((cnt, ri) => {
          const row = [];
          for (let j = 0; j < cnt; j++) row.push(kk++);
          const ws = row.map((i) => wOf(stages[i]));
          const total = ws.reduce((x, y) => x + y, 0) + (row.length - 1) * 9;
          let bx = (W - total) / 2;
          const py = bankY + 9 + ri * 38;
          row.forEach((i, j) => {
            const st = stages[i], pw = ws[j], ph = 30;
            const done = i >= at, next = i === at - 1;
            s += '<g class="rc-hit" data-key="stage:' + esc(st.id) + '" role="button" tabindex="0" aria-label="' + esc(api.t(st.label)) + '">';
            s += '<rect class="rc-plate" x="' + bx + '" y="' + py + '" width="' + pw + '" height="' + ph + '" rx="5" fill="url(#rcBrass)" stroke="' + (next ? '#7A5A18' : '#8A6B2A') + '" stroke-width="' + (next ? 3 : 2) + '"/>';
            s += '<path d="M' + (bx + 3) + ' ' + (py + 2.5) + ' H' + (bx + pw - 3) + '" stroke="#FFF6D8" stroke-width="1.6" opacity=".85"/>';
            s += '<path d="M' + (bx + 3) + ' ' + (py + ph - 2.5) + ' H' + (bx + pw - 3) + '" stroke="#8A6B2A" stroke-width="1.4" opacity=".75"/>';
            s += '<text x="' + (bx + pw / 2) + '" y="' + (py + 20) + '" text-anchor="middle" font-size="11.5" font-weight="800" fill="#3E2C10">' + esc(api.t(st.label)) + '</text>';
            if (done) s += '<path d="M' + (bx + pw - 13) + ' ' + (py + 15) + ' l3.5 3.5 l6 -7" stroke="#3E2C10" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
            s += '</g>';
            bx += pw + 9;
          });
        });

        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A river running from snowy hills down to the sea', hi: 'बर्फ़ीले पहाड़ों से समुद्र तक बहती नदी' })) + '">' + s + '</svg>';
      }
      function draw() {
        root.innerHTML = '<div class="rc-wrap" style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>';
      }
      function tap(i) {
        if (i === at - 1) {
          at = i;
          draw();
          api.emit('reached:' + stages[i].id);
          api.record(api.t({ en: 'Traced back to ' + stages[i].label.en + ': ' + stages[i].detail.en, hi: stages[i].label.hi + ' तक पीछे: ' + stages[i].detail.hi }));
          if (at === 0) { api.emit('complete'); api.celebrate(); }
        } else if (i < at - 1) {
          api.emit('blocked-uphill');
          api.nudge({ en: 'Take the stage just above the one you are on. The water came from the next stage upstream.', hi: 'जहाँ हो उसके ठीक ऊपर वाला स्टेज लो। पानी ऊपर वाले स्टेज से आया है।' });
        } else {
          api.record(api.t({ en: stages[i].label.en + ': ' + stages[i].detail.en, hi: stages[i].label.hi + ': ' + stages[i].detail.hi }));
        }
      }
      draw();
      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { at = stages.length; draw(); api.emit('reset'); return; }
        if (k.indexOf('stage:') !== 0) return;
        const id = k.slice(6);
        if (!api.allowed('stage:' + id)) { api.nudge('stage:' + id); return; }
        tap(stages.findIndex((s) => s.id === id));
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
