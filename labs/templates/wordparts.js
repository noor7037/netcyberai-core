// NetCyberAI Labs: जोड़कर नया शब्द. Two pieces lie on the desk: a word and a part that can join it. The child taps a
// part, the two pieces slide together and the slate writes the word that comes out, letter for letter, so the picture
// is the joining itself and cannot disagree with it. Only one part makes a real word; the others show the string they
// would make and say why it is not a word.
// Config: { mode: 'join' | 'affix', items: [{ id, base: {en,hi}, options: [{ id, part: {en,hi}, right: bool, why: {en,hi} }], result: {en,hi}, meaning: {en,hi} }] }  2 to 4 items
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const isT = (x) => !!x && typeof x === 'object' && typeof x.en === 'string' && x.en.trim() && typeof x.hi === 'string' && x.hi.trim();
  function wrap(text, maxW, fs) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    const out = []; let line = '';
    words.forEach((w) => {
      const next = line ? line + ' ' + w : w;
      if (next.length * fs * 0.62 > maxW && line) { out.push(line); line = w; } else line = next;
    });
    if (line) out.push(line);
    return out.slice(0, 3);
  }

  // The join itself, computed the way Devanagari writes it: a part that starts with a consonant just follows the word;
  // a part that starts with a vowel sound merges with the vowel the word ends on (अ+आ=आ, अ+उ=ओ, इ+इ=ई ...), so the
  // slate writes हिम + आलय = हिमालय, never "हिमआलय".
  const MATRA = { 'अ': '', 'आ': 'ा', 'इ': 'ि', 'ई': 'ी', 'उ': 'ु', 'ऊ': 'ू', 'ऋ': 'ृ', 'ए': 'े', 'ऐ': 'ै', 'ओ': 'ो', 'औ': 'ौ' };
  const SOUND = { 'ा': 'आ', 'ि': 'इ', 'ी': 'ई', 'ु': 'उ', 'ू': 'ऊ', 'ृ': 'ऋ', 'े': 'ए', 'ै': 'ऐ', 'ो': 'ओ', 'ौ': 'औ' };
  const LONG = { 'अ': 'आ', 'इ': 'ई', 'उ': 'ऊ' };
  function endVowel(w) {
    const last = w.slice(-1);
    if (SOUND[last]) return SOUND[last];
    if (/[\u0915-\u0939\u0958-\u095F]/.test(last)) return 'अ';
    return null;
  }
  function mergeVowels(a, b) {
    if (a === b && LONG[a]) return LONG[a];
    if (a === 'आ' || a === 'अ') {
      if (b === 'आ' || b === 'अ') return 'आ';
      if (b === 'इ' || b === 'ई') return 'ए';
      if (b === 'उ' || b === 'ऊ') return 'ओ';
      if (b === 'ए' || b === 'ऐ') return 'ऐ';
      if (b === 'ओ' || b === 'औ') return 'औ';
    }
    if ((a === 'इ' || a === 'ई') && (b === 'इ' || b === 'ई')) return 'ई';
    if ((a === 'उ' || a === 'ऊ') && (b === 'उ' || b === 'ऊ')) return 'ऊ';
    if (a === 'ए' && b === 'अ') return 'ए';
    if (a === 'ओ' && b === 'अ') return 'ओ';
    return null;
  }
  function join(base, part) {
    const b = String(base || ''), p = String(part || '');
    if (!p) return b;
    const dev = /[\u0900-\u097F]/.test(b + p);
    if (!dev) return b + p;
    const pv = SOUND[p.slice(0, 1)] || p.slice(0, 1);
    const isVowel = !!MATRA[p.slice(0, 1)];
    if (!isVowel) return b + p;
    const bv = endVowel(b);
    if (!bv) return b + p;
    const v = mergeVowels(bv, pv);
    if (!v) return b + p;
    const rest = p.slice(1);
    if (v === bv) return b + rest;
    const matra = MATRA[v];
    if (SOUND[b.slice(-1)]) return b.slice(0, -1) + matra + rest;
    return b + matra + rest;
  }

  NCA_T.register({
    id: 'wordparts',
    meta: {
      colour: '#0F766E',
      tier: 'easy',
      name: { en: 'Join and make a word', hi: 'जोड़कर नया शब्द' },
      about: { en: 'A word and a part lie on the desk. Tap a part and the two join: the slate writes exactly the letters that come out, and only one part makes a real word.', hi: 'मेज़ पर एक शब्द और उसके जुड़ने वाले हिस्से रखे हैं। कोई हिस्सा छुओ और दोनों जुड़ जाते हैं: स्लेट पर ठीक वही अक्षर लिखे जाते हैं जो बनते हैं, और सिर्फ़ एक हिस्से से असली शब्द बनता है।' },
      subjects: 'hindi 4-8 (नए शब्द, संधि, उपसर्ग-प्रत्यय)',
      config: '{ mode: "join"|"affix", items: [{ id, base, options: [{ id, part, right, why }], result, meaning }] }  2 to 4 items',
      targets: ['reset', 'opt:0', 'opt:1', 'opt:2'],
      events: ['joined:right', 'joined:wrong', 'done', 'reset'],
      notes: 'The joined word is base + part concatenated by code, and validate() fails a config whose result is not that concatenation, so the slate and the answer cannot drift.',
    },
    css: `
.wp-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.wp-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.wp-tap { cursor: pointer; }
.wp-tap text { pointer-events: none; }
.wp-shake { animation: wp-shake .34s ease-in-out 1; }
@keyframes wp-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
@media (prefers-reduced-motion: reduce) { .wp-shake { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.mode !== 'join' && c.mode !== 'affix') e.push('mode: "join" or "affix"');
      if (!Array.isArray(c.items) || c.items.length < 2 || c.items.length > 4) { e.push('items: 2 to 4'); return e; }
      const ids = new Set();
      c.items.forEach((it, i) => {
        const w = 'item ' + (i + 1);
        if (!it || typeof it !== 'object') { e.push(w + ': must be an object'); return; }
        if (!it.id || !/^[A-Za-z0-9_-]{1,24}$/.test(it.id)) e.push(w + ': id: letters, digits, - and _ only');
        else if (ids.has(it.id)) e.push(w + ': duplicate id ' + it.id); else ids.add(it.id);
        if (!isT(it.base)) e.push(w + ': base needs en and hi');
        if (!isT(it.result)) e.push(w + ': result needs en and hi');
        if (!isT(it.meaning)) e.push(w + ': meaning needs en and hi');
        if (!Array.isArray(it.options) || it.options.length < 2 || it.options.length > 3) { e.push(w + ': options: 2 to 3'); return; }
        const right = it.options.filter((o) => o && o.right);
        if (right.length !== 1) e.push(w + ': exactly one option must be right');
        it.options.forEach((o, j) => {
          const ow = w + ' option ' + (j + 1);
          if (!o || typeof o !== 'object') { e.push(ow + ': must be an object'); return; }
          if (!o.id || !/^[A-Za-z0-9_-]{1,24}$/.test(o.id)) e.push(ow + ': id: letters, digits, - and _ only');
          if (!isT(o.part)) e.push(ow + ': part needs en and hi');
          if (!isT(o.why)) e.push(ow + ': why needs en and hi');
          if (o.right && isT(it.base) && isT(o.part) && isT(it.result)) {
            const jh = join(it.base.hi, o.part.hi), je = join(it.base.en, o.part.en);
            if (jh !== it.result.hi) e.push(ow + ': ' + it.base.hi + ' + ' + o.part.hi + ' makes ' + jh + ', not ' + it.result.hi);
            if (je !== it.result.en) e.push(ow + ': ' + it.base.en + ' + ' + o.part.en + ' makes ' + je + ', not ' + it.result.en);
          }
        });
      });
      return e;
    },

    keys() { return { targets: ['reset', 'opt:0', 'opt:1', 'opt:2'], events: ['joined:right', 'joined:wrong', 'done', 'reset'] }; },

    demo: {
      mode: 'join',
      items: [
        {
          id: 'himalay', base: { en: 'हिम', hi: 'हिम' }, result: { en: 'हिमालय', hi: 'हिमालय' },
          meaning: { en: 'the Himalaya, the home of snow', hi: 'हिमालय, बर्फ़ का घर' },
          options: [
            { id: 'a', part: { en: 'आलय', hi: 'आलय' }, right: true, why: { en: 'आलय means a home, so हिम + आलय is the home of snow.', hi: 'आलय का मतलब घर है, इसलिए हिम + आलय बर्फ़ का घर है।' } },
            { id: 'b', part: { en: 'उदय', hi: 'उदय' }, right: false, why: { en: 'उदय is rising, which goes with the sun, not with snow.', hi: 'उदय का मतलब उगना है, जो सूरज के साथ आता है, बर्फ़ के साथ नहीं।' } },
          ],
        },
        {
          id: 'pustakalay', base: { en: 'पुस्तक', hi: 'पुस्तक' }, result: { en: 'पुस्तकालय', hi: 'पुस्तकालय' },
          meaning: { en: 'a library, the home of books', hi: 'जहाँ किताबें रहती हैं, किताबों का घर' },
          options: [
            { id: 'a', part: { en: 'अस्त', hi: 'अस्त' }, right: false, why: { en: 'अस्त is setting, as of the sun; it does not make a word with पुस्तक.', hi: 'अस्त का मतलब डूबना है, जैसे सूरज; पुस्तक से यह शब्द नहीं बनता।' } },
            { id: 'b', part: { en: 'आलय', hi: 'आलय' }, right: true, why: { en: 'आलय is a home, so पुस्तक + आलय is the home of books.', hi: 'आलय का मतलब घर है, इसलिए पुस्तक + आलय किताबों का घर है।' } },
          ],
        },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const items = Array.isArray(c.items) ? c.items : [];
      const calm = reducedMotion();
      const T = (o) => esc(api.t(o));
      let at = 0;
      let joined = null;      // the string the slate shows
      let good = null;        // true when that string is the real word
      let said = null;
      let shake = null;

      function render() {
        const done = at >= items.length;
        const H = 421;
        const head = '<rect width="370" height="' + H + '" fill="#EFE7D6"/>'
          + '<rect x="0" y="0" width="370" height="26" fill="#DED2B8"/>'
          + '<g transform="translate(5,0)">'
          + '<text x="12" y="19" font-size="15" font-weight="700" fill="#5B4A22">' + T(done ? { en: 'all words made', hi: 'सारे शब्द बन गए' } : { en: 'word ' + (at + 1) + ' of ' + items.length, hi: 'शब्द ' + (at + 1) + ' / ' + items.length }) + '</text>'
          + '<g class="wp-tap" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से' })) + '">'
          + '<rect x="280" y="0" width="76" height="26" rx="8" fill="#FFFDF9" stroke="#C9B48C" stroke-width="1.2"/>'
          + '<text x="318" y="19" font-size="15" font-weight="700" text-anchor="middle" fill="#5B4A22">' + T({ en: 'again', hi: 'फिर से' }) + '</text></g></g>';

        if (done) {
          // done state: the slate holds the words the child made; below it, the parts that built each one
          const words = items.map((x) => api.t(x.result)).join(' · ');
          const wl = wrap(words, 300, 18).slice(0, 3);
          const slate = '<rect x="12" y="34" width="336" height="100" rx="8" fill="#2F3A33" stroke="#4B5A50" stroke-width="2"/>'
            + wl.map((ln, i) => '<text x="180" y="' + (wl.length === 1 ? 94 : (wl.length === 2 ? 84 : 70) + i * 26) + '" font-size="18" font-weight="700" text-anchor="middle" fill="#F4F1E4">' + esc(ln) + '</text>').join('');
          const top = 148;
          const step = Math.min(54, Math.floor((402 - top - 20) / Math.max(1, items.length)));
          let rows = '';
          items.forEach((x, i) => {
            const right = x.options.filter((o) => o.right)[0];
            const y = top + 22 + i * step;
            rows += '<text x="180" y="' + y + '" font-size="15" font-weight="700" text-anchor="middle" fill="#2A2115">'
              + esc(api.t(x.base) + ' + ' + (right ? api.t(right.part) : '') + ' = ' + api.t(x.result)) + '</text>'
              + '<text x="180" y="' + (y + 18) + '" font-size="15" text-anchor="middle" fill="#5B5346">' + esc(api.t(x.meaning)) + '</text>';
          });
          root.innerHTML = '<div class="wp-wrap"><svg class="wp-stage" viewBox="0 0 370 ' + H + '" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">'
            + head + slate
            + '<rect x="12" y="' + top + '" width="336" height="' + Math.min(H - top - 8, Math.max(140, 22 + items.length * step + 10)) + '" rx="8" fill="#FFFDF9" stroke="#C9B48C" stroke-width="1.4"/>'
            + rows + '</svg></div>';
        }

        const it = items[at];
        const word = joined != null ? joined : api.t(it.base) + ' + ___';
        const wordFs = String(word).length > 12 ? 22 : 28;
        const meanings = wrap(api.t(it.meaning), 320, 15);
        let opts = '';
        // Three parts need a tighter pitch: at 62 the third tile ran under the meaning panel and a child could not
        // press its middle (found by the real-player probe at phone width, 4:59 AM).
        const pitch = it.options.length >= 3 ? 54 : 62;
        it.options.forEach((o, j) => {
          const y = 150 + j * pitch;
          const on = joined != null && good && o.right;
          const cls = 'wp-tap' + (shake === j ? ' wp-shake' : '');
          opts += '<g class="' + cls + '" data-key="opt:' + j + '" role="button" tabindex="0" aria-label="' + esc(api.t(o.part)) + '">'
            + '<rect x="172" y="' + y + '" width="176" height="44" rx="8" fill="' + (on ? '#E4F3EA' : '#E8D9A8') + '" stroke="' + (on ? '#0F766E' : '#B08A4F') + '" stroke-width="' + (on ? 2.2 : 1.4) + '"/>'
            + '<text x="260" y="' + (y + 29) + '" font-size="18" font-weight="700" text-anchor="middle" fill="#33230F">' + esc(o.part.hi) + '</text></g>';
        });
        root.innerHTML = '<div class="wp-wrap"><svg class="wp-stage" viewBox="0 0 370 ' + H + '" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">'
          + head
          // the slate: exactly the letters that came out of the join
          + '<rect x="12" y="34" width="336" height="100" rx="8" fill="#2F3A33" stroke="#4B5A50" stroke-width="2"/>'
          + '<text x="180" y="' + (joined != null ? 100 : 94) + '" font-size="' + wordFs + '" font-weight="700" text-anchor="middle" fill="' + (good === false ? '#FBE6E3' : '#F4F1E4') + '">' + esc(word) + '</text>'
          // the word tile and the part tiles
          + '<g><rect x="12" y="152" width="150" height="48" rx="8" fill="#D9A768" stroke="#A9713A" stroke-width="1.4"/>'
          + '<rect x="18" y="156" width="138" height="40" rx="6" fill="none" stroke="#B87C3E" stroke-width="1"/>'
          + '<text x="87" y="183" font-size="18" font-weight="700" text-anchor="middle" fill="#33230F">' + esc(it.base.hi) + '</text></g>'
          + '<text x="166" y="183" font-size="20" font-weight="700" text-anchor="middle" fill="#5B4A22">+</text>'
          + opts
          // the meaning of the word once it is made
          + '<rect x="12" y="312" width="336" height="' + (H - 320) + '" rx="8" fill="#FFFDF9" stroke="#C9B48C" stroke-width="1.4"/>'
          + (good
            ? meanings.map((ln, i) => '<text x="180" y="' + (336 + i * 20) + '" font-size="15" font-weight="700" text-anchor="middle" fill="#2A2115">' + esc(ln) + '</text>').join('')
              + (said ? '<text x="180" y="' + (334 + meanings.length * 20 + 4) + '" font-size="15" text-anchor="middle" fill="#4B5563">' + esc(String(api.t(said)).slice(0, 90)) + '</text>' : '')
            : '<text x="180" y="344" font-size="15" font-weight="700" text-anchor="middle" fill="#4B5563">' + T(said || { en: 'Tap the part that joins this word.', hi: 'वह हिस्सा छुओ जो इस शब्द से जुड़ता है।' }) + '</text>'
              + '<text x="180" y="370" font-size="15" text-anchor="middle" fill="#6B6560">' + T({ en: 'the slate writes what the two pieces make', hi: 'स्लेट पर वही लिखा जाता है जो दोनों हिस्सों से बनता है' }) + '</text>')
          + '</svg></div>';
      }

      function tap(j) {
        const it = items[at];
        if (!it || !it.options[j]) return;
        const o = it.options[j];
        joined = join(api.t(it.base), api.t(o.part));
        good = !!o.right;
        said = o.why;
        shake = o.right ? null : j;
        render();
        if (o.right) {
          api.emit('joined:right');
          api.record(api.t({ en: 'Made the word ', hi: 'शब्द बनाया ' }) + joined);
          const made = joined;
          at++;
          joined = null;
          good = null;
          shake = null;
          said = { en: 'made ' + made, hi: made + ' बना' };
          render();
          if (at >= items.length) { api.celebrate(); api.emit('done'); }
        } else {
          api.emit('joined:wrong');
          api.toast(api.t({ en: 'Those two pieces do not make a word. Read the slate.', hi: 'इन दो हिस्सों से शब्द नहीं बनता। स्लेट पढ़ो।' }));
        }
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reset') { at = 0; joined = null; good = null; said = null; shake = null; render(); api.emit('reset'); return; }
        if (key.indexOf('opt:') === 0) tap(parseInt(key.slice(4), 10));
      });
      root.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const b = e.target.closest && e.target.closest('[data-key]');
        if (!b) return;
        e.preventDefault();
        b.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });

      render();
      return { destroy() {}, state() { return { at, joined }; } };
    },
  });
})();
