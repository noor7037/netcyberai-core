// NetCyberAI Labs: a real steel thali with four compartments, and a row of foods to serve into it. A meal is balanced when
// something from every group is on the plate and nothing is piled high; the glass of water is there to rinse after eating
// and the wooden card carries the one rule that keeps a child safe at the table - chew well, swallow before you speak.
// Config: { foods: [{ id, label, group: 'cereal'|'dal'|'veg'|'milk' }] (4-6) }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const GROUPS = ['cereal', 'dal', 'veg', 'milk'];
  const GROUP_LABEL = {
    cereal: { en: 'grain food', hi: 'अनाज' },
    dal: { en: 'pulses', hi: 'दालें' },
    veg: { en: 'vegetables', hi: 'सब्ज़ियाँ' },
    milk: { en: 'milk food', hi: 'दूध वाली चीज़' },
  };

  NCA_T.register({
    id: 'thaliplate',
    meta: {
      colour: '#0E7490',
      tier: 'easy',
      name: { en: 'Build a balanced thali', hi: 'संतुलित थाली बनाओ' },
      about: { en: 'Serve one food from each group onto the thali, then rinse with water and check the safety rule.',
               hi: 'हर समूह से एक चीज़ थाली में रखो, फिर पानी से कुल्ला करो और सुरक्षा का नियम देखो।' },
      subjects: 'evs 5 (food, health, hygiene), science 6 (nutrition)',
      config: "{ foods: [{ id, label, group: 'cereal'|'dal'|'veg'|'milk' }] (4-6) }",
      targets: ['food:<id>', 'water', 'rule', 'reset'],
      events: ['served:<id>', 'full:<group>', 'rinsed', 'rule-read', 'plate-balanced', 'reset'],
      notes: 'The thali is a real four-compartment plate and each food is drawn as itself, so a balanced meal is something the child assembles and sees rather than a sentence to repeat.',
    },
    css: `
.tp-hit { cursor: pointer; }
.tp-hit:focus-visible .tp-plate { stroke: #02CFF9; stroke-width: 4; }
@keyframes tp-drop { 0% { transform: translateY(-14px); opacity: 0; } 100% { transform: translateY(0); opacity: 1; } }
.tp-new { animation: tp-drop .45s ease-out; }
@media (prefers-reduced-motion: reduce) { .tp-new { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const f = c.foods;
      if (!Array.isArray(f) || f.length < 4 || f.length > 6) e.push('foods must list 4 to 6 foods');
      else {
        const ids = new Set();
        f.forEach((x, i) => {
          if (!x || typeof x.id !== 'string' || !/^[a-z0-9-]+$/.test(x.id)) e.push('food ' + (i + 1) + ' needs a short id');
          else if (ids.has(x.id)) e.push('food id ' + x.id + ' is used twice'); else ids.add(x.id);
          if (!x || !x.label || !x.label.en || !x.label.hi) e.push('food ' + (i + 1) + ' needs a label in both languages');
          if (!x || !GROUPS.includes(x.group)) e.push('food ' + (i + 1) + ' group must be cereal, dal, veg or milk');
        });
        if (Array.isArray(f) && GROUPS.some((g) => !f.some((x) => x && x.group === g))) e.push('foods must cover all four groups so the plate can be balanced');
      }
      return e;
    },

    keys(config) {
      const f = (config || {}).foods || [];
      return {
        targets: [...f.map((x) => 'food:' + x.id), 'water', 'rule', 'reset'],
        events: [...f.map((x) => 'served:' + x.id), ...GROUPS.map((g) => 'full:' + g), 'rinsed', 'rule-read', 'plate-balanced', 'reset'],
      };
    },

    demo: {
      foods: [
        { id: 'rice', label: { en: 'rice', hi: 'चावल' }, group: 'cereal' },
        { id: 'chapati', label: { en: 'chapati', hi: 'रोटी' }, group: 'cereal' },
        { id: 'dal', label: { en: 'dal', hi: 'दाल' }, group: 'dal' },
        { id: 'bhindi', label: { en: 'lady finger', hi: 'भिंडी' }, group: 'veg' },
        { id: 'curd', label: { en: 'curd', hi: 'दही' }, group: 'milk' }],
    },

    mount(root, config, api) {
      const c = config || {};
      const foods = (c.foods || []).slice(0, 6);
      const served = {};      // group -> food id
      let rinsed = false, ruleRead = false, flash = null;

      function foodArt(id, x, y, k) {
        const sc = k || 1;
        if (id === 'rice') { // a mound of separate grains, each with its own outline
          let g = '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')">';
          g += '<path d="M-17 9 q17 -24 34 0 z" fill="#F4EEDC" stroke="#CBBFA4" stroke-width="1.2"/>';
          const gr = [[-11, 4], [-6, 0], [0, -3], [6, 0], [11, 4], [-9, 7], [-3, 5], [3, 5], [9, 7], [0, 6]];
          gr.forEach((p, i) => { g += '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="3.6" ry="1.9" fill="#FDFBF2" stroke="#D3C7AC" stroke-width=".7" transform="rotate(' + (-24 + (i % 3) * 22) + ' ' + p[0] + ' ' + p[1] + ')"/>'; });
          return g + '</g>';
        }
        if (id === 'chapati') return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><ellipse rx="15" ry="11" fill="#E8C98F" stroke="#B98F4E" stroke-width="1.6"/><circle cx="-4" cy="-2" r="1.4" fill="#C9A05E"/></g>';
        if (id === 'dal') return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><path d="M-14 -4 h28 l-4 14 h-20 z" fill="#E4B44E" stroke="#A97F1E" stroke-width="1.6"/><path d="M-12 -4 q12 -6 24 0" stroke="#F2D489" stroke-width="2" fill="none"/></g>';
        if (id === 'bhindi') { // two crossed okra pods: tapered, ridged, pointed at the tip
          const pod = (rot, k2) => '<g transform="rotate(' + rot + ') scale(' + k2 + ')">' +
            '<path d="M-17 1 q5 -8 16 -8 q10 0 18 6 q-7 8 -18 8 q-10 0 -16 -6 z" fill="#5C9B45" stroke="#2F5C21" stroke-width="1.5"/>' +
            '<path d="M-8 -5 v10 M0 -6 v11 M8 -4 v9 M14 -1 v6" stroke="#3E7330" stroke-width="1.1"/>' +
            '<path d="M17 -1 q4 1 4 3 q-2 1 -4 0" fill="#2F5C21"/></g>';
          return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')">' + pod(-16, 1) + pod(22, 0.86) + '</g>';
        }
        if (id === 'curd') { // a flat set surface, with the edge a spoon cut
          let g = '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')">';
          g += '<ellipse rx="17" ry="8" fill="#FDFEFB" stroke="#C8D2C0" stroke-width="1.4"/>';
          g += '<path d="M-17 0 q6 8 17 8 q11 0 17 -8" fill="#F4F8F0" stroke="none"/>';
          g += '<path d="M2 -6 q9 2 12 7 q-8 3 -14 -2" fill="#FFFFFF" stroke="#DDE5D6" stroke-width="1.2"/>';
          g += '<path d="M-13 -2 q5 -4 9 -1" stroke="#E9EFE4" stroke-width="1.2" fill="none"/>';
          return g + '</g>';
        }
        if (id === 'banana') return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><path d="M-14 -4 q14 18 28 -2 q-6 12 -16 12 q-10 0 -12 -10" fill="#F2D14B" stroke="#B99A16" stroke-width="1.6"/></g>';
        return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><circle r="12" fill="#E8E2D6" stroke="#A99F8C" stroke-width="1.6"/></g>';
      }

      function compartment(i) {
        // four quarters of the thali, as the real plate divides them
        const cx = 185, cy = 132;
        const spans = [[180, 270], [270, 360], [0, 90], [90, 180]];
        const a = spans[i];
        const rad = (d) => (d * Math.PI) / 180;
        const r1 = 30, r2 = 84;
        const x1 = cx + r1 * Math.cos(rad(a[0])), y1 = cy + r1 * Math.sin(rad(a[0]));
        const x2 = cx + r2 * Math.cos(rad(a[0])), y2 = cy + r2 * Math.sin(rad(a[0]));
        const x3 = cx + r2 * Math.cos(rad(a[1])), y3 = cy + r2 * Math.sin(rad(a[1]));
        const x4 = cx + r1 * Math.cos(rad(a[1])), y4 = cy + r1 * Math.sin(rad(a[1]));
        return { d: 'M' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2 + ' A' + r2 + ' ' + r2 + ' 0 0 1 ' + x3 + ' ' + y3 + ' L' + x4 + ' ' + y4 + ' A' + r1 + ' ' + r1 + ' 0 0 0 ' + x1 + ' ' + y1 + ' Z',
          cx: cx + 56 * Math.cos(rad((a[0] + a[1]) / 2)), cy: cy + 56 * Math.sin(rad((a[0] + a[1]) / 2)),
          lx: cx + 72 * Math.cos(rad((a[0] + a[1]) / 2)), ly: cy + 72 * Math.sin(rad((a[0] + a[1]) / 2)) };
      }

      function scene() {
        let s = '<defs>';
        s += '<linearGradient id="tpBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2F7FA"/><stop offset="1" stop-color="#FFFDF9"/></linearGradient>';
        s += '<linearGradient id="tpSteel" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#F4F6F8"/><stop offset=".5" stop-color="#CFD6DC"/><stop offset="1" stop-color="#A9B3BC"/></linearGradient>';
        s += '<linearGradient id="tpBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6DFA4"/><stop offset=".45" stop-color="#DFBE6E"/><stop offset="1" stop-color="#B98F3F"/></linearGradient>';
        s += '<linearGradient id="tpWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCA968"/><stop offset="1" stop-color="#B0743A"/></linearGradient>';
        s += '</defs>';
        s += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#tpBg)"/>';
        // the thali on its mat, four compartments and a well for water
        s += '<ellipse cx="132" cy="196" rx="104" ry="24" fill="#D8C6A6" opacity=".55"/>';
        s += '<circle cx="132" cy="132" r="94" fill="url(#tpSteel)" stroke="#8A959E" stroke-width="2.6"/>';
        s += '<circle cx="132" cy="132" r="88" fill="#EDF1F4" stroke="#B6C0C8" stroke-width="1.4"/>';
        GROUPS.forEach((g, i) => {
          const has = served[g];
          const spans = [[180, 270], [270, 360], [0, 90], [90, 180]][i];
          const rad = (d) => (d * Math.PI) / 180;
          const cx = 132, cy = 132, r1 = 28, r2 = 84;
          const x1 = cx + r1 * Math.cos(rad(spans[0])), y1 = cy + r1 * Math.sin(rad(spans[0]));
          const x2 = cx + r2 * Math.cos(rad(spans[0])), y2 = cy + r2 * Math.sin(rad(spans[0]));
          const x3 = cx + r2 * Math.cos(rad(spans[1])), y3 = cy + r2 * Math.sin(rad(spans[1]));
          const x4 = cx + r1 * Math.cos(rad(spans[1])), y4 = cy + r1 * Math.sin(rad(spans[1]));
          const d = 'M' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2 + ' A' + r2 + ' ' + r2 + ' 0 0 1 ' + x3 + ' ' + y3 + ' L' + x4 + ' ' + y4 + ' A' + r1 + ' ' + r1 + ' 0 0 0 ' + x1 + ' ' + y1 + ' Z';
          const mid = (spans[0] + spans[1]) / 2;
          const px = cx + 54 * Math.cos(rad(mid)), py = cy + 54 * Math.sin(rad(mid));
          const lx = cx + 72 * Math.cos(rad(mid)), ly = cy + 72 * Math.sin(rad(mid));
          s += '<path d="' + d + '" fill="' + (has ? '#FFFFFF' : '#F7FAFC') + '" stroke="#B6C0C8" stroke-width="1.8"/>';
          s += '<text x="' + lx + '" y="' + (ly + 3) + '" text-anchor="middle" font-size="9.5" font-weight="800" fill="#41505C">' + esc(api.t(GROUP_LABEL[g])) + '</text>';
          if (has) {
            const f = foods.find((x) => x.id === has);
            s += '<g class="' + (flash === g ? 'tp-new' : '') + '">' + foodArt(has, px, py, 1.5) + '</g>';
          }
        });
        s += '<circle cx="132" cy="132" r="26" fill="#FBFCFD" stroke="#B6C0C8" stroke-width="1.4"/>';
        s += '<text x="132" y="136" text-anchor="middle" font-size="9" font-weight="800" fill="#41505C">' + esc(api.t({ en: 'rinse', hi: 'कुल्ला' })) + '</text>';
        // the glass of water on its own wooden shelf board, on the right
        s += '<rect x="240" y="228" width="118" height="12" rx="3" fill="url(#tpWood)" stroke="#6E3F16" stroke-width="2"/>';
        s += '<g class="tp-hit" data-key="water" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'a glass of water to rinse', hi: 'कुल्ला करने के लिए पानी का गिलास' })) + '">';
        s += '<path d="M262 168 h34 l-4 56 h-26 z" fill="#F2FAFD" stroke="#5B8FA6" stroke-width="2.2"/>';
        s += '<path d="M263.5 195 h31 l-3 28 h-25 z" fill="' + (rinsed ? '#7FC6E0' : '#BFE3F0') + '" stroke="none"/>';
        s += '<path d="M263 195 h31" stroke="#5B8FA6" stroke-width="1.4" opacity=".8"/>';
        s += '<text x="279" y="238" text-anchor="middle" font-size="9.5" font-weight="800" fill="#31596B">' + esc(api.t({ en: 'water', hi: 'पानी' })) + '</text>';
        s += '</g>';
        // the safety rule on its own hanging board, above the glass
        s += '<g class="tp-hit" data-key="rule" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'the eating rule', hi: 'खाने का नियम' })) + '">';
        s += '<path d="M300 44 v14" stroke="#6E3F16" stroke-width="2.4"/>';
        s += '<circle cx="300" cy="44" r="3" fill="#6E3F16"/>';
        s += '<rect class="tp-plate" x="246" y="56" width="110" height="66" rx="4" fill="url(#tpWood)" stroke="' + (ruleRead ? '#8A6B2A' : '#6E3F16') + '" stroke-width="' + (ruleRead ? 2.8 : 2) + '"/>';
        s += '<path d="M248 62 h106" stroke="#F5D2A6" stroke-width="1.2" opacity=".8"/>';
        s += '<text x="301" y="84" text-anchor="middle" font-size="9" font-weight="800" fill="#3B2410">' + esc(api.t({ en: 'chew well,', hi: 'अच्छी तरह चबाओ,' })) + '</text>';
        s += '<text x="301" y="97" text-anchor="middle" font-size="9" font-weight="800" fill="#3B2410">' + esc(api.t({ en: 'swallow, then talk', hi: 'निगलो, फिर बोलो' })) + '</text>';
        s += '<text x="301" y="112" text-anchor="middle" font-size="8" font-weight="700" fill="#5A3B18">' + esc(api.t({ en: 'tap to read', hi: 'पढ़ने के लिए छुओ' })) + '</text>';
        s += '</g>';
        // the row of foods to serve, each drawn at the size it would be on the plate
        const n = foods.length;
        const gap = n > 1 ? Math.min(88, 320 / (n - 1)) : 0;
        const startX = 185 - (gap * (n - 1)) / 2;
        foods.forEach((f, i) => {
          const x = startX + i * gap;
          const used = served[f.group] === f.id;
          const dim = used ? '.35' : '1';
          s += '<g class="tp-hit" data-key="food:' + esc(f.id) + '" role="button" tabindex="0" aria-label="' + esc(api.t(f.label)) + '">';
          // every food lies on its own vessel, so the four choices are told apart before a word is read
          if (f.group === 'cereal') {
            s += '<ellipse cx="' + x + '" cy="312" rx="47" ry="15" fill="#E4E9ED" stroke="#8A959E" stroke-width="2.4"/>';
            s += '<ellipse cx="' + x + '" cy="309" rx="38" ry="10" fill="#F2F5F7" stroke="#B6C0C8" stroke-width="1.4"/>';
          } else if (f.group === 'dal') {
            s += '<path d="M' + (x - 33) + ' 300 q0 26 33 26 q33 0 33 -26 z" fill="#DDE3E7" stroke="#8A9199" stroke-width="2.2"/>';
            s += '<ellipse cx="' + x + '" cy="300" rx="33" ry="9" fill="#EDF1F4" stroke="#8A9199" stroke-width="1.8"/>';
          } else if (f.group === 'veg') {
            s += '<g transform="rotate(-7 ' + x + ' 316)"><rect x="' + (x - 45) + '" y="300" width="90" height="28" rx="3" fill="url(#tpWood)" stroke="#6E3F16" stroke-width="2"/><path d="M' + (x - 42) + ' 306 h84" stroke="#F5D2A6" stroke-width="1.1" opacity=".7"/></g>';
          } else {
            s += '<path d="M' + (x - 30) + ' 296 q-5 28 30 28 q35 0 30 -28 z" fill="#C97C5D" stroke="#8A4B33" stroke-width="2.2"/>';
            s += '<ellipse cx="' + x + '" cy="296" rx="30" ry="8" fill="#D98F6E" stroke="#8A4B33" stroke-width="1.8"/>';
          }
          s += '<g opacity="' + dim + '">' + foodArt(f.id, x, 272, 2.3) + '</g>';
          s += '<text x="' + x + '" y="' + (f.group === 'veg' ? 322 : 325) + '" text-anchor="middle" font-size="9.5" font-weight="800" fill="' + (f.group === 'veg' ? '#3B2410' : '#33434E') + '">' + esc(api.t(f.label)) + '</text>';
          s += '</g>';
        });
        // how much of the plate is filled, and the start-again plaque
        const filled = GROUPS.filter((g) => served[g]).length;
        s += '<rect x="14" y="344" width="190" height="28" rx="4" fill="url(#tpWood)" stroke="#6E3F16" stroke-width="2"/>';
        s += '<path d="M16 350 h186" stroke="#F5D2A6" stroke-width="1.2" opacity=".8"/>';
        s += '<text x="109" y="362" text-anchor="middle" font-size="10" font-weight="800" fill="#3B2410">' + esc(api.t({ en: 'groups on the plate: ', hi: 'थाली में समूह: ' })) + filled + ' / 4</text>';
        s += '<g class="tp-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="tp-plate" x="212" y="344" width="66" height="28" rx="4" fill="url(#tpBrass)" stroke="#8A6B2A" stroke-width="2"/>';
        s += '<text x="245" y="362" text-anchor="middle" font-size="10.5" font-weight="800" fill="#3E2C10">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text>';
        s += '</g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A steel thali with four compartments, a glass of water, a safety board and a row of foods', hi: 'चार खानों वाली स्टील थाली, पानी का गिलास, सुरक्षा बोर्ड और खाने की कतार' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div class="tp-wrap" style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();
      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { GROUPS.forEach((x) => delete served[x]); rinsed = false; ruleRead = false; flash = null; api.emit('reset'); draw(); return; }
        if (k === 'water') {
          if (!api.allowed('water')) { api.nudge('water'); return; }
          rinsed = !rinsed; draw();
          if (rinsed) { api.emit('rinsed'); api.record(api.t({ en: 'Rinse after eating: food left in the mouth feeds the germs that make holes in teeth.', hi: 'खाने के बाद कुल्ला करो: मुँह में बचा खाना उन कीटाणुओं को खिलाता है जो दाँत में छेद करते हैं।' })); }
          return;
        }
        if (k === 'rule') {
          if (!api.allowed('rule')) { api.nudge('rule'); return; }
          ruleRead = true; draw(); api.emit('rule-read');
          api.record(api.t({ en: 'Chew well, swallow, and only then talk or laugh. That is how a child avoids choking.', hi: 'अच्छी तरह चबाओ, निगलो, और तभी बोलो या हँसो। इसी तरह बच्चा दम घुटने से बचता है।' }));
          return;
        }
        if (k.indexOf('food:') === 0) {
          const id = k.slice(5);
          if (!api.allowed('food:' + id)) { api.nudge('food:' + id); return; }
          const f = foods.find((x) => x.id === id);
          if (!f) return;
          if (served[f.group]) {
            api.nudge(api.t({ en: 'That group is already on the plate. A balanced plate needs one from each of the four.', hi: 'उस समूह की चीज़ थाली में है। संतुलित थाली में चारों में से एक-एक चाहिए।' }));
            return;
          }
          served[f.group] = id; flash = f.group; draw(); api.emit('served:' + id);
          api.record(api.t({ en: f.label.en + ' is the ' + GROUP_LABEL[f.group].en + ' on the plate.', hi: f.label.hi + ' थाली में ' + GROUP_LABEL[f.group].hi + ' है।' }));
          if (GROUPS.every((x) => served[x])) { api.emit('plate-balanced'); api.celebrate(); }
          setTimeout(() => { flash = null; }, 500);
          return;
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
