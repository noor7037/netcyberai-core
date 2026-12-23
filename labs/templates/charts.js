// Template: A chart you read. One chart per lab, drawn from the lab's own data array: tally marks in groups of five, a
// pictograph whose icons each stand for the lab's unit (a half icon when a value is not a whole number of units, with
// the key stating what one icon is worth), and a bar chart on a ruled axis whose top is computed from the largest value.
// The question is which row has the most; the child taps that row, so the answer is the chart itself rather than a row
// of answer cards. Every mark, icon and bar height is computed from the values, so the picture and the answer cannot
// drift apart.
// Config: { chart: 'tally' | 'pictograph' | 'bar', title: {en,hi}, data: [{label:{en,hi}, value}], unit, icon, ylabel, ask }
(function () {
  const { esc } = window.NCA_LIB;

  const CSS = `
.chr { display: block; height: 100%; min-height: 0; }
.chr-svg { display: block; width: 100%; height: 100%; max-height: 100%; min-height: 0; touch-action: manipulation; }
.chr-svg text { font-family: var(--font-body, system-ui); }
.chr-tap { cursor: pointer; }
.chr-tap:focus-visible { outline: 3px solid #FF7A1A; outline-offset: 3px; border-radius: 10px; }
`;

  const CHARTS = ['tally', 'pictograph', 'bar'];
  const ICONS = {
    book: 'M-6 -5 h12 v10 h-12 z M0 -5 v10',
    star: 'M0 -7 l2 5 h5 l-4 3 l2 5 l-5 -3 l-5 3 l2 -5 l-4 -3 h5 z',
    apple: 'M0 -6 c4 -2 6 2 5 6 c-1 4 -4 5 -5 5 c-1 0 -4 -1 -5 -5 c-1 -4 1 -8 5 -6 z',
    car: 'M-7 2 h14 l-2 -5 h-10 z',
  };
  const iconPath = (name) => ICONS[name] || ICONS.star;

  NCA_T.register({
    meta: {
      colour: '#1D4ED8',
      tier: 'mid',
      name: { en: 'Read a chart', hi: 'चार्ट पढ़ो' },
      about: { en: 'Tally marks, picture graphs and bars, drawn from the numbers, and one question about them: which row has the most?', hi: 'टैली निशान, चित्र-ग्राफ़ और दंड, संख्याओं से बने हुए, और उन पर एक सवाल: किसकी पंक्ति सबसे ज़्यादा है?' },
      subjects: 'maths 3-8 (data handling, tally, pictograph, bar chart)',
      config: "{ chart: 'tally', data: [{ label: { en: 'Mango' }, value: 8 }], ask: 'max' }",
      targets: ['answer:*', 'again'],
      events: ['answered:right', 'answered:wrong'],
      notes: 'Tally groups, icon counts and bar heights are computed from config.data, and the bar axis top is computed from the largest value, so no chart can show a number its data does not hold. A pictograph draws a half icon when a value is not a whole number of units and states the key.',
    },
    id: 'charts',
    css: CSS,

    validate(c) {
      const e = [];
      if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
      Object.keys(c).forEach((k) => { if (!['chart', 'title', 'data', 'unit', 'icon', 'ylabel', 'ask'].includes(k)) e.push('unknown key: ' + k); });
      if (!CHARTS.includes(c.chart)) e.push("chart: one of 'tally', 'pictograph', 'bar'");
      if (c.ask != null && c.ask !== 'max') e.push("ask: only 'max' is supported");
      if (!Array.isArray(c.data) || c.data.length < 2) e.push('data: at least two rows');
      else {
        c.data.forEach((r, i) => {
          if (!r || typeof r.value !== 'number' || r.value <= 0) e.push('data[' + i + '].value must be a positive number');
          if (!r || !r.label) e.push('data[' + i + '].label is missing');
        });
        const vals = c.data.map((r) => r.value);
        const top = Math.max.apply(null, vals);
        if (vals.filter((v) => v === top).length > 1) e.push('data: one row must have the most, so the question has one answer');
        if (c.chart === 'pictograph') {
          if (typeof c.unit !== 'number' || c.unit <= 0) e.push('unit: a positive number of things per icon');
          if (typeof c.unit === 'number' && top / c.unit > 8) e.push('unit is too small for the largest value (more than 8 icons)');
        }
        if (c.chart === 'tally' && top > 30) e.push('tally values above 30 are too many marks');
      }
      return e;
    },

    keys() {
      return { targets: ['answer:*', 'again'], events: ['answered:right', 'answered:wrong'] };
    },

    demo: { chart: 'tally', ask: 'max', data: [{ label: { en: 'Mango', hi: 'आम' }, value: 8 }, { label: { en: 'Banana', hi: 'केला' }, value: 5 }, { label: { en: 'Apple', hi: 'सेब' }, value: 7 }] },

    mount(root, config, api) {
      const t = (x) => api.t(x);
      const T = (en, hi) => t({ en, hi });
      const cfg = config || {};
      const chart = cfg.chart || 'tally';
      const rows = (cfg.data || []).map((r) => ({ label: r.label, value: r.value }));
      const unit = typeof cfg.unit === 'number' && cfg.unit > 0 ? cfg.unit : 1;
      const icon = cfg.icon || 'star';
      const top = Math.max.apply(null, rows.map((r) => r.value));
      const best = rows.findIndex((r) => r.value === top);
      const S = { done: false, bad: -1, fb: null, fbKind: '' };
      let H = 430, geo = null, dead = false;
      const timers = [];
      const later = (fn, ms) => { const id = setTimeout(() => { if (!dead) fn(); }, ms); timers.push(id); return id; };

      root.innerHTML = `<div class="chr"><svg class="chr-svg" role="group" aria-label="${esc(T('Read a chart', 'चार्ट पढ़ो'))}"></svg></div>`;
      const svg = root.querySelector('svg');
      function stageBox() { const st = (root.closest && root.closest('#stage')) || root; return [st.clientWidth || 0, st.clientHeight || 0]; }
      function sceneH() { const [w, h] = stageBox(); if (w > 40 && h > 40) return Math.max(360, Math.min(720, Math.round((370 * h) / w))); return 430; }
      const wrap = (text, maxW, fs) => { const b2 = Math.max(6, Math.floor(maxW / (fs * 0.56))); const out = []; let cur = ''; String(text).split(/\s+/).forEach((w) => { const nx = cur ? cur + ' ' + w : w; if (nx.length > b2 && cur) { out.push(cur); cur = w; } else cur = nx; }); if (cur) out.push(cur); return out; };
      const defs = (u) => `<defs>
        <linearGradient id="${u}-wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2D3A6"/><stop offset=".6" stop-color="#D8A468"/><stop offset="1" stop-color="#B8814A"/></linearGradient>
        <linearGradient id="${u}-br" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7DFA0"/><stop offset=".55" stop-color="#D9A441"/><stop offset="1" stop-color="#A9761F"/></linearGradient>
        <linearGradient id="${u}-bar" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3B6FD4"/><stop offset="1" stop-color="#1D4ED8"/></linearGradient>
      </defs>`;

      function tallyMark(x, y, h, i) {
        if (i % 5 === 4) return `<line x1="${(x - 14).toFixed(1)}" y1="${(y + h).toFixed(1)}" x2="${(x + 4).toFixed(1)}" y2="${(y - 2).toFixed(1)}" stroke="#1F2937" stroke-width="2.6" stroke-linecap="round"/>`;
        return `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y + h).toFixed(1)}" stroke="#1F2937" stroke-width="2.6" stroke-linecap="round"/>`;
      }

      function rowGlyph(u, r, i, x0, x1, y, rowH) {
        if (chart === 'tally') {
          const h = Math.min(20, rowH * 0.5);
          const gy = y + rowH / 2 - h / 2;
          let g = '';
          for (let k = 0; k < r.value; k++) {
            const grp = Math.floor(k / 5), pos = k % 5;
            g += tallyMark(x0 + 10 + grp * 46 + pos * 8, gy, h, pos);
          }
          return g;
        }
        if (chart === 'pictograph') {
          const full = Math.floor(r.value / unit);
          const half = r.value % unit !== 0;
          const size = Math.min(16, rowH * 0.42);
          const gy = y + rowH / 2;
          let g = '';
          for (let k = 0; k < full; k++) {
            const cx = x0 + 10 + k * (size + 6);
            g += `<path d="${iconPath(icon)}" transform="translate(${cx.toFixed(1)} ${gy.toFixed(1)}) scale(${(size / 12).toFixed(2)})" fill="#1D4ED8" stroke="#123A9E" stroke-width="1" fill-rule="evenodd"/>`;
          }
          if (half) {
            const cx = x0 + 10 + full * (size + 6);
            g += `<g transform="translate(${cx.toFixed(1)} ${gy.toFixed(1)}) scale(${(size / 12).toFixed(2)})"><path d="${iconPath(icon)}" fill="#BFD3F7" stroke="#123A9E" stroke-width="1" fill-rule="evenodd"/><rect x="0" y="-8" width="7" height="16" fill="#1D4ED8" opacity=".9"/></g>`;
          }
          return g;
        }
        // bar
        const bx0 = x0 + 8, bw = (x1 - x0) * 0.62;
        const w = (r.value / geo.axisMax) * bw;
        const bh = Math.min(22, rowH * 0.52);
        // the bar's length carries the question: no value is printed until the row has been answered
        return `<rect x="${bx0.toFixed(1)}" y="${(y + rowH / 2 - bh / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="url(#${u}-bar)"/>
          ${S.done ? `<text x="${(bx0 + w + 6).toFixed(1)}" y="${(y + rowH / 2 + 5).toFixed(1)}" font-size="11" font-weight="800" fill="#1E3A8A">${r.value}</text>` : ''}`;
      }

      function draw() {
        if (dead) return;
        H = sceneH();
        const W = 370, plateTop = 4, plateH = 54, keyH = 46;
        geo = { W, H, plateTop, plateH, keyTop: H - keyH };
        const u = 'chr' + (draw.uid || (draw.uid = Math.random() * 1e6 | 0));
        const y0 = plateTop + plateH + 8, y1 = geo.keyTop - 8;
        const bandH = Math.max(140, y1 - y0);
        // the axis top for a bar chart, a round number a little above the largest value
        const step = top <= 10 ? 2 : top <= 20 ? 5 : top <= 50 ? 10 : 20;
        geo.axisMax = Math.ceil((top * 1.15) / step) * step;
        const n = Math.max(1, rows.length);
        const keyH2 = chart === 'pictograph' ? 34 : 0;
        const titleH = 26;
        const rowH = Math.min(64, (bandH - keyH2 - titleH - 10) / n);
        const tableTop = y0 + titleH + 6;
        const labelW = 104;
        const x0 = 14 + labelW, x1 = W - 20;
        let body = '';
        // the chart's own caption, in the lab's words
        if (cfg.title) {
          const tl = wrap(T(cfg.title.en, cfg.title.hi), W - 30, 11.5);
          body += `<text x="${W / 2}" y="${(y0 + 13).toFixed(1)}" font-size="11.5" font-weight="800" text-anchor="middle" fill="#1E3A8A">${esc(tl[0])}</text>`;
        }
        if (chart === 'bar') {
          // the axis, ruled and numbered, behind the rows
          const ax = x0 + 8, bw = (x1 - x0) * 0.62;
          for (let v = 0; v <= geo.axisMax; v += step) {
            const gx = ax + (v / geo.axisMax) * bw;
            body += `<line x1="${gx.toFixed(1)}" y1="${tableTop.toFixed(1)}" x2="${gx.toFixed(1)}" y2="${(tableTop + rowH * n).toFixed(1)}" stroke="#CBD5E1" stroke-width="1"/>`;
            body += `<text x="${gx.toFixed(1)}" y="${(tableTop + rowH * n + 13).toFixed(1)}" font-size="9" font-weight="700" text-anchor="middle" fill="#475569">${v}</text>`;
          }
        }
        rows.forEach((r, i) => {
          const y = tableTop + i * rowH;
          const picked = S.done && i === best;
          const bad = S.bad === i;
          body += `<g class="chr-tap" data-key="answer:${i}" role="button" tabindex="0" aria-label="${esc(T(r.label.en, r.label.hi))}">
            <rect x="10" y="${(y + 2).toFixed(1)}" width="${W - 24}" height="${(rowH - 4).toFixed(1)}" rx="8" fill="${picked ? '#E7F3F1' : bad ? '#FDECEA' : '#FFFDF7'}" stroke="${picked ? '#0F766E' : bad ? '#B3261E' : '#DCD3BF'}" stroke-width="${picked || bad ? 2 : 1.2}"/>
            <text x="${(10 + labelW - 10).toFixed(1)}" y="${(y + rowH / 2 + 4).toFixed(1)}" font-size="11.5" font-weight="800" text-anchor="end" fill="#3B2412">${esc(T(r.label.en, r.label.hi))}</text>
            ${rowGlyph(u, r, i, x0, x1, y, rowH)}
            ${picked ? `<text x="${(W - 22).toFixed(1)}" y="${(y + rowH / 2 + 4).toFixed(1)}" font-size="11" font-weight="800" text-anchor="end" fill="#0F766E">${esc(T('most: ' + r.value, 'सबसे ज़्यादा: ' + r.value))}</text>` : ''}
          </g>`;
        });
        // the pictograph key, which the picture needs to be readable at all
        if (chart === 'pictograph') {
          const ky = tableTop + rowH * n + 10;
          body += `<g aria-label="${esc(T('key', 'कुंजी'))}">
            <path d="${iconPath(icon)}" transform="translate(${(W / 2 - 46).toFixed(1)} ${(ky + 12).toFixed(1)}) scale(1.15)" fill="#1D4ED8" stroke="#123A9E" stroke-width="1" fill-rule="evenodd"/>
            <text x="${(W / 2 - 30).toFixed(1)}" y="${(ky + 17).toFixed(1)}" font-size="11.5" font-weight="800" fill="#1E3A8A">${esc(T('1 picture = ' + unit, '1 चित्र = ' + unit))}</text></g>`;
        }
        const hs = S.fb || (S.done
          ? { head: T(rows[best].label.en + ' has the most: ' + top, rows[best].label.hi + ' सबसे ज़्यादा: ' + top), sub: chart === 'pictograph' ? T(top + ' is ' + (top / unit) + ' pictures of ' + unit, top + ' यानी ' + unit + ' के ' + (top / unit) + ' चित्र') : chart === 'bar' ? T('the tallest bar, read against the axis', 'सबसे ऊँचा दंड, अक्ष पर पढ़ो') : T('count the groups of five, then the ones left over', 'पाँच-पाँच के झुंड गिनो, फिर बचे हुए') }
          : { head: T('Which row has the most?', 'किस पंक्ति में सबसे ज़्यादा है?'), sub: chart === 'tally' ? T('tap the row with the longest tally', 'सबसे लंबी टैली वाली पंक्ति पर टैप करो') : chart === 'pictograph' ? T('tap the row with the most pictures', 'सबसे ज़्यादा चित्रों वाली पंक्ति पर टैप करो') : T('tap the row with the longest bar', 'सबसे लंबे दंड वाली पंक्ति पर टैप करो') });
        const edge = S.done ? '#0F766E' : S.fbKind === 'bad' ? '#B3261E' : '#1D4ED8';
        const face = S.done ? '#0F766E' : S.fbKind === 'bad' ? '#B3261E' : '#1E3A8A';
        const hl = wrap(hs.head, W - 34, 13);
        const sl = wrap(hs.sub, W - 30, 11);
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        svg.innerHTML = `${defs(u)}
          <rect x="6" y="${plateTop}" width="${W - 12}" height="${plateH}" rx="10" fill="#F4F7FF" stroke="${edge}" stroke-width="1.8"/>
          ${hl.slice(0, 2).map((ln, q) => `<text x="${W / 2}" y="${plateTop + (hl.length > 1 ? 19 : 24) + q * 15}" font-size="13.5" font-weight="800" text-anchor="middle" fill="${face}">${esc(ln)}</text>`).join('')}
          ${sl.slice(0, 2).map((ln, q) => `<text x="${W / 2}" y="${plateTop + (hl.length > 1 ? 47 : 41) + q * 12}" font-size="11" font-weight="700" text-anchor="middle" fill="#475569">${esc(ln)}</text>`).join('')}
          ${body}
          <text x="16" y="${geo.keyTop + 28}" font-size="10" font-weight="800" fill="#6B6152">${esc(chart === 'tally' ? T('tally chart', 'टैली चार्ट') : chart === 'pictograph' ? T('picture graph', 'चित्र-ग्राफ़') : T('bar chart', 'दंड चार्ट'))}</text>
          <g class="chr-tap" data-key="again" role="button" tabindex="0">
            <rect x="${W - 112}" y="${geo.keyTop + 6}" width="100" height="34" rx="8" fill="url(#${u}-wd)" stroke="#8A5A2B" stroke-width="1.6"/>
            <text x="${W - 62}" y="${geo.keyTop + 29}" font-size="13" font-weight="800" text-anchor="middle" fill="#3B2412">${esc(T('again', 'फिर'))}</text>
          </g>`;
      }

      function answer(i) {
        if (S.done) return;
        if (!api.allowed('answer:*')) { api.nudge(); return; }
        if (i === best) {
          S.done = true; S.bad = -1; S.fb = null; S.fbKind = '';
          api.record(T('Chose ' + rows[best].label.en + ', the most', 'सबसे ज़्यादा वाली पंक्ति चुनी'));
          api.emit('answered:right');
          api.celebrate();
          draw();
          return;
        }
        S.bad = i; S.fbKind = 'bad';
        S.fb = { head: T('Not that row', 'वह पंक्ति नहीं'), sub: chart === 'tally' ? T('count each row in fives and compare the marks', 'हर पंक्ति को पाँच-पाँच में गिनकर निशानों की तुलना करो') : chart === 'pictograph' ? T('count the pictures in each row, then use the key', 'हर पंक्ति के चित्र गिनो, फिर कुंजी का उपयोग करो') : T('the longest bar reaches furthest along the axis', 'सबसे लंबा दंड अक्ष पर सबसे दूर जाता है') };
        draw(); api.emit('answered:wrong');
        later(() => { S.bad = -1; S.fb = null; S.fbKind = ''; draw(); }, 1600);
      }

      function again() {
        S.done = false; S.bad = -1; S.fb = null; S.fbKind = '';
        draw();
      }

      const keyOf = (ev) => { const el = ev.target && ev.target.closest ? ev.target.closest('[data-key]') : null; return el ? el.getAttribute('data-key') : null; };
      const tap = (k) => {
        if (dead) return;
        if (k === 'again') { if (!api.allowed('again')) { api.nudge(); return; } again(); return; }
        if (k.startsWith('answer:')) { answer(parseInt(k.slice(7), 10)); return; }
      };
      const onDown = (ev) => { const k = keyOf(ev); if (!k) return; ev.preventDefault(); tap(k); };
      const onKey = (ev) => { if (ev.key !== 'Enter' && ev.key !== ' ' && ev.key !== 'Spacebar') return; const k = keyOf(ev); if (!k) return; ev.preventDefault(); tap(k); };
      svg.addEventListener('pointerdown', onDown);
      svg.addEventListener('keydown', onKey);
      let ro = null, lastW = 0, lastH = 0, timer = null;
      const reflow = () => { if (dead) return; const [w, h] = stageBox(); if (Math.abs(w - lastW) > 6 || Math.abs(h - lastH) > 6) { lastW = w; lastH = h; draw(); } };
      if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(reflow, 60); }); ro.observe(svg.parentNode || root); }
      const b0 = stageBox(); lastW = b0[0]; lastH = b0[1];
      draw();
      later(draw, 140);
      later(draw, 420);
      return { destroy() { dead = true; timers.forEach(clearTimeout); clearTimeout(timer); if (ro) ro.disconnect(); svg.removeEventListener('pointerdown', onDown); svg.removeEventListener('keydown', onKey); } };
    },
  });
})();
