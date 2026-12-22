// Template: Two arms, one vertex. An arm OA stays still and an arm OB swings about the vertex O. The opening, the arc
// drawn between the arms and the name of the angle (acute, right, obtuse, straight) are all read off the same angle, so
// the picture, the degrees and the word cannot disagree. A second, fixed angle can be shown for comparing two openings.
// Config: { open: 40, compare?: 70, step?: 10 }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (['open', 'compare', 'step'].indexOf(k) < 0) e.push('unknown key: ' + k); });
    const step = c.step == null ? 10 : Number(c.step);
    if (!Number.isInteger(step) || step < 5 || step > 30 || 180 % step !== 0) e.push('step: a whole number from 5 to 30 that divides 180');
    const open = Number(c.open);
    if (!Number.isInteger(open) || open < 5 || open > 180 || (180 % step === 0 && open % step !== 0)) e.push('open: a whole number from 5 to 180, a multiple of step');
    if (c.compare != null) { const k = Number(c.compare); if (!Number.isInteger(k) || k < 5 || k > 180) e.push('compare: a whole number from 5 to 180'); }
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { open, step, compare: c.compare == null ? null : Number(c.compare) } };
  }
  const kindOf = (d) => (d < 90 ? 'acute' : d === 90 ? 'right' : d < 180 ? 'obtuse' : 'straight');
  const KIND = {
    acute: T('an acute angle', 'न्यून कोण'), right: T('a right angle', 'समकोण'),
    obtuse: T('an obtuse angle', 'ओब्ट्यूस कोण'), straight: T('a straight angle', 'ऋजु कोण'),
  };

  const CSS = `.ar{display:block;height:100%;min-height:0}.ar-svg{display:block;width:100%;height:100%;max-height:100%;min-height:0;touch-action:manipulation}.ar-svg text{font-family:var(--font-body,system-ui)}.ar-k{cursor:pointer}.ar-k:focus-visible{outline:3px solid #FF7A1A;outline-offset:3px;border-radius:12px}`;

  NCA_T.register({
    meta: {
      colour: '#B45309',
      tier: 'easy',
      name: { en: 'Two arms, one vertex', hi: 'दो भुजाएँ, एक शीर्ष' },
      about: { en: 'An arm OA stays still and an arm OB swings about the vertex O. Open and close it and the angle, the arc and its name change together: less than 90 is acute, exactly 90 is right, more is obtuse.', hi: 'भुजा OA टिकी रहती है और भुजा OB शीर्ष O पर घूमती है। उसे खोलो और बंद करो, कोण, चाप और उसका नाम साथ बदलते हैं: 90 से कम न्यून, ठीक 90 समकोण, उससे ज़्यादा ओब्ट्यूस।' },
      subjects: 'maths 4-7 (angles, vertex and arms, types of angles)',
      config: '{ open: 40, compare: 70, step: 10 }',
      targets: ['wider', 'narrower', 'again'],
      events: ['opened', 'narrowed', 'opened:90', 'straight', 'reset'],
      notes: 'The two arms are placed from the angle in config, the arc is the same angle and the name is computed from it, so nothing here can drift.',
    },
    id: 'arms',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys(c) {
      const st = c && Number(c.step) > 0 ? Number(c.step) : 10;
      const ev = ['opened', 'narrowed', 'straight', 'reset'];
      for (let d = st; d <= 180; d += st) ev.push('opened:' + d);
      return { targets: ['wider', 'narrower', 'again'], events: ev };
    },
    demo: { open: 40, compare: 70, step: 10 },

    mount(root, config, api) {
      const dv = (s) => String(s).replace(/[0-9]/g, (d) => '\u0966\u0967\u0968\u0969\u096a\u096b\u096c\u096d\u096e\u096f'[+d]);
      const t = (x) => { const s = api.t(x); return api.lang() === 'hi' ? dv(s) : s; };
      const m = analyse(config).m;
      let deg = m.open;
      let dead = false, uid = 'ar' + Math.floor(Math.random() * 1e6);
      root.innerHTML = `<div class="ar"><svg class="ar-svg" role="group" aria-label="${esc(t(T('Two arms, one vertex', 'दो भुजाएँ, एक शीर्ष')))}"></svg></div>`;
      const svg = root.querySelector('svg');
      const stageBox = () => { const st = (root.closest && root.closest('#stage')) || root; return [st.clientWidth || 0, st.clientHeight || 0]; };
      // THE DESIGN WINDOW, in one place. The layout is authored in this box and the SVG scales uniformly into
      // whatever stage it is given, so this is the only number to change when the window is ruled.
      const WIN = { w: 370, h: 421 };
      const sceneH = () => WIN.h;

      function wrap(text, maxW, fs) {
        const budget = Math.max(6, Math.floor(maxW / (fs * 0.55)));
        const words = String(text).split(/\s+/), lines = [];
        let cur = '';
        words.forEach((w) => { const nx = cur ? cur + ' ' + w : w; if (nx.length > budget && cur) { lines.push(cur); cur = w; } else cur = nx; });
        if (cur) lines.push(cur);
        return lines;
      }
      function draw() {
        if (dead) return;
        const H = sceneH(), W = WIN.w;
        const headH = 52, readH = 62, keyH = 50, oLab = 24;
        const fixedNoArt = headH + readH + oLab + 40 + keyH;
        const R = Math.min(W / 2 - 30, Math.max(70, H - fixedNoArt - 24));
        const free = Math.max(0, H - fixedNoArt - R);
        const g = free / 6;
        const headTop = 6;
        const readTop = headTop + headH + g;
        const artTop = readTop + readH + g;
        const cx = W / 2, cy = artTop + R;
        const ky = H - g - keyH;
        const hintY = ky - g - 4;
        const fbY = cy + oLab + g + 8;
        const rad = (d) => (d * Math.PI) / 180;
        const ax = cx + R, ay = cy;
        const bx = cx + R * Math.cos(rad(deg)), by = cy - R * Math.sin(rad(deg));
        const arcR = Math.min(R * 0.9, 68 + (deg / 180) * (R * 0.9 - 68));
        const ax2 = cx + arcR, ay2 = cy;
        const bx2 = cx + arcR * Math.cos(rad(deg)), by2 = cy - arcR * Math.sin(rad(deg));
        const big = deg > 180 ? 1 : 0;
        const arc = deg >= 1 ? `<path d="M${ax2.toFixed(1)} ${ay2.toFixed(1)} A${arcR} ${arcR} 0 ${big} 0 ${bx2.toFixed(1)} ${by2.toFixed(1)}" fill="none" stroke="#FF7A1A" stroke-width="3"/>` : '';
        const fill = deg >= 1 ? `<path d="M${cx} ${cy} L${ax2.toFixed(1)} ${ay2.toFixed(1)} A${arcR} ${arcR} 0 ${big} 0 ${bx2.toFixed(1)} ${by2.toFixed(1)} Z" fill="#FF7A1A" opacity=".14"/>` : '';
        const rightMark = deg === 90 ? `<path d="M${cx + 20} ${cy} L${cx + 20} ${cy - 20} L${cx} ${cy - 20}" fill="none" stroke="#0F766E" stroke-width="2.4"/>` : '';
        // the second angle: a dashed ray with its label placed on whichever side is farther from the swinging arm,
        // so the label never sits on top of an arm
        let other = '';
        if (m.compare != null) {
          const tipX = cx + R * 0.94 * Math.cos(rad(m.compare)), tipY = cy - R * 0.94 * Math.sin(rad(m.compare));
          const midX = cx + R * 0.47 * Math.cos(rad(m.compare)), midY = cy - R * 0.47 * Math.sin(rad(m.compare));
          const dist = (a, b) => { const d = Math.abs(((a - b) % 360 + 360) % 360); return d > 180 ? 360 - d : d; };
          const p1 = m.compare + 90, p2 = m.compare - 90;
          const side = dist(p1, deg) >= dist(p2, deg) ? p1 : p2;
          const px = Math.cos(rad(side)), py = -Math.sin(rad(side));
          const lx = Math.max(10, Math.min(W - 10, midX + 15 * px));
          const ly = Math.max(artTop + 8, Math.min(cy - 4, midY + 15 * py));
          const anchor = px < -0.2 ? 'end' : px > 0.2 ? 'start' : 'middle';
          other = `<line x1="${cx}" y1="${cy}" x2="${tipX.toFixed(1)}" y2="${tipY.toFixed(1)}" stroke="#8B3DFF" stroke-width="2.4" stroke-dasharray="7 5" opacity=".85"/>
            <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" font-size="11" font-weight="800" text-anchor="${anchor}" fill="#6D28D9">${esc(t(T('the other angle: ' + m.compare + '°', 'दूसरा कोण: ' + m.compare + '°')))}</text>`;
        }
        const k = kindOf(deg);
        const cmp = m.compare == null
          ? T('Each tap changes the opening by ' + m.step + '°.', 'हर टैप खुलाव ' + m.step + '° बदलता है।')
          : (deg === m.compare ? T('Both angles are the same size.', 'दोनों कोण एक ही आकार के हैं।')
            : deg > m.compare ? T('This angle is wider than the other one.', 'यह कोण दूसरे से ज़्यादा खुला है।')
              : T('This angle is narrower than the other one.', 'यह कोण दूसरे से कम खुला है।'));
        const rule = T('Under 90° acute, 90° right, over 90° obtuse.', '90° से कम न्यून, ठीक 90° समकोण, उससे ज़्यादा ओब्ट्यूस।');
        const head = T('Swing the arm OB. Watch the arc and the name change with it.', 'भुजा OB घुमाओ। देखो चाप और नाम उसके साथ कैसे बदलते हैं।');
        const hl = wrap(t(head), W - 40, 12).slice(0, 2);
        const keys = [['narrower', T('narrower', 'कम खोलो'), '#0F766E'], ['wider', T('wider', 'ज़्यादा खोलो'), '#0F766E'], ['again', T('again', 'फिर से'), '#F2D3A6']];
        const kw = (W - 20 - (keys.length - 1) * 6) / keys.length;
        const keySVG = keys.map(([kk, label, col], i) => {
          const x = 10 + i * (kw + 6);
          const off = (kk === 'wider' && deg >= 180) || (kk === 'narrower' && deg <= m.step);
          const brass = kk === 'again';
          return `<g class="ar-k" data-key="${kk}" role="button" tabindex="0" aria-label="${esc(t(label))}" ${off ? 'opacity=".4"' : ''}><rect x="${x.toFixed(1)}" y="${ky}" width="${kw.toFixed(1)}" height="${keyH - 8}" rx="11" fill="${brass ? col : '#0F766E'}" stroke="${brass ? '#8A5A2B' : '#0B3A32'}" stroke-width="1.5"/><text x="${(x + kw / 2).toFixed(1)}" y="${(ky + (keyH - 8) / 2 + 5).toFixed(1)}" font-size="12.5" font-weight="800" text-anchor="middle" fill="${brass ? '#3B2412' : '#FFFFFF'}">${esc(t(label))}</text></g>`;
        }).join('');
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        svg.innerHTML = `<rect x="8" y="${headTop}" width="${W - 16}" height="${headH - 4}" rx="10" fill="#FFFFFF" stroke="#F0D3AE" stroke-width="1.4"/>
          ${hl.map((ln, q) => `<text x="${W / 2}" y="${headTop + (hl.length > 1 ? 16 + q * 15 : 22)}" font-size="12" font-weight="800" text-anchor="middle" fill="#7C2D12">${esc(ln)}</text>`).join('')}
          <text x="${W / 2}" y="${headTop + (hl.length > 1 ? 46 : 38)}" font-size="10.5" font-weight="700" text-anchor="middle" fill="#9A7B5A">${esc(t(T('O is the vertex; OA and OB are the arms', 'O शीर्ष है; OA और OB भुजाएँ हैं')))}</text>
          <text x="${W / 2}" y="${(readTop + 34).toFixed(1)}" font-size="30" font-weight="800" text-anchor="middle" fill="#1C1B1A">${esc(deg + '°')}</text>
          <text x="${W / 2}" y="${(readTop + 56).toFixed(1)}" font-size="13" font-weight="800" text-anchor="middle" fill="#B45309">${esc(t(T('that is ' + KIND[k].en, 'यह ' + KIND[k].hi + ' है')))}</text>
          ${fill}${other}
          <line x1="${cx}" y1="${cy}" x2="${ax.toFixed(1)}" y2="${ay.toFixed(1)}" stroke="#0F766E" stroke-width="4.4" stroke-linecap="round"/>
          <line x1="${cx}" y1="${cy}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="#B45309" stroke-width="4.4" stroke-linecap="round"/>
          ${arc}${rightMark}
          <circle cx="${cx}" cy="${cy}" r="7" fill="#061233" stroke="#FFFFFF" stroke-width="2"/>
          <text x="${cx}" y="${(cy + 22).toFixed(1)}" font-size="15" font-weight="800" text-anchor="middle" fill="#061233">O</text>
          <text x="${(ax - 2).toFixed(1)}" y="${(ay - 9).toFixed(1)}" font-size="15" font-weight="800" text-anchor="end" fill="#0F766E">A</text>
          <text x="${(bx + (deg > 104 ? -8 : deg > 76 ? 12 : 8)).toFixed(1)}" y="${(by + (deg > 104 ? -4 : deg > 76 ? 14 : -8)).toFixed(1)}" font-size="15" font-weight="800" text-anchor="${deg > 104 ? 'end' : 'start'}" fill="#B45309">B</text>
          <text x="${W / 2}" y="${fbY.toFixed(1)}" font-size="11" font-weight="800" text-anchor="middle" fill="#6D28D9">${esc(t(cmp))}</text>
          <text x="${W / 2}" y="${hintY.toFixed(1)}" font-size="10.5" font-weight="700" text-anchor="middle" fill="#9A7B5A">${esc(t(rule))}</text>
          ${keySVG}`;
      }
      function tap(key) {
        if (dead) return;
        if (key === 'again') { deg = m.open; draw(); api.emit('reset'); return; }
        if (key === 'wider') { if (deg >= 180) { api.nudge(); return; } deg = Math.min(180, deg + m.step); api.record(T('Opened to ', 'खोला ') + deg); api.emit('opened:' + deg); api.emit('opened'); if (deg === 90) api.emit('opened:90'); if (deg === 180) api.emit('straight'); draw(); return; }
        if (key === 'narrower') { if (deg <= m.step) { api.nudge(); return; } deg = Math.max(m.step, deg - m.step); api.record(T('Closed to ', 'बंद किया ') + deg); api.emit('narrowed'); draw(); return; }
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
      return { destroy() { dead = true; clearTimeout(timer); if (ro) ro.disconnect(); svg.removeEventListener('pointerdown', onDown); svg.removeEventListener('keydown', onKey); }, state() { return { deg }; } };
    },
  });
})();
