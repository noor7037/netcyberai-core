// Template: Map board. A hand-drawn map of a real small place, with the five parts every map needs (title, key,
// scale bar, north arrow, grid) as the things you can tap, so a child learns the parts by finding them on a map rather
// than by reading a list. In scale mode the map is drawn to its own scale bar, and any two places you tap give the
// distance worked out from the same ground coordinates the drawing used. In grid mode the map is a playground with a
// lettered and numbered grid, and tapping a cell names whatever stands in it.
// Config: { mode: 'parts' | 'scale' | 'grid', title, unit?, metres?: [{ id, name, x, y }], cells?: [{ id, at, name }] }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['mode', 'title', 'metres', 'cells', 'ask'].includes(k)) e.push('unknown key: ' + k); });
    const mode = c.mode == null ? 'parts' : c.mode;
    if (!['parts', 'scale', 'grid'].includes(mode)) e.push("mode: 'parts', 'scale' or 'grid'");
    if (!c.title || typeof c.title !== 'object' || !c.title.en || !c.title.hi) e.push('title needs en and hi');
    if (mode === 'scale') {
      const pts = c.metres;
      if (!Array.isArray(pts) || pts.length < 3 || pts.length > 6) { e.push('metres: 3 to 6 places with x and y in metres'); return { errors: e, m: null }; }
      pts.forEach((p, i) => {
        if (!/^[a-z][a-z0-9-]{1,20}$/.test(String(p.id || ''))) e.push(`metres ${i + 1}: id must be lowercase letters, digits or -`);
        if (!p.name || !p.name.en || !p.name.hi) e.push(`metres ${i + 1}: name needs en and hi`);
        if (typeof p.x !== 'number' || p.x < 0 || p.x > 60) e.push(`metres ${i + 1}: x must be 0 to 60 metres`);
        if (typeof p.y !== 'number' || p.y < 0 || p.y > 40) e.push(`metres ${i + 1}: y must be 0 to 40 metres`);
      });
    }
    if (mode === 'grid') {
      const cells = c.cells;
      if (!Array.isArray(cells) || cells.length < 4 || cells.length > 9) { e.push('cells: 4 to 9 things on the map'); return { errors: e, m: null }; }
      const seen = new Set();
      cells.forEach((q, i) => {
        if (!/^[A-D][1-4]$/.test(String(q.at || ''))) e.push(`cells ${i + 1}: at must look like A1, B3, C2`);
        else if (seen.has(q.at)) e.push(`cells ${i + 1}: two things in ${q.at}`);
        else seen.add(q.at);
        if (!q.name || !q.name.en || !q.name.hi) e.push(`cells ${i + 1}: name needs en and hi`);
      });
    }
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { mode, title: c.title, metres: c.metres, cells: c.cells } };
  }

  // The stage is a definite-height box on a phone (engine: #stage is a flex row of the player), so the SVG takes the
  // stage's height and derives its width from the drawing's own 370x421 proportions, exactly as map.js does. With
  // `width:100%;height:auto` the box was 350 wide while the drawing inside it was 221 wide, and max-height clamped the
  // height after the width had already fixed it: the box stopped being the drawing. Centring keeps the letterbox even
  // when the stage is wider than the drawing. (18 Dec 2026)
  const CSS = `.mb{display:flex;align-items:center;justify-content:center;width:100%;height:100%;min-height:0}
.mb-svg{display:block;height:100%;width:auto;max-width:100%;max-height:100%;touch-action:manipulation}
.mb-svg text{font-family:var(--font-body,system-ui)}
.mb-tap{cursor:pointer}
.mb-tap:focus-visible{outline:3px solid #FF7A1A;outline-offset:2px;border-radius:8px}`;

  NCA_T.register({
    meta: {
      colour: '#B45309',
      tier: 'easy',
      name: { en: 'Map board', hi: 'नक्शा पट्टा' },
      about: { en: 'A map of a small place with the five parts every map needs: a title, a key, a scale, a north arrow and a grid. Tap each part to learn its job, measure between two places with the scale bar, or read a grid reference.', hi: 'किसी छोटी जगह का नक्शा, जिस पर हर नक्शे के पाँच हिस्से हैं: शीर्षक, संकेत, पैमाना, उत्तर दिशा और ग्रिड। हर हिस्से को दबाकर उसका काम जानो, पैमाने से दो जगहों के बीच नापो, या ग्रिड से जगह पढ़ो।' },
      subjects: 'social science 5-8 (parts of a map, scale, grid references)',
      config: "{ mode: 'parts', title: { en: 'Our playground', hi: 'हमारा मैदान' } }",
      targets: ['part:*', 'cell:*', 'point:*'],
      events: ['read', 'picked', 'measured'],
      notes: 'In scale mode the drawing is made from the ground coordinates in metres and the scale bar is drawn at the same factor, so a measured distance is the real distance between the places. In grid mode a cell names only the thing the config puts there.',
    },
    id: 'mapboard',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys(c) {
      const mode = (c && c.mode) || 'parts';
      if (mode === 'scale') return { targets: ['point:*'], events: ['picked', 'measured'] };
      if (mode === 'grid') return { targets: ['cell:*'], events: ['read'] };
      return { targets: ['part:*'], events: ['read'] };
    },
    demo: { mode: 'parts', title: { en: 'Our playground', hi: 'हमारा मैदान' } },

    mount(root, config, api) {
      const t = (x) => api.t(x);
      const m = analyse(config).m;
      let picked = null, prev = null, dead = false;
      // The one scale that matters is the one the browser actually paints with. For a preserveAspectRatio="meet"
      // drawing that is the uniform scale on the SVG's own CTM, and it is smaller than the box implies whenever the
      // box is a different shape from the drawing: a 350x250 stage drew the 370x421 map at 0.595 while the box width
      // alone said 0.946, so an 11-unit label painted at 6.5px instead of 11. Take it from the CTM, and fall back to
      // min(boxW/vbW, boxH/vbH) - the same number by hand - if the CTM is not available yet. (18 Dec 2026)
      function paintScale(box) {
        const c = svg.getScreenCTM();
        if (c) { const s = Math.hypot(c.a, c.b); if (s > 0 && isFinite(s)) return s; }
        const vb = (svg.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
        if (!box.width || !box.height || !vb[2] || !vb[3]) return 0;
        return Math.min(box.width / vb[2], box.height / vb[3]);
      }
      function fitLabels() {
        const box = svg.getBoundingClientRect();
        // Read the width from the element's own viewBox: W and H are consts inside draw(), so a guard that tested W
        // here threw a ReferenceError on the very name it was meant to protect, and the whole template failed to mount.
        const vb = (svg.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
        const W = vb[2];
        if (!box.width || !W) return;
        const k = paintScale(box);
        if (!k) return;
        svg.querySelectorAll('text').forEach((el) => {
          const declared = parseFloat(el.getAttribute('font-size') || '0');
          if (!declared) return;
          el.setAttribute('font-size', (Math.max(11, declared) / k).toFixed(2));
          const sw = parseFloat(el.getAttribute('stroke-width') || '0');
          if (sw) el.setAttribute('stroke-width', (sw / k).toFixed(2));
        });
      }
      root.innerHTML = '<div class="mb"><svg class="mb-svg" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet" role="group"></svg></div>';
      const wrap = root.querySelector('.mb');
      const svg = root.querySelector('svg');

      function draw() {
        if (dead || !m) return;
        // a fixed-aspect design window: the drawing keeps its own proportions at every stage size
        const W = 370, H = 421;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('width', '100%');
        const wrapT = (text, max) => {
          const words = String(text).split(' ');
          const lines = [];
          let cur = '';
          words.forEach((w) => { const nx = cur ? cur + ' ' + w : w; if (nx.length > max && cur) { lines.push(cur); cur = w; } else cur = nx; });
          if (cur) lines.push(cur);
          return lines;
        };
        let b = `<rect width="${W}" height="${H}" fill="#FFFDF7"/>`;
        b += `<defs><linearGradient id="mbgrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D8EFC9"/><stop offset="1" stop-color="#B7DFA2"/></linearGradient>
          <linearGradient id="mbwater" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#BFE6F5"/><stop offset="1" stop-color="#79BEDC"/></linearGradient></defs>`;
        const top = 8, mapX = 10, mapW = W - 20;
        // the title strip
        const titleOn = picked === 'part:title';
        b += `<rect x="${mapX}" y="${top}" width="${mapW}" height="26" rx="6" fill="${titleOn ? '#FDE68A' : '#F3EADB'}" stroke="#B08A4F"/>`;
        b += `<g class="mb-tap" data-key="part:title" role="button" tabindex="0" aria-label="title"><text x="${W / 2}" y="${top + 17}" font-size="13" font-weight="800" fill="#7A5A2A" text-anchor="middle">${esc(t(m.title))}</text></g>`;
        // the map body
        const plateH = 66, my = top + 32, mh = H - my - 12 - plateH - 8;
        b += `<rect x="${mapX}" y="${my}" width="${mapW}" height="${mh}" rx="10" fill="url(#mbgrass)" stroke="#7FA86A" stroke-width="1.4"/>`;

        if (m.mode === 'scale') {
          const pts = m.metres;
          const maxX = Math.max.apply(null, pts.map((p) => p.x)), maxY = Math.max.apply(null, pts.map((p) => p.y));
          const pad = 22;
          const k = Math.min((mapW - pad * 2) / Math.max(20, maxX), (mh - pad * 2) / Math.max(14, maxY));
          const px = (p) => mapX + pad + p.x * k, py = (p) => my + mh - pad - p.y * k;
          b += `<rect x="${mapX + 4}" y="${my + 4}" width="${mapW - 8}" height="${mh - 8}" rx="8" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-dasharray="7 5"/>`;
          pts.forEach((p) => {
            const on = picked === p.id, x = px(p), y = py(p);
            b += `<g class="mb-tap" data-key="point:${p.id}" role="button" tabindex="0" aria-label="${esc(t(p.name))}">`;
            b += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${on ? 10 : 8}" fill="#FFFFFF" stroke="#B3261E" stroke-width="2"/>`;
            b += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" fill="#B3261E"/>`;
            b += `<text x="${(x + 12).toFixed(1)}" y="${(y + 4).toFixed(1)}" font-size="12" font-weight="800" fill="#1C1B1A" stroke="#FFFFFF" stroke-width="2.6" paint-order="stroke">${esc(t(p.name))}</text>`;
            b += `<text x="${(x + 12).toFixed(1)}" y="${(y + 4).toFixed(1)}" font-size="12" font-weight="800" fill="#1C1B1A">${esc(t(p.name))}</text></g>`;
          });
          // the scale bar: 10 metres of the ground, at the same factor as the drawing
          const barM = 10, barPx = barM * k;
          const bx = mapX + 12, by = my + mh - 12;
          b += `<rect x="${bx - 6}" y="${by - 18}" width="${barPx + 12}" height="24" rx="5" fill="#FFFDF7" opacity=".9"/>`;
          b += `<line x1="${bx}" y1="${by - 6}" x2="${(bx + barPx).toFixed(1)}" y2="${by - 6}" stroke="#1C1B1A" stroke-width="2.4"/>`;
          b += `<line x1="${bx}" y1="${by - 11}" x2="${bx}" y2="${by - 1}" stroke="#1C1B1A" stroke-width="2.4"/>`;
          b += `<line x1="${(bx + barPx).toFixed(1)}" y1="${by - 11}" x2="${(bx + barPx).toFixed(1)}" y2="${by - 1}" stroke="#1C1B1A" stroke-width="2.4"/>`;
          b += `<text x="${(bx + barPx / 2).toFixed(1)}" y="${by - 10}" font-size="11" font-weight="800" fill="#1C1B1A" text-anchor="middle">${barM} m</text>`;
        } else if (m.mode === 'grid') {
          const cols = 4, rows = 4, gw = (mapW - 24) / cols, gh = (mh - 24) / rows, gx = mapX + 12, gy = my + 12;
          for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
            const key = 'cell:' + 'ABCD'[c] + (r + 1);
            const on = picked === key;
            b += `<g class="mb-tap" data-key="${key}" role="button" tabindex="0" aria-label="${'ABCD'[c]}${r + 1}">`;
            b += `<rect x="${(gx + c * gw).toFixed(1)}" y="${(gy + r * gh).toFixed(1)}" width="${gw.toFixed(1)}" height="${gh.toFixed(1)}" fill="${on ? '#FDE68A' : 'rgba(255,255,255,.45)'}" stroke="#7FA86A" stroke-width="1"/>`;
            b += `<text x="${(gx + c * gw + 4).toFixed(1)}" y="${(gy + r * gh + 12).toFixed(1)}" font-size="9" font-weight="700" fill="#5B7A4A">${'ABCD'[c]}${r + 1}</text></g>`;
          }
          (m.cells || []).forEach((q) => {
            const c = 'ABCD'.indexOf(q.at[0]), r = Number(q.at[1]) - 1;
            const x = gx + c * gw + gw / 2, y = gy + r * gh + gh / 2 + 6;
            b += `<circle cx="${x.toFixed(1)}" cy="${(y - 6).toFixed(1)}" r="6" fill="#B3261E" opacity=".85"/>`;
            b += `<text x="${x.toFixed(1)}" y="${(y + 10).toFixed(1)}" font-size="10" font-weight="700" fill="#1C1B1A" text-anchor="middle">${esc(t(q.name))}</text>`;
          });
        } else {
          // parts mode: a drawn playground with the five parts of a map
          b += `<path d="M${mapX + 18} ${my + mh - 22} Q ${mapX + mapW * 0.35} ${my + mh * 0.45} ${mapX + mapW - 18} ${my + 30}" fill="none" stroke="#E7D9BE" stroke-width="9"/>`;
          b += `<path d="M${mapX + 18} ${my + mh - 22} Q ${mapX + mapW * 0.35} ${my + mh * 0.45} ${mapX + mapW - 18} ${my + 30}" fill="none" stroke="#C9B79A" stroke-width="1.4" stroke-dasharray="5 5"/>`;
          b += `<rect x="${mapX + mapW * 0.56}" y="${my + 26}" width="${mapW * 0.3}" height="${mh * 0.22}" rx="4" fill="#F6E3C4" stroke="#B08A4F"/>`;
          b += `<rect x="${mapX + 16}" y="${my + mh * 0.56}" width="${mapW * 0.26}" height="${mh * 0.2}" rx="8" fill="url(#mbwater)" stroke="#4E93B5"/>`;
          [0.2, 0.42, 0.72].forEach((f, i) => { b += `<circle cx="${(mapX + mapW * f).toFixed(1)}" cy="${(my + mh * (0.3 + i * 0.16)).toFixed(1)}" r="7" fill="#4E9A3F"/><rect x="${(mapX + mapW * f - 1.4).toFixed(1)}" y="${(my + mh * (0.3 + i * 0.16)).toFixed(1)}" width="2.8" height="8" fill="#7A5A2A"/>`; });
          // north arrow (tap target)
          const nx = mapX + mapW - 26, ny = my + mh - 30;
          b += `<g class="mb-tap" data-key="part:north" role="button" tabindex="0" aria-label="north arrow">`;
          b += `<circle cx="${nx}" cy="${ny}" r="14" fill="${picked === 'part:north' ? '#FDE68A' : '#FFFFFF'}" stroke="#7C2D12" stroke-width="1.4"/>`;
          b += `<path d="M${nx} ${ny - 9} l5 14 l-5 -4 l-5 4 z" fill="#B3261E"/>`;
          b += `<text x="${nx}" y="${ny + 22}" font-size="10" font-weight="800" fill="#7C2D12" text-anchor="middle">N</text></g>`;
          // key (tap target)
          const kx = mapX + 12, ky = my + 12;
          b += `<g class="mb-tap" data-key="part:key" role="button" tabindex="0" aria-label="key">`;
          b += `<rect x="${kx}" y="${ky}" width="96" height="46" rx="5" fill="${picked === 'part:key' ? '#FDE68A' : '#FFFFFF'}" stroke="#7C2D12" stroke-width="1.3"/>`;
          b += `<circle cx="${kx + 12}" cy="${ky + 15}" r="4" fill="#4E9A3F"/><text x="${kx + 22}" y="${ky + 18}" font-size="9" font-weight="700" fill="#1C1B1A">${esc(t(T('tree', 'पेड़')))}</text>`;
          b += `<rect x="${kx + 7}" y="${ky + 27}" width="10" height="8" rx="2" fill="#F6E3C4" stroke="#B08A4F"/><text x="${kx + 22}" y="${ky + 35}" font-size="9" font-weight="700" fill="#1C1B1A">${esc(t(T('school', 'स्कूल')))}</text></g>`;
          // scale bar (tap target)
          const sx = mapX + mapW * 0.46, sy = my + mh - 14;
          b += `<g class="mb-tap" data-key="part:scale" role="button" tabindex="0" aria-label="scale">`;
          b += `<rect x="${sx - 6}" y="${sy - 14}" width="86" height="22" rx="4" fill="${picked === 'part:scale' ? '#FDE68A' : 'rgba(255,255,255,.8)'}"/>`;
          b += `<line x1="${sx}" y1="${sy}" x2="${sx + 66}" y2="${sy}" stroke="#1C1B1A" stroke-width="2.4"/>`;
          b += `<line x1="${sx}" y1="${sy - 5}" x2="${sx}" y2="${sy + 5}" stroke="#1C1B1A" stroke-width="2.4"/>`;
          b += `<line x1="${sx + 66}" y1="${sy - 5}" x2="${sx + 66}" y2="${sy + 5}" stroke="#1C1B1A" stroke-width="2.4"/>`;
          b += `<text x="${sx + 33}" y="${sy - 5}" font-size="9" font-weight="800" fill="#1C1B1A" text-anchor="middle">10 m</text></g>`;
          // grid lines (tap target = the grid itself, on its top edge)
          b += `<g class="mb-tap" data-key="part:grid" role="button" tabindex="0" aria-label="grid">`;
          for (let i = 1; i < 4; i++) b += `<line x1="${(mapX + (mapW * i) / 4).toFixed(1)}" y1="${my}" x2="${(mapX + (mapW * i) / 4).toFixed(1)}" y2="${my + mh}" stroke="${picked === 'part:grid' ? '#B3261E' : 'rgba(124,45,18,.28)'}" stroke-width="1" stroke-dasharray="3 4"/>`;
          for (let i = 1; i < 3; i++) b += `<line x1="${mapX}" y1="${(my + (mh * i) / 3).toFixed(1)}" x2="${mapX + mapW}" y2="${(my + (mh * i) / 3).toFixed(1)}" stroke="${picked === 'part:grid' ? '#B3261E' : 'rgba(124,45,18,.28)'}" stroke-width="1" stroke-dasharray="3 4"/>`;
          b += `</g>`;
        }

        // the plate
        const py = my + mh + 10, ph = H - py - 8;
        b += `<rect x="${mapX + 14}" y="${py}" width="${mapW - 28}" height="${ph}" rx="10" fill="#FFF8E8" stroke="#E3DAC8"/>`;
        const SAY = {
          'part:title': T('The title says what the map is of, so you know before you read anything else.', 'शीर्षक बताता है नक्शा किस चीज़ का है, इसलिए बाक़ी कुछ पढ़ने से पहले पता चल जाता है।'),
          'part:key': T('The key tells what each small sign stands for.', 'संकेत बताता है कि हर छोटा चिह्न किस चीज़ के लिए है।'),
          'part:scale': T('The scale bar turns a length on the map into a real distance on the ground.', 'पैमाना नक्शे की लंबाई को ज़मीन की असली दूरी में बदलता है।'),
          'part:north': T('The north arrow shows which way is north, so every other direction follows.', 'उत्तर दिशा का तीर बताता है उत्तर किस तरफ़ है, बाक़ी दिशाएँ उसी से तय होती हैं।'),
          'part:grid': T('The grid lets you give a place a name like B3 instead of describing it.', 'ग्रिड की मदद से किसी जगह को बताने के बजाय B3 जैसा नाम दे सकते हो।'),
        };
        // The plate's words are wrapped to a character count, and the label floor scales the glyphs up when the drawing
        // is small: 46 characters at 11 rendered px on a 221-wide drawing ran off both sides of the plate. Budget the
        // characters from the same painted scale the labels use, so the line always fits the plate it sits in.
        const plateChars = (() => {
          const k = paintScale(svg.getBoundingClientRect()) || 1;
          const em = 11 / k;
          return Math.max(18, Math.floor((mapW - 44) / (em * 0.56)));
        })();
        let line1 = '', line2 = '', line3 = '';
        if (m.mode === 'parts') {
          const txt = picked && SAY[picked] ? t(SAY[picked]) : t(T('tap the title, the key, the scale, the north arrow or the grid', 'शीर्षक, संकेत, पैमाना, उत्तर दिशा या ग्रिड को दबाओ'));
          const ls = wrapT(txt, plateChars);
          line1 = ls[0] || ''; line2 = ls[1] || ''; line3 = ls[2] || '';
        } else if (m.mode === 'scale') {
          if (picked && prev) {
            const p = m.metres.find((x) => x.id === picked);
            const from = m.metres.find((x) => x.id === prev);
            const dx = p.x - from.x, dy = p.y - from.y;
            const d = Math.round(Math.sqrt(dx * dx + dy * dy));
            line1 = `${t(from.name)} → ${t(p.name)}`;
            line2 = t(T(`${d} metres on the ground`, `ज़मीन पर ${d} मीटर`));
          } else line1 = t(T('tap two places to measure between them', 'दो जगहों को दबाओ और उनके बीच नापो'));
        } else {
          if (picked) {
            const q = (m.cells || []).find((x) => 'cell:' + x.at === picked);
            line1 = q ? `${picked.slice(5)}: ${t(q.name)}` : picked.slice(5);
          } else line1 = t(T('tap a cell to see what stands in it', 'किसी खाने को दबाओ और देखो उसमें क्या है'));
        }
        const all = [line1, line2, line3].filter(Boolean);
        all.slice(0, 3).forEach((ln, i) => {
          b += `<text x="${W / 2}" y="${(py + 20 + i * 15).toFixed(1)}" font-size="${i === 0 ? 12 : 11}" font-weight="${i === 0 ? 800 : 700}" fill="${i === 0 ? '#7A5A2A' : '#3B3325'}" text-anchor="middle">${esc(ln)}</text>`;
        });
        svg.innerHTML = b;
        // The labels are declared in the pixels of a drawing laid out for a taller box than the one it is given, and the
        // SVG scales them with the viewBox, so a 9px label drew 4px on a 370-wide stage and a 13px title drew 7px.
        // Rewrite every label's size in user units from the drawing's actual scale: it renders at its declared size
        // where that is already 11px or more, and at 11px everywhere else, whatever the stage height. (18 Dec 2026)
        fitLabels();
      }

      function tap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const key = g.getAttribute('data-key');
        if (m.mode === 'scale') {
          const id = key.slice(6);
          if (picked && picked !== id) { prev = picked; api.record(T('Measured: ', 'नापा: ') + prev + ' to ' + id); picked = id; api.emit('measured'); }
          else { picked = id; api.record(T('Picked: ', 'चुना: ') + id); api.emit('picked'); }
        } else {
          picked = key;
          api.record(T('Read: ', 'पढ़ा: ') + key);
          api.emit('read');
        }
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
