// NetCyberAI Labs: what the market brings, month by month. A strip of the twelve months, five things that grow near the
// town, and a basket. Tap something in the tray and the months it comes to the market light up on the strip.
// Config: { crops: [five names] }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const MON = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  const MONFULL = {
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
  };
  const CROP = {
    palak: { m: [10, 11, 0, 1], col: '#166534', name: { en: 'spinach', hi: 'पालक' } },
    matar: { m: [10, 11, 0, 1], col: '#65A30D', name: { en: 'peas', hi: 'मटर' } },
    aam: { m: [4, 5, 6], col: '#EA9A16', name: { en: 'mango', hi: 'आम' } },
    lauki: { m: [3, 4, 5, 6, 7], col: '#84CC16', name: { en: 'gourd', hi: 'लौकी' } },
    amrud: { m: [10, 11, 0], col: '#B7C93B', name: { en: 'guava', hi: 'अमरूद' } },
  };
  const ORDER = ['palak', 'matar', 'aam', 'lauki', 'amrud'];

  function produce(kind, cx, cy, sc) {
    const k = CROP[kind];
    let s = '<g transform="translate(' + cx + ',' + cy + ') scale(' + sc + ')">';
    if (kind === 'palak') {
      s += '<path d="M0 34 v-14" stroke="#4B7A2A" stroke-width="3"/>';
      [[-16, -6, 14, 22], [16, -8, 13, 20], [-4, -14, 13, 26], [8, -2, 11, 20]].forEach((l) => {
        s += '<ellipse cx="' + l[0] + '" cy="' + l[1] + '" rx="' + l[2] + '" ry="' + l[3] + '" fill="' + k.col + '" stroke="#0B4F26" stroke-width="1.4" transform="rotate(' + (l[0] * 0.9) + ' ' + l[0] + ' ' + l[1] + ')"/>';
      });
    } else if (kind === 'matar') {
      s += '<path d="M-26 8 q26 -22 52 -6 q-24 20 -52 6 z" fill="' + k.col + '" stroke="#3F6212" stroke-width="1.6"/>';
      [-16, -4, 8, 20].forEach((x, i) => { s += '<circle cx="' + x + '" cy="' + (4 - i * 1.6) + '" r="5" fill="#A3E635" stroke="#3F6212" stroke-width="1.3"/>'; });
    } else if (kind === 'aam') {
      s += '<path d="M0 -22 q22 6 18 24 q-3 16 -18 16 q-15 0 -18 -16 q-4 -18 18 -24 z" fill="' + k.col + '" stroke="#B45309" stroke-width="1.8"/>';
      s += '<path d="M0 -22 q4 -8 10 -10" stroke="#4B7A2A" stroke-width="2.4" fill="none"/>';
      s += '<path d="M-8 -6 q-6 10 -2 18" stroke="#C2410C" stroke-width="1.6" fill="none" opacity=".6"/>';
    } else if (kind === 'lauki') {
      s += '<ellipse cx="0" cy="4" rx="15" ry="30" fill="' + k.col + '" stroke="#3F6212" stroke-width="1.8"/>';
      s += '<path d="M0 -26 q3 -8 8 -10" stroke="#4B7A2A" stroke-width="2.6" fill="none"/>';
      s += '<path d="M-11 -6 q11 6 22 0 M-12 10 q12 6 24 0" stroke="#4D7C0F" stroke-width="1.4" fill="none" opacity=".7"/>';
    } else {
      s += '<circle cx="0" cy="2" r="24" fill="' + k.col + '" stroke="#5C6B1E" stroke-width="1.8"/>';
      s += '<path d="M0 -22 q4 -8 10 -10" stroke="#4B7A2A" stroke-width="2.4" fill="none"/>';
      s += '<path d="M-10 -8 q10 8 20 0" stroke="#8A9A2E" stroke-width="1.6" fill="none" opacity=".8"/>';
    }
    s += '</g>';
    return s;
  }

  NCA_T.register({
    id: 'marketmonths',
    meta: {
      colour: '#65A30D',
      tier: 'mid',
      name: { en: 'What the market brings', hi: 'बाज़ार क्या लाता है' },
      about: { en: 'Spinach and peas come in the cold months, mangoes in the hot ones. Tap something from the tray and the months it reaches the market light up along the strip.',
               hi: 'पालक और मटर ठंड के महीनों में आते हैं, आम गर्मी में। तबेले से कोई चीज़ दबाओ और देखो वह किन महीनों में बाज़ार आती है।' },
      subjects: 'evs 4-6 (food, seasons, local produce)',
      config: '{ crops: [five names] }',
      targets: ['palak', 'matar', 'aam', 'lauki', 'amrud'],
      events: ['picked:palak', 'picked:matar', 'picked:aam', 'picked:lauki', 'picked:amrud', 'reset'],
      notes: 'The months a crop comes in are fixed in the template, so the strip can never show a season that is wrong for that crop. Only one crop is lit at a time, so the strip always reads as one clear band of months.',
    },
    css: `
.mm-hit { cursor: pointer; }
.mm-hit:focus-visible .mm-ring { stroke: #02CFF9; stroke-width: 3.2; }
@keyframes mmPop { 0% { transform: translateY(8px); opacity: 0 } 100% { transform: translateY(0); opacity: 1 } }
.mm-pop { animation: mmPop .45s ease-out both; }
@media (prefers-reduced-motion: reduce) { .mm-pop { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.crops !== undefined) {
        if (!Array.isArray(c.crops) || c.crops.length !== 5) e.push('crops must list exactly the five things in the tray');
        else {
          const seen = {};
          c.crops.forEach((k) => {
            if (!CROP[k]) e.push('unknown crop "' + k + '": use palak, matar, aam, lauki or amrud');
            if (seen[k]) e.push('"' + k + '" is listed twice');
            seen[k] = 1;
          });
          ORDER.forEach((k) => { if (!seen[k]) e.push('"' + k + '" is missing, so its months could never be shown'); });
        }
      }
      return e;
    },

    keys() {
      return { targets: ORDER.slice(), events: ['picked:palak', 'picked:matar', 'picked:aam', 'picked:lauki', 'picked:amrud', 'reset'] };
    },

    demo: { crops: ORDER.slice() },

    mount(root, config, api) {
      let picked = null;

      function scene() {
        let s = '<rect width="' + W + '" height="' + H + '" fill="#FBFDF6"/>';
        s += '<text x="12" y="20" font-size="10.5" font-weight="800" fill="#0B4F49">' + esc(api.t({ en: 'a year at the market near your town', hi: 'अपने कस्बे के बाज़ार में एक साल' })) + '</text>';
        // the twelve months
        const lit = picked ? CROP[picked].m : [];
        MON.forEach((m, i) => {
          const x = 10 + i * 29;
          const on = lit.indexOf(i) >= 0;
          s += '<rect x="' + x + '" y="30" width="27" height="30" rx="4" fill="' + (on ? CROP[picked].col : '#EEF2E6') + '" stroke="' + (on ? '#365314' : '#C7D2B8') + '" stroke-width="' + (on ? 2 : 1.2) + '"/>';
          s += '<text x="' + (x + 13.5) + '" y="50" text-anchor="middle" font-size="10.5" font-weight="800" fill="' + (on ? '#FFFFFF' : '#7A8A66') + '">' + m + '</text>';
        });
        // the tray
        ORDER.forEach((k, i) => {
          const x = 8 + i * 72;
          const on = picked === k;
          s += '<g class="mm-hit" data-key="' + k + '" role="button" tabindex="0" aria-label="' + esc(api.t(CROP[k].name)) + '">';
          s += '<rect class="mm-ring" x="' + x + '" y="70" width="68" height="34" rx="6" fill="' + (on ? '#F7FEE7' : '#FFFFFF') + '" stroke="' + (on ? CROP[k].col : '#C7D2B8') + '" stroke-width="' + (on ? 2.6 : 1.4) + '"/>';
          s += produce(k, x + 16, 87, 0.42);
          s += '<text x="' + (x + 30) + '" y="92" font-size="8.4" font-weight="700" fill="#243A2E">' + esc(api.t(CROP[k].name)) + '</text></g>';
        });
        // the basket
        s += '<path d="M108 232 L262 232 L248 300 L122 300 Z" fill="#D8B98A" stroke="#8A6B3A" stroke-width="2"/>';
        [-40, -20, 0, 20, 40].forEach((d) => { s += '<path d="M' + (185 + d) + ' 232 v68" stroke="#B99B6B" stroke-width="1.4" opacity=".8"/>'; });
        if (picked) {
          s += '<g class="mm-pop">' + produce(picked, 185, 214, 1.1) + '</g>';
          s += '<path d="M108 232 H262" stroke="#8A6B3A" stroke-width="3"/>';
          s += '<path d="M110 232 q75 26 150 0" fill="#D8B98A" stroke="#8A6B3A" stroke-width="1.6"/>';
          s += '<text x="185" y="288" text-anchor="middle" font-size="9.5" font-weight="800" fill="#5B3A1E">' + esc(api.t(CROP[picked].name)) + '</text>';
        } else {
          s += '<text x="185" y="272" text-anchor="middle" font-size="10" font-weight="700" fill="#8A6B3A">' + esc(api.t({ en: 'an empty basket', hi: 'खाली टोकरी' })) + '</text>';
        }
        // the card
        s += '<rect x="10" y="308" width="350" height="66" rx="8" fill="#FFFFFF" stroke="#9CC7BF" stroke-width="1.6"/>';
        let l1 = api.t({ en: 'Tap something from the tray.', hi: 'तबेले से कोई चीज़ दबाओ।' });
        let l2 = api.t({ en: 'Its months will light up along the strip above.', hi: 'ऊपर की पट्टी पर उसके महीने जगमगा उठेंगे।' });
        if (picked) {
          const ms = CROP[picked].m.slice().sort((a, b) => a - b).map((i) => MONFULL.en[i]);
          const hs = CROP[picked].m.slice().sort((a, b) => a - b).map((i) => MONFULL.hi[i]);
          l1 = api.t({ en: CROP[picked].name.en + ' comes to the market in ' + ms.join(', ') + '.', hi: CROP[picked].name.hi + ' ' + hs.join(', ') + ' में बाज़ार आता है।' });
          l2 = api.t({ en: 'Everything else is out of season then, so it waits for its own months.', hi: 'बाकी सब उस वक़्त मौसम में नहीं होता, इसलिए वह अपने महीनों का इंतज़ार करता है।' });
        }
        s += '<text x="22" y="330" font-size="9.6" font-weight="700" fill="#0B4F49">' + esc(l1) + '</text>';
        s += '<text x="22" y="346" font-size="9.2" fill="#2F5C56">' + esc(l2) + '</text>';
        s += '<g data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect x="296" y="350" width="58" height="18" rx="4" fill="#F7FEE7" stroke="#65A30D" stroke-width="1.4"/>';
        s += '<text x="325" y="363" text-anchor="middle" font-size="9" font-weight="800" fill="#365314">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A strip of the twelve months, a tray of five vegetables and fruits, and a basket below',
            hi: 'बारह महीनों की पट्टी, पाँच सब्ज़ियों और फलों का तबेला, और नीचे एक टोकरी' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { picked = null; draw(); api.emit('reset'); return; }
        if (!CROP[k]) return;
        picked = picked === k ? null : k; draw();
        if (!picked) return;
        api.emit('picked:' + k);
        const ms = CROP[k].m.slice().sort((a, b) => a - b).map((i) => MONFULL.en[i]).join(', ');
        api.record(api.t({ en: CROP[k].name.en + ' comes to the market in ' + ms + '.', hi: CROP[k].name.hi + ' ' + CROP[k].m.map((i) => MONFULL.hi[i]).join(', ') + ' में बाज़ार आता है।' }));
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
