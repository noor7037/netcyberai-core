// Template: Layers of a square. Every odd number is exactly the next L-shaped layer of a square: 1, then 3, then 5.
// Add a layer and the dots form the next square, so 1 + 3 + 5 + ... is seen to be n x n rather than told.
// Config: { size: 5 }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });
  const OLD = ['#1D4ED8', '#2563EB', '#3B82F6', '#60A5FA', '#93C5FD'];

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (k !== 'size') e.push('unknown key: ' + k); });
    const size = Number(c.size);
    if (!Number.isInteger(size) || size < 3 || size > 6) e.push('size: a whole number from 3 to 6 (the biggest square the lab builds)');
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { size } };
  }

  const CSS = `.ly{display:block;height:100%;min-height:0}.ly-svg{display:block;width:100%;height:100%;max-height:100%;min-height:0;touch-action:manipulation}.ly-svg text{font-family:var(--font-body,system-ui)}.ly-k{cursor:pointer}.ly-k:focus-visible{outline:3px solid #FF7A1A;outline-offset:3px;border-radius:12px}@media (prefers-reduced-motion: reduce){.ly-pop{animation:none}}`;

  NCA_T.register({
    meta: {
      colour: '#1D4ED8',
      tier: 'mid',
      name: { en: 'Layers of a square', hi: 'वर्ग की परतें' },
      about: { en: 'Add one L-shaped layer at a time: 1 dot, then 3, then 5. Each layer turns the square into the next bigger square, so the odd numbers add up to squares.', hi: 'एक-एक करके L आकार की परत जोड़ो: पहले 1 बिंदु, फिर 3, फिर 5। हर परत वर्ग को अगला बड़ा वर्ग बना देती है, इसलिए विषम संख्याओं का जोड़ वर्ग बनता है।' },
      subjects: 'maths 4-7 (odd numbers, square numbers, sums)',
      config: '{ size: 5 }',
      targets: ['layer', 'again'],
      events: ['added', 'complete'],
      notes: 'The dots drawn are exactly k x k after k layers and the sum line is built from the same k, so the picture and the arithmetic cannot drift.',
    },
    id: 'layers',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys() { return { targets: ['layer', 'again'], events: ['added', 'complete'] }; },
    demo: { size: 5 },

    mount(root, config, api) {
      const dv = (s) => String(s).replace(/[0-9]/g, (d) => '०१२३४५६७८९'[+d]);
      // Hindi lab text carries Devanagari numerals; numbers drawn inside the picture keep the digits a child writes.
      const t = (x) => { const s = api.t(x); return api.lang() === 'hi' ? dv(s) : s; };
      const m = analyse(config).m;
      let k = 1;
      let dead = false, uid = 'ly' + Math.floor(Math.random() * 1e6);
      root.innerHTML = `<div class="ly"><svg class="ly-svg" role="group" aria-label="${esc(t(T('Layers of a square', 'वर्ग की परतें')))}"></svg></div>`;
      const svg = root.querySelector('svg');
      const stageBox = () => { const st = (root.closest && root.closest('#stage')) || root; return [st.clientWidth || 0, st.clientHeight || 0]; };
      // THE DESIGN WINDOW, in one place. The layout is authored in this box and the SVG scales uniformly into
      // whatever stage it is given, so this is the only number to change when the window is ruled.
      const WIN = { w: 370, h: 421 };
      const sceneH = () => WIN.h;

      function draw() {
        if (dead) return;
        const H = sceneH(), W = WIN.w;
        const headH = 54, keyH = 48, bandH = 84;
        const top = headH + 10, bot = H - keyH - bandH - 6;
        const box = Math.min(W - 40, bot - top);
        const cx = W / 2, cy = top + (bot - top) / 2;
        const cell = box / m.size;
        const r = Math.max(3.5, cell * 0.34);
        const ox = cx - (m.size * cell) / 2, oy = cy - (m.size * cell) / 2;
        let dots = '';
        // the empty slots of the biggest square, so the board is never a blank page
        for (let row = 0; row < m.size; row++) for (let col = 0; col < m.size; col++) {
          const x = ox + col * cell + cell / 2, y = oy + row * cell + cell / 2;
          dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * 0.5).toFixed(2)}" fill="#E7ECF5" stroke="#CBD5E1" stroke-width="1"/>`;
        }
        for (let row = 0; row < k; row++) for (let col = 0; col < k; col++) {
          const newest = row === k - 1 || col === k - 1;
          const x = ox + col * cell + cell / 2, y = oy + row * cell + cell / 2;
          const fill = newest ? '#FF7A1A' : OLD[Math.min(OLD.length - 1, Math.max(row, col))];
          dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(newest ? r * 1.12 : r).toFixed(2)}" fill="${fill}" stroke="${newest ? '#B4490A' : '#1E3A8A'}" stroke-width="1.2"/>`;
        }
        const sq = `<rect x="${(ox + cell * 0.08).toFixed(1)}" y="${(oy + cell * 0.08).toFixed(1)}" width="${(k * cell - cell * 0.16).toFixed(1)}" height="${(k * cell - cell * 0.16).toFixed(1)}" rx="${(cell * 0.18).toFixed(1)}" fill="none" stroke="#94A3B8" stroke-width="1.4" stroke-dasharray="5 4"/>`;
        const odds = Array.from({ length: k }, (_, i) => 2 * i + 1);
        const sum = odds.reduce((a, b) => a + b, 0);
        const sumLine = k === 1 ? '1' : odds.join(' + ') + ' = ' + sum;
        const sqLine = sum + ' = ' + k + ' × ' + k;
        const nextOdd = 2 * k + 1;
        const bandY = H - keyH - bandH + 2;
        let band = `<rect x="8" y="${bandY}" width="${W - 16}" height="${bandH - 12}" rx="10" fill="#EFF6FF" stroke="#BFDBFE" stroke-width="1.2"/>`;
        band += `<text x="${W / 2}" y="${bandY + 19}" font-size="9" font-weight="800" text-anchor="middle" fill="#1D4ED8">${esc(t(T('THE ODD NUMBERS ADDED SO FAR', 'अब तक जोड़ी विषम संख्याएँ')))}</text>`;
        band += `<text x="${W / 2}" y="${bandY + 39}" font-size="14" font-weight="800" text-anchor="middle" fill="#1C1B1A">${esc(sumLine)}</text>`;
        band += `<text x="${W / 2}" y="${bandY + 56}" font-size="12" font-weight="700" text-anchor="middle" fill="#1D4ED8">${esc(sqLine)}</text>`;
        const head = k < m.size
          ? T('Add the next layer: ' + nextOdd + ' dots.', 'अगली परत जोड़ो: ' + nextOdd + ' बिंदु।')
          : T('The square is full: ' + k + ' × ' + k + ' dots.', 'वर्ग भर गया: ' + k + ' × ' + k + ' बिंदु।');
        const headSVG = `<text x="${W / 2}" y="28" font-size="13.5" font-weight="800" text-anchor="middle" fill="#1E3A8A">${esc(t(head))}</text>
          <text x="${W / 2}" y="45" font-size="10.5" font-weight="700" text-anchor="middle" fill="#64748B">${esc(t(T('orange dots are the layer just added', 'नारंगी बिंदु अभी जोड़ी गई परत है')))}</text>`;
        const ky = H - keyH + 4;
        const kw = (W - 30) / 2;
        const done = k >= m.size;
        band += `<g class="ly-k" data-key="layer" role="button" tabindex="0"><rect x="10" y="${ky}" width="${kw}" height="${keyH - 10}" rx="11" fill="${done ? '#E2E8F0' : '#1D4ED8'}" stroke="#0B2E7A" stroke-width="1.5"/><text x="${10 + kw / 2}" y="${ky + 25}" font-size="14" font-weight="800" text-anchor="middle" fill="${done ? '#7C8AA0' : '#FFFFFF'}">${esc(t(T('add a layer', 'परत जोड़ो')))}</text></g>
          <g class="ly-k" data-key="again" role="button" tabindex="0"><rect x="${W - kw - 10}" y="${ky}" width="${kw}" height="${keyH - 10}" rx="11" fill="#F2D3A6" stroke="#8A5A2B" stroke-width="1.5"/><text x="${W - kw / 2 - 10}" y="${ky + 25}" font-size="14" font-weight="800" text-anchor="middle" fill="#3B2412">${esc(t(T('again', 'फिर से')))}</text></g>`;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        svg.innerHTML = `<defs><linearGradient id="${uid}-hd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#F3F7FF"/></linearGradient></defs>
          <rect x="8" y="6" width="${W - 16}" height="${headH - 6}" rx="10" fill="url(#${uid}-hd)" stroke="#CBD8F0" stroke-width="1.4"/>
          ${headSVG}${sq}${dots}${band}`;
      }
      function tap(key) {
        if (dead) return;
        if (key === 'again') { k = 1; draw(); return; }
        if (key !== 'layer') return;
        if (k >= m.size) { api.nudge(); return; }
        k++;
        api.record(T('Added the layer of ', 'परत जोड़ी ') + (2 * k - 1));
        api.emit('added');
        if (k >= m.size) { api.emit('complete'); api.celebrate(); }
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
      return { destroy() { dead = true; clearTimeout(timer); if (ro) ro.disconnect(); svg.removeEventListener('pointerdown', onDown); svg.removeEventListener('keydown', onKey); }, state() { return { k }; } };
    },
  });
})();
