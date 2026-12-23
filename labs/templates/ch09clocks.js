// NetCyberAI Labs: four things that change, and four things that tell time. A candle burns down in minutes, a shadow
// stick sweeps round in a day, a tree adds a ring in a year, and a stone step wears hollow over many years. Tap a
// changing thing, then tap the time-teller that measures its change: a wristwatch, a sundial, a calendar page or a
// milestone.
// Config: { pairs: [{ id, change, tell }] }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const TRUTH = { candle: 'watch', shadow: 'sundial', tree: 'calendar', step: 'milestone' };
  const CH = {
    candle: { at: [60, 108], name: { en: 'the candle', hi: 'मोमबत्ती' } },
    shadow: { at: [186, 108], name: { en: 'the shadow stick', hi: 'छाया की छड़' } },
    tree: { at: [60, 212], name: { en: 'the tree', hi: 'पेड़' } },
    step: { at: [186, 212], name: { en: 'the stone step', hi: 'पत्थर की सीढ़ी' } },
  };
  const TELL = {
    watch: { at: [300, 96], name: { en: 'wristwatch', hi: 'कलाई की घड़ी' } },
    sundial: { at: [300, 152], name: { en: 'sundial', hi: 'धूप घड़ी' } },
    calendar: { at: [300, 208], name: { en: 'calendar page', hi: 'कैलेंडर का पन्ना' } },
    milestone: { at: [300, 264], name: { en: 'milestone', hi: 'मील का पत्थर' } },
  };
  const ALL = ['candle', 'shadow', 'tree', 'step'];

  NCA_T.register({
    id: 'ch09clocks',
    meta: {
      colour: '#0369A1', tier: 'mid',
      name: { en: 'How long did it take?', hi: 'कितनी देर लगी?' },
      about: { en: 'Four changes and four time-tellers: minutes, a day, a year, many years. Match each change to the thing that measures it.',
               hi: 'चार बदलाव और चार समय बताने वाली चीज़ें: मिनट, एक दिन, एक साल, कई साल। हर बदलाव को उससे मिलाओ जो उसे नापता है।' },
      subjects: 'evs 4-6 (changes around us, time), mathematics 4-5 (time)',
      config: '{ pairs: [{ id, change, tell }] }',
      targets: ['change:*', 'tell:*', 'reset'],
      events: ['shown:*', 'placed:*', 'wrong:*', 'all-placed', 'reset'],
      notes: 'The four time-tellers are four different objects, not four cards, so a child tells them apart before reading. How long each change takes lives in the template: a candle is minutes, a shadow a day, a ring a year, worn stone many years.',
    },
    css: `
.ck-hit { cursor: pointer; }
.ck-hit:focus-visible .ck-ring { stroke: #02CFF9; stroke-width: 3.4; }
@keyframes ckFlicker { 0%,100% { opacity: .72 } 50% { opacity: 1 } }
.ck-flame { animation: ckFlicker 1.6s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .ck-flame { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.pairs !== undefined) {
        if (!Array.isArray(c.pairs) || c.pairs.length < 2 || c.pairs.length > 4) e.push('pairs must list 2 to 4 changes');
        else c.pairs.forEach((p, i) => {
          if (!CH[p.change]) e.push('pair ' + (i + 1) + ' names a change that is not on the bench');
          if (!TELL[p.tell]) e.push('pair ' + (i + 1) + ' names a time-teller that is not on the shelf');
          if (CH[p.change] && TELL[p.tell] && TRUTH[p.change] !== p.tell) e.push('a ' + p.change + ' is not measured by a ' + p.tell);
        });
      }
      return e;
    },

    keys(config) {
      const list = (config && Array.isArray(config.pairs) && config.pairs.length) ? config.pairs : ALL.map((k) => ({ change: k, tell: TRUTH[k] }));
      return {
        targets: list.map((p) => 'change:' + p.change).concat(list.map((p) => 'tell:' + p.tell), ['reset']),
        events: list.map((p) => 'shown:' + p.change).concat(list.map((p) => 'placed:' + p.change), list.map((p) => 'wrong:' + p.change), ['all-placed', 'reset']),
      };
    },

    demo: { pairs: ALL.map((k) => ({ id: k, change: k, tell: TRUTH[k] })) },

    mount(root, config, api) {
      const list = (config && Array.isArray(config.pairs) && config.pairs.length) ? config.pairs.slice() : ALL.map((k) => ({ change: k, tell: TRUTH[k] }));
      const done = {};
      let picked = null, shown = null;

      function art(id, live) {
        let s = '';
        if (id === 'candle') {
          const h = live ? 24 : 42;
          s += '<rect x="-6" y="' + (18 - h) + '" width="12" height="' + h + '" rx="2" fill="#F3E2C6" stroke="#C9A06A" stroke-width="1.4"/>';
          s += '<path d="M0 ' + (16 - h) + ' q5 -7 0 -12 q-5 5 0 12 z" fill="#FF7A1A" class="' + (live ? 'ck-flame' : '') + '"/>';
          s += '<rect x="-16" y="18" width="32" height="6" rx="2" fill="#9AA5B1" stroke="#5C6672" stroke-width="1.2"/>';
        } else if (id === 'shadow') {
          s += '<rect x="-2" y="-18" width="4" height="38" fill="#8A6B3A"/>';
          s += '<ellipse cx="0" cy="21" rx="18" ry="4" fill="#D9CBB4"/>';
          s += '<path d="M2 20 L' + (live ? -22 : 22) + ' 22" stroke="#5C6672" stroke-width="3.4" stroke-linecap="round"/>';
          s += '<circle cx="0" cy="-22" r="6" fill="#FFD23F" stroke="#C99A00" stroke-width="1.2"/>';
        } else if (id === 'tree') {
          s += '<rect x="-4" y="0" width="8" height="24" fill="#8A5A2A"/>';
          s += '<circle cx="0" cy="-6" r="15" fill="#7FB05E" stroke="#4F7A2E" stroke-width="1.6"/>';
          s += '<circle cx="-10" cy="2" r="9" fill="#8FBF6E" stroke="#4F7A2E" stroke-width="1.2"/>';
          s += '<circle cx="10" cy="2" r="9" fill="#8FBF6E" stroke="#4F7A2E" stroke-width="1.2"/>';
          if (live) s += '<circle cx="0" cy="16" r="7" fill="none" stroke="#8A6B3A" stroke-width="1.4"/><circle cx="0" cy="16" r="3.6" fill="none" stroke="#8A6B3A" stroke-width="1.2"/>';
        } else {
          s += '<path d="M-22 16 h44 v7 h-44 z" fill="#B7B3A6" stroke="#6B6152" stroke-width="1.4"/>';
          s += '<path d="M-22 9 h44 v7 h-44 z" fill="#C9C5B8" stroke="#6B6152" stroke-width="1.4"/>';
          if (live) s += '<path d="M-13 9 q7 9 13 0 q7 -9 13 0" fill="none" stroke="#8A8578" stroke-width="3"/>';
          s += '<path d="M-22 2 h44 v7 h-44 z" fill="#D5D1C4" stroke="#6B6152" stroke-width="1.4"/>';
        }
        return s;
      }
      function teller(id, hit) {
        let s = '';
        if (id === 'watch') {
          s += '<circle r="13" fill="#FFFDF9" stroke="#3B4A5C" stroke-width="2.4"/>';
          s += '<path d="M0 0 v-8 M0 0 h6" stroke="#3B4A5C" stroke-width="1.8" stroke-linecap="round"/>';
          s += '<rect x="-5" y="-18" width="10" height="5" rx="2" fill="#3B4A5C"/><rect x="-5" y="13" width="10" height="5" rx="2" fill="#3B4A5C"/>';
        } else if (id === 'sundial') {
          s += '<ellipse cx="0" cy="4" rx="18" ry="9" fill="#CFC6B0" stroke="#8A8070" stroke-width="1.6"/>';
          s += '<path d="M0 4 L0 -13" stroke="#6B6152" stroke-width="2.4"/>';
          for (let i = 0; i < 5; i++) s += '<path d="M' + (-12 + i * 6) + ' 8 l1 -3" stroke="#8A8070" stroke-width="1.2"/>';
        } else if (id === 'calendar') {
          s += '<rect x="-14" y="-16" width="28" height="32" rx="2" fill="#FFFDF9" stroke="#B42318" stroke-width="2"/>';
          s += '<path d="M-14 -7 h28" stroke="#B42318" stroke-width="2"/>';
          for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) s += '<rect x="' + (-10 + c * 7) + '" y="' + (-3 + r * 6) + '" width="4" height="4" fill="#C9C4B4"/>';
        } else {
          s += '<rect x="-16" y="14" width="32" height="6" rx="1" fill="#B7B3A6" stroke="#6B6152" stroke-width="1.2"/>';
          s += '<path d="M-9 14 v-22 q9 -7 18 0 v22 z" fill="#D5D1C4" stroke="#6B6152" stroke-width="1.6"/>';
          s += '<rect x="-9" y="-3" width="18" height="6" fill="#FFFDF9" stroke="#8A8070" stroke-width="1"/>';
          s += '<path d="M-4 10 h8" stroke="#8A8070" stroke-width="1.2"/>';
        }
        if (hit) s += '<circle r="20" fill="none" stroke="#0F766E" stroke-width="2.4"/>';
        return s;
      }
      function scene() {
        let s = '<rect width="' + W + '" height="' + H + '" fill="#F3F7FB"/>';
        s += '<text x="14" y="24" font-size="11" font-weight="800" fill="#0B3E62">' + esc(api.t({ en: 'changes, and how long they take', hi: 'बदलाव, और उनमें लगने वाला समय' })) + '</text>';
        s += '<rect x="16" y="44" width="232" height="264" rx="8" fill="#FBF3E6" stroke="#C9A06A" stroke-width="1.6"/>';
        s += '<text x="26" y="60" font-size="9.5" font-weight="800" fill="#7A4E1E">' + esc(api.t({ en: 'on the bench', hi: 'मेज़ पर' })) + '</text>';
        s += '<rect x="256" y="44" width="100" height="264" rx="8" fill="#EEF4F8" stroke="#9CBFDC" stroke-width="1.6"/>';
        s += '<text x="264" y="60" font-size="9.5" font-weight="800" fill="#0B3E62">' + esc(api.t({ en: 'time tellers', hi: 'समय बताने वाली' })) + '</text>';
        ALL.forEach((id) => {
          if (done[id]) return;
          const p = CH[id].at, on = shown === id;
          s += '<g class="ck-hit" data-key="change:' + id + '" role="button" tabindex="0" aria-label="' + esc(api.t(CH[id].name)) + '">';
          s += '<rect class="ck-ring" x="' + (p[0] - 42) + '" y="' + (p[1] - 36) + '" width="84" height="76" rx="6" fill="transparent"/>';
          s += '<g transform="translate(' + p[0] + ',' + p[1] + ')">' + art(id, on) + '</g>';
          s += '<text x="' + p[0] + '" y="' + (p[1] + 44) + '" text-anchor="middle" font-size="9.5" font-weight="800" fill="#3B2410">' + esc(api.t(CH[id].name)) + '</text>';
          if (on) s += '<rect x="' + (p[0] - 42) + '" y="' + (p[1] - 36) + '" width="84" height="76" rx="6" fill="none" stroke="#0369A1" stroke-width="2.2"/>';
          s += '</g>';
        });
        Object.keys(TELL).forEach((id) => {
          const p = TELL[id].at;
          const taken = list.some((x) => done[x.change] && x.tell === id);
          s += '<g class="ck-hit" data-key="tell:' + id + '" role="button" tabindex="0" aria-label="' + esc(api.t(TELL[id].name)) + '">';
          s += '<rect class="ck-ring" x="' + (p[0] - 46) + '" y="' + (p[1] - 26) + '" width="92" height="52" rx="6" fill="transparent"/>';
          s += '<g transform="translate(' + (p[0] - 14) + ',' + p[1] + ')">' + teller(id, taken) + '</g>';
          s += '<text x="' + p[0] + '" y="' + (p[1] + 30) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0B3E62">' + esc(api.t(TELL[id].name)) + '</text>';
          s += '</g>';
        });
        s += '<g class="ck-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="ck-ring" x="288" y="4" width="70" height="22" rx="5" fill="#DCA968" stroke="#6E3F16" stroke-width="1.8"/>';
        s += '<text x="323" y="19" text-anchor="middle" font-size="10" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        s += '<rect x="16" y="320" width="340" height="52" rx="6" fill="#FFFDF9" stroke="#C9A06A" stroke-width="1.6"/>';
        s += '<text x="26" y="338" font-size="10" font-weight="800" fill="#7A4E1E">' + esc(api.t({ en: 'matched: ' + Object.keys(done).length + ' of ' + list.length, hi: 'मिलाए: ' + list.length + ' में से ' + Object.keys(done).length })) + '</text>';
        s += '<text x="26" y="356" font-size="9.5" fill="#5A4A2E">' + esc(api.t(picked ? { en: 'Now tap the thing that measures this change.', hi: 'अब वह चीज़ दबाओ जो यह बदलाव नापती है।' } : { en: 'Tap a change on the bench first.', hi: 'पहले मेज़ पर से कोई बदलाव दबाओ।' })) + '</text>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A bench with a candle, a shadow stick, a tree and a worn stone step, and a shelf with a wristwatch, a sundial, a calendar page and a milestone',
            hi: 'मेज़ पर मोमबत्ती, छाया की छड़, पेड़ और घिसी पत्थर की सीढ़ी, और अलमारी पर कलाई की घड़ी, धूप घड़ी, कैलेंडर का पन्ना और मील का पत्थर' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { Object.keys(done).forEach((x) => delete done[x]); picked = null; shown = null; draw(); api.emit('reset'); return; }
        if (k.indexOf('change:') === 0) {
          const id = k.slice(7);
          if (!api.allowed(k)) { api.nudge(k); return; }
          picked = id; shown = id; draw();
          api.emit('shown:' + id);
          api.record(api.t({ en: 'Looked at the ' + CH[id].name.en + ' changing.', hi: CH[id].name.hi + ' को बदलते देखा।' }));
          return;
        }
        if (k.indexOf('tell:') === 0) {
          const tell = k.slice(5);
          if (!picked) { api.nudge(api.t({ en: 'Tap a change on the bench first.', hi: 'पहले मेज़ पर से कोई बदलाव दबाओ।' })); return; }
          const id = picked;
          if (TRUTH[id] !== tell) {
            api.emit('wrong:' + id);
            api.nudge(api.t({ en: 'That one measures a different length of time. Think how long this change takes.', hi: 'वह किसी और समय को नापता है। सोचो, यह बदलाव कितनी देर में होता है।' }));
            return;
          }
          done[id] = true; picked = null; shown = null; draw();
          api.emit('placed:' + id);
          api.record(api.t({ en: 'The ' + CH[id].name.en + ' goes with the ' + TELL[tell].name.en + '.', hi: CH[id].name.hi + ' ' + TELL[tell].name.hi + ' के साथ जाती है।' }));
          if (Object.keys(done).length === list.length) { api.emit('all-placed'); api.celebrate(); }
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
