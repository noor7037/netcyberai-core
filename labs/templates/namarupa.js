// Template: Nama-rupa. Pictures and their Sanskrit names. Tap a picture and its name appears with the ending that
// decides its gender: a word ending in ah is masculine, in aa feminine, in am neuter. The gender is computed from the
// word's own last letter, so the plate and the ending cannot disagree.
// Config: { items: [ { word: 'घटः', en: 'pot', hi: 'घड़ा', shape: 'pot' } ] }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });
  const D = (n) => String(n).replace(/[0-9]/g, (d) => '०१२३४५६७८९'[+d]);

  const SHAPES = ['pot', 'book', 'tree', 'lamp', 'lotus', 'fish', 'boy', 'girl', 'mother', 'father'];
  const GENDER = {
    'ः': { key: 'm', en: 'masculine', hi: 'पुल्लिङ्ग', mark: 'एषः', markHi: 'एषः' },
    'ा': { key: 'f', en: 'feminine', hi: 'स्त्रीलिङ्ग', mark: 'एषा', markHi: 'एषा' },
    'म्': { key: 'n', en: 'neuter', hi: 'नपुंसकलिङ्ग', mark: 'एतत्', markHi: 'एतत्' },
  };
  function genderOf(w) {
    if (/म्$/.test(w)) return GENDER['म्'];
    const last = w.slice(-1);
    return GENDER[last] || null;
  }

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['items'].includes(k)) e.push('unknown key: ' + k); });
    const items = c.items;
    if (!Array.isArray(items) || items.length < 4 || items.length > 8) e.push('items: 4 to 8 pictures');
    const out = [];
    (Array.isArray(items) ? items : []).forEach((it, i) => {
      if (!it || typeof it.word !== 'string' || !it.word) { e.push(`item ${i + 1}: needs a word`); return; }
      if (!SHAPES.includes(it.shape)) e.push(`item ${i + 1}: shape must be one of ${SHAPES.join(', ')}`);
      if (!genderOf(it.word)) e.push(`item ${i + 1}: ${it.word} does not end in ah, aa or am, so this template cannot place it`);
      if (!it.en || !it.hi) e.push(`item ${i + 1}: needs en and hi`);
      out.push(it);
    });
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { items: out } };
  }

  // A picture for each shape, drawn in a 100 x 100 box.
  function art(shape, cx, cy, s) {
    const g = (inner) => `<g transform="translate(${(cx - 50 * s).toFixed(1)},${(cy - 50 * s).toFixed(1)}) scale(${s})">${inner}</g>`;
    switch (shape) {
      case 'pot': return g(`<path d="M30 34 Q28 20 50 20 Q72 20 70 34 Q84 46 80 66 Q76 88 50 88 Q24 88 20 66 Q16 46 30 34Z" fill="#C2703B"/><rect x="34" y="16" width="32" height="8" rx="3" fill="#8C4A21"/><path d="M26 50 Q50 58 74 50" fill="none" stroke="#8C4A21" stroke-width="3" opacity=".5"/>`);
      case 'book': return g(`<rect x="18" y="24" width="64" height="56" rx="4" fill="#1D4ED8"/><rect x="24" y="30" width="52" height="44" rx="2" fill="#F8FAFF"/><line x1="50" y1="30" x2="50" y2="74" stroke="#94A3B8" stroke-width="2"/><line x1="30" y1="42" x2="46" y2="42" stroke="#94A3B8" stroke-width="2"/><line x1="54" y1="42" x2="70" y2="42" stroke="#94A3B8" stroke-width="2"/>`);
      case 'tree': return g(`<rect x="44" y="56" width="12" height="34" rx="3" fill="#7C4A21"/><circle cx="50" cy="40" r="26" fill="#16A34A"/><circle cx="32" cy="52" r="16" fill="#22C55E"/><circle cx="68" cy="52" r="16" fill="#22C55E"/>`);
      case 'lamp': return g(`<path d="M28 56 Q50 40 72 56 Q72 72 50 72 Q28 72 28 56Z" fill="#C2703B"/><rect x="46" y="72" width="8" height="14" fill="#8C4A21"/><rect x="32" y="86" width="36" height="6" rx="3" fill="#8C4A21"/><path d="M50 18 Q58 32 50 40 Q42 32 50 18Z" fill="#F59E0B"/>`);
      case 'lotus': return g(`<ellipse cx="50" cy="60" rx="10" ry="16" fill="#F9A8D4"/><ellipse cx="34" cy="64" rx="10" ry="14" transform="rotate(-28 34 64)" fill="#F472B6"/><ellipse cx="66" cy="64" rx="10" ry="14" transform="rotate(28 66 64)" fill="#F472B6"/><ellipse cx="24" cy="74" rx="9" ry="11" transform="rotate(-52 24 74)" fill="#EC4899"/><ellipse cx="76" cy="74" rx="9" ry="11" transform="rotate(52 76 74)" fill="#EC4899"/><path d="M18 82 Q50 92 82 82" fill="none" stroke="#0F766E" stroke-width="4"/>`);
      case 'fish': return g(`<path d="M22 50 Q40 30 62 50 Q40 70 22 50Z" fill="#0EA5E9"/><path d="M62 50 L82 38 L82 62 Z" fill="#0284C7"/><circle cx="34" cy="46" r="3" fill="#0B3B57"/>`);
      case 'boy': return g(`<circle cx="50" cy="30" r="15" fill="#F4C99B"/><path d="M35 30 Q50 12 65 30" fill="#2B2118"/><rect x="38" y="46" width="24" height="30" rx="8" fill="#2563EB"/><rect x="40" y="76" width="8" height="18" rx="3" fill="#1E3A8A"/><rect x="52" y="76" width="8" height="18" rx="3" fill="#1E3A8A"/>`);
      case 'girl': return g(`<circle cx="50" cy="30" r="15" fill="#F4C99B"/><path d="M33 34 Q30 12 50 12 Q70 12 67 34 Q60 22 50 22 Q40 22 33 34Z" fill="#2B2118"/><path d="M40 46 L60 46 L66 82 L34 82 Z" fill="#DB2777"/><rect x="42" y="82" width="7" height="12" rx="3" fill="#9D174D"/><rect x="51" y="82" width="7" height="12" rx="3" fill="#9D174D"/>`);
      case 'mother': return g(`<circle cx="50" cy="28" r="14" fill="#F4C99B"/><path d="M34 32 Q32 12 50 12 Q68 12 66 32 Q58 22 50 22 Q42 22 34 32Z" fill="#2B2118"/><path d="M38 42 L62 42 L70 84 L30 84 Z" fill="#B91C1C"/><path d="M70 84 Q84 84 84 60" fill="none" stroke="#B91C1C" stroke-width="8"/>`);
      case 'father': return g(`<circle cx="50" cy="28" r="14" fill="#F4C99B"/><path d="M34 30 Q34 12 50 12 Q66 12 66 30 Q56 20 44 20 Q38 20 34 30Z" fill="#2B2118"/><rect x="30" y="16" width="40" height="6" rx="3" fill="#111827"/><path d="M38 42 L62 42 L66 84 L34 84 Z" fill="#0F766E"/><path d="M38 44 L62 44" stroke="#111827" stroke-width="3"/>`);
      default: return g('');
    }
  }

  const CSS = `.nr-wrap{display:block;width:100%}
.nr-stage{display:block;width:100%;height:auto}
.nr-tap{cursor:pointer}`;

  NCA_T.register({
    meta: {
      colour: '#B45309',
      tier: 'early',
      name: { en: 'Picture names', hi: 'नाम-रूपम्' },
      about: { en: 'Pictures with their Sanskrit names. Tap one and its name appears with the ending that decides its gender.', hi: 'तस्वीरें और उनके संस्कृत नाम। किसी को दबाओ और उसका नाम उस अंत के साथ दिखेगा जो उसका लिंग तय करता है।' },
      subjects: 'sanskrit 5-7 (nama, linga, prathama vibhakti)',
      config: "{ items: [ { word: 'घटः', en: 'pot', hi: 'घड़ा', shape: 'pot' } ] }",
      targets: ['item:*', 'again'],
      events: ['named', 'all'],
      notes: 'The gender on the plate is read from the last letter of the word in the config, so a masculine word can never be shown with a feminine pronoun.',
    },
    id: 'namarupa',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys() { return { targets: ['item:*', 'again'], events: ['named', 'all'] }; },
    demo: { items: [{ word: 'घटः', en: 'pot', hi: 'घड़ा', shape: 'pot' }, { word: 'पुस्तकम्', en: 'book', hi: 'किताब', shape: 'book' }, { word: 'लता', en: 'creeper', hi: 'बेल', shape: 'lotus' }, { word: 'मत्स्यः', en: 'fish', hi: 'मछली', shape: 'fish' }] },
    mount(root, config, api) {
      const t = (x) => api.t(x);
      const m = analyse(config).m;
      const named = new Set();
      let cur = -1, dead = false;

      root.innerHTML = '<div class="nr-wrap"><svg class="nr-stage" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg></div>';
      const wrap = root.querySelector('.nr-wrap');
      const svg = root.querySelector('svg');
      const INK = '#1C1B1A', DIM = '#6B6152', GOLD = '#B08A4F', BROWN = '#B45309';

      function draw() {
        if (dead) return;
        const W = 370, H = 421;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        const pad = 8;
        let b = `<text x="${pad + 2}" y="20" font-size="15" font-weight="800" fill="${INK}">${esc(t(T('Name the picture', 'तस्वीर का नाम')))}</text>`;
        b += `<text x="${W - pad - 2}" y="20" font-size="15" text-anchor="end" fill="${DIM}">${esc(t(T(`${named.size} of ${m.items.length} named`, `${D(m.items.length)} में से ${D(named.size)} नाम`)))}</text>`;
        const plateH = 86, gridBot = H - plateH - 18;
        const n = m.items.length, cols = n <= 4 ? 2 : 4, rows = Math.ceil(n / cols);
        const cw = (W - pad * 2 - (cols - 1) * 8) / cols, chh = (gridBot - 32 - (rows - 1) * 8) / rows;
        m.items.forEach((it, i) => {
          const x = pad + (i % cols) * (cw + 8), y = 30 + Math.floor(i / cols) * (chh + 8);
          const on = cur === i, known = named.has(i);
          b += `<g class="nr-tap" data-key="item:${i}" role="button" tabindex="0" aria-label="${esc(it.word)}">`;
          b += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cw.toFixed(1)}" height="${chh.toFixed(1)}" rx="14" fill="${on ? '#FEF3C7' : '#FFFFFF'}" stroke="${on ? GOLD : '#E3DAC8'}" stroke-width="${on ? 2.4 : 1.2}"/>`;
          b += art(it.shape, x + cw / 2, y + chh * 0.40, Math.min(cw, chh * 0.62) / 118);
          b += `<text x="${(x + cw / 2).toFixed(1)}" y="${(y + chh - 12).toFixed(1)}" font-size="15" font-weight="${known ? 800 : 600}" text-anchor="middle" fill="${known ? BROWN : DIM}">${esc(known ? it.word : t(T('tap to name', 'नाम दबाओ')))}</text>`;
          b += '</g>';
        });
        const py = H - plateH - 12;
        b += `<rect x="${pad}" y="${py}" width="${W - pad * 2}" height="${plateH}" rx="14" fill="#FFF7E8" stroke="${GOLD}55"/>`;
        const it = cur >= 0 ? m.items[cur] : null;
        if (it) {
          const g = genderOf(it.word);
          b += `<text x="${pad + 12}" y="${py + 26}" font-size="20" font-weight="800" fill="${BROWN}">${esc(it.word)}</text>`;
          b += `<text x="${pad + 12}" y="${py + 46}" font-size="15" font-weight="700" fill="#3B3325">${esc(t(T(it.en, it.hi)))}</text>`;
          b += `<text x="${pad + 12}" y="${py + 66}" font-size="15" fill="#3B3325">${esc(t(T(`ends in ${it.word.slice(-1) === 'ः' ? 'ah' : it.word.slice(-1) === 'ा' ? 'aa' : 'am'}, so ${g.en}`, `${g.hi}: ${t(T('so we say', 'इसलिए कहते हैं'))} ${g.markHi}`)))}</text>`;
          b += `<text x="${pad + 12}" y="${py + 84}" font-size="15" font-weight="800" fill="#0F766E">${esc(g.mark + ' ' + it.word)}</text>`;
          b += `<text x="${W - pad - 12}" y="${py + 84}" font-size="15" text-anchor="end" fill="${DIM}">${esc(t(T(g.en, g.hi)))}</text>`;
        } else {
          b += `<text x="${pad + 12}" y="${py + 30}" font-size="15" font-weight="700" fill="#7A5A2A">${esc(t(T('Tap a picture.', 'किसी तस्वीर को दबाओ।')))}</text>`;
          b += `<text x="${pad + 12}" y="${py + 52}" font-size="15" fill="#3B3325">${esc(t(T('The ending picks the pronoun: ah, aa or am.', 'अंत से सर्वनाम चुना जाता है: ः, ा या म्।')))}</text>`;
        }
        svg.innerHTML = b;
      }

      function tap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const key = g.getAttribute('data-key');
        if (key === 'again') { named.clear(); cur = -1; draw(); return; }
        const i = Number(key.split(':')[1]);
        if (cur === i && named.has(i)) return;
        cur = i;
        api.record(T('Named ', 'नाम लिया ') + m.items[i].word);
        api.emit('named');
        if (!named.has(i)) { named.add(i); if (named.size === m.items.length) api.emit('all'); }
        draw();
      }

      svg.addEventListener('click', tap);
      svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } });
      const ro = new ResizeObserver(() => draw());
      ro.observe(wrap);
      draw();
      return { destroy() { dead = true; ro.disconnect(); svg.removeEventListener('click', tap); }, state() { return { named: [...named] }; } };
    },
  });
})();
