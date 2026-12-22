// NetCyberAI Labs: where the energy comes from. Four things in a room and four sources outside it. Tap a thing, then tap
// the source its energy comes from: a line is drawn from the source to the thing and it stays lit. Tap the wrong source
// and nothing is drawn, so the picture never shows a wrong link.
// Config: { pairs: [four names] }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const COLS = [56, 148, 240, 332];
  // the sources are NOT in the same column as the thing they feed, so position never gives the answer away
  const ITEMS = ['lamp', 'mill', 'stove', 'child'];
  const SOURCE_OF = { lamp: 'sun', mill: 'wind', stove: 'fuel', child: 'food' };
  const SRC_COL = { sun: 1, wind: 0, food: 2, fuel: 3 };
  const COLOUR = { sun: '#EA9A16', wind: '#0E7490', food: '#166534', fuel: '#B45309' };
  const NAME = {
    lamp: { en: 'a solar lamp', hi: 'सोलर लैंप' }, mill: { en: 'a windmill', hi: 'पवनचक्की' },
    stove: { en: 'the stove', hi: 'चूल्हा' }, child: { en: 'a running child', hi: 'दौड़ता बच्चा' },
    sun: { en: 'the sun', hi: 'सूरज' }, wind: { en: 'the wind', hi: 'हवा' },
    food: { en: 'food', hi: 'खाना' }, fuel: { en: 'fuel', hi: 'ईंधन' },
  };

  function src(kind, x, y) {
    const c = COLOUR[kind];
    let s = '<g transform="translate(' + x + ',' + y + ')">';
    if (kind === 'sun') {
      s += '<circle r="15" fill="' + c + '" stroke="#B45309" stroke-width="1.8"/>';
      for (let i = 0; i < 8; i += 1) {
        const a = (i * Math.PI) / 4;
        s += '<path d="M' + (Math.cos(a) * 19).toFixed(1) + ' ' + (Math.sin(a) * 19).toFixed(1) + ' L' + (Math.cos(a) * 26).toFixed(1) + ' ' + (Math.sin(a) * 26).toFixed(1) + '" stroke="' + c + '" stroke-width="2.4" stroke-linecap="round"/>';
      }
    } else if (kind === 'wind') {
      // moving air: three streaks with two leaves caught in them, so the source is air and not a machine
      s += '<path d="M-20 -14 q10 -6 20 0 q10 6 20 0" stroke="' + c + '" stroke-width="3" fill="none" stroke-linecap="round"/>';
      s += '<path d="M-16 0 q10 -6 20 0 q10 6 16 0" stroke="' + c + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
      s += '<path d="M-20 14 q10 -6 20 0 q10 6 20 0" stroke="' + c + '" stroke-width="3" fill="none" stroke-linecap="round"/>';
      s += '<path d="M2 -22 q9 -4 13 3 q-9 5 -13 -3" fill="#A7F3D0" stroke="#0B4F49" stroke-width="1.2"/>';
      s += '<path d="M6 22 q8 5 12 -1 q-8 -6 -12 1" fill="#A7F3D0" stroke="#0B4F49" stroke-width="1.2"/>';
    } else if (kind === 'food') {
      s += '<ellipse cy="12" rx="26" ry="8" fill="#E4D3A8" stroke="#A89060" stroke-width="1.8"/>';
      s += '<circle cx="-9" cy="6" r="7" fill="#B7C93B" stroke="#5C6B1E" stroke-width="1.5"/>';
      s += '<ellipse cx="6" cy="4" rx="9" ry="6" fill="' + c + '" stroke="#0B4F26" stroke-width="1.5"/>';
      s += '<circle cx="16" cy="8" r="5" fill="#EA9A16" stroke="#B45309" stroke-width="1.4"/>';
    } else {
      s += '<rect x="-16" y="-14" width="32" height="30" rx="4" fill="' + c + '" stroke="#7C3A06" stroke-width="1.8"/>';
      s += '<path d="M-16 -4 h32" stroke="#7C3A06" stroke-width="1.6"/>';
      s += '<path d="M-6 -20 q6 -6 12 0" fill="none" stroke="#7C3A06" stroke-width="2.6"/>';
      s += '<path d="M0 4 q5 6 0 10 q-5 -4 0 -10" fill="#FDE68A" stroke="#B45309" stroke-width="1.2"/>';
    }
    s += '</g>';
    return s;
  }

  function thing(kind, x, y, on) {
    const c = on ? '#0F766E' : '#4B5563';
    let s = '<g transform="translate(' + x + ',' + y + ')">';
    if (kind === 'lamp') {
      s += '<circle cy="-10" r="10" fill="' + (on ? '#FDE68A' : '#E5E7EB') + '" stroke="' + c + '" stroke-width="2"/>';
      s += '<path d="M-5 -2 h10 v4 h-10 z" fill="' + c + '"/>';
      s += '<rect x="-13" y="4" width="26" height="11" rx="2" fill="' + (on ? '#1E3A8A' : '#94A3B8') + '" stroke="' + c + '" stroke-width="1.4"/>';
      s += '<path d="M-13 8 h26" stroke="' + (on ? '#93C5FD' : '#CBD5E1') + '" stroke-width="1.6"/>';
    } else if (kind === 'mill') {
      s += '<circle cy="-4" r="4" fill="' + c + '"/>';
      for (let i = 0; i < 3; i += 1) {
        s += '<path d="M0 -4 q14 -8 10 6 q-10 6 -10 -6" fill="' + (on ? '#A7F3D0' : '#E5E7EB') + '" stroke="' + c + '" stroke-width="1.6" transform="rotate(' + (i * 120) + ')"/>';
      }
      s += '<path d="M-7 20 h14 l-4 -15 h-6 z" fill="#D6D3D1" stroke="#78716C" stroke-width="1.6"/>';
    } else if (kind === 'stove') {
      // a stove: a body with a hob line on top, a burner ring, a flame when it is lit, and two legs
      s += '<rect x="-22" y="-2" width="44" height="18" rx="3" fill="' + (on ? '#9CA3AF' : '#D1D5DB') + '" stroke="' + c + '" stroke-width="2"/>';
      s += '<path d="M-22 -2 H22" stroke="' + c + '" stroke-width="3"/>';
      s += '<ellipse cx="0" cy="-2" rx="9" ry="3.4" fill="' + (on ? '#F97316' : '#9CA3AF') + '" stroke="' + c + '" stroke-width="1.4"/>';
      s += '<circle cx="-13" cy="8" r="2.6" fill="' + c + '"/><circle cx="-5" cy="8" r="2.6" fill="' + c + '"/>';
      s += '<path d="M-16 16 v4 M16 16 v4" stroke="' + c + '" stroke-width="2.6" stroke-linecap="round"/>';
      if (on) s += '<path d="M0 -6 q-6 -9 0 -15 q6 8 0 15" fill="#F97316" stroke="#9A3412" stroke-width="1.4"/>';
    } else {
      s += '<circle cy="-12" r="6" fill="#7C3AED"/><path d="M0 -6 v10 M0 4 l-7 8 M0 4 l7 8" stroke="#7C3AED" stroke-width="3" fill="none" stroke-linecap="round"/>';
    }
    s += '</g>';
    return s;
  }

  NCA_T.register({
    id: 'energytrace',
    meta: {
      colour: '#B45309',
      tier: 'mid',
      name: { en: 'Where the energy comes from', hi: 'ऊर्जा कहाँ से आती है' },
      about: { en: 'A solar lamp, a windmill, a stove and a running child all use energy. Tap one, then tap the source its energy comes from: the sun, the wind, fuel or food. The line shows the way the energy travels.',
               hi: 'सोलर लैंप, पवनचक्की, चूल्हा और दौड़ता बच्चा सब ऊर्जा इस्तेमाल करते हैं। एक को दबाओ, फिर उसका स्रोत दबाओ: सूरज, हवा, ईंधन या खाना। रेखा दिखाती है कि ऊर्जा किस रास्ते आती है।' },
      subjects: 'evs 4-6 (energy, sources), science 6-8 (energy transfer)',
      config: '{ pairs: [four names] }',
      targets: ['lamp', 'mill', 'stove', 'child', 'sun', 'wind', 'food', 'fuel'],
      events: ['linked:lamp', 'linked:mill', 'linked:stove', 'linked:child', 'wrong', 'all-linked', 'reset'],
      notes: 'Each source sits in a different column from the thing it feeds, so position never gives the answer away. A wrong tap draws nothing, so the picture can never show a wrong link.',
    },
    css: `
.et-hit { cursor: pointer; }
.et-hit:focus-visible .et-ring { stroke: #02CFF9; stroke-width: 3.2; }
@keyframes etDraw { 0% { stroke-dashoffset: 220 } 100% { stroke-dashoffset: 0 } }
.et-link { stroke-dasharray: 220; animation: etDraw .8s ease-out both; }
@media (prefers-reduced-motion: reduce) { .et-link { animation: none; stroke-dasharray: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.pairs !== undefined) {
        if (!Array.isArray(c.pairs) || c.pairs.length !== 4) e.push('pairs must list exactly the four things to link');
        else {
          const seen = {};
          c.pairs.forEach((k) => {
            if (ITEMS.indexOf(k) < 0) e.push('unknown thing "' + k + '": use lamp, mill, stove or child');
            if (seen[k]) e.push('"' + k + '" is listed twice');
            seen[k] = 1;
          });
          ITEMS.forEach((k) => { if (!seen[k]) e.push('"' + k + '" is missing, so its source could never be shown'); });
        }
      }
      return e;
    },

    keys() {
      return { targets: ITEMS.concat(['sun', 'wind', 'food', 'fuel']), events: ITEMS.map((k) => 'linked:' + k).concat(['wrong', 'all-linked', 'reset']) };
    },

    demo: { pairs: ITEMS.slice() },

    mount(root, config, api) {
      let linked = {};
      let picked = null;
      let wrongAt = null;

      function scene() {
        let s = '<rect width="' + W + '" height="' + H + '" fill="#F7FAF6"/>';
        s += '<text x="14" y="24" font-size="10.5" font-weight="800" fill="#0B4F49">' + esc(api.t({ en: 'outside', hi: 'बाहर' })) + '</text>';
        s += '<rect x="0" y="92" width="' + W + '" height="1.6" fill="#C7D2B8"/>';
        s += '<text x="14" y="240" font-size="10.5" font-weight="800" fill="#0B4F49">' + esc(api.t({ en: 'in the house', hi: 'घर में' })) + '</text>';
        // the lines that are already made, drawn first so the things sit on top of them
        Object.keys(linked).forEach((k) => {
          const sk = SOURCE_OF[k];
          const x1 = COLS[SRC_COL[sk]], x2 = COLS[ITEMS.indexOf(k)];
          s += '<path class="et-link" d="M' + x1 + ' 132 Q' + ((x1 + x2) / 2) + ' 186 ' + x2 + ' 258" fill="none" stroke="' + COLOUR[sk] + '" stroke-width="3" stroke-linecap="round"/>';
        });
        // the four sources, in an order that does not line up with the four things
        Object.keys(SRC_COL).forEach((sk) => {
          const x = COLS[SRC_COL[sk]];
          s += '<g class="et-hit" data-key="' + sk + '" role="button" tabindex="0" aria-label="' + esc(api.t(NAME[sk])) + '">';
          s += '<circle class="et-ring" cx="' + x + '" cy="60" r="30" fill="' + (picked ? '#FFFFFF' : 'transparent') + '" stroke="' + (picked ? '#9CC7BF' : 'none') + '" stroke-width="1.6"/>';
          s += src(sk, x, 60);
          s += '<text x="' + x + '" y="126" text-anchor="middle" font-size="9.5" font-weight="700" fill="#243A2E">' + esc(api.t(NAME[sk])) + '</text></g>';
        });
        // the four things, each in its own column
        ITEMS.forEach((k, i) => {
          const x = COLS[i];
          const on = !!linked[k];
          s += '<g class="et-hit" data-key="' + k + '" role="button" tabindex="0" aria-label="' + esc(api.t(NAME[k])) + '">';
          s += '<circle class="et-ring" cx="' + x + '" cy="276" r="30" fill="' + (picked === k ? '#ECFDF5' : 'transparent') + '" stroke="' + (picked === k ? '#0F766E' : 'none') + '" stroke-width="' + (picked === k ? 2.6 : 1.6) + '"/>';
          s += thing(k, x, 276, on);
          s += '<text x="' + x + '" y="314" text-anchor="middle" font-size="9.5" font-weight="700" fill="' + (on ? '#0F766E' : '#243A2E') + '">' + esc(api.t(NAME[k])) + '</text></g>';
        });
        // the card
        s += '<rect x="10" y="320" width="350" height="56" rx="8" fill="#FFFFFF" stroke="#9CC7BF" stroke-width="1.6"/>';
        let l1 = api.t({ en: 'Tap something in the house, then tap its source.', hi: 'घर की कोई चीज़ दबाओ, फिर उसका स्रोत दबाओ।' });
        let l2 = api.t({ en: 'The line shows where the energy travels from.', hi: 'रेखा दिखाती है कि ऊर्जा कहाँ से आती है।' });
        if (picked) { l1 = api.t({ en: 'Where does the energy for ' + NAME[picked].en + ' come from?', hi: NAME[picked].hi + ' की ऊर्जा कहाँ से आती है?' }); l2 = api.t({ en: 'Tap one of the four sources above.', hi: 'ऊपर के चार स्रोतों में से एक दबाओ।' }); }
        if (wrongAt) { l1 = api.t({ en: 'Not that one. Look again at what ' + NAME[wrongAt].en + ' needs.', hi: 'वह नहीं। फिर देखो ' + NAME[wrongAt].hi + ' को क्या चाहिए।' }); l2 = api.t({ en: 'Nothing is drawn until the link is right.', hi: 'सही जुड़ाव से पहले कुछ नहीं बनता।' }); }
        const done = ITEMS.every((k) => linked[k]);
        if (done) { l1 = api.t({ en: 'All four are linked to a source.', hi: 'चारों किसी स्रोत से जुड़ गए।' }); l2 = api.t({ en: 'The sun, the wind, fuel and food: energy always comes from somewhere.', hi: 'सूरज, हवा, ईंधन और खाना: ऊर्जा हमेशा कहीं से आती है।' }); }
        s += '<text x="22" y="342" font-size="9.8" font-weight="700" fill="#0B4F49">' + esc(l1) + '</text>';
        s += '<text x="22" y="358" font-size="9.2" fill="#2F5C56">' + esc(l2) + '</text>';
        s += '<g data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect x="296" y="364" width="58" height="14" rx="4" fill="#D7EDE8" stroke="#0F766E" stroke-width="1.3"/>';
        s += '<text x="325" y="375" text-anchor="middle" font-size="8.6" font-weight="800" fill="#0B4F49">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'Four sources in a row above: the wind, the sun, food and fuel. Four things below: a solar lamp, a windmill, a stove and a running child.',
            hi: 'ऊपर एक कतार में चार स्रोत: हवा, सूरज, खाना और ईंधन। नीचे चार चीज़ें: सोलर लैंप, पवनचक्की, चूल्हा और दौड़ता बच्चा।' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { linked = {}; picked = null; wrongAt = null; draw(); api.emit('reset'); return; }
        if (SOURCE_OF[k]) { picked = picked === k ? null : k; wrongAt = null; draw(); return; }
        if (!picked) return;
        if (SOURCE_OF[picked] === k) {
          const t = picked;
          linked[t] = 1; picked = null; wrongAt = null; draw();
          api.emit('linked:' + t);
          api.record(api.t({ en: 'The energy for ' + NAME[t].en + ' comes from ' + NAME[k].en + '.', hi: NAME[t].hi + ' की ऊर्जा ' + NAME[k].hi + ' से आती है।' }));
          if (ITEMS.every((x) => linked[x])) api.emit('all-linked');
        } else {
          wrongAt = picked; picked = null; draw();
          api.emit('wrong');
          api.record(api.t({ en: 'Not ' + NAME[k].en + '. Think what ' + NAME[wrongAt].en + ' really needs.', hi: NAME[k].hi + ' नहीं। सोचो ' + NAME[wrongAt].hi + ' को असल में क्या चाहिए।' }));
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
