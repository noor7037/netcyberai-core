// NetCyberAI Labs: four woven pieces lie folded on a table under a wall with four brass name plates. Lift a piece, then
// hang it on the plate of the place it comes from: a Banarasi sari with gold zari, a Kanchipuram sari with a temple
// border, a Paithani sari with a peacock pallu, and a Kashmiri pashmina shawl with a paisley border.
// Config: { show: [two to four piece ids] }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const PIECE = {
    banarasi: { place: 'varanasi', name: { en: 'Banarasi sari', hi: 'बनारसी साड़ी' }, placeName: { en: 'Varanasi', hi: 'वाराणसी' } },
    kanchipuram: { place: 'kanchipuram', name: { en: 'Kanchipuram sari', hi: 'कांचीपुरम साड़ी' }, placeName: { en: 'Kanchipuram', hi: 'कांचीपुरम' } },
    paithani: { place: 'paithan', name: { en: 'Paithani sari', hi: 'पैठणी साड़ी' }, placeName: { en: 'Paithan', hi: 'पैठण' } },
    pashmina: { place: 'srinagar', name: { en: 'pashmina shawl', hi: 'पश्मीना शॉल' }, placeName: { en: 'Srinagar', hi: 'श्रीनगर' } },
  };
  const ALL = ['banarasi', 'kanchipuram', 'paithani', 'pashmina'];
  // the plates are deliberately NOT in the order the cloths lie in, so the column cannot answer the match
  const PLACE_X = { kanchipuram: 56, srinagar: 146, varanasi: 236, paithan: 318 };
  const PLATE = { banarasi: { kind: 'brass' }, kanchipuram: { kind: 'wood' }, paithani: { kind: 'tile' }, pashmina: { kind: 'slate' } };

  NCA_T.register({
    id: 'ch08handloom',
    meta: {
      colour: '#6D28D9',
      tier: 'mid',
      name: { en: 'Four looms of India', hi: 'भारत के चार करघे' },
      about: { en: 'Four famous hand-woven cloths and the four places they come from. Lift a piece and hang it on the right name plate.',
               hi: 'चार मशहूर हाथ से बुने कपड़े और उनकी चार जगहें। कपड़ा उठाओ और सही नाम की पट्टिका पर टाँगो।' },
      subjects: 'evs 4-6 (clothes, our country), social science 6-7 (crafts of India)',
      config: '{ show: [two to four piece ids] }',
      targets: ['piece:*', 'place:*', 'reset'],
      events: ['shown:*', 'hung:*', 'wrong:*', 'all-hung', 'reset'],
      notes: 'Each cloth is drawn with the border it is known for, so the four are told apart with the labels covered: zari dots, a temple border, a peacock pallu, a paisley. The pairing of cloth and place lives in the template, so a config cannot hang a Paithani in Varanasi.',
    },
    css: `
.hl-hit { cursor: pointer; }
.hl-hit:focus-visible .hl-ring { stroke: #02CFF9; stroke-width: 3.4; }
@keyframes hlShine { 0%,100% { opacity: .35 } 50% { opacity: 1 } }
.hl-shine { animation: hlShine 2.6s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .hl-shine { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.show !== undefined) {
        if (!Array.isArray(c.show) || c.show.length < 2 || c.show.length > 4) e.push('show must list 2 to 4 pieces');
        else {
          const seen = {};
          c.show.forEach((k) => { if (ALL.indexOf(k) < 0) e.push('unknown piece "' + k + '"'); if (seen[k]) e.push('"' + k + '" is listed twice'); seen[k] = 1; });
        }
      }
      return e;
    },

    keys(config) {
      const list = (config && Array.isArray(config.show) && config.show.length) ? config.show : ALL;
      return {
        targets: list.map((k) => 'piece:' + k).concat(list.map((k) => 'place:' + PIECE[k].place), ['reset']),
        events: list.map((k) => 'shown:' + k).concat(list.map((k) => 'hung:' + k), list.map((k) => 'wrong:' + k), ['all-hung', 'reset']),
      };
    },

    demo: { show: ['banarasi', 'kanchipuram', 'paithani', 'pashmina'] },

    mount(root, config, api) {
      const list = (config && Array.isArray(config.show) && config.show.length >= 2) ? config.show.slice() : ALL.slice();
      let picked = null;
      const hung = {};

      function cloth(id, x, y, w, h, big) {
        const k = 1;
        let s = '<g transform="translate(' + x + ',' + y + ')">';
        if (id === 'banarasi') {
          s += '<rect x="0" y="0" width="' + w + '" height="' + h + '" rx="3" fill="#9B1B4A" stroke="#6A0F31" stroke-width="1.6"/>';
          s += '<rect x="2" y="2" width="' + (w - 4) + '" height="' + (h - 4) + '" fill="none" stroke="#F5C542" stroke-width="2.4"/>';
          for (let i = 0; i < 3; i++) s += '<circle class="hl-shine" style="animation-delay:' + (i * 0.5) + 's" cx="' + (w * (0.25 + i * 0.25)) + '" cy="' + (h / 2) + '" r="' + (big ? 4.4 : 3) + '" fill="#F5C542"/>';
        } else if (id === 'kanchipuram') {
          s += '<rect x="0" y="0" width="' + w + '" height="' + h + '" rx="3" fill="#5B2A86" stroke="#3A1759" stroke-width="1.6"/>';
          for (let i = 0; i < 4; i++) s += '<path d="M' + (4 + i * ((w - 8) / 4)) + ' ' + (h - 2) + ' l' + ((w - 8) / 8) + ' -' + (h * 0.34) + ' l' + ((w - 8) / 8) + ' ' + (h * 0.34) + ' z" fill="#F5C542" opacity=".9"/>';
          s += '<rect x="2" y="2" width="' + (w - 4) + '" height="' + (h - 4) + '" fill="none" stroke="#F5C542" stroke-width="1.6"/>';
        } else if (id === 'paithani') {
          s += '<rect x="0" y="0" width="' + w + '" height="' + h + '" rx="3" fill="#14683A" stroke="#0B4526" stroke-width="1.6"/>';
          const cx = w * 0.78, cy = h / 2;
          s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (big ? 6 : 4.2) + '" fill="#F5C542"/>';
          for (let i = 0; i < 5; i++) {
            const a = Math.PI + (i / 4) * Math.PI;
            s += '<path d="M' + cx + ' ' + cy + ' L' + (cx + Math.cos(a) * (big ? 11 : 8)) + ' ' + (cy + Math.sin(a) * (big ? 11 : 8)) + '" stroke="#F5C542" stroke-width="1.4"/>';
          }
          s += '<path d="M' + (cx - 12) + ' ' + (cy + 12) + ' q10 5 20 0" fill="none" stroke="#F5C542" stroke-width="1.2"/>';
        } else {
          s += '<rect x="0" y="0" width="' + w + '" height="' + h + '" rx="3" fill="#F2E7D0" stroke="#BBA680" stroke-width="1.6"/>';
          const px = w * 0.5, py = h * 0.5;
          s += '<path d="M' + px + ' ' + (py - 8) + ' q9 4 5 11 q-3 6 -10 4 q-8 -3 -4 -11 q3 -6 9 -4 z" fill="none" stroke="#8A6320" stroke-width="1.6"/>';
          for (let i = 0; i < 3; i++) s += '<path d="M' + (6 + i * (w - 12) / 3) + ' 3 v' + (h - 6) + '" stroke="#D9C9A6" stroke-width="1"/>';
        }
        return s + '</g>';
      }
      function scene() {
        let s = '<defs>' + '<linearGradient id="hlWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7F2FB"/><stop offset="1" stop-color="#EDE4F6"/></linearGradient>' + '</defs>';
        s += '<rect width="' + W + '" height="' + H + '" fill="url(#hlWall)"/>';
        s += '<text x="14" y="24" font-size="11" font-weight="800" fill="#4A2A6B">' + esc(api.t({ en: 'four hand-woven cloths', hi: 'चार हाथ से बुने कपड़े' })) + '</text>';
        list.forEach((id) => {
          const px = PLACE_X[PIECE[id].place];
          const done = hung[id];
          s += '<g class="hl-hit" data-key="place:' + PIECE[id].place + '" role="button" tabindex="0" aria-label="' + esc(api.t(PIECE[id].placeName)) + '">';
          const shape = PLATE[id];
          s += '<rect class="hl-ring" x="' + (px - 46) + '" y="42" width="92" height="30" rx="4" fill="transparent"/>';
          if (shape.kind === 'brass') {
            s += '<rect x="' + (px - 38) + '" y="46" width="76" height="22" rx="3" fill="' + (done ? '#DCA968' : '#E3C98F') + '" stroke="#6E3F16" stroke-width="1.6"/>';
            for (let d = 0; d < 3; d++) s += '<circle cx="' + (px - 31 + d * 4) + '" cy="57" r="1.4" fill="#6E3F16"/>';
          } else if (shape.kind === 'wood') {
            s += '<rect x="' + (px - 42) + '" y="45" width="84" height="24" rx="6" fill="' + (done ? '#C08A4E' : '#C99A62') + '" stroke="#6B4423" stroke-width="1.8"/>';
            s += '<path d="M' + (px - 36) + ' 51 q18 3 36 0 M' + (px - 36) + ' 62 q18 -3 36 0" fill="none" stroke="#8A6320" stroke-width="0.9"/>';
          } else if (shape.kind === 'tile') {
            s += '<rect x="' + (px - 34) + '" y="44" width="68" height="26" rx="2" fill="' + (done ? '#BFD9E8' : '#CFE3F0') + '" stroke="#2C6E8F" stroke-width="1.8"/>';
            s += '<path d="M' + (px - 30) + ' 48 h8 M' + (px + 22) + ' 66 h8" stroke="#2C6E8F" stroke-width="1.4"/>';
          } else {
            s += '<rect x="' + (px - 36) + '" y="45" width="72" height="24" rx="10" fill="' + (done ? '#6B6152' : '#7C7263') + '" stroke="#3B352B" stroke-width="1.8"/>';
          }
          s += '<text x="' + (px + (shape.kind === 'brass' ? 4 : 0)) + '" y="61" text-anchor="middle" font-size="9.5" font-weight="800" fill="' + (shape.kind === 'slate' ? '#F7F2E6' : '#3B2410') + '">' + esc(api.t(PIECE[id].placeName)) + '</text>';
          s += '<path d="M' + px + ' 68 v8" stroke="#6E3F16" stroke-width="2"/>';
          s += '<circle cx="' + px + '" cy="78" r="2.6" fill="#6E3F16"/>';
          s += '</g>';
          if (done) s += cloth(id, px - 26, 80, 52, 46, false);
        });
        s += '<rect x="0" y="262" width="' + W + '" height="' + (H - 262) + '" fill="#C9A06A"/>';
        s += '<path d="M0 262 h' + W + '" stroke="#8A6B3A" stroke-width="2.4"/>';
        s += '<text x="14" y="280" font-size="10" font-weight="800" fill="#3B2410">' + esc(api.t({ en: 'the table', hi: 'मेज़' })) + '</text>';
        const free = list.filter((id) => !hung[id]);
        free.forEach((id, i) => {
          const x = 26 + i * (318 / Math.max(1, free.length));
          const up = picked === id ? -12 : 0;
          s += '<g class="hl-hit" data-key="piece:' + id + '" role="button" tabindex="0" aria-label="' + esc(api.t(PIECE[id].name)) + '">';
          s += '<rect class="hl-ring" x="' + (x - 4) + '" y="' + (292 + up) + '" width="88" height="64" rx="4" fill="transparent"/>';
          s += cloth(id, x, 294 + up, 80, 48, false);
          if (picked === id) s += '<rect x="' + (x - 4) + '" y="' + (292 + up) + '" width="88" height="64" rx="4" fill="none" stroke="#6D28D9" stroke-width="2.4"/>';
          // no name under a cloth: its border is the only clue until it is hung
          s += '</g>';
        });
        s += '<g class="hl-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="hl-ring" x="288" y="4" width="70" height="22" rx="5" fill="#DCA968" stroke="#6E3F16" stroke-width="1.8"/>';
        s += '<text x="323" y="19" text-anchor="middle" font-size="10" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        if (picked) {
          s += '<rect x="16" y="96" width="338" height="150" rx="8" fill="#FFFDF9" stroke="#6D28D9" stroke-width="2"/>';
          s += cloth(picked, 34, 112, 132, 118, true);
          s += '<text x="182" y="132" font-size="10.5" font-weight="800" fill="#4A2A6B">' + esc(api.t(PIECE[picked].name)) + '</text>';
          s += '<text x="182" y="152" font-size="9.5" font-weight="700" fill="#6B5A3A">' + esc(api.t({ en: 'look at the border,', hi: 'किनारा देखो,' })) + '</text>';
          s += '<text x="182" y="166" font-size="9.5" font-weight="700" fill="#6B5A3A">' + esc(api.t({ en: 'then tap a name plate', hi: 'फिर नाम की पट्टिका दबाओ' })) + '</text>';
          s += '<text x="182" y="196" font-size="9.5" fill="#3B2410">' + esc(api.t({ en: 'its border is the clue', hi: 'उसका किनारा ही सुराग़ है' })) + '</text>';
        } else {
          s += '<text x="185" y="150" text-anchor="middle" font-size="10.5" font-weight="700" fill="#6B5A3A">' +
            esc(api.t({ en: 'tap a cloth, then its name plate', hi: 'कपड़ा दबाओ, फिर उसकी नाम की पट्टिका' })) + '</text>';
        }
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'Four folded hand-woven cloths on a wooden table below four brass name plates: Varanasi, Kanchipuram, Paithan and Srinagar',
            hi: 'लकड़ी की मेज़ पर चार मुड़े हुए हाथ से बुने कपड़े, ऊपर पीतल की चार नाम पट्टिकाएँ: वाराणसी, कांचीपुरम, पैठण और श्रीनगर' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { picked = null; Object.keys(hung).forEach((x) => delete hung[x]); draw(); api.emit('reset'); return; }
        if (k.indexOf('piece:') === 0) {
          const id = k.slice(6);
          if (!api.allowed(k)) { api.nudge(k); return; }
          if (hung[id]) { api.nudge(api.t({ en: 'That cloth is already hanging up.', hi: 'वह कपड़ा टँगा हुआ है।' })); return; }
          picked = id; draw();
          api.emit('shown:' + id);
          api.record(api.t({ en: 'Picked up the ' + PIECE[id].name.en + '.', hi: PIECE[id].name.hi + ' उठाई।' }));
          return;
        }
        if (k.indexOf('place:') === 0) {
          const place = k.slice(6);
          if (!picked) { api.nudge(api.t({ en: 'Lift a cloth from the table first.', hi: 'पहले मेज़ से कपड़ा उठाओ।' })); return; }
          const id = picked;
          if (PIECE[id].place !== place) {
            api.emit('wrong:' + id);
            api.nudge(api.t({ en: 'That is not where this cloth is woven. Look at its border and try again.', hi: 'यह कपड़ा वहाँ नहीं बुना जाता। किनारा देखो और फिर कोशिश करो।' }));
            return;
          }
          hung[id] = true; picked = null; draw();
          api.emit('hung:' + id);
          api.record(api.t({ en: 'The ' + PIECE[id].name.en + ' hangs in ' + PIECE[id].placeName.en + '.', hi: PIECE[id].name.hi + ' ' + PIECE[id].placeName.hi + ' में टँगी।' }));
          if (Object.keys(hung).length === list.length) { api.emit('all-hung'); api.celebrate(); }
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
