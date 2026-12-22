// NetCyberAI Labs: a slice of bread on a plate in a kitchen, and four days of keeping it. Each day the mould spreads, and
// the brass magnifier held over the bread shows what is doing it: tiny living things, drawn as they look down a lens.
// The child sees that food does not "go bad" by itself - something is growing on it. Every control is drawn in the scene.
// Config: { start: 1-4 }
(function () {
  const { esc } = window.NCA_LIB;
  const SKY = '#0369A1', TEAL = '#0F766E', PLUM = '#6D28D9', INK = '#1C1B1A';
  const W = 370, H = 385;
  const DAYS = 4;

  NCA_T.register({
    id: 'spoilage',
    meta: {
      colour: '#6D28D9',
      tier: 'easy',
      name: { en: 'Bread under the lens', hi: 'लेंस के नीचे रोटी' },
      about: { en: 'Keep a slice of bread for four days and watch the mould spread; the magnifier shows the tiny living things doing it.',
               hi: 'रोटी के टुकड़े को चार दिन रखो और फफूँद फैलते देखो; लेंस उन छोटे जीवों को दिखाता है जो यह करते हैं।' },
      subjects: 'evs 5 (food, microbes, spoilage), science 6-7 (microorganisms)',
      config: '{ start: 1-4 }',
      targets: ['day:1', 'day:2', 'day:3', 'day:4', 'lens', 'reset'],
      events: ['day:1', 'day:2', 'day:3', 'day:4', 'mould', 'lens-on', 'lens-off', 'reset'],
      notes: 'The mould is drawn only as spots that grow with the day, and the lens inset shows rods and round cells with buds, so the child sees the cause and not just the result. The lens covers a real part of the slice instead of being a separate panel.',
    },
    css: `
.sp-hit { cursor: pointer; }
.sp-hit:focus-visible .sp-plate { stroke: #02CFF9; stroke-width: 4; }
.sp-spot { transition: r .4s ease, opacity .4s ease; }
@media (prefers-reduced-motion: reduce) { .sp-spot { transition: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.start != null && (!Number.isInteger(c.start) || c.start < 1 || c.start > DAYS)) e.push('start must be a whole number from 1 to 4');
      return e;
    },

    keys() {
      const t = ['day:1', 'day:2', 'day:3', 'day:4', 'lens', 'reset'];
      return { targets: t, events: ['day:1', 'day:2', 'day:3', 'day:4', 'mould', 'lens-on', 'lens-off', 'reset'] };
    },

    demo: { start: 1 },

    mount(root, config, api) {
      const c = config || {};
      let day = Number.isInteger(c.start) ? c.start : 1;
      let lens = false;

      function plateScene() {
        // a plate seen at an angle, with a real slice of bread on it
        let s = '';
        s += '<ellipse cx="185" cy="266" rx="118" ry="34" fill="#EDE7DA" stroke="#C9BFAE" stroke-width="2.4"/>';
        s += '<ellipse cx="185" cy="262" rx="96" ry="26" fill="#FBF8F1" stroke="#DCD3C4" stroke-width="1.6"/>';
        // the slice: crust ring, crumb, and the little holes bread has
        s += '<path d="M134 246 v-24 q0 -26 51 -26 q51 0 51 26 v24 z" fill="#C98B4B" stroke="#8A5A2A" stroke-width="2.6"/>';
        s += '<path d="M141 242 v-20 q0 -19 44 -19 q44 0 44 19 v20 z" fill="#F6E3BC"/>';
        s += '<path d="M141 230 q44 -8 88 0" stroke="#E6CFA2" stroke-width="1.4" fill="none"/>';
        for (let i = 0; i < 16; i++) {
          const px = 146 + ((i * 29) % 84), py = 224 + ((i * 17) % 26);
          s += '<circle cx="' + px + '" cy="' + py + '" r="' + (1.2 + (i % 3) * 0.5).toFixed(1) + '" fill="#E2C68E" opacity=".8"/>';
        }
        // the mould: a few spots on day 1, a spreading patch by day 4
        const spots = [[162, 230], [196, 236], [214, 226], [176, 242], [150, 238], [206, 244], [188, 222], [222, 238]];
        const count = day <= 2 ? 0 : (day === 3 ? 3 : 7);
        for (let i = 0; i < count; i++) {
          const r = day === 3 ? 3.6 + (i % 2) : 6 + (i % 3) * 1.4;
          s += '<circle class="sp-spot" cx="' + spots[i][0] + '" cy="' + spots[i][1] + '" r="' + r.toFixed(1) + '" fill="#6E7F5A" opacity=".78"/>';
          if (day >= 3) s += '<circle cx="' + (spots[i][0] + 3) + '" cy="' + (spots[i][1] - 2) + '" r="' + (r * 0.55).toFixed(1) + '" fill="#9FB08A" opacity=".7"/>';
        }
        if (day >= 4) s += '<path d="M150 236 q34 -18 70 -2 q-34 16 -70 2" fill="#6E7F5A" opacity=".35"/>';
        return s;
      }

      function lensScene() {
        // the magnifier held over the bread: a brass ring, glass, and what lives there
        const cx = 246, cy = 190, r = 54;
        let s = '';
        s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#FFFDF9" stroke="#B98F3F" stroke-width="7"/>';
        s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r - 5) + '" fill="#F2F7EF" stroke="#8A6B2A" stroke-width="1.6"/>';
        s += '<path d="M' + (cx + 34) + ' ' + (cy + 40) + ' l30 34" stroke="#B98F3F" stroke-width="9" stroke-linecap="round"/>';
        s += '<path d="M' + (cx + 34) + ' ' + (cy + 40) + ' l30 34" stroke="#8A6B2A" stroke-width="3" stroke-linecap="round"/>';
        // the threads and round cells of the mould, as a lens shows them
        for (let i = 0; i < 5; i++) {
          const bx = cx - 30 + i * 15, by = cy - 18 + (i % 3) * 12;
          s += '<path d="M' + bx + ' ' + by + ' q7 -14 14 0" stroke="#6E7F5A" stroke-width="2.2" fill="none"/>';
          for (let k = 0; k < 4; k++) s += '<circle cx="' + (bx + 2 + k * 3) + '" cy="' + (by - 12 - (k % 2) * 3) + '" r="2" fill="#5d7a4a"/>';
        }
        for (let i = 0; i < 7; i++) {
          s += '<circle cx="' + (cx - 26 + ((i * 19) % 52)) + '" cy="' + (cy + 6 + ((i * 13) % 30)) + '" r="' + (2.4 + (i % 3) * 0.6).toFixed(1) + '" fill="#4f9d3a" opacity=".85"/>';
        }
        s += '<text x="' + cx + '" y="' + (cy + r + 20) + '" text-anchor="middle" font-size="9.5" font-weight="800" fill="#2F2A22">' + esc(api.t({ en: 'microbes, magnified', hi: 'सूक्ष्मजीव, बड़े करके' })) + '</text>';
        return s;
      }

      function scene() {
        let s = '<defs>';
        s += '<linearGradient id="spWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EAF3FA"/><stop offset="1" stop-color="#FBF7EF"/></linearGradient>';
        s += '<linearGradient id="spTable" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C99A5E"/><stop offset="1" stop-color="#9A7247"/></linearGradient>';
        s += '<linearGradient id="spBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6DFA4"/><stop offset=".45" stop-color="#DFBE6E"/><stop offset="1" stop-color="#B98F3F"/></linearGradient>';
        s += '<linearGradient id="spWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCA968"/><stop offset="1" stop-color="#B0743A"/></linearGradient>';
        s += '</defs>';
        s += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#spWall)"/>';
        for (let r = 0; r < 7; r++) for (let cix = 0; cix < 6; cix++) s += '<rect x="' + (cix * 62) + '" y="' + (r * 46) + '" width="60" height="44" fill="none" stroke="#D7E4EE" stroke-width="1.4"/>';
        s += '<rect x="26" y="46" width="112" height="84" rx="4" fill="#EAF4FB" stroke="#B9CBD8" stroke-width="3"/>';
        s += '<path d="M82 46 v84 M26 88 h112" stroke="#B9CBD8" stroke-width="2.4"/>';
        s += '<path d="M140 62 l44 -16 v104 l-44 16 z" fill="#FFFFFF" opacity=".45"/>';
        s += '<rect x="236" y="70" width="112" height="10" rx="3" fill="#C99A5E" stroke="#8A5A2A" stroke-width="2"/>';
        s += '<ellipse cx="288" cy="68" rx="28" ry="8" fill="#DDE3E7" stroke="#8A9199" stroke-width="2"/>';
        s += '<path d="M260 68 q28 -24 56 0 z" fill="#E7EBEE" stroke="#8A9199" stroke-width="2"/>';
        s += '<circle cx="288" cy="50" r="4" fill="#8A9199"/>';
        s += '<rect x="0" y="262" width="' + W + '" height="' + (H - 262) + '" fill="url(#spTable)"/>';
        s += '<path d="M0 262 h' + W + '" stroke="#7A4A1E" stroke-width="3"/>';
        for (let i = 0; i < 4; i++) s += '<path d="M0 ' + (280 + i * 20) + ' h' + W + '" stroke="#8A5A2A" stroke-width="1" opacity=".35"/>';
        s += '<g transform="translate(-27.75,-73.75) scale(1.15)">' + plateScene() + '</g>';
        if (lens) s += lensScene();
        // the four day notches, on the table
        // the days are cut into the front edge of the table, not laid out as a row of plates
        s += '<rect x="0" y="352" width="' + W + '" height="' + (H - 352) + '" fill="#7A4E24"/>';
        s += '<path d="M0 352 h' + W + '" stroke="#4E2E10" stroke-width="2.6"/>';
        s += '<text x="22" y="369" font-size="9.5" font-weight="800" fill="#F5D2A6">' + esc(api.t({ en: 'day', hi: 'दिन' })) + '</text>';
        for (let i = 1; i <= DAYS; i++) {
          const gx = 74 + (i - 1) * 64, onNow = day === i;
          s += '<g class="sp-hit" data-key="day:' + i + '" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'day ' + i, hi: 'दिन ' + i })) + '">';
          s += '<path class="sp-plate" d="M' + (gx - 19) + ' 353 L' + (gx - 11) + ' 370 L' + (gx + 11) + ' 370 L' + (gx + 19) + ' 353 Z" fill="' + (onNow ? '#4A2C10' : '#63401C') + '" stroke="' + (onNow ? '#F6DFA4' : '#4E2E10') + '" stroke-width="' + (onNow ? 2.6 : 1.6) + '"/>';
          s += '<text x="' + gx + '" y="367" text-anchor="middle" font-size="10.5" font-weight="800" fill="' + (onNow ? '#FFE9B8' : '#C9A470') + '">' + i + '</text>';
          s += '</g>';
        }
        // the magnifier toggle and the start-again plaque
        s += '<g class="sp-hit" data-key="lens" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'hold the magnifier over the bread', hi: 'लेंस रोटी पर रखो' })) + '">';
        s += '<rect class="sp-plate" x="196" y="316" width="88" height="30" rx="5" fill="url(#spBrass)" stroke="' + (lens ? '#5A4110' : '#8A6B2A') + '" stroke-width="' + (lens ? 2.8 : 2) + '"/>';
        s += '<path d="M198 319 h84" stroke="#FFF6D8" stroke-width="1.4" opacity=".85"/>';
        s += '<circle cx="214" cy="331" r="8" fill="none" stroke="#5A4110" stroke-width="2.4"/>';
        s += '<path d="M220 337 l7 7" stroke="#5A4110" stroke-width="2.6" stroke-linecap="round"/>';
        s += '<text x="258" y="335" text-anchor="middle" font-size="9.5" font-weight="800" fill="#3E2C10">' + esc(api.t(lens ? { en: 'lens on', hi: 'लेंस चालू' } : { en: 'lens off', hi: 'लेंस बंद' })) + '</text>';
        s += '</g>';
        s += '<g class="sp-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="sp-plate" x="296" y="318" width="60" height="26" rx="4" fill="url(#spWood)" stroke="#6E3F16" stroke-width="2"/>';
        s += '<path d="M298 323 h56" stroke="#F5D2A6" stroke-width="1.2" opacity=".8"/>';
        s += '<text x="326" y="335" text-anchor="middle" font-size="10" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text>';
        s += '</g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A slice of bread on a plate, mould spreading over four days, and a magnifier showing the microbes', hi: 'थाली में रोटी का टुकड़ा, चार दिन में फैलती फफूँद, और सूक्ष्मजीव दिखाता लेंस' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div class="sp-wrap" style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();
      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { day = Number.isInteger(c.start) ? c.start : 1; lens = false; api.emit('reset'); draw(); return; }
        if (k.indexOf('day:') === 0) {
          if (!api.allowed(k)) { api.nudge(k); return; }
          day = Number(k.slice(4)); draw();
          api.emit(k);
          if (day >= 2) api.emit('mould');
          api.record(api.t(day === 1 ? { en: 'Day 1: the bread looks fine, but tiny living things have already landed on it.', hi: 'दिन 1: रोटी ठीक दिखती है, पर छोटे जीव उस पर पहले ही आ चुके हैं।' }
            : day === 2 ? { en: 'Day 2: small spots appear. Each spot is a colony of microbes growing.', hi: 'दिन 2: छोटे धब्बे दिखते हैं। हर धब्बा सूक्ष्मजीवों की बढ़ती बस्ती है।' }
              : day === 3 ? { en: 'Day 3: the spots join up and the bread starts to smell.', hi: 'दिन 3: धब्बे जुड़ जाते हैं और रोटी से बदबू आने लगती है।' }
                : { en: 'Day 4: the mould covers the slice. This bread must not be eaten.', hi: 'दिन 4: फफूँद पूरी रोटी पर है। यह रोटी खानी नहीं चाहिए।' }));
          return;
        }
        if (k === 'lens') {
          if (!api.allowed('lens')) { api.nudge('lens'); return; }
          lens = !lens; draw();
          api.emit(lens ? 'lens-on' : 'lens-off');
          api.record(api.t(lens ? { en: 'Under the lens the mould is threads and round cells: living things, not dirt.', hi: 'लेंस के नीचे फफूँद धागे और गोल कोशिकाएँ है: जीव, गंदगी नहीं।' }
            : { en: 'The lens is off, so the microbes are too small to see.', hi: 'लेंस बंद है, इसलिए सूक्ष्मजीव दिखते नहीं।' }));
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
