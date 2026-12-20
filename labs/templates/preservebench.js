// NetCyberAI Labs: a kitchen shelf of fresh food and four ways of keeping it. The child taps a food, then taps the way it
// is kept - dried in the sun, pickled in oil and spice, kept cold, or sealed in a tin - and the food moves to that place
// and stays good. Every object is drawn as itself: real chillies, a mango, a bottle of milk, a jar of pickle, a fridge,
// a sealed tin. Every control is drawn in the scene.
// Config: { pairs: [{ id, food: {en,hi}, method: 'dry'|'pickle'|'cold'|'seal' }] (3-4) }
(function () {
  const { esc } = window.NCA_LIB;
  const SKY = '#0369A1', TEAL = '#0F766E', PLUM = '#6D28D9', SAFFRON = '#E8702A';
  const W = 370, H = 385;
  const METHODS = ['dry', 'pickle', 'cold', 'seal'];
  const METHOD_LABEL = {
    dry: { en: 'dried in sun', hi: 'धूप में सुखाया' },
    pickle: { en: 'pickled in oil', hi: 'तेल में अचार' },
    cold: { en: 'kept cold', hi: 'ठंडा रखा' },
    seal: { en: 'sealed in a tin', hi: 'डिब्बे में बंद' },
  };

  const METHOD_ON = {
    dry: [{ en: 'dried', hi: 'धूप में' }, { en: 'in the sun', hi: 'सुखाया' }],
    pickle: [{ en: 'pickled', hi: 'तेल में' }, { en: 'in oil', hi: 'अचार' }],
    cold: [{ en: 'kept', hi: 'ठंडा' }, { en: 'cold', hi: 'रखा' }],
    seal: [{ en: 'sealed', hi: 'डिब्बे में' }, { en: 'in a tin', hi: 'बंद' }],
  };

  NCA_T.register({
    id: 'preservebench',
    meta: {
      colour: '#E8702A',
      tier: 'mid',
      name: { en: 'Keeping food bench', hi: 'खाना बचाने की मेज़' },
      about: { en: 'Match each fresh food to the way it is kept - dried, pickled, kept cold or sealed - and see it stay good.',
               hi: 'हर ताज़े खाने को उसके बचाने के तरीके से मिलाओ - सुखाना, अचार, ठंडा या बंद - और उसे अच्छा रहते देखो।' },
      subjects: 'evs 5 (food preservation, microbes), science 6-7 (microorganisms, food)',
      config: "{ pairs: [{ id, food: {en,hi}, method: 'dry'|'pickle'|'cold'|'seal' }] (3-4) }",
      targets: ['food:<id>', 'method:dry', 'method:pickle', 'method:cold', 'method:seal', 'reset'],
      events: ['picked:<id>', 'correct:<id>', 'wrong:<id>', 'all-kept', 'reset'],
      notes: 'Each method is drawn as the real thing it is - a sun mat, a pickle jar, a fridge, a sealed tin - and a food only leaves the shelf when the right method is chosen, so the child sees the reason and not a label. All four methods must exist in the drawing whether or not the config uses them.',
    },
    css: `
.pb-hit { cursor: pointer; }
.pb-hit:focus-visible .pb-plate { stroke: #02CFF9; stroke-width: 4; }
@keyframes pb-pop { 0% { transform: scale(.6); opacity: .2; } 100% { transform: scale(1); opacity: 1; } }
.pb-in { animation: pb-pop .4s ease-out; }
@media (prefers-reduced-motion: reduce) { .pb-in { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const p = c.pairs;
      if (!Array.isArray(p) || p.length < 3 || p.length > 4) e.push('pairs must list 3 to 4 foods');
      else {
        const ids = new Set();
        p.forEach((x, i) => {
          if (!x || typeof x.id !== 'string' || !/^[a-z0-9-]+$/.test(x.id)) e.push('food ' + (i + 1) + ' needs a short id');
          else if (ids.has(x.id)) e.push('food id ' + x.id + ' is used twice'); else ids.add(x.id);
          if (!x || !x.food || !x.food.en || !x.food.hi) e.push('food ' + (i + 1) + ' needs a name in both languages');
          if (!x || !METHODS.includes(x.method)) e.push('food ' + (i + 1) + ' method must be dry, pickle, cold or seal');
        });
      }
      return e;
    },

    keys(config) {
      const p = (config || {}).pairs || [];
      return {
        targets: [...p.map((x) => 'food:' + x.id), ...METHODS.map((m) => 'method:' + m), 'reset'],
        events: [...p.map((x) => 'picked:' + x.id), ...p.map((x) => 'correct:' + x.id), ...p.map((x) => 'wrong:' + x.id), 'all-kept', 'reset'],
      };
    },

    demo: {
      pairs: [
        { id: 'chilli', food: { en: 'red chillies', hi: 'लाल मिर्च' }, method: 'dry' },
        { id: 'mango', food: { en: 'raw mango', hi: 'कच्चा आम' }, method: 'pickle' },
        { id: 'milk', food: { en: 'milk', hi: 'दूध' }, method: 'cold' },
        { id: 'papad', food: { en: 'papad', hi: 'पापड़' }, method: 'seal' }],
    },

    mount(root, config, api) {
      const c = config || {};
      const pairs = (c.pairs || []).slice(0, 4);
      const kept = {};
      let picked = null, bad = null;

      function foodArt(id, x, y, k) {
        const sc = k || 1;
        if (id === 'chilli') {
          return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><path d="M-14 6 q10 -16 22 -12 q10 4 6 14 q-6 12 -20 8 q-10 -3 -8 -10" fill="#C4231B" stroke="#8A1510" stroke-width="1.6"/><path d="M8 -6 q6 -6 10 -2" stroke="#3f8a2e" stroke-width="2.6" fill="none" stroke-linecap="round"/></g>';
        }
        if (id === 'mango') {
          return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><path d="M-12 2 q4 -14 16 -12 q12 2 10 14 q-2 12 -16 10 q-12 -2 -10 -12" fill="#7BB24A" stroke="#4F7A2E" stroke-width="1.6"/><path d="M4 -12 q4 -6 9 -6" stroke="#4F7A2E" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>';
        }
        if (id === 'milk') {
          return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><path d="M-9 -14 h18 v6 l4 8 v14 h-26 v-14 l4 -8 z" fill="#FFFFFF" stroke="#9FB6C6" stroke-width="1.8"/><rect x="-8" y="2" width="16" height="10" fill="#BFE0F5" opacity=".8"/><rect x="-6" y="-12" width="12" height="4" rx="1" fill="' + SKY + '"/></g>';
        }
        if (id === 'papad') {
          return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><circle r="14" fill="#F2E3C0" stroke="#C9A96A" stroke-width="1.8"/><circle r="9" fill="none" stroke="#D8BE8A" stroke-width="1.2"/><circle cx="-3" cy="2" r="1.4" fill="#C9A96A"/><circle cx="4" cy="-4" r="1.2" fill="#C9A96A"/></g>';
        }
        if (id === 'fish') {
          return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><path d="M-16 0 q16 -11 32 0 q-16 11 -32 0" fill="#9FB6C6" stroke="#5F7C8C" stroke-width="1.6"/><circle cx="-8" cy="-2" r="1.8" fill="#2F2A22"/></g>';
        }
        return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><circle r="12" fill="#E8E2D6" stroke="#A99F8C" stroke-width="1.6"/></g>';
      }

      function methodArt(m, x, y) {
        // each way of keeping food drawn as the real thing, with its name on the thing itself
        const nm = METHOD_ON[m];
        const t1 = esc(api.t(nm[0])), t2 = esc(api.t(nm[1]));
        if (m === 'dry') { // a flat woven mat spread in the sun, with chilli pods lying on it
          let g = '<g transform="translate(' + x + ',' + y + ')">';
          g += '<circle cx="-27" cy="-16" r="9.5" fill="#FFD23F" stroke="#E0A800" stroke-width="1.6"/>';
          g += '<path d="M-27 -30 v-4 M-27 -2 v4 M-41 -16 h-4 M-9 -16 h4 M-37 -26 l-3 -3 M-17 -6 l-3 -3 M-37 -6 l-3 3 M-17 -26 l-3 3" stroke="#E0A800" stroke-width="1.5" stroke-linecap="round"/>';
          g += '<path d="M-36 10 h72 l5 14 h-82 z" fill="#D9C08A" stroke="#A98A4E" stroke-width="1.6"/>';
          g += '<path d="M-33 14 h66 M-35 19 h70" stroke="#BFA269" stroke-width="1" opacity=".9"/>';
          g += '<path d="M-22 10 l-3 14 M-6 10 l-1 14 M10 10 l1 14 M26 10 l3 14" stroke="#BFA269" stroke-width="1" opacity=".7"/>';
          g += '<rect x="-41" y="24" width="82" height="14" fill="#C9AE78" stroke="#A98A4E" stroke-width="1.4"/>';
          g += '<path d="M-41 27 h82" stroke="#BFA269" stroke-width="1" opacity=".8"/>';
          [[-19, 11, -14], [1, 9, 4], [20, 12, -9]].forEach((p) => {
            g += '<g transform="translate(' + p[0] + ',' + p[1] + ') rotate(' + p[2] + ')">';
            g += '<path d="M0 0 q5 5 4 12 q-1 7 -4 9 q-3 -2 -4 -9 q-1 -7 4 -12 z" fill="#C4231B" stroke="#8A1510" stroke-width="1.3"/>';
            g += '<path d="M0 0 v-5" stroke="#4F7A2E" stroke-width="1.8" stroke-linecap="round"/>';
            g += '<path d="M-3 -1 q3 -3 6 0" stroke="#4F7A2E" stroke-width="1.6" fill="none"/>';
            g += '</g>';
          });
          g += '<text x="0" y="34" text-anchor="middle" font-size="7.2" font-weight="800" fill="#3B2410">' + t1 + ' ' + t2 + '</text>';
          return g + '</g>';
        }
        if (m === 'pickle') { // a glass jar of oil with pickle in it, and a paper label
          return '<g transform="translate(' + x + ',' + y + ')"><rect x="-22" y="-26" width="44" height="48" rx="6" fill="#E8A33A" fill-opacity=".5" stroke="#A9701A" stroke-width="2"/>' +
            '<rect x="-24" y="-32" width="48" height="10" rx="4" fill="#B98F3F" stroke="#7A5A18" stroke-width="1.6"/>' +
            '<circle cx="-8" cy="-16" r="5" fill="#7BB24A" stroke="#4F7A2E" stroke-width="1.2"/>' +
            '<circle cx="9" cy="-14" r="4.4" fill="#C4231B" stroke="#8A1510" stroke-width="1.2"/>' +
            '<circle cx="1" cy="-9" r="3.6" fill="#D9B32A" stroke="#A9861A" stroke-width="1.2"/>' +
            '<rect x="-20" y="-3" width="40" height="24" rx="2" fill="#F6E7C8" stroke="#C9A96A" stroke-width="1.3"/>' +
            '<text x="0" y="8" text-anchor="middle" font-size="7.4" font-weight="800" fill="#3B2410">' + t1 + '</text>' +
            '<text x="0" y="17" text-anchor="middle" font-size="7.4" font-weight="800" fill="#3B2410">' + t2 + '</text></g>';
        }
        if (m === 'cold') { // a fridge with its door shut and a note stuck on it
          return '<g transform="translate(' + x + ',' + y + ')"><rect x="-24" y="-34" width="48" height="56" rx="5" fill="#EAF2F8" stroke="#5F7C8C" stroke-width="2.2"/>' +
            '<path d="M-24 -24 h48" stroke="#5F7C8C" stroke-width="1.8"/>' +
            '<circle cx="16" cy="-30" r="2.4" fill="' + SKY + '"/>' +
            '<rect x="-19" y="-19" width="38" height="38" rx="3" fill="#DCEAF4" stroke="#B9C9D4" stroke-width="1.2"/>' +
            '<path d="M-14 -14 q7 -5 7 3 q0 8 -7 3" stroke="#2F6E9B" stroke-width="1.8" fill="none"/>' +
            '<path d="M-10.5 -14 v6 M-10.5 -8 h7" stroke="#2F6E9B" stroke-width="1.6"/>' +
            '<rect x="-17" y="2" width="34" height="22" rx="2" fill="#FFF6C9" stroke="#D9C67A" stroke-width="1.2"/>' +
            '<text x="0" y="13" text-anchor="middle" font-size="7.4" font-weight="800" fill="#3B2410">' + t1 + '</text>' +
            '<text x="0" y="21" text-anchor="middle" font-size="7.4" font-weight="800" fill="#3B2410">' + t2 + '</text></g>';
        }
        // a sealed tin with its lid clamped down and a label on its side
        return '<g transform="translate(' + x + ',' + y + ')"><rect x="-23" y="-24" width="46" height="46" rx="4" fill="#C9CFD4" stroke="#5F6B72" stroke-width="2"/>' +
          '<ellipse cx="0" cy="-24" rx="23" ry="7" fill="#DDE3E7" stroke="#5F6B72" stroke-width="2"/>' +
          '<path d="M-23 -24 q23 -9 46 0" stroke="#8B979D" stroke-width="1.6" fill="none"/>' +
          '<rect x="-19" y="-6" width="38" height="26" rx="2" fill="#F2E3C0" stroke="#C9A96A" stroke-width="1.3"/>' +
          '<text x="0" y="5" text-anchor="middle" font-size="7.4" font-weight="800" fill="#3B2410">' + t1 + '</text>' +
          '<text x="0" y="14" text-anchor="middle" font-size="7.4" font-weight="800" fill="#3B2410">' + t2 + '</text></g>';
      }

      function scene() {
        let s = '<defs>';
        s += '<linearGradient id="pbWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDF3E4"/><stop offset="1" stop-color="#F6E7D2"/></linearGradient>';
        s += '<linearGradient id="pbBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6DFA4"/><stop offset=".45" stop-color="#DFBE6E"/><stop offset="1" stop-color="#B98F3F"/></linearGradient>';
        s += '<linearGradient id="pbWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCA968"/><stop offset="1" stop-color="#B0743A"/></linearGradient>';
        s += '</defs>';
        s += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#pbWall)"/>';
        // the shelf of fresh food across the top
        s += '<rect x="0" y="152" width="' + W + '" height="12" fill="#B0743A"/>';
        s += '<path d="M0 152 h' + W + '" stroke="#6E3F16" stroke-width="2.4"/>';
        s += '<rect x="0" y="0" width="' + W + '" height="40" fill="#EBD9BF"/>';
        s += '<path d="M0 40 h' + W + '" stroke="#C9A96A" stroke-width="2"/>';
        pairs.forEach((p, i) => {
          const x = 40 + i * (300 / Math.max(1, pairs.length - 1));
          const isPicked = picked === p.id, isKept = kept[p.id];
          if (isKept) return;
          s += '<g class="pb-hit' + (isPicked ? ' pb-pick' : '') + (bad === p.id ? ' pb-bad' : '') + '" data-key="food:' + esc(p.id) + '" role="button" tabindex="0" aria-label="' + esc(api.t(p.food)) + '">';
          s += foodArt(p.id, x, 118, 1.6);
          s += '<rect class="pb-plate" x="' + (x - 34) + '" y="140" width="68" height="24" fill="none" stroke="none"/>';
          if (isPicked) s += '<path d="M' + (x - 26) + ' 166 h52" stroke="#F6DFA4" stroke-width="3" stroke-linecap="round"/>';
          s += '<text x="' + x + '" y="161.5" text-anchor="middle" font-size="8.5" font-weight="800" fill="#FBEDE2">' + esc(api.t(p.food)) + '</text>';
          s += '</g>';
        });
        // the bench top the four places stand on
        s += '<rect x="0" y="282" width="' + W + '" height="18" fill="#B0743A"/>';
        s += '<path d="M0 282 h' + W + '" stroke="#6E3F16" stroke-width="2.6"/>';
        s += '<path d="M0 288 h' + W + '" stroke="#8A5A2A" stroke-width="1" opacity=".45"/>';
        // the four places on the bench, each drawn as the real thing and each standing on the bench
        const my = 232;
        METHODS.forEach((m, i) => {
          const x = 52 + i * 88;
          const filled = pairs.filter((p) => kept[p.id] && p.method === m);
          s += '<g class="pb-hit" data-key="method:' + m + '" role="button" tabindex="0" aria-label="' + esc(api.t(METHOD_LABEL[m])) + '">';
          const dy = (m === 'dry' ? 12 : 28);
          s += methodArt(m, x, my + dy);
          if (filled.length) {
            filled.forEach((p, k) => { s += '<g class="pb-in">' + foodArt(p.id, x - 10 + k * 20, my + dy - 4, 0.55) + '</g>'; });
          }
          if (filled.length) s += '<path d="M' + (x - 28) + ' 290 h56" stroke="#F6DFA4" stroke-width="3" stroke-linecap="round"/>';
          s += '</g>';
        });
        s += '<rect x="0" y="300" width="' + W + '" height="' + (H - 300) + '" fill="#B0743A"/>';
        s += '<path d="M0 300 h' + W + '" stroke="#6E3F16" stroke-width="3"/>';
        for (let i = 0; i < 5; i++) s += '<path d="M0 ' + (314 + i * 16) + ' h' + W + '" stroke="#8A5A2A" stroke-width="1" opacity=".32"/>';
        // the start-again plaque
        s += '<g class="pb-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="pb-plate" x="296" y="14" width="64" height="24" rx="4" fill="url(#pbWood)" stroke="#6E3F16" stroke-width="2"/>';
        s += '<path d="M298 19 h60" stroke="#F5D2A6" stroke-width="1.2" opacity=".8"/>';
        s += '<text x="328" y="31" text-anchor="middle" font-size="10.5" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text>';
        s += '</g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A shelf of fresh food and four ways of keeping it: drying, pickling, cold and sealing', hi: 'ताज़े खाने की अलमारी और बचाने के चार तरीके: सुखाना, अचार, ठंडा और बंद करना' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div class="pb-wrap" style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();
      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { picked = null; bad = null; Object.keys(kept).forEach((x) => delete kept[x]); api.emit('reset'); draw(); return; }
        if (k.indexOf('food:') === 0) {
          const id = k.slice(5);
          if (!api.allowed('food:' + id)) { api.nudge('food:' + id); return; }
          picked = id; draw(); api.emit('picked:' + id);
          return;
        }
        if (k.indexOf('method:') === 0) {
          const m = k.slice(7);
          if (!api.allowed('method:' + m)) { api.nudge('method:' + m); return; }
          const p = pairs.find((x) => x.id === picked);
          if (!p) { api.nudge({ en: 'Tap a food on the shelf first, then the way to keep it.', hi: 'पहले अलमारी से कोई खाना छुओ, फिर उसे बचाने का तरीका।' }); return; }
          if (p.method === m) {
            kept[p.id] = true; picked = null; draw();
            api.emit('correct:' + p.id);
            api.record(api.t({ en: p.food.en + ': ' + METHOD_LABEL[m].en + '.', hi: p.food.hi + ': ' + METHOD_LABEL[m].hi + '।' }));
            if (Object.keys(kept).length === pairs.length) { api.emit('all-kept'); api.celebrate(); }
          } else {
            bad = p.id; draw(); api.emit('wrong:' + p.id);
            api.nudge(api.t({ en: 'Not that way. Think about what would stop the microbes growing in this food.', hi: 'यह तरीका नहीं। सोचो, इस खाने में सूक्ष्मजीवों को बढ़ने से क्या रोकेगा।' }));
            setTimeout(() => { bad = null; draw(); }, 500);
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
