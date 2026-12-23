// Template: Fold and turn. A figure on a board with dashed fold lines through it. Tap a dashed line and the figure
// folds along it: if the two halves land on each other the fold is a line of symmetry and the line locks in gold.
// Then the child answers how many lines the figure has. Every line is decided by geometry (the vertices are reflected
// and compared), never by a label, so a shape that only looks symmetric is not accepted.
// Config: { mode: 'symmetry', task: 'lines' } - the other symmetry tasks and the other studio modes are not built yet.
(function () {
  const { esc } = window.NCA_LIB;
  const SHAPES = [
    { id: 'square', name: { en: 'Square', hi: 'वर्ग' }, pts: [[0, 0], [1, 0], [1, 1], [0, 1]] },
    { id: 'rect', name: { en: 'Rectangle', hi: 'आयत' }, pts: [[0, 0], [1.5, 0], [1.5, 0.85], [0, 0.85]] },
    { id: 'rhombus', name: { en: 'Rhombus', hi: 'समचतुर्भुज' }, pts: [[0.8, 0], [1.6, 0.6], [0.8, 1.2], [0, 0.6]] },
    { id: 'kite', name: { en: 'Kite', hi: 'पतंग' }, pts: [[0.8, 0], [1.5, 0.75], [0.8, 1.55], [0.1, 0.75]] },
    { id: 'trap', name: { en: 'Isosceles trapezium', hi: 'समद्विबाहु समलंब' }, pts: [[0.25, 0], [1.35, 0], [1.6, 0.8], [0, 0.8]] },
    { id: 'para', name: { en: 'Parallelogram', hi: 'समांतर चतुर्भुज' }, pts: [[0.35, 0], [1.55, 0], [1.25, 0.8], [0.05, 0.8]] },
  ];
  const ANGLES = [0, 90, 45, 135]; // vertical, horizontal, and the two diagonals of the bounding box
  const near = (a, b) => Math.abs(a - b) < 0.02;
  function centroid(P) { const n = P.length; return [P.reduce((s, p) => s + p[0], 0) / n, P.reduce((s, p) => s + p[1], 0) / n]; }
  function reflect(P, c, ang) {
    const t = (ang * Math.PI) / 180, dx = Math.cos(2 * t), dy = Math.sin(2 * t);
    return P.map((p) => { const x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * dx + y * dy, c[1] + x * dy - y * dx]; });
  }
  function sameSet(A, B) {
    if (A.length !== B.length) return false;
    const used = new Array(B.length).fill(false);
    return A.every((a) => { const i = B.findIndex((b, k) => !used[k] && near(a[0], b[0]) && near(a[1], b[1])); if (i < 0) return false; used[i] = true; return true; });
  }
  function linesOf(shape) {
    const c = centroid(shape.pts);
    return ANGLES.filter((ang) => sameSet(shape.pts, reflect(shape.pts, c, ang)));
  }

  // distance from c along direction ang to the polygon boundary (convex shapes)
  function rayLen(P, c, ang) {
    const rad = (ang * Math.PI) / 180, dx = Math.cos(rad), dy = Math.sin(rad);
    let best = Infinity;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length];
      const ex = b[0] - a[0], ey = b[1] - a[1];
      const det = -dx * ey + ex * dy;
      if (Math.abs(det) < 1e-9) continue;
      const wx = a[0] - c[0], wy = a[1] - c[1];
      const tt = (-wx * ey + ex * wy) / det;
      const uu = (dx * wy - dy * wx) / det;
      if (tt > 1 && uu >= -1e-6 && uu <= 1 + 1e-6 && tt < best) best = tt;
    }
    return Number.isFinite(best) ? best : 40;
  }

  const CSS = `
.fd { display: block; height: 100%; min-height: 0; }
.fd-svg { display: block; width: 100%; height: 100%; max-height: 100%; min-height: 0; touch-action: manipulation; }
.fd-svg text { font-family: var(--font-body, system-ui); }
.fd-tile { cursor: pointer; }
.fd-tile:focus-visible, .fd-hit:focus-visible { outline: 3px solid #FF7A1A; outline-offset: 3px; border-radius: 10px; }
.fd-pop { animation: fd-pop .45s ease; }
@keyframes fd-pop { 0% { transform: scale(.94); } 60% { transform: scale(1.04); } 100% { transform: scale(1); } }
@media (prefers-reduced-motion: reduce) { .fd-pop { animation: none; } }
`;

  NCA_T.register({
    meta: {"colour": "#14B8A6", "tier": "mid", "name": {"en": "Fold and turn", "hi": "मोड़ो और घुमाओ"}, "about": {"en": "Tap a dashed fold line and watch the figure fold. If the halves land on each other, the line is a line of symmetry; then say how many the figure has.", "hi": "बिंदुदार मोड़ रेखा छुओ और आकृति को मुड़ते देखो। अगर दोनों आधे एक-दूसरे पर आ जाएँ तो वह सममिति रेखा है; फिर बताओ आकृति में ऐसी कितनी रेखाएँ हैं।"}, "subjects": "maths 3–8 (lines of symmetry)", "config": "{ mode: 'symmetry', task: 'lines' }", "targets": ["mirror", "answer", "next"], "events": ["symmetric", "answered:right", "answered:wrong"], "notes": "Every line of symmetry is decided by reflecting the vertices and comparing them, so a figure that only looks symmetric is refused."},
    id: 'fold',
    css: CSS,

    validate(c) {
      const e = [];
      if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object { mode, task }'];
      Object.keys(c).forEach((k) => { if (!['mode', 'task'].includes(k)) e.push('unknown key: ' + k); });
      if (c.mode !== 'symmetry') e.push("mode: only 'symmetry' is built so far");
      if (c.task !== 'lines') e.push("task: only 'lines' is built so far");
      return e;
    },

    keys(c) {
      return { targets: ['mirror', 'answer', 'next'], events: ['symmetric', 'answered:right', 'answered:wrong'] };
    },

    demo: { mode: 'symmetry', task: 'lines' },

    mount(root, config, api) {
      const t = (x) => api.t(x);
      const T = (en, hi) => t({ en, hi });
      const S = { at: 0, found: [], tried: 0, said: false, fb: null, fbKind: '', opts: null, bad: -1, folding: null };
      let H = 430, geo = null, dead = false;
      const timers = [];
      const later = (fn, ms) => { const id = setTimeout(() => { if (!dead) fn(); }, ms); timers.push(id); return id; };
      root.innerHTML = `<div class="fd"><svg class="fd-svg" role="group" aria-label="${esc(T('Lines of symmetry', 'सममिति रेखाएँ'))}"></svg></div>`;
      const svg = root.querySelector('svg');
      function stageBox() { const st = (root.closest && root.closest('#stage')) || root; return [st.clientWidth || 0, st.clientHeight || 0]; }
      function sceneH() { const [w, h] = stageBox(); if (w > 40 && h > 40) return Math.max(360, Math.min(700, Math.round((370 * h) / w))); return 430; }
      const wrap = (text, maxW, fs) => { const b = Math.max(6, Math.floor(maxW / (fs * 0.56))); const out = []; let cur = ''; String(text).split(/\s+/).forEach((w) => { const nx = cur ? cur + ' ' + w : w; if (nx.length > b && cur) { out.push(cur); cur = w; } else cur = nx; }); if (cur) out.push(cur); return out; };
      const defs = (u) => `<defs>
        <linearGradient id="${u}-wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2D3A6"/><stop offset=".6" stop-color="#D8A468"/><stop offset="1" stop-color="#B8814A"/></linearGradient>
        <linearGradient id="${u}-br" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7DFA0"/><stop offset=".55" stop-color="#D9A441"/><stop offset="1" stop-color="#A9761F"/></linearGradient>
        <filter id="${u}-sh" x="-30%" y="-30%" width="170%" height="180%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#0F172A" flood-opacity=".22"/></filter>
      </defs>`;

      function shapeNow() { return SHAPES[S.at % SHAPES.length]; }
      function plan() {
        const sh = shapeNow();
        const xs = sh.pts.map((p) => p[0]), ys = sh.pts.map((p) => p[1]);
        const minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs), minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
        const bw = maxX - minX, bh = maxY - minY;
        const box = geo.board;
        const k = Math.min((box.w - 24) / bw, (box.h - 24) / bh);
        const ox = box.x + (box.w - bw * k) / 2 - minX * k;
        const oy = box.y + (box.h - bh * k) / 2 - minY * k;
        return { sh, k, ox, oy, P: sh.pts.map((p) => [ox + p[0] * k, oy + p[1] * k]), c: centroid(sh.pts), lines: linesOf(sh) };
      }
      function draw() {
        if (dead) return;
        H = sceneH();
        const W = 370, plateTop = 4, plateH = 54, keyH = 46, optH = 62;
        const optBand = S.opts ? optH : 0;
        // size the board to the figure so no band is left empty, then centre the whole stack
        const sh0 = shapeNow();
        const xs0 = sh0.pts.map((q) => q[0]), ys0 = sh0.pts.map((q) => q[1]);
        const bw0 = Math.max.apply(null, xs0) - Math.min.apply(null, xs0);
        const bh0 = Math.max.apply(null, ys0) - Math.min.apply(null, ys0);
        const availH = H - plateTop - plateH - 8 - keyH - optBand - 26;
        const k0 = Math.min((W - 20 - 24) / bw0, (availH - 24) / bh0);
        const rh = bh0 * k0;
        const stackH = plateH + 8 + rh + 24 + (optBand ? optBand + 12 : 0) + keyH + 12;
        const yOff = Math.max(0, Math.round((H - stackH) / 2));
        const pTop = plateTop + yOff, bTop = pTop + plateH + 8, bH = rh + 24;
        geo = { W, H, plateTop: pTop, plateH, board: { x: 10, y: bTop, w: W - 20, h: bH }, optTop: bTop + bH + 12, keyTop: bTop + bH + (optBand ? optBand + 12 : 0) };
        const u = 'fd' + (draw.uid || (draw.uid = Math.floor(Math.random() * 1e6)));
        const pl = plan();
        const pts = pl.P.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
        const cx = pl.ox + pl.c[0] * pl.k, cy = pl.oy + pl.c[1] * pl.k;
        const bw = (Math.max.apply(null, pl.sh.pts.map((q) => q[0])) - Math.min.apply(null, pl.sh.pts.map((q) => q[0]))) * pl.k;
        const bh = (Math.max.apply(null, pl.sh.pts.map((q) => q[1])) - Math.min.apply(null, pl.sh.pts.map((q) => q[1]))) * pl.k;
        let folds = '';
        ANGLES.forEach((ang, i) => {
          const found = S.found.includes(ang);
          const rad = (ang * Math.PI) / 180, ux = Math.cos(rad), uy = Math.sin(rad);
          // each direction is clipped to its own edge, so an asymmetric figure gets a line that ends on both sides
          const Rf = rayLen(pl.P, [cx, cy], ang);
          const Rb = rayLen(pl.P, [cx, cy], ang + 180);
          const x1 = cx - ux * Rb, y1 = cy - uy * Rb, x2 = cx + ux * Rf, y2 = cy + uy * Rf;
          const hf = Math.max(10, Rf - 11), hb = Math.max(10, Rb - 11);
          const dot = (hx, hy) => `<circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="8.5" fill="${found ? '#D9A441' : '#FFFDF7'}" stroke="${found ? '#7A5A12' : '#8C8474'}" stroke-width="1.8"/>`;
          folds += `<g class="fd-tile" data-key="mirror" role="button" tabindex="0" aria-label="${esc(T('Fold line', 'मोड़ रेखा'))} ${i + 1}">
            <line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${found ? '#B8860B' : '#8C8474'}" stroke-width="${found ? 3.4 : 2}" stroke-dasharray="${found ? '' : '6 5'}"/>
            ${dot(cx + ux * hf, cy + uy * hf)}${dot(cx - ux * hb, cy - uy * hb)}
          </g>`;
        });
        const opts = S.opts || [];
        let optSVG = '';
        opts.forEach((v, i) => {
          const w = (W - 32) / Math.max(1, opts.length) - 8;
          const x = 12 + i * (w + 8);
          optSVG += `<g class="fd-tile" data-key="answer:${i}" role="button" tabindex="0" filter="url(#${u}-sh)">
            <rect x="${x}" y="${geo.optTop}" width="${w}" height="52" rx="9" fill="url(#${u}-wd)" stroke="${S.bad === i ? '#B3261E' : '#8A5A2B'}" stroke-width="1.8"/>
            <text x="${x + w / 2}" y="${geo.optTop + 33}" font-size="18" font-weight="800" text-anchor="middle" fill="#3B2412">${esc(String(v))}</text>
          </g>`;
        });
        const head = S.fb ? S.fb : T('Tap a dashed line to fold the figure.', 'आकृति मोड़ने के लिए बिंदुदार रेखा छुओ।');
        const sub = S.tried
          ? T('folds that worked: ' + S.found.length, 'काम आए मोड़: ' + S.found.length)
          : T('no fold tried yet', 'अभी कोई मोड़ नहीं');
        const edge = S.fbKind === 'good' ? '#0F766E' : S.fbKind === 'bad' ? '#B3261E' : '#7A5A12';
        const face = S.fbKind === 'good' ? '#0F766E' : S.fbKind === 'bad' ? '#B3261E' : '#3A2A05';
        const hl = wrap(head, W - 34, 13);
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        svg.innerHTML = `${defs(u)}
          <rect x="6" y="${plateTop}" width="${W - 12}" height="${plateH}" rx="10" fill="#FFF9EA" stroke="${edge}" stroke-width="1.8"/>
          ${hl.slice(0, 2).map((ln, q) => `<text x="${W / 2}" y="${plateTop + (hl.length > 1 ? 19 : 24) + q * 15}" font-size="13.5" font-weight="800" text-anchor="middle" fill="${face}">${esc(ln)}</text>`).join('')}
          <text x="${W / 2}" y="${plateTop + (hl.length > 1 ? 47 : 41)}" font-size="11" font-weight="700" text-anchor="middle" fill="#6B6152">${esc(sub)}</text>
          <polygon points="${pts}" fill="#E7F3F1" stroke="#0F766E" stroke-width="2.4" stroke-linejoin="round"/>
          ${S.folding != null ? `<polygon points="${reflect(pl.P, [cx, cy], S.folding).map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}" fill="#D9A441" fill-opacity=".35" stroke="#B8860B" stroke-width="2" stroke-linejoin="round"/>` : ''}
          ${folds}
          ${optSVG}
          <g class="fd-hit" data-key="next" role="button" tabindex="0"><rect x="${W - 112}" y="${geo.keyTop + 4}" width="100" height="34" rx="8" fill="url(#${u}-br)" stroke="#7A5A12" stroke-width="1.6"/><text x="${W - 62}" y="${geo.keyTop + 27}" font-size="13" font-weight="800" text-anchor="middle" fill="#3A2A05">${esc(T('next', 'आगे'))}</text></g>
          <text x="14" y="${geo.keyTop + 26}" font-size="12" font-weight="800" fill="#6B6152">${esc(api.t(shapeNow().name))}</text>`;
      }

      function foldLine(ang) {
        const pl = plan();
        S.tried++;
        const truth = pl.lines.includes(ang);
        if (truth) {
          if (!S.found.includes(ang)) S.found.push(ang);
          S.folding = ang;
          // once the question is up, the question stays up: the sub-line counts the folds that worked
          if (!S.opts) { S.fbKind = 'good'; S.fb = T('The halves land on each other. That is a line of symmetry.', 'दोनों आधे एक-दूसरे पर आ जाते हैं। यह सममिति रेखा है।'); }
          draw();
          api.record(T('Found a line of symmetry', 'एक सममिति रेखा मिली'));
          api.emit('symmetric');
          later(() => { S.folding = null; draw(); }, 900);
          ask();
        } else {
          S.fbKind = 'bad'; S.fb = T('Not this one: the halves do not match.', 'यह नहीं: दोनों आधे मेल नहीं खाते।');
          draw();
          api.record(T('That line is not a line of symmetry', 'वह सममिति रेखा नहीं है'));
          later(() => { if (S.fbKind === 'bad') { S.fb = null; S.fbKind = ''; draw(); } }, 1400);
        }
      }
      // the three keys are dealt, not built in order: the right value goes to a slot taken from a hash of the figure,
      // so no position is reliably right and a child cannot learn "tap the left one"
      function dealOpts(right) {
        const vals = [right];
        [right + 1, Math.max(0, right - 1), right + 2, Math.max(0, right - 2)].forEach((v) => { if (vals.length < 3 && !vals.includes(v)) vals.push(v); });
        let seed = 101;
        const key = shapeNow().id + ':' + right;
        for (let i = 0; i < key.length; i++) seed = (seed * 31 + key.charCodeAt(i)) >>> 0;
        const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
        for (let i = vals.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t2 = vals[i]; vals[i] = vals[j]; vals[j] = t2; }
        const at = (seed >>> 3) % vals.length;
        const from = vals.indexOf(right);
        vals.splice(from, 1);
        vals.splice(at, 0, right);
        return vals;
      }
      function ask() {
        const pl = plan();
        if (S.opts) return;
        const right = pl.lines.length;
        const set = dealOpts(right);
        S.opts = set;
        S.right = right;
        S.fbKind = ''; S.fb = T('How many lines of symmetry does it have?', 'इसमें सममिति की कितनी रेखाएँ हैं?');
        draw();
      }
      function answer(i) {
        if (!S.opts) return;
        if (S.opts[i] === S.right) {
          S.fbKind = 'good'; S.fb = T('Yes. ' + S.right + ' line' + (S.right === 1 ? '' : 's') + '.', 'हाँ। ' + S.right + ' रेखाएँ।');
          draw(); api.record(T('Answered right', 'सही उत्तर दिया')); api.emit('answered:right'); api.celebrate();
        } else {
          S.bad = i; S.fbKind = 'bad'; S.fb = T('Count the folds that worked.', 'जो मोड़ काम कर गए, उन्हें गिनो।');
          draw(); api.emit('answered:wrong');
          later(() => { S.bad = -1; draw(); }, 600);
        }
      }
      function next() {
        if (!api.allowed('next')) { api.nudge(); return; }
        S.at++; S.found = []; S.tried = 0; S.opts = null; S.fb = null; S.fbKind = ''; S.bad = -1; S.folding = null;
        draw();
      }
      function tap(key) {
        if (dead) return;
        if (key === 'next') { next(); return; }
        if (key === 'mirror') {
          if (!api.allowed('mirror')) { api.nudge(); return; }
          const un = ANGLES.filter((a) => !S.found.includes(a));
          foldLine(un[0]);
          return;
        }
        if (key.startsWith('answer:')) {
          const i = parseInt(key.slice(7), 10);
          if (!api.allowed('answer')) { api.nudge(); return; }
          answer(i);
        }
      }
      const keyOf = (ev) => { const el = ev.target && ev.target.closest ? ev.target.closest('[data-key]') : null; return el ? el.getAttribute('data-key') : null; };
      const onDown = (ev) => {
        const el = ev.target && ev.target.closest ? ev.target.closest('[data-key="mirror"]') : null;
        if (el && !S.opts) {
          // which fold line was tapped: nearest to the click
          const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
          const x = ((ev.clientX - r.left) / r.width) * vb.width, y = ((ev.clientY - r.top) / r.height) * vb.height;
          const pl = plan(), cx = pl.ox + pl.c[0] * pl.k, cy = pl.oy + pl.c[1] * pl.k;
          const ang = (Math.atan2(y - cy, x - cx) * 180) / Math.PI;
          let best = ANGLES[0], bd = 999;
          ANGLES.forEach((a) => { const d = Math.abs(((ang - a + 720) % 180)); const dd = Math.min(d, 180 - d); if (dd < bd) { bd = dd; best = a; } });
          ev.preventDefault();
          if (!api.allowed('mirror')) { api.nudge(); return; }
          foldLine(best);
          return;
        }
        const k = keyOf(ev);
        if (!k) return;
        ev.preventDefault();
        tap(k);
      };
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
