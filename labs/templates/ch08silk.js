// NetCyberAI Labs: the silkworm's four stages on a ring - eggs on a mulberry leaf, the larva that eats, the cocoon it
// winds round itself, and the moth that comes out and lays eggs again. Tap the stage that comes next; the ring shows
// that the cycle starts over. Each stage draws the real thing: dots on a leaf, a segmented caterpillar on a nibbled
// leaf, a wound cocoon on a twig, a moth with its wings open.
// Config: { start: 'eggs' }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const CYCLE = ['eggs', 'larva', 'cocoon', 'moth'];
  const NAME = {
    eggs: { en: 'eggs', hi: 'अंडे' },
    larva: { en: 'larva', hi: 'लार्वा' },
    cocoon: { en: 'cocoon', hi: 'कोकून' },
    moth: { en: 'moth', hi: 'पतंगा' },
  };
  const SAY = {
    eggs: { en: 'A moth lays tiny eggs on a mulberry leaf.', hi: 'पतंगा शहतूत की पत्ती पर छोटे अंडे देता है।' },
    larva: { en: 'The egg hatches into a larva that eats leaf after leaf.', hi: 'अंडे से लार्वा निकलता है जो पत्ती पर पत्ती खाता है।' },
    cocoon: { en: 'The larva winds silk round itself and becomes a cocoon.', hi: 'लार्वा अपने चारों तरफ़ रेशम लपेटकर कोकून बन जाता है।' },
    moth: { en: 'A moth comes out of the cocoon and the cycle starts again.', hi: 'कोकून से पतंगा निकलता है और चक्र फिर शुरू होता है।' },
  };
  const AT = { eggs: [86, 128], larva: [284, 128], cocoon: [284, 262], moth: [86, 262] };

  NCA_T.register({
    id: 'ch08silk',
    meta: {
      colour: '#8B3DFF',
      tier: 'mid',
      name: { en: 'The silkworm cycle', hi: 'रेशम के कीड़े का चक्र' },
      about: { en: 'Eggs, larva, cocoon, moth, and back to eggs. Find the next stage of the silkworm and watch it happen.',
               hi: 'अंडे, लार्वा, कोकून, पतंगा, और फिर अंडे। रेशम के कीड़े का अगला कदम ढूँढो और उसे होते देखो।' },
      subjects: 'evs 4-6 (clothes, animals), science 6-7 (life cycles)',
      config: "{ start: 'eggs' }",
      targets: ['stage:*', 'reset'],
      events: ['grown:*', 'wrong:*', 'complete', 'reset'],
      notes: 'The four stages are drawn as four different things, not four cards. The order is the animal\u2019s life cycle, held in the template, so a config cannot start at the cocoon.',
    },
    css: `
.sk-hit { cursor: pointer; }
.sk-hit:focus-visible .sk-ring { stroke: #02CFF9; stroke-width: 3.4; }
@keyframes skCrawl { 0%,100% { transform: translateX(0) } 50% { transform: translateX(6px) } }
.sk-crawl { animation: skCrawl 2.2s ease-in-out infinite; }
@keyframes skFlap { 0%,100% { transform: scaleX(1) } 50% { transform: scaleX(.82) } }
.sk-flap { animation: skFlap 1.4s ease-in-out infinite; transform-origin: 0 0; }
@media (prefers-reduced-motion: reduce) { .sk-crawl, .sk-flap { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.start !== undefined && c.start !== 'eggs') e.push("start must be 'eggs': the cycle begins with the eggs");
      return e;
    },

    keys() {
      return { targets: CYCLE.map((k) => 'stage:' + k).concat(['reset']),
        events: CYCLE.map((k) => 'grown:' + k).concat(CYCLE.map((k) => 'wrong:' + k), ['complete', 'reset']) };
    },

    demo: { start: 'eggs' },

    mount(root, config, api) {
      let done = [];

      function anim(cls, inner) { return '<g class="' + cls + '">' + inner + '</g>'; }
      function art(id, live) {
        let s = '';
        if (id === 'eggs') {
          s += '<path d="M-26 14 q16 -24 34 -8 q12 10 20 2" fill="#DDEAC4" stroke="#6E8A4A" stroke-width="1.6"/>';
          s += '<path d="M-26 14 q18 8 32 2" fill="none" stroke="#6E8A4A" stroke-width="1.2"/>';
          for (let i = 0; i < 9; i++) s += '<ellipse cx="' + (-16 + (i % 5) * 8) + '" cy="' + (-6 + Math.floor(i / 5) * 7) + '" rx="3.2" ry="2.2" fill="#FBF3D8" stroke="#C9A34A" stroke-width="0.9"/>';
        } else if (id === 'larva') {
          s += '<path d="M-28 18 q18 8 36 0" fill="none" stroke="#6E8A4A" stroke-width="2"/>';
          s += '<path d="M-28 18 q-2 -8 6 -8" fill="none" stroke="#6E8A4A" stroke-width="1.6"/>';
          let worm = '';
          for (let i = 0; i < 5; i++) worm += '<circle cx="' + (-18 + i * 9) + '" cy="' + (2 - i * 1.4) + '" r="6.4" fill="#F3E2C6" stroke="#B99B4E" stroke-width="1.4"/>';
          worm += '<circle cx="20" cy="-5" r="6.8" fill="#F3E2C6" stroke="#B99B4E" stroke-width="1.4"/>';
          worm += '<circle cx="22" cy="-7" r="1.3" fill="#3B2410"/>';
          for (let i = 0; i < 4; i++) worm += '<path d="M' + (-16 + i * 9) + ' 9 v5" stroke="#B99B4E" stroke-width="1.4"/>';
          s += anim(live ? 'sk-crawl' : '', worm);
        } else if (id === 'cocoon') {
          s += '<path d="M-26 -26 q22 6 44 -4" fill="none" stroke="#8A6B3A" stroke-width="2.6"/>';
          s += '<path d="M-6 -24 v8" stroke="#8A6B3A" stroke-width="1.4"/>';
          s += '<ellipse cx="0" cy="6" rx="15" ry="20" fill="#FBF1D3" stroke="#C9A34A" stroke-width="1.8"/>';
          for (let i = 0; i < 5; i++) s += '<path d="M-12 ' + (-10 + i * 8) + ' q12 6 24 0" fill="none" stroke="#E0C98A" stroke-width="1.1"/>';
          s += '<path d="M0 -14 q8 20 0 40" fill="none" stroke="#E0C98A" stroke-width="1.1"/>';
        } else {
          const wings = '<path d="M-3 -2 q-22 -20 -26 -2 q-2 12 26 6 z" fill="#EFE9FB" stroke="#6D28D9" stroke-width="1.8"/>'
            + '<path d="M3 -2 q22 -20 26 -2 q2 12 -26 6 z" fill="#EFE9FB" stroke="#6D28D9" stroke-width="1.8"/>'
            + '<path d="M-3 4 q-16 12 -18 2 q-1 -8 18 -4 z" fill="#D9CBF2" stroke="#6D28D9" stroke-width="1.4"/>'
            + '<path d="M3 4 q16 12 18 2 q1 -8 -18 -4 z" fill="#D9CBF2" stroke="#6D28D9" stroke-width="1.4"/>';
          s += anim(live ? 'sk-flap' : '', wings);
          s += '<ellipse cx="0" cy="3" rx="4.2" ry="11" fill="#8B6B3A" stroke="#5B3A1E" stroke-width="1.4"/>';
          s += '<circle cx="-1.6" cy="-7" r="1.3" fill="#3B2410"/><circle cx="1.6" cy="-7" r="1.3" fill="#3B2410"/>';
          s += '<path d="M0 -8 q-7 -9 -11 -10 M0 -8 q7 -9 11 -10" fill="none" stroke="#5B3A1E" stroke-width="1.4"/>';
        }
        return s;
      }
      function scene() {
        let s = '<defs>' + '<linearGradient id="skBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6F2FD"/><stop offset="1" stop-color="#EDE6FA"/></linearGradient>' + '</defs>';
        s += '<rect width="' + W + '" height="' + H + '" fill="url(#skBg)"/>';
        s += '<text x="14" y="24" font-size="11" font-weight="800" fill="#4A1E8C">' + esc(api.t({ en: 'the silkworm, round and round', hi: 'रेशम का कीड़ा, गोल-गोल' })) + '</text>';
        // the ring of arrows
        s += '<path d="M126 112 q60 -40 122 4" fill="none" stroke="#C4B0E8" stroke-width="2.6" stroke-dasharray="6 6"/>';
        s += '<path d="M330 140 q34 60 -4 116" fill="none" stroke="#C4B0E8" stroke-width="2.6" stroke-dasharray="6 6"/>';
        s += '<path d="M312 288 q-70 34 -132 4" fill="none" stroke="#C4B0E8" stroke-width="2.6" stroke-dasharray="6 6"/>';
        s += '<path d="M64 274 q-32 -60 4 -116" fill="none" stroke="#C4B0E8" stroke-width="2.6" stroke-dasharray="6 6"/>';
        CYCLE.forEach((id) => {
          const p = AT[id];
          const n = done.indexOf(id);
          const live = n >= 0 && n === done.length - 1;
          s += '<g class="sk-hit" data-key="stage:' + id + '" role="button" tabindex="0" aria-label="' + esc(api.t(NAME[id])) + '">';
          s += '<circle class="sk-ring" cx="' + p[0] + '" cy="' + p[1] + '" r="40" fill="transparent"/>';
          s += '<g transform="translate(' + p[0] + ',' + p[1] + ')">' + art(id, live) + '</g>';
          s += '<text x="' + p[0] + '" y="' + (p[1] + 50) + '" text-anchor="middle" font-size="10.5" font-weight="800" fill="#4A1E8C">' + esc(api.t(NAME[id])) + '</text>';
          if (n >= 0) s += '<circle cx="' + (p[0] + 30) + '" cy="' + (p[1] - 30) + '" r="9" fill="#6D28D9"/>' +
            '<text x="' + (p[0] + 30) + '" y="' + (p[1] - 26) + '" text-anchor="middle" font-size="11" font-weight="800" fill="#FFFFFF">' + (n + 1) + '</text>';
          s += '</g>';
        });
        s += '<g class="sk-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="sk-ring" x="288" y="4" width="70" height="22" rx="5" fill="#DCA968" stroke="#6E3F16" stroke-width="1.8"/>';
        s += '<text x="323" y="19" text-anchor="middle" font-size="10" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        s += '<text x="185" y="196" text-anchor="middle" font-size="10" font-weight="800" fill="#4A1E8C">' + esc(api.t({ en: 'mulberry', hi: 'शहतूत' })) + '</text>';
        s += '<text x="185" y="212" text-anchor="middle" font-size="9.5" fill="#6B5A8A">' + esc(api.t({ en: 'the leaf it eats', hi: 'जो पत्ती वह खाता है' })) + '</text>';
        s += '<rect x="14" y="336" width="342" height="40" rx="6" fill="#FFFDF9" stroke="#C4B0E8" stroke-width="1.6"/>';
        s += '<text x="24" y="352" font-size="10" font-weight="800" fill="#4A1E8C">' + esc(api.t({ en: 'stages found: ' + done.length + ' of 4', hi: 'कदम मिले: 4 में से ' + done.length })) + '</text>';
        s += '<text x="24" y="368" font-size="9.5" fill="#5A4A7A">' + esc(api.t({ en: 'Tap the stage that comes next.', hi: 'जो कदम अगला है उसे दबाओ।' })) + '</text>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'Four stages of the silkworm on a ring: eggs on a leaf, a caterpillar, a cocoon on a twig, and a moth with open wings',
            hi: 'रेशम के कीड़े के चार कदम एक घेरे में: पत्ती पर अंडे, लार्वा, टहनी पर कोकून और खुली पंखों वाला पतंगा' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { done = []; draw(); api.emit('reset'); return; }
        if (k.indexOf('stage:') !== 0) return;
        const id = k.slice(6);
        if (!api.allowed(k)) { api.nudge(k); return; }
        if (done.indexOf(id) >= 0) { api.nudge(api.t({ en: 'That stage is already found.', hi: 'वह कदम मिल चुका है।' })); return; }
        const want = CYCLE[done.length];
        if (id !== want) {
          api.emit('wrong:' + id);
          api.nudge(api.t({ en: 'Not yet. What has to happen before this one?', hi: 'अभी नहीं। इससे पहले क्या होता है?' }));
          return;
        }
        done.push(id); draw();
        api.emit('grown:' + id);
        api.record(api.t(SAY[id]));
        if (done.length === 4) { api.emit('complete'); api.celebrate(); }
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
