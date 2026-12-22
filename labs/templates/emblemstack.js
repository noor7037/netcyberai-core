// NetCyberAI Labs: the State Emblem built up in the order the real Lion Capital is stacked. Six name chips wait in
// a tray on the left: the motto, the lotus base, the abacus with the chakra and the bull and horse, the three lions,
// and two things that are national symbols but are not part of the emblem at all (the tiger, the peacock). Tapping an
// emblem part in the right order drops it into place, bottom layer first; tapping the tiger or the peacock tags it as
// the national animal or bird and leaves it in the tray.
// Config: { parts: [six names] }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const ORDER = ['motto', 'lotus', 'abacus', 'lions'];
  const SYMBOL = { tiger: { en: 'national animal', hi: 'राष्ट्रीय पशु' }, peacock: { en: 'national bird', hi: 'राष्ट्रीय पक्षी' } };
  const NAME = {
    motto: { en: 'the motto', hi: 'आदर्श वाक्य' },
    lotus: { en: 'the lotus base', hi: 'कमल का आधार' },
    abacus: { en: 'the abacus', hi: 'अबेकस' },
    lions: { en: 'the three lions', hi: 'तीन शेर' },
    tiger: { en: 'the tiger', hi: 'बाघ' },
    peacock: { en: 'the peacock', hi: 'मोर' },
  };
  const ALL = ['motto', 'lotus', 'abacus', 'lions', 'tiger', 'peacock'];
  const SITE = { motto: { x: 232, y: 300 }, lotus: { x: 232, y: 270 }, abacus: { x: 232, y: 228 }, lions: { x: 232, y: 176 } };

  NCA_T.register({
    id: 'emblemstack',
    meta: {
      colour: '#B45309',
      tier: 'mid',
      name: { en: 'Building the emblem', hi: 'राजचिह्न बनाओ' },
      about: { en: 'The State Emblem is the Lion Capital of Ashoka. Build it from the bottom up: the motto, the lotus base, the abacus with the chakra, then the three lions. The tiger and the peacock are national symbols too, but they are not part of it.',
               hi: 'राजचिह्न अशोक की सिंह-मुद्रा है। इसे नीचे से ऊपर बनाओ: आदर्श वाक्य, कमल का आधार, चक्र वाला अबेकस, फिर तीन शेर। बाघ और मोर भी राष्ट्रीय प्रतीक हैं, पर इस चिह्न में नहीं हैं।' },
      subjects: 'evs 4-6 (national symbols), social science 6-7 (the Mauryan empire)',
      config: '{ parts: [six names] }',
      targets: ['part:motto', 'part:lotus', 'part:abacus', 'part:lions', 'part:tiger', 'part:peacock', 'reset'],
      events: ['placed:motto', 'placed:lotus', 'placed:abacus', 'placed:lions', 'tagged:tiger', 'tagged:peacock', 'wrong:motto', 'wrong:lotus', 'wrong:abacus', 'wrong:lions', 'wrong:tiger', 'wrong:peacock', 'emblem-done', 'reset'],
      notes: 'The stacking order is the domain rule: in the real Lion Capital the motto sits below the lotus base, the abacus above it, and the lions on top, so a config cannot place them in any other order. The tiger and the peacock are drawn as animals, not as emblem layers, and tapping them tags them rather than stacking them.',
    },
    css: `
.es-chip { cursor: pointer; }
.es-chip:focus-visible .es-ring { stroke: #02CFF9; stroke-width: 3.4; }
@keyframes esDrop { from { transform: translateY(-22px); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
.es-drop { animation: esDrop .55s ease-out 1 both; }
@keyframes esGlow { 0%,100% { opacity: .35 } 50% { opacity: 1 } }
.es-glow { animation: esGlow 2s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .es-drop, .es-glow { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.parts !== undefined) {
        if (!Array.isArray(c.parts) || c.parts.length !== 6) {
          e.push('parts must list exactly six names: four emblem layers, the tiger and the peacock');
        } else {
          const seen = {};
          c.parts.forEach((k) => {
            if (ALL.indexOf(k) < 0) e.push('unknown part "' + k + '": use motto, lotus, abacus, lions, tiger, peacock');
            if (seen[k]) e.push('"' + k + '" is listed twice');
            seen[k] = 1;
          });
          ORDER.forEach((k) => { if (c.parts.indexOf(k) < 0) e.push('the emblem layer "' + k + '" is missing, so the emblem can never be finished'); });
        }
      }
      return e;
    },

    keys() {
      return {
        targets: ALL.map((k) => 'part:' + k).concat(['reset']),
        events: ORDER.map((k) => 'placed:' + k).concat(['tagged:tiger', 'tagged:peacock'], ALL.map((k) => 'wrong:' + k), ['emblem-done', 'reset']),
      };
    },

    demo: { parts: ['motto', 'lotus', 'abacus', 'lions', 'tiger', 'peacock'] },

    mount(root, config, api) {
      const parts = (config && Array.isArray(config.parts) && config.parts.length === 6) ? config.parts : ALL.slice();
      const placed = {};
      const tagged = {};
      let newest = null;
      const nm = (k) => api.t(NAME[k]);

      function layer(k) {
        const c = SITE[k];
        if (k === 'motto') {
          return '<text x="' + c.x + '" y="' + c.y + '" text-anchor="middle" font-size="12" font-weight="800" fill="#5B3A1E">सत्यमेव जयते</text>';
        }
        if (k === 'lotus') {
          let g = '<rect x="' + (c.x - 56) + '" y="' + (c.y + 8) + '" width="112" height="7" rx="3.5" fill="#E2CFAE" stroke="#8C6A4A" stroke-width="1.8"/>';
          // a row of round lotus petals on the base, the middle one tallest
          for (let i = 0; i < 7; i++) {
            const dx = -42 + i * 14;
            const ry = i === 3 ? 15 : i === 2 || i === 4 ? 13 : 11;
            g += '<ellipse cx="' + (c.x + dx) + '" cy="' + (c.y + 8 - ry + 2) + '" rx="6.4" ry="' + ry + '" fill="#F3DFC4" stroke="#8C6A4A" stroke-width="1.4"/>';
          }
          return g;
        }
        if (k === 'abacus') {
          let g = '<rect x="' + (c.x - 54) + '" y="' + (c.y - 18) + '" width="108" height="36" rx="3" fill="#E9DCC3" stroke="#8C6A4A" stroke-width="2"/>';
          g += '<circle cx="' + c.x + '" cy="' + c.y + '" r="14" fill="none" stroke="#5B3A1E" stroke-width="2.2"/>';
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2;
            g += '<circle cx="' + (c.x + Math.cos(a) * 9).toFixed(1) + '" cy="' + (c.y + Math.sin(a) * 9).toFixed(1) + '" r="1.3" fill="#5B3A1E"/>';
          }
          // the bull, facing left: body, legs, head with a horn
          g += '<ellipse cx="' + (c.x - 34) + '" cy="' + (c.y + 6) + '" rx="9" ry="5.4" fill="#B9A582" stroke="#6B5540" stroke-width="1.2"/>';
          g += '<path d="M' + (c.x - 39) + ' ' + (c.y + 11) + ' v5 M' + (c.x - 34) + ' ' + (c.y + 11) + ' v5 M' + (c.x - 29) + ' ' + (c.y + 11) + ' v5" stroke="#6B5540" stroke-width="1.3"/>';
          g += '<circle cx="' + (c.x - 44) + '" cy="' + (c.y + 2) + '" r="3.6" fill="#B9A582" stroke="#6B5540" stroke-width="1.2"/>';
          g += '<path d="M' + (c.x - 46) + ' ' + (c.y - 1) + ' q-3 -4 -6 -2" fill="none" stroke="#6B5540" stroke-width="1.3"/>';
          // the horse, facing right: body, legs, arched neck and tail
          g += '<ellipse cx="' + (c.x + 32) + '" cy="' + (c.y + 6) + '" rx="9" ry="5" fill="#B9A582" stroke="#6B5540" stroke-width="1.2"/>';
          g += '<path d="M' + (c.x + 27) + ' ' + (c.y + 10) + ' v6 M' + (c.x + 32) + ' ' + (c.y + 10) + ' v6 M' + (c.x + 37) + ' ' + (c.y + 10) + ' v6" stroke="#6B5540" stroke-width="1.3"/>';
          g += '<path d="M' + (c.x + 39) + ' ' + (c.y + 3) + ' q4 -6 6 -9" fill="none" stroke="#6B5540" stroke-width="3"/>';
          g += '<circle cx="' + (c.x + 46) + '" cy="' + (c.y - 7) + '" r="3" fill="#B9A582" stroke="#6B5540" stroke-width="1.2"/>';
          g += '<path d="M' + (c.x + 23) + ' ' + (c.y + 2) + ' q-5 6 -2 10" fill="none" stroke="#6B5540" stroke-width="1.4"/>';
          return g;
        }
        // the three lions: a scalloped mane mass, ears inside it, a muzzle that projects, and the
        // middle head turned a little so the three are not copies
        const lion = (x, y, sc, turn) => {
          let o = '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')">';
          // mane: ten outward scallops on a ring of radius 14
          let mane = '';
          const N = 10, R = 14;
          for (let i = 0; i <= N; i++) {
            const a = (i / N) * Math.PI * 2 - Math.PI / 2;
            const px = (Math.cos(a) * R).toFixed(1), py = (Math.sin(a) * R).toFixed(1);
            mane += (i ? 'A 5 5 0 0 1 ' : 'M ') + px + ' ' + py + (i ? '' : ' ');
          }
          mane = mane.trim() + ' Z';
          o += '<path d="' + mane + '" fill="#C7AE86" stroke="#7A5A36" stroke-width="1.8" stroke-linejoin="round"/>';
          // ears, sitting inside the mane line
          o += '<circle cx="-8.4" cy="-7.4" r="3.4" fill="#E3CFAE" stroke="#7A5A36" stroke-width="1.3"/>';
          o += '<circle cx="8.4" cy="-7.4" r="3.4" fill="#E3CFAE" stroke="#7A5A36" stroke-width="1.3"/>';
          // face, then a muzzle that pushes out of it
          o += '<circle cx="0" cy="-1" r="9.6" fill="#E3CFAE" stroke="#7A5A36" stroke-width="1.8"/>';
          const mx = turn ? 2.6 : 0;
          o += '<ellipse cx="' + mx + '" cy="5.4" rx="6" ry="4.4" fill="#F0E0C4" stroke="#7A5A36" stroke-width="1.4"/>';
          o += '<path d="M' + (mx - 2.2) + ' 3.2 h4.4 l-2.2 2.4 z" fill="#5B3A1E"/>';
          o += '<path d="M' + mx + ' 5.6 v1.6 M' + mx + ' 7.2 q-2.4 2 -4.2 0 M' + mx + ' 7.2 q2.4 2 4.2 0" fill="none" stroke="#5B3A1E" stroke-width="1.1"/>';
          o += '<circle cx="' + (turn ? -3.6 : -3.8) + '" cy="-3.4" r="1.5" fill="#3B2410"/>';
          if (!turn) o += '<circle cx="3.8" cy="-3.4" r="1.5" fill="#3B2410"/>';
          o += '<path d="M-6.4 -6.6 q3 -2.6 6 -1" fill="none" stroke="#7A5A36" stroke-width="1.2"/>';
          o += '</g>';
          return o;
        };
        return lion(c.x - 36, c.y + 8, 0.9, false) + lion(c.x + 36, c.y + 8, 0.9, false) + lion(c.x, c.y, 1.06, true);
      }

      function scene() {
        let s = '<rect width="' + W + '" height="' + H + '" fill="#F7F1E4"/>';
        s += '<text x="14" y="22" font-size="10.5" font-weight="800" fill="#6E4A1E">' + esc(api.t({ en: 'the emblem, from the bottom up', hi: 'राजचिह्न, नीचे से ऊपर' })) + '</text>';
        s += '<rect x="118" y="60" width="230" height="264" rx="8" fill="#FFFDF6" stroke="#D9C7A6" stroke-width="1.6"/>';
        // the frame the layers land in
        s += '<path d="M132 318 h202" stroke="#D9C7A6" stroke-width="2" stroke-dasharray="5 5"/>';
        ORDER.forEach((k) => {
          if (!placed[k]) return;
          s += '<g class="' + (newest === k ? 'es-drop' : '') + '">' + layer(k) + '</g>';
        });
        if (Object.keys(placed).length === 0) {
          s += '<text x="232" y="196" text-anchor="middle" font-size="10.5" font-weight="700" fill="#B9A582">' + esc(api.t({ en: 'nothing built yet', hi: 'अभी कुछ नहीं बना' })) + '</text>';
        }
        // the tray of names
        parts.forEach((k, i) => {
          const y = 56 + i * 40;
          const on = !!placed[k], tag = !!tagged[k];
          s += '<g class="es-chip" data-key="part:' + k + '" role="button" tabindex="0" aria-label="' + esc(nm(k)) + '">';
          s += '<rect class="es-ring" x="8" y="' + y + '" width="104" height="32" rx="5" fill="' + (on ? '#E7D9BE' : tag ? '#D9EBDD' : '#FFFFFF') + '" stroke="' + (on ? '#8C6A4A' : tag ? '#2F7A46' : '#5C6672') + '" stroke-width="1.8"/>';
          s += '<text x="60" y="' + (y + 14) + '" text-anchor="middle" font-size="10" font-weight="800" fill="#2B2B2B">' + esc(nm(k)) + '</text>';
          if (tag) s += '<text x="60" y="' + (y + 27) + '" text-anchor="middle" font-size="8.5" font-weight="700" fill="#2F7A46">' + esc(api.t(SYMBOL[k])) + '</text>';
          else if (on) s += '<text x="60" y="' + (y + 27) + '" text-anchor="middle" font-size="8.5" font-weight="700" fill="#6E4A1E">' + esc(api.t({ en: 'in place', hi: 'लग गया' })) + '</text>';
          s += '</g>';
        });
        s += '<g class="es-chip" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect x="8" y="330" width="104" height="26" rx="5" fill="#F3E3C8" stroke="#8C6A4A" stroke-width="1.8"/>';
        s += '<text x="60" y="347" text-anchor="middle" font-size="10.5" font-weight="800" fill="#5B3A1E">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A frame for the State Emblem and six name chips: the motto, the lotus base, the abacus, the three lions, the tiger, the peacock',
            hi: 'राजचिह्न के लिए खाली जगह और छह नाम: आदर्श वाक्य, कमल का आधार, अबेकस, तीन शेर, बाघ, मोर' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') {
          Object.keys(placed).forEach((x) => delete placed[x]);
          Object.keys(tagged).forEach((x) => delete tagged[x]);
          newest = null; draw(); api.emit('reset'); return;
        }
        if (k.indexOf('part:') !== 0) return;
        const id = k.slice(5);
        if (SYMBOL[id]) {
          if (tagged[id]) { api.nudge(api.t({ en: 'Already tagged. It is a national symbol, but it is not part of the emblem.', hi: 'पहले ही चिह्नित है। यह राष्ट्रीय प्रतीक है, पर राजचिह्न का हिस्सा नहीं।' })); return; }
          tagged[id] = true; draw();
          api.emit('tagged:' + id);
          api.record(api.t({ en: 'The ' + NAME[id].en + ' is the ' + SYMBOL[id].en + ', but it is not drawn on the emblem.', hi: NAME[id].hi + ' ' + SYMBOL[id].hi + ' है, पर राजचिह्न पर नहीं बना है।' }));
          return;
        }
        if (placed[id]) { api.nudge(api.t({ en: 'That layer is already in place.', hi: 'वह परत लग चुकी है।' })); return; }
        const next = ORDER[Object.keys(placed).length];
        if (id !== next) {
          api.emit('wrong:' + id);
          api.nudge(api.t({ en: 'Not this one yet. Build from the bottom: what sits lowest in the emblem?', hi: 'अभी यह नहीं। नीचे से बनाओ: राजचिह्न में सबसे नीचे क्या है?' }));
          return;
        }
        placed[id] = true; newest = id; draw();
        api.emit('placed:' + id);
        api.record(api.t({
          en: id === 'motto' ? 'The motto sits at the very bottom: Satyameva Jayate, truth alone wins.'
            : id === 'lotus' ? 'Above it, the lotus base.'
            : id === 'abacus' ? 'The abacus carries the chakra in the middle, with the bull and the horse beside it.'
            : 'And on top, the three lions, with only their heads showing.',
          hi: id === 'motto' ? 'सबसे नीचे आदर्श वाक्य: सत्यमेव जयते।'
            : id === 'lotus' ? 'उसके ऊपर कमल का आधार।'
            : id === 'abacus' ? 'अबेकस के बीच में चक्र है, दोनों ओर बैल और घोड़ा।'
            : 'और सबसे ऊपर तीन शेर, जिनके सिर दिखते हैं।',
        }));
        if (Object.keys(placed).length === 4) { api.emit('emblem-done'); api.celebrate(); }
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
