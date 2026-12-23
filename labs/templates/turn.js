// Template: Turn and fit. A figure sits on its own outline. The child turns it in 30 degree steps and watches for
// the positions where it lands back on the outline. The count of those positions in a full turn is decided by
// comparing the turned vertices with the outline's, never by a table, so a figure that only looks symmetric is not
// counted. Then the child answers how many times it fits, with the three keys dealt as in every other template.
// Config: { mode: 'rotation' } - the other studio modes are not built here.
(function () {
  const { esc } = window.NCA_LIB;

  const D = Math.PI / 180;
  // windmill (firki): four blades, each a long tip at 90k and a swept hub corner 60 degrees later, so the whole
  // figure repeats every 90 degrees and has no mirror symmetry at all
  const WIND = [];
  for (let k = 0; k < 4; k++) {
    const a = 90 * k, b = a + 60;
    WIND.push([Math.cos(a * D), Math.sin(a * D)]);
    WIND.push([0.55 * Math.cos(b * D), 0.55 * Math.sin(b * D)]);
  }

  const SHAPES = [
    { id: 'square', name: { en: 'Square', hi: 'वर्ग' }, pts: [[0, 0], [1, 0], [1, 1], [0, 1]] },
    { id: 'windmill', name: { en: 'Windmill', hi: 'पवनचक्की' }, pts: WIND },
    { id: 'rect', name: { en: 'Rectangle', hi: 'आयत' }, pts: [[0, 0], [1.6, 0], [1.6, 1], [0, 1]] },
    { id: 'triangle', name: { en: 'Triangle', hi: 'त्रिभुज' }, pts: [[0, 0], [1, 0], [0.5, 0.8660254]] },
  ];

  const STEP = 30;      // degrees per turn
  const FULL = 360;
  const cen = (pts) => { let x = 0, y = 0; pts.forEach((p) => { x += p[0]; y += p[1]; }); return [x / pts.length, y / pts.length]; };
  const rot = (p, deg) => { const c = Math.cos(deg * D), s = Math.sin(deg * D); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
  const local = (pts) => { const c = cen(pts); return pts.map((p) => [p[0] - c[0], p[1] - c[1]]); };
  const near = (a, b, tol) => Math.hypot(a[0] - b[0], a[1] - b[1]) < tol;
  const sameSet = (A, B, tol) => A.every((p) => B.some((q) => near(p, q, tol))) && B.every((q) => A.some((p) => near(p, q, tol)));

  // every angle in one full turn at which the figure lands back on its own outline - the answer key, by construction
  function fitAngles(pts) {
    const L = local(pts);
    const out = [];
    for (let a = STEP; a <= FULL; a += STEP) {
      const R = L.map((p) => rot(p, a));
      if (sameSet(R, L, 0.02)) out.push(a);
    }
    return out;
  }

  const CSS = `
.tn { display: block; height: 100%; min-height: 0; }
.tn-svg { display: block; width: 100%; height: 100%; max-height: 100%; min-height: 0; touch-action: manipulation; }
.tn-svg text { font-family: var(--font-body, system-ui); }
.tn-tile { cursor: pointer; }
.tn-tile:focus-visible, .tn-fig:focus-visible { outline: 3px solid #FF7A1A; outline-offset: 3px; border-radius: 10px; }
`;

  NCA_T.register({
    meta: { "colour": "#0EA5A5", "tier": "mid", "name": { "en": "Turn and fit", "hi": "घुमाओ और मिलाओ" }, "about": { "en": "Turn the figure in 30 degree steps and watch for the positions where it lands back on its own outline. Then say how many times it fits in one full turn.", "hi": "आकृति को 30 अंश के कदमों में घुमाओ और देखो कि वह किन जगहों पर अपनी रूपरेखा पर लौट आती है। फिर बताओ कि एक पूरे चक्कर में वह कितनी बार बैठती है।" }, "subjects": "maths 3–8 (rotation, symmetry)", "config": "{ mode: 'rotation' }", "targets": ["turn", "answer", "next"], "events": ["fit", "answered:right", "answered:wrong"], "notes": "The fit positions are found by rotating the figure's own vertices and comparing them with the outline, so the count is decided by geometry, not by a table." },
    id: 'turn',
    css: CSS,

    validate(c) {
      const e = [];
      if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object { mode }'];
      Object.keys(c).forEach((k) => { if (!['mode'].includes(k)) e.push('unknown key: ' + k); });
      if (c.mode !== 'rotation') e.push("mode: only 'rotation' is built so far");
      return e;
    },

    keys() {
      return { targets: ['turn', 'answer', 'next'], events: ['fit', 'answered:right', 'answered:wrong'] };
    },

    demo: { mode: 'rotation' },

    mount(root, config, api) {
      const t = (x) => api.t(x);
      const T = (en, hi) => t({ en, hi });
      const S = { at: 0, ang: 0, fits: [], tried: 0, opts: null, right: 0, bad: -1, fb: null, fbKind: '' };
      let H = 430, geo = null, dead = false;
      const timers = [];
      const later = (fn, ms) => { const id = setTimeout(() => { if (!dead) fn(); }, ms); timers.push(id); return id; };
      root.innerHTML = `<div class="tn"><svg class="tn-svg" role="group" aria-label="${esc(T('Turn and fit', 'घुमाओ और मिलाओ'))}"></svg></div>`;
      const svg = root.querySelector('svg');
      function stageBox() { const st = (root.closest && root.closest('#stage')) || root; return [st.clientWidth || 0, st.clientHeight || 0]; }
      function sceneH() { const [w, h] = stageBox(); if (w > 40 && h > 40) return Math.max(360, Math.min(700, Math.round((370 * h) / w))); return 430; }
      const wrap = (text, maxW, fs) => { const b = Math.max(6, Math.floor(maxW / (fs * 0.56))); const out = []; let cur = ''; String(text).split(/\s+/).forEach((w) => { const nx = cur ? cur + ' ' + w : w; if (nx.length > b && cur) { out.push(cur); cur = w; } else cur = nx; }); if (cur) out.push(cur); return out; };
      const defs = (u) => `<defs>
        <linearGradient id="${u}-br" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7DFA0"/><stop offset=".55" stop-color="#D9A441"/><stop offset="1" stop-color="#A9761F"/></linearGradient>
        <linearGradient id="${u}-wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2D3A6"/><stop offset=".6" stop-color="#D8A468"/><stop offset="1" stop-color="#B8814A"/></linearGradient>
        <filter id="${u}-sh" x="-30%" y="-30%" width="170%" height="180%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#0F172A" flood-opacity=".2"/></filter>
      </defs>`;

      const shapeNow = () => SHAPES[S.at % SHAPES.length];
      function plan() {
        const sh = shapeNow();
        const L = local(sh.pts);
        const xs = L.map((p) => p[0]), ys = L.map((p) => p[1]);
        const bw = Math.max.apply(null, xs) - Math.min.apply(null, xs), bh = Math.max.apply(null, ys) - Math.min.apply(null, ys);
        const box = geo.board;
        const k = Math.min((box.w - 40) / bw, (box.h - 40) / bh);
        const c = [box.x + box.w / 2, box.y + box.h / 2];
        return { sh, k, c, L };
      }

      function draw() {
        if (dead) return;
        H = sceneH();
        const W = 370, plateTop = 4, plateH = 54, keyH = 46, optH = 62;
        geo = { W, H, plateTop, plateH, keyTop: H - keyH };
        const optBand = S.opts ? optH : 0;
        const boardTop = plateTop + plateH + 8;
        const availH = geo.keyTop - boardTop - 8 - optBand - (optBand ? 12 : 0);
        geo.board = { x: 10, y: boardTop, w: W - 20, h: Math.max(120, availH) };
        const pl = plan();
        const u = 'tn' + (draw.uid || (draw.uid = Math.floor(Math.random() * 1e6)));
        const P = (p) => [pl.c[0] + p[0] * pl.k, pl.c[1] + p[1] * pl.k];
        const outline = pl.L.map((p) => P(p).map((v) => v.toFixed(1)).join(',')).join(' ');
        const turned = pl.L.map((p) => rot(p, S.ang)).map((p) => P(p).map((v) => v.toFixed(1)).join(',')).join(' ');
        const fitsHere = fitAngles(pl.sh.pts).includes(S.ang);

        const opts = S.opts || [];
        let optSVG = '';
        opts.forEach((v, i) => {
          const w = (W - 32) / Math.max(1, opts.length) - 8;
          const x = 12 + i * (w + 8);
          optSVG += `<g class="tn-tile" data-key="answer:${i}" role="button" tabindex="0" filter="url(#${u}-sh)">
            <rect x="${x}" y="${geo.keyTop - optH + 2}" width="${w}" height="52" rx="9" fill="url(#${u}-wd)" stroke="${S.bad === i ? '#B3261E' : '#8A5A2B'}" stroke-width="1.8"/>
            <text x="${x + w / 2}" y="${geo.keyTop - optH + 35}" font-size="18" font-weight="800" text-anchor="middle" fill="#3B2412">${esc(String(v))}</text>
          </g>`;
        });

        const head = S.fb || T('Turn the figure and watch for it landing back on the outline.', 'आकृति घुमाओ और देखो कि वह रूपरेखा पर कब लौटती है।');
        const sub = S.tried
          ? T('fits found: ' + S.fits.length + ' · turned ' + S.ang + '°', 'मिली जगहें: ' + S.fits.length + ' · घुमाया ' + S.ang + '°')
          : T('turned 0°', 'घुमाया 0°');
        const edge = S.fbKind === 'good' ? '#0F766E' : S.fbKind === 'bad' ? '#B3261E' : '#7A5A12';
        const face = S.fbKind === 'good' ? '#0F766E' : S.fbKind === 'bad' ? '#B3261E' : '#3A2A05';
        const hl = wrap(head, W - 34, 13);

        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        svg.innerHTML = `${defs(u)}
          <rect x="6" y="${plateTop}" width="${W - 12}" height="${plateH}" rx="10" fill="#FFF9EA" stroke="${edge}" stroke-width="1.8"/>
          ${hl.slice(0, 2).map((ln, q) => `<text x="${W / 2}" y="${plateTop + (hl.length > 1 ? 19 : 24) + q * 15}" font-size="13.5" font-weight="800" text-anchor="middle" fill="${face}">${esc(ln)}</text>`).join('')}
          <text x="${W / 2}" y="${plateTop + (hl.length > 1 ? 47 : 41)}" font-size="11" font-weight="700" text-anchor="middle" fill="#6B6152">${esc(sub)}</text>
          <polygon points="${outline}" fill="#EDF7F6" stroke="none"/>
          <g class="tn-fig" data-key="turn" data-role="figure" role="button" tabindex="0" filter="url(#${u}-sh)" aria-label="${esc(T('Turn the figure', 'आकृति घुमाओ'))}">
            <polygon points="${turned}" fill="${fitsHere ? '#D9A441' : '#9FD3F2'}" fill-opacity="${fitsHere ? 1 : .85}" stroke="${fitsHere ? '#7A5A12' : '#1F6E96'}" stroke-width="2.4" stroke-linejoin="round"/>
          </g>
          <polygon points="${outline}" fill="none" stroke="#0F766E" stroke-width="2.2" stroke-dasharray="7 6" stroke-linejoin="round"/>
          ${optSVG}
          <g class="tn-tile" data-key="turn" data-role="key" role="button" tabindex="0" aria-label="${esc(T('Turn 30 degrees', '30 अंश घुमाओ'))}">
            <rect x="12" y="${geo.keyTop + 4}" width="126" height="34" rx="8" fill="url(#${u}-br)" stroke="#7A5A12" stroke-width="1.6"/>
            <text x="75" y="${geo.keyTop + 27}" font-size="13" font-weight="800" text-anchor="middle" fill="#3A2A05">${esc(T('turn 30°', '30° घुमाओ'))}</text>
          </g>
          <g class="tn-tile" data-key="next" role="button" tabindex="0"><rect x="${W - 112}" y="${geo.keyTop + 4}" width="100" height="34" rx="8" fill="url(#${u}-br)" stroke="#7A5A12" stroke-width="1.6"/><text x="${W - 62}" y="${geo.keyTop + 27}" font-size="13" font-weight="800" text-anchor="middle" fill="#3A2A05">${esc(T('next', 'आगे'))}</text></g>
          <text x="14" y="${geo.keyTop - (optBand ? optH + 6 : 8)}" font-size="12" font-weight="800" fill="#6B6152">${esc(api.t(shapeNow().name))}</text>`;
      }

      // the three keys are dealt, right value to a seeded slot, so no position is reliably right
      function dealOpts(right, key) {
        const vals = [right];
        [right + 1, Math.max(0, right - 1), right + 2, Math.max(0, right - 2)].forEach((v) => { if (vals.length < 3 && !vals.includes(v)) vals.push(v); });
        let seed = 101;
        const s2 = key + ':' + right;
        for (let i = 0; i < s2.length; i++) seed = (seed * 31 + s2.charCodeAt(i)) >>> 0;
        const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
        for (let i = vals.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t2 = vals[i]; vals[i] = vals[j]; vals[j] = t2; }
        const at = (seed >>> 3) % vals.length;
        const from = vals.indexOf(right);
        vals.splice(from, 1);
        vals.splice(at, 0, right);
        return vals;
      }

      function ask() {
        if (S.opts) return;
        const right = fitAngles(shapeNow().pts).length;
        S.right = right;
        S.opts = dealOpts(right, shapeNow().id);
        S.fbKind = '';
        S.fb = T('How many times does it fit in one full turn?', 'एक पूरे चक्कर में यह कितनी बार बैठती है?');
        draw();
      }

      function turn() {
        if (dead) return;
        S.ang = (S.ang + STEP) % FULL;
        S.tried++;
        const fits = fitAngles(shapeNow().pts);
        const here = fits.includes(S.ang);
        if (here && !S.fits.includes(S.ang)) {
          S.fits.push(S.ang);
          api.record(T('It landed back on the outline at ' + S.ang + '°', S.ang + '° पर यह रूपरेखा पर लौट आई'));
          api.emit('fit');
          S.fbKind = 'good';
          S.fb = T('It lands back on the outline at ' + S.ang + '°.', S.ang + '° पर यह रूपरेखा पर लौट आती है।');
        } else if (!S.opts) {
          S.fbKind = '';
          S.fb = null;
        }
        draw();
        if (here) ask();
      }

      function answer(i) {
        if (!S.opts) return;
        if (S.opts[i] === S.right) {
          S.fbKind = 'good';
          S.fb = T('Yes. ' + S.right + ' time' + (S.right === 1 ? '' : 's') + ' in a full turn.', 'हाँ। पूरे चक्कर में ' + S.right + ' बार।');
          draw(); api.record(T('Answered right', 'सही उत्तर दिया')); api.emit('answered:right'); api.celebrate();
        } else {
          S.bad = i; S.fbKind = 'bad';
          S.fb = T('Keep turning: count the positions where it lands on the outline.', 'घुमाते रहो: जिन जगहों पर वह रूपरेखा पर बैठती है, उन्हें गिनो।');
          draw(); api.emit('answered:wrong');
          later(() => { S.bad = -1; draw(); }, 700);
        }
      }

      function next() {
        if (!api.allowed('next')) { api.nudge(); return; }
        S.at++; S.ang = 0; S.fits = []; S.tried = 0; S.opts = null; S.fb = null; S.fbKind = ''; S.bad = -1;
        draw();
      }

      function tap(key) {
        if (dead) return;
        if (key === 'turn') {
          if (!api.allowed('turn')) { api.nudge(); return; }
          turn(); return;
        }
        if (key === 'next') { next(); return; }
        if (key.startsWith('answer:')) {
          const i = parseInt(key.slice(7), 10);
          if (!api.allowed('answer')) { api.nudge(); return; }
          answer(i);
        }
      }
      const keyOf = (ev) => { const el = ev.target && ev.target.closest ? ev.target.closest('[data-key]') : null; return el ? el.getAttribute('data-key') : null; };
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
