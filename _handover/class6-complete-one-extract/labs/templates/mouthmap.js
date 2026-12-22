// NetCyberAI Labs: an open mouth, drawn from the front, with the three kinds of tooth in their real places - the flat
// incisors in front for cutting, the pointed canines at the corners for tearing, the wide molars at the back for grinding.
// A food is chosen from the plate and the child taps the teeth that do that job on it. Every control is drawn in the scene.
// Config: { foods: [{ id, label, job: 'cut'|'tear'|'grind' }] (3-4) }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const JOBS = ['cut', 'tear', 'grind'];
  const JOB_LABEL = {
    cut: { en: 'cutting', hi: 'काटना' },
    tear: { en: 'tearing', hi: 'चीरना' },
    grind: { en: 'grinding', hi: 'पीसना' },
  };
  const TOOTH_LABEL = {
    cut: { en: 'front teeth', hi: 'सामने के दाँत' },
    tear: { en: 'pointed teeth', hi: 'नुकीले दाँत' },
    grind: { en: 'back teeth', hi: 'पिछले दाँत' },
  };

  NCA_T.register({
    id: 'mouthmap',
    meta: {
      colour: '#B42318',
      tier: 'mid',
      name: { en: 'The mouth map', hi: 'मुँह का नक्शा' },
      about: { en: 'Choose a food and tap the teeth that do its job: front teeth cut, pointed teeth tear, back teeth grind.',
               hi: 'खाना चुनो और वे दाँत छुओ जो उसका काम करते हैं: सामने के दाँत काटते हैं, नुकीले चीरते हैं, पिछले पीसते हैं।' },
      subjects: 'evs 5 (teeth, digestion, health), science 7 (human body)',
      config: "{ foods: [{ id, label, job: 'cut'|'tear'|'grind' }] (3-4) }",
      targets: ['food:<id>', 'tooth:cut', 'tooth:tear', 'tooth:grind', 'reset'],
      events: ['picked:<id>', 'right:<id>', 'wrong:<id>', 'all-done', 'reset'],
      notes: 'The three tooth groups are drawn where they actually sit in the jaw and each is a real tappable object, so the child sees that the shape of a tooth is the reason for its job rather than learning three words.',
    },
    css: `
.mm-hit { cursor: pointer; }
.mm-hit:focus-visible .mm-plate { stroke: #02CFF9; stroke-width: 4; }
.mm-lit { filter: drop-shadow(0 0 6px #FFB020); }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const f = c.foods;
      if (!Array.isArray(f) || f.length < 3 || f.length > 4) e.push('foods must list 3 to 4 foods');
      else {
        const ids = new Set();
        f.forEach((x, i) => {
          if (!x || typeof x.id !== 'string' || !/^[a-z0-9-]+$/.test(x.id)) e.push('food ' + (i + 1) + ' needs a short id');
          else if (ids.has(x.id)) e.push('food id ' + x.id + ' is used twice'); else ids.add(x.id);
          if (!x || !x.label || !x.label.en || !x.label.hi) e.push('food ' + (i + 1) + ' needs a label in both languages');
          if (!x || !JOBS.includes(x.job)) e.push('food ' + (i + 1) + ' job must be cut, tear or grind');
        });
      }
      return e;
    },

    keys(config) {
      const f = (config || {}).foods || [];
      return {
        targets: [...f.map((x) => 'food:' + x.id), ...JOBS.map((j) => 'tooth:' + j), 'reset'],
        events: [...f.map((x) => 'picked:' + x.id), ...f.map((x) => 'right:' + x.id), ...f.map((x) => 'wrong:' + x.id), 'all-done', 'reset'],
      };
    },

    demo: {
      foods: [
        { id: 'chapati', label: { en: 'a piece of chapati', hi: 'रोटी का टुकड़ा' }, job: 'cut' },
        { id: 'sugarcane', label: { en: 'a stick of sugarcane', hi: 'गन्ने का टुकड़ा' }, job: 'tear' },
        { id: 'groundnut', label: { en: 'a groundnut', hi: 'मूँगफली' }, job: 'grind' }],
    },

    mount(root, config, api) {
      const c = config || {};
      const foods = (c.foods || []).slice(0, 4);
      const done = {};
      let picked = null, bad = null;

      function foodArt(id, x, y, k) {
        const sc = k || 1;
        if (id === 'chapati') { // round, scorched, folded over
          let g = '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')">';
          g += '<circle r="17" fill="#E8C98F" stroke="#B98F4E" stroke-width="1.8"/>';
          g += '<path d="M-17 0 a17 17 0 0 0 34 0 z" fill="#DDB877" stroke="#C79A54" stroke-width="1.2"/>';
          g += '<circle cx="-6" cy="-6" r="2.4" fill="#A9762F" opacity=".85"/><circle cx="7" cy="-3" r="1.9" fill="#A9762F" opacity=".85"/><circle cx="1" cy="-11" r="1.6" fill="#A9762F" opacity=".8"/>';
          g += '<path d="M-15 6 q15 9 30 0" stroke="#C08E42" stroke-width="1.6" fill="none"/>';
          return g + '</g>';
        }
        if (id === 'sugarcane') { // one cut length of cane, jointed, pale fibrous face
          let g = '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ') rotate(-14)">';
          g += '<rect x="-24" y="-7" width="48" height="14" rx="3" fill="#9CBF6A" stroke="#5F7A38" stroke-width="1.7"/>';
          g += '<path d="M-9 -7 v14 M7 -7 v14" stroke="#6E8F45" stroke-width="2.2"/>';
          g += '<ellipse cx="-24" cy="0" rx="4" ry="7" fill="#F0E8CA" stroke="#8A7A4A" stroke-width="1.2"/>';
          g += '<path d="M-24 -4 v8 M-22 -5 v10 M-20 -4 v8" stroke="#CFC49C" stroke-width=".8"/>';
          g += '<path d="M-4 -6 q3 6 0 12 M12 -6 q3 6 0 12" stroke="#7E9E50" stroke-width="1"/>';
          return g + '</g>';
        }
        if (id === 'groundnut') { // two nuts in one ridged shell, with a waist between them
          let g = '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')">';
          g += '<path d="M-16 -1 q1 -11 9 -11 q8 0 8 9 q0 -9 8 -9 q8 0 9 11 q-1 11 -9 11 q-8 0 -8 -9 q0 9 -8 9 q-8 0 -9 -11 z" fill="#D9B98A" stroke="#A98A4E" stroke-width="1.7"/>';
          g += '<path d="M-12 -4 q4 3 0 7 M-8 -5 q4 3 0 9 M9 -5 q4 3 0 9 M13 -4 q4 3 0 7" stroke="#B08F55" stroke-width="1.1" fill="none"/>';
          return g + '</g>';
        }
        if (id === 'mango') return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><path d="M-12 4 q2 -14 14 -12 q12 2 10 12 q-2 12 -14 10 q-11 -2 -10 -10" fill="#F2B01E" stroke="#B87C0B" stroke-width="1.6"/></g>';
        return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><circle r="12" fill="#E8E2D6" stroke="#A99F8C" stroke-width="1.6"/></g>';
      }

      // every food comes on its own thing: the bread on a cloth, the cane on a stone slab, the nut in a clay bowl
      function vessel(id, x, lit) {
        const ring = lit ? '#8A6B2A' : '#6E3F16';
        const l = x - 48;
        if (id === 'chapati') { // a cloth spread out, hemmed at the bottom
          let g = '<path class="mm-plate" d="M' + l + ' 344 q24 -7 48 0 q24 7 48 0 l-4 25 q-22 7 -44 0 q-22 -7 -44 0 z" fill="#F1E3C6" stroke="' + ring + '" stroke-width="' + (lit ? 2.6 : 1.6) + '"/>';
          g += '<path d="M' + (l + 3) + ' 363 q21 6 45 0 q21 -6 45 0" stroke="#C2703F" stroke-width="1.3" fill="none" opacity=".8"/>';
          g += '<path d="M' + (l + 6) + ' 347 q20 -5 42 0 q20 5 42 0" stroke="#D8C29A" stroke-width="1.2" fill="none"/>';
          return { art: g, fill: '#3B2410' };
        }
        if (id === 'sugarcane') { // a grey stone slab, speckled
          let g = '<rect class="mm-plate" x="' + l + '" y="344" width="96" height="27" rx="3" fill="#AEB4B6" stroke="' + (lit ? '#5C6466' : '#6E7476') + '" stroke-width="' + (lit ? 2.6 : 1.6) + '"/>';
          g += '<path d="M' + l + ' 350 h96" stroke="#C6CBCD" stroke-width="1.4"/>';
          g += '<circle cx="' + (l + 14) + '" cy="356" r="1.3" fill="#8C9395"/><circle cx="' + (l + 72) + '" cy="354" r="1.1" fill="#8C9395"/><circle cx="' + (l + 30) + '" cy="366" r="1.2" fill="#8C9395"/><circle cx="' + (l + 84) + '" cy="365" r="1" fill="#8C9395"/>';
          return { art: g, fill: '#22282A' };
        }
        if (id === 'groundnut') { // a clay bowl with a rim
          let g = '<path class="mm-plate" d="M' + l + ' 346 q3 26 48 26 q45 0 48 -26 z" fill="#B4653E" stroke="' + (lit ? '#5E2C16' : '#7E3F22') + '" stroke-width="' + (lit ? 2.6 : 1.6) + '"/>';
          g += '<ellipse cx="' + x + '" cy="346" rx="48" ry="6.5" fill="#C97B52" stroke="#7E3F22" stroke-width="1.4"/>';
          return { art: g, fill: '#FBEDE2' };
        }
        return { art: '<rect class="mm-plate" x="' + l + '" y="344" width="96" height="27" rx="4" fill="url(#mmWood)" stroke="' + ring + '" stroke-width="' + (lit ? 2.6 : 1.6) + '"/>', fill: '#3B2410' };
      }

      function tooth(x, y, w, h, kind) {
        // a tooth drawn to its own shape: flat for cutting, pointed for tearing, wide and bumpy for grinding
        if (kind === 'cut') return '<path d="M' + (x - w / 2) + ' ' + (y + h) + ' v-' + (h - 4) + ' q0 -5 ' + (w / 2) + ' -5 q' + (w / 2) + ' 0 ' + (w / 2) + ' 5 v' + (h - 4) + ' z" fill="#FBF8F1" stroke="#C9BFAE" stroke-width="1.6"/>';
        if (kind === 'tear') return '<path d="M' + (x - w / 2) + ' ' + (y + h) + ' v-' + (h - 8) + ' l' + (w / 2) + ' -6 l' + (w / 2) + ' 6 v' + (h - 8) + ' z" fill="#FBF8F1" stroke="#C9BFAE" stroke-width="1.6"/>';
        return '<path d="M' + (x - w / 2) + ' ' + (y + h) + ' v-' + (h - 6) + ' q' + (w / 4) + ' -6 ' + (w / 2) + ' 0 q' + (w / 4) + ' 6 ' + (w / 2) + ' 0 v' + (h - 6) + ' z" fill="#FBF8F1" stroke="#C9BFAE" stroke-width="1.6"/>';
      }

      function scene() {
        let s = '<defs>';
        s += '<linearGradient id="mmBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDF1EC"/><stop offset="1" stop-color="#F6E2D8"/></linearGradient>';
        s += '<linearGradient id="mmBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6DFA4"/><stop offset=".45" stop-color="#DFBE6E"/><stop offset="1" stop-color="#B98F3F"/></linearGradient>';
        s += '<linearGradient id="mmWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCA968"/><stop offset="1" stop-color="#B0743A"/></linearGradient>';
        s += '</defs>';
        s += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#mmBg)"/>';
        // the open mouth: lips, gums, tongue
        s += '<ellipse cx="185" cy="128" rx="132" ry="88" fill="#C4553F" stroke="#9E3F2E" stroke-width="3"/>';
        s += '<ellipse cx="185" cy="128" rx="112" ry="70" fill="#8E2F26"/>';
        s += '<path d="M77 120 q108 -26 216 0 q-10 60 -108 60 q-98 0 -108 -60 z" fill="#B4574A" opacity=".55"/>';
        s += '<ellipse cx="185" cy="166" rx="62" ry="24" fill="#D9695E" stroke="#B4574A" stroke-width="2"/>';
        // the upper teeth: incisors, canines, premolars and molars, each in its place
        const groups = [
          { kind: 'cut', xs: [148, 168, 188, 208], w: 18, h: 26, lx: 178, ly: 60 },
          { kind: 'tear', xs: [124, 232], w: 16, h: 30, lx: 104, ly: 136 },
          { kind: 'grind', xs: [98, 112, 258, 272], w: 18, h: 24, lx: 266, ly: 136 },
        ];
        groups.forEach((grp) => {
          const lit = picked && foods.find((f) => f.id === picked && f.job === grp.kind);
          s += '<g class="mm-hit' + (lit ? ' mm-lit' : '') + '" data-key="tooth:' + grp.kind + '" role="button" tabindex="0" aria-label="' + esc(api.t(TOOTH_LABEL[grp.kind])) + '">';
          s += '<rect x="' + (grp.xs[0] - 14) + '" y="70" width="' + (grp.xs[grp.xs.length - 1] - grp.xs[0] + 28) + '" height="46" fill="transparent"/>';
          grp.xs.forEach((x) => { s += tooth(x, 80, grp.w, grp.h, grp.kind); });
          s += '<text x="' + grp.lx + '" y="' + grp.ly + '" text-anchor="middle" font-size="8" font-weight="800" fill="#FFE9DC">' + esc(api.t(TOOTH_LABEL[grp.kind])) + '</text>';
          s += '</g>';
        });
        // the table with the food on it, each food drawn at the size of the real thing
        s += '<rect x="0" y="266" width="' + W + '" height="' + (H - 266) + '" fill="#B0743A"/>';
        s += '<path d="M0 266 h' + W + '" stroke="#6E3F16" stroke-width="3"/>';
        for (let i = 0; i < 4; i++) s += '<path d="M0 ' + (282 + i * 20) + ' h' + W + '" stroke="#8A5A2A" stroke-width="1" opacity=".3"/>';
        foods.forEach((f, i) => {
          const n = foods.length, gap = Math.min(104, 300 / Math.max(1, n - 1));
          const x = 185 - (gap * (n - 1)) / 2 + i * gap;
          const isDone = done[f.id], isPicked = picked === f.id;
          s += '<g class="mm-hit' + (bad === f.id ? ' mm-bad' : '') + '" data-key="food:' + esc(f.id) + '" role="button" tabindex="0" aria-label="' + esc(api.t(f.label)) + '">';
          s += '<g opacity="' + (isDone ? '.4' : '1') + '">' + foodArt(f.id, x, 306, 2.0) + '</g>';
          const vs = vessel(f.id, x, isPicked);
          s += vs.art;
          s += '<text x="' + x + '" y="362" text-anchor="middle" font-size="9" font-weight="800" fill="' + vs.fill + '">' + esc(api.t(f.label)) + '</text>';
          if (isDone) s += '<path d="M' + (x + 32) + ' 338 l4 4 l7 -8" stroke="#2E7D32" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
          s += '</g>';
        });
        // the start-again plaque, on the wall
        s += '<g class="mm-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="mm-plate" x="296" y="12" width="60" height="24" rx="4" fill="url(#mmWood)" stroke="#6E3F16" stroke-width="2"/>';
        s += '<text x="326" y="29" text-anchor="middle" font-size="10.5" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text>';
        s += '</g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'An open mouth with front, pointed and back teeth, and a plate of food below', hi: 'खुला मुँह, सामने, नुकीले और पिछले दाँत, और नीचे खाने की थाली' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div class="mm-wrap" style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();
      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { picked = null; bad = null; Object.keys(done).forEach((x) => delete done[x]); api.emit('reset'); draw(); return; }
        if (k.indexOf('food:') === 0) {
          const id = k.slice(5);
          if (!api.allowed('food:' + id)) { api.nudge('food:' + id); return; }
          picked = id; draw(); api.emit('picked:' + id);
          const f = foods.find((x) => x.id === id);
          if (f) api.record(api.t({ en: f.label.en + ': which teeth will you use?', hi: f.label.hi + ': कौन-से दाँत लगाओगे?' }));
          return;
        }
        if (k.indexOf('tooth:') === 0) {
          const job = k.slice(6);
          if (!api.allowed('tooth:' + job)) { api.nudge('tooth:' + job); return; }
          const f = foods.find((x) => x.id === picked);
          if (!f) { api.nudge({ en: 'Choose a food from the plate first.', hi: 'पहले थाली से खाना चुनो।' }); return; }
          if (f.job === job) {
            done[f.id] = true; picked = null; draw(); api.emit('right:' + f.id);
            api.record(api.t({ en: 'Yes: ' + f.label.en + ' is for ' + JOB_LABEL[job].en + '.', hi: 'हाँ: ' + f.label.hi + ' ' + JOB_LABEL[job].hi + ' के लिए है।' }));
            if (Object.keys(done).length === foods.length) { api.emit('all-done'); api.celebrate(); }
          } else {
            bad = f.id; draw(); api.emit('wrong:' + f.id);
            api.nudge(api.t({ en: 'Look at the shape of that tooth. Which shape would do this job?', hi: 'उस दाँत का आकार देखो। कौन-सा आकार यह काम करेगा?' }));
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
