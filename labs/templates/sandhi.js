// Template: Sandhi bench. Two word pieces lie in two trays. When the child joins them, the last vowel of the first
// and the first vowel of the second meet, and the template computes the joined word and the name of the rule that
// joined them (savarna-dirgha, guna, vriddhi or yan) from those two vowels. The joined word is never typed in the
// config: it is produced from the rule, so the picture and the word cannot drift.
// Config: { items: [ { a: 'राम', b: 'इति' } , ... ] }   (1 to 3 items; a must end in a vowel or a consonant with
// its built-in a, never in a virama or a visarga)
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });

  const VOW = 'अआइईउऊऋॠऌॡएऐओऔ';
  const CONS = 'कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसह';
  // A vowel written as a sign on the last consonant still counts as that vowel.
  const SIGNVOW = { 'ा': 'आ', 'ि': 'इ', 'ी': 'ई', 'ु': 'उ', 'ू': 'ऊ', 'ृ': 'ऋ', 'ॄ': 'ॠ', 'ॢ': 'ऌ', 'े': 'ए', 'ै': 'ऐ', 'ो': 'ओ', 'ौ': 'औ' };
  const LONG = { 'अ': 'आ', 'इ': 'ई', 'उ': 'ऊ', 'ऋ': 'ॠ', 'ऌ': 'ॡ' };
  const GUNA = { 'इ': 'े', 'ई': 'े', 'उ': 'ो', 'ऊ': 'ो', 'ऋ': 'र्', 'ॠ': 'र्', 'ऌ': 'ल्' };
  const VRDDHI = { 'ए': 'ै', 'ऐ': 'ै', 'ओ': 'ौ', 'औ': 'ौ' };
  const YAN = { 'इ': '्य', 'ई': '्य', 'उ': '्व', 'ऊ': '्व', 'ऋ': '्र', 'ॠ': '्र', 'ऌ': '्ल' };
  const RULE = {
    dirgha: T('Two like vowels become one long vowel: this is savarna-dirgha.', 'एक जैसे दो स्वर मिलकर एक दीर्घ स्वर बनते हैं: यह सवर्ण-दीर्घ है।'),
    guna: T('A or aa with i or u gives e or o: this is guna.', 'अ या आ के साथ इ या उ मिलकर ए या ओ बनाते हैं: यह गुण है।'),
    vriddhi: T('A or aa with e or o gives ai or au: this is vriddhi.', 'अ या आ के साथ ए या ओ मिलकर ऐ या औ बनाते हैं: यह वृद्धि है।'),
    yan: T('A light vowel before another vowel turns into its semivowel: this is yan.', 'ह्रस्व स्वर दूसरे स्वर से पहले अपने अन्तःस्थ में बदल जाता है: यह यण् है।'),
  };
  const RULENAME = { dirgha: T('savarna-dirgha', 'सवर्ण-दीर्घ'), guna: T('guna', 'गुण'), vriddhi: T('vriddhi', 'वृद्धि'), yan: T('yan', 'यण्') };

  // The last vowel of a word: the last letter if it is a vowel, else the built-in a of a consonant.
  function lastVowel(w) {
    const ch = w.slice(-1);
    if (VOW.includes(ch)) return { v: ch, strip: 1 };
    if (SIGNVOW[ch]) return { v: SIGNVOW[ch], strip: 1 };
    if (ch === '्' || ch === 'ः' || ch === 'ं' || ch === 'ँ') return null;
    if (CONS.includes(ch)) return { v: 'अ', strip: 0 };
    return null;
  }
  function firstVowel(w) {
    const ch = w.slice(0, 1);
    if (VOW.includes(ch)) return { v: ch, keep: 1 };
    if (CONS.includes(ch)) return { v: 'अ', keep: 1 };
    return null;
  }
  function join(a, b) {
    const l = lastVowel(a), f = firstVowel(b);
    if (!l || !f) return null;
    const stem = a.slice(0, a.length - l.strip), tail = b.slice(f.keep);
    const v1 = l.v, v2 = f.v;
    const same = (x, y) => x === y || (LONG[x] === y) || (LONG[y] === x);
    if (same(v1, v2) && v1 !== 'ए' && v1 !== 'ऐ' && v1 !== 'ओ' && v1 !== 'औ') {
      const long = LONG[v1] || LONG[v2] || v1;
      return { word: stem + long + tail, rule: 'dirgha', v1, v2, made: long };
    }
    if (v1 === 'अ' || v1 === 'आ') {
      if (GUNA[v2]) return { word: stem + GUNA[v2] + tail, rule: 'guna', v1, v2, made: GUNA[v2] };
      if (VRDDHI[v2]) return { word: stem + VRDDHI[v2] + tail, rule: 'vriddhi', v1, v2, made: VRDDHI[v2] };
      return null;
    }
    if (YAN[v1]) return { word: stem + YAN[v1] + v2 + tail, rule: 'yan', v1, v2, made: YAN[v1] + v2 };
    return null;
  }

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['items'].includes(k)) e.push('unknown key: ' + k); });
    const items = c.items;
    if (!Array.isArray(items) || items.length < 1 || items.length > 3) e.push('items: 1 to 3 pairs');
    const out = [];
    (Array.isArray(items) ? items : []).forEach((it, i) => {
      if (!it || typeof it.a !== 'string' || typeof it.b !== 'string' || !it.a || !it.b) { e.push(`item ${i + 1}: needs a and b`); return; }
      const j = join(it.a, it.b);
      if (!j) e.push(`item ${i + 1}: ${it.a} + ${it.b} cannot be joined by this template's vowel rules`);
      else out.push({ a: it.a, b: it.b, ...j });
    });
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { items: out } };
  }

  const CSS = `.sd-wrap{display:block;width:100%}
.sd-stage{display:block;width:100%;height:auto}
.sd-tap{cursor:pointer}`;

  NCA_T.register({
    meta: {
      colour: '#B45309',
      tier: 'mid',
      name: { en: 'Sandhi bench', hi: 'सन्धि-बेंच' },
      about: { en: 'Put two word pieces together and watch the last vowel of the first meet the first vowel of the second. The joined word and the rule that made it are worked out from those two vowels.', hi: 'दो शब्द-टुकड़े जोड़ो और देखो पहले का आख़िरी स्वर दूसरे के पहले स्वर से कैसे मिलता है। जुड़ा शब्द और उसका नियम उन्हीं दो स्वरों से निकलता है।' },
      subjects: 'sanskrit 6-8 (sandhi, savarna-dirgha, guna, vriddhi, yan)',
      config: "{ items: [ { a: 'राम', b: 'इति' }, { a: 'देव', b: 'आलयः' } ] }",
      targets: ['join:*', 'again'],
      events: ['joined', 'all'],
      notes: 'The joined word is computed from the two vowels by the four rules in the template, never stored in the config, so a lab cannot show a word the rule does not produce.',
    },
    id: 'sandhi',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys() { return { targets: ['join:*', 'again'], events: ['joined', 'all'] }; },
    demo: { items: [{ a: 'राम', b: 'इति' }, { a: 'देव', b: 'आलयः' }, { a: 'इति', b: 'अपि' }] },
    mount(root, config, api) {
      const t = (x) => api.t(x);
      const m = analyse(config).m;
      const done = new Set();
      let last = -1, dead = false;

      root.innerHTML = '<div class="sd-wrap"><svg class="sd-stage" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg></div>';
      const wrap = root.querySelector('.sd-wrap');
      const svg = root.querySelector('svg');
      const INK = '#1C1B1A', DIM = '#6B6152', GOLD = '#B08A4F', GREEN = '#0F766E';

      const wrapText = (txt, max) => {
        const words = String(txt).split(' ');
        const lines = [];
        let line = '';
        words.forEach((w) => {
          if ((line + ' ' + w).trim().length > max) { if (line) lines.push(line); line = w; }
          else line = (line + ' ' + w).trim();
        });
        if (line) lines.push(line);
        return lines;
      };

      function draw() {
        if (dead) return;
        const W = 370, H = 251;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        const n = m.items.length, gap = 8, pad = 8;
        const cardH = 84;
        const rowsBot = H - cardH - 8;
        const rowH = (rowsBot - 32 - gap * (n - 1)) / n;
        let b = `<text x="${pad + 2}" y="20" font-size="15" font-weight="800" fill="${INK}">${esc(t(T('Join the two pieces', 'दो टुकड़े जोड़ो')))}</text>`;
        m.items.forEach((it, i) => {
          const y = 30 + i * (rowH + gap), j = done.has(i);
          b += `<rect x="${pad}" y="${y.toFixed(1)}" width="${W - pad * 2}" height="${rowH.toFixed(1)}" rx="14" fill="#FFFFFF" stroke="#E3DAC8"/>`;
          b += `<text x="${pad + 10}" y="${(y + 15).toFixed(1)}" font-size="15" font-weight="800" fill="${DIM}">${i + 1}</text>`;
          const wy = y + rowH * 0.40;
          b += `<text x="${pad + 12}" y="${wy.toFixed(1)}" font-size="21" font-weight="700" fill="${INK}">${esc(it.a)}</text>`;
          const wa = it.a.length * 16 + 20;
          b += `<text x="${pad + 12 + wa}" y="${wy.toFixed(1)}" font-size="20" font-weight="700" fill="${GOLD}">+</text>`;
          b += `<text x="${pad + 34 + wa}" y="${wy.toFixed(1)}" font-size="21" font-weight="700" fill="${INK}">${esc(it.b)}</text>`;
          const by = y + rowH - 46;
          if (!j) {
            b += `<g class="sd-tap" data-key="join:${i}" role="button" tabindex="0" aria-label="${esc(t(T('join', 'जोड़ो')))} ${i + 1}">`;
            b += `<rect x="${(W / 2 - 55).toFixed(1)}" y="${by.toFixed(1)}" width="110" height="40" rx="11" fill="#F3EADB" stroke="${GOLD}" stroke-width="1.6"/>`;
            b += `<text x="${W / 2}" y="${(by + 26).toFixed(1)}" font-size="15" font-weight="800" text-anchor="middle" fill="#7A5A2A">${esc(t(T('join', 'जोड़ो')))}</text></g>`;
          } else {
            b += `<rect x="${(pad + 6).toFixed(1)}" y="${by.toFixed(1)}" width="${W - pad * 2 - 12}" height="40" rx="11" fill="#ECFDF5" stroke="${GREEN}" stroke-width="1.5"/>`;
            b += `<text x="${W / 2}" y="${(by + 26).toFixed(1)}" font-size="19" font-weight="800" text-anchor="middle" fill="${GREEN}">${esc(it.word)}</text>`;
            b += `<text x="${pad + 12}" y="${(by + 25).toFixed(1)}" font-size="11" font-weight="700" fill="${GOLD}">${esc(it.v1)} + ${esc(it.v2)} → ${esc(it.made)}</text>`;
            b += `<text x="${W - pad - 12}" y="${(by + 25).toFixed(1)}" font-size="11" text-anchor="end" font-weight="800" fill="${GREEN}">${esc(t(RULENAME[it.rule]))}</text>`;
          }
        });
        const cy = rowsBot + 12, chh = cardH;
        b += `<rect x="${pad}" y="${cy}" width="${W - pad * 2}" height="${chh}" rx="14" fill="#FFF7E8" stroke="${GOLD}55"/>`;
        const sel = last >= 0 ? m.items[last] : null;
        if (sel) {
          b += `<text x="${pad + 12}" y="${cy + 24}" font-size="15" font-weight="800" fill="#7A5A2A">${esc(t(RULENAME[sel.rule]))}</text>`;
          b += `<text x="${W - pad - 12}" y="${cy + 24}" font-size="15" text-anchor="end" font-weight="700" fill="${GREEN}">${esc(sel.a + ' + ' + sel.b + ' = ' + sel.word)}</text>`;
          wrapText(t(RULE[sel.rule]), 62).slice(0, 2).forEach((line, i) => {
            b += `<text x="${pad + 12}" y="${cy + 44 + i * 18}" font-size="15" fill="#3B3325">${esc(line)}</text>`;
          });
          b += `<text x="${pad + 12}" y="${cy + chh - 8}" font-size="15" fill="${DIM}">${esc(t(T('The last vowel of the first piece and the first vowel of the second decide everything.', 'पहले टुकड़े का आख़िरी स्वर और दूसरे का पहला स्वर सब तय करते हैं।')))}</text>`;
        } else {
          b += `<text x="${pad + 12}" y="${cy + 24}" font-size="15" font-weight="700" fill="#7A5A2A">${esc(t(T('Tap join on a row.', 'किसी कतार में जोड़ो दबाओ।')))}</text>`;
          wrapText(t(T('Two vowels that meet become one sound. Which sound they make depends on the two vowels, and that is the rule the row will name.', 'मिलते ही दो स्वर एक ध्वनि बन जाते हैं। कौन-सी ध्वनि बनेगी, यह उन दो स्वरों पर निर्भर है, और वही नियम कतार बताएगी।')) , 62).slice(0, 4).forEach((line, i) => {
            b += `<text x="${pad + 12}" y="${cy + 44 + i * 18}" font-size="15" fill="#3B3325">${esc(line)}</text>`;
          });
        }
        svg.innerHTML = b;
      }

      function tap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const key = g.getAttribute('data-key');
        if (key === 'again') { done.clear(); last = -1; draw(); return; }
        const i = Number(key.split(':')[1]);
        if (done.has(i)) return;
        done.add(i);
        last = i;
        const it = m.items[i];
        api.record(T('Joined ', 'जोड़ा ') + it.a + ' + ' + it.b + ' = ' + it.word);
        api.emit('joined');
        if (done.size === m.items.length) api.emit('all');
        draw();
      }

      svg.addEventListener('click', tap);
      svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } });
      const ro = new ResizeObserver(() => draw());
      ro.observe(wrap);
      draw();
      return { destroy() { dead = true; ro.disconnect(); svg.removeEventListener('click', tap); }, state() { return { done: [...done] }; } };
    },
  });
})();
