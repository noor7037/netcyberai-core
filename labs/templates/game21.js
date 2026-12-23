// Template: Game 21. A row of stones and two players. On your turn you take one stone or two from the row; then the
// machine takes its turn. Whoever takes the last stone wins. The machine is not guessing: it always leaves a multiple
// of three, so the child can only win by going second and playing the same way. Every count is the real count.
// Config: { stones: 21, first: 'child'|'machine' }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['stones', 'first'].includes(k)) e.push('unknown key: ' + k); });
    const stones = Number(c.stones == null ? 21 : c.stones);
    if (!Number.isInteger(stones) || stones < 6 || stones > 40) e.push('stones: a whole number from 6 to 40');
    const first = c.first == null ? 'child' : c.first;
    if (!['child', 'machine'].includes(first)) e.push("first: 'child' or 'machine'");
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { stones, first } };
  }

  const CSS = `.g21-wrap{display:flex;flex-direction:column;height:100%;min-height:0}.g21-stage{width:100%;flex:1 1 0;height:0;min-height:0;display:block}.g21-tap{cursor:pointer}`;

  NCA_T.register({
    meta: {
      colour: '#B3261E',
      tier: 'mid',
      name: { en: 'Game 21', hi: 'खेल 21' },
      about: { en: 'A row of stones. Each player takes one or two; whoever takes the last stone wins. Play it and find the move that cannot lose.', hi: 'पत्थरों की एक कतार। हर खिलाड़ी एक या दो उठाता है; जो आख़िरी पत्थर उठाए वह जीतता है। खेलो और वह चाल ढूँढो जो हारती नहीं।' },
      subjects: 'maths 4-7 (multiples of three, winning strategy)',
      config: "{ stones: 21, first: 'child' }",
      targets: ['take:1', 'take:2', 'again'],
      events: ['took:1', 'took:2', 'machine-took', 'won', 'lost'],
      notes: 'The machine leaves a multiple of three every time, which is the winning strategy for taking the last stone. The stones drawn are the stones left, so the count and the picture are the same number.',
    },
    id: 'game21',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys() { return { targets: ['take:1', 'take:2', 'again'], events: ['took:1', 'took:2', 'machine-took', 'won', 'lost'] }; },
    demo: { stones: 21, first: 'child' },
    mount(root, config, api) {
      const t = (x) => api.t(x);
      const m = analyse(config).m;
      let left = m.stones;
      let firstNow = m.first;
      let turn = m.first;
      let last = '';
      let over = '';
      let dead = false;

      root.innerHTML = '<div class="g21-wrap"><svg class="g21-stage" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg></div>';
      const wrap = root.querySelector('.g21-wrap');
      const svg = root.querySelector('svg');

      function take(n) {
        const k = Math.min(n, left);
        left -= k;
        if (left === 0) { over = turn; return; }
        turn = turn === 'child' ? 'machine' : 'child';
      }

      function machineTurn() {
        // leave a multiple of three: take (left mod 3), or one when that is already zero and we must move
        const r = left % 3;
        const k = Math.min(r === 0 ? 1 : r, left);
        left -= k;
        last = T(`I take ${k}`, `मैं ${k} उठाता हूँ`);
        api.emit('machine-took');
        if (left === 0) { over = 'machine'; return; }
        turn = 'child';
      }

      function draw() {
        if (dead) return;
        // The design window is pinned to the phone embed stage (370x421) so a taller or shorter stage can only scale
        // the whole picture, never stretch it or silently shrink the words.
        const W = 370, H = 421;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        const keyH = 42, againH = 28;
        const top = 30, rowTop = 34, rowBot = H - keyH - againH - 24;
        let body = '';
        body += `<text x="12" y="20" font-size="13" font-weight="800" fill="#B3261E">${esc(t(T('stones left', 'बचे पत्थर')))}: ${left}</text>`;
        const status = over === 'child' ? t(T('you took the last stone and won', 'तुमने आख़िरी पत्थर उठाया, तुम जीते'))
          : over === 'machine' ? t(T('I took the last stone', 'मैंने आख़िरी पत्थर उठाया'))
            : turn === 'child' ? t(T('your turn: take one or two', 'तुम्हारी बारी: एक या दो उठाओ'))
              : t(T('my turn', 'मेरी बारी'));
        body += `<text x="${W - 12}" y="20" font-size="11" font-weight="700" text-anchor="end" fill="#6B6152">${esc(status)}</text>`;

        // the stones, in rows of seven
        const per = 7, gap = (W - 24) / per;
        const rowsN = Math.ceil(m.stones / per);
        const rowH = Math.min(72, (rowBot - rowTop) / Math.max(1, rowsN));
        const r = Math.max(9, Math.min(gap / 2 - 3, rowH / 2 - 3, 20));
        for (let i = 0; i < m.stones; i++) {
          const rr = Math.floor(i / per), cc = i % per;
          const x = 12 + gap * cc + gap / 2;
          const y = rowTop + rr * rowH + rowH / 2;
          const gone = i < m.stones - left;
          body += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${gone ? '#F1EDE4' : '#B3261E'}" stroke="${gone ? '#DDD6C8' : '#7F1D1D'}" stroke-width="1.4"/>`;
          if (!gone) body += `<circle cx="${(x - 3).toFixed(1)}" cy="${(y - 3).toFixed(1)}" r="${(r * 0.32).toFixed(1)}" fill="#FFFFFF" opacity=".45"/>`;
        }

        const ky = H - keyH - againH - 6;

        // The band between the last stone row and the keys is filled with the pile's own state: whether the
        // number left is a multiple of three, and what a player facing it can do. Both lines are computed from
        // `left`, so the panel cannot claim something the stones do not show.
        const py = rowTop + rowsN * rowH + 6, ph = Math.max(40, ky - 10 - py);
        const safe = left > 0 && left % 3 === 0;
        const line1 = left === 0
          ? t(T('the pile is empty', 'ढेर ख़ाली है'))
          : safe
            ? t(T(`${left} = ${left / 3} × 3, a multiple of three`, `${left} = ${left / 3} × 3, तीन का गुणज`))
            : t(T(`${left} is not a multiple of three`, `${left} तीन का गुणज नहीं है`));
        const line2 = left === 0
          ? t(T('start again to play once more', 'फिर खेलने के लिए फिर से दबाओ'))
          : safe
            ? t(T('whoever faces this pile cannot win', 'जिसके सामने यह ढेर हो, वह जीत नहीं सकता'))
            : t(T(`take ${left % 3} to leave ${left - (left % 3)}`, `${left % 3} उठाओ, ${left - (left % 3)} बचेगा`));
        body += `<rect x="10" y="${py}" width="${W - 20}" height="${ph}" rx="10" fill="${safe ? '#ECFDF5' : '#FBF9F4'}" stroke="${safe ? '#A7F3D0' : '#E3DAC8'}" stroke-width="1.2"/>`;
        body += `<text x="${W / 2}" y="${py + Math.min(26, ph / 2 - 4)}" font-size="13" font-weight="800" text-anchor="middle" fill="${safe ? '#065F46' : '#7A5A2A'}">${esc(line1)}</text>`;
        if (ph >= 54) body += `<text x="${W / 2}" y="${py + Math.min(46, ph - 8)}" font-size="12" text-anchor="middle" fill="${safe ? '#047857' : '#6B6152'}">${esc(line2)}</text>`;

        const canPlay = !over && turn === 'child';
        const mk = (key, label, x, w, brass) => `<g class="g21-tap" data-key="${key}" role="button" tabindex="0" aria-label="${esc(label)}">
          <rect x="${x}" y="${ky}" width="${w}" height="${keyH}" rx="12" fill="${canPlay ? (brass ? '#B45309' : '#F3EADB') : '#E7E0D2'}" stroke="${canPlay ? (brass ? '#7C2D12' : '#B08A4F') : '#CFC6B4'}" stroke-width="1.5"/>
          <text x="${x + w / 2}" y="${ky + 27}" font-size="14" font-weight="800" text-anchor="middle" fill="${canPlay ? (brass ? '#FFF7ED' : '#7A5A2A') : '#9A8F7C'}">${esc(label)}</text></g>`;
        body += mk('take:1', t(T('take one', 'एक उठाओ')), 10, (W - 30) / 2, true);
        body += mk('take:2', t(T('take two', 'दो उठाओ')), 10 + (W - 30) / 2 + 10, (W - 30) / 2, false);
        body += `<g class="g21-tap" data-key="again" role="button" tabindex="0" aria-label="${esc(t(T('again', 'फिर से')))}">
          <rect x="${W / 2 - 60}" y="${ky + keyH + 2}" width="120" height="${againH - 6}" rx="8" fill="#F3EADB" stroke="#B08A4F" stroke-width="1"/>
          <text x="${W / 2}" y="${ky + keyH + 17}" font-size="11" font-weight="800" text-anchor="middle" fill="#7A5A2A">${esc(t(T('again', 'फिर से')))}</text></g>`;
        svg.innerHTML = body;
      }

      function tap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const key = g.getAttribute('data-key');
        if (key === 'again') { left = m.stones; firstNow = firstNow === 'child' ? 'machine' : 'child'; turn = firstNow; last = ''; over = ''; if (turn === 'machine') machineTurn(); draw(); return; }
        if (over || turn !== 'child') { api.nudge(); return; }
        const n = key === 'take:1' ? 1 : 2;
        api.record(T('I take ', 'मैं उठाता हूँ ') + n);
        api.emit(n === 1 ? 'took:1' : 'took:2');
        take(n);
        if (over) { api.emit(over === 'child' ? 'won' : 'lost'); if (over === 'child') api.celebrate(); draw(); return; }
        machineTurn();
        if (over) { api.emit('lost'); draw(); return; }
        draw();
      }

      svg.addEventListener('click', tap);
      svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } });
      const ro = new ResizeObserver(() => draw());
      ro.observe(wrap);
      if (firstNow === 'machine') machineTurn();
      draw();
      return { destroy() { dead = true; ro.disconnect(); svg.removeEventListener('click', tap); }, state() { return { left, turn, over }; } };
    },
  });
})();
