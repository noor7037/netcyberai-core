// NetCyberAI Labs: a field above a pond, drawn as one tall scene. The fertiliser grains on the field are plant food;
// rain washes them down the slope into the pond, and the green blanket of algae grows with what reaches the water.
// The oxygen tube on the right falls as the blanket closes, and the fish come to the surface. Every control is drawn.
// Config: { fertiliser: 0-3, rain: 1-3 }
(function () {
  const { esc } = window.NCA_LIB;
  const SKY = '#0369A1', PLUM = '#6D28D9', LEAF = '#22C55E', TEAL = '#0F766E', BLUSH = '#B42318';
  const W = 370, H = 385;
  const PX = 22, PY = 196, PW = 326, PH = 132;         // the pond

  NCA_T.register({
    id: 'algaeblanket',
    meta: {
      colour: "#22C55E",
      tier: "hard",
      name: { en: "Green blanket", hi: "हरी चादर" },
      about: { en: "Add fertiliser and rain and watch the plant food wash into the pond, the algae close over the water and the oxygen fall.", hi: "खाद और बारिश बढ़ाओ और देखो पौधों का खाना तालाब में बहता है, काई पानी ढक लेती है और हवा कम हो जाती है।" },
      subjects: "evs 5 (water pollution, farming), science 7 (ecosystems)",
      config: "{ fertiliser: 0-3, rain: 1-3 }",
      targets: ["slider:fertiliser", "slider:rain", "reset"],
      events: ["fertiliser-up", "fertiliser-down", "rain-up", "rain-down", "blanket", "suffocated", "clear", "reset"],
      notes: "The wash is fertiliser times rain, so both have to be high for the blanket to close. The oxygen tube falls with the blanket, and the fish come up to the surface as it does.",
    },
    css: `
.ab-hit { cursor: pointer; }
.ab-hit:focus-visible .ab-plate { stroke: #02CFF9; stroke-width: 4; }
.ab-blanket { transition: opacity .4s ease; }
.ab-fish { animation: ab-gasp 2.2s ease-in-out infinite; }
@keyframes ab-gasp { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
@media (prefers-reduced-motion: reduce) { .ab-blanket { transition: none; } .ab-fish { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.fertiliser != null && (!Number.isInteger(c.fertiliser) || c.fertiliser < 0 || c.fertiliser > 3)) e.push('fertiliser must be 0, 1, 2 or 3');
      if (c.rain != null && ![1, 2, 3].includes(c.rain)) e.push('rain must be 1, 2 or 3');
      return e;
    },

    keys() {
      return { targets: ['slider:fertiliser', 'slider:rain', 'reset'],
        events: ['fertiliser-up', 'fertiliser-down', 'rain-up', 'rain-down', 'blanket', 'suffocated', 'clear', 'reset'] };
    },

    demo: { fertiliser: 1, rain: 2 },

    mount(root, config, api) {
      const c = config || {};
      let fert = Number.isInteger(c.fertiliser) ? c.fertiliser : 1;
      let rain = [1, 2, 3].includes(c.rain) ? c.rain : 2;
      let warned = false;
      const wash = () => Math.min(1, (fert * rain) / 9);
      const oxygen = () => Math.max(0, Math.round((1 - wash()) * 100));

      function brass(x, y, w, h) {
        return '<rect class="ab-plate" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="3" fill="url(#abBrass)" stroke="#8A6B2A" stroke-width="2"/>' +
          '<path d="M' + (x + 2) + ' ' + (y + 2.5) + ' H' + (x + w - 2) + '" stroke="#FFF6D8" stroke-width="1.3" opacity=".85"/>';
      }
      function wood(x, y, w, h) {
        return '<rect class="ab-plate" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4" fill="url(#abWood)" stroke="#7A4A1E" stroke-width="2"/>' +
          '<path d="M' + (x + 2) + ' ' + (y + 5) + ' h' + (w - 4) + ' M' + (x + 2) + ' ' + (y + 11) + ' h' + (w - 4) + '" stroke="#8A5A2A" stroke-width="1" opacity=".45"/>';
      }

      function scene() {
        const wsh = wash(), ox = oxygen();
        let s = '<defs>';
        s += '<linearGradient id="abSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E8F4FD"/><stop offset="1" stop-color="#FFFDF9"/></linearGradient>';
        s += '<linearGradient id="abWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9CC8EA"/><stop offset="1" stop-color="#4F8FBF"/></linearGradient>';
        s += '<linearGradient id="abBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6DFA4"/><stop offset=".45" stop-color="#DFBE6E"/><stop offset="1" stop-color="#B98F3F"/></linearGradient>';
        s += '<linearGradient id="abWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCA968"/><stop offset="1" stop-color="#B0743A"/></linearGradient>';
        s += '</defs>';
        s += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#abSky)"/>';
        // clouds, one per step of rain
        for (let i = 0; i < rain; i++) {
          const cx = 54 + i * 62, cy = 30 + (i % 2) * 8;
          s += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="26" ry="13" fill="#9FB3C8"/><ellipse cx="' + (cx - 15) + '" cy="' + (cy + 4) + '" rx="16" ry="10" fill="#B4C4D4"/>';
          for (let r = 0; r < 3; r++) s += '<path d="M' + (cx - 14 + r * 12) + ' ' + (cy + 15) + ' l-3 11" stroke="' + SKY + '" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>';
        }
        // the field on the slope, with a grain of fertiliser for each step
        s += '<path d="M0 96 L370 96 L370 150 L0 170 Z" fill="#E7EFD8" stroke="#8fbf6a" stroke-width="2"/>';
        for (let i = 0; i < 5; i++) s += '<path d="M' + (16 + i * 70) + ' 128 q26 -16 52 0" stroke="#6fae4b" stroke-width="3" fill="none"/>';
        for (let i = 0; i < fert * 5; i++) {
          const gx = 22 + (i * 41) % 330, gy = 106 + (i % 4) * 12;
          s += '<circle cx="' + gx + '" cy="' + gy + '" r="2.6" fill="#D9B32A" stroke="#A9861A" stroke-width=".8"/>';
        }
        s += '<text x="24" y="150" font-size="10.5" font-weight="800" fill="#17803d">' + esc(api.t({ en: 'the field', hi: 'खेत' })) + '</text>';
        // the runoff: rain carrying the food down the slope
        for (let i = 0; i < rain + 1; i++) {
          s += '<path d="M' + (120 + i * 26) + ' 150 q10 22 4 40" stroke="#9C7A1E" stroke-width="2.6" fill="none" stroke-dasharray="7 6" opacity="' + (fert ? '.85' : '.25') + '"/>';
        }
        s += '<text x="196" y="184" text-anchor="middle" font-size="10.5" font-weight="700" fill="#8a6a1e">' + esc(api.t({ en: 'rain washes it downhill', hi: 'बारिश उसे बहा ले जाती है' })) + '</text>';
        // the pond
        s += '<path d="M' + (PX - 8) + ' ' + PY + ' Q' + (W / 2) + ' ' + (PY - 16) + ' ' + (PX + PW + 8) + ' ' + PY + ' L' + (PX + PW + 8) + ' ' + (PY + PH) + ' Q' + (W / 2) + ' ' + (PY + PH + 14) + ' ' + (PX - 8) + ' ' + (PY + PH) + ' Z" fill="#D9C9A8"/>';
        s += '<path d="M' + PX + ' ' + (PY + 6) + ' Q' + (W / 2) + ' ' + (PY - 8) + ' ' + (PX + PW) + ' ' + (PY + 6) + ' L' + (PX + PW) + ' ' + (PY + PH - 6) + ' Q' + (W / 2) + ' ' + (PY + PH + 6) + ' ' + PX + ' ' + (PY + PH - 6) + ' Z" fill="url(#abWater)"/>';
        // the green blanket, as wide as the food that reached the water
        if (wsh > 0) {
          const bh = 10 + wsh * 44;
          let blobs = '';
          for (let i = 0; i < 14; i++) {
            const bx = PX + 16 + ((i * 47) % (PW - 32)), by = PY + 10 + ((i * 23) % Math.max(12, bh - 8));
            blobs += '<ellipse cx="' + bx + '" cy="' + by + '" rx="' + (14 + (i % 3) * 5) + '" ry="' + (6 + (i % 2) * 3) + '" fill="#4f9d3a" opacity=".72"/>';
          }
          s += '<g class="ab-blanket" opacity="' + (0.35 + wsh * 0.6).toFixed(2) + '">' + blobs + '</g>';
          s += '<text x="' + (W / 2) + '" y="' + (PY + 56) + '" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1d5c14">' + esc(api.t({ en: 'algae blanket', hi: 'काई की चादर' })) + '</text>';
        }
        // the fish: they come up for air when the oxygen is low
        const fy = ox < 55 ? PY + 26 : PY + 74;
        s += '<g class="ab-fish">';
        s += '<path d="M120 ' + fy + ' q26 -14 52 0 q-26 14 -52 0" fill="' + (ox < 40 ? '#7d8a7a' : TEAL) + '"/>';
        s += '<path d="M172 ' + fy + ' l12 -8 v16 z" fill="' + (ox < 40 ? '#7d8a7a' : TEAL) + '"/>';
        s += '<circle cx="132" cy="' + (fy - 3) + '" r="2.6" fill="#fff"/>';
        s += '</g>';
        s += '<path d="M228 ' + (PY + 62) + ' q22 -12 44 0 q-22 12 -44 0" fill="' + (ox < 40 ? '#7d8a7a' : '#0d6b63') + '" opacity=".9"/>';
        // the oxygen tube, a wooden-framed gauge
        s += wood(330, PY - 4, 26, 96);
        s += '<rect x="333" y="' + (PY + 88 - Math.round(88 * ox / 100)) + '" width="20" height="' + Math.round(88 * ox / 100) + '" rx="3" fill="' + (ox < 40 ? '#B42318' : SKY) + '" opacity=".85"/>';
        s += '<text x="343" y="' + (PY - 10) + '" text-anchor="middle" font-size="10" font-weight="800" fill="#3B2410">O₂</text>';
        s += '<text x="343" y="' + (PY + 108) + '" text-anchor="middle" font-size="10.5" font-weight="800" fill="' + (ox < 40 ? BLUSH : TEAL) + '">' + ox + '%</text>';
        // the two racks of notches: how much fertiliser, how much rain
        s += '<text x="96" y="26" text-anchor="middle" font-size="10.5" font-weight="700" fill="#4a463d">' + esc(api.t({ en: 'fertiliser', hi: 'खाद' })) + '</text>';
        for (let i = 0; i <= 3; i++) {
          const gx = 58 + i * 24, onNow = fert === i;
          s += '<g class="ab-hit" data-key="slider:fertiliser" data-val="' + i + '" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'fertiliser ' + i, hi: 'खाद ' + i })) + '">';
          s += brass(gx, 32, 20, 24);
          s += '<text x="' + (gx + 10) + '" y="48" text-anchor="middle" font-size="9.5" font-weight="800" fill="#3E2C10">' + i + '</text>';
          s += '</g>';
        }
        s += '<text x="228" y="26" text-anchor="middle" font-size="10.5" font-weight="700" fill="#4a463d">' + esc(api.t({ en: 'rain', hi: 'बारिश' })) + '</text>';
        for (let i = 1; i <= 3; i++) {
          const gx = 198 + (i - 1) * 24, onNow = rain === i;
          s += '<g class="ab-hit" data-key="slider:rain" data-val="' + i + '" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'rain ' + i, hi: 'बारिश ' + i })) + '">';
          s += brass(gx, 32, 20, 24);
          s += '<text x="' + (gx + 10) + '" y="48" text-anchor="middle" font-size="9.5" font-weight="800" fill="#3E2C10">' + i + '</text>';
          s += '</g>';
        }
        // the drawn start-again plaque
        s += '<g class="ab-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += wood(292, 12, 66, 26);
        s += '<text x="325" y="30" text-anchor="middle" font-size="11.5" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text>';
        s += '</g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A fertilised field above a pond, with algae on the water and fish below', hi: 'तालाब के ऊपर खाद वाला खेत, पानी पर काई और नीचे मछलियाँ' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div class="ab-wrap" style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      function check() {
        const ox = oxygen();
        if (ox < 40 && !warned) { warned = true; api.emit('suffocated'); api.nudge({ en: 'The blanket covers the water and the oxygen has fallen. Use less fertiliser, or wait for less rain.', hi: 'चादर ने पानी ढक लिया और हवा कम हो गई। कम खाद दो, या कम बारिश का इंतज़ार करो।' }); }
        if (ox >= 60 && warned) { warned = false; api.emit('clear'); }
        if (wash() > 0.55) api.emit('blanket');
      }
      draw();
      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key, v = Number(g.dataset.val);
        if (k === 'reset') { fert = Number.isInteger(c.fertiliser) ? c.fertiliser : 1; rain = [1, 2, 3].includes(c.rain) ? c.rain : 2; warned = false; draw(); api.emit('reset'); return; }
        if (k === 'slider:fertiliser') {
          if (!api.allowed('slider:fertiliser')) { api.nudge('slider:fertiliser'); return; }
          api.emit(v > fert ? 'fertiliser-up' : 'fertiliser-down'); fert = v; draw(); check(); return;
        }
        if (k === 'slider:rain') {
          if (!api.allowed('slider:rain')) { api.nudge('slider:rain'); return; }
          api.emit(v > rain ? 'rain-up' : 'rain-down'); rain = v; draw(); check(); return;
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
