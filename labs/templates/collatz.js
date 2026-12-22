// Template: Collatz climb. One number, and the rule that moves it: if it is even halve it, if it is odd treble it and
// add one. The chain is drawn as a staircase of plates, so the climb and the falls are both visible, and it stops when
// the number reaches 1. Every value is computed by the rule, never typed.
// Config: { start: 6 }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['start'].includes(k)) e.push('unknown key: ' + k); });
    const start = Number(c.start);
    if (!Number.isInteger(start) || start < 2 || start > 99) e.push('start: a whole number from 2 to 99');
    if (e.length) return { errors: e, m: null };
    const chain = [start];
    let n = start, guard = 0;
    while (n !== 1 && guard++ < 300) { n = n % 2 === 0 ? n / 2 : 3 * n + 1; chain.push(n); }
    return { errors: e, m: { start, chain } };
  }

  const CSS = `.cl-wrap{display:flex;flex-direction:column;height:100%;min-height:0}.cl-stage{width:100%;flex:1 1 0;height:0;min-height:0;display:block}.cl-tap{cursor:pointer}`;

  NCA_T.register({
    meta: {
      colour: '#B45309',
      tier: 'mid',
      name: { en: 'Collatz climb', hi: 'कोलाट्ज़ की चढ़ाई' },
      about: { en: 'Pick a number. If it is even, halve it; if it is odd, treble it and add one. Keep going and watch where it lands. Nobody has proved that every starting number reaches 1.', hi: 'कोई संख्या चुनो। सम हो तो आधा करो; विषम हो तो तीन गुना करके एक जोड़ो। चलते रहो और देखो वह कहाँ पहुँचती है। किसी ने साबित नहीं किया कि हर संख्या 1 तक पहुँचती है।' },
      subjects: 'maths 5-8 (rules, sequences, unsolved problems)',
      config: "{ start: 6 }",
      targets: ['step', 'again'],
      events: ['stepped', 'reached-one'],
      notes: 'The whole chain is computed by the two rules from config.start, so the staircase, the numbers on it and the count of steps cannot disagree.',
    },
    id: 'collatz',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys() { return { targets: ['step', 'again'], events: ['stepped', 'reached-one'] }; },
    demo: { start: 6 },
    mount(root, config, api) {
      const t = (x) => api.t(x);
      const m = analyse(config).m;
      let at = 0;
      let dead = false;

      root.innerHTML = '<div class="cl-wrap"><svg class="cl-stage" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg></div>';
      const wrap = root.querySelector('.cl-wrap');
      const svg = root.querySelector('svg');
      const maxVal = Math.max(...m.chain);
      const isOne = () => m.chain[at] === 1;

      function draw() {
        if (dead) return;
        // The design window is pinned to the phone embed stage (370x421) so a taller or shorter stage can only scale
        // the whole picture, never stretch it or silently shrink the words.
        const W = 370, H = 421;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        const keyH = 42, headH = 26, ruleH = 26;
        const chartTop = headH + 8, chartBot = H - keyH - ruleH - 18;
        const n = m.chain[at];
        const prev = at > 0 ? m.chain[at - 1] : null;
        const line = prev == null ? t(T('start at ' + m.chain[0], 'शुरू करो ' + m.chain[0]))
          : prev % 2 === 0 ? `${prev} ÷ 2 = ${n}` : `3 × ${prev} + 1 = ${n}`;
        let body = '';
        body += `<text x="12" y="18" font-size="12" font-weight="800" fill="#B45309">${esc(t(T('steps taken', 'लिए कदम')))}: ${at}</text>`;
        body += `<text x="${W - 12}" y="18" font-size="10" text-anchor="end" fill="#6B6152">${esc(t(T('even: halve   odd: treble + 1', 'सम: आधा   विषम: तीन गुना + 1')))}</text>`;

        // the whole climb as a line: solid where we have been, dotted where we have not
        const maxV = Math.max(...m.chain);
        const px = (i) => 14 + (W - 28) * (i / Math.max(1, m.chain.length - 1));
        const py = (v) => chartBot - (chartBot - chartTop) * (v / maxV);
        let solid = '', dotted = '';
        m.chain.forEach((v, i) => {
          const pt = `${px(i).toFixed(1)} ${py(v).toFixed(1)}`;
          if (i <= at) solid += `${i === 0 ? 'M' : 'L'}${pt}`;
          else dotted += `${i === at + 1 ? 'M' : 'L'}${pt}`;
        });
        body += `<path d="${dotted}" fill="none" stroke="#E7C79A" stroke-width="2" stroke-dasharray="4 4"/>`;
        body += `<path d="${solid}" fill="none" stroke="#B45309" stroke-width="2.6"/>`;
        m.chain.forEach((v, i) => {
          if (i > at) return;
          const now = i === at;
          body += `<circle cx="${px(i).toFixed(1)}" cy="${py(v).toFixed(1)}" r="${now ? 6 : 3.4}" fill="${now ? '#F59E0B' : '#B45309'}" stroke="${now ? '#7C2D12' : 'none'}" stroke-width="1.4"/>`;
        });
        body += `<text x="${px(at).toFixed(1)}" y="${(py(n) - 12).toFixed(1)}" font-size="15" font-weight="800" text-anchor="middle" fill="#7C2D12">${esc(String(n))}</text>`;

        // the rule that produced the number in hand, on its own band above the keys
        const ry = H - keyH - ruleH - 6;
        body += `<rect x="12" y="${ry}" width="${W - 24}" height="${ruleH - 4}" rx="8" fill="#FFF7ED" stroke="#F0C79A" stroke-width="1"/>`;
        body += `<text x="${W / 2}" y="${ry + 15}" font-size="12" font-weight="800" text-anchor="middle" fill="#7C2D12">${esc(line)}</text>`;

        const ky = H - keyH - 6;
        const done = isOne();
        body += `<g class="cl-tap" data-key="step" role="button" tabindex="0" aria-label="${esc(t(T('one step', 'एक कदम')))}">
          <rect x="10" y="${ky}" width="${W * 0.6 - 10}" height="${keyH}" rx="12" fill="${done ? '#E7E0D2' : '#B45309'}" stroke="#7C2D12" stroke-width="1.5"/>
          <text x="${10 + (W * 0.6 - 10) / 2}" y="${ky + 27}" font-size="15" font-weight="800" text-anchor="middle" fill="${done ? '#8A7F6D' : '#FFF7ED'}">${esc(t(T('one step', 'एक कदम')))}</text></g>`;
        body += `<g class="cl-tap" data-key="again" role="button" tabindex="0" aria-label="${esc(t(T('again', 'फिर से')))}">
          <rect x="${W * 0.6 + 4}" y="${ky}" width="${W * 0.4 - 14}" height="${keyH}" rx="12" fill="#F3EADB" stroke="#B08A4F" stroke-width="1.5"/>
          <text x="${W * 0.6 + 4 + (W * 0.4 - 14) / 2}" y="${ky + 27}" font-size="14" font-weight="800" text-anchor="middle" fill="#7A5A2A">${esc(t(T('again', 'फिर से')))}</text></g>`;
        svg.innerHTML = body;
      }

      function tap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const key = g.getAttribute('data-key');
        if (key === 'again') { at = 0; draw(); return; }
        if (key === 'step') {
          if (isOne()) { api.nudge(); return; }
          at++;
          api.record(T('Step ', 'कदम ') + at + ': ' + m.chain[at]);
          api.emit('stepped');
          if (isOne()) { api.emit('reached-one'); api.celebrate(); }
          draw();
        }
      }

      svg.addEventListener('click', tap);
      svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } });
      const ro = new ResizeObserver(() => draw());
      ro.observe(wrap);
      draw();
      return { destroy() { dead = true; ro.disconnect(); svg.removeEventListener('click', tap); }, state() { return { at, chain: m.chain.slice() }; } };
    },
  });
})();
