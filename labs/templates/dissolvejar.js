// NetCyberAI Labs: a glass jar of river water and a tray of real things to drop in. Salt, sugar and soap vanish into
// the water; sand, plastic and oil do not. Tap a thing and watch: a thing that dissolves breaks into specks that spread
// and fade, a thing that does not stays whole and floats on the top or sinks to the bottom. Every control is drawn.
// Config: { items: [{ id, label, dissolves: boolean }] (4-6) }
(function () {
  const { esc } = window.NCA_LIB;
  const SKY = '#0369A1', PLUM = '#6D28D9', SAFFRON = '#E8702A', TEAL = '#0F766E', INK = '#1C1B1A';
  const W = 370, H = 385;
  const JX = 108, JY = 104, JW = 154, JH = 168;      // the jar
  const WATER_Y = JY + 34, BOTTOM_Y = JY + JH - 8;

  NCA_T.register({
    id: 'dissolvejar',
    meta: {
      colour: "#0369A1",
      tier: "easy",
      name: { en: "Does it dissolve?", hi: "क्या यह घुलता है?" },
      about: { en: "Drop salt, sugar, sand, plastic and oil into a jar of river water and watch which ones vanish into the water.", hi: "नमक, चीनी, रेत, प्लास्टिक और तेल पानी के जार में डालो और देखो कौन पानी में मिल जाता है।" },
      subjects: "evs 5 (water, dissolving, pollution), science 6 (materials)",
      config: "{ items: [{ id, label, dissolves: boolean }] (4-6) }",
      targets: ["item:<id>", "reset"],
      events: ["dropped:<id>", "dissolved:<id>", "floats:<id>", "all-tested", "reset"],
      notes: "A thing that dissolves breaks into specks that spread through the water; a thing that does not stays whole and floats or sinks. Each thing is drawn as itself in the tray, on the bank of the river the jar came from.",
    },
    css: `
.dj-hit { cursor: pointer; }
.dj-hit:focus-visible .dj-plate { stroke: #02CFF9; stroke-width: 4; }
.dj-specks { animation: dj-spread 2.6s ease-out infinite; transform-box: fill-box; transform-origin: center; }
@keyframes dj-spread { 0% { opacity: .95; transform: scale(.6); } 70% { opacity: .5; } 100% { opacity: .15; transform: scale(1.25); } }
.dj-float { animation: dj-bob 3s ease-in-out infinite; }
@keyframes dj-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
@media (prefers-reduced-motion: reduce) { .dj-specks, .dj-float { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const it = c.items;
      if (!Array.isArray(it) || it.length < 4 || it.length > 6) e.push('items must list 4 to 6 things');
      else {
        const ids = new Set();
        it.forEach((x, i) => {
          if (!x || typeof x.id !== 'string' || !/^[a-z0-9-]+$/.test(x.id)) e.push('item ' + (i + 1) + ' needs a short id');
          else if (ids.has(x.id)) e.push('item id ' + x.id + ' is used twice'); else ids.add(x.id);
          if (!x || !x.label || !x.label.en || !x.label.hi) e.push('item ' + (i + 1) + ' needs a label in both languages');
          if (!x || typeof x.dissolves !== 'boolean') e.push('item ' + (i + 1) + ' needs dissolves true or false');
        });
      }
      return e;
    },

    keys(config) {
      const it = (config || {}).items || [];
      return { targets: [...it.map((x) => 'item:' + x.id), 'reset'],
        events: [...it.map((x) => 'dropped:' + x.id), ...it.map((x) => 'dissolved:' + x.id), ...it.map((x) => 'floats:' + x.id), 'all-tested', 'reset'] };
    },

    demo: { items: [
      { id: 'salt', label: { en: 'salt', hi: 'नमक' }, dissolves: true },
      { id: 'sugar', label: { en: 'sugar', hi: 'चीनी' }, dissolves: true },
      { id: 'sand', label: { en: 'sand', hi: 'रेत' }, dissolves: false },
      { id: 'plastic', label: { en: 'plastic', hi: 'प्लास्टिक' }, dissolves: false }] },

    mount(root, config, api) {
      const c = config || {};
      const items = (c.items || []).slice(0, 6);
      const done = {};
      const slotX = (i, n) => Math.round(40 + i * ((W - 80) / Math.max(1, n - 1)));

      function thing(it, x, y, k) {
        // each thing drawn as itself, at the size a hand would hold it
        if (it.id === 'salt' || it.id === 'sugar') {
          if (it.id === 'sugar') {
            return '<g transform="translate(' + x + ',' + y + ') scale(' + k + ')"><rect x="-13" y="-13" width="12" height="12" rx="1.5" fill="#FBF7EF" stroke="#C9BFAE" stroke-width="1.4"/><rect x="0" y="-13" width="12" height="12" rx="1.5" fill="#FFFDF8" stroke="#C9BFAE" stroke-width="1.4"/><rect x="-7" y="-1" width="12" height="12" rx="1.5" fill="#F6F1E6" stroke="#C9BFAE" stroke-width="1.4"/></g>';
          }
          return '<g transform="translate(' + x + ',' + y + ') scale(' + k + ')"><path d="M-14 4 q14 -16 28 0 z" fill="#FFFFFF" stroke="#CFC8B8" stroke-width="1.4"/><circle cx="-4" cy="0" r="1.6" fill="#E6E0D2"/><circle cx="5" cy="2" r="1.4" fill="#E6E0D2"/><circle cx="1" cy="-3" r="1.2" fill="#E6E0D2"/></g>';
        }
        if (it.id === 'sand') {
          return '<g transform="translate(' + x + ',' + y + ') scale(' + k + ')"><path d="M-15 6 q15 -18 30 0 z" fill="#D8B778" stroke="#A98A4E" stroke-width="1.4"/><circle cx="-5" cy="2" r="1.3" fill="#B9975B"/><circle cx="4" cy="0" r="1.2" fill="#B9975B"/><circle cx="9" cy="4" r="1.1" fill="#B9975B"/></g>';
        }
        if (it.id === 'plastic') {
          return '<g transform="translate(' + x + ',' + y + ') scale(' + k + ')"><ellipse cx="0" cy="0" rx="14" ry="7" fill="#3B82C4" stroke="#1E5C93" stroke-width="1.6"/><path d="M-12 -2 h24" stroke="#7FB6DD" stroke-width="2"/><circle cx="0" cy="-1" r="4" fill="#2C6BA5"/></g>';
        }
        if (it.id === 'oil') {
          return '<g transform="translate(' + x + ',' + y + ') scale(' + k + ')"><path d="M0 -12 q10 10 0 18 q-10 -8 0 -18" fill="#D9A441" stroke="#A97A22" stroke-width="1.4"/></g>';
        }
        return '<g transform="translate(' + x + ',' + y + ') scale(' + k + ')"><circle r="12" fill="#E8E2D6" stroke="#A99F8C" stroke-width="1.6"/></g>';
      }

      function scene() {
        let s = '<defs>';
        s += '<linearGradient id="djSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EAF3FA"/><stop offset="1" stop-color="#FFFDF9"/></linearGradient>';
        s += '<linearGradient id="djWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFE0F5"/><stop offset="1" stop-color="#8FC3E6"/></linearGradient>';
        s += '<linearGradient id="djBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6DFA4"/><stop offset=".45" stop-color="#DFBE6E"/><stop offset="1" stop-color="#B98F3F"/></linearGradient>';
        s += '<linearGradient id="djWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCA968"/><stop offset="1" stop-color="#B0743A"/></linearGradient>';
        s += '</defs>';
        s += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#djSky)"/>';
        // the river the jar came from: far bank, open water, reeds, and the grassy bank the jar stands on
        s += '<path d="M0 62 L370 62 L370 78 L0 78 Z" fill="#8fbf6a"/>';
        s += '<path d="M0 78 L370 78 L370 158 L0 158 Z" fill="#9CC8EA"/>';
        for (let i = 0; i < 3; i++) s += '<path d="M' + (30 + i * 120) + ' ' + (108 + (i % 2) * 14) + ' q16 -8 32 0 q16 8 32 0" fill="none" stroke="#FFFFFF" stroke-width="2.2" opacity=".7"/>';
        [[14, 78], [352, 78], [30, 86]].forEach((rd) => {
          s += '<path d="M' + rd[0] + ' ' + rd[1] + ' q-5 -22 -2 -34 M' + rd[0] + ' ' + rd[1] + ' q4 -20 9 -28 M' + rd[0] + ' ' + rd[1] + ' q-9 -16 -13 -22" stroke="#4f8f3f" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
        });
        s += '<path d="M0 158 Q185 144 370 158 L370 ' + H + ' L0 ' + H + ' Z" fill="#DCE9C8"/>';
        for (let i = 0; i < 8; i++) {
          const gx = 16 + i * 46, gy = 344 + (i % 3) * 12;
          s += '<path d="M' + gx + ' ' + gy + ' q-4 -11 -8 -14 M' + gx + ' ' + gy + ' q1 -12 3 -16 M' + gx + ' ' + gy + ' q6 -10 10 -12" stroke="#7fae5a" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
        }
        s += '<path d="M0 318 h' + W + '" stroke="#B9A98A" stroke-width="2.4" stroke-dasharray="10 8" opacity=".7"/>';
        // the jar: glass wall, rim, water, a shine down one side
        s += '<ellipse cx="' + (JX + JW / 2) + '" cy="' + (JY + JH + 6) + '" rx="' + (JW / 2 + 6) + '" ry="9" fill="#8FA07A" opacity=".35"/>';
        s += '<rect x="' + JX + '" y="' + JY + '" width="' + JW + '" height="' + JH + '" rx="16" fill="#FFFFFF" fill-opacity=".82" stroke="#5F7C8C" stroke-width="3.2"/>';
        s += '<rect x="' + (JX + 4) + '" y="' + WATER_Y + '" width="' + (JW - 8) + '" height="' + (BOTTOM_Y - WATER_Y) + '" rx="12" fill="url(#djWater)" opacity=".96"/>';
        s += '<path d="M' + (JX + 6) + ' ' + WATER_Y + ' q' + (JW / 2) + ' -7 ' + (JW - 12) + ' 0" fill="none" stroke="#E7F6FF" stroke-width="3"/>';
        s += '<rect x="' + (JX - 6) + '" y="' + (JY - 8) + '" width="' + (JW + 12) + '" height="12" rx="6" fill="#DDE8F0" stroke="#9FB6C6" stroke-width="2"/>';
        s += '<path d="M' + (JX + 16) + ' ' + (JY + 14) + ' v' + (JH - 34) + '" stroke="#FFFFFF" stroke-width="6" opacity=".5" stroke-linecap="round"/>';
        // what has been dropped in, and what it did
        items.forEach((it) => {
          const st = done[it.id];
          if (!st) return;
          if (st === 'dissolved') {
            let specks = '';
            for (let i = 0; i < 16; i++) {
              const sx = JX + 26 + ((i * 37) % (JW - 52)), sy = WATER_Y + 22 + ((i * 53) % (BOTTOM_Y - WATER_Y - 40));
              specks += '<circle cx="' + sx + '" cy="' + sy + '" r="' + (1.6 + (i % 3) * 0.7).toFixed(1) + '" fill="#FFFFFF" opacity=".75"/>';
            }
            s += '<g class="dj-specks">' + specks + '</g>';
          } else {
            const up = it.id === 'oil' || it.id === 'plastic';
            s += '<g class="dj-float">' + thing(it, JX + JW / 2, up ? WATER_Y + 12 : BOTTOM_Y - 8, 0.85) + '</g>';
          }
        });
        // the tray of things, each one drawn as itself with a wooden name card
        items.forEach((it, i) => {
          const x = slotX(i, items.length), y = 314;
          const st = done[it.id];
          s += '<g class="dj-hit" data-key="item:' + esc(it.id) + '" role="button" tabindex="0" aria-label="' + esc(api.t(it.label)) + '">';
          // the thing rests on the grass with only its wooden name plate under it; a used one gets a brass edge and a tick
          s += thing(it, x, y - 4, 1);
          s += '<rect class="dj-plate" x="' + (x - 31) + '" y="' + (y + (st ? 28 : 30)) + '" width="62" height="18" rx="3" fill="url(#djWood)" stroke="' + (st ? '#8A6B2A' : '#7A4A1E') + '" stroke-width="' + (st ? 2.6 : 1.8) + '"/>';
          s += '<path d="M' + (x - 28) + ' ' + (y + (st ? 33 : 35)) + ' h56" stroke="#8A5A2A" stroke-width="1" opacity=".45"/>';
          s += '<path d="M' + (x - 29) + ' ' + (y + (st ? 30.5 : 32.5)) + ' H' + (x + 29) + '" stroke="#F0C795" stroke-width="1.2" opacity=".8"/>';
          s += '<text x="' + x + '" y="' + (y + (st ? 41 : 43)) + '" text-anchor="middle" font-size="10.5" font-weight="800" fill="#3B2410">' + esc(api.t(it.label)) + '</text>';
          if (st) s += '<path d="M' + (x + 18) + ' ' + (y + (st ? 37 : 39)) + ' l3 3 l5 -6" stroke="#1d5c14" stroke-width="2" fill="none" stroke-linecap="round"/>';
          s += '</g>';
        });
        // the drawn start-again plaque
        s += '<g class="dj-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="dj-plate" x="292" y="10" width="66" height="26" rx="4" fill="url(#djWood)" stroke="#7A4A1E" stroke-width="2"/>';
        s += '<path d="M294 15 h62 M294 21 h62 M294 27 h62" stroke="#8A5A2A" stroke-width="1" opacity=".45"/>';
        s += '<text x="325" y="28" text-anchor="middle" font-size="11.5" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text>';
        s += '</g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A glass jar of water with salt, sugar, sand, plastic and oil to drop in', hi: 'पानी का काँच का जार, और उसमें डालने के लिए नमक, चीनी, रेत, प्लास्टिक और तेल' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div class="dj-wrap" style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      function drop(id) {
        const it = items.find((x) => x.id === id);
        if (!it) return;
        done[id] = it.dissolves ? 'dissolved' : (it.id === 'oil' || it.id === 'plastic' ? 'floats' : 'sinks');
        draw();
        api.emit('dropped:' + id);
        if (it.dissolves) { api.emit('dissolved:' + id); api.record(api.t({ en: it.label.en + ' disappears into the water: it dissolves.', hi: it.label.hi + ' पानी में मिल जाता है: वह घुल जाता है।' })); }
        else { api.emit('floats:' + id); api.record(api.t({ en: it.label.en + ' stays whole in the water: it does not dissolve.', hi: it.label.hi + ' पानी में पूरा रहता है: वह नहीं घुलता।' })); }
        if (Object.keys(done).length === items.length) { api.emit('all-tested'); api.celebrate(); }
      }
      draw();
      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { Object.keys(done).forEach((x) => delete done[x]); api.emit('reset'); draw(); return; }
        if (k.indexOf('item:') !== 0) return;
        const id = k.slice(5);
        if (!api.allowed('item:' + id)) { api.nudge('item:' + id); return; }
        drop(id);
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
