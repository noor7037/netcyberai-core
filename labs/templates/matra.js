// Template: Matra. One consonant on a practice line. Tap a vowel and its sign joins the consonant: the sign is drawn
// where it really sits (after the letter, before it, above it or below it) and the combined syllable is shown as one
// letter. The sign, its place and the sound are all read from the vowel's own row in the table below.
// Config: { letter: 'क', vowels: ['आ', 'इ', 'उ', 'ए'] }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });

  // sign, where it sits, and the sound name
  const SIGNS = {
    'अ': { s: '', at: 'none', name: T('no sign: the letter already says a', 'कोई चिह्न नहीं: अक्षर में पहले से अ है') },
    'आ': { s: 'ा', at: 'right', name: T('long aa, a stroke after the letter', 'दीर्घ आ, अक्षर के बाद लकीर') },
    'इ': { s: 'ि', at: 'left', name: T('short i, a hook before the letter', 'ह्रस्व इ, अक्षर से पहले हुक') },
    'ई': { s: 'ी', at: 'left', name: T('long ii, a longer hook before the letter', 'दीर्घ ई, अक्षर से पहले लंबा हुक') },
    'उ': { s: 'ु', at: 'below', name: T('short u, a curl below the letter', 'ह्रस्व उ, अक्षर के नीचे मोड़') },
    'ऊ': { s: 'ू', at: 'below', name: T('long uu, a longer curl below', 'दीर्घ ऊ, नीचे लंबा मोड़') },
    'ऋ': { s: 'ृ', at: 'below', name: T('vocalic r, a hook below the letter', 'ऋ, अक्षर के नीचे हुक') },
    'ए': { s: 'े', at: 'above', name: T('e, a stroke above the letter', 'ए, अक्षर के ऊपर लकीर') },
    'ऐ': { s: 'ै', at: 'above', name: T('ai, two strokes above the letter', 'ऐ, अक्षर के ऊपर दो लकीरें') },
    'ओ': { s: 'ो', at: 'right', name: T('o, a stroke above and after the letter', 'ओ, ऊपर और बाद में लकीर') },
    'औ': { s: 'ौ', at: 'right', name: T('au, two strokes above and after', 'औ, ऊपर और बाद में दो लकीरें') },
  };
  const CONS = 'कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसह';

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['letter', 'vowels'].includes(k)) e.push('unknown key: ' + k); });
    const letter = c.letter == null ? 'क' : c.letter;
    if (typeof letter !== 'string' || letter.length !== 1 || !CONS.includes(letter)) e.push('letter: one consonant letter');
    const vs = c.vowels;
    if (!Array.isArray(vs) || vs.length < 2 || vs.length > 5) e.push('vowels: 2 to 5 vowels');
    else vs.forEach((v, i) => { if (!SIGNS[v]) e.push(`vowels[${i}]: ${v} is not a vowel this template knows`); });
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { letter, vowels: vs.slice() } };
  }

  const CSS = `.mt-wrap{display:block;width:100%}
html.embed .mt-wrap{height:100%;min-height:0;display:flex;flex-direction:column}
html.embed .mt-wrap>svg{width:100%;height:100%;min-height:0}
.mt-stage{display:block;width:100%;height:auto}
.mt-tap{cursor:pointer}`;

  NCA_T.register({
    meta: {
      colour: '#0F766E',
      tier: 'mid',
      name: { en: 'Vowel sign bench', hi: 'मात्रा-बेंच' },
      about: { en: 'A consonant on the line, and a row of vowels. Tap a vowel and its sign joins the letter at the place it really sits: after it, before it, above it or below it.', hi: 'रेखा पर एक व्यञ्जन और स्वरों की कतार। स्वर दबाओ और उसका चिह्न अक्षर से उसी जगह जुड़ता है जहाँ वह सचमुच रहता है: बाद में, पहले, ऊपर या नीचे।' },
      subjects: 'sanskrit 6-8 (matra, gunitakshara)',
      config: "{ letter: 'क', vowels: ['आ', 'इ', 'उ', 'ए'] }",
      targets: ['vowel:*', 'again'],
      events: ['added', 'all'],
      notes: 'The syllable shown is the letter plus the sign from the vowel table, so the glyph and the place named in the plate always agree.',
    },
    id: 'matra',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys() { return { targets: ['vowel:*', 'again'], events: ['added', 'all'] }; },
    demo: { letter: 'क', vowels: ['आ', 'इ', 'उ', 'ए'] },
    mount(root, config, api) {
      const t = (x) => api.t(x);
      const m = analyse(config).m;
      const seen = new Set();
      let cur = null, dead = false;

      root.innerHTML = '<div class="mt-wrap"><svg class="mt-stage" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg></div>';
      const wrap = root.querySelector('.mt-wrap');
      const svg = root.querySelector('svg');
      const INK = '#1C1B1A', DIM = '#6B6152', GOLD = '#B08A4F', GREEN = '#0F766E';

      function draw() {
        if (dead) return;
        const W = 370, H = 421;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        const pad = 10;
        let b = `<text x="${pad}" y="20" font-size="14" font-weight="800" fill="${INK}">${esc(t(T('A letter and its vowel sign', 'अक्षर और उसकी मात्रा')))}</text>`;
        const gTop = 34, gBot = H - 216, cx = W / 2;
        const lines = [gTop, gTop + (gBot - gTop) * 0.26, gTop + (gBot - gTop) * 0.66, gBot];
        b += `<rect x="${pad}" y="${gTop}" width="${W - pad * 2}" height="${gBot - gTop}" rx="10" fill="#FFFDF6" stroke="#E3DAC8"/>`;
        lines.forEach((ly, i) => { b += `<line x1="${pad + 6}" y1="${ly.toFixed(1)}" x2="${W - pad - 6}" y2="${ly.toFixed(1)}" stroke="${i === 2 ? '#B08A4F' : '#DDD6C8'}" stroke-width="${i === 2 ? 1.8 : 1}"/>`; });
        const base = lines[2];
        const fs = Math.min(120, (gBot - gTop) * 0.42);
        const sign = cur ? SIGNS[cur] : null;
        const glyph = cur ? m.letter + SIGNS[cur].s : m.letter;
        b += `<text x="${cx}" y="${base.toFixed(1)}" font-size="${fs.toFixed(0)}" font-weight="700" text-anchor="middle" fill="${cur ? GREEN : '#9A9182'}">${esc(glyph)}</text>`;
        if (sign && sign.at !== 'none') {
          const px = sign.at === 'left' ? cx - fs * 0.88 : sign.at === 'right' ? cx + fs * 0.78 : cx;
          const py = sign.at === 'above' ? base - fs * 1.02 : sign.at === 'below' ? base + fs * 0.34 : base - fs * 0.55;
          b += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(fs * 0.17).toFixed(1)}" fill="none" stroke="${GOLD}" stroke-width="2" stroke-dasharray="4 3"/>`;
          b += `<text x="${px.toFixed(1)}" y="${(py + fs * 0.07).toFixed(1)}" font-size="${(fs * 0.2).toFixed(0)}" text-anchor="middle" font-weight="800" fill="${GOLD}">${esc(sign.s)}</text>`;
        }
        const py0 = gBot + 8;
        b += `<rect x="${pad}" y="${py0}" width="${W - pad * 2}" height="84" rx="12" fill="#ECFDF5" stroke="${GREEN}55"/>`;
        b += `<text x="${pad + 12}" y="${py0 + 26}" font-size="16" font-weight="800" fill="${GREEN}">${esc(cur ? glyph + ' = ' + m.letter + ' + ' + cur : m.letter + ' ' + t(T('(no sign yet)', '(अभी कोई मात्रा नहीं)'))) }</text>`;
        b += `<text x="${pad + 12}" y="${py0 + 48}" font-size="12" font-weight="700" fill="#3B3325">${esc(cur ? t(SIGNS[cur].name) : t(T('Tap a vowel below and watch where its sign goes.', 'नीचे स्वर दबाओ और देखो उसका चिह्न कहाँ जाता है।')))}</text>`;
        b += `<text x="${pad + 12}" y="${py0 + 68}" font-size="10" fill="${DIM}">${esc(t(T('Every sign has its own place: before, after, above or below the letter.', 'हर चिह्न की अपनी जगह है: अक्षर से पहले, बाद में, ऊपर या नीचे।')))}</text>`;
        const n = m.vowels.length, per = n <= 3 ? n : Math.ceil(n / 2), rows = Math.ceil(n / per);
        const kTop = H - 112, kBot = H - 10;
        const kw = (W - pad * 2 - (per - 1) * 8) / per, kh = (kBot - kTop - (rows - 1) * 8) / rows;
        m.vowels.forEach((v, i) => {
          const x = pad + (i % per) * (kw + 8), ktop = kTop + Math.floor(i / per) * (kh + 8), on = cur === v;
          b += `<g class="mt-tap" data-key="vowel:${v}" role="button" tabindex="0" aria-label="${esc(v)}">`;
          b += `<rect x="${x.toFixed(1)}" y="${ktop.toFixed(1)}" width="${kw.toFixed(1)}" height="${kh.toFixed(1)}" rx="14" fill="${on ? GREEN : '#F3EADB'}" stroke="${on ? GREEN : GOLD}" stroke-width="1.8"/>`;
          b += `<text x="${(x + kw / 2).toFixed(1)}" y="${(ktop + kh * 0.32).toFixed(1)}" font-size="15" font-weight="800" text-anchor="middle" fill="${on ? '#D1FAE5' : '#7A5A2A'}">${esc(v)}</text>`;
          b += `<text x="${(x + kw / 2).toFixed(1)}" y="${(ktop + kh * 0.74).toFixed(1)}" font-size="26" font-weight="700" text-anchor="middle" fill="${on ? '#FFFFFF' : '#5B431F'}">${esc(m.letter + SIGNS[v].s)}</text>`;
          b += '</g>';
        });
        svg.innerHTML = b;
      }

      function tap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const key = g.getAttribute('data-key');
        if (key === 'again') { cur = null; seen.clear(); draw(); return; }
        const v = key.split(':')[1];
        if (cur === v) return;
        cur = v;
        api.record(T('Added the sign for ', 'मात्रा जोड़ी ') + v);
        api.emit('added');
        if (!seen.has(v)) { seen.add(v); if (seen.size === m.vowels.length) api.emit('all'); }
        draw();
      }

      svg.addEventListener('click', tap);
      svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } });
      const ro = new ResizeObserver(() => draw());
      ro.observe(wrap);
      draw();
      return { destroy() { dead = true; ro.disconnect(); svg.removeEventListener('click', tap); }, state() { return { cur }; } };
    },
  });
})();
