// NetCyberAI Labs: a steel bowl of warm milk on a kitchen counter, and time. Add a spoon of curd as the starter, wait,
// and the milk sets into curd; leave the same batter longer and it turns bubbly and sour - idli and dosa. The child sees
// that these foods are made BY microbes, and that warmth and time are what they need. Every control is drawn.
// Config: { starter: boolean }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const HOURS = [0, 4, 8, 12];
  const HOUR_LABEL = {
    0: { en: 'just milk', hi: 'सिर्फ़ दूध' },
    4: { en: 'warm, starter in', hi: 'गरम, जामन डाला' },
    8: { en: 'set into curd', hi: 'दही जम गया' },
    12: { en: 'bubbly batter', hi: 'खमीर उठा घोल' },
  };

  NCA_T.register({
    id: 'curdclock',
    meta: {
      colour: '#0F766E',
      tier: 'mid',
      name: { en: 'Curd and batter clock', hi: 'दही और घोल की घड़ी' },
      about: { en: 'Put a spoon of curd into warm milk and watch the hours turn it into curd, then into a bubbly batter.',
               hi: 'गरम दूध में एक चम्मच दही डालो और घंटों में उसे दही बनते, फिर खमीर उठे घोल में बदलते देखो।' },
      subjects: 'evs 5 (food, good microbes), science 7-8 (fermentation)',
      config: '{ starter: boolean }',
      targets: ['starter', 'hour:0', 'hour:1', 'hour:2', 'hour:3', 'reset'],
      events: ['starter-in', 'warming', 'set', 'bubbles', 'sour', 'reset'],
      notes: 'The bowl is the same bowl all the way through: what changes is the milk, so the child sees that the microbes in the starter did the work. Without the starter nothing sets, which is the control the lab needs.',
    },
    css: `
.cc2-hit { cursor: pointer; }
.cc2-hit:focus-visible .cc2-plate { stroke: #02CFF9; stroke-width: 4; }
@keyframes cc2-bub { 0% { transform: translateY(0); opacity: .9; } 100% { transform: translateY(-10px); opacity: 0; } }
.cc2-bub { animation: cc2-bub 2.6s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .cc2-bub { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.starter != null && typeof c.starter !== 'boolean') e.push('starter must be true or false');
      return e;
    },

    keys() {
      return { targets: ['starter', 'hour:0', 'hour:1', 'hour:2', 'hour:3', 'reset'],
        events: ['starter-in', 'warming', 'set', 'bubbles', 'sour', 'reset'] };
    },

    demo: { starter: false },

    mount(root, config, api) {
      const c = config || {};
      let starter = !!c.starter;
      let hour = 0;

      function bowl() {
        let s = '';
        const cx = 185, cy = 152, rx = 96, ry = 34;
        s += '<ellipse cx="' + cx + '" cy="' + (cy + 26) + '" rx="' + (rx + 6) + '" ry="' + (ry + 6) + '" fill="#B9C0C8" opacity=".35"/>';
        s += '<path d="M' + (cx - rx) + ' ' + cy + ' q0 54 ' + rx + ' 54 q' + rx + ' 0 ' + rx + ' -54 z" fill="#DDE3E7" stroke="#8A9199" stroke-width="2.6"/>';
        s += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="#F7F9FA" stroke="#8A9199" stroke-width="2.4"/>';
        if (hour === 0) {
          s += '<ellipse cx="' + cx + '" cy="' + (cy + 3) + '" rx="' + (rx - 8) + '" ry="' + (ry - 6) + '" fill="#FFFFFF" stroke="#DCE4EA" stroke-width="1.6"/>';
        } else if (hour === 1) {
          s += '<ellipse cx="' + cx + '" cy="' + (cy + 3) + '" rx="' + (rx - 8) + '" ry="' + (ry - 6) + '" fill="#FFFDF4" stroke="#E6DFC8" stroke-width="1.6"/>';
          if (starter) s += '<circle cx="' + (cx - 20) + '" cy="' + (cy + 2) + '" r="7" fill="#FFF6DC" stroke="#DCCFA6" stroke-width="1.4"/><circle cx="' + (cx + 14) + '" cy="' + (cy + 6) + '" r="5" fill="#FFF6DC" stroke="#DCCFA6" stroke-width="1.2"/>';
        } else if (hour === 2) {
          s += '<ellipse cx="' + cx + '" cy="' + (cy + 3) + '" rx="' + (rx - 8) + '" ry="' + (ry - 6) + '" fill="#FBF7EA" stroke="#DCCFA6" stroke-width="2"/>';
          s += '<path d="M' + (cx - 30) + ' ' + (cy + 4) + ' q30 -8 60 0" stroke="#E4D9BE" stroke-width="2" fill="none"/>';
          s += '<path d="M' + (cx + 8) + ' ' + (cy - 12) + ' l6 22" stroke="#B9AC90" stroke-width="3.4" stroke-linecap="round"/>';
        } else {
          s += '<ellipse cx="' + cx + '" cy="' + (cy + 3) + '" rx="' + (rx - 8) + '" ry="' + (ry - 6) + '" fill="#F4EEDC" stroke="#D6C9A6" stroke-width="2"/>';
          for (let i = 0; i < 7; i++) {
            const bx = cx - 52 + i * 18, by = cy + 4 + (i % 3) * 6;
            s += '<g class="cc2-bub"><circle cx="' + bx + '" cy="' + by + '" r="' + (3 + (i % 3)) + '" fill="#FFFFFF" stroke="#D6C9A6" stroke-width="1.2"/></g>';
          }
        }
        s += '<path d="M' + (cx - rx + 16) + ' ' + (cy - 6) + ' q' + (rx - 30) + ' -10 ' + (rx - 16) + ' 0" stroke="#FFFFFF" stroke-width="4" fill="none" opacity=".7"/>';
        return s;
      }

      function scene() {
        let s = '<defs>';
        s += '<linearGradient id="cc2Wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDF6EA"/><stop offset="1" stop-color="#F2E6D2"/></linearGradient>';
        s += '<linearGradient id="cc2Brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6DFA4"/><stop offset=".45" stop-color="#DFBE6E"/><stop offset="1" stop-color="#B98F3F"/></linearGradient>';
        s += '<linearGradient id="cc2Wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCA968"/><stop offset="1" stop-color="#B0743A"/></linearGradient>';
        s += '</defs>';
        s += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#cc2Wall)"/>';
        s += '<rect x="0" y="92" width="150" height="10" rx="3" fill="#C99A5E" stroke="#8A5A2A" stroke-width="2"/>';
        s += '<path d="M26 92 v-40 h30 v40 z" fill="#E7EBEE" stroke="#8A9199" stroke-width="2.2"/>';
        s += '<path d="M26 60 q15 -16 30 0" fill="#DDE3E7" stroke="#8A9199" stroke-width="2"/>';
        s += '<rect x="70" y="64" width="30" height="28" rx="4" fill="#DDE3E7" stroke="#8A9199" stroke-width="2"/>';
        s += '<rect x="78" y="58" width="14" height="8" rx="2" fill="#8A9199"/>';
        s += '<rect x="0" y="336" width="' + W + '" height="' + (H - 336) + '" fill="#B0743A"/>';
        s += '<path d="M0 336 h' + W + '" stroke="#6E3F16" stroke-width="3"/>';
        for (let i = 0; i < 2; i++) s += '<path d="M0 ' + (350 + i * 16) + ' h' + W + '" stroke="#8A5A2A" stroke-width="1" opacity=".35"/>';
        s += bowl();
        // five choices, each standing on the counter in its own vessel, each named on the counter front
        s += '<g class="cc2-hit" data-key="starter" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'add a spoon of curd as the starter', hi: 'एक चम्मच दही जामन डालो' })) + '">';
        s += '<ellipse cx="50" cy="333" rx="26" ry="5" fill="#B9C0C8" opacity=".35"/>';
        s += '<path d="M28 310 q0 24 22 24 q22 0 22 -24 z" fill="#DDE3E7" stroke="' + (starter ? '#5F7C8C' : '#8A9199') + '" stroke-width="' + (starter ? 2.8 : 2.2) + '"/>';
        s += '<ellipse cx="50" cy="310" rx="22" ry="8" fill="#FFFDF4" stroke="#8A9199" stroke-width="2"/>';
        s += '<ellipse cx="50" cy="311" rx="15" ry="5" fill="' + (starter ? '#FFF6DC' : '#FBF6E4') + '" stroke="#E6DFC8" stroke-width="1.2"/>';
        s += '<path d="M62 306 q11 -14 17 -19" stroke="#8A9199" stroke-width="3.2" fill="none" stroke-linecap="round"/>';
        s += '<ellipse cx="81" cy="285" rx="7" ry="4" fill="#DDE3E7" stroke="#8A9199" stroke-width="1.6"/>';
        s += '<text x="50" y="352" text-anchor="middle" font-size="7.6" font-weight="800" fill="' + (starter ? '#FFE9B8' : '#FBEDE2') + '">' + esc(api.t({ en: 'a spoon of curd', hi: 'एक चम्मच दही' })) + '</text>';
        s += '</g>';
        // just milk: a glass of milk, no waiting at all
        s += '<g class="cc2-hit" data-key="hour:0" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'just milk, no waiting', hi: 'सिर्फ़ दूध, इंतज़ार नहीं' })) + '">';
        s += '<ellipse cx="128" cy="333" rx="18" ry="4" fill="#B9C0C8" opacity=".35"/>';
        s += '<path class="cc2-plate" d="M112 302 h32 l-3 32 h-26 z" fill="#EAF4FB" stroke="' + (hour === 0 ? '#5F7C8C' : '#8A9199') + '" stroke-width="' + (hour === 0 ? 2.8 : 2) + '"/>';
        s += '<path d="M113 312 h30 l-2 20 h-26 z" fill="#FFFDF4" stroke="#DCE4EA" stroke-width="1.4"/>';
        s += '<text x="128" y="352" text-anchor="middle" font-size="7.6" font-weight="800" fill="' + (hour === 0 ? '#FFE9B8' : '#FBEDE2') + '">' + esc(api.t({ en: 'just milk', hi: 'सिर्फ़ दूध' })) + '</text>';
        s += '</g>';
        // four hours: a clay pot
        s += '<g class="cc2-hit" data-key="hour:1" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'four hours', hi: 'चार घंटे' })) + '">';
        s += '<ellipse cx="205" cy="333" rx="24" ry="5" fill="#B9C0C8" opacity=".3"/>';
        s += '<path class="cc2-plate" d="M183 306 q-2 28 22 28 q24 0 22 -28 z" fill="#B4653E" stroke="' + (hour === 1 ? '#5E2C16' : '#7E3F22') + '" stroke-width="' + (hour === 1 ? 2.8 : 2) + '"/>';
        s += '<ellipse cx="205" cy="306" rx="22" ry="7" fill="#C97B52" stroke="#7E3F22" stroke-width="1.8"/>';
        s += '<ellipse cx="205" cy="307" rx="16" ry="4.5" fill="#FBF6E4" stroke="#DCCFA6" stroke-width="1.2"/>';
        s += '<text x="205" y="352" text-anchor="middle" font-size="7.6" font-weight="800" fill="' + (hour === 1 ? '#FFE9B8' : '#FBEDE2') + '">' + esc(api.t({ en: '4 hours', hi: '४ घंटे' })) + '</text>';
        s += '</g>';
        // eight hours: a steel bowl
        s += '<g class="cc2-hit" data-key="hour:2" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'eight hours', hi: 'आठ घंटे' })) + '">';
        s += '<ellipse cx="272" cy="333" rx="26" ry="5" fill="#B9C0C8" opacity=".35"/>';
        s += '<path class="cc2-plate" d="M246 308 q0 26 26 26 q26 0 26 -26 z" fill="#DDE3E7" stroke="' + (hour === 2 ? '#5F7C8C' : '#8A9199') + '" stroke-width="' + (hour === 2 ? 2.8 : 2.2) + '"/>';
        s += '<ellipse cx="272" cy="308" rx="26" ry="8" fill="#F7F9FA" stroke="#8A9199" stroke-width="2"/>';
        s += '<ellipse cx="272" cy="309" rx="19" ry="5" fill="#FBF7EA" stroke="#DCCFA6" stroke-width="1.4"/>';
        s += '<text x="272" y="352" text-anchor="middle" font-size="7.6" font-weight="800" fill="' + (hour === 2 ? '#FFE9B8' : '#FBEDE2') + '">' + esc(api.t({ en: '8 hours', hi: '८ घंटे' })) + '</text>';
        s += '</g>';
        // twelve hours: a tall glass jar with bubbles in it
        s += '<g class="cc2-hit" data-key="hour:3" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'twelve hours', hi: 'बारह घंटे' })) + '">';
        s += '<ellipse cx="336" cy="333" rx="18" ry="4" fill="#B9C0C8" opacity=".3"/>';
        s += '<path class="cc2-plate" d="M318 298 h36 v32 q0 4 -6 4 h-24 q-6 0 -6 -4 z" fill="#EAF4FB" fill-opacity=".75" stroke="' + (hour === 3 ? '#5F7C8C' : '#8A9199') + '" stroke-width="' + (hour === 3 ? 2.8 : 2) + '"/>';
        s += '<path d="M319 308 h34 v22 q0 2 -4 2 h-26 q-4 0 -4 -2 z" fill="#F4EEDC" stroke="#D6C9A6" stroke-width="1.2"/>';
        s += '<circle cx="326" cy="316" r="2.6" fill="#FFFFFF" stroke="#D6C9A6" stroke-width="1"/>';
        s += '<circle cx="343" cy="322" r="2" fill="#FFFFFF" stroke="#D6C9A6" stroke-width="1"/>';
        s += '<rect x="315" y="292" width="42" height="7" rx="2" fill="#B98F3F" stroke="#7A5A18" stroke-width="1.4"/>';
        s += '<text x="336" y="352" text-anchor="middle" font-size="7.6" font-weight="800" fill="' + (hour === 3 ? '#FFE9B8' : '#FBEDE2') + '">' + esc(api.t({ en: '12 hours', hi: '१२ घंटे' })) + '</text>';
        s += '</g>';
        s += '<g class="cc2-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="cc2-plate" x="296" y="14" width="64" height="24" rx="4" fill="url(#cc2Wood)" stroke="#6E3F16" stroke-width="2"/>';
        s += '<path d="M298 19 h60" stroke="#F5D2A6" stroke-width="1.2" opacity=".8"/>';
        s += '<text x="328" y="31" text-anchor="middle" font-size="10.5" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text>';
        s += '</g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A steel bowl of milk on a counter, a spoon of curd, and hour plates for four, eight and twelve hours', hi: 'काउंटर पर दूध का स्टील का कटोरा, एक चम्मच दही, और चार, आठ, बारह घंटे की प्लेटें' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div class="cc2-wrap" style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();
      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { starter = !!c.starter; hour = 0; api.emit('reset'); draw(); return; }
        if (k === 'starter') {
          if (!api.allowed('starter')) { api.nudge('starter'); return; }
          starter = !starter; draw();
          if (starter) { api.emit('starter-in'); api.record(api.t({ en: 'A spoon of curd goes in: those microbes will do the work.', hi: 'एक चम्मच दही डाला: यही सूक्ष्मजीव काम करेंगे।' })); }
          return;
        }
        if (k.indexOf('hour:') === 0) {
          if (!api.allowed(k)) { api.nudge(k); return; }
          hour = Number(k.slice(5)); draw();
          if (hour === 1) { api.emit('warming'); api.record(api.t({ en: 'Four hours in the warm: the milk is warmer but still thin.', hi: 'चार घंटे गरमी में: दूध गरम है पर अभी पतला है।' })); }
          if (hour === 2) {
            if (starter) { api.emit('set'); api.record(api.t({ en: 'Eight hours in the warm: the milk has set into curd.', hi: 'आठ घंटे गरमी में: दूध दही बन गया।' })); }
            else api.nudge(api.t({ en: 'Nothing sets. Without the spoon of curd there are no microbes to do the work.', hi: 'कुछ नहीं जमता। चम्मच भर दही के बिना काम करने वाले सूक्ष्मजीव नहीं हैं।' }));
          }
          if (hour === 3) { api.emit('bubbles'); api.emit('sour'); api.record(api.t({ en: 'Twelve hours: bubbles rise and it smells sour. The same microbes make idli and dosa batter.', hi: 'बारह घंटे: बुलबुले उठते हैं और खट्टी बू आती है। यही सूक्ष्मजीव इडली-डोसा का घोल बनाते हैं।' })); }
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
