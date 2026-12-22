// Template: One point, one segment, one line, one ray. Two named points A and B with the ink between them, and a key
// at each end that turns that end into an arrow. The name of the shape, the count of ends and the ink drawn all come
// from the same two flags, so the words and the picture cannot disagree.
// Config: { start: 'point' | 'segment' | 'ray' | 'line' }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });
  const MODES = ['point', 'segment', 'ray', 'line'];

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (k !== 'start') e.push('unknown key: ' + k); });
    const start = c.start;
    if (MODES.indexOf(start) < 0) e.push('start must be one of ' + MODES.join(', '));
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { start, pointOnly: start === 'point', a0: start === 'line' || start === 'ray', b0: start === 'line' } };
  }

  const CSS = `.ry{display:block;height:100%;min-height:0}.ry-svg{display:block;width:100%;height:100%;max-height:100%;min-height:0;touch-action:manipulation}.ry-svg text{font-family:var(--font-body,system-ui)}.ry-k{cursor:pointer}.ry-k:focus-visible{outline:3px solid #FF7A1A;outline-offset:3px;border-radius:12px}.ry-tap{cursor:pointer}`;

  NCA_T.register({
    meta: {
      colour: '#0F766E',
      tier: 'easy',
      name: { en: 'Point, segment, line, ray', hi: 'बिंदु, रेखाखंड, रेखा, किरण' },
      about: { en: 'Two points A and B with ink between them. A key at each end turns that end into an arrow: two ends is a segment, one arrow is a ray, two arrows is a line.', hi: 'दो बिंदु A और B और उनके बीच स्याही। हर सिरे की कुंजी उस सिरे को तीर बना देती है: दो सिरे रेखाखंड, एक तीर किरण, दो तीर रेखा।' },
      subjects: 'maths 4-7 (points, segments, lines, rays)',
      config: "{ start: 'segment' }",
      targets: ['mark', 'extend:a', 'extend:b', 'again'],
      events: ['named:a', 'extended:a', 'extended:b', 'reset'],
      notes: 'The ink, the arrowheads, the count of ends and the name of the shape are all computed from the same two end flags.',
    },
    id: 'rays',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys(c) { const m = analyse(c).m; const t = m && m.pointOnly ? ['mark', 'again'] : ['mark', 'extend:a', 'extend:b', 'again']; return { targets: t, events: ['named:a', 'extended:a', 'extended:b', 'reset'] }; },
    demo: { start: 'segment' },

    mount(root, config, api) {
      const dv = (s) => String(s).replace(/[0-9]/g, (d) => '\u0966\u0967\u0968\u0969\u096a\u096b\u096c\u096d\u096e\u096f'[+d]);
      // Hindi lab text carries Devanagari numerals; numbers drawn inside the picture keep the digits a child writes.
      const t = (x) => { const s = api.t(x); return api.lang() === 'hi' ? dv(s) : s; };
      const m = analyse(config).m;
      const S = { aArrow: m.a0, bArrow: m.b0, named: false };
      let dead = false, uid = 'ry' + Math.floor(Math.random() * 1e6);
      root.innerHTML = `<div class="ry"><svg class="ry-svg" role="group" aria-label="${esc(t(T('Point, segment, line, ray', 'बिंदु, रेखाखंड, रेखा, किरण')))}"></svg></div>`;
      const svg = root.querySelector('svg');
      const stageBox = () => { const st = (root.closest && root.closest('#stage')) || root; return [st.clientWidth || 0, st.clientHeight || 0]; };
      // THE DESIGN WINDOW, in one place. The layout is authored in this box and the SVG scales uniformly into
      // whatever stage it is given, so this is the only number to change when the window is ruled.
      const WIN = { w: 370, h: 421 };
      const sceneH = () => WIN.h;

      const ends = () => (m.pointOnly ? 0 : (S.aArrow ? 0 : 1) + (S.bArrow ? 0 : 1));
      const nameNow = () => {
        if (m.pointOnly) return T('A point marks a place. It has no length and no width.', 'बिंदु एक जगह बताता है। उसकी लंबाई या चौड़ाई नहीं होती।');
        if (!S.aArrow && !S.bArrow) return T('Segment AB: it has two ends, A and B.', 'रेखाखंड AB: इसके दो सिरे हैं, A और B।');
        if (S.aArrow && !S.bArrow) return T('Ray BA: it starts at B and goes on for ever past A.', 'किरण BA: यह B से शुरू होकर A के आगे बढ़ती जाती है।');
        if (!S.aArrow && S.bArrow) return T('Ray AB: it starts at A and goes on for ever past B.', 'किरण AB: यह A से शुरू होकर B के आगे बढ़ती जाती है।');
        return T('Line AB: no ends. It goes on for ever both ways.', 'रेखा AB: कोई सिरा नहीं। यह दोनों तरफ़ बढ़ती जाती है।');
      };
      const endsLine = () => {
        if (m.pointOnly) return T('ends: none, and no length', 'सिरे: कोई नहीं, और लंबाई भी नहीं');
        const e = ends();
        return T('ends: ' + e + (e === 1 ? ' (one end, one arrow)' : e === 2 ? ' (both are ends)' : ' (both are arrows)'),
                 'सिरे: ' + e + (e === 1 ? ' (एक सिरा, एक तीर)' : e === 2 ? ' (दोनों सिरे हैं)' : ' (दोनों तीर हैं)'));
      };

      function draw() {
        if (dead) return;
        const H = sceneH(), W = WIN.w;
        const headH = 74, keyH = 48, bandH = 96;
        const midY = headH + 12 + (H - keyH - bandH - headH - 24) * 0.46;
        const ax = 108, bx = 268, edgeL = 16, edgeR = W - 16;
        const x0 = S.aArrow ? edgeL : ax, x1 = S.bArrow ? edgeR : bx;
        const ink = m.pointOnly ? '' : `<line x1="${x0}" y1="${midY}" x2="${x1}" y2="${midY}" stroke="#0F766E" stroke-width="4" stroke-linecap="round"/>`;
        const arrow = (x, dir) => `<path d="M${x} ${midY} l${dir * 13} -9 M${x} ${midY} l${dir * 13} 9" stroke="#0F766E" stroke-width="4" fill="none" stroke-linecap="round"/>`;
        const arrows = m.pointOnly ? '' : (S.aArrow ? arrow(edgeL, 1) : '') + (S.bArrow ? arrow(edgeR, -1) : '');
        const dot = (x, label, big) => `<g class="ry-tap" data-key="${label === 'A' ? 'mark' : 'mark'}" role="button" tabindex="0" aria-label="${esc(label)}">
            <circle cx="${x}" cy="${midY}" r="${big ? 9 : 7}" fill="${S.named && label === 'A' ? '#FF7A1A' : '#061233'}" stroke="#FFFFFF" stroke-width="2"/>
            <text x="${x}" y="${midY - 18}" font-size="17" font-weight="800" text-anchor="middle" fill="#061233">${esc(label)}</text></g>`;
        const pts = m.pointOnly ? dot(ax, 'A', true) : dot(ax, 'A', true) + dot(bx, 'B', false);
        const bandY = H - keyH - bandH + 2;
        let band = `<rect x="8" y="${bandY}" width="${W - 16}" height="${bandH - 12}" rx="10" fill="#EFFBF8" stroke="#BFE3DA" stroke-width="1.2"/>`;
        const nl = wrap(t(nameNow()), W - 34, 12.5).slice(0, 2);
        band += nl.map((ln, q) => `<text x="${W / 2}" y="${bandY + 26 + q * 17}" font-size="12.5" font-weight="800" text-anchor="middle" fill="#0B3A32">${esc(ln)}</text>`).join('');
        band += `<text x="${W / 2}" y="${bandY + 30 + nl.length * 17}" font-size="11.5" font-weight="700" text-anchor="middle" fill="#0F766E">${esc(t(endsLine()))}</text>`;
        const ky = H - keyH + 4;
        const keys = [];
        if (!m.pointOnly) {
          keys.push(['extend:a', T('extend A', 'A को बढ़ाओ'), S.aArrow]);
          keys.push(['extend:b', T('extend B', 'B को बढ़ाओ'), S.bArrow]);
        }
        keys.push(['again', T('again', 'फिर से'), false]);
        const kw = (W - 20 - (keys.length - 1) * 6) / keys.length;
        const keySVG = keys.map(([k, label, done], i) => {
          const x = 10 + i * (kw + 6);
          const brass = k === 'again';
          return `<g class="ry-k" data-key="${k}" role="button" tabindex="0" ${done ? 'opacity=".45"' : ''}><rect x="${x.toFixed(1)}" y="${ky}" width="${kw.toFixed(1)}" height="${keyH - 10}" rx="11" fill="${brass ? '#F2D3A6' : done ? '#DCE7E4' : '#0F766E'}" stroke="${brass ? '#8A5A2B' : '#0B3A32'}" stroke-width="1.5"/><text x="${(x + kw / 2).toFixed(1)}" y="${ky + 25}" font-size="13.5" font-weight="800" text-anchor="middle" fill="${brass ? '#3B2412' : done ? '#7C8AA0' : '#FFFFFF'}">${esc(t(label))}</text></g>`;
        }).join('');
        const head = m.pointOnly
          ? T('Tap the dot A. A point is named with a capital letter.', 'बिंदु A को दबाओ। बिंदु का नाम बड़े अक्षर से लिखा जाता है।')
          : T('Turn an end into an arrow, one end at a time.', 'एक-एक सिरे को तीर बनाओ।');
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        svg.innerHTML = `<rect x="8" y="6" width="${W - 16}" height="${headH - 6}" rx="10" fill="#FFFFFF" stroke="#BFE3DA" stroke-width="1.4"/>
          <text x="${W / 2}" y="30" font-size="13.5" font-weight="800" text-anchor="middle" fill="#0B3A32">${esc(t(head))}</text>
          <text x="${W / 2}" y="48" font-size="10.5" font-weight="700" text-anchor="middle" fill="#5C7C75">${esc(t(T('an arrow means it carries on for ever', 'तीर का मतलब है कि वह आगे बढ़ती जाती है')))}</text>
          <text x="${W / 2}" y="66" font-size="10.5" font-weight="700" text-anchor="middle" fill="#5C7C75">${esc(t(T('a plain end stops there', 'सादा सिरा वहीं रुक जाता है')))}</text>
          ${ink}${arrows}${pts}${band}${keySVG}`;
      }
      function wrap(text, maxW, fs) {
        const budget = Math.max(6, Math.floor(maxW / (fs * 0.55)));
        const words = String(text).split(/\s+/), lines = [];
        let cur = '';
        words.forEach((w) => { const nx = cur ? cur + ' ' + w : w; if (nx.length > budget && cur) { lines.push(cur); cur = w; } else cur = nx; });
        if (cur) lines.push(cur);
        return lines;
      }
      function tap(key) {
        if (dead) return;
        if (key === 'again') { S.aArrow = m.a0; S.bArrow = m.b0; S.named = false; draw(); api.emit('reset'); return; }
        if (key === 'mark') { if (!api.allowed('mark')) { api.nudge(); return; } S.named = true; draw(); api.record(T('Named the point A', 'बिंदु A का नाम रखा')); api.emit('named:a'); return; }
        if (key === 'extend:a' && !S.aArrow) { S.aArrow = true; draw(); api.record(T('Extended past A', 'A के आगे बढ़ाया')); api.emit('extended:a'); return; }
        if (key === 'extend:b' && !S.bArrow) { S.bArrow = true; draw(); api.record(T('Extended past B', 'B के आगे बढ़ाया')); api.emit('extended:b'); return; }
        api.nudge();
      }
      const keyOf = (ev) => { const el = ev.target && ev.target.closest ? ev.target.closest('[data-key]') : null; return el ? el.getAttribute('data-key') : null; };
      const onDown = (ev) => { const k = keyOf(ev); if (!k) return; ev.preventDefault(); tap(k); };
      const onKey = (ev) => { if (ev.key !== 'Enter' && ev.key !== ' ' && ev.key !== 'Spacebar') return; const k = keyOf(ev); if (!k) return; ev.preventDefault(); tap(k); };
      svg.addEventListener('pointerdown', onDown);
      svg.addEventListener('keydown', onKey);
      let ro = null, lastW = 0, lastH = 0, timer = null;
      const reflow = () => { const [w, h] = stageBox(); if (Math.abs(w - lastW) > 6 || Math.abs(h - lastH) > 6) { lastW = w; lastH = h; draw(); } };
      if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(reflow, 60); }); ro.observe(root); }
      const b0 = stageBox(); lastW = b0[0]; lastH = b0[1];
      draw();
      return { destroy() { dead = true; clearTimeout(timer); if (ro) ro.disconnect(); svg.removeEventListener('pointerdown', onDown); svg.removeEventListener('keydown', onKey); }, state() { return { aArrow: S.aArrow, bArrow: S.bArrow }; } };
    },
  });
})();
