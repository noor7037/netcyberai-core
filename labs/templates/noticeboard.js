// Template: Notice board. A real board of numbers, the kind a child meets at a bus stand: route, time, platform,
// fare, seats. Every number on it means something different, and tapping a number says what it means. Nothing is
// decorative: each cell is read from the board's own data, so the words and the digits cannot disagree.
// Config: { rows: [ { route, to, time, platform, fare, seats } ... ] }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });
  const COLS = ['route', 'to', 'time', 'platform', 'fare', 'seats'];
  const HEAD = {
    route: T('Bus', 'बस'), to: T('Goes to', 'कहाँ जाती है'), time: T('Leaves', 'कब जाती है'),
    platform: T('Platform', 'प्लेटफ़ॉर्म'), fare: T('Fare', 'किराया'), seats: T('Seats', 'सीटें'),
  };
  const MEAN = {
    route: T('is the bus number: which bus this is', 'बस का नंबर है: यह कौन-सी बस है'),
    to: T('is where the bus goes', 'बताता है बस कहाँ जाती है'),
    time: T('is when it leaves, in hours and minutes', 'बताता है वह कब निकलती है, घंटे और मिनट में'),
    platform: T('is which platform it leaves from', 'बताता है वह किस प्लेटफ़ॉर्म से निकलती है'),
    fare: T('is what a ticket costs, in rupees', 'बताता है टिकट का दाम, रुपयों में'),
    seats: T('is how many people can sit in it', 'बताता है उसमें कितने लोग बैठ सकते हैं'),
  };

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (k !== 'rows') e.push('unknown key: ' + k); });
    const rows = c.rows;
    if (!Array.isArray(rows) || rows.length < 2 || rows.length > 6) { e.push('rows: 2 to 6 bus rows'); return { errors: e, m: null }; }
    rows.forEach((r, i) => {
      if (!r || typeof r !== 'object') { e.push(`row ${i + 1}: must be an object`); return; }
      Object.keys(r).forEach((k) => { if (!COLS.includes(k)) e.push(`row ${i + 1}: unknown key ${k}`); });
      if (!/^\d{1,3}$/.test(String(r.route))) e.push(`row ${i + 1}: route must be 1 to 3 digits`);
      if (typeof r.to !== 'string' || !r.to.trim()) e.push(`row ${i + 1}: to must be a place name`);
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(r.time))) e.push(`row ${i + 1}: time must be HH:MM`);
      if (!Number.isInteger(Number(r.platform)) || Number(r.platform) < 1 || Number(r.platform) > 20) e.push(`row ${i + 1}: platform must be 1 to 20`);
      if (!Number.isInteger(Number(r.fare)) || Number(r.fare) < 1 || Number(r.fare) > 999) e.push(`row ${i + 1}: fare must be 1 to 999 rupees`);
      if (!Number.isInteger(Number(r.seats)) || Number(r.seats) < 1 || Number(r.seats) > 99) e.push(`row ${i + 1}: seats must be 1 to 99`);
    });
    return { errors: e, m: e.length ? null : { rows } };
  }

  const CSS = `.nb-wrap{display:flex;flex-direction:column;height:100%;min-height:0}.nb-stage{width:100%;flex:1 1 0;height:0;min-height:0;display:block}.nb-tap{cursor:pointer}`;

  NCA_T.register({
    meta: {
      colour: '#1D4ED8',
      tier: 'easy',
      name: { en: 'Notice board', hi: 'सूचना पट्ट' },
      about: { en: 'A bus board is full of numbers, and every one means something different: which bus, when it leaves, which platform, what the fare is, how many seats. Tap a number and it says what it means.', hi: 'बस के पट्टे पर बहुत सारी संख्याएँ होती हैं, और हर एक का मतलब अलग होता है: कौन-सी बस, कब निकलती है, कौन-सा प्लेटफ़ॉर्म, किराया कितना, कितनी सीटें। किसी संख्या को दबाओ और वह बताएगी उसका मतलब क्या है।' },
      subjects: 'maths 4-6 (what numbers tell us, reading information)',
      config: "{ rows: [{ route: '41', to: 'Market', time: '07:40', platform: 2, fare: 12, seats: 34 }] }",
      targets: ['cell:*'],
      events: ['read'],
      notes: 'Every cell is read straight from the board rows in config, so a tapped number and the sentence about it are the same value.',
    },
    id: 'noticeboard',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys() { return { targets: ['cell:*'], events: ['read'] }; },
    demo: { rows: [{ route: '41', to: 'Market', time: '07:40', platform: 2, fare: 12, seats: 34 }, { route: '7', to: 'Station', time: '08:05', platform: 5, fare: 8, seats: 48 }] },
    mount(root, config, api) {
      const t = (x) => api.t(x);
      const m = analyse(config).m;
      let picked = null;
      let dead = false;

      root.innerHTML = '<div class="nb-wrap"><svg class="nb-stage" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg></div>';
      const wrap = root.querySelector('.nb-wrap');
      const svg = root.querySelector('svg');

      function draw() {
        if (dead) return;
        // The design window is pinned to the phone embed stage (370x421) so a taller or shorter stage can only scale
        // the whole picture, never stretch it or silently shrink the words.
        const W = 370, H = 421;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        const pad = 10, headH = 26, footH = 58;
        const rowsN = m.rows.length;
        const rowH = Math.min(52, (H - headH - footH - 20) / rowsN);
        const widths = [0.11, 0.25, 0.16, 0.14, 0.13, 0.21];
        const colsX = [];
        let acc = pad;
        widths.forEach((w) => { colsX.push(acc); acc += (W - pad * 2) * w; });

        let body = '';
        body += `<rect x="${pad}" y="8" width="${W - pad * 2}" height="${headH}" rx="8" fill="#1D4ED8"/>`;
        COLS.forEach((c, i) => {
          body += `<text x="${(colsX[i] + 4).toFixed(1)}" y="${8 + 17}" font-size="9" font-weight="800" fill="#FFFFFF">${esc(t(HEAD[c]))}</text>`;
        });
        m.rows.forEach((r, ri) => {
          const y = 8 + headH + ri * rowH;
          body += `<rect x="${pad}" y="${y}" width="${W - pad * 2}" height="${rowH - 3}" rx="6" fill="${ri % 2 ? '#F7F5EF' : '#FFFFFF'}" stroke="#E3DAC8" stroke-width="1"/>`;
          COLS.forEach((c, ci) => {
            const key = `cell:${ri}:${c}`;
            const on = picked === key;
            const val = c === 'to' ? r.to : String(r[c]);
            if (on) body += `<rect x="${(colsX[ci] - 1).toFixed(1)}" y="${y + 1}" width="${((W - pad * 2) * widths[ci] - 2).toFixed(1)}" height="${rowH - 5}" rx="5" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="1.6"/>`;
            body += `<g class="nb-tap" data-key="${key}" role="button" tabindex="0" aria-label="${esc(val)}">`;
            body += `<text x="${(colsX[ci] + 4).toFixed(1)}" y="${(y + rowH / 2 + 2).toFixed(1)}" font-size="${c === 'to' ? 11 : 13}" font-weight="${c === 'to' ? 600 : 800}" fill="#1C1B1A">${esc(val)}</text></g>`;
          });
        });

        // The facts plate: three claims computed from the board itself, so the band between the rows and the
        // reading plate is never empty and every line can be checked against the table above it.
        const tableBot = 8 + headH + rowsN * rowH;
        const fy = H - footH;
        const byTime = m.rows.slice().sort((a, b) => String(a.time).localeCompare(String(b.time)));
        const first = byTime[0], last = byTime[byTime.length - 1];
        const cheap = m.rows.slice().sort((a, b) => Number(a.fare) - Number(b.fare))[0];
        const big = m.rows.slice().sort((a, b) => Number(b.seats) - Number(a.seats))[0];
        const facts = [
          T(`First to leave: bus ${first.route} at ${first.time}`, `सबसे पहले: बस ${first.route}, ${first.time} बजे`),
          T(`Last to leave: bus ${last.route} at ${last.time}`, `सबसे बाद में: बस ${last.route}, ${last.time} बजे`),
          T(`Cheapest ticket: ${cheap.fare} rupees on bus ${cheap.route}`, `सबसे सस्ता टिकट: बस ${cheap.route} में ${cheap.fare} रुपये`),
          T(`Most seats: bus ${big.route} with ${big.seats}`, `सबसे ज़्यादा सीटें: बस ${big.route} में ${big.seats}`),
        ];
        const py = tableBot + 12, ph = Math.max(64, fy - 12 - py);
        body += `<rect x="${pad}" y="${py}" width="${W - pad * 2}" height="${ph}" rx="10" fill="#FBF9F4" stroke="#E3DAC8" stroke-width="1"/>`;
        body += `<text x="${pad + 10}" y="${py + 17}" font-size="9" font-weight="800" fill="#8A6A38">${esc(t(T('WHAT THE BOARD SAYS', 'पट्टा क्या कहता है')))}</text>`;
        const step = Math.max(16, Math.min(28, (ph - 52) / facts.length));
        facts.forEach((f, i) => {
          const ly = py + 38 + i * step;
          body += `<circle cx="${pad + 14}" cy="${ly - 4}" r="2.4" fill="#B08A4F"/>`;
          body += `<text x="${pad + 22}" y="${ly}" font-size="11" font-weight="700" fill="#3B3325">${esc(t(f))}</text>`;
        });


        body += `<rect x="${pad}" y="${fy}" width="${W - pad * 2}" height="${footH - 8}" rx="10" fill="#EFF6FF" stroke="#BFDBFE" stroke-width="1.2"/>`;
        if (picked) {
          const [, ri, c] = picked.split(':');
          const r = m.rows[Number(ri)];
          const val = c === 'to' ? r.to : String(r[c]);
          const line = c === 'to' ? t(T(`${r.to} is where bus ${r.route} goes`, `${r.to} वह जगह है जहाँ बस ${r.route} जाती है`))
            : t(T(`The ${t(HEAD[c]).toLowerCase()} ${val} ${t(MEAN[c])}`, `${t(HEAD[c])} ${val} ${t(MEAN[c])}`));
          const words = String(line).split(' ');
          let line1 = '', line2 = '';
          words.forEach((w) => { if ((line1 + ' ' + w).trim().length <= 44) line1 = (line1 + ' ' + w).trim(); else line2 = (line2 + ' ' + w).trim(); });
          body += `<text x="${W / 2}" y="${fy + 20}" font-size="11" font-weight="700" text-anchor="middle" fill="#1E3A8A">${esc(line1)}</text>`;
          if (line2) body += `<text x="${W / 2}" y="${fy + 35}" font-size="11" font-weight="700" text-anchor="middle" fill="#1E3A8A">${esc(line2)}</text>`;
        } else {
          body += `<text x="${W / 2}" y="${fy + 28}" font-size="11" font-weight="700" text-anchor="middle" fill="#1E3A8A">${esc(t(T('tap a number to read what it means', 'किसी संख्या को दबाओ और उसका मतलब पढ़ो')))}</text>`;
        }
        svg.innerHTML = body;
      }

      function tap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        picked = g.getAttribute('data-key');
        const [, ri, c] = picked.split(':');
        api.record(T('Read: ', 'पढ़ा: ') + c + ' ' + m.rows[Number(ri)][c]);
        api.emit('read');
        draw();
      }

      svg.addEventListener('click', tap);
      svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } });
      const ro = new ResizeObserver(() => draw());
      ro.observe(wrap);
      draw();
      return { destroy() { dead = true; ro.disconnect(); svg.removeEventListener('click', tap); }, state() { return { picked }; } };
    },
  });
})();
