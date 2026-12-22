// Template: Atlas. A sketch map of the world or of India, drawn from the template's own geography, with the places a
// chapter talks about standing where they really stand relative to each other. Tap a place and the plate names it and
// says what it is. A lab may give each place one true line of its own in facts.
// Config: { base: 'world' | 'india', show?: [ids], facts?: { id: {en,hi} } }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });

  // --- the world: seven continents as shapes and five oceans as zones, in a 360 x 250 map box ---
  const WORLD = {
    continents: [
      { id: 'north-america', name: T('North America', 'उत्तरी अमेरिका'), d: 'M40 40 C56 24 92 22 112 30 L120 46 L108 60 L96 72 L88 90 L74 82 L60 68 L48 56 Z', lx: 76, ly: 56 },
      { id: 'south-america', name: T('South America', 'दक्षिणी अमेरिका'), d: 'M96 96 L114 100 L120 120 L112 142 L100 166 L92 150 L88 126 L90 108 Z', lx: 102, ly: 132 },
      { id: 'europe', name: T('Europe', 'यूरोप'), d: 'M168 32 L190 26 L198 40 L190 54 L176 58 L166 46 Z', lx: 180, ly: 44 },
      { id: 'africa', name: T('Africa', 'अफ़्रीका'), d: 'M172 68 L198 62 L208 82 L202 106 L190 128 L178 120 L170 96 L164 82 Z', lx: 184, ly: 96 },
      { id: 'asia', name: T('Asia', 'एशिया'), d: 'M202 26 L282 20 L302 38 L294 60 L272 74 L246 80 L222 72 L206 54 Z', lx: 250, ly: 52 },
      { id: 'australia', name: T('Australia', 'ऑस्ट्रेलिया'), d: 'M286 122 L314 118 L320 134 L308 148 L290 142 Z', lx: 300, ly: 136 },
      { id: 'antarctica', name: T('Antarctica', 'अंटार्कटिका'), d: 'M40 218 L320 218 L320 234 L40 234 Z', lx: 180, ly: 229 },
    ],
    oceans: [
      { id: 'pacific', name: T('Pacific Ocean', 'प्रशांत महासागर'), cx: 34, cy: 130, rx: 30, ry: 86, lx: 34, ly: 130 },
      { id: 'atlantic', name: T('Atlantic Ocean', 'अटलांटिक महासागर'), cx: 146, cy: 124, rx: 20, ry: 70, lx: 146, ly: 124 },
      { id: 'indian', name: T('Indian Ocean', 'हिंद महासागर'), cx: 244, cy: 142, rx: 34, ry: 40, lx: 244, ly: 148 },
      { id: 'arctic', name: T('Arctic Ocean', 'आर्कटिक महासागर'), cx: 180, cy: 12, rx: 140, ry: 12, lx: 180, ly: 14 },
      { id: 'southern', name: T('Southern Ocean', 'दक्षिणी महासागर'), cx: 180, cy: 204, rx: 140, ry: 10, lx: 180, ly: 206 },
    ],
  };
  // --- India: outline, rivers, the Himalaya, and the places the chapters name, in a 360 x 430 box ---
  const INDIA = {
    outline: 'M150 40 L166 50 L186 44 L200 54 L196 70 L214 80 L232 92 L248 86 L264 96 L258 108 L240 110 L226 132 L216 156 L206 180 L196 206 L186 236 L176 270 L170 302 L162 332 L154 308 L146 282 L136 254 L124 226 L110 202 L96 182 L82 162 L70 142 L62 122 L58 102 L66 86 L80 74 L94 64 L110 54 L126 46 Z',
    range: { id: 'himalaya', name: T('The Himalaya', 'हिमालय'), d: 'M112 70 Q156 52 198 64 Q230 72 252 92', lx: 176, ly: 62 },
    rivers: [
      { id: 'ganga', name: T('Ganga', 'गंगा'), d: 'M148 96 Q168 110 188 112 Q210 112 226 104', lx: 186, ly: 124 },
      { id: 'brahmaputra', name: T('Brahmaputra', 'ब्रह्मपुत्र'), d: 'M254 96 Q238 110 232 126 Q230 142 238 152', lx: 264, ly: 124 },
      { id: 'indus', name: T('Indus', 'सिंधु'), d: 'M118 62 Q108 82 100 98 Q96 112 104 122', lx: 84, ly: 92 },
      { id: 'narmada', name: T('Narmada', 'नर्मदा'), d: 'M140 152 Q120 154 106 160', lx: 120, ly: 170 },
      { id: 'godavari', name: T('Godavari', 'गोदावरी'), d: 'M150 180 Q172 186 190 182', lx: 172, ly: 196 },
      { id: 'krishna', name: T('Krishna', 'कृष्णा'), d: 'M146 198 Q168 208 188 202', lx: 168, ly: 214 },
      { id: 'kaveri', name: T('Kaveri', 'कावेरी'), d: 'M152 234 Q168 242 180 238', lx: 170, ly: 252 },
    ],
    places: [
      { id: 'delhi', name: T('Delhi', 'दिल्ली'), x: 152, y: 112 },
      { id: 'kolkata', name: T('Kolkata', 'कोलकाता'), x: 226, y: 142 },
      { id: 'chennai', name: T('Chennai', 'चेन्नई'), x: 182, y: 258 },
      { id: 'mumbai', name: T('Mumbai', 'मुंबई'), x: 128, y: 208 },
      { id: 'kanyakumari', name: T('Kanyakumari', 'कन्याकुमारी'), x: 162, y: 330 },
      { id: 'harappa', name: T('Harappa', 'हड़प्पा'), x: 96, y: 78 },
      { id: 'mohenjo-daro', name: T('Mohenjo-daro', 'मोहनजोदड़ो'), x: 86, y: 98 },
      { id: 'lothal', name: T('Lothal', 'लोथल'), x: 112, y: 170 },
      { id: 'dholavira', name: T('Dholavira', 'धोलावीरा'), x: 100, y: 148 },
      { id: 'rakhigarhi', name: T('Rakhigarhi', 'राखीगढ़ी'), x: 140, y: 100 },
    ],
  };
  const all = (base) => (base === 'world' ? WORLD.continents.concat(WORLD.oceans) : [INDIA.range].concat(INDIA.rivers, INDIA.places));

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['base', 'show', 'facts'].includes(k)) e.push('unknown key: ' + k); });
    const base = c.base;
    if (!['world', 'india'].includes(base)) { e.push("base: 'world' or 'india'"); return { errors: e, m: null }; }
    const ids = new Set(all(base).map((x) => x.id));
    if (c.show != null) {
      if (!Array.isArray(c.show) || !c.show.length) e.push('show: a list of ids, or leave it out to label everything');
      else c.show.forEach((id) => { if (!ids.has(id)) e.push(`show: ${id} is not on this map`); });
    }
    if (c.facts != null) {
      if (typeof c.facts !== 'object' || Array.isArray(c.facts)) e.push('facts: an object of id → {en, hi}');
      else Object.keys(c.facts).forEach((id) => {
        if (!ids.has(id)) e.push(`facts: ${id} is not on this map`);
        const f = c.facts[id];
        if (!f || !f.en || !f.hi) e.push(`facts.${id}: needs en and hi`);
      });
    }
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { base, show: c.show || null, facts: c.facts || {} } };
  }

  const CSS = `.at{display:block;width:100%;height:100%;min-height:0}
.at-svg{display:block;width:100%;height:auto;touch-action:manipulation}
.at-svg text{font-family:var(--font-body,system-ui)}
.at-tap{cursor:pointer}
.at-tap:focus-visible{outline:3px solid #FF7A1A;outline-offset:2px;border-radius:8px}`;

  NCA_T.register({
    meta: {
      colour: '#1E3A8A',
      tier: 'easy',
      name: { en: 'Atlas', hi: 'एटलस' },
      about: { en: 'A sketch map of the world or of India with its continents, oceans, rivers and old cities in their real places relative to one another. Tap one and the plate names it and says what it is.', hi: 'दुनिया या भारत का रेखा-नक्शा, जिसमें महाद्वीप, महासागर, नदियाँ और पुराने शहर एक-दूसरे के सापेक्ष अपनी असली जगहों पर हैं। किसी को दबाओ और नीचे की पट्टी उसका नाम और पहचान बताएगी।' },
      subjects: 'social science 6-8 (continents, oceans, rivers, map reading)',
      config: "{ base: 'india', show: ['ganga', 'himalaya'] }",
      targets: ['place:*'],
      events: ['read'],
      notes: 'This is a sketch map: shapes are simplified, but every place sits in its true position relative to the others. The plate reads the place it drew, so a label and a tap cannot disagree.',
    },
    id: 'atlas',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys() { return { targets: ['place:*'], events: ['read'] }; },
    demo: { base: 'india', show: ['ganga', 'himalaya', 'delhi', 'kolkata'] },

    mount(root, config, api) {
      const t = (x) => api.t(x);
      const m = analyse(config).m;
      let picked = null, dead = false;
      root.innerHTML = '<div class="at"><svg class="at-svg" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet" role="group"></svg></div>';
      const wrap = root.querySelector('.at');
      const svg = root.querySelector('svg');

      function draw() {
        if (dead || !m) return;
        // a fixed-aspect design window: the drawing keeps its own proportions at every stage size
        const W = 370, H = 421;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('width', '100%');
        // the map is scaled to fit the window above the plate; the plate then fills whatever is left, so a
        // tall window makes a taller plate instead of leaving a dead band between the map and the words
        // the India drawing ends at about y 340, so the plate follows the art instead of a dead 90 units below it
        const MAPH = m.base === 'world' ? 250 : 340;
        const k = Math.min(W / 360, (H - 72) / MAPH);
        let b = `<rect width="${W}" height="${H}" fill="#DCEFF8"/>`;
        b += `<defs><linearGradient id="atland" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9D9A8"/><stop offset="1" stop-color="#CFB87A"/></linearGradient>
          <linearGradient id="atind" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E6E0A8"/><stop offset="1" stop-color="#C9BE72"/></linearGradient></defs>`;
        const label = (x, y, text, size, colour, anchor) => `<text x="${(x * k).toFixed(1)}" y="${(y * k).toFixed(1)}" font-size="${size}" font-weight="800" fill="${colour}" text-anchor="${anchor || 'middle'}" stroke="#FFFFFF" stroke-width="2.6" paint-order="stroke">${esc(text)}</text><text x="${(x * k).toFixed(1)}" y="${(y * k).toFixed(1)}" font-size="${size}" font-weight="800" fill="${colour}" text-anchor="${anchor || 'middle'}">${esc(text)}</text>`;
        const on = (id) => picked === id;

        if (m.base === 'world') {
          WORLD.oceans.forEach((o) => {
            b += `<g class="at-tap" data-key="place:${o.id}" role="button" tabindex="0" aria-label="${esc(t(o.name))}">`;
            b += `<ellipse cx="${(o.cx * k).toFixed(1)}" cy="${(o.cy * k).toFixed(1)}" rx="${(o.rx * k).toFixed(1)}" ry="${(o.ry * k).toFixed(1)}" fill="${on(o.id) ? 'rgba(255,210,63,.55)' : 'rgba(120,190,220,.35)'}" stroke="${on(o.id) ? '#B45309' : 'none'}" stroke-width="1.6"/></g>`;
          });
          WORLD.continents.forEach((c) => {
            b += `<g class="at-tap" data-key="place:${c.id}" role="button" tabindex="0" aria-label="${esc(t(c.name))}">`;
            b += `<path d="${c.d}" transform="scale(${k.toFixed(4)})" fill="url(#atland)" stroke="${on(c.id) ? '#B3261E' : '#8A6A38'}" stroke-width="${on(c.id) ? 2.4 : 1.4}"/></g>`;
          });
          const show = m.show;
          const names = WORLD.continents.concat(WORLD.oceans);
          names.forEach((x) => {
            if (show && !show.includes(x.id) && !on(x.id)) return;
            b += label(x.lx, x.ly, t(x.name), x.id === 'antarctica' || x.id === 'southern' || x.id === 'arctic' ? 9 : 10, '#3B3325');
          });
        } else {
          b += `<path d="${INDIA.outline}" transform="scale(${k.toFixed(4)})" fill="url(#atind)" stroke="#7A6A2A" stroke-width="1.8"/>`;
          // the Himalaya as a range of peaks along its line
          b += `<g class="at-tap" data-key="place:himalaya" role="button" tabindex="0" aria-label="${esc(t(INDIA.range.name))}">`;
          b += `<path d="${INDIA.range.d}" transform="scale(${k.toFixed(4)})" fill="none" stroke="${on('himalaya') ? '#B3261E' : '#8A6A38'}" stroke-width="${on('himalaya') ? 4 : 3}" stroke-linecap="round"/>`;
          for (let i = 0; i <= 10; i++) {
            const px = 112 + i * 14, py = 70 - Math.sin((i / 10) * Math.PI) * 12;
            b += `<path d="M${(px - 6) * k} ${py * k} L${px * k} ${(py - 11) * k} L${(px + 6) * k} ${py * k} Z" fill="#FFFFFF" stroke="#7A6A2A" stroke-width="1"/>`;
          }
          b += `</g>`;
          INDIA.rivers.forEach((r) => {
            b += `<g class="at-tap" data-key="place:${r.id}" role="button" tabindex="0" aria-label="${esc(t(r.name))}">`;
            b += `<path d="${r.d}" transform="scale(${k.toFixed(4)})" fill="none" stroke="${on(r.id) ? '#B3261E' : '#2E7BB5'}" stroke-width="${on(r.id) ? 4 : 2.6}" stroke-linecap="round" stroke-dasharray="${on(r.id) ? '' : '1 0'}"/>`;
            b += `<path d="${r.d}" transform="scale(${k.toFixed(4)})" fill="none" stroke="transparent" stroke-width="14"/></g>`;
          });
          INDIA.places.forEach((p) => {
            b += `<g class="at-tap" data-key="place:${p.id}" role="button" tabindex="0" aria-label="${esc(t(p.name))}">`;
            b += `<circle cx="${(p.x * k).toFixed(1)}" cy="${(p.y * k).toFixed(1)}" r="${on(p.id) ? 6 : 4.4}" fill="${on(p.id) ? '#B3261E' : '#FFFFFF'}" stroke="#7C2D12" stroke-width="1.6"/></g>`;
          });
          const show = m.show;
          const names = [INDIA.range].concat(INDIA.rivers, INDIA.places);
          names.forEach((x) => {
            if (show && !show.includes(x.id) && !on(x.id)) return;
            // places carry x/y, rivers and the range carry lx/ly: fall back so no label lands at NaN
            b += label(x.lx != null ? x.lx : x.x, x.ly != null ? x.ly : x.y, t(x.name), 10, '#3B3325');
          });
        }
        // the plate: it starts just under the map and runs to the bottom of the window
        const py = Math.min(H - 56, MAPH * k + 8);
        const ph = H - py - 6;
        b += `<rect x="8" y="${(py).toFixed(1)}" width="${W - 16}" height="${(ph).toFixed(1)}" rx="10" fill="#FBF9F4" stroke="#E3DAC8"/>`;
        let line1 = '', line2 = '';
        if (picked) {
          const item = all(m.base).find((x) => x.id === picked);
          line1 = t(item.name);
          const fact = m.facts[picked];
          line2 = fact ? t(fact) : t(T('tap another place to read it', 'दूसरी जगह दबाकर पढ़ो'));
        } else {
          line1 = t(T('tap a place on the map', 'नक्शे पर किसी जगह को दबाओ'));
          line2 = t(T('the name appears here', 'नाम यहाँ दिखेगा'));
        }
        const midY = py + ph / 2;
        b += `<text x="${(W / 2).toFixed(1)}" y="${(midY - 4).toFixed(1)}" font-size="14" font-weight="800" fill="#1E3A8A" text-anchor="middle">${esc(line1)}</text>`;
        const words = String(line2).split(' ');
        const lines = [];
        let cur = '';
        words.forEach((w) => { const nx = cur ? cur + ' ' + w : w; if (nx.length > 40 && cur) { lines.push(cur); cur = w; } else cur = nx; });
        if (cur) lines.push(cur);
        lines.slice(0, 3).forEach((ln, i) => { b += `<text x="${(W / 2).toFixed(1)}" y="${(midY + 14 + i * 15).toFixed(1)}" font-size="12" font-weight="700" fill="#3B3325" text-anchor="middle">${esc(ln)}</text>`; });
        svg.innerHTML = b;
      }

      function tap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        picked = g.getAttribute('data-key').slice(6);
        api.record(T('Looked at: ', 'देखा: ') + picked);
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
