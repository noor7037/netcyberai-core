// Template: The carry bench, drawn in base-ten blocks. Each place shows its number of blocks in that place's own shape -
// a unit for ones, a rod of ten for tens, a flat of a hundred for hundreds, a cube for thousands, a bigger cube for ten
// thousands - so "ten ones make one ten" is something the child sees change shape, not a claim under nine identical
// squares. Adding one rolls the ones up: ten units gather into one rod, ten rods into one flat, ten flats into one cube,
// and the plate names each exchange as it happens. 9,998 + 1 + 1 walks the whole cascade to 10,000.
// Config: { value: 0-99999, target?: 0-99999, places: 3-5 }
(function () {
  const { esc } = window.NCA_LIB;

  const CSS = `
.cry { display: block; height: 100%; min-height: 0; }
.cry-svg { display: block; width: 100%; height: 100%; max-height: 100%; min-height: 0; touch-action: manipulation; }
.cry-svg text { font-family: var(--font-body, system-ui); }
.cry-tap { cursor: pointer; }
.cry-tap:focus-visible { outline: 3px solid #FF7A1A; outline-offset: 3px; border-radius: 10px; }
@keyframes cry-pop { from { transform: scale(.35); opacity: .2; } to { transform: scale(1); opacity: 1; } }
.cry-new { animation: cry-pop .45s ease-out both; transform-box: fill-box; transform-origin: center; }
@media (prefers-reduced-motion: reduce) { .cry-new { animation: none; } }
`;

  // one shape per place, biggest last; the shape is the place's own block
  const PLACES = [
    { key: 'ones', en: 'ones', hi: 'इकाई', shape: 'unit', fill: '#EAB308', tint: '#FEF6DC', edge: '#A16207' },
    { key: 'tens', en: 'tens', hi: 'दहाई', shape: 'rod', fill: '#0F766E', tint: '#E1F3EF', edge: '#0B544E' },
    { key: 'hundreds', en: 'hundreds', hi: 'सैकड़ा', shape: 'flat', fill: '#1D4ED8', tint: '#E4EBFC', edge: '#16357F' },
    { key: 'thousands', en: 'thousands', hi: 'हज़ार', shape: 'cube', fill: '#8B3DFF', tint: '#EFE6FE', edge: '#5B21B6' },
    { key: 'ten-thousands', en: '10 thousands', hi: 'दस हज़ार', shape: 'bigcube', fill: '#FF7A1A', tint: '#FEEDE1', edge: '#B45309' },
  ];
  const fmt = (n) => {
    const s = String(Math.max(0, n));
    if (s.length <= 3) return s;
    const last3 = s.slice(-3), rest = s.slice(0, -3);
    return rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last3;
  };

  NCA_T.register({
    meta: {
      colour: '#2563EB',
      tier: 'mid',
      name: { en: 'The carry bench', hi: 'हासिल की मेज़' },
      about: { en: 'Watch ten of one place turn into one of the next: ten units become a rod, ten rods a flat, ten flats a cube, all the way to 10,000.', hi: 'देखो कि दस एक जगह से अगली जगह का एक कैसे बनते हैं: दस इकाई मिलकर एक छड़, दस छड़ें एक तख़्ती, दस तख़्तियाँ एक घन, 10,000 तक।' },
      subjects: 'maths 3-5 (place value, carrying)',
      config: '{ value: 9998, target: 10000, places: 5 }',
      targets: ['add', 'sub', 'reset'],
      events: ['added', 'subbed', 'carried', 'carried:ones', 'reset'],
      notes: 'Each place draws its own base-ten block: unit, rod of ten, flat of a hundred, cube of a thousand, a bigger cube for ten thousand. The digits, the blocks and the plate all come from one number, so a column can never show a count its digit denies.',
    },
    id: 'carry',
    css: CSS,

    validate(c) {
      const e = [];
      if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
      Object.keys(c).forEach((k) => { if (!['value', 'target', 'places', 'step'].includes(k)) e.push('unknown key: ' + k); });
      const places = c.places == null ? 5 : c.places;
      if (!Number.isInteger(places) || places < 3 || places > 5) e.push('places must be 3 to 5');
      if (!Number.isInteger(c.value) || c.value < 0) e.push('value must be zero or more');
      if (c.value >= Math.pow(10, places)) e.push('value must fit in the places given');
      if (c.target != null) {
        if (!Number.isInteger(c.target) || c.target <= c.value) e.push('target must be a whole number above value');
        if (c.target >= Math.pow(10, places)) e.push('target must fit in the places given');
      }
      return e;
    },

    keys() {
      return { targets: ['add', 'sub', 'reset'], events: ['added', 'subbed', 'carried', 'carried:ones', 'reset'] };
    },

    demo: { value: 9998, target: 10000, places: 5 },

    mount(root, config, api) {
      const t = (x) => api.t(x);
      const T = (en, hi) => t({ en, hi });
      const cfg = config || {};
      const places = Math.max(3, Math.min(5, cfg.places || 5));
      const start = Math.max(0, cfg.value || 0);
      const target = cfg.target == null ? null : cfg.target;
      const S = { n: start, was: start, roll: [], fb: null, fbKind: '', done: false };
      let H = 430, geo = null, dead = false;
      const timers = [];
      const later = (fn, ms) => { const id = setTimeout(() => { if (!dead) fn(); }, ms); timers.push(id); return id; };

      root.innerHTML = `<div class="cry"><svg class="cry-svg" role="group" aria-label="${esc(T('The carry bench', 'हासिल की मेज़'))}"></svg></div>`;
      const svg = root.querySelector('svg');
      function stageBox() { const st = (root.closest && root.closest('#stage')) || root; return [st.clientWidth || 0, st.clientHeight || 0]; }
      function sceneH() { const [w, h] = stageBox(); if (w > 40 && h > 40) return Math.max(360, Math.min(720, Math.round((370 * h) / w))); return 430; }
      const wrap = (text, maxW, fs) => { const b2 = Math.max(6, Math.floor(maxW / (fs * 0.56))); const out = []; let cur = ''; String(text).split(/\s+/).forEach((w) => { const nx = cur ? cur + ' ' + w : w; if (nx.length > b2 && cur) { out.push(cur); cur = w; } else cur = nx; }); if (cur) out.push(cur); return out; };
      const defs = (u) => `<defs>
        <linearGradient id="${u}-wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2D3A6"/><stop offset=".6" stop-color="#D8A468"/><stop offset="1" stop-color="#B8814A"/></linearGradient>
        <linearGradient id="${u}-br" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7DFA0"/><stop offset=".55" stop-color="#D9A441"/><stop offset="1" stop-color="#A9761F"/></linearGradient>
        <filter id="${u}-sh" x="-30%" y="-30%" width="170%" height="180%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#0F172A" flood-opacity=".2"/></filter>
      </defs>`;
      const digit = (p) => Math.floor(S.n / Math.pow(10, p)) % 10;

      // the base-ten block for one place, drawn at (x, y) with a box of size s
      function block(u, place, x, y, s, fresh) {
        const g0 = `<g${fresh ? ` class="cry-new"` : ''}>`;
        if (place.shape === 'unit') {
          return `${g0}<rect x="${x.toFixed(1)}" y="${(y + s * 0.02).toFixed(1)}" width="${(s * 0.94).toFixed(1)}" height="${(s * 0.94).toFixed(1)}" rx="1.5" fill="${place.fill}" stroke="${place.edge}" stroke-width="1"/></g>`;
        }
        if (place.shape === 'rod') {
          const w = s * 0.38, h = s * 0.94;
          let g = `${g0}<rect x="${(x + (s - w) / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${place.fill}" stroke="${place.edge}" stroke-width="1"/>`;
          for (let k = 1; k < 10; k++) {
            const yy = y + (h / 10) * k;
            g += `<line x1="${(x + (s - w) / 2).toFixed(1)}" y1="${yy.toFixed(1)}" x2="${(x + (s + w) / 2).toFixed(1)}" y2="${yy.toFixed(1)}" stroke="${place.edge}" stroke-width="0.6" opacity=".7"/>`;
          }
          return g + '</g>';
        }
        if (place.shape === 'flat') {
          const sz = s * 0.94;
          let g = `${g0}<rect x="${x.toFixed(1)}" y="${(y + s * 0.03).toFixed(1)}" width="${sz.toFixed(1)}" height="${sz.toFixed(1)}" rx="2" fill="${place.fill}" stroke="${place.edge}" stroke-width="1"/>`;
          for (let k = 1; k < 5; k++) {
            const o = (sz / 5) * k;
            g += `<line x1="${x.toFixed(1)}" y1="${(y + s * 0.03 + o).toFixed(1)}" x2="${(x + sz).toFixed(1)}" y2="${(y + s * 0.03 + o).toFixed(1)}" stroke="${place.edge}" stroke-width="0.5" opacity=".55"/>`;
            g += `<line x1="${(x + o).toFixed(1)}" y1="${(y + s * 0.03).toFixed(1)}" x2="${(x + o).toFixed(1)}" y2="${(y + s * 0.03 + sz).toFixed(1)}" stroke="${place.edge}" stroke-width="0.5" opacity=".55"/>`;
          }
          return g + '</g>';
        }
        // a cube: front face, top face and side face, so it reads as solid
        const big = place.shape === 'bigcube';
        const sz = s * (big ? 0.78 : 0.72), d = sz * 0.30;
        const fx = x, fy = y + d;
        let g = `${g0}<path d="M${fx.toFixed(1)} ${fy.toFixed(1)} l${d.toFixed(1)} ${(-d).toFixed(1)} l${sz.toFixed(1)} 0 l0 ${sz.toFixed(1)} l${(-d).toFixed(1)} ${d.toFixed(1)} z" fill="${place.fill}" stroke="${place.edge}" stroke-width="1"/>`;
        g += `<path d="M${fx.toFixed(1)} ${fy.toFixed(1)} l0 ${sz.toFixed(1)} l${sz.toFixed(1)} 0 l0 ${(-sz).toFixed(1)} z" fill="${place.fill}" stroke="${place.edge}" stroke-width="1" opacity=".88"/>`;
        g += `<path d="M${fx.toFixed(1)} ${fy.toFixed(1)} l${d.toFixed(1)} ${(-d).toFixed(1)} l${sz.toFixed(1)} 0 l${(-d).toFixed(1)} ${d.toFixed(1)} z" fill="#FFFFFF" opacity=".32" stroke="${place.edge}" stroke-width="1"/>`;
        if (big) {
          // a ten thousand is ten thousand-cubes bundled: five across and two down,
          // so counting the cells of the front face gives ten, one for each thousand
          for (let k = 1; k < 5; k++) {
            const o = (sz / 5) * k;
            g += `<line x1="${(fx + o).toFixed(1)}" y1="${fy.toFixed(1)}" x2="${(fx + o).toFixed(1)}" y2="${(fy + sz).toFixed(1)}" stroke="${place.edge}" stroke-width="0.8" opacity=".8"/>`;
          }
          g += `<line x1="${fx.toFixed(1)}" y1="${(fy + sz / 2).toFixed(1)}" x2="${(fx + sz).toFixed(1)}" y2="${(fy + sz / 2).toFixed(1)}" stroke="${place.edge}" stroke-width="0.8" opacity=".8"/>`;
        }
        return g + '</g>';
      }

      function draw() {
        if (dead) return;
        H = sceneH();
        const W = 370, plateTop = 4, plateH = 54, keyH = 46;
        geo = { W, H, plateTop, plateH, keyTop: H - keyH };
        const u = 'cry' + (draw.uid || (draw.uid = Math.random() * 1e6 | 0));
        const y0 = plateTop + plateH + 8, y1 = geo.keyTop - 8;
        const boardH = Math.max(150, y1 - y0);
        const colW = (W - 16) / places;
        const digitH = 34, nameH = 16;
        const blockTop = y0 + digitH + 8, blockBot = y1 - nameH - 6;
        const areaH = Math.max(60, blockBot - blockTop);
        const cell = Math.min((colW - 8) / 2, areaH / 5);
        let body = '';
        for (let i = 0; i < places; i++) {
          const p = places - 1 - i;                 // leftmost column is the biggest place
          const place = PLACES[p];
          const x = 8 + i * colW;
          const d = digit(p);
          const fresh = S.roll.includes(p);
          body += `<rect x="${x.toFixed(1)}" y="${y0.toFixed(1)}" width="${(colW - 2).toFixed(1)}" height="${boardH.toFixed(1)}" rx="8" fill="${place.tint}" stroke="${fresh ? place.edge : '#E3DAC8'}" stroke-width="${fresh ? 2 : 1}"/>`;
          body += `<text x="${(x + colW / 2 - 1).toFixed(1)}" y="${(y0 + 26).toFixed(1)}" font-size="22" font-weight="800" text-anchor="middle" fill="${place.edge}">${d}</text>`;
          if (place.shape === 'bigcube') {
            // one to a row, and big: a ten thousand has to look like ten of the thousand cubes below it
            const bigS = Math.min((colW - 16) / 1.3 / 0.78, cell * 1.55);
            const span = bigS * 0.78 * 1.3;
            const bx = x + (colW - 2 - span) / 2;
            for (let k = 0; k < d; k++) {
              body += block(u, place, bx, blockTop + (areaH - span) * 0.16 + k * (span + 8), bigS, fresh);
            }
          } else {
            for (let k = 0; k < d; k++) {
              const gx = k % 2, gy = Math.floor(k / 2);
              const bx = x + (colW - 2 - 2 * cell) / 2 + gx * cell + cell * 0.05;
              const by = blockTop + gy * cell + cell * 0.04;
              body += block(u, place, bx, by, cell * 0.9, fresh);
            }
          }
          body += `<text x="${(x + colW / 2 - 1).toFixed(1)}" y="${(y1 - 4).toFixed(1)}" font-size="9" font-weight="800" text-anchor="middle" fill="${place.edge}">${esc(T(place.en, place.hi))}</text>`;
        }
        const head = S.fb || T(fmt(S.n) + (target && !S.done ? '  ·  make ' + fmt(target) : ''), fmt(S.n) + (target && !S.done ? '  ·  ' + fmt(target) + ' बनाओ' : ''));
        const sub = S.done
          ? T('every place rolled over at once', 'हर खाना एक साथ पलट गया')
          : T('tap the brass key to add one', 'एक जोड़ने के लिए पीतल की कुंजी दबाओ');
        const edge = S.done ? '#0F766E' : S.fbKind === 'bad' ? '#B3261E' : '#2563EB';
        const face = S.done ? '#0F766E' : S.fbKind === 'bad' ? '#B3261E' : '#1E3A8A';
        const hl = wrap(head, W - 34, 15);
        const sl = wrap(sub, W - 30, 10.5);
        // three different controls: a small reset arrow, a big brass +1, a smaller wood -1
        const cY = geo.keyTop + 24;
        const controls = `
          <g class="cry-tap" data-key="reset" role="button" tabindex="0" aria-label="${esc(T('start again', 'फिर से'))}">
            <circle cx="34" cy="${cY}" r="15" fill="#F3F4F6" stroke="#9CA3AF" stroke-width="1.6"/>
            <path d="M34 ${cY - 7} a7 7 0 1 1 -6.4 4" fill="none" stroke="#4B5563" stroke-width="2.2" stroke-linecap="round"/>
            <path d="M27.6 ${cY - 6} l0 5 l5 -1 z" fill="#4B5563"/>
          </g>
          <g class="cry-tap" data-key="add" role="button" tabindex="0" aria-label="${esc(T('add one', 'एक जोड़ो'))}">
            <circle cx="${W / 2 - 34}" cy="${cY}" r="24" fill="url(#${u}-br)" stroke="#7A5A12" stroke-width="2" filter="url(#${u}-sh)"/>
            <text x="${W / 2 - 34}" y="${cY + 8}" font-size="19" font-weight="800" text-anchor="middle" fill="#3A2A05">+1</text>
          </g>
          <g class="cry-tap" data-key="sub" role="button" tabindex="0" aria-label="${esc(T('take one away', 'एक हटाओ'))}">
            <circle cx="${W / 2 + 40}" cy="${cY}" r="18" fill="url(#${u}-wd)" stroke="#8A5A2B" stroke-width="1.8"/>
            <text x="${W / 2 + 40}" y="${cY + 6}" font-size="15" font-weight="800" text-anchor="middle" fill="#3B2412">-1</text>
          </g>`;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        svg.innerHTML = `${defs(u)}
          <rect x="6" y="${plateTop}" width="${W - 12}" height="${plateH}" rx="10" fill="#F4F7FF" stroke="${edge}" stroke-width="1.8"/>
          ${hl.slice(0, 2).map((ln, q) => `<text x="${W / 2}" y="${plateTop + (hl.length > 1 ? 20 : 25) + q * 16}" font-size="${hl.length > 1 ? 15 : 19}" font-weight="800" text-anchor="middle" fill="${face}">${esc(ln)}</text>`).join('')}
          ${sl.slice(0, 2).map((ln, q) => `<text x="${W / 2}" y="${plateTop + (hl.length > 1 ? 40 : 40) + q * 11}" font-size="10.5" font-weight="700" text-anchor="middle" fill="#4B5A6B">${esc(ln)}</text>`).join('')}
          ${body}
          ${controls}`;
      }

      function rollName(from, to) {
        // which places exchanged, in words, from the ones upward
        const names = [];
        for (let p = 0; p < places - 1; p++) {
          if (Math.floor(from / Math.pow(10, p)) % 10 === 9 && Math.floor(to / Math.pow(10, p)) % 10 === 0) names.push(p);
        }
        return names;
      }

      function step(dir) {
        const key = dir > 0 ? 'add' : 'sub';
        if (!api.allowed(key)) { api.nudge(); return; }
        const to = S.n + dir;
        if (to < 0 || to >= Math.pow(10, places)) { S.fbKind = 'bad'; S.fb = T('That is as far as this board goes.', 'यह मेज़ यहीं तक जाती है।'); draw(); later(() => { S.fb = null; S.fbKind = ''; draw(); }, 1200); return; }
        const rolls = dir > 0 ? rollName(S.n, to) : [];
        S.was = S.n;
        S.n = to;
        S.roll = rolls;
        S.done = target != null && S.n === target;
        S.fb = null; S.fbKind = S.done ? 'good' : '';
        api.record(T('Now ' + fmt(S.n), 'अब ' + fmt(S.n)));
        api.emit(dir > 0 ? 'added' : 'subbed');
        if (rolls.length) {
          api.emit('carried');
          if (rolls.includes(0)) api.emit('carried:ones');
        }
        draw();
        later(() => { S.roll = []; draw(); }, 900);
      }

      function reset() {
        if (!api.allowed('reset')) { api.nudge(); return; }
        S.n = start; S.roll = []; S.done = false; S.fb = null; S.fbKind = '';
        api.emit('reset');
        draw();
      }

      const keyOf = (ev) => { const el = ev.target && ev.target.closest ? ev.target.closest('[data-key]') : null; return el ? el.getAttribute('data-key') : null; };
      const tap = (k) => {
        if (dead) return;
        if (k === 'add') { step(1); return; }
        if (k === 'sub') { step(-1); return; }
        if (k === 'reset') { reset(); return; }
      };
      const onDown = (ev) => { const k = keyOf(ev); if (!k) return; ev.preventDefault(); tap(k); };
      const onKey = (ev) => { if (ev.key !== 'Enter' && ev.key !== ' ' && ev.key !== 'Spacebar') return; const k = keyOf(ev); if (!k) return; ev.preventDefault(); tap(k); };
      svg.addEventListener('pointerdown', onDown);
      svg.addEventListener('keydown', onKey);
      let ro = null, lastW = 0, lastH = 0, timer = null;
      const reflow = () => { if (dead) return; const [w, h] = stageBox(); if (Math.abs(w - lastW) > 6 || Math.abs(h - lastH) > 6) { lastW = w; lastH = h; draw(); } };
      if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(reflow, 60); }); ro.observe(root); }
      const b0 = stageBox(); lastW = b0[0]; lastH = b0[1];
      draw();
      later(draw, 140);
      later(draw, 420);
      return { destroy() { dead = true; timers.forEach(clearTimeout); clearTimeout(timer); if (ro) ro.disconnect(); svg.removeEventListener('pointerdown', onDown); svg.removeEventListener('keydown', onKey); } };
    },
  });
})();
