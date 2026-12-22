// Template: Estimate. A field of dots. Guess how many there are, then count them: the count groups them into tens as
// it goes, so the child sees why a good estimate is quick and a count is exact. The dots drawn are exactly config.count.
// Config: { count: 87 }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (k !== 'count') e.push('unknown key: ' + k); });
    const count = Number(c.count);
    if (!Number.isInteger(count) || count < 20 || count > 200) e.push('count: a whole number from 20 to 200');
    if (e.length) return { errors: e, m: null };
    // a stable scatter: no randomness, so the same config always draws the same field
    const pts = [];
    const cols = 12;
    for (let i = 0; i < count; i++) {
      const col = i % cols, row = Math.floor(i / cols);
      const jx = ((i * 37) % 11) / 11 - 0.5, jy = ((i * 53) % 13) / 13 - 0.5;
      pts.push({ col, row, jx, jy });
    }
    const rows = Math.ceil(count / cols);
    const guesses = [count - 23, count - 4, count + 19].map((g) => Math.max(5, g)).sort((a, b) => a - b);
    return { errors: e, m: { count, pts, cols, rows, guesses } };
  }

  const CSS = `.es-wrap{display:flex;flex-direction:column;height:100%;min-height:0}.es-stage{width:100%;flex:1 1 0;height:0;min-height:0;display:block}.es-tap{cursor:pointer}`;

  NCA_T.register({
    meta: {
      colour: '#0E7490',
      tier: 'easy',
      name: { en: 'Estimate, then count', hi: 'अंदाज़ा लगाओ, फिर गिनो' },
      about: { en: 'A field of dots. Guess how many without counting them one by one, then count them and see how close you were. Counting in tens makes both the guess and the count quicker.', hi: 'बिंदुओं का एक खेत। एक-एक करके गिने बिना अंदाज़ा लगाओ कि कितने हैं, फिर गिनकर देखो तुम कितने पास थे। दहाई में गिनना अंदाज़ा और गिनती दोनों को तेज़ करता है।' },
      subjects: 'maths 4-6 (estimation, counting in tens)',
      config: "{ count: 87 }",
      targets: ['guess:*', 'count', 'again'],
      events: ['guessed', 'counted'],
      notes: 'The dots drawn are exactly config.count, and the counted view regroups the same dots into tens plus a remainder, so the total and the picture are the same number.',
    },
    id: 'estimate',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys() { return { targets: ['guess:*', 'count', 'again'], events: ['guessed', 'counted'] }; },
    demo: { count: 87 },
    mount(root, config, api) {
      const t = (x) => api.t(x);
      const m = analyse(config).m;
      let guess = null;
      let counted = false;
      let dead = false;

      root.innerHTML = '<div class="es-wrap"><svg class="es-stage" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg></div>';
      const wrap = root.querySelector('.es-wrap');
      const svg = root.querySelector('svg');

      function draw() {
        if (dead) return;
        // The design window is pinned to the phone embed stage (370x421) so a taller or shorter stage can only scale
        // the whole picture, never stretch it or silently shrink the words.
        const W = 370, H = 421;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        const keyH = 44, footH = counted ? 52 : 0;
        const fieldTop = 28, fieldBot = H - keyH - footH - 14;
        let body = '';
        body += `<text x="12" y="18" font-size="12" font-weight="800" fill="#0E7490">${esc(counted ? t(T(`counted: ${m.count}`, `गिने: ${m.count}`)) : t(T('how many dots?', 'कितने बिंदु हैं?')))}</text>`;

        const cols = counted ? 10 : m.cols;
        const rowsN = counted ? Math.ceil(m.count / 10) : m.rows;
        const cw = (W - 24) / cols, chh = (fieldBot - fieldTop) / Math.max(1, rowsN);
        const r = Math.max(2.2, Math.min(cw, chh) * 0.3);
        m.pts.forEach((p, i) => {
          const col = counted ? i % 10 : p.col, row = counted ? Math.floor(i / 10) : p.row;
          const x = 12 + cw * col + cw / 2 + (counted ? 0 : p.jx * cw * 0.5);
          const y = fieldTop + chh * row + chh / 2 + (counted ? 0 : p.jy * chh * 0.5);
          const full = counted && Math.floor(i / 10) < Math.floor(m.count / 10);
          body += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${counted ? (full ? '#0E7490' : '#F59E0B') : '#1E3A8A'}" opacity="${counted ? 0.9 : 0.75}"/>`;
        });
        if (counted) {
          const tens = Math.floor(m.count / 10), rest = m.count % 10;
          body += `<rect x="10" y="${H - keyH - footH - 4}" width="${W - 20}" height="${footH - 6}" rx="10" fill="#ECFEFF" stroke="#A5F3FC" stroke-width="1.2"/>`;
          body += `<text x="${W / 2}" y="${H - keyH - footH + 14}" font-size="12" font-weight="800" text-anchor="middle" fill="#0E7490">${esc(t(T(`${tens} tens and ${rest} more`, `${tens} दहाई और ${rest} बचे`)))}</text>`;
          body += `<text x="${W / 2}" y="${H - keyH - footH + 30}" font-size="11" text-anchor="middle" fill="#155E75">${esc(t(T(`your guess was ${guess}, which is ${Math.abs(guess - m.count)} away`, `तुम्हारा अंदाज़ा ${guess} था, ${Math.abs(guess - m.count)} का फ़र्क़`)))}</text>`;
        }

        const ky = H - keyH - 6;
        if (!counted) {
          m.guesses.forEach((g, i) => {
            const w = (W - 30) / 3;
            const x = 10 + i * (w + 5);
            const on = guess === g;
            body += `<g class="es-tap" data-key="guess:${g}" role="button" tabindex="0" aria-label="${esc(String(g))}">
              <rect x="${x.toFixed(1)}" y="${ky}" width="${w.toFixed(1)}" height="${keyH}" rx="12" fill="${on ? '#A16207' : '#F3EADB'}" stroke="${on ? '#713F12' : '#B08A4F'}" stroke-width="1.5"/>
              <text x="${(x + w / 2).toFixed(1)}" y="${ky + 28}" font-size="16" font-weight="800" text-anchor="middle" fill="${on ? '#FFF7ED' : '#7A5A2A'}">${esc(String(g))}</text></g>`;
          });
          if (guess != null) {
            body += `<g class="es-tap" data-key="count" role="button" tabindex="0" aria-label="${esc(t(T('count them', 'गिनो')))}">
              <rect x="${W / 2 - 80}" y="${ky - keyH - 6}" width="160" height="32" rx="10" fill="#0E7490" stroke="#155E75" stroke-width="1.4"/>
              <text x="${W / 2}" y="${ky - keyH + 14}" font-size="13" font-weight="800" text-anchor="middle" fill="#ECFEFF">${esc(t(T('count them', 'गिनो')))}</text></g>`;
          }
        } else {
          body += `<g class="es-tap" data-key="again" role="button" tabindex="0" aria-label="${esc(t(T('again', 'फिर से')))}">
            <rect x="${W / 2 - 70}" y="${ky}" width="140" height="${keyH}" rx="12" fill="#F3EADB" stroke="#B08A4F" stroke-width="1.5"/>
            <text x="${W / 2}" y="${ky + 27}" font-size="14" font-weight="800" text-anchor="middle" fill="#7A5A2A">${esc(t(T('again', 'फिर से')))}</text></g>`;
        }
        svg.innerHTML = body;
      }

      function tap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const key = g.getAttribute('data-key');
        if (key === 'again') { guess = null; counted = false; draw(); return; }
        if (key === 'count') { counted = true; api.record(T('Counted: ', 'गिना: ') + m.count); api.emit('counted'); api.celebrate(); draw(); return; }
        if (key.startsWith('guess:')) { guess = Number(key.split(':')[1]); api.record(T('Guessed ', 'अंदाज़ा ') + guess); api.emit('guessed'); draw(); }
      }

      svg.addEventListener('click', tap);
      svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } });
      const ro = new ResizeObserver(() => draw());
      ro.observe(wrap);
      draw();
      return { destroy() { dead = true; ro.disconnect(); svg.removeEventListener('click', tap); }, state() { return { guess, counted }; } };
    },
  });
})();
