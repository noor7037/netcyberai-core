// NetCyberAI Labs: a real beaker of water on a stove, and the same water seen three ways. Heat it and the block turns
// to water and then to vapour that climbs the glass; cool it and the vapour turns back to drops and the water freezes.
// The particles are drawn inside the beaker, packed tight, loose, or spread, so the child sees what "state" means.
// Every control is drawn in the scene: a brass flame lever for heat, a brass snow plate for cold, a wooden start again.
// Config: { start: 'solid'|'liquid'|'gas' }
(function () {
  const { esc } = window.NCA_LIB;
  const SKY = '#0369A1', PLUM = '#6D28D9', TEAL = '#0F766E', INK = '#1C1B1A';
  const W = 370, H = 385;
  const BX = 108, BY = 76, BW = 154, BH = 214;     // the beaker
  const FLOOR = BY + BH;
  const STATES = ['solid', 'liquid', 'gas'];

  NCA_T.register({
    id: 'threestates',
    meta: {
      colour: "#0369A1",
      tier: "mid",
      name: { en: "Three states on a stove", hi: "चूल्हे पर तीन रूप" },
      about: { en: "Heat and cool a glass beaker of water: the particles pack into ice, loosen into water and spread into vapour.", hi: "पानी के बीकर को गरम और ठंडा करो: कण बर्फ़ में कसे, पानी में ढीले और वाष्प में फैले दिखते हैं।" },
      subjects: "evs 4-5 (water, changes), science 6-7 (states of matter)",
      config: "{ start: 'solid'|'liquid'|'gas' }",
      targets: ["heat", "cool", "reset"],
      events: ["state:solid", "state:liquid", "state:gas", "melted", "boiled", "condensed", "froze", "reset"],
      notes: "The state is shown by how the particles are packed, not by the word, so the child sees what a state is. Heating and cooling step one state at a time and the stove flame shows while the heat is up.",
    },
    css: `
.ts-hit { cursor: pointer; }
.ts-hit:focus-visible .ts-plate { stroke: #02CFF9; stroke-width: 4; }
.ts-steam { animation: ts-rise 3s linear infinite; }
@keyframes ts-rise { 0% { opacity: 0; transform: translateY(6px); } 30% { opacity: .8; } 100% { opacity: 0; transform: translateY(-26px); } }
@media (prefers-reduced-motion: reduce) { .ts-steam { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.start != null && !STATES.includes(c.start)) e.push("start must be 'solid', 'liquid' or 'gas'");
      return e;
    },

    keys() {
      return {
        targets: ['heat', 'cool', 'reset'],
        events: ['state:solid', 'state:liquid', 'state:gas', 'melted', 'boiled', 'condensed', 'froze', 'reset'],
      };
    },

    demo: { start: 'solid' },

    mount(root, config, api) {
      const c = config || {};
      let heat = Math.max(0, STATES.indexOf(STATES.includes(c.start) ? c.start : 'solid'));
      const state = () => STATES[heat];

      function particles() {
        const st = state();
        let s = '';
        if (st === 'solid') {
          // packed tight in a block at the bottom, with the block's own edge
          s += '<rect x="' + (BX + 26) + '" y="' + (FLOOR - 78) + '" width="' + (BW - 52) + '" height="78" rx="4" fill="#DCEEF9" fill-opacity=".55" stroke="#9FB6C6" stroke-width="2"/>';
          for (let r = 0; r < 5; r++) for (let cix = 0; cix < 5; cix++) {
            s += '<circle cx="' + (BX + 40 + cix * 18) + '" cy="' + (FLOOR - 66 + r * 15) + '" r="4.2" fill="#7FB6DD" stroke="#3B7EA8" stroke-width="1"/>';
          }
        } else if (st === 'liquid') {
          s += '<rect x="' + (BX + 4) + '" y="' + (FLOOR - 96) + '" width="' + (BW - 8) + '" height="96" rx="6" fill="#BFE0F5" fill-opacity=".85"/>';
          s += '<path d="M' + (BX + 6) + ' ' + (FLOOR - 96) + ' q' + (BW / 2) + ' -8 ' + (BW - 12) + ' 0" fill="none" stroke="#EAF6FD" stroke-width="3"/>';
          for (let i = 0; i < 14; i++) {
            const px = BX + 24 + ((i * 37) % (BW - 48)), py = FLOOR - 18 - ((i * 29) % 66);
            s += '<circle cx="' + px + '" cy="' + py + '" r="4" fill="#5FA8D3" stroke="#3B7EA8" stroke-width="1"/>';
          }
        } else {
          // spread through the whole glass, and drifting out of the top
          for (let i = 0; i < 18; i++) {
            const px = BX + 20 + ((i * 41) % (BW - 40)), py = BY + 20 + ((i * 53) % (BH - 40));
            s += '<circle cx="' + px + '" cy="' + py + '" r="3.6" fill="#9FD0EC" stroke="#5FA8D3" stroke-width="1"/>';
          }
          s += '<g class="ts-steam"><path d="M' + (BX + 44) + ' ' + (BY - 6) + ' q8 -14 0 -26 M' + (BX + 78) + ' ' + (BY - 2) + ' q-8 -16 0 -28 M' + (BX + 108) + ' ' + (BY - 6) + ' q8 -14 0 -24" stroke="#BFD9E8" stroke-width="3" fill="none" stroke-linecap="round"/></g>';
        }
        return s;
      }

      function scene() {
        const st = state();
        let s = '<defs>';
        s += '<linearGradient id="tsWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EAF3FA"/><stop offset="1" stop-color="#FBF7EF"/></linearGradient>';
        s += '<linearGradient id="tsBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6DFA4"/><stop offset=".45" stop-color="#DFBE6E"/><stop offset="1" stop-color="#B98F3F"/></linearGradient>';
        s += '<linearGradient id="tsWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCA968"/><stop offset="1" stop-color="#B0743A"/></linearGradient>';
        s += '</defs>';
        s += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#tsWall)"/>';
        // tiled wall behind, wooden bench under
        for (let r = 0; r < 3; r++) for (let cix = 0; cix < 6; cix++) {
          s += '<rect x="' + (cix * 62) + '" y="' + (r * 44) + '" width="60" height="42" fill="none" stroke="#D7E4EE" stroke-width="1.4"/>';
        }
        s += '<rect x="0" y="330" width="' + W + '" height="' + (H - 330) + '" fill="url(#tsWood)"/>';
        s += '<path d="M0 330 h' + W + '" stroke="#7A4A1E" stroke-width="3"/>';
        for (let i = 0; i < 4; i++) s += '<path d="M0 ' + (344 + i * 12) + ' h' + W + '" stroke="#8A5A2A" stroke-width="1" opacity=".35"/>';
        // the stove ring and its flame, on when the heat is up
        s += '<ellipse cx="' + (BX + BW / 2) + '" cy="' + (FLOOR + 8) + '" rx="66" ry="12" fill="#6B6560" opacity=".35"/>';

        // the beaker: glass, water line, rim, a shine
        s += '<rect x="' + BX + '" y="' + BY + '" width="' + BW + '" height="' + BH + '" rx="12" fill="#FFFFFF" fill-opacity=".6" stroke="#5F7C8C" stroke-width="3"/>';
        s += particles();
        s += '<rect x="' + (BX - 5) + '" y="' + (BY - 7) + '" width="' + (BW + 10) + '" height="11" rx="5" fill="#DDE8F0" stroke="#5F7C8C" stroke-width="2"/>';
        s += '<path d="M' + (BX + 14) + ' ' + (BY + 22) + ' v' + (BH - 44) + '" stroke="#FFFFFF" stroke-width="5" opacity=".45" stroke-linecap="round"/>';
        if (heat > 0) {
          for (let i = 0; i < 7; i++) {
            const fx = BX + 18 + i * 20;
            s += '<path d="M' + fx + ' ' + (FLOOR + 14) + ' q7 -18 0 -28 q12 10 0 28" fill="#F59E0B" opacity="' + (heat > 1 ? '.95' : '.75') + '" stroke="#C2620B" stroke-width=".8"/>';
          }
        }
        // the state, said on a wooden card under the beaker
        s += '<rect x="' + (BX + 20) + '" y="' + (FLOOR + 22) + '" width="' + (BW - 40) + '" height="24" rx="4" fill="url(#tsWood)" stroke="#7A4A1E" stroke-width="2"/>';
        s += '<text x="' + (BX + BW / 2) + '" y="' + (FLOOR + 39) + '" text-anchor="middle" font-size="11.5" font-weight="800" fill="#3B2410">' +
          esc(api.t(st === 'solid' ? { en: 'solid: ice', hi: 'ठोस: बर्फ़' } : st === 'liquid' ? { en: 'liquid: water', hi: 'द्रव: पानी' } : { en: 'gas: vapour', hi: 'गैस: वाष्प' })) + '</text>';
        // brass heat lever and brass cold plate
        s += '<g class="ts-hit" data-key="heat" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'more heat', hi: 'ज़्यादा गरमी' })) + '">';
        s += '<rect class="ts-plate" x="18" y="80" width="62" height="58" rx="6" fill="url(#tsBrass)" stroke="#8A6B2A" stroke-width="2.2"/>';
        s += '<path d="M20 84 h58" stroke="#FFF6D8" stroke-width="1.6" opacity=".85"/>';
        s += '<path d="M32 116 q14 -26 14 -34 q0 8 14 34 q-14 10 -28 0" fill="#E8702A" stroke="#8A4B12" stroke-width="1.6"/>';
        s += '<text x="49" y="131" text-anchor="middle" font-size="9.5" font-weight="800" fill="#3E2C10">' + esc(api.t({ en: 'heat', hi: 'गरम' })) + '</text>';
        s += '</g>';
        s += '<g class="ts-hit" data-key="cool" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'more cold', hi: 'ज़्यादा ठंड' })) + '">';
        s += '<rect class="ts-plate" x="290" y="80" width="62" height="58" rx="6" fill="url(#tsBrass)" stroke="#8A6B2A" stroke-width="2.2"/>';
        s += '<path d="M292 84 h58" stroke="#FFF6D8" stroke-width="1.6" opacity=".85"/>';
        s += '<path d="M321 92 v34 M307 100 l28 18 M335 100 l-28 18" stroke="#2F6E9B" stroke-width="3" stroke-linecap="round"/>';
        s += '<text x="321" y="131" text-anchor="middle" font-size="9.5" font-weight="800" fill="#3E2C10">' + esc(api.t({ en: 'cold', hi: 'ठंड' })) + '</text>';
        s += '</g>';
        // the drawn start-again plaque
        s += '<g class="ts-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="ts-plate" x="292" y="14" width="66" height="24" rx="4" fill="url(#tsWood)" stroke="#7A4A1E" stroke-width="2"/>';
        s += '<path d="M294 19 h62 M294 25 h62" stroke="#8A5A2A" stroke-width="1" opacity=".45"/>';
        s += '<text x="325" y="31" text-anchor="middle" font-size="11" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text>';
        s += '</g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A glass beaker of water on a stove, with the water drawn as packed, loose or spread particles', hi: 'चूल्हे पर पानी का काँच का बीकर, पानी के कण कसे, ढीले या फैले हुए' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div class="ts-wrap" style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      function setHeat(v) {
        const was = state();
        heat = Math.max(0, Math.min(2, v));
        const now = state();
        draw();
        api.emit('state:' + now);
        if (was === 'solid' && now === 'liquid') api.emit('melted');
        if (was === 'liquid' && now === 'gas') api.emit('boiled');
        if (was === 'gas' && now === 'liquid') api.emit('condensed');
        if (was === 'liquid' && now === 'solid') api.emit('froze');
        api.record(api.t(now === 'solid' ? { en: 'Ice: the particles are packed tight and hold their shape.', hi: 'बर्फ़: कण कसे हुए हैं और अपना आकार रखते हैं।' }
          : now === 'liquid' ? { en: 'Water: the particles are loose and flow.', hi: 'पानी: कण ढीले हैं और बहते हैं।' }
            : { en: 'Vapour: the particles are spread through the whole space.', hi: 'वाष्प: कण पूरी जगह में फैल जाते हैं।' }));
      }
      draw();
      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { heat = Math.max(0, STATES.indexOf(STATES.includes(c.start) ? c.start : 'solid')); api.emit('reset'); draw(); return; }
        if (k === 'heat') { if (!api.allowed('heat')) { api.nudge('heat'); return; } setHeat(heat + 1); return; }
        if (k === 'cool') { if (!api.allowed('cool')) { api.nudge('cool'); return; } setHeat(heat - 1); return; }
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
