// NetCyberAI Labs: the blue planet. A globe with five ocean patches and three land masses; tapping an ocean names it,
// and the counter says how many of the five are found. Spinning the globe shows that the blue goes all the way round.
// Config: { oceans: [ids] }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const O = {
    arctic: { name: { en: 'Arctic Ocean', hi: 'आर्कटिक महासागर' }, at: [185, 62] },
    pacific: { name: { en: 'Pacific Ocean', hi: 'प्रशांत महासागर' }, at: [96, 158] },
    atlantic: { name: { en: 'Atlantic Ocean', hi: 'अटलांटिक महासागर' }, at: [162, 176] },
    indian: { name: { en: 'Indian Ocean', hi: 'हिंद महासागर' }, at: [228, 214] },
    southern: { name: { en: 'Southern Ocean', hi: 'दक्षिणी महासागर' }, at: [185, 268] },
  };
  const ALL = Object.keys(O);

  NCA_T.register({
    id: 'ch10globe',
    meta: {
      colour: '#0369A1', tier: 'mid',
      name: { en: 'Find the five oceans', hi: 'पाँच महासागर ढूँढो' },
      about: { en: 'Tap each blue patch on the globe to name the five oceans, and spin it to see how much of the Earth is water.',
               hi: 'ग्लोब पर हर नीले हिस्से को दबाकर पाँच महासागरों के नाम जानो, और घुमाकर देखो कि पृथ्वी का कितना हिस्सा पानी है।' },
      subjects: 'evs 4-6 (earth, water)',
      config: '{ oceans: [ids] }',
      targets: ['ocean:*', 'spin'],
      events: ['found:*', 'spun', 'all-found'],
      notes: 'The five oceans are five separate patches on one globe, so a child tells them apart by where they sit, not by reading five cards. The counter gives the size of the job.',
    },
    css: `
.og-hit { cursor: pointer; }
.og-hit:focus-visible .og-ring { stroke: #02CFF9; stroke-width: 3.4; }
@keyframes ogTurn { 0% { transform: translateX(0) } 100% { transform: translateX(-26px) } }
.og-spin { animation: ogTurn 2.4s ease-in-out infinite alternate; }
@media (prefers-reduced-motion: reduce) { .og-spin { animation: none; } }
`,
    validate(config) {
      const e = [];
      const c = config || {};
      if (c.oceans !== undefined) {
        if (!Array.isArray(c.oceans) || c.oceans.length < 2) e.push('oceans must list at least two oceans');
        else c.oceans.forEach((id) => { if (!O[id]) e.push('ocean ' + id + ' is not on the globe'); });
      }
      return e;
    },
    keys(config) {
      const list = (config && Array.isArray(config.oceans) && config.oceans.length) ? config.oceans : ALL;
      return { targets: list.map((id) => 'ocean:' + id).concat(['spin']),
               events: list.map((id) => 'found:' + id).concat(['spun', 'all-found']) };
    },
    demo: { oceans: ALL.slice() },

    mount(root, config, api) {
      const list = (config && Array.isArray(config.oceans) && config.oceans.length) ? config.oceans.slice() : ALL.slice();
      const found = {};
      let spun = false;

      function scene() {
        const n = Object.keys(found).length;
        let s = '<rect width="' + W + '" height="' + H + '" fill="#EEF4F8"/>';
        s += '<text x="14" y="24" font-size="11" font-weight="800" fill="#0B3E62">' + esc(api.t({ en: 'the blue planet', hi: 'नीला ग्रह' })) + '</text>';
        s += '<circle cx="185" cy="166" r="112" fill="#2E6EA6" stroke="#8FB6D6" stroke-width="2.4"/>';
        s += '<g class="og-spin">';
        s += '<path d="M120 108 q34 -22 62 -4 q18 12 -6 26 q-30 14 -52 -4 q-14 -10 -4 -18 z" fill="#3F8F5B"/>';
        s += '<path d="M196 132 q40 -10 62 12 q10 26 -14 34 q-34 8 -46 -14 q-8 -22 -2 -32 z" fill="#3F8F5B"/>';
        s += '<path d="M150 196 q26 -8 40 10 q6 26 -16 30 q-26 2 -30 -18 q-2 -16 6 -22 z" fill="#3F8F5B"/>';
        s += '</g>';
        list.forEach((id) => {
          const p = O[id].at, on = !!found[id];
          s += '<g class="og-hit" data-key="ocean:' + id + '" role="button" tabindex="0" aria-label="' + esc(api.t(O[id].name)) + '">';
          s += '<circle class="og-ring" cx="' + p[0] + '" cy="' + p[1] + '" r="24" fill="' + (on ? 'rgba(255,210,63,.45)' : 'transparent') + '" stroke="' + (on ? '#FFD23F' : 'none') + '" stroke-width="2"/>';
          s += '<text x="' + p[0] + '" y="' + (p[1] + 4) + '" text-anchor="middle" font-size="10" font-weight="800" fill="#FFFDF9">' + esc(on ? api.t(O[id].name) : '?') + '</text>';
          s += '</g>';
        });
        s += '<g class="og-hit" data-key="spin" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'spin the globe', hi: 'ग्लोब घुमाओ' })) + '">';
        s += '<rect x="252" y="4" width="106" height="24" rx="5" fill="#DCA968" stroke="#6E3F16" stroke-width="1.8"/>';
        s += '<text x="305" y="20" text-anchor="middle" font-size="10" font-weight="800" fill="#3B2410">' + esc(api.t({ en: 'spin the globe', hi: 'ग्लोब घुमाओ' })) + '</text></g>';
        s += '<rect x="14" y="318" width="342" height="52" rx="6" fill="#FFFDF9" stroke="#9CBFDC" stroke-width="1.6"/>';
        s += '<text x="24" y="338" font-size="10.5" font-weight="800" fill="#0B3E62">' + esc(api.t({ en: 'oceans found: ' + n + ' of ' + list.length, hi: 'मिले महासागर: ' + list.length + ' में से ' + n })) + '</text>';
        s += '<text x="24" y="356" font-size="9.5" fill="#2F5C56">' + esc(api.t({ en: 'Tap a blue patch to name it. Nearly three parts in four of the globe are water.',
          hi: 'नाम जानने के लिए नीला हिस्सा दबाओ। ग्लोब के करीब चार में से तीन हिस्से पानी हैं।' })) + '</text>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A globe with green land masses and five blue ocean patches, each marked with a question mark until it is tapped',
            hi: 'हरे ज़मीन के हिस्सों और पाँच नीले महासागरों वाला ग्लोब, हर एक पर दबाने तक प्रश्नचिह्न' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (!api.allowed(k)) { api.nudge(k); return; }
        if (k === 'spin') {
          spun = true; api.record(api.t({ en: 'Spun the globe: the blue goes all the way round.', hi: 'ग्लोब घुमाया: नीला हिस्सा चारों ओर है।' }));
          api.emit('spun'); draw(); return;
        }
        const id = k.slice(6);
        if (found[id]) return;
        found[id] = true;
        api.record(api.t({ en: 'Found the ' + O[id].name.en + '.', hi: O[id].name.hi + ' मिला।' }));
        draw();
        api.emit('found:' + id);
        if (Object.keys(found).length === list.length) api.emit('all-found');
      });
      root.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { const g = e.target.closest('[data-key]'); if (g) { e.preventDefault(); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); } } });
      return { destroy() {} };
    },
  });
})();
