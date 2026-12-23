// Template: Conjunct letters. Devanagari joins consonants: the first loses its vowel with a virama and the two are
// written as one letter. Three modes, all computed from the word itself by the same splitter:
//   join  - two letters and the conjunct they make (क + ष = क्ष)
//   find  - a real word with each conjunct ringed; tap one to see the two letters inside it
//   varna - one word broken into every letter it holds (वर्ण-वियोग), with the vowel each letter carries
// Config: { mode: 'join', items: [{ a: 'क', b: 'ष' }] }  or  { mode: 'find'|'varna', words: ['क्रीडा'] }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });
  const D = (n) => String(n).replace(/[0-9]/g, (d) => '०१२३४५६७८९'[+d]);

  const CONS = 'कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसह';
  const VOW = 'अआइईउऊऋॠऌॡएऐओऔ';
  const SIGN = { 'ा': 'आ', 'ि': 'इ', 'ी': 'ई', 'ु': 'उ', 'ू': 'ऊ', 'ृ': 'ऋ', 'ॄ': 'ॠ', 'े': 'ए', 'ै': 'ऐ', 'ो': 'ओ', 'ौ': 'औ' };
  const VIR = '्';

  // Break a Devanagari word into what is really written: conjuncts, syllables with a sign, dead consonants, vowels.
  function letters(word) {
    const w = [...String(word)], out = [];
    let i = 0;
    while (i < w.length) {
      const c = w[i];
      if (CONS.includes(c)) {
        const parts = [c];
        let j = i + 1;
        while (w[j] === VIR && w[j + 1] && CONS.includes(w[j + 1])) { parts.push(w[j + 1]); j += 2; }
        if (parts.length > 1) {
          out.push({ t: 'conj', parts, s: parts.join(VIR) });
          i = j;
        } else {
          i = j;
          out.push({ t: 'syl', c, s: '', v: 'अ' });
        }
        if (w[i] && SIGN[w[i]]) { out.push({ t: 'sign', s: w[i], v: SIGN[w[i]] }); i++; }
        else if (w[i] === VIR) { out.push({ t: 'dead', s: VIR }); i++; }
        continue;
      }
      if (VOW.includes(c)) { out.push({ t: 'vowel', s: c, v: c }); i++; continue; }
      out.push({ t: 'other', s: c }); i++;
    }
    return out;
  }
  const conjuncts = (word) => letters(word).filter((x) => x.t === 'conj');

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['mode', 'items', 'words'].includes(k)) e.push('unknown key: ' + k); });
    const mode = c.mode == null ? 'join' : c.mode;
    if (!['join', 'find', 'varna'].includes(mode)) e.push("mode: 'join', 'find' or 'varna'");
    if (mode === 'join') {
      const it = c.items;
      if (!Array.isArray(it) || it.length < 1 || it.length > 3) e.push('items: 1 to 3 letter pairs');
      (Array.isArray(it) ? it : []).forEach((p, i) => {
        if (!p || typeof p.a !== 'string' || typeof p.b !== 'string' || p.a.length !== 1 || p.b.length !== 1) { e.push(`item ${i + 1}: needs one letter in a and one in b`); return; }
        if (!CONS.includes(p.a) || !CONS.includes(p.b)) e.push(`item ${i + 1}: a and b must be consonants`);
      });
    } else {
      const ws = c.words;
      if (!Array.isArray(ws) || ws.length < 1 || ws.length > 3) e.push('words: 1 to 3 words');
      (Array.isArray(ws) ? ws : []).forEach((w, i) => {
        if (typeof w !== 'string' || !w) { e.push(`word ${i + 1}: needs a word`); return; }
        if (mode === 'find' && !conjuncts(w).length) e.push(`word ${i + 1}: ${w} holds no conjunct`);
      });
    }
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { mode, items: c.items || [], words: c.words || [] } };
  }

  const CSS = `.cj-wrap{display:block;width:100%}
.cj-stage{display:block;width:100%;height:auto}
.cj-tap{cursor:pointer}`;

  NCA_T.register({
    meta: {
      colour: '#1D4ED8',
      tier: 'mid',
      name: { en: 'Conjunct letters', hi: 'संयुक्ताक्षर' },
      about: { en: 'Two consonants join into one letter: the first drops its vowel with a virama. Join a pair, find the conjuncts inside a real word, or break a word into every letter it holds.', hi: 'दो व्यञ्जन मिलकर एक अक्षर बनते हैं: पहला अपना स्वर हलंत से छोड़ देता है। जोड़ी जोड़ो, असली शब्द के अंदर संयुक्ताक्षर ढूँढो, या शब्द को उसके हर वर्ण में तोड़ो।' },
      subjects: 'sanskrit 6-8 (samyukta-akshara, varna-viyoga)',
      config: "{ mode: 'join', items: [ { a: 'क', b: 'ष' } ] }",
      targets: ['join:*', 'part:*', 'break', 'again'],
      events: ['joined', 'found', 'split', 'done'],
      notes: 'The conjunct and the letter breakdown are both produced from the word itself by one splitter, so the joined letter and the letters named under it cannot disagree.',
    },
    id: 'conjunct',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys() { return { targets: ['join:*', 'part:*', 'break', 'again'], events: ['joined', 'found', 'split', 'done'] }; },
    demo: { mode: 'join', items: [{ a: 'क', b: 'ष' }, { a: 'त', b: 'र' }] },
    mount(root, config, api) {
      const t = (x) => api.t(x);
      const m = analyse(config).m;
      const done = new Set();
      let broken = false, last = -1, dead = false;

      root.innerHTML = '<div class="cj-wrap"><svg class="cj-stage" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg></div>';
      const wrap = root.querySelector('.cj-wrap');
      const svg = root.querySelector('svg');
      const INK = '#1C1B1A', DIM = '#6B6152', GOLD = '#B08A4F', BLUE = '#1D4ED8', GREEN = '#0F766E';

      const head = (en, hi, right) => `<text x="10" y="20" font-size="14" font-weight="800" fill="${INK}">${esc(t(T(en, hi)))}</text>` +
        (right ? `<text x="360" y="20" font-size="11" text-anchor="end" fill="${DIM}">${esc(t(right))}</text>` : '');

      function drawJoin(W, H) {
        let b = head('Two letters, one sound', 'दो अक्षर, एक ध्वनि', T('the first loses its vowel', 'पहला अपना स्वर छोड़ता है'));
        const n = m.items.length, gap = 10, top = 34, bot = H - 96;
        const rowH = (bot - top - gap * (n - 1)) / n;
        m.items.forEach((p, i) => {
          const y = top + i * (rowH + gap), j = done.has(i);
          const conj = p.a + VIR + p.b;
          b += `<rect x="8" y="${y.toFixed(1)}" width="${W - 16}" height="${rowH.toFixed(1)}" rx="14" fill="#FFFFFF" stroke="#E3DAC8"/>`;
          b += `<text x="18" y="${(y + 16).toFixed(1)}" font-size="10" font-weight="800" fill="${DIM}">${i + 1}</text>`;
          b += `<text x="20" y="${(y + rowH * 0.42).toFixed(1)}" font-size="34" font-weight="700" fill="${INK}">${esc(p.a)}</text>`;
          b += `<text x="64" y="${(y + rowH * 0.42).toFixed(1)}" font-size="22" font-weight="700" fill="${GOLD}">+</text>`;
          b += `<text x="92" y="${(y + rowH * 0.42).toFixed(1)}" font-size="34" font-weight="700" fill="${INK}">${esc(p.b)}</text>`;
          if (!j) {
            b += `<g class="cj-tap" data-key="join:${i}" role="button" tabindex="0" aria-label="${esc(t(T('join', 'जोड़ो')))}">`;
            b += `<rect x="${W - 130}" y="${(y + rowH * 0.42 - 24).toFixed(1)}" width="110" height="42" rx="11" fill="#F3EADB" stroke="${GOLD}" stroke-width="1.6"/>`;
            b += `<text x="${W - 75}" y="${(y + rowH * 0.42 + 3).toFixed(1)}" font-size="15" font-weight="800" text-anchor="middle" fill="#7A5A2A">${esc(t(T('join', 'जोड़ो')))}</text></g>`;
          } else {
            b += `<rect x="${W - 140}" y="${(y + rowH * 0.42 - 34).toFixed(1)}" width="120" height="64" rx="12" fill="#ECFDF5" stroke="${GREEN}" stroke-width="1.5"/>`;
            b += `<text x="${W - 80}" y="${(y + rowH * 0.42 + 12).toFixed(1)}" font-size="40" font-weight="800" text-anchor="middle" fill="${GREEN}">${esc(conj)}</text>`;
            b += `<text x="${W - 80}" y="${(y + rowH * 0.42 + 26).toFixed(1)}" font-size="10" text-anchor="middle" fill="${GREEN}">${esc(p.a + '् + ' + p.b)}</text>`;
          }
          b += '</g>';
        });
        const sel = last >= 0 ? m.items[last] : null;
        b += `<rect x="8" y="${(H - 88).toFixed(1)}" width="${W - 16}" height="80" rx="14" fill="#FFF7E8" stroke="${GOLD}55"/>`;
        b += `<text x="20" y="${(H - 64).toFixed(1)}" font-size="13" font-weight="800" fill="#7A5A2A">${esc(sel ? t(T(sel.a + ' + ' + sel.b + ' = ' + sel.a + VIR + sel.b, sel.a + ' + ' + sel.b + ' = ' + sel.a + VIR + sel.b)) : t(T('Tap join.', 'जोड़ो दबाओ।')))}</text>`;
        b += `<text x="20" y="${(H - 44).toFixed(1)}" font-size="12" fill="#3B3325">${esc(t(T('The first letter loses its vowel: a virama sits under it.', 'पहला अक्षर अपना स्वर छोड़ता है: नीचे हलंत लगता है।')))}</text>`;
        b += `<text x="20" y="${(H - 26).toFixed(1)}" font-size="12" fill="#3B3325">${esc(t(T('The two are then written as one letter.', 'फिर दोनों एक अक्षर की तरह लिखे जाते हैं।')))}</text>`;
        return b;
      }

      function drawFind(W, H) {
        let b = head('Read the word, find the conjunct', 'शब्द पढ़ो, संयुक्ताक्षर ढूँढो', T('tap a ring', 'घेरे को दबाओ'));
        const n = m.words.length, gap = 10, top = 34, bot = H - 96;
        const rowH = (bot - top - gap * (n - 1)) / n;
        m.words.forEach((word, wi) => {
          const y = top + wi * (rowH + gap);
          b += `<rect x="8" y="${y.toFixed(1)}" width="${W - 16}" height="${rowH.toFixed(1)}" rx="14" fill="#FFFFFF" stroke="#E3DAC8"/>`;
          b += `<text x="18" y="${(y + 16).toFixed(1)}" font-size="10" font-weight="800" fill="${DIM}">${wi + 1}</text>`;
          b += `<text x="20" y="${(y + rowH * 0.42).toFixed(1)}" font-size="${Math.min(26, rowH * 0.4).toFixed(0)}" font-weight="700" fill="${INK}">${esc(word)}</text>`;
          const cs = conjuncts(word);
          cs.forEach((c, ci) => {
            const on = done.has(wi + ':' + ci);
            b += `<g class="cj-tap" data-key="part:${wi}:${ci}" role="button" tabindex="0" aria-label="${esc(c.s)}">`;
            b += `<rect x="${(20 + ci * 46).toFixed(1)}" y="${(y + rowH * 0.54).toFixed(1)}" width="40" height="34" rx="9" fill="${on ? '#DBEAFE' : '#F3EADB'}" stroke="${on ? BLUE : GOLD}" stroke-width="1.5"/>`;
            b += `<text x="${(40 + ci * 46).toFixed(1)}" y="${(y + rowH * 0.54 + 24).toFixed(1)}" font-size="17" font-weight="800" text-anchor="middle" fill="${on ? BLUE : '#7A5A2A'}">${esc(c.s)}</text>`;
            b += '</g>';
          });
          const shown = cs.filter((c, ci) => done.has(wi + ':' + ci));
          if (shown.length) {
            b += `<text x="${(20 + cs.length * 50).toFixed(1)}" y="${(y + rowH * 0.54 + 24).toFixed(1)}" font-size="15" font-weight="800" fill="${GREEN}">= ${esc(shown[shown.length - 1].parts.join('् + '))}</text>`;
          }
        });
        b += `<rect x="8" y="${(H - 88).toFixed(1)}" width="${W - 16}" height="80" rx="14" fill="#FFF7E8" stroke="${GOLD}55"/>`;
        b += `<text x="20" y="${(H - 64).toFixed(1)}" font-size="13" font-weight="800" fill="#7A5A2A">${esc(t(T('A conjunct hides two letters.', 'संयुक्ताक्षर में दो अक्षर छिपे हैं।')))}</text>`;
        b += `<text x="20" y="${(H - 44).toFixed(1)}" font-size="12" fill="#3B3325">${esc(t(T('Tap a ring and read the two letters inside.', 'घेरा दबाओ और उसके दो अक्षर पढ़ो।')))}</text>`;
        return b;
      }

      function drawVarna(W, H) {
        const word = m.words[0];
        const ls = letters(word);
        let b = head('Break the word into letters', 'शब्द को वर्णों में तोड़ो', T('varna-viyoga', 'वर्ण-वियोग'));
        b += `<rect x="8" y="30" width="${W - 16}" height="70" rx="14" fill="#FFFFFF" stroke="#E3DAC8"/>`;
        b += `<text x="${W / 2}" y="76" font-size="38" font-weight="700" text-anchor="middle" fill="${INK}">${esc(word)}</text>`;
        if (!broken) {
          b += `<g class="cj-tap" data-key="break" role="button" tabindex="0" aria-label="${esc(t(T('break it', 'तोड़ो')))}">`;
          b += `<rect x="${W / 2 - 70}" y="112" width="140" height="44" rx="12" fill="#F3EADB" stroke="${GOLD}" stroke-width="1.6"/>`;
          b += `<text x="${W / 2}" y="140" font-size="16" font-weight="800" text-anchor="middle" fill="#7A5A2A">${esc(t(T('break it', 'तोड़ो')))}</text></g>`;
          b += `<rect x="8" y="176" width="${W - 16}" height="${(H - 176 - 96).toFixed(1)}" rx="14" fill="#FFFFFF" stroke="#E3DAC8"/>`;
          b += `<text x="20" y="204" font-size="13" font-weight="800" fill="${BLUE}">${esc(t(T('What a letter is', 'वर्ण क्या है')))}</text>`;
          const lines = [
            T('A consonant carries अ unless a sign follows it.', 'जब तक चिह्न न लगे, व्यञ्जन के साथ अ रहता है।'),
            T('A virama under a consonant takes its vowel away.', 'व्यञ्जन के नीचे हलंत उसका स्वर हटा देता है।'),
            T('Two consonants written as one letter are still two letters.', 'एक अक्षर की तरह लिखे दो व्यञ्जन फिर भी दो वर्ण होते हैं।'),
          ];
          lines.forEach((ln, i) => {
            b += `<text x="20" y="${228 + i * 40}" font-size="12" fill="#3B3325">${esc(t(ln))}</text>`;
          });
        } else {
          const per = Math.min(ls.length, 5), rows = Math.ceil(ls.length / per);
          const top = 118, cw = (W - 32) / per, chh = Math.min(96, (H - top - 110) / rows);
          ls.forEach((l, i) => {
            const x = 16 + (i % per) * cw, y = top + Math.floor(i / per) * (chh + 6);
            const big = l.t === 'conj' ? l.s : l.t === 'syl' ? l.c : l.s;
            const small = l.t === 'conj' ? l.parts.join('् + ') : l.t === 'syl' ? (l.v === 'अ' ? t(T('with अ', 'अ के साथ')) : l.v) : l.t === 'dead' ? t(T('no vowel', 'स्वर नहीं')) : l.t === 'sign' ? l.v : '';
            b += `<rect x="${(x + 2).toFixed(1)}" y="${y.toFixed(1)}" width="${(cw - 4).toFixed(1)}" height="${chh.toFixed(1)}" rx="10" fill="#EFF6FF" stroke="${BLUE}55"/>`;
            b += `<text x="${(x + cw / 2).toFixed(1)}" y="${(y + chh * 0.55).toFixed(1)}" font-size="${Math.min(30, chh * 0.4).toFixed(0)}" font-weight="800" text-anchor="middle" fill="${BLUE}">${esc(big)}</text>`;
            b += `<text x="${(x + cw / 2).toFixed(1)}" y="${(y + chh * 0.84).toFixed(1)}" font-size="11" text-anchor="middle" fill="${DIM}">${esc(small)}</text>`;
          });
          b += `<text x="16" y="${(H - 96).toFixed(1)}" font-size="12" font-weight="700" fill="${GOLD}">${esc(t(T(`${D(ls.length)} letters in all`, `कुल ${D(ls.length)} वर्ण`)))}</text>`;
        }
        b += `<rect x="8" y="${(H - 88).toFixed(1)}" width="${W - 16}" height="80" rx="14" fill="#FFF7E8" stroke="${GOLD}55"/>`;
        b += `<text x="20" y="${(H - 70).toFixed(1)}" font-size="13" font-weight="800" fill="#7A5A2A">${esc(t(T('Every letter is counted once.', 'हर वर्ण एक बार गिना जाता है।')))}</text>`;
        b += `<text x="20" y="${(H - 50).toFixed(1)}" font-size="12" fill="#3B3325">${esc(t(T('A consonant carries अ unless a sign says otherwise.', 'जब तक चिह्न कुछ और न कहे, व्यञ्जन के साथ अ रहता है।')))}</text>`;
        b += `<text x="20" y="${(H - 32).toFixed(1)}" font-size="12" fill="#3B3325">${esc(t(T('A virama takes that vowel away.', 'हलंत उसका स्वर हटा देता है।')))}</text>`;
        return b;
      }

      function draw() {
        if (dead) return;
        const W = 370, H = 421;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.innerHTML = m.mode === 'join' ? drawJoin(W, H) : m.mode === 'find' ? drawFind(W, H) : drawVarna(W, H);
      }

      function tap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const key = g.getAttribute('data-key');
        if (key === 'again') { done.clear(); broken = false; last = -1; draw(); return; }
        if (key === 'break') { broken = true; api.record(T('Broke the word into letters', 'शब्द को वर्णों में तोड़ा')); api.emit('split'); draw(); return; }
        if (key.startsWith('join:')) {
          const i = Number(key.split(':')[1]);
          if (done.has(i)) return;
          done.add(i); last = i;
          const p = m.items[i];
          api.record(T('Joined ', 'जोड़ा ') + p.a + ' + ' + p.b + ' = ' + p.a + VIR + p.b);
          api.emit('joined');
          if (done.size === m.items.length) api.emit('done');
        } else {
          const [, wi, ci] = key.split(':');
          const k = wi + ':' + ci;
          if (done.has(k)) return;
          done.add(k);
          const c = conjuncts(m.words[+wi])[+ci];
          api.record(T('Found ', 'मिला ') + c.s + ' = ' + c.parts.join(' + '));
          api.emit('found');
          if (conjuncts(m.words[+wi]).every((_, i) => done.has(wi + ':' + i))) api.emit('done');
        }
        draw();
      }

      svg.addEventListener('click', tap);
      svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } });
      draw();
      return { destroy() { dead = true; svg.removeEventListener('click', tap); }, state() { return { done: [...done], broken }; } };
    },
  });
})();
