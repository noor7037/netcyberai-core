// Template: Pattern hunt. A row of beads or numbers that follows one rule, with exactly one piece that does not.
// Tap the piece that breaks the pattern and it repairs itself; the band then says what the row was doing.
// The row is generated from the rule in config, and the broken piece is the rule's own value swapped for a
// different one, so the piece that looks wrong really is the only one that does not fit.
// Config: { kind: 'beads', unit: ['red','blue','green'], show: 12, breaker: 6 }
//      or { kind: 'numbers', seed: [2,4,6,8], rule: '+2', show: 8, breaker: 5 }
(function () {
  const L = window.NCA_LIB;
  const { esc, mixHex } = L;
  const T = (en, hi) => ({ en, hi });
  const PAL = {
    red: { c: '#E5383B', n: T('red', 'लाल') },
    blue: { c: '#2563EB', n: T('blue', 'नीला') },
    green: { c: '#22C55E', n: T('green', 'हरा') },
    yellow: { c: '#F5B90A', n: T('yellow', 'पीला') },
    orange: { c: '#FF7A1A', n: T('orange', 'नारंगी') },
    purple: { c: '#8B3DFF', n: T('purple', 'बैंगनी') },
  };
  const PALKEYS = Object.keys(PAL);
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  function parseRule(s) {
    if (typeof s !== 'string') return null;
    const t = s.trim().replace(/[−–]/g, '-').replace(/\s+/g, '');
    let m = t.match(/^([+-])([1-9])$/);
    if (m) return { t: 'add', k: m[1] === '-' ? -Number(m[2]) : Number(m[2]) };
    m = t.match(/^[×x*]([2-3])$/);
    if (m) return { t: 'mul', k: Number(m[1]) };
    return null;
  }

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    const kind = c.kind;
    if (kind !== 'beads' && kind !== 'numbers') { e.push("kind must be 'beads' or 'numbers'"); return { errors: e, m: null }; }
    const ok = kind === 'beads' ? ['kind', 'unit', 'show', 'breaker'] : ['kind', 'seed', 'rule', 'show', 'breaker'];
    Object.keys(c).forEach((k) => { if (!ok.includes(k)) e.push('unknown key: ' + k); });
    const show = c.show;
    if (!Number.isInteger(show) || show < 6 || show > 12) e.push('show: a whole number from 6 to 12');
    if (!Number.isInteger(c.breaker) || c.breaker < 2 || (Number.isInteger(show) && c.breaker > show - 3)) e.push('breaker: a whole number from 2 to show - 3 (the row must be seen before and after it)');
    if (kind === 'beads') {
      const u = c.unit;
      if (!Array.isArray(u) || u.length < 2 || u.length > 4) e.push('unit: 2 to 4 colour names');
      else {
        u.forEach((x, i) => { if (!has(PAL, x)) e.push(`unit[${i}]: '${x}' is not one of ${PALKEYS.join(', ')}`); });
        if (new Set(u).size !== u.length) e.push('unit: the colours must all be different');
        if (Number.isInteger(show) && show < 2 * u.length) e.push(`show must be at least ${2 * u.length} so the unit repeats at least twice`);
      }
      if (e.length) return { errors: e, m: null };
      const len = c.unit.length;
      const vals = Array.from({ length: 13 }, (_, i) => c.unit[i % len]);
      const wrongs = PALKEYS.filter((k) => !c.unit.includes(k));
      const wrong = wrongs[0];
      const shown = vals.map((v, i) => (i === c.breaker ? wrong : v));
      return { errors: e, m: { kind, show, breaker: c.breaker, vals, shown, wrong, unit: c.unit.slice(), perRow: 4 } };
    }
    const seed = c.seed;
    if (!Array.isArray(seed) || seed.length < 2 || seed.length > 4) { e.push('seed: 2 to 4 whole numbers'); return { errors: e, m: null }; }
    seed.forEach((x, i) => { if (!Number.isInteger(x) || x < 0 || x > 99) e.push(`seed[${i}]: a whole number from 0 to 99`); });
    const rule = parseRule(c.rule);
    if (!rule) e.push("rule must look like '+2', '-3' or '×2'");
    if (e.length) return { errors: e, m: null };
    const gen = seed.slice();
    while (gen.length < 13) gen.push(rule.t === 'add' ? gen[gen.length - 1] + rule.k : gen[gen.length - 1] * rule.k);
    if (gen.some((v) => v < 0 || v > 999)) { e.push('the numbers grow too big (or below zero) to show'); return { errors: e, m: null }; }
    const delta = rule.t === 'add' ? Math.abs(rule.k) + 1 : 1;
    const wrong = gen[c.breaker] + delta;
    if (gen.includes(wrong) && wrong !== gen[c.breaker]) { e.push('the broken number would repeat a real term; change the seed or the breaker'); return { errors: e, m: null }; }
    const shown = gen.map((v, i) => (i === c.breaker ? wrong : v));
    return { errors: e, m: { kind, show, breaker: c.breaker, vals: gen, shown, wrong, rule, perRow: 4 } };
  }

  const CSS = `.ph{display:block;height:100%;min-height:0}.ph-svg{display:block;width:100%;height:100%;max-height:100%;min-height:0;touch-action:manipulation}.ph-svg text{font-family:var(--font-body,system-ui)}.ph-t{cursor:pointer}.ph-t:focus-visible{outline:3px solid #FF7A1A;outline-offset:3px;border-radius:12px}.ph-pop{animation:ph-pop .5s ease}.ph-shake{animation:ph-shake .42s ease}@keyframes ph-pop{0%{transform:scale(.86)}60%{transform:scale(1.06)}100%{transform:scale(1)}}@keyframes ph-shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-5px)}55%{transform:translateX(4px)}80%{transform:translateX(-2px)}}@media (prefers-reduced-motion: reduce){.ph-pop,.ph-shake{animation:none}}`;

  NCA_T.register({
    meta: {
      colour: '#0F766E',
      tier: 'easy',
      name: { en: 'Pattern hunt', hi: 'पैटर्न की खोज' },
      about: { en: 'A row of beads or numbers follows one rule, and exactly one piece does not fit. Tap the piece that breaks the pattern and it repairs itself; the band then says what the row was doing.', hi: 'मोतियों या संख्याओं की एक कतार एक नियम चलती है, और उसमें एक ही टुकड़ा बेमेल है। जो टुकड़ा पैटर्न तोड़ता है उसे दबाओ, वह खुद ठीक हो जाएगा; फिर पट्टी बताएगी कि कतार क्या कर रही थी।' },
      subjects: 'maths 3-6 (patterns, rules, sequences)',
      config: "{ kind: 'beads', unit: ['red','blue','green'], show: 12, breaker: 6 }",
      targets: ['tile:*', 'rule', 'again'],
      events: ['found', 'missed', 'rule-found'],
      notes: 'The row is generated from the rule and the broken piece is the rule value swapped for a different one, so the tap that repairs the row and the sentence about the rule are the same arithmetic. The row keeps a fixed order on purpose: the lab teaches finding the bead that does not fit, and a fixed row lets a child look again and reason instead of hunting a reshuffled board, so the same first bead on a second try is the point and not a bug. Do not shuffle it.',
    },
    id: 'patternhunt',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys() { return { targets: ['tile:*', 'rule', 'again'], events: ['found', 'missed', 'rule-found'] }; },
    demo: { kind: 'beads', unit: ['red', 'blue', 'green'], show: 12, breaker: 6 },

    mount(root, config, api) {
      const dv = (s) => String(s).replace(/[0-9]/g, (d) => '०१२३४५६७८९'[+d]);
      // Hindi lab text carries Devanagari numerals; numbers drawn inside the picture keep the digits a child writes.
      const t = (x) => { const s = api.t(x); return api.lang() === 'hi' ? dv(s) : s; };
      const m = analyse(config).m;
      const S = { found: false, bad: null, said: false, fresh: false };
      let dead = false, H = 430, uid = 'ph' + Math.floor(Math.random() * 1e6);
      root.innerHTML = `<div class="ph"><svg class="ph-svg" role="group" aria-label="${esc(t(T('Pattern hunt', 'पैटर्न की खोज')))}"></svg></div>`;
      const svg = root.querySelector('svg');

      const stageBox = () => { const st = (root.closest && root.closest('#stage')) || root; return [st.clientWidth || 0, st.clientHeight || 0]; };
      // THE DESIGN WINDOW, in one place. The layout is authored in this box and the SVG scales uniformly into
      // whatever stage it is given, so this is the only number to change when the window is ruled.
      const WIN = { w: 370, h: 421 };
      const sceneH = () => WIN.h;
      const ruleLine = () => {
        if (m.kind === 'beads') {
          const names = m.unit.map((u) => t(PAL[u].n));
          return T('The colours repeat: ' + names.join(', ') + '.', 'रंग दोहराते हैं: ' + names.join(', ') + '।');
        }
        const r = m.rule;
        if (r.t === 'mul') return T('Each number is ' + r.k + ' times the one before.', 'हर संख्या पिछली से ' + r.k + ' गुना है।');
        return r.k > 0 ? T('Each number is ' + r.k + ' more than the one before.', 'हर संख्या पिछली से ' + r.k + ' ज़्यादा है।')
          : T('Each number is ' + Math.abs(r.k) + ' less than the one before.', 'हर संख्या पिछली से ' + Math.abs(r.k) + ' कम है।');
      };
      const fixLine = () => {
        const right = m.vals[m.breaker];
        if (m.kind === 'beads') return T('That ' + t(PAL[m.wrong].n) + ' does not fit. It should be ' + t(PAL[right].n) + '.', 'वह ' + t(PAL[m.wrong].n) + ' बेमेल है। वहाँ ' + t(PAL[right].n) + ' होना चाहिए।');
        return T(m.wrong + ' does not fit: the rule gives ' + right + '.', m.wrong + ' बेमेल है: नियम से ' + right + ' आता है।');
      };

      function bead(cx, cy, r, colourKey, ring) {
        const c = PAL[colourKey].c;
        return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}" stroke="${mixHex(c, '#061233', 0.4)}" stroke-width="1.6"/>` +
          `<ellipse cx="${cx - r * 0.32}" cy="${cy - r * 0.36}" rx="${(r * 0.3).toFixed(1)}" ry="${(r * 0.17).toFixed(1)}" fill="#fff" opacity=".45" transform="rotate(-28 ${cx - r * 0.32} ${cy - r * 0.36})"/>` +
          (ring ? `<circle cx="${cx}" cy="${cy}" r="${r + 5}" fill="none" stroke="#0F766E" stroke-width="2.6"/>` : '');
      }

      function draw() {
        if (dead) return;
        H = sceneH();
        const W = WIN.w;
        const headH = 64, keyH = 48, bandH = 108;
        const gridTop = headH + 8, gridBot = H - keyH - bandH - 8;
        const perRow = m.perRow;
        const gap = 6;
        const rows = Math.ceil(m.show / perRow);
        const size = Math.min(92, (W - 22 - (perRow - 1) * gap) / perRow, (gridBot - gridTop - (rows - 1) * gap) / rows);
        const tw = perRow * size + (perRow - 1) * gap;
        const th = rows * size + (rows - 1) * gap;
        const x0 = (W - tw) / 2, y0 = gridTop + Math.max(0, (gridBot - gridTop - th) / 2);
        let tiles = '';
        for (let i = 0; i < m.show; i++) {
          const r = Math.floor(i / perRow), c = i % perRow;
          const x = x0 + c * (size + gap), y = y0 + r * (size + gap);
          const isBad = i === m.breaker && !S.found;
          const val = i === m.breaker && S.found ? m.vals[i] : m.shown[i];
          const shake = S.bad === i ? ' ph-shake' : (i === m.breaker && S.found ? ' ph-pop' : '');
          tiles += `<g class="ph-t${shake}" data-key="tile:${i}" role="button" tabindex="0" aria-label="${esc(tileLabel(i))}">`;
          tiles += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${size.toFixed(1)}" height="${size.toFixed(1)}" rx="11" fill="${isBad && S.bad === i ? '#FDECEA' : '#FFFDF7'}" stroke="${i === m.breaker && S.found ? '#0F766E' : '#C9BFA9'}" stroke-width="${i === m.breaker && S.found ? 2.6 : 1.6}"/>`;
          if (m.kind === 'beads') {
            tiles += bead(x + size / 2, y + size / 2, size * 0.31, val, i === m.breaker && S.found);
          } else {
            tiles += `<text x="${(x + size / 2).toFixed(1)}" y="${(y + size / 2 + 7).toFixed(1)}" font-size="${Math.round(size * 0.42)}" font-weight="800" text-anchor="middle" fill="#1C1B1A">${esc(String(val))}</text>`;
          }
          tiles += '</g>';
        }
        const head = S.found ? fixLine() : S.said ? ruleLine() : T('One piece does not follow the rule. Tap it.', 'एक टुकड़ा नियम नहीं मान रहा। उसे दबाओ।');
        const face = S.found ? '#0F766E' : S.said ? '#7A5A12' : '#3B3325';
        const lines = wrap(t(head), W - 30, 13.5).slice(0, 2);
        const hy = lines.length > 1 ? 22 : 27;
        const headSVG = lines.map((ln, q) => `<text x="${W / 2}" y="${hy + q * 17}" font-size="13.5" font-weight="800" text-anchor="middle" fill="${face}">${esc(ln)}</text>`).join('');
        const sub = S.found || S.said ? t(ruleLine()) : t(T('Look for what repeats.', 'देखो क्या दोहराता है।'));
        const bandY = H - keyH - bandH;
        let band = `<rect x="8" y="${bandY}" width="${W - 16}" height="${bandH - 10}" rx="10" fill="#F4FBF8" stroke="#BFE3D6" stroke-width="1.2"/>`;
        const bl = wrap(sub, W - 34, 12).slice(0, 2);
        band += `<text x="${W / 2}" y="${bandY + 24}" font-size="9" font-weight="800" text-anchor="middle" fill="#0F766E">${esc(t(S.found || S.said ? T('THE RULE', 'नियम') : T('WHAT TO LOOK FOR', 'क्या देखना है')))}</text>`;
        band += bl.map((ln, q) => `<text x="${W / 2}" y="${bandY + 44 + q * 16}" font-size="12" font-weight="700" text-anchor="middle" fill="#1C3A32">${esc(ln)}</text>`).join('');
        if (S.found && m.kind === 'numbers') band += `<text x="${W / 2}" y="${bandY + 46 + bl.length * 16}" font-size="11" font-weight="700" text-anchor="middle" fill="#0F766E">${esc(t(T('the break was ' + m.wrong + ', the rule gives ' + m.vals[m.breaker], 'बेमेल ' + m.wrong + ' था, नियम ' + m.vals[m.breaker] + ' देता है')))}</text>`;
        const ky = H - keyH + 2;
        const kw = (W - 30) / 2;
        const keys = `<g class="ph-t" data-key="rule" role="button" tabindex="0"><rect x="10" y="${ky}" width="${kw}" height="${keyH - 8}" rx="10" fill="#F7DFA0" stroke="#A9761F" stroke-width="1.5"/><text x="${10 + kw / 2}" y="${ky + 24}" font-size="13" font-weight="800" text-anchor="middle" fill="#3A2A05">${esc(t(T('the rule', 'नियम')))}</text></g>
          <g class="ph-t" data-key="again" role="button" tabindex="0"><rect x="${W - kw - 10}" y="${ky}" width="${kw}" height="${keyH - 8}" rx="10" fill="#F2D3A6" stroke="#8A5A2B" stroke-width="1.5"/><text x="${W - kw / 2 - 10}" y="${ky + 24}" font-size="13" font-weight="800" text-anchor="middle" fill="#3B2412">${esc(t(T('again', 'फिर से')))}</text></g>`;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        svg.innerHTML = `<defs><linearGradient id="${uid}-hd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#FBF6EA"/></linearGradient></defs>
          <rect x="8" y="6" width="${W - 16}" height="${headH - 4}" rx="10" fill="url(#${uid}-hd)" stroke="${S.found ? '#0F766E' : '#D8CDB4'}" stroke-width="1.6"/>
          ${headSVG}${tiles}${band}${keys}`;
      }
      function tileLabel(i) {
        return m.kind === 'beads' ? t(PAL[m.shown[i]].n) : String(m.shown[i]);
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
        if (key === 'again') { S.found = false; S.bad = null; S.said = false; draw(); return; }
        if (key === 'rule') { if (!api.allowed('rule')) { api.nudge(); return; } S.said = true; draw(); api.record(T('Said the rule', 'नियम बताया')); api.emit('rule-found'); return; }
        if (!key.startsWith('tile:')) return;
        const i = parseInt(key.slice(5), 10);
        if (i === m.breaker) {
          S.found = true; S.bad = null; draw();
          api.record(T('Found the piece that breaks the pattern', 'पैटर्न तोड़ने वाला टुकड़ा मिला'));
          api.emit('found'); api.celebrate();
          api.speak(fixLine());
        } else {
          S.bad = i; draw();
          api.record(T('Tapped ', 'दबाया ') + tileLabel(i));
          api.emit('missed');
          setTimeout(() => { if (!dead) { S.bad = null; draw(); } }, 520);
        }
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
      return { destroy() { dead = true; clearTimeout(timer); if (ro) ro.disconnect(); svg.removeEventListener('pointerdown', onDown); svg.removeEventListener('keydown', onKey); }, state() { return { found: S.found }; } };
    },
  });
})();
