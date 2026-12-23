// NetCyberAI Labs: electricity at home. Six things from a house, two baskets. Sort each thing into the basket it
// belongs in: things that need electricity to work, and things that work without it. A thing that needs current only
// works when it is plugged in, so the plug is drawn on the basket and not on the thing.
// Config: { items: 6 }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;

  const THINGS = [
    { id: 'bulb', yes: true, en: 'bulb', hi: 'बल्ब', col: '#F59E0B', why: { en: 'it lights only when it is plugged in', hi: 'यह तभी जलता है जब प्लग लगा हो' } },
    { id: 'fan', yes: true, en: 'fan', hi: 'पंखा', col: '#0EA5E9', why: { en: 'its motor turns only when it is plugged in', hi: 'इसका मोटर तभी घूमता है जब प्लग लगा हो' } },
    { id: 'tv', yes: true, en: 'TV', hi: 'टीवी', col: '#6366F1', why: { en: 'the picture comes only when it is plugged in', hi: 'तस्वीर तभी आती है जब प्लग लगा हो' } },
    { id: 'broom', yes: false, en: 'broom', hi: 'झाड़ू', col: '#A16207', why: { en: 'your hands do the work', hi: 'काम आपके हाथ करते हैं' } },
    { id: 'bucket', yes: false, en: 'bucket', hi: 'बाल्टी', col: '#0F766E', why: { en: 'you carry the water, nothing is plugged in', hi: 'पानी आप उठाते हैं, कुछ भी प्लग में नहीं' } },
    { id: 'pankha', yes: false, en: 'hand fan', hi: 'हाथ का पंखा', col: '#B45309', why: { en: 'you wave it with your hand', hi: 'इसे हाथ से हिलाते हैं' } },
  ];

  NCA_T.register({
    id: 'homepower',
    meta: {
      colour: '#1D4ED8',
      tier: 'mid',
      name: { en: 'Which things need electricity', hi: 'किन चीज़ों को बिजली चाहिए' },
      about: { en: 'Six things from a house. Pick one, then tap the basket it belongs in: things that need electricity to work, or things that work without it. The bulb, the fan and the TV only work when they are plugged in. The broom, the bucket and the hand fan work with your own hands.',
               hi: 'घर की छह चीज़ें। एक चुनो, फिर उस टोकरी को छुओ जिसमें वह आती है: जिन्हें बिजली चाहिए, या जो बिना बिजली के चलती हैं। बल्ब, पंखा और टीवी प्लग लगने पर ही चलते हैं। झाड़ू, बाल्टी और हाथ का पंखा आपके हाथों से चलते हैं।' },
      subjects: 'evs 4-6 (electricity at home, machines)',
      config: '{ items: 6 }',
      targets: ['item:bulb', 'item:fan', 'item:tv', 'item:broom', 'item:bucket', 'item:pankha', 'bin:yes', 'bin:no', 'reset'],
      events: ['picked', 'placed:yes', 'placed:no', 'wrong', 'done', 'reset'],
      notes: 'A thing only leaves the shelf when it lands in the basket it truly belongs in, so the finished picture can never show a broom in the electricity basket. Every reason line names the thing that was just placed, so the words and the drawn basket always agree.',
    },
    css: `
.hp-hit { cursor: pointer; }
.hp-hit:focus-visible .hp-ring { stroke: #02CFF9; stroke-width: 3.2; }
.hp-pick .hp-ring { stroke: #1D4ED8; stroke-width: 3.4; }
@keyframes hpShake { 0%,100% { transform: translateX(0) } 25% { transform: translateX(-5px) } 75% { transform: translateX(5px) } }
.hp-shake { animation: hpShake .35s ease-in-out 2; }
@keyframes hpDrop { from { opacity: 0; transform: translateY(-14px) } to { opacity: 1; transform: translateY(0) } }
.hp-drop { animation: hpDrop .45s ease-out both; }
@media (prefers-reduced-motion: reduce) { .hp-shake, .hp-drop { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.items !== undefined && c.items !== 6) e.push('items must be 6');
      return e;
    },

    keys() {
      return { targets: ['item:bulb', 'item:fan', 'item:tv', 'item:broom', 'item:bucket', 'item:pankha', 'bin:yes', 'bin:no', 'reset'],
        events: ['picked', 'placed:yes', 'placed:no', 'wrong', 'done', 'reset'] };
    },

    demo: { items: 6 },

    mount(root, config, api) {
      const yes = [], no = [];
      let picked = null, wrong = null, lastRight = null, done = false;

      function icon(t, cx, cy, k) {
        const c = t.col;
        let g = '<g>';
        if (t.id === 'bulb') {
          g += '<circle cx="' + cx + '" cy="' + (cy - 2 * k) + '" r="' + 13 * k + '" fill="' + c + '" stroke="#92400E" stroke-width="' + 1.6 * k + '"/>';
          g += '<path d="M' + (cx - 6 * k) + ' ' + (cy + 10 * k) + ' h' + 12 * k + ' M' + (cx - 6 * k) + ' ' + (cy + 14 * k) + ' h' + 12 * k + '" stroke="#78716C" stroke-width="' + 2.4 * k + '"/>';
          g += '<path d="M' + (cx - 4 * k) + ' ' + (cy - 2 * k) + ' q' + 4 * k + ' ' + 5 * k + ' ' + 8 * k + ' 0" stroke="#FEF3C7" stroke-width="' + 1.6 * k + '" fill="none"/>';
        } else if (t.id === 'fan') {
          g += '<circle cx="' + cx + '" cy="' + (cy - 3 * k) + '" r="' + 4 * k + '" fill="#334155"/>';
          [0, 120, 240].forEach((a) => {
            const r = (a * Math.PI) / 180;
            const bx = cx + Math.cos(r) * 11 * k, by = (cy - 3 * k) + Math.sin(r) * 11 * k;
            g += '<ellipse cx="' + bx.toFixed(1) + '" cy="' + by.toFixed(1) + '" rx="' + 8 * k + '" ry="' + 5 * k + '" fill="' + c + '" stroke="#075985" stroke-width="' + 1.2 * k + '" transform="rotate(' + a + ' ' + bx.toFixed(1) + ' ' + by.toFixed(1) + ')"/>';
          });
          g += '<path d="M' + cx + ' ' + (cy + 6 * k) + ' v' + 10 * k + '" stroke="#475569" stroke-width="' + 2.6 * k + '"/>';
          g += '<path d="M' + (cx - 9 * k) + ' ' + (cy + 17 * k) + ' h' + 18 * k + '" stroke="#475569" stroke-width="' + 2.6 * k + '" stroke-linecap="round"/>';
        } else if (t.id === 'tv') {
          g += '<rect x="' + (cx - 16 * k) + '" y="' + (cy - 14 * k) + '" width="' + 32 * k + '" height="' + 22 * k + '" rx="' + 3 * k + '" fill="#1F2937" stroke="#111827" stroke-width="' + 1.6 * k + '"/>';
          g += '<rect x="' + (cx - 13 * k) + '" y="' + (cy - 11 * k) + '" width="' + 26 * k + '" height="' + 16 * k + '" fill="' + c + '"/>';
          g += '<path d="M' + (cx - 8 * k) + ' ' + (cy + 8 * k) + ' l-' + 4 * k + ' ' + 6 * k + ' M' + (cx + 8 * k) + ' ' + (cy + 8 * k) + ' l' + 4 * k + ' ' + 6 * k + '" stroke="#111827" stroke-width="' + 2.2 * k + '"/>';
        } else if (t.id === 'broom') {
          g += '<path d="M' + (cx + 7 * k) + ' ' + (cy - 16 * k) + ' L' + (cx - 2 * k) + ' ' + (cy + 4 * k) + '" stroke="' + c + '" stroke-width="' + 3.4 * k + '" stroke-linecap="round"/>';
          g += '<path d="M' + (cx - 12 * k) + ' ' + (cy + 16 * k) + ' q' + 10 * k + ' -14 ' + 14 * k + ' -12' + ' q' + 2 * k + ' 8 -' + 4 * k + ' ' + 14 * k + ' Z" fill="#EAB308" stroke="#A16207" stroke-width="' + 1.4 * k + '"/>';
        } else if (t.id === 'bucket') {
          g += '<path d="M' + (cx - 12 * k) + ' ' + (cy - 8 * k) + ' h' + 24 * k + ' l-' + 4 * k + ' ' + 24 * k + ' h-' + 16 * k + ' Z" fill="' + c + '" stroke="#134E4A" stroke-width="' + 1.6 * k + '"/>';
          g += '<path d="M' + (cx - 12 * k) + ' ' + (cy - 8 * k) + ' q' + 12 * k + ' -10 ' + 24 * k + ' 0" stroke="#134E4A" stroke-width="' + 1.8 * k + '" fill="none"/>';
          g += '<path d="M' + (cx - 10 * k) + ' ' + (cy - 3 * k) + ' h' + 20 * k + '" stroke="#7DD3FC" stroke-width="' + 3 * k + '"/>';
        } else {
          g += '<path d="M' + (cx - 2 * k) + ' ' + (cy + 16 * k) + ' L' + (cx - 14 * k) + ' ' + (cy - 10 * k) + ' q' + 16 * k + ' -10 ' + 22 * k + ' 4 Z" fill="' + c + '" stroke="#7C2D12" stroke-width="' + 1.4 * k + '"/>';
          g += '<path d="M' + (cx - 1 * k) + ' ' + (cy + 14 * k) + ' l' + 4 * k + ' ' + 4 * k + '" stroke="#7C2D12" stroke-width="' + 2.6 * k + '" stroke-linecap="round"/>';
        }
        return g + '</g>';
      }

      function scene() {
        let s = '<rect width="' + W + '" height="' + H + '" fill="#F8FAFC"/>';
        s += '<text x="14" y="24" font-size="10.5" font-weight="800" fill="#1E3A8A">' + esc(api.t({ en: 'two baskets: which one?', hi: 'दो टोकरियाँ: कौन सी' })) + '</text>';

        const bins = [
          { key: 'bin:yes', x: 12, w: 164, title: { en: 'needs electricity', hi: 'बिजली चाहिए' }, col: '#1D4ED8', bg: '#DBEAFE', list: yes, id: 'yes' },
          { key: 'bin:no', x: 194, w: 164, title: { en: 'works without it', hi: 'बिना बिजली चलती है' }, col: '#15803D', bg: '#DCFCE7', list: no, id: 'no' },
        ];
        bins.forEach((b) => {
          const flash = (wrong && wrong.bin === b.id) ? ' hp-shake' : '';
          s += '<g class="hp-hit' + flash + '" data-key="' + b.key + '" role="button" tabindex="0" aria-label="' + esc(api.t(b.title)) + '">';
          s += '<rect class="hp-ring" x="' + b.x + '" y="34" width="' + b.w + '" height="96" rx="10" fill="' + b.bg + '" stroke="' + b.col + '" stroke-width="2.2"/>';
          s += '<text x="' + (b.x + b.w / 2) + '" y="50" text-anchor="middle" font-size="9.6" font-weight="800" fill="' + b.col + '">' + esc(api.t(b.title)) + '</text>';
          if (b.id === 'yes') {
            const px = b.x + b.w / 2;
            s += '<path d="M' + (px - 5) + ' 56 v5 M' + (px + 5) + ' 56 v5" stroke="' + b.col + '" stroke-width="2.2" stroke-linecap="round"/>';
            s += '<rect x="' + (px - 10) + '" y="61" width="20" height="11" rx="4" fill="' + b.col + '"/>';
            s += '<path d="M' + px + ' 72 q-7 6 1 10" stroke="' + b.col + '" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
          } else {
            s += '<path d="M' + (b.x + b.w / 2) + ' 58 v10 M' + (b.x + b.w / 2 - 6) + ' 68 q6 8 12 0" stroke="' + b.col + '" stroke-width="1.8" fill="none"/>';
          }
          b.list.forEach((id, i) => {
            const thing = THINGS.find((x) => x.id === id);
            if (!thing) return;
            const ix = b.x + 32 + i * 50, iy = 105;
            s += '<g class="hp-drop">' + icon(thing, ix, iy, 0.78) + '</g>';
            s += '<path d="M' + (ix - 6) + ' ' + (iy + 17) + ' l4 4 l7 -8" stroke="' + b.col + '" stroke-width="2.2" fill="none"/>';
          });
          s += '</g>';
        });

        // the shelf of things still to sort
        const left = THINGS.filter((t) => yes.indexOf(t.id) < 0 && no.indexOf(t.id) < 0);
        left.forEach((t, i) => {
          const cx = 72 + (i % 3) * 118, cy = 190 + Math.floor(i / 3) * 78;
          const on = (picked === t.id);
          const flash = (wrong && wrong.item === t.id) ? ' hp-shake' : '';
          s += '<g class="hp-hit' + (on ? ' hp-pick' : '') + flash + '" data-key="item:' + t.id + '" role="button" tabindex="0" aria-label="' + esc(api.t({ en: t.en, hi: t.hi })) + '">';
          s += '<rect class="hp-ring" x="' + (cx - 52) + '" y="' + (cy - 32) + '" width="104" height="66" rx="9" fill="#FFFFFF" stroke="' + (on ? '#1D4ED8' : '#CBD5E1') + '" stroke-width="2"/>';
          s += icon(t, cx, cy - 6, 0.95);
          s += '<text x="' + cx + '" y="' + (cy + 28) + '" text-anchor="middle" font-size="9.4" font-weight="700" fill="#334155">' + esc(api.t({ en: t.en, hi: t.hi })) + '</text>';
          s += '</g>';
        });
        if (left.length === 0) {
          s += '<text x="185" y="215" text-anchor="middle" font-size="11" font-weight="800" fill="#15803D">' + esc(api.t({ en: 'every thing is in its basket', hi: 'हर चीज़ अपनी टोकरी में है' })) + '</text>';
        }

        // the card: the first line says what happened, the second says why
        let a, b;
        if (wrong) {
          const t = THINGS.find((x) => x.id === wrong.item);
          a = api.t({ en: 'Not the ' + t.en + ': it ' + (t.yes ? 'does' : 'does not') + ' need electricity.',
            hi: t.hi + ' नहीं: इसे बिजली ' + (t.yes ? 'चाहिए' : 'नहीं चाहिए') + '।' });
          b = api.t({ en: t.why.en.charAt(0).toUpperCase() + t.why.en.slice(1) + '.', hi: t.why.hi + '।' });
        } else if (picked) {
          const t = THINGS.find((x) => x.id === picked);
          a = api.t({ en: 'You picked the ' + t.en + '.', hi: 'आपने ' + t.hi + ' चुना।' });
          b = api.t({ en: 'Which basket does it belong in?', hi: 'यह किस टोकरी में आती है?' });
        } else if (lastRight) {
          const t = THINGS.find((x) => x.id === lastRight);
          a = api.t({ en: 'Right: the ' + t.en + (t.yes ? ' needs electricity.' : ' works without electricity.'),
            hi: 'सही: ' + t.hi + (t.yes ? ' को बिजली चाहिए।' : ' बिना बिजली चलती है।') });
          b = api.t({ en: 'Because ' + t.why.en + '.', hi: 'क्योंकि ' + t.why.hi + '।' });
        } else {
          a = api.t({ en: 'Pick a thing, then tap its basket.', hi: 'एक चीज़ चुनो, फिर उसकी टोकरी छुओ।' });
          b = api.t({ en: 'The bulb, the fan and the TV are on the shelf too.', hi: 'बल्ब, पंखा और टीवी भी ताक पर हैं।' });
        }
        s += '<rect x="12" y="312" width="346" height="44" rx="8" fill="#FFFFFF" stroke="#1D4ED8" stroke-width="1.8"/>';
        s += '<text x="22" y="329" font-size="9.4" font-weight="800" fill="#1E3A8A">' + esc(a) + '</text>';
        s += '<text x="22" y="345" font-size="9.2" font-weight="700" fill="#334155">' + esc(b) + '</text>';

        s += '<g class="hp-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से' })) + '"><rect class="hp-ring" x="298" y="360" width="30" height="22" rx="11" fill="#E0E7FF" stroke="#1D4ED8" stroke-width="1.8"/><path d="M313 365 a6 6 0 1 1 -4.8 2.4" stroke="#1D4ED8" stroke-width="2" fill="none" stroke-linecap="round"/></g>';

        return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' +
          esc(api.t({ en: 'Six things from a house on a shelf and two baskets: one for things that need electricity, one for things that work without it',
            hi: 'घर की छह चीज़ें एक ताक पर और दो टोकरियाँ: एक उनके लिए जिन्हें बिजली चाहिए, एक उनके लिए जो बिना बिजली चलती हैं' })) + '">' + s + '</svg>';
      }

      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { yes.length = 0; no.length = 0; picked = null; wrong = null; lastRight = null; done = false; draw(); api.emit('reset'); return; }
        if (k.indexOf('item:') === 0) {
          picked = k.slice(5); wrong = null; lastRight = null; draw();
          api.emit('picked');
          return;
        }
        if (k === 'bin:yes' || k === 'bin:no') {
          if (!picked) return;
          const t = THINGS.find((x) => x.id === picked);
          const wantYes = (k === 'bin:yes');
          if (t.yes === wantYes) {
            (wantYes ? yes : no).push(t.id);
            picked = null; wrong = null; lastRight = t.id;
            done = (yes.length + no.length) === THINGS.length;
            draw();
            api.emit(wantYes ? 'placed:yes' : 'placed:no');
            api.record(api.t({ en: 'The ' + t.en + ' goes in the basket for things that ' + (wantYes ? 'need electricity, because ' : 'work without electricity, because ') + t.why.en + '.',
              hi: t.hi + ' उस टोकरी में जाती है जिन्हें ' + (wantYes ? 'बिजली चाहिए, क्योंकि ' : 'बिना बिजली चलती हैं, क्योंकि ') + t.why.hi + '।' }));
            if (done) api.emit('done');
          } else {
            wrong = { bin: wantYes ? 'yes' : 'no', item: t.id };
            draw();
            api.emit('wrong');
            api.record(api.t({ en: 'The ' + t.en + ' does not go there: ' + t.why.en + '.', hi: t.hi + ' वहाँ नहीं जाती: ' + t.why.hi + '।' }));
          }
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
