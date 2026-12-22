// NetCyberAI Labs: the music room. Four instruments stand on the floor: a drum, a flute, a sitar and a clay pot. Tap
// one and it plays: the drum skins beat, the flute holes light up one after another, the sitar strings shiver, the pot
// rings, and a dancer in the corner sways in time. Each instrument carries the name of the dance or the music it
// belongs with.
// Config: { instruments: [four names] }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const INST = {
    drum: { x: 70, name: { en: 'the drum', hi: 'ढोल' }, with: { en: 'beats for folk dance', hi: 'लोक नाच का साथ' } },
    flute: { x: 152, name: { en: 'the flute', hi: 'बाँसुरी' }, with: { en: 'goes with Krishna and with folk songs', hi: 'कृष्ण और लोकगीतों के साथ' } },
    sitar: { x: 232, name: { en: 'the sitar', hi: 'सितार' }, with: { en: 'plays Hindustani classical music', hi: 'हिंदुस्तानी शास्त्रीय संगीत' } },
    pot: { x: 316, name: { en: 'the clay pot', hi: 'घटम' }, with: { en: 'is played in Carnatic music of the south', hi: 'दक्षिण के कर्नाटक संगीत में बजता है' } },
  };
  const ALL = ['drum', 'flute', 'sitar', 'pot'];

  NCA_T.register({
    id: 'musicroom',
    meta: {
      colour: '#0F766E',
      tier: 'mid',
      name: { en: 'The music room', hi: 'संगीत का कमरा' },
      about: { en: 'Four instruments, four sounds of India. Tap one to play it and see how it makes its sound.',
               hi: 'चार वाद्य, भारत की चार आवाज़ें। किसी को दबाओ, वह बजे और देखो वह आवाज़ कैसे बनाता है।' },
      subjects: 'evs 4-6 (diversity, sound), music 4-7 (instruments of India)',
      config: '{ instruments: [four names] }',
      targets: ['play:drum', 'play:flute', 'play:sitar', 'play:pot', 'reset'],
      events: ['played:drum', 'played:flute', 'played:sitar', 'played:pot', 'all-played', 'reset'],
      notes: 'Each instrument makes its sound in a different way - a stretched skin, a column of air, a plucked string, a struck pot - and the animation shows that way, not a generic shake. The four are drawn in different shapes and colours so the picture alone tells them apart.',
    },
    css: `
.mr-hit { cursor: pointer; }
.mr-hit:focus-visible .mr-ring { stroke: #02CFF9; stroke-width: 3.4; }
@keyframes mrBeat { 0%,100% { transform: scale(1) } 40% { transform: scale(1.12) } }
.mr-beat { animation: mrBeat .5s ease-in-out infinite; transform-origin: 70px 250px; }
@keyframes mrShiver { 0%,100% { transform: translateX(0) } 50% { transform: translateX(1.6px) } }
.mr-shiver { animation: mrShiver .18s linear infinite; }
@keyframes mrRing { 0%,100% { opacity: .25; r: 10 } 50% { opacity: .9; r: 16 } }
.mr-ring { animation: mrRing .7s ease-in-out infinite; }
@keyframes mrSway { 0%,100% { transform: rotate(-4deg) } 50% { transform: rotate(4deg) } }
.mr-sway { animation: mrSway 1.1s ease-in-out infinite; transform-origin: 320px 300px; }
@media (prefers-reduced-motion: reduce) { .mr-beat, .mr-shiver, .mr-ring, .mr-sway { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.instruments !== undefined) {
        if (!Array.isArray(c.instruments) || c.instruments.length !== 4) e.push('instruments must list exactly the four instruments in the room');
        else {
          const seen = {};
          c.instruments.forEach((k) => {
            if (ALL.indexOf(k) < 0) e.push('unknown instrument "' + k + '": use drum, flute, sitar, pot');
            if (seen[k]) e.push('"' + k + '" is listed twice');
            seen[k] = 1;
          });
        }
      }
      return e;
    },

    keys() {
      return { targets: ALL.map((k) => 'play:' + k).concat(['reset']), events: ALL.map((k) => 'played:' + k).concat(['all-played', 'reset']) };
    },

    demo: { instruments: ['drum', 'flute', 'sitar', 'pot'] },

    mount(root, config, api) {
      const list = (config && Array.isArray(config.instruments) && config.instruments.length === 4) ? config.instruments : ALL.slice();
      const played = {};
      let on = null;

      function art(k, live) {
        let g = '';
        if (k === 'drum') {
          g += '<g class="' + (live ? 'mr-beat' : '') + '">';
          g += '<path d="M40 246 q30 -12 60 0 v44 q-30 12 -60 0 z" fill="#B4652A" stroke="#7A3F14" stroke-width="2"/>';
          g += '<ellipse cx="70" cy="246" rx="30" ry="10" fill="#F3E2C6" stroke="#7A3F14" stroke-width="2"/>';
          g += '<ellipse cx="70" cy="290" rx="30" ry="9" fill="#8F4A1C" stroke="#7A3F14" stroke-width="2"/>';
          g += '</g>';
        } else if (k === 'flute') {
          g += '<g transform="rotate(-10 150 276)">';
          g += '<rect x="108" y="268" width="84" height="13" rx="6.5" fill="#E0B96A" stroke="#8A6320" stroke-width="2"/>';
          for (let i = 0; i < 6; i++) g += '<circle cx="' + (126 + i * 12) + '" cy="274.5" r="2.6" fill="' + (live ? '#FFF3C4' : '#8A6320') + '"/>';
          g += '</g>';
        } else if (k === 'sitar') {
          g += '<path d="M232 200 v78" stroke="#7A3F14" stroke-width="6" stroke-linecap="round"/>';
          g += '<path d="M226 196 q6 -10 12 0" fill="none" stroke="#7A3F14" stroke-width="4"/>';
          g += '<ellipse cx="232" cy="286" rx="22" ry="19" fill="#D9A94E" stroke="#7A3F14" stroke-width="2"/>';
          g += '<circle cx="232" cy="286" r="7" fill="#8A6320"/>';
          g += '<g class="' + (live ? 'mr-shiver' : '') + '">';
          for (let i = 0; i < 4; i++) g += '<path d="M' + (228 + i * 2.4) + ' 202 v76" stroke="#F3E2C6" stroke-width="1.1"/>';
          g += '</g>';
          // the curved frets that make a sitar a sitar
          for (let i = 0; i < 6; i++) {
            const y = 210 + i * 10;
            g += '<path d="M225 ' + y + ' q7 -3 14 0" fill="none" stroke="#5B3A1E" stroke-width="1.8" stroke-linecap="round"/>';
          }
        } else {
          g += '<path d="M300 296 q-20 0 -20 -22 q0 -24 24 -26 q24 2 24 26 q0 22 -20 22 z" fill="#C97B4A" stroke="#7A3F14" stroke-width="2"/>';
          g += '<ellipse cx="304" cy="250" rx="24" ry="8" fill="#8F4A1C" stroke="#7A3F14" stroke-width="2"/>';
          if (live) g += '<circle class="mr-ring" cx="304" cy="248" r="12" fill="none" stroke="#0F766E" stroke-width="2"/>';
        }
        return g;
      }
      function scene() {
        let s = '<rect width="' + W + '" height="' + H + '" fill="#EFF7F4"/>';
        s += '<rect x="0" y="300" width="' + W + '" height="85" fill="#D9CBB4"/>';
        s += '<path d="M0 300 h' + W + '" stroke="#B7A78C" stroke-width="2"/>';
        s += '<text x="14" y="22" font-size="10.5" font-weight="800" fill="#0B4F49">' + esc(api.t({ en: 'the music room', hi: 'संगीत का कमरा' })) + '</text>';
        list.forEach((k) => {
          const live = on === k;
          s += '<g class="mr-hit" data-key="play:' + k + '" role="button" tabindex="0" aria-label="' + esc(api.t(INST[k].name)) + '">';
          s += '<rect class="mr-ring" x="' + (INST[k].x - 40) + '" y="192" width="80" height="112" fill="transparent"/>';
          s += art(k, live);
          s += '<text x="' + INST[k].x + '" y="326" text-anchor="middle" font-size="9.5" font-weight="800" fill="#4A3A24">' + esc(api.t(INST[k].name)) + '</text>';
          if (played[k]) s += '<circle cx="' + (INST[k].x + 26) + '" cy="206" r="7" fill="#0F766E"/><path d="M' + (INST[k].x + 23) + ' 206 l2 3 l4 -5" fill="none" stroke="#fff" stroke-width="1.6"/>';
          s += '</g>';
        });
        // the dancer, swaying while something plays
        s += '<g class="' + (on ? 'mr-sway' : '') + '">';
        s += '<circle cx="300" cy="96" r="11" fill="#F2C9A0" stroke="#9A6B45" stroke-width="1.8"/>';
        s += '<path d="M300 107 v22" stroke="#9A6B45" stroke-width="2.4"/>';
        s += '<path d="M300 112 q-18 -6 -22 -20 M300 112 q18 -6 22 -20" fill="none" stroke="#9A6B45" stroke-width="2.4" stroke-linecap="round"/>';
        s += '<path d="M300 129 l-16 26 q16 8 32 0 z" fill="#D94F70" stroke="#8A2440" stroke-width="1.8"/>';
        s += '<path d="M292 158 v16 M308 158 v16" stroke="#9A6B45" stroke-width="2.4" stroke-linecap="round"/>';
        s += '</g>';
        s += '<text x="300" y="188" text-anchor="middle" font-size="9" font-weight="700" fill="#7A8B85">' + esc(api.t({ en: 'the dancer', hi: 'नर्तक' })) + '</text>';
        if (on) {
          s += '<rect x="14" y="338" width="342" height="34" rx="6" fill="#FFFFFF" stroke="#9CC7BF" stroke-width="1.6"/>';
          s += '<text x="24" y="352" font-size="10" font-weight="800" fill="#0B4F49">' + esc(api.t(INST[on].name)) + '</text>';
          s += '<text x="24" y="365" font-size="9.5" fill="#2F5C56">' + esc(api.t(INST[on].with)) + '</text>';
        } else {
          s += '<text x="185" y="358" text-anchor="middle" font-size="10" font-weight="700" fill="#7A8B85">' + esc(api.t({ en: 'tap an instrument to hear it', hi: 'वाद्य दबाओ और सुनो' })) + '</text>';
        }
        s += '<g data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect x="290" y="40" width="70" height="22" rx="5" fill="#D7EDE8" stroke="#0F766E" stroke-width="1.6"/>';
        s += '<text x="325" y="55" text-anchor="middle" font-size="9.5" font-weight="800" fill="#0B4F49">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A drum, a flute, a sitar and a clay pot on the floor of a music room, with a dancer', hi: 'संगीत के कमरे में ढोल, बाँसुरी, सितार और घटम, और एक नाचता हुआ चित्र' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { Object.keys(played).forEach((x) => delete played[x]); on = null; draw(); api.emit('reset'); return; }
        if (k.indexOf('play:') !== 0) return;
        const id = k.slice(5);
        if (on === id) { api.nudge(api.t({ en: 'That one is already playing. Try another.', hi: 'यह बज रहा है। दूसरा आज़माओ।' })); return; }
        on = id; played[id] = true; draw();
        api.emit('played:' + id);
        api.record(api.t({
          en: 'The ' + INST[id].name.en + ' ' + INST[id].with.en + '.',
          hi: INST[id].name.hi + ': ' + INST[id].with.hi + '।',
        }));
        if (Object.keys(played).length === 4) { api.emit('all-played'); api.celebrate(); }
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
