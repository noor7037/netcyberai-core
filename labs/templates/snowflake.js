// Template: Snowflake steps. The Koch snowflake is built by one rule: cut every edge in three and put a bump on the
// middle third. The real curve is drawn at each stage, and what it does to the numbers is counted from it: 4 edges for
// every 1, so 3, 12, 48, 192 edges, and each edge a third as long, so the perimeter keeps growing.
// Config: { stages: 4 }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (k !== 'stages') e.push('unknown key: ' + k); });
    const stages = Number(c.stages);
    if (!Number.isInteger(stages) || stages < 1 || stages > 4) e.push('stages: a whole number from 1 to 4 (how far the curve is built)');
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { stages } };
  }
  // The curve at stage n: the triangle's three edges, each replaced by four, n times over.
  function curve(n) {
    let pts = [[0, 0], [1, 0], [0.5, Math.sqrt(3) / 2]];
    for (let s = 0; s < n; s++) {
      const out = [];
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        const dx = (q[0] - p[0]) / 3, dy = (q[1] - p[1]) / 3;
        const a = [p[0] + dx, p[1] + dy];
        const b = [a[0] + dx * 0.5 + dy * Math.sqrt(3) / 2, a[1] - dx * Math.sqrt(3) / 2 + dy * 0.5];
        const cc = [p[0] + 2 * dx, p[1] + 2 * dy];
        out.push(p, a, b, cc);
      }
      pts = out;
    }
    return pts;
  }

  const CSS = `.sf{display:block;height:100%;min-height:0}.sf-svg{display:block;width:100%;height:100%;max-height:100%;min-height:0;touch-action:manipulation}.sf-svg text{font-family:var(--font-body,system-ui)}.sf-k{cursor:pointer}.sf-k:focus-visible{outline:3px solid #FF7A1A;outline-offset:3px;border-radius:12px}`;

  NCA_T.register({
    meta: {
      colour: '#0E7490',
      tier: 'stretch',
      name: { en: 'Snowflake steps', hi: 'हिमकण के चरण' },
      about: { en: 'Build the Koch snowflake one rule at a time: every edge is cut in three and the middle third becomes a bump. Count the edges at each step and watch a shape pattern make a number pattern.', hi: 'कॉख हिमकण को एक-एक नियम से बनाओ: हर किनारे को तीन हिस्सों में काटो और बीच वाले हिस्से पर उभार बनाओ। हर चरण पर किनारे गिनो और देखो कैसे आकृति का पैटर्न संख्याओं का पैटर्न बनाता है।' },
      subjects: 'maths 5-8 (shape patterns, sequences, fractals)',
      config: '{ stages: 4 }',
      targets: ['next', 'again'],
      events: ['grown', 'complete'],
      notes: 'The curve is generated from the rule, and the edge count and perimeter are computed from the stage number, never typed.',
    },
    id: 'snowflake',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys() { return { targets: ['next', 'again'], events: ['grown', 'complete'] }; },
    demo: { stages: 4 },

    mount(root, config, api) {
      const dv = (s) => String(s).replace(/[0-9]/g, (d) => '०१२३४५६७८९'[+d]);
      // Hindi lab text carries Devanagari numerals; numbers drawn inside the picture keep the digits a child writes.
      const t = (x) => { const s = api.t(x); return api.lang() === 'hi' ? dv(s) : s; };
      const m = analyse(config).m;
      let n = 0;
      let dead = false, uid = 'sf' + Math.floor(Math.random() * 1e6);
      const cache = {};
      const ptsAt = (d) => (cache[d] || (cache[d] = curve(d)));
      root.innerHTML = `<div class="sf"><svg class="sf-svg" role="group" aria-label="${esc(t(T('Snowflake steps', 'हिमकण के चरण')))}"></svg></div>`;
      const svg = root.querySelector('svg');
      const stageBox = () => { const st = (root.closest && root.closest('#stage')) || root; return [st.clientWidth || 0, st.clientHeight || 0]; };
      // THE DESIGN WINDOW, in one place. The layout is authored in this box and the SVG scales uniformly into
      // whatever stage it is given, so this is the only number to change when the window is ruled.
      const WIN = { w: 370, h: 421 };
      const sceneH = () => WIN.h;
      const edges = (d) => 3 * Math.pow(4, d);
      const perim = (d) => 3 * Math.pow(4 / 3, d);
      const num = (v) => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(2));

      function draw() {
        if (dead) return;
        const H = sceneH(), W = WIN.w;
        const headH = 52, keyH = 48, bandH = 92;
        const top = headH + 6, bot = H - keyH - bandH - 6;
        const box = Math.min(W - 30, bot - top);
        // the curve is built with y upwards; the page's y runs down, so every point is turned over once here
        const pts = ptsAt(n).map((p) => [p[0], -p[1]]);
        const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
        const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
        const sc = box / Math.max(maxX - minX, maxY - minY);
        const cx = W / 2, cy = top + (bot - top) / 2;
        const ox = cx - ((minX + maxX) / 2) * sc, oy = cy - ((minY + maxY) / 2) * sc;
        let d = '';
        pts.forEach((p, i) => { d += (i ? 'L' : 'M') + (ox + p[0] * sc).toFixed(2) + ' ' + (oy + p[1] * sc).toFixed(2); });
        d += 'Z';
        const stroke = Math.max(1.1, 3.2 - n * 0.5);
        const curveSVG = `<path d="${d}" fill="url(#${uid}-fill)" stroke="#0B5C86" stroke-width="${stroke.toFixed(2)}" stroke-linejoin="round"/>`;
        const e = edges(n), p = perim(n);
        const bandY = H - keyH - bandH + 2;
        let band = `<rect x="8" y="${bandY}" width="${W - 16}" height="${bandH - 14}" rx="10" fill="#EAF7FD" stroke="#A9DCF2" stroke-width="1.2"/>`;
        band += `<text x="${W / 2}" y="${bandY + 18}" font-size="9" font-weight="800" text-anchor="middle" fill="#0B5C86">${esc(t(T('WHAT THE CURVE IS DOING', 'वक्र क्या कर रहा है')))}</text>`;
        band += `<text x="${W / 2}" y="${bandY + 38}" font-size="13" font-weight="800" text-anchor="middle" fill="#0B3A57">${esc(t(T('edges: ' + e + '   perimeter: ' + num(p), 'किनारे: ' + e + '   परिमाप: ' + num(p))))}</text>`;
        band += `<text x="${W / 2}" y="${bandY + 55}" font-size="11" font-weight="700" text-anchor="middle" fill="#0B5C86">${esc(t(T('every edge becomes 4, each 1/3 as long', 'हर किनारा 4 बनता है, हर एक 1/3 लंबा')))}</text>`;
        band += `<text x="${W / 2}" y="${bandY + 71}" font-size="10.5" font-weight="600" text-anchor="middle" fill="#4B6A7C">${esc(t(T('the curve always fits the same box', 'वक्र हमेशा उसी डिब्बे में फ़िट रहता है')))}</text>`;
        const head = n === 0 ? T('Stage 0: a plain triangle, 3 edges.', 'चरण 0: सादा त्रिभुज, 3 किनारे।')
          : T('Stage ' + n + ': every edge has become 4.', 'चरण ' + n + ': हर किनारा 4 बन गया।');
        const done = n >= m.stages;
        const ky = H - keyH + 4;
        const kw = (W - 30) / 2;
        band += `<g class="sf-k" data-key="next" role="button" tabindex="0"><rect x="10" y="${ky}" width="${kw}" height="${keyH - 10}" rx="11" fill="${done ? '#E2E8F0' : '#0E7490'}" stroke="#0B3A57" stroke-width="1.5"/><text x="${10 + kw / 2}" y="${ky + 25}" font-size="14" font-weight="800" text-anchor="middle" fill="${done ? '#7C8AA0' : '#FFFFFF'}">${esc(t(T('next stage', 'अगला चरण')))}</text></g>
          <g class="sf-k" data-key="again" role="button" tabindex="0"><rect x="${W - kw - 10}" y="${ky}" width="${kw}" height="${keyH - 10}" rx="11" fill="#F2D3A6" stroke="#8A5A2B" stroke-width="1.5"/><text x="${W - kw / 2 - 10}" y="${ky + 25}" font-size="14" font-weight="800" text-anchor="middle" fill="#3B2412">${esc(t(T('again', 'फिर से')))}</text></g>`;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        svg.innerHTML = `<defs><linearGradient id="${uid}-fill" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#E8F7FF"/><stop offset="1" stop-color="#BFE7F8"/></linearGradient></defs>
          <rect x="8" y="6" width="${W - 16}" height="${headH - 6}" rx="10" fill="#FFFFFF" stroke="#A9DCF2" stroke-width="1.4"/>
          <text x="${W / 2}" y="26" font-size="13.5" font-weight="800" text-anchor="middle" fill="#0B3A57">${esc(t(head))}</text>
          <text x="${W / 2}" y="42" font-size="10.5" font-weight="700" text-anchor="middle" fill="#4B6A7C">${esc(t(T('stage 0 starts with 3 edges of 1 unit', 'चरण 0 में 1 इकाई के 3 किनारे होते हैं')))}</text>
          ${curveSVG}${band}`;
      }
      function tap(key) {
        if (dead) return;
        if (key === 'again') { n = 0; draw(); return; }
        if (key !== 'next') return;
        if (n >= m.stages) { api.nudge(); return; }
        n++;
        api.record(T('Stage ', 'चरण ') + n + ': ' + edges(n) + ' edges');
        api.emit('grown');
        if (n >= m.stages) { api.emit('complete'); api.celebrate(); }
        draw();
      }
      const keyOf = (ev) => { const el = ev.target && ev.target.closest ? ev.target.closest('[data-key]') : null; return el ? el.getAttribute('data-key') : null; };
      const onDown = (ev) => { const kk = keyOf(ev); if (!kk) return; ev.preventDefault(); tap(kk); };
      const onKey = (ev) => { if (ev.key !== 'Enter' && ev.key !== ' ' && ev.key !== 'Spacebar') return; const kk = keyOf(ev); if (!kk) return; ev.preventDefault(); tap(kk); };
      svg.addEventListener('pointerdown', onDown);
      svg.addEventListener('keydown', onKey);
      let ro = null, lastW = 0, lastH = 0, timer = null;
      const reflow = () => { const [w, h] = stageBox(); if (Math.abs(w - lastW) > 6 || Math.abs(h - lastH) > 6) { lastW = w; lastH = h; draw(); } };
      if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(reflow, 60); }); ro.observe(root); }
      const b0 = stageBox(); lastW = b0[0]; lastH = b0[1];
      draw();
      return { destroy() { dead = true; clearTimeout(timer); if (ro) ro.disconnect(); svg.removeEventListener('pointerdown', onDown); svg.removeEventListener('keydown', onKey); }, state() { return { n }; } };
    },
  });
})();
