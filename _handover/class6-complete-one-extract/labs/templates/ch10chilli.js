// NetCyberAI Labs: where did this food come from? Six foods, two trays - "came from far away" and "grown here for
// long". A child lifts a food and puts it in a tray; the tray answers.
// Config: { foods: [ids] }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const F = {
    chilli: { tray: 'far', name: { en: 'chilli', hi: 'मिर्च' }, at: [58, 96] },
    potato: { tray: 'far', name: { en: 'potato', hi: 'आलू' }, at: [150, 88] },
    tomato: { tray: 'far', name: { en: 'tomato', hi: 'टमाटर' }, at: [242, 96] },
    maize: { tray: 'far', name: { en: 'maize', hi: 'मक्का' }, at: [58, 176] },
    rice: { tray: 'here', name: { en: 'rice', hi: 'धान' }, at: [150, 168] },
    mango: { tray: 'here', name: { en: 'mango', hi: 'आम' }, at: [242, 176] },
  };
  const ALL = Object.keys(F);
  const TRAY = { far: { en: 'came from far away', hi: 'बाहर से आया' }, here: { en: 'grown here for long', hi: 'यहाँ पुराना' } };

  NCA_T.register({
    id: 'ch10chilli',
    meta: {
      colour: '#B42318', tier: 'mid',
      name: { en: 'Where did this food come from?', hi: 'यह खाना कहाँ से आया?' },
      about: { en: 'Lift each food and put it in the tray it belongs to: brought from far away, or grown here for a very long time.',
               hi: 'हर खाना उठाकर उसकी ट्रे में रखो: बाहर से आया, या यहाँ बहुत पुराना।' },
      subjects: 'evs 4-6 (food, trade, history)',
      config: '{ foods: [ids] }',
      targets: ['food:*', 'tray:*', 'reset'],
      events: ['lifted:*', 'placed:*', 'wrong:*', 'all-placed', 'reset'],
      notes: 'Six whole foods, each drawn to be told apart by shape and colour, and two trays with different pictures: a ship on one, a field on the other. The answer is the tray, not a label.',
    },
    css: `
.cx-hit { cursor: pointer; }
.cx-hit:focus-visible .cx-ring { stroke: #02CFF9; stroke-width: 3.4; }
`,
    validate(config) {
      const e = [];
      const c = config || {};
      if (c.foods !== undefined) {
        if (!Array.isArray(c.foods) || c.foods.length < 2) e.push('foods must list at least two foods');
        else c.foods.forEach((id) => { if (!F[id]) e.push('food ' + id + ' is not in the tray list'); });
      }
      return e;
    },
    keys(config) {
      const list = (config && Array.isArray(config.foods) && config.foods.length) ? config.foods : ALL;
      return { targets: list.map((id) => 'food:' + id).concat(['tray:far', 'tray:here', 'reset']),
               events: list.map((id) => 'lifted:' + id).concat(['placed:far', 'placed:here', 'all-placed', 'reset']) };
    },
    demo: { foods: ALL.slice() },

    mount(root, config, api) {
      const list = (config && Array.isArray(config.foods) && config.foods.length) ? config.foods.slice() : ALL.slice();
      const placed = {};
      let held = null;

      function art(id, live) {
        let s = '<g class="' + (live ? 'cx-lift' : '') + '">';
        if (id === 'chilli') {
          s += '<path d="M0 16 q-9 -6 -7 -18 q2 -12 12 -12 q6 10 -1 20 q-3 8 -4 10 z" fill="#B42318" stroke="#7A150F" stroke-width="1.2"/>';
          s += '<path d="M5 -14 q6 -4 8 -10" fill="none" stroke="#3B6B2C" stroke-width="2"/>';
        } else if (id === 'potato') {
          s += '<ellipse cx="0" cy="0" rx="15" ry="11" fill="#C9A06A" stroke="#8A6B3A" stroke-width="1.4"/>';
          s += '<circle cx="-6" cy="-2" r="1.6" fill="#8A6B3A"/><circle cx="4" cy="3" r="1.6" fill="#8A6B3A"/>';
        } else if (id === 'tomato') {
          s += '<circle cx="0" cy="2" r="13" fill="#D93B2B" stroke="#8F1D12" stroke-width="1.4"/>';
          s += '<path d="M-7 -9 l7 5 l7 -5" fill="none" stroke="#3B6B2C" stroke-width="2.4"/>';
        } else if (id === 'maize') {
          s += '<path d="M0 16 q-9 -12 -6 -24 q6 -8 12 0 q3 12 -6 24 z" fill="#E8C860" stroke="#B99B4E" stroke-width="1.2"/>';
          for (let i = 0; i < 4; i++) s += '<path d="M-5 ' + (-2 + i * 5) + ' h10" stroke="#B99B4E" stroke-width="1"/>';
        } else if (id === 'rice') {
          s += '<path d="M-14 8 q14 12 28 0 z" fill="#FFFDF9" stroke="#9AA5B1" stroke-width="1.4"/>';
          for (let i = 0; i < 6; i++) s += '<ellipse cx="' + (-9 + i * 3.6) + '" cy="' + (2 - (i % 2) * 3) + '" rx="2" ry="1.2" fill="#E8D48A"/>';
        } else {
          s += '<ellipse cx="0" cy="0" rx="13" ry="15" fill="#FFC23F" stroke="#C98A00" stroke-width="1.4"/>';
          s += '<path d="M-4 -13 q4 -5 8 0" fill="none" stroke="#3B6B2C" stroke-width="2"/>';
        }
        return s + '</g>';
      }

      function scene() {
        const n = Object.keys(placed).length;
        let s = '<rect width="' + W + '" height="' + H + '" fill="#FBF6EA"/>';
        s += '<text x="14" y="24" font-size="11" font-weight="800" fill="#7A4E1E">' + esc(api.t({ en: 'lift a food, then choose its tray', hi: 'खाना उठाओ, फिर उसकी ट्रे चुनो' })) + '</text>';
        list.forEach((id) => {
          if (placed[id]) return;
          const p = F[id].at;
          s += '<g class="cx-hit" data-key="food:' + id + '" role="button" tabindex="0" aria-label="' + esc(api.t(F[id].name)) + '">';
          s += '<circle class="cx-ring" cx="' + p[0] + '" cy="' + (p[1] - 2) + '" r="26" fill="' + (held === id ? '#FFF3D0' : 'transparent') + '" stroke="' + (held === id ? '#C99A00' : 'none') + '" stroke-width="2"/>';
          s += '<g transform="translate(' + p[0] + ',' + p[1] + ')">' + art(id, held === id) + '</g>';
          s += '<text x="' + p[0] + '" y="' + (p[1] + 34) + '" text-anchor="middle" font-size="10" font-weight="800" fill="#3B2410">' + esc(api.t(F[id].name)) + '</text>';
          s += '</g>';
        });
        // trays
        [['far', 14], ['here', 190]].forEach(([id, x]) => {
          const inside = list.filter((k) => placed[k] === id);
          s += '<g class="cx-hit" data-key="tray:' + id + '" role="button" tabindex="0" aria-label="' + esc(api.t(TRAY[id])) + '">';
          s += '<rect class="cx-ring" x="' + x + '" y="232" width="166" height="76" rx="8" fill="' + (id === 'far' ? '#E4EFF8' : '#E8F1DA') + '" stroke="' + (id === 'far' ? '#5C7A93' : '#7FA05A') + '" stroke-width="2"/>';
          s += '<text x="' + (x + 83) + '" y="' + (300) + '" text-anchor="middle" font-size="10" font-weight="800" fill="#3B2410">' + esc(api.t(TRAY[id])) + '</text>';
          inside.forEach((k, i) => { s += '<g transform="translate(' + (x + 26 + i * 36) + ',' + (256) + ')">' + art(k, false) + '</g>'; });
          s += '</g>';
        });
        s += '<rect x="14" y="318" width="342" height="52" rx="6" fill="#FFFDF9" stroke="#C9A06A" stroke-width="1.6"/>';
        s += '<text x="24" y="338" font-size="10.5" font-weight="800" fill="#7A4E1E">' + esc(api.t({ en: 'placed: ' + n + ' of ' + list.length, hi: 'रखे: ' + list.length + ' में से ' + n })) + '</text>';
        s += '<text x="24" y="356" font-size="9.5" fill="#5A4A2E">' + esc(held
          ? api.t({ en: 'Now tap the tray where the ' + F[held].name.en + ' belongs.', hi: 'अब वह ट्रे दबाओ जहाँ ' + F[held].name.hi + ' की जगह है।' })
          : api.t({ en: 'Lift a food first.', hi: 'पहले कोई खाना उठाओ।' })) + '</text>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'Six foods above two trays, one marked with a ship for foods that came from far away and one with a field for foods grown here for long',
            hi: 'दो ट्रे के ऊपर छह खाने, एक पर जहाज़ वाले बाहर से आए खानों का निशान और एक पर यहाँ पुराने खानों का खेत' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (!api.allowed(k)) { api.nudge(k); return; }
        if (k === 'reset') { Object.keys(placed).forEach((x) => delete placed[x]); held = null; draw(); api.emit('reset'); return; }
        if (k.indexOf('food:') === 0) { held = k.slice(5); draw(); api.emit('lifted:' + held); return; }
        if (k.indexOf('tray:') === 0) {
          const tray = k.slice(5);
          if (!held) { api.nudge(k); return; }
          if (F[held].tray !== tray) { api.record(api.t({ en: 'Not that tray.', hi: 'वह ट्रे नहीं।' })); api.emit('wrong:' + held); api.nudge(k); return; }
          placed[held] = tray;
          api.record(api.t({ en: 'The ' + F[held].name.en + ' goes in "' + TRAY[tray].en + '".', hi: F[held].name.hi + ' "' + TRAY[tray].hi + '" में जाता है।' }));
          held = null; draw(); api.emit('placed:' + tray);
          if (Object.keys(placed).length === list.length) api.emit('all-placed');
        }
      });
      root.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { const g = e.target.closest('[data-key]'); if (g) { e.preventDefault(); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); } } });
      return { destroy() {} };
    },
  });
})();
