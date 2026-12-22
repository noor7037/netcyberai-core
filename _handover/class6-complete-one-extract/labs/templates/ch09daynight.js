// NetCyberAI Labs: a house with one wide window, and the sun going round outside it. Tap the sun and the day moves on:
// dawn, noon, evening, night. At night the sky darkens, stars come out, and the room's lamp must be lit. Shadows inside
// the room swing with the sun, so the same window explains the whole day.
// Config: { start: 'dawn' }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const TIMES = ['dawn', 'noon', 'evening', 'night'];
  const SKY = { dawn: ['#FDE7C8', '#FBD3A6'], noon: ['#BEE6FA', '#E7F6FE'], evening: ['#F7C9A0', '#FBE3C8'], night: ['#16213F', '#2B3A63'] };
  const SUN = { dawn: [58, 118], noon: [185, 62], evening: [312, 118], night: [312, 150] };
  const NAME = { dawn: { en: 'dawn', hi: 'भोर' }, noon: { en: 'noon', hi: 'दोपहर' }, evening: { en: 'evening', hi: 'शाम' }, night: { en: 'night', hi: 'रात' } };

  NCA_T.register({
    id: 'ch09daynight',
    meta: {
      colour: '#6D28D9', tier: 'easy',
      name: { en: 'One day, one window', hi: 'एक दिन, एक खिड़की' },
      about: { en: 'Move the sun from dawn to night and watch the sky, the shadows and the lamp answer it.',
               hi: 'सूरज को भोर से रात तक बढ़ाओ और देखो आसमान, छाया और लैंप कैसे बदलते हैं।' },
      subjects: 'evs 4-6 (day and night, changes), science 6 (rotation)',
      config: "{ start: 'dawn' }",
      targets: ['sun', 'lamp', 'reset'],
      events: ['time:dawn', 'time:noon', 'time:evening', 'time:night', 'lamp:on', 'reset'],
      notes: 'The sun is drawn low in the east at dawn, high at noon and low in the west at evening, so the arc is the day. The room darkens before the lamp is lit, which is the order a child sees at home.',
    },
    css: `
.dn-hit { cursor: pointer; }
.dn-hit:focus-visible .dn-ring { stroke: #02CFF9; stroke-width: 3.4; }
@keyframes dnTwinkle { 0%,100% { opacity: .3 } 50% { opacity: 1 } }
.dn-star { animation: dnTwinkle 2.4s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .dn-star { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.start !== undefined && TIMES.indexOf(c.start) < 0) e.push('start must be dawn, noon, evening or night');
      return e;
    },

    keys() { return { targets: ['sun', 'lamp', 'reset'], events: ['time:dawn', 'time:noon', 'time:evening', 'time:night', 'lamp:on', 'reset'] }; },

    demo: { start: 'dawn' },

    mount(root, config, api) {
      let i = Math.max(0, TIMES.indexOf((config && config.start) || 'dawn'));
      let lamp = false;

      function scene() {
        const time = TIMES[i];
        const sky = SKY[time];
        let s = '<defs><linearGradient id="dnSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + sky[0] + '"/><stop offset="1" stop-color="' + sky[1] + '"/></linearGradient></defs>';
        s += '<rect width="' + W + '" height="' + H + '" fill="#F4F1EA"/>';
        s += '<text x="14" y="24" font-size="11" font-weight="800" fill="#3B2A6B">' + esc(api.t({ en: 'the same window, all day', hi: 'वही खिड़की, पूरा दिन' })) + '</text>';
        // the sky through the window
        s += '<rect x="30" y="44" width="310" height="196" rx="8" fill="url(#dnSky)" stroke="#7A6B8A" stroke-width="2"/>';
        if (time === 'night') {
          for (let k = 0; k < 12; k++) s += '<circle class="dn-star" style="animation-delay:' + (k * 0.2) + 's" cx="' + (46 + (k * 53) % 280) + '" cy="' + (62 + (k * 37) % 150) + '" r="1.8" fill="#FFF6D8"/>';
          s += '<path d="M300 74 a14 14 0 1 0 12 22 a16 16 0 1 1 -12 -22 z" fill="#F3E9C8"/>';
        } else {
          const p = SUN[time];
          s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="17" fill="#FFD23F" stroke="#E0A800" stroke-width="2"/>';
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2;
            s += '<path d="M' + (p[0] + Math.cos(a) * 22).toFixed(1) + ' ' + (p[1] + Math.sin(a) * 22).toFixed(1) + ' L' + (p[0] + Math.cos(a) * 28).toFixed(1) + ' ' + (p[1] + Math.sin(a) * 28).toFixed(1) + '" stroke="#E0A800" stroke-width="2"/>';
          }
        }
        // the room inside the window frame: a table, a lamp and a shadow of the window bar
        s += '<rect x="30" y="240" width="310" height="60" fill="#E6D9C3" stroke="#B9A985" stroke-width="2"/>';
        s += '<rect x="46" y="252" width="278" height="36" rx="4" fill="#C9A06A" stroke="#8A6B3A" stroke-width="1.6"/>';
        const sh = { dawn: 44, noon: 8, evening: 44, night: 60 }[time];
        s += '<path d="M185 288 L' + (185 + sh) + ' 300" stroke="#8A6B3A" stroke-width="6" stroke-linecap="round" opacity=".55"/>';
        // the lamp on the table
        s += '<g class="dn-hit" data-key="lamp" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'the lamp', hi: 'लैंप' })) + '">';
        s += '<rect class="dn-ring" x="272" y="248" width="60" height="46" rx="6" fill="transparent"/>';
        s += '<path d="M292 288 h20 l-4 -16 h-12 z" fill="#B7C0C9" stroke="#5C6672" stroke-width="1.6"/>';
        s += '<path d="M302 272 v-14" stroke="#5C6672" stroke-width="2.4"/>';
        if (lamp) {
          s += '<circle cx="302" cy="252" r="12" fill="#FFE9A8" opacity=".8"/>';
          s += '<path d="M296 258 q6 -18 12 0 z" fill="#FFD23F" stroke="#E0A800" stroke-width="1.4"/>';
        } else {
          s += '<path d="M296 258 q6 -10 12 0 z" fill="#9AA5B1" stroke="#5C6672" stroke-width="1.4"/>';
        }
        s += '<text x="302" y="304" text-anchor="middle" font-size="9" font-weight="700" fill="#3B2410">' + esc(api.t({ en: 'lamp', hi: 'लैंप' })) + '</text>';
        s += '</g>';
        // the sun itself is the control that moves the day on
        s += '<g class="dn-hit" data-key="sun" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'move the sun on', hi: 'सूरज आगे बढ़ाओ' })) + '">';
        s += '<rect class="dn-ring" x="16" y="318" width="200" height="46" rx="8" fill="#FFFDF9" stroke="#6D28D9" stroke-width="1.8"/>';
        s += '<circle cx="42" cy="341" r="11" fill="#FFD23F" stroke="#E0A800" stroke-width="1.6"/>';
        s += '<text x="62" y="338" font-size="10.5" font-weight="800" fill="#3B2A6B">' + esc(api.t({ en: 'move the sun on', hi: 'सूरज आगे बढ़ाओ' })) + '</text>';
        s += '<text x="62" y="352" font-size="9.5" fill="#5A4A7A">' + esc(api.t({ en: 'now: ' + NAME[time].en, hi: 'अभी: ' + NAME[time].hi })) + '</text>';
        s += '</g>';
        s += '<g class="dn-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="dn-ring" x="288" y="4" width="70" height="22" rx="5" fill="#DCA968" stroke="#6E3F16" stroke-width="1.8"/>';
        s += '<text x="323" y="19" text-anchor="middle" font-size="10" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        s += '<text x="228" y="344" font-size="9.5" font-weight="700" fill="#3B2A6B">' + esc(api.t({ en: 'the shadow is long at dawn', hi: 'भोर में छाया लंबी होती है' })) + '</text>';
        s += '<text x="228" y="358" font-size="9.5" fill="#5A4A7A">' + esc(api.t({ en: 'and short at noon', hi: 'और दोपहर में छोटी' })) + '</text>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A wide window with the sky behind it, the sun low at dawn, high at noon and low at evening, and a room with a table, a shadow and a lamp',
            hi: 'चौड़ी खिड़की, पीछे आसमान, भोर में नीचा सूरज, दोपहर में ऊँचा और शाम को नीचा, और कमरे में मेज़, छाया और लैंप' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { i = 0; lamp = false; draw(); api.emit('reset'); return; }
        if (k === 'sun') {
          if (!api.allowed('sun')) { api.nudge('sun'); return; }
          i = (i + 1) % TIMES.length;
          if (i !== 3) lamp = false;
          draw();
          api.emit('time:' + TIMES[i]);
          api.record(api.t({ en: 'It is ' + NAME[TIMES[i]].en + ' now.', hi: 'अब ' + NAME[TIMES[i]].hi + ' है।' }));
          return;
        }
        if (k === 'lamp') {
          if (!api.allowed('lamp')) { api.nudge('lamp'); return; }
          if (TIMES[i] !== 'night') { api.nudge(api.t({ en: 'The room does not need the lamp in the day.', hi: 'दिन में कमरे को लैंप की ज़रूरत नहीं।' })); return; }
          if (lamp) { api.record(api.t({ en: 'The lamp is already lit.', hi: 'लैंप जल रहा है।' })); return; }
          lamp = true; draw();
          api.emit('lamp:on');
          api.record(api.t({ en: 'At night the room needs its own light.', hi: 'रात में कमरे को अपनी रोशनी चाहिए।' }));
        }
      });
      root.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const tg = e.target.closest('[data-key]');
        if (!tg) return;
        e.preventDefault();
        tg.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });
      return { destroy() {} };
    },
  });
})();
