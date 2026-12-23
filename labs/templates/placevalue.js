// Template: Place value columns. Numbers are drawn as digit tiles standing in their place columns. In add and
// subtract the child works the columns from the right, tapping the digit that belongs in the answer for the column
// the brass ring is on; a column that runs past nine lifts a carry plaque into the next column and the plate says so
// in words. In compare the two numbers stand as tiles and the child picks <, > or =, with the plate naming the place
// that decided it. Every answer is computed with the column algorithm the board draws, never read from a table.
// Config: { mode: 'add' | 'subtract' | 'compare', a, b, places }
(function () {
  const { esc } = window.NCA_LIB;

  const CSS = `
.pv { display: block; height: 100%; min-height: 0; }
.pv-svg { display: block; width: 100%; height: 100%; max-height: 100%; min-height: 0; touch-action: manipulation; }
.pv-svg text { font-family: var(--font-body, system-ui); }
.pv-tile { cursor: pointer; }
.pv-tile:focus-visible { outline: 3px solid #FF7A1A; outline-offset: 3px; border-radius: 10px; }
`;

  const digitsOf = (n, places) => String(n).padStart(places, '0').split('').map((d) => +d);

  // the column answer, worked exactly the way the board shows it
  function columns(a, b, places, mode) {
    const A = digitsOf(a, places), B = digitsOf(b, places);
    const out = { A, B, res: new Array(places).fill(null), carries: new Array(places).fill(0), extra: null };
    let carry = 0;
    for (let i = places - 1; i >= 0; i--) {
      const v = mode === 'add' ? A[i] + B[i] + carry : A[i] - B[i] - carry;
      if (mode === 'add') {
        out.res[i] = ((v % 10) + 10) % 10;
        carry = v >= 10 ? 1 : 0;
        out.carries[i] = carry;
      } else {
        const borrow = v < 0 ? 1 : 0;
        out.res[i] = ((v + 10) % 10);
        carry = borrow;
        out.carries[i] = borrow;
      }
    }
    out.extra = mode === 'add' ? carry : (carry ? -1 : 0);
    out.value = mode === 'add' ? a + b : a - b;
    return out;
  }

  NCA_T.register({
    meta: { "colour": "#7C5CBF", "tier": "mid", "name": { "en": "Place value columns", "hi": "स्थानीय मान के खाने" }, "about": { "en": "Add or subtract in columns, one place at a time, and watch the carry move into the next column. Or stand two numbers side by side and say which is bigger.", "hi": "खानों में जोड़ो या घटाओ, एक बार में एक स्थान, और हासिल को अगले खाने में जाते देखो। या दो संख्याएँ साथ रखकर बताओ कि कौन बड़ी है।" }, "subjects": "maths 3–8 (place value, column addition)", "config": "{ mode: 'add', a: 47, b: 68, places: 3 }", "targets": ["answer", "again"], "events": ["placed", "answered:right", "answered:wrong"], "notes": "Every column answer is computed with the column algorithm the board draws: the carry is raised only when a column makes ten or more, and the digit offered is that column's own result, never a table." },
    id: 'placevalue',
    css: CSS,

    validate(c) {
      const e = [];
      if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
      Object.keys(c).forEach((k) => { if (!['mode', 'a', 'b', 'places'].includes(k)) e.push('unknown key: ' + k); });
      if (!['add', 'subtract', 'compare'].includes(c.mode)) e.push("mode: one of 'add', 'subtract', 'compare'");
      if (!Number.isInteger(c.a) || !Number.isInteger(c.b)) e.push('a and b must be whole numbers');
      if (c.a < 0 || c.b < 0) e.push('a and b must be zero or more');
      if (c.mode === 'subtract' && c.b > c.a) e.push('subtract needs b <= a so the answer stays zero or more');
      const places = Number.isInteger(c.places) ? c.places : 0;
      if (places < 1 || places > 6) e.push('places must be 1 to 6');
      if (String(c.a).length > places || String(c.b).length > places) e.push('a and b must fit in the places given');
      return e;
    },

    keys() {
      return { targets: ['answer', 'again'], events: ['placed', 'answered:right', 'answered:wrong'] };
    },

    demo: { mode: 'add', a: 47, b: 68, places: 3 },

    mount(root, config, api) {
      const t = (x) => api.t(x);
      const T = (en, hi) => t({ en, hi });
      const cfg = config || {};
      const mode = cfg.mode || 'add';
      const places = Math.max(1, Math.min(6, cfg.places || 3));
      const a = cfg.a || 0, b = cfg.b || 0;
      const C = columns(a, b, places, mode);
      const S = { col: places - 1, res: new Array(places).fill(null), opts: null, right: 0, done: false, fb: null, fbKind: '', bad: -1, cmp: null, carryIn: 0 };
      let H = 430, geo = null, dead = false;
      const timers = [];
      const later = (fn, ms) => { const id = setTimeout(() => { if (!dead) fn(); }, ms); timers.push(id); return id; };
      root.innerHTML = `<div class="pv"><svg class="pv-svg" role="group" aria-label="${esc(T('Place value columns', 'स्थानीय मान के खाने'))}"></svg></div>`;
      const svg = root.querySelector('svg');
      function stageBox() { const st = (root.closest && root.closest('#stage')) || root; return [st.clientWidth || 0, st.clientHeight || 0]; }
      function sceneH() { const [w, h] = stageBox(); if (w > 40 && h > 40) return Math.max(360, Math.min(700, Math.round((370 * h) / w))); return 430; }
      const wrap = (text, maxW, fs) => { const b2 = Math.max(6, Math.floor(maxW / (fs * 0.56))); const out = []; let cur = ''; String(text).split(/\s+/).forEach((w) => { const nx = cur ? cur + ' ' + w : w; if (nx.length > b2 && cur) { out.push(cur); cur = w; } else cur = nx; }); if (cur) out.push(cur); return out; };
      const defs = (u) => `<defs>
        <linearGradient id="${u}-wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2D3A6"/><stop offset=".6" stop-color="#D8A468"/><stop offset="1" stop-color="#B8814A"/></linearGradient>
        <linearGradient id="${u}-br" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7DFA0"/><stop offset=".55" stop-color="#D9A441"/><stop offset="1" stop-color="#A9761F"/></linearGradient>
        <filter id="${u}-sh" x="-30%" y="-30%" width="170%" height="180%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#0F172A" flood-opacity=".2"/></filter>
      </defs>`;

      // dealt answer keys: shuffle, then force the right value to a slot from a hash of the item
      function deal(vals, right, key) {
        const arr = vals.slice();
        let seed = 101;
        const s2 = key + ':' + right;
        for (let i = 0; i < s2.length; i++) seed = (seed * 31 + s2.charCodeAt(i)) >>> 0;
        const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
        for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t2 = arr[i]; arr[i] = arr[j]; arr[j] = t2; }
        const at = (seed >>> 3) % arr.length;
        const from = arr.indexOf(right);
        arr.splice(from, 1);
        arr.splice(at, 0, right);
        return arr;
      }

      function openColumn() {
        const i = S.col;
        if (i < 0) { S.opts = null; S.done = true; return; }
        const right = C.res[i];
        const near = mode === 'add'
          ? [right + 1, right - 1, right + 2, right - 2]
          : [right + 1, right - 1, right + 2, right - 2];
        const pool = [right];
        near.forEach((v) => { if (pool.length < 3 && v >= 0 && v <= 9 && !pool.includes(v)) pool.push(v); });
        S.opts = deal(pool, right, 'c' + i);
        S.right = right;
        S.bad = -1;
      }

      function compareKeys() {
        const right = a > b ? '>' : a < b ? '<' : '=';
        const vals = ['<', '>', '='];
        S.opts = deal(vals, right, 'cmp');
        S.right = right;
      }

      function placeOf(i) {
        const p = places - i;
        return p === 1 ? T('ones', 'इकाई') : p === 2 ? T('tens', 'दहाई') : p === 3 ? T('hundreds', 'सैकड़ा') : p === 4 ? T('thousands', 'हज़ार') : p === 5 ? T('ten thousands', 'दस हज़ार') : T('lakhs', 'लाख');
      }

      function draw() {
        if (dead) return;
        H = sceneH();
        const W = 370, plateTop = 4, plateH = 54, keyH = 46, optH = 58;
        geo = { W, H, plateTop, plateH, keyTop: H - keyH };
        const u = 'pv' + (draw.uid || (draw.uid = Math.floor(Math.random() * 1e6)));
        const optBand = S.opts ? optH : 0;
        const boardTop = plateTop + plateH + 8;
        const boardBot = geo.keyTop - optBand - 8 - (optBand ? 8 : 0);
        const boardH = boardBot - boardTop;
        const cols = places;
        const gutter = mode === 'compare' ? 46 : 0;   // room for the sign circle, inside the board
        const colW = Math.min(88, (W - 28 - gutter) / cols);
        const gridW = colW * cols;
        const gx = 14 + gutter + (W - 28 - gutter - gridW) / 2;
        const rowH = Math.min(62, Math.max(30, (boardH - 44) / 3.5));
        const carryH = 20;
        const top = boardTop + (boardH - (carryH + rowH * 3 + 14)) / 2;
        const yCarry = top, yA = top + carryH + 4, yB = yA + rowH + 4, yRule = yB + rowH + 4, yRes = yRule + 8;
        const fs = Math.round(Math.min(38, rowH * 0.6));

        const cell = (x, y, txt, o) => {
          const opt = o || {};
          const fill = opt.fill || '#FFFDF7';
          const stroke = opt.stroke || '#C9B48A';
          const dashed = opt.dashed ? ' stroke-dasharray="5 4"' : '';
          return `<rect x="${(x + 2).toFixed(1)}" y="${y.toFixed(1)}" width="${(colW - 4).toFixed(1)}" height="${rowH.toFixed(1)}" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="${opt.w || 1.4}"${dashed}/>
            <text x="${(x + colW / 2).toFixed(1)}" y="${(y + rowH * 0.72).toFixed(1)}" font-size="${fs}" font-weight="800" text-anchor="middle" fill="${opt.ink || '#3B2412'}">${esc(String(txt))}</text>`;
        };

        let grid = '';
        for (let i = 0; i < cols; i++) {
          const x = gx + i * colW;
          // subtract: a column that has lent a ten shows the reduced digit with the original struck through,
          // and a column that has borrowed shows the ten added to its digit, so the working is visible
          const reached = (j) => S.res[j] != null || j === S.col;
          // carries[i] means column i had to borrow from the column on its left, so column i received a ten
          // and column i-1 lent one
          const borrowedIn = mode === 'subtract' && i > 0 && C.carries[i] && reached(i);
          const lentOut = mode === 'subtract' && i < places - 1 && C.carries[i + 1] && reached(i + 1);
          const eff = C.A[i] + (borrowedIn ? 10 : 0) - (lentOut ? 1 : 0);
          const changed = eff !== C.A[i];
          const blank = C.A[i] === 0 && String(a).length < places - i;
          grid += cell(x, yA, blank && !changed ? '' : eff, { fill: '#EAF3FB', stroke: '#8FB6D6', ink: changed ? '#B3261E' : '#3B2412' });
          if (changed) {
            const oldTxt = String(C.A[i]);
            const oldW = 8 * oldTxt.length;
            grid += `<text x="${(x + 13).toFixed(1)}" y="${(yA + 20).toFixed(1)}" font-size="13" font-weight="700" fill="#6B6152">${esc(oldTxt)}</text>
              <line x1="${(x + 10).toFixed(1)}" y1="${(yA + 15.5).toFixed(1)}" x2="${(x + 10 + oldW).toFixed(1)}" y2="${(yA + 15.5).toFixed(1)}" stroke="#B3261E" stroke-width="1.6"/>`;
          }
          grid += cell(x, yB, C.B[i] === 0 && String(b).length < places - i ? '' : C.B[i], { fill: '#FDF0E4', stroke: '#D8B08A' });
          const rv = S.res[i];
          if (mode === 'compare') { continue; }
          const live = !S.done && i === S.col && mode !== 'compare';
          grid += cell(x, yRes, rv == null ? '' : rv, { fill: rv == null ? '#FFF9EA' : '#E7F3F1', stroke: rv == null ? (live ? '#B8860B' : '#C9B48A') : '#0F766E', dashed: rv == null, w: live ? 2.6 : 1.4 });
          // a carry shows only once the column that produced it has been worked, so it never gives the next column away
          if (mode === 'add' && C.carries[i] && i > 0 && S.res[i] != null) {
            grid += `<g class="pv-tile" data-key="carry:${i}" role="img" aria-label="${esc(T('carry', 'हासिल'))}">
              <rect x="${(x - colW + 8).toFixed(1)}" y="${(yCarry).toFixed(1)}" width="${(colW - 16).toFixed(1)}" height="16" rx="5" fill="url(#${u}-br)" stroke="#7A5A12" stroke-width="1.3"/>
              <text x="${(x - colW / 2).toFixed(1)}" y="${(yCarry + 12.5).toFixed(1)}" font-size="11" font-weight="800" text-anchor="middle" fill="#3A2A05">1</text>
            </g>`;
          }
          if (mode === 'subtract' && C.carries[i] && i > 0 && reached(i)) {
            grid += `<text x="${(x + colW / 2).toFixed(1)}" y="${(yA - 4).toFixed(1)}" font-size="10" font-weight="800" text-anchor="middle" fill="#B3261E">${esc(T('+10 borrowed', '+10 उधार'))}</text>`;
          }
        }
        grid += `<line x1="${(gx + 2).toFixed(1)}" y1="${yRule.toFixed(1)}" x2="${(gx + gridW - 2).toFixed(1)}" y2="${yRule.toFixed(1)}" stroke="#3B2412" stroke-width="2.2"/>`;

        let optSVG = '';
        const opts = S.opts || [];
        opts.forEach((v, i) => {
          const w = (W - 32) / Math.max(1, opts.length) - 8;
          const x = 12 + i * (w + 8);
          optSVG += `<g class="pv-tile" data-key="answer:${i}" role="button" tabindex="0" filter="url(#${u}-sh)">
            <rect x="${x}" y="${geo.keyTop - optH + 2}" width="${w}" height="48" rx="9" fill="url(#${u}-wd)" stroke="${S.bad === i ? '#B3261E' : '#8A5A2B'}" stroke-width="1.8"/>
            <text x="${x + w / 2}" y="${geo.keyTop - optH + 33}" font-size="20" font-weight="800" text-anchor="middle" fill="#3B2412">${esc(String(v))}</text>
          </g>`;
        });

        let head = S.fb;
        if (!head) {
          if (mode === 'compare') head = T('Which sign belongs between them?', 'इनके बीच कौन-सा चिह्न आएगा?');
          else if (S.done) head = T(mode === 'add' ? a + ' + ' + b + ' = ' + (a + b) : a + ' − ' + b + ' = ' + (a - b), (mode === 'add' ? a + ' + ' + b + ' = ' + (a + b) : a + ' − ' + b + ' = ' + (a - b)));
          else head = T('Which digit goes in the ' + placeOf(S.col) + ' place?', placeOf(S.col) + ' के खाने में कौन-सा अंक आएगा?');
        }
        const sub = mode === 'compare'
          ? T('line them up by place', 'स्थान के हिसाब से सजाओ')
          : S.done
            ? T('all columns done', 'सारे खाने भर गए')
            : T('column ' + (places - S.col) + ' of ' + places + ' · working from the right', 'खाना ' + (places - S.col) + '/' + places + ' · दाईं ओर से');
        const edge = S.fbKind === 'good' ? '#0F766E' : S.fbKind === 'bad' ? '#B3261E' : '#7A5A12';
        const face = S.fbKind === 'good' ? '#0F766E' : S.fbKind === 'bad' ? '#B3261E' : '#3A2A05';
        const hl = wrap(head, W - 34, 13);

        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        svg.innerHTML = `${defs(u)}
          <rect x="6" y="${plateTop}" width="${W - 12}" height="${plateH}" rx="10" fill="#FFF9EA" stroke="${edge}" stroke-width="1.8"/>
          ${hl.slice(0, 2).map((ln, q) => `<text x="${W / 2}" y="${plateTop + (hl.length > 1 ? 19 : 24) + q * 15}" font-size="13.5" font-weight="800" text-anchor="middle" fill="${face}">${esc(ln)}</text>`).join('')}
          <text x="${W / 2}" y="${plateTop + (hl.length > 1 ? 47 : 41)}" font-size="11" font-weight="700" text-anchor="middle" fill="#6B6152">${esc(sub)}</text>
          ${grid}
          ${mode === 'compare' ? `<g aria-label="${esc(T('the sign', 'चिह्न'))}">
            <circle cx="${(gx - 24).toFixed(1)}" cy="${((yA + yB + rowH) / 2).toFixed(1)}" r="15" fill="${S.cmp ? '#E7F3F1' : '#FFF9EA'}" stroke="${S.cmp ? '#0F766E' : '#B8860B'}" stroke-width="2"/>
            <text x="${(gx - 24).toFixed(1)}" y="${((yA + yB + rowH) / 2 + 7).toFixed(1)}" font-size="20" font-weight="800" text-anchor="middle" fill="#3B2412">${esc(S.cmp || '?')}</text>
          </g>` : ''}
          ${optSVG}
          <g class="pv-tile" data-key="again" role="button" tabindex="0">
            <rect x="${W - 112}" y="${geo.keyTop + 4}" width="100" height="34" rx="8" fill="url(#${u}-wd)" stroke="#8A5A2B" stroke-width="1.6"/>
            <text x="${W - 62}" y="${geo.keyTop + 27}" font-size="13" font-weight="800" text-anchor="middle" fill="#3B2412">${esc(T('again', 'फिर'))}</text>
          </g>
          <text x="14" y="${geo.keyTop + 26}" font-size="12" font-weight="800" fill="#6B6152">${esc(mode === 'add' ? T('add in columns', 'खानों में जोड़') : mode === 'subtract' ? T('subtract in columns', 'खानों में घटाव') : T('compare two numbers', 'दो संख्याएँ तुलना'))}</text>`;
      }

      function answer(i) {
        if (!S.opts) return;
        const v = S.opts[i];
        if (v === S.right) {
          if (mode === 'compare') {
            S.cmp = v;
            S.fbKind = 'good';
            S.fb = T('Correct: ' + a + ' ' + v + ' ' + b + '.', 'सही: ' + a + ' ' + v + ' ' + b + '।');
            S.done = true; S.opts = null;
            draw(); api.record(T('Answered right', 'सही उत्तर दिया')); api.emit('answered:right'); api.celebrate();
            return;
          }
          S.res[S.col] = v;
          api.record(T('Filled the ' + placeOf(S.col) + ' place with ' + v, placeOf(S.col) + ' के खाने में ' + v + ' भरा'));
          api.emit('placed');
          const wasCol = S.col;
          S.col--;
          const carryNote = mode === 'add' && C.carries[wasCol] && wasCol > 0
            ? T('That column made ten or more, so a 1 carries into the next column.', 'इस खाने का जोड़ दस या उससे ज़्यादा हुआ, इसलिए 1 अगले खाने में जाता है।')
            : mode === 'subtract' && C.carries[wasCol] && wasCol > 0
              ? T('There was not enough in that column, so one ten is borrowed from the next.', 'उस खाने में कम था, इसलिए अगले खाने से एक दहाई उधार ली गई।')
              : null;
          S.fbKind = 'good';
          S.fb = carryNote || T('Right. ' + v + ' in the ' + placeOf(wasCol) + ' place.', 'सही। ' + placeOf(wasCol) + ' के खाने में ' + v + '।');
          if (S.col < 0) {
            S.opts = null; S.done = true;
            S.fb = T(mode === 'add' ? a + ' + ' + b + ' = ' + (a + b) : a + ' − ' + b + ' = ' + (a - b), (mode === 'add' ? a + ' + ' + b + ' = ' + (a + b) : a + ' − ' + b + ' = ' + (a - b)));
            api.record(T('Finished the column sum', 'खानों का जोड़ पूरा किया'));
            api.emit('answered:right');
            api.celebrate();
            draw();
            return;
          }
          openColumn();
          draw();
          later(() => { S.fb = null; S.fbKind = ''; draw(); }, 1600);
        } else {
          S.bad = i; S.fbKind = 'bad';
          S.fb = mode === 'compare'
            ? T('Not that sign. Line the numbers up and look at the first place where they differ.', 'वह चिह्न नहीं। संख्याएँ सजाओ और जहाँ पहला अंतर है वहाँ देखो।')
            : T('Not that one. Work the digits in this column again.', 'यह नहीं। इस खाने के अंक फिर जोड़ो।');
          draw(); api.emit('answered:wrong');
          later(() => { S.bad = -1; S.fb = null; S.fbKind = ''; draw(); }, 1200);
        }
      }

      function again() {
        S.col = places - 1; S.res = new Array(places).fill(null); S.done = false; S.fb = null; S.fbKind = ''; S.bad = -1; S.cmp = null;
        if (mode === 'compare') compareKeys(); else openColumn();
        draw();
      }

      const keyOf = (ev) => { const el = ev.target && ev.target.closest ? ev.target.closest('[data-key]') : null; return el ? el.getAttribute('data-key') : null; };
      const tap = (k) => {
        if (dead) return;
        if (k === 'again') { if (!api.allowed('again')) { api.nudge(); return; } again(); return; }
        if (k.startsWith('answer:')) {
          const i = parseInt(k.slice(7), 10);
          if (!api.allowed('answer')) { api.nudge(); return; }
          answer(i);
        }
      };
      const onDown = (ev) => { const k = keyOf(ev); if (!k) return; ev.preventDefault(); tap(k); };
      const onKey = (ev) => { if (ev.key !== 'Enter' && ev.key !== ' ' && ev.key !== 'Spacebar') return; const k = keyOf(ev); if (!k) return; ev.preventDefault(); tap(k); };
      svg.addEventListener('pointerdown', onDown);
      svg.addEventListener('keydown', onKey);
      let ro = null, lastW = 0, lastH = 0, timer = null;
      const reflow = () => { if (dead) return; const [w, h] = stageBox(); if (Math.abs(w - lastW) > 6 || Math.abs(h - lastH) > 6) { lastW = w; lastH = h; draw(); } };
      if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(reflow, 60); }); ro.observe(root); }
      const b0 = stageBox(); lastW = b0[0]; lastH = b0[1];
      if (mode === 'compare') compareKeys(); else openColumn();
      draw();
      later(draw, 140);
      later(draw, 420);
      return { destroy() { dead = true; timers.forEach(clearTimeout); clearTimeout(timer); if (ro) ro.disconnect(); svg.removeEventListener('pointerdown', onDown); svg.removeEventListener('keydown', onKey); } };
    },
  });
})();
