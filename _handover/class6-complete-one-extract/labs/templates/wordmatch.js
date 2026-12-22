// NetCyberAI Labs: शब्द और अर्थ. A wooden tablet carries the word, a paper slip carries a meaning. The child taps a
// tablet and then the slip that says what it means; a right pair is sealed in one colour and stays. Nothing is
// decorative: the slip's words are the meaning written in the config, so the pair cannot point at the wrong thing.
// Config: { pairs: [{ id, word: {en,hi}, meaning: {en,hi} }] }  3 to 5 pairs
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const isT = (x) => !!x && typeof x === 'object' && typeof x.en === 'string' && x.en.trim() && typeof x.hi === 'string' && x.hi.trim();
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  // A fixed shuffle of the slips, with no slip left on its own tablet's row.
  function order(n, seed) {
    let a = seed >>> 0;
    const rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const p = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    for (let k = 0; k < n; k++) if (p[k] === k) { const j = (k + 1) % n; [p[k], p[j]] = [p[j], p[k]]; }
    // A single cyclic shift (every slip exactly one row below its own word) is no shuffle at all: break it.
    const shift = (p[0] - 0 + n) % n;
    if (p.every((v, i) => (v - i + n) % n === shift)) { const last = n - 1; [p[last], p[last - 1]] = [p[last - 1], p[last]]; }
    return p;
  }
  // Greedy wrap for a slip of the given width at the given size; Devanagari is wider than Latin at the same size.
  function wrap(text, maxW, fs) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    const out = [];
    let line = '';
    words.forEach((w) => {
      const next = line ? line + ' ' + w : w;
      if (next.length * fs * 0.62 > maxW && line) { out.push(line); line = w; } else line = next;
    });
    if (line) out.push(line);
    return out.slice(0, 3);
  }

  NCA_T.register({
    id: 'wordmatch',
    meta: {
      colour: '#B45309',
      tier: 'easy',
      name: { en: 'Word and meaning', hi: 'शब्द और अर्थ' },
      about: { en: 'A word sits on a wooden tablet and its meaning on a paper slip. Tap the word, then the slip that says what it means, and the pair is sealed.', hi: 'शब्द लकड़ी की तख़्ती पर है और उसका अर्थ काग़ज़ की पर्ची पर। शब्द छुओ, फिर वह पर्ची छुओ जो उसका अर्थ बताती है, और जोड़ा जुड़ जाता है।' },
      subjects: 'hindi 4-8 (word meanings, glossary, old words)',
      config: '{ pairs: [{ id, word: {en,hi}, meaning: {en,hi} }] }  3 to 5 pairs',
      targets: ['reset', 'word:<id>', 'meaning:<id>'],
      events: ['picked:word', 'paired:right', 'paired:wrong', 'done', 'reset'],
      notes: 'The slips are shuffled by code so no slip sits beside its own tablet; a sealed pair shows the word and its meaning together, both read from the config.',
    },
    css: `
.wm-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.wm-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.wm-tap { cursor: pointer; }
.wm-tap text { pointer-events: none; }
.wm-shake { animation: wm-shake .34s ease-in-out 1; }
@keyframes wm-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
@media (prefers-reduced-motion: reduce) { .wm-shake { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (!Array.isArray(c.pairs) || c.pairs.length < 3 || c.pairs.length > 5) { e.push('pairs: 3 to 5'); return e; }
      const seen = new Set();
      c.pairs.forEach((p, i) => {
        const w = 'pair ' + (i + 1);
        if (!p || typeof p !== 'object') { e.push(w + ': must be an object'); return; }
        if (!p.id || !/^[A-Za-z0-9_-]{1,24}$/.test(p.id)) e.push(w + ': id: letters, digits, - and _ only');
        else if (seen.has(p.id)) e.push(w + ': duplicate id ' + p.id); else seen.add(p.id);
        if (!isT(p.word)) e.push(w + ': word needs en and hi');
        else if (String(p.word.hi).length > 16) e.push(w + ': the word is longer than a tablet holds (16 characters)');
        if (!isT(p.meaning)) e.push(w + ': meaning needs en and hi');
        else if (wrap(p.meaning.hi, 142, 15).length > 3 && wrap(p.meaning.en, 142, 15).length > 3) e.push(w + ': the meaning is too long for a slip (three lines at most at 15px)');
      });
      return e;
    },

    keys(config) {
      const ids = ((config || {}).pairs || []).map((p) => (p && p.id) || 'x');
      return { targets: ['reset', ...ids.map((id) => 'word:' + id), ...ids.map((id) => 'meaning:' + id)], events: ['picked:word', 'paired:right', 'paired:wrong', 'done', 'reset'] };
    },

    demo: {
      pairs: [
        { id: 'bhoomi', word: { en: 'भूमि', hi: 'भूमि' }, meaning: { en: 'the earth we stand on', hi: 'वह धरती जिस पर हम खड़े हैं' } },
        { id: 'him', word: { en: 'हिम', hi: 'हिम' }, meaning: { en: 'snow on the mountains', hi: 'पहाड़ों पर जमा बर्फ़' } },
        { id: 'alay', word: { en: 'आलय', hi: 'आलय' }, meaning: { en: 'a house or a place', hi: 'घर या जगह' } },
        { id: 'vande', word: { en: 'वंदे', hi: 'वंदे' }, meaning: { en: 'I bow to', hi: 'मैं प्रणाम करता हूँ' } },
      ],
    },

    mount(root, config, api) {
      const pairs = (config && config.pairs) || [];
      const perm = order(pairs.length, hash(pairs.map((p) => p.id).join('|')));
      const done = new Set();
      let sel = null;
      let shake = null;
      let said = null;
      const calm = reducedMotion();
      const T = (o) => esc(api.t(o));

      function rowY(i) { const n = Math.max(1, pairs.length); return 54 + i * (310 / n); }
      const LEFT = { x: 8, w: 148 }, RIGHT = { x: 170, w: 182 };

      function tablet(p, y, on) {
        const word = p.word.hi;
        return '<g class="wm-tap" data-key="word:' + p.id + '" role="button" tabindex="0" aria-label="' + esc(api.t(p.word)) + '">'
          + '<rect x="' + LEFT.x + '" y="' + y + '" width="' + LEFT.w + '" height="60" rx="9" fill="' + (on ? '#F6DDB4' : '#D9A768') + '" stroke="' + (on ? '#8A4B0B' : '#A9713A') + '" stroke-width="' + (on ? 2.4 : 1.4) + '"/>'
          + '<rect x="' + (LEFT.x + 6) + '" y="' + (y + 5) + '" width="' + (LEFT.w - 12) + '" height="50" rx="6" fill="none" stroke="#B87C3E" stroke-width="1"/>'
          + '<path d="M' + (LEFT.x + 6) + ' ' + (y + 30) + ' h' + (LEFT.w - 12) + '" stroke="#C68C4C" stroke-width="1" opacity=".7"/>'
          + '<text x="' + (LEFT.x + LEFT.w / 2) + '" y="' + (y + 37) + '" font-size="17" font-weight="700" text-anchor="middle" fill="#33230F">' + esc(word) + '</text>'
          + (done.has(p.id) ? '<circle cx="' + (LEFT.x + LEFT.w - 12) + '" cy="' + (y + 13) + '" r="7" fill="#0F766E"/><path d="M' + (LEFT.x + LEFT.w - 16) + ' ' + (y + 13) + ' l3 3 l6 -6" stroke="#FFFFFF" stroke-width="1.8" fill="none"/>' : '')
          + '</g>';
      }
      function slip(p, y, on) {
        const lines = wrap(api.t(p.meaning), RIGHT.w - 40, 15).slice(0, 3);
        const hit = done.has(p.id);
        const cls = 'wm-tap' + (shake === p.id ? ' wm-shake' : '');
        let s = '<g class="' + cls + '" data-key="meaning:' + p.id + '" role="button" tabindex="0" aria-label="' + esc(api.t(p.meaning)) + '">';
        s += '<path d="M' + RIGHT.x + ' ' + (y + 2) + ' h' + (RIGHT.w - 16) + ' l16 16 v44 h-' + RIGHT.w + ' z" fill="' + (hit ? '#E4F3EA' : on ? '#FBF1D3' : '#FFFDF9') + '" stroke="' + (hit ? '#0F766E' : on ? '#B45309' : '#C9B48C') + '" stroke-width="' + (hit ? 2 : 1.4) + '"/>';
        s += '<path d="M' + (RIGHT.x + RIGHT.w - 16) + ' ' + (y + 2) + ' v16 h16" fill="none" stroke="#C9B48C" stroke-width="1.2"/>';
        s += '<circle cx="' + (RIGHT.x + 7) + '" cy="' + (y + 14) + '" r="2.6" fill="#B45309"/>';
        lines.forEach((ln, i) => {
          s += '<text x="' + (RIGHT.x + 17) + '" y="' + (y + (lines.length === 1 ? 37 : 22 + i * 17)) + '" font-size="15" font-weight="600" fill="#2A2115">' + esc(ln) + '</text>';
        });
        if (hit) s += '<path d="M' + (RIGHT.x + RIGHT.w - 22) + ' ' + (y + 46) + ' l4 4 l7 -8" stroke="#0F766E" stroke-width="2" fill="none"/>';
        s += '</g>';
        return s;
      }

      function render() {
        const all = done.size === pairs.length;
        let body = '';
        pairs.forEach((p, i) => { body += tablet(p, rowY(i), sel === p.id); });
        // A joined pair moves its slip into the word's own row. Left in the shuffled slot, the finished board
        // showed सागर beside "the sky, blue like an eye" with a tick on it, and taught four wrong pairs.
        const unjoined = pairs.map((p, i) => i).filter((i) => !done.has(pairs[i].id));
        const freeSlips = perm.filter((pi) => !done.has(pairs[pi].id));
        const place = new Map();
        pairs.forEach((p, i) => { if (done.has(p.id)) place.set(i, i); });
        unjoined.forEach((row, k) => { if (k < freeSlips.length) place.set(row, freeSlips[k]); });
        place.forEach((pi, row) => { body += slip(pairs[pi], rowY(row), sel === pairs[pi].id); });

        const fy = 366;
        const H = 421;
        const note = all ? { en: 'every word is joined to its meaning', hi: 'हर शब्द अपने अर्थ से जुड़ गया' }
          : said || { en: 'Tap a word, then the slip that says what it means.', hi: 'शब्द छुओ, फिर वह पर्ची छुओ जो उसका अर्थ बताती है।' };
        const noteLines = wrap(api.t(note), 320, 15).slice(0, 2);

        root.innerHTML = '<div class="wm-wrap"><svg class="wm-stage" viewBox="0 0 370 ' + H + '" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">'
          + '<rect width="370" height="' + H + '" fill="#F7EEDC"/>'
          + '<rect x="0" y="0" width="370" height="26" fill="#EADFC4"/>'
          + '<g transform="translate(5,0)">'
          + '<text x="12" y="19" font-size="15" font-weight="700" fill="#7A4E00">' + T({ en: 'words ' + done.size + ' of ' + pairs.length + ' joined', hi: 'शब्द ' + done.size + ' / ' + pairs.length + ' जुड़े' }) + '</text>'
          + '<g class="wm-tap" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से' })) + '">'
          + '<rect x="280" y="0" width="76" height="26" rx="8" fill="#FFFDF9" stroke="#D9CDB4" stroke-width="1.2"/>'
          + '<text x="318" y="19" font-size="15" font-weight="700" text-anchor="middle" fill="#7A4E00">' + T({ en: 'again', hi: 'फिर से' }) + '</text></g>'
          + '<text x="82" y="46" font-size="15" font-weight="700" text-anchor="middle" fill="#7A4E00">' + T({ en: 'the words', hi: 'शब्द' }) + '</text>'
          + '<text x="261" y="46" font-size="15" font-weight="700" text-anchor="middle" fill="#7A4E00">' + T({ en: 'the meanings', hi: 'अर्थ' }) + '</text>'
          + '<path d="M8 52 h344" stroke="#DCC9A0" stroke-width="1.4"/>'
          + body
          + '<rect x="8" y="' + fy + '" width="344" height="' + (H - fy - 6) + '" rx="10" fill="#FFFDF9" stroke="#C9B48C" stroke-width="1.4"/>'
          + noteLines.map((ln, i) => '<text x="180" y="' + (fy + 20 + i * 17) + '" font-size="15" font-weight="700" text-anchor="middle" fill="#4A3418">' + esc(ln) + '</text>').join('')
          + '</g></svg></div>';
      }

      function tapWord(id) {
        if (done.has(id)) return;
        sel = sel === id ? null : id;
        said = null;
        render();
        if (sel) { api.emit('picked:word'); api.record(api.t({ en: 'Picked the word ', hi: 'शब्द चुना ' }) + id); }
      }
      function tapMeaning(id) {
        if (done.has(id)) return;
        if (!sel) { api.toast(api.t({ en: 'Tap the word first, then its meaning.', hi: 'पहले शब्द छुओ, फिर उसका अर्थ।' })); return; }
        if (sel === id) {
          done.add(id);
          sel = null;
          said = { en: 'Joined: ' + api.t(pairs.find((p) => p.id === id).word) + ' means ' + api.t(pairs.find((p) => p.id === id).meaning) + '.', hi: 'जुड़ गया: ' + pairs.find((p) => p.id === id).word.hi + ' का अर्थ है ' + pairs.find((p) => p.id === id).meaning.hi + '।' };
          render();
          api.emit('paired:right');
          api.record(api.t({ en: 'Joined a word to its meaning', hi: 'शब्द और अर्थ जोड़े' }));
          if (done.size === pairs.length) { api.celebrate(); api.emit('done'); }
        } else {
          shake = id;
          render();
          api.emit('paired:wrong');
          api.toast(api.t({ en: 'This slip belongs to another word. Read it once more.', hi: 'यह पर्ची किसी और शब्द की है। एक बार फिर पढ़ो।' }));
          setTimeout(() => { shake = null; render(); }, calm ? 0 : 420);
        }
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reset') { done.clear(); sel = null; said = null; shake = null; render(); api.emit('reset'); return; }
        if (key.indexOf('word:') === 0) tapWord(key.slice(5));
        else if (key.indexOf('meaning:') === 0) tapMeaning(key.slice(8));
      });
      root.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const b = e.target.closest && e.target.closest('[data-key]');
        if (!b) return;
        e.preventDefault();
        b.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });

      render();
      return { destroy() {}, state() { return { joined: [...done], sel }; } };
    },
  });
})();
