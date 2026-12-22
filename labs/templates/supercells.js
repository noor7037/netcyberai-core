// Template: Supercells. A grid of numbers on a slate. A cell is a supercell when its number is bigger than every
// number that touches it, side by side or corner to corner. Tap the ones you think are supercells; the grid answers
// with a ring on each true one and a shake on a miss. The count of supercells is computed from the numbers, never typed.
// Config: { numbers: [ ... ] , cols: 4 }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['numbers', 'cols'].includes(k)) e.push('unknown key: ' + k); });
    const nums = c.numbers;
    if (!Array.isArray(nums) || nums.length < 4 || nums.length > 36) e.push('numbers: an array of 4 to 36 whole numbers');
    else if (!nums.every((n) => Number.isInteger(n) && n >= 0 && n <= 999)) e.push('numbers: whole numbers from 0 to 999');
    const cols = c.cols == null ? 4 : c.cols;
    if (!Number.isInteger(cols) || cols < 2 || cols > 6) e.push('cols: a whole number from 2 to 6');
    if (e.length) return { errors: e, m: null };
    const rows = Math.ceil(nums.length / cols);
    const isSuper = (i) => {
      const r = Math.floor(i / cols), k = i % cols;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dk = -1; dk <= 1; dk++) {
          if (!dr && !dk) continue;
          const rr = r + dr, kk = k + dk;
          if (rr < 0 || rr >= rows || kk < 0 || kk >= cols) continue;
          const j = rr * cols + kk;
          if (j >= nums.length) continue;
          if (nums[j] >= nums[i]) return false;
        }
      }
      return true;
    };
    const supers = nums.map((_, i) => i).filter(isSuper);
    return { errors: e, m: { nums, cols, rows, supers } };
  }

  const CSS = `.sc-wrap{display:flex;flex-direction:column;height:100%;min-height:0}.sc-stage{width:100%;flex:1 1 0;height:0;min-height:0;display:block}.sc-tap{cursor:pointer}`;

  NCA_T.register({
    meta: {
      colour: '#0F766E',
      tier: 'mid',
      name: { en: 'Supercells', hi: 'महाकोष्ठ' },
      about: { en: 'Every cell of the grid holds a number. A cell is a supercell when its number is bigger than every number touching it, side by side or corner to corner. Find them all.', hi: 'जाली के हर खाने में एक संख्या है। कोई खाना महाकोष्ठ तब है जब उसकी संख्या अपने साथ लगे हर खाने की संख्या से बड़ी हो, किनारे से या कोने से। उन सबको ढूँढो।' },
      subjects: 'maths 4-7 (comparing numbers, neighbours)',
      config: "{ numbers: [12, 7, 19, 4, 9, 25, 13, 6, 8, 15, 3, 11, 21, 5, 17, 2], cols: 4 }",
      targets: ['cell:*', 'again'],
      events: ['found', 'missed', 'done'],
      notes: 'The supercell set is computed from the numbers by the same neighbour rule the words state, so the count and the rings on the grid cannot disagree.',
    },
    id: 'supercells',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys() { return { targets: ['cell:*', 'again'], events: ['found', 'missed', 'done'] }; },
    demo: { numbers: [12, 7, 19, 4, 9, 25, 13, 6, 8, 15, 3, 11, 21, 5, 17, 2], cols: 4 },
    mount(root, config, api) {
      const t = (x) => api.t(x);
      const m = analyse(config).m;
      let found = new Set();
      let missed = new Set();
      let dead = false;

      root.innerHTML = '<div class="sc-wrap"><svg class="sc-stage" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg></div>';
      const wrap = root.querySelector('.sc-wrap');
      const svg = root.querySelector('svg');

      function draw() {
        if (dead) return;
        // The design window is pinned to the phone embed stage (370x421) so a taller or shorter stage can only scale
        // the whole picture, never stretch it or silently shrink the words.
        const W = 370, H = 421;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        const pad = 12, gap = 6, keyH = 40;
        const gridTop = 44, gridBot = H - keyH - 20;
        const cols = m.cols, rows = m.rows;
        const cw = (W - pad * 2 - gap * (cols - 1)) / cols;
        const ch = Math.min((gridBot - gridTop - gap * (rows - 1)) / rows, cw * 1.15);
        const total = found.size;

        let body = '';
        body += `<text x="${pad}" y="24" font-size="13" font-weight="800" fill="#0F766E">${esc(t(T('Supercells found', 'मिले महाकोष्ठ')))}: ${total} / ${m.supers.length}</text>`;
        body += `<text x="${W - pad}" y="24" font-size="11" text-anchor="end" fill="#6B6152">${esc(t(T('bigger than every neighbour', 'हर पड़ोसी से बड़ा')))}</text>`;

        m.nums.forEach((n, i) => {
          const r = Math.floor(i / cols), k = i % cols;
          const x = pad + k * (cw + gap), y = gridTop + r * (ch + gap);
          const isSuper = m.supers.includes(i);
          const got = found.has(i);
          const bad = missed.has(i);
          const fill = got ? '#CCFBF1' : bad ? '#FEE2E2' : '#FFFFFF';
          const stroke = got ? '#0F766E' : bad ? '#B3261E' : '#DDD6C8';
          body += `<g class="sc-tap" data-key="cell:${i}" role="button" tabindex="0" aria-label="${esc(String(n))}">`;
          body += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="${got || bad ? 2.5 : 1.4}"/>`;
          body += `<text x="${(x + cw / 2).toFixed(1)}" y="${(y + ch / 2 + 6).toFixed(1)}" font-size="${Math.min(22, cw * 0.38).toFixed(0)}" font-weight="800" text-anchor="middle" fill="#1C1B1A">${esc(String(n))}</text>`;
          if (got && isSuper) body += `<circle cx="${(x + cw - 12).toFixed(1)}" cy="${(y + 12).toFixed(1)}" r="6" fill="#0F766E"/>`;
          if (bad) body += `<text x="${(x + cw - 12).toFixed(1)}" y="${(y + 16).toFixed(1)}" font-size="12" font-weight="800" text-anchor="middle" fill="#B3261E">×</text>`;
          body += '</g>';
        });

        const ky = H - keyH - 8;
        body += `<g class="sc-tap" data-key="again" role="button" tabindex="0" aria-label="${esc(t(T('again', 'फिर से')))}">
          <rect x="${W / 2 - 70}" y="${ky}" width="140" height="${keyH}" rx="12" fill="#F3EADB" stroke="#B08A4F" stroke-width="1.5"/>
          <text x="${W / 2}" y="${ky + 26}" font-size="14" font-weight="800" text-anchor="middle" fill="#7A5A2A">${esc(t(T('again', 'फिर से')))}</text></g>`;
        svg.innerHTML = body;
      }

      function tap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const key = g.getAttribute('data-key');
        if (key === 'again') { found = new Set(); missed = new Set(); draw(); return; }
        const i = Number(key.split(':')[1]);
        if (found.has(i)) return;
        if (m.supers.includes(i)) {
          found.add(i);
          api.record(T('Supercell: ', 'महाकोष्ठ: ') + m.nums[i]);
          api.emit('found');
          if (found.size === m.supers.length) { api.emit('done'); api.celebrate(); }
        } else {
          missed.add(i);
          api.record(T('Not a supercell: ', 'महाकोष्ठ नहीं: ') + m.nums[i]);
          api.emit('missed');
        }
        draw();
      }

      svg.addEventListener('click', tap);
      svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } });
      const ro = new ResizeObserver(() => draw());
      ro.observe(wrap);
      draw();
      return { destroy() { dead = true; ro.disconnect(); svg.removeEventListener('click', tap); }, state() { return { found: [...found], missed: [...missed] }; } };
    },
  });
})();
