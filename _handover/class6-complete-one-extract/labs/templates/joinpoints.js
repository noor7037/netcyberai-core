// Template: Join the points. Put n points on a circle and join every pair. The number of lines is 1 + 2 + ... + (n-1),
// a triangular number, so a shape you can draw and a number sequence you can count are the same thing.
// Config: { points: 6 }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (k !== 'points') e.push('unknown key: ' + k); });
    const points = Number(c.points);
    if (!Number.isInteger(points) || points < 4 || points > 7) e.push('points: a whole number from 4 to 7 (the most points the circle holds)');
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { points } };
  }

  const CSS = `.jp{display:block;height:100%;min-height:0}.jp-svg{display:block;width:100%;height:100%;max-height:100%;min-height:0;touch-action:manipulation}.jp-svg text{font-family:var(--font-body,system-ui)}.jp-k{cursor:pointer}.jp-k:focus-visible{outline:3px solid #FF7A1A;outline-offset:3px;border-radius:12px}`;

  NCA_T.register({
    meta: {
      colour: '#6D28D9',
      tier: 'mid',
      name: { en: 'Join the points', hi: 'बिंदुओं को जोड़ो' },
      about: { en: 'Put points on a circle and join every pair. Adding one point adds one more line to every old point, so the count of lines runs 1, 3, 6, 10, 15: the triangular numbers, drawn.', hi: 'वृत्त पर बिंदु रखो और हर जोड़े को जोड़ो। एक बिंदु जोड़ने पर हर पुराने बिंदु से एक नई रेखा जुड़ती है, इसलिए रेखाओं की गिनती 1, 3, 6, 10, 15 चलती है: त्रिकोणीय संख्याएँ, बनी हुई।' },
      subjects: 'maths 5-8 (triangular numbers, counting, graphs)',
      config: '{ points: 6 }',
      targets: ['add', 'again'],
      events: ['added', 'complete'],
      notes: 'Every line drawn is one pair of the points on the circle, and the line count, the running sum and n(n-1)/2 are all computed from the same n.',
    },
    id: 'joinpoints',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys() { return { targets: ['add', 'again'], events: ['added', 'complete'] }; },
    demo: { points: 6 },

    mount(root, config, api) {
      const dv = (s) => String(s).replace(/[0-9]/g, (d) => '०१२३४५६७८९'[+d]);
      // Hindi lab text carries Devanagari numerals; numbers drawn inside the picture keep the digits a child writes.
      const t = (x) => { const s = api.t(x); return api.lang() === 'hi' ? dv(s) : s; };
      const m = analyse(config).m;
      let n = 3;
      let dead = false;
      root.innerHTML = `<div class="jp"><svg class="jp-svg" role="group" aria-label="${esc(t(T('Join the points', 'बिंदुओं को जोड़ो')))}"></svg></div>`;
      const svg = root.querySelector('svg');
      const stageBox = () => { const st = (root.closest && root.closest('#stage')) || root; return [st.clientWidth || 0, st.clientHeight || 0]; };
      // THE DESIGN WINDOW, in one place. The layout is authored in this box and the SVG scales uniformly into
      // whatever stage it is given, so this is the only number to change when the window is ruled.
      const WIN = { w: 370, h: 421 };
      const sceneH = () => WIN.h;

      function draw() {
        if (dead) return;
        const H = sceneH(), W = WIN.w;
        const headH = 52, keyH = 48, bandH = 90;
        const top = headH + 6, bot = H - keyH - bandH - 6;
        const R = Math.max(50, Math.min((W - 70) / 2, (bot - top) / 2 - 8));
        const cx = W / 2, cy = top + (bot - top) / 2;
        const P = Array.from({ length: n }, (_, i) => {
          const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
          return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
        });
        let lines = '';
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const fresh = j === n - 1;
          lines += `<line x1="${P[i][0].toFixed(1)}" y1="${P[i][1].toFixed(1)}" x2="${P[j][0].toFixed(1)}" y2="${P[j][1].toFixed(1)}" stroke="${fresh ? '#FF7A1A' : '#8B3DFF'}" stroke-width="${fresh ? 2.4 : 1.6}" stroke-linecap="round" opacity="${fresh ? 0.95 : 0.55}"/>`;
        }
        let dots = '';
        P.forEach((p, i) => {
          dots += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${i === n - 1 ? 7 : 5.4}" fill="${i === n - 1 ? '#FF7A1A' : '#4C1D95'}" stroke="#FFFFFF" stroke-width="1.6"/>`;
        });
        const count = (n * (n - 1)) / 2;
        const add = Array.from({ length: n - 1 }, (_, i) => i + 1);
        const sumLine = add.join(' + ') + ' = ' + count;
        const prodLine = n + ' × ' + (n - 1) + ' ÷ 2 = ' + count;
        const bandY = H - keyH - bandH + 2;
        let band = `<rect x="8" y="${bandY}" width="${W - 16}" height="${bandH - 12}" rx="10" fill="#F6F1FF" stroke="#D9C8FA" stroke-width="1.2"/>`;
        band += `<text x="${W / 2}" y="${bandY + 18}" font-size="9" font-weight="800" text-anchor="middle" fill="#6D28D9">${esc(t(T('LINES DRAWN', 'खींची गई रेखाएँ')))}</text>`;
        band += `<text x="${W / 2}" y="${bandY + 40}" font-size="16" font-weight="800" text-anchor="middle" fill="#1C1B1A">${count}</text>`;
        band += `<text x="${W / 2}" y="${bandY + 58}" font-size="12" font-weight="700" text-anchor="middle" fill="#4C1D95">${esc(sumLine)}</text>`;
        band += `<text x="${W / 2}" y="${bandY + 74}" font-size="11" font-weight="600" text-anchor="middle" fill="#6D28D9">${esc(prodLine)}</text>`;
        const done = n >= m.points;
        const head = n === 3 ? T('Three points, three lines.', 'तीन बिंदु, तीन रेखाएँ।')
          : T('Add a point: it joins every point already there.', 'एक बिंदु जोड़ो: वह पहले से मौजूद हर बिंदु से जुड़ता है।');
        const ky = H - keyH + 4;
        const kw = (W - 30) / 2;
        band += `<g class="jp-k" data-key="add" role="button" tabindex="0"><rect x="10" y="${ky}" width="${kw}" height="${keyH - 10}" rx="11" fill="${done ? '#E2E8F0' : '#6D28D9'}" stroke="#3B0F86" stroke-width="1.5"/><text x="${10 + kw / 2}" y="${ky + 25}" font-size="14" font-weight="800" text-anchor="middle" fill="${done ? '#7C8AA0' : '#FFFFFF'}">${esc(t(T('add a point', 'बिंदु जोड़ो')))}</text></g>
          <g class="jp-k" data-key="again" role="button" tabindex="0"><rect x="${W - kw - 10}" y="${ky}" width="${kw}" height="${keyH - 10}" rx="11" fill="#F2D3A6" stroke="#8A5A2B" stroke-width="1.5"/><text x="${W - kw / 2 - 10}" y="${ky + 25}" font-size="14" font-weight="800" text-anchor="middle" fill="#3B2412">${esc(t(T('again', 'फिर से')))}</text></g>`;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        svg.innerHTML = `<rect x="8" y="6" width="${W - 16}" height="${headH - 6}" rx="10" fill="#FFFFFF" stroke="#D9C8FA" stroke-width="1.4"/>
          <text x="${W / 2}" y="26" font-size="13" font-weight="800" text-anchor="middle" fill="#4C1D95">${esc(t(head))}</text>
          <text x="${W / 2}" y="42" font-size="10.5" font-weight="700" text-anchor="middle" fill="#7A6A92">${esc(t(T('orange lines are the ones the new point added', 'नारंगी रेखाएँ वे हैं जो नए बिंदु ने जोड़ीं')))}</text>
          ${lines}${dots}${band}`;
      }
      function tap(key) {
        if (dead) return;
        if (key === 'again') { n = 3; draw(); return; }
        if (key !== 'add') return;
        if (n >= m.points) { api.nudge(); return; }
        n++;
        api.record(T('Points: ', 'बिंदु: ') + n);
        api.emit('added');
        if (n >= m.points) { api.emit('complete'); api.celebrate(); }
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
