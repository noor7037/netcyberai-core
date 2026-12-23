// NetCyberAI Labs: the balloon air rocket. A balloon is taped to a straw on a string. Blow it up, let it go, and it
// shoots along the string: the air rushes out one way and the balloon is pushed the other way. More air, longer run.
// Config: { puffs: 3 }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const X0 = 62, STEP = 90;

  NCA_T.register({
    id: 'balloonrocket',
    meta: {
      colour: '#0E7490',
      tier: 'mid',
      name: { en: 'The balloon air rocket', hi: 'गुब्बारे की हवा वाली रॉकेट' },
      about: { en: 'Blow up the balloon on the string, then let it go. The air rushes out of the neck one way, and the balloon is pushed the other way along the string. Three puffs carry it further than one.',
               hi: 'तार पर लगा गुब्बारा फुलाओ, फिर छोड़ दो। हवा गुब्बारे की गर्दन से एक तरफ़ निकलती है, और गुब्बारा तार पर दूसरी तरफ़ धकेल दिया जाता है। तीन फूँक एक से दूर ले जाती हैं।' },
      subjects: 'evs 4-6 (air, force), science 6-8 (action and reaction)',
      config: '{ puffs: 3 }',
      targets: ['blow', 'release', 'reset'],
      events: ['filled:1', 'filled:2', 'filled:3', 'released', 'travelled', 'reset'],
      notes: 'The distance is set by the air in the balloon, so the picture can never show a one puff balloon reaching the far mark. The puff of air is drawn leaving the neck on the side the balloon is pushed away from.',
    },
    css: `
.br-hit { cursor: pointer; }
.br-hit:focus-visible .br-ring { stroke: #02CFF9; stroke-width: 3.2; }
.br-go { transition: transform 1.4s cubic-bezier(.2,.8,.4,1); }
@media (prefers-reduced-motion: reduce) { .br-go { transition: none; } }
@keyframes brPuff { 0% { opacity: 1; transform: translateX(0) } 100% { opacity: 0; transform: translateX(-26px) } }
.br-puff { animation: brPuff 1s ease-out both; }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.puffs !== undefined && (typeof c.puffs !== 'number' || c.puffs < 1 || c.puffs > 4)) e.push('puffs must be a number from 1 to 4');
      return e;
    },

    keys() {
      return { targets: ['blow', 'release', 'reset'], events: ['filled:1', 'filled:2', 'filled:3', 'released', 'travelled', 'reset'] };
    },

    demo: { puffs: 3 },

    mount(root, config, api) {
      let air = 0, travelled = 0, released = false;

      function scene() {
        let s = '<rect width="' + W + '" height="' + H + '" fill="#F7FAF6"/>';
        s += '<text x="14" y="24" font-size="10.5" font-weight="800" fill="#0B4F49">' + esc(api.t({ en: 'a string between two chairs', hi: 'दो कुर्सियों के बीच एक तार' })) + '</text>';
        // the two chair backs and the string
        s += '<rect x="16" y="120" width="18" height="166" rx="5" fill="#A9885A" stroke="#7C3A06" stroke-width="1.8"/>';
        s += '<rect x="336" y="112" width="18" height="184" rx="5" fill="#A9885A" stroke="#7C3A06" stroke-width="1.8"/>';
        s += '<path d="M34 116 L336 108" stroke="#5B3A1E" stroke-width="2.4"/>';
        // the three marks, where the balloon stops after one, two and three puffs
        [1, 2, 3].forEach((n) => {
          const x = X0 + STEP * n;
          s += '<path d="M' + x + ' 100 v22" stroke="#9CC7BF" stroke-width="1.8" stroke-dasharray="4 4"/>';
        });
        s += '<text x="' + (X0 + STEP) + '" y="94" text-anchor="middle" font-size="9" font-weight="700" fill="#5C6672">' + esc(api.t({ en: 'one puff', hi: 'एक फूँक' })) + '</text>';
        s += '<text x="' + (X0 + STEP * 2) + '" y="94" text-anchor="middle" font-size="9" font-weight="700" fill="#5C6672">' + esc(api.t({ en: 'two', hi: 'दो' })) + '</text>';
        s += '<text x="' + (X0 + STEP * 3) + '" y="94" text-anchor="end" font-size="9" font-weight="700" fill="#5C6672">' + esc(api.t({ en: 'three', hi: 'तीन' })) + '</text>';
        // the balloon, tied to a straw that rides the string
        const bx = X0 + travelled;
        const rx = 13 + air * 6, ry = 10 + air * 5;
        s += '<g class="br-go" style="transform:translateX(' + travelled + 'px)">';
        s += '<rect x="' + (X0 - 8) + '" y="108" width="16" height="9" rx="3" fill="#F97316" stroke="#9A3412" stroke-width="1.6"/>';
        s += '<ellipse cx="' + X0 + '" cy="112" rx="' + rx + '" ry="' + ry + '" fill="#7FD1C0" stroke="#0F766E" stroke-width="2"/>';
        s += '<path d="M' + (X0 - rx) + ' 112 l-9 -6 v12 z" fill="#7FD1C0" stroke="#0F766E" stroke-width="1.6"/>';
        s += '<ellipse cx="' + (X0 - rx + 5) + '" cy="' + (112 - ry * 0.35) + '" rx="4" ry="3" fill="#FFFFFF" opacity=".7"/>';
        s += '</g>';
        if (released && air > 0) {
          s += '<g class="br-puff"><path d="M' + (bx - 26) + ' 104 q-12 8 0 16" fill="none" stroke="#0E7490" stroke-width="2.4" stroke-linecap="round"/>';
          s += '<path d="M' + (bx - 34) + ' 100 q-14 12 0 24" fill="none" stroke="#0E7490" stroke-width="2" stroke-linecap="round" opacity=".7"/></g>';
          s += '<text x="' + Math.max(64, bx - 34) + '" y="150" text-anchor="end" font-size="9.5" font-weight="800" fill="#0E7490">' + esc(api.t({ en: '← air out this way', hi: '← हवा इस तरफ़ निकलती है' })) + '</text>';
          s += '<text x="150" y="84" text-anchor="middle" font-size="9.5" font-weight="800" fill="#0F766E">' + esc(api.t({ en: 'the balloon is pushed this way →', hi: 'गुब्बारा इस तरफ़ धकेला जाता है →' })) + '</text>';
        }
        // the controls
        s += '<g class="br-hit" data-key="blow" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'blow up the balloon', hi: 'गुब्बारा फुलाओ' })) + '">';
        s += '<rect class="br-ring" x="18" y="308" width="112" height="30" rx="7" fill="#ECFDF5" stroke="#0F766E" stroke-width="2"/>';
        s += '<text x="74" y="327" text-anchor="middle" font-size="10.5" font-weight="800" fill="#0B4F49">' + esc(api.t({ en: 'blow it up', hi: 'फुलाओ' })) + '</text></g>';
        s += '<g class="br-hit" data-key="release" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'let it go', hi: 'छोड़ दो' })) + '">';
        s += '<rect class="br-ring" x="140" y="308" width="104" height="30" rx="7" fill="' + (air > 0 && !released ? '#FDE68A' : '#F1F5F4') + '" stroke="#B45309" stroke-width="2"/>';
        s += '<text x="192" y="327" text-anchor="middle" font-size="10.5" font-weight="800" fill="#7C3A06">' + esc(api.t({ en: 'let it go', hi: 'छोड़ दो' })) + '</text></g>';
        // how much air is in it
        s += '<text x="44" y="300" font-size="9.5" font-weight="700" fill="#0B4F49">' + esc(api.t({ en: 'air inside', hi: 'अंदर की हवा' })) + '</text>';
        [1, 2, 3].forEach((n) => {
          s += '<circle cx="' + (98 + (n - 1) * 20) + '" cy="296" r="6" fill="' + (air >= n ? '#7FD1C0' : '#E5E7EB') + '" stroke="#0F766E" stroke-width="1.6"/>';
        });
        s += '<g class="br-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="br-ring" x="252" y="306" width="98" height="30" rx="7" fill="#D7EDE8" stroke="#0F766E" stroke-width="1.8"/>';
        s += '<text x="301" y="325" text-anchor="middle" font-size="10" font-weight="800" fill="#0B4F49">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        // the card
        s += '<rect x="10" y="342" width="350" height="42" rx="7" fill="#FFFFFF" stroke="#9CC7BF" stroke-width="1.5"/>';
        let l1 = api.t({ en: 'Blow it up, then let it go.', hi: 'फुलाओ, फिर छोड़ दो।' });
        let l2 = api.t({ en: 'The marks show how far each amount of air carries it.', hi: 'निशान दिखाते हैं कि हर मात्रा की हवा कितनी दूर ले जाती है।' });
        if (air > 0 && !released) { l1 = api.t({ en: 'The air wants out.', hi: 'हवा बाहर निकलना चाहती है।' }); l2 = api.t({ en: 'Let it go and watch which way the balloon travels.', hi: 'छोड़ो और देखो गुब्बारा किस तरफ़ जाता है।' }); }
        if (released) {
          const m = Math.round(travelled / STEP);
          const mw = m === 1 ? 'first' : (m === 2 ? 'second' : 'third');
          const mh = m === 1 ? 'पहले' : (m === 2 ? 'दूसरे' : 'तीसरे');
          l1 = api.t({ en: 'The air rushed out one way, so the balloon was pushed the other way.', hi: 'हवा एक तरफ़ निकली, इसलिए गुब्बारा दूसरी तरफ़ धकेला गया।' });
          l2 = api.t({ en: 'It is on the ' + mw + ' mark, with ' + air + ' of 3 puffs of air.', hi: 'वह ' + mh + ' निशान पर है, 3 में से ' + air + ' फूँक हवा के साथ।' });
        }
        s += '<text x="22" y="360" font-size="9.6" font-weight="700" fill="#0B4F49">' + esc(l1) + '</text>';
        s += '<text x="22" y="375" font-size="9.2" fill="#2F5C56">' + esc(l2) + '</text>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A string stretched between two chairs with three marks along it, and a balloon taped to a straw on the string',
            hi: 'दो कुर्सियों के बीच तना तार जिस पर तीन निशान हैं, और तार पर पुआल से बँधा गुब्बारा' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { air = 0; travelled = 0; released = false; draw(); api.emit('reset'); return; }
        if (k === 'blow') {
          if (released) { air = 0; travelled = 0; released = false; }
          if (air < 3) {
            air += 1; draw();
            api.emit('filled:' + air);
            api.record(api.t({ en: 'Puff ' + air + '. The balloon holds more air.', hi: 'फूँक ' + air + '। गुब्बारे में और हवा भरी।' }));
          }
          return;
        }
        if (k === 'release') {
          if (released) return;
          if (!air) { api.record(api.t({ en: 'There is no air in it yet. Blow it up first.', hi: 'अभी इसमें हवा नहीं है। पहले फुलाओ।' })); return; }
          travelled = STEP * air; released = true; draw();
          api.emit('released');
          api.record(api.t({ en: 'The air rushes out of the neck and the balloon shoots the other way, up to the ' + (air === 1 ? 'first' : (air === 2 ? 'second' : 'third')) + ' mark.', hi: 'हवा गर्दन से बाहर निकलती है और गुब्बारा दूसरी तरफ़ ' + (air === 1 ? 'पहले' : (air === 2 ? 'दूसरे' : 'तीसरे')) + ' निशान तक जाता है।' }));
          api.emit('travelled');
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
