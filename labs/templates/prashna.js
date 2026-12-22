// Template: Prashna. A word is shown with its ending, and the child picks the question-and-answer pair that
// fits it: एषः कः for a masculine word, एषा का for a feminine one, एतत् किम् for a neuter one. The pair, the
// question word and the full sentence are all computed from the word's own last letter.
// Config: { items: [{ word: 'बालकः', en: 'boy', hi: 'लड़का' }, ...] }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });
  const W = 370, H = 421;
  const INK = '#2B2B2B', GOLD = '#A16207', GREEN = '#0F766E', BLUE = '#1D4ED8', DIM = '#6B7280', RED = '#B91C1C';

  // The ending decides the gender: ः masculine, ा feminine, म् neuter. Nothing else is allowed.
  const PAIR = {
    m: { pron: 'एषः', q: 'कः', at: 'masculine', hi: 'पुल्लिङ्ग' },
    f: { pron: 'एषा', q: 'का', at: 'feminine', hi: 'स्त्रीलिङ्ग' },
    n: { pron: 'एतत्', q: 'किम्', at: 'neuter', hi: 'नपुंसकलिङ्ग' },
  };
  function gender(word) {
    const w = String(word || '');
    if (w.endsWith('ः')) return 'm';
    if (w.endsWith('ा')) return 'f';
    if (w.endsWith('म्')) return 'n';
    return '';
  }
  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (k !== 'items') e.push('unknown key: ' + k); });
    const it = c.items;
    if (!Array.isArray(it) || it.length < 2 || it.length > 4) e.push('items: 2 to 4 words');
    else it.forEach((x, i) => {
      if (!x || typeof x.word !== 'string' || !x.word) { e.push(`items[${i}]: needs a word`); return; }
      if (!gender(x.word)) e.push(`items[${i}]: ${x.word} must end in ः, ा or म् so its gender can be read from the word`);
      ['en', 'hi'].forEach((k) => { if (!x[k] || typeof x[k] !== 'string') e.push(`items[${i}]: needs ${k}`); });
    });
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { items: it.map((x) => ({ word: x.word, en: x.en, hi: x.hi, g: gender(x.word) })) } };
  }

  const CSS = `.pr-wrap{display:block;width:100%}
html.embed .pr-wrap{height:100%;min-height:0;display:flex;flex-direction:column}
html.embed .pr-wrap>svg{width:100%;height:100%;min-height:0}
.pr-stage{display:block;width:100%;height:auto}
.pr-tap{cursor:pointer}`;

  NCA_T.register({
    meta: {
      colour: '#B45309',
      tier: 'mid',
      name: { en: 'Who is it? Which one?', hi: 'यह कौन? वह कौन?' },
      about: { en: 'A word carries its gender in its last letter. Read the ending and pick the question and answer that fit: एषः कः, एषा का, एतत् किम्.', hi: 'शब्द अपना लिङ्ग अपने आख़िरी अक्षर में लिए चलता है। अंत पढ़ो और वह प्रश्न-उत्तर चुनो जो उस पर बैठे: एषः कः, एषा का, एतत् किम्।' },
      subjects: 'sanskrit 6-8 (linga, prashna)',
      config: "{ items: [{ word: 'बालकः', en: 'boy', hi: 'लड़का' }] }",
      targets: ['pick:*', 'again'],
      events: ['answered', 'wrong', 'all'],
      notes: 'The pronoun, the question word and the full sentence are computed from the word\'s final letter (ः, ा, म्), so a row cannot claim a gender its word does not have.',
    },
    id: 'prashna',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys() { return { targets: ['pick:*', 'again'], events: ['answered', 'wrong', 'all'] }; },
    demo: { items: [{ word: 'बालकः', en: 'boy', hi: 'लड़का' }, { word: 'बालिका', en: 'girl', hi: 'लड़की' }, { word: 'पत्रम्', en: 'letter', hi: 'पत्र' }] },
    mount(root, config, api) {
      const { m } = analyse(config);
      const t = (x) => api.t(x);
      const wrap = document.createElement('div');
      wrap.className = 'pr-wrap';
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.setAttribute('class', 'pr-stage');
      svg.setAttribute('role', 'img');
      wrap.appendChild(svg);
      root.appendChild(wrap);
      const done = new Map();
      const tried = new Map();
      let dead = false;

      function draw() {
        if (dead) return;
        let b = `<text x="10" y="18" font-size="15" font-weight="800" fill="#7A5A2A">${esc(t(T('read the ending, pick the pair', 'अंत पढ़ो, जोड़ी चुनो')))}</text>`;
        const top = 28, gap = 8, n = m.items.length;
        const rowH = (H - top - 12 - gap * (n - 1)) / n;
        m.items.forEach((it, i) => {
          const y = top + i * (rowH + gap), p = PAIR[it.g], ok = done.has(i), bad = tried.get(i);
          b += `<rect x="8" y="${y.toFixed(1)}" width="${W - 16}" height="${rowH.toFixed(1)}" rx="14" fill="#FFFFFF" stroke="${ok ? GREEN : '#E3DAC8'}" stroke-width="${ok ? 2 : 1.2}"/>`;
          b += `<text x="18" y="${(y + 16).toFixed(1)}" font-size="15" font-weight="800" fill="${DIM}">${i + 1}</text>`;
          b += `<text x="18" y="${(y + rowH * 0.46).toFixed(1)}" font-size="26" font-weight="700" fill="${INK}">${esc(it.word)}</text>`;
          if (ok) {
            b += `<text x="18" y="${(y + rowH * 0.72).toFixed(1)}" font-size="15" font-weight="800" fill="${GREEN}">${esc(p.pron + ' ' + p.q + '?')}</text>`;
            b += `<text x="18" y="${(y + rowH * 0.9).toFixed(1)}" font-size="16" font-weight="800" fill="${BLUE}">${esc(p.pron + ' ' + it.word)}</text>`;
            b += `<text x="${W - 18}" y="${(y + rowH * 0.46).toFixed(1)}" font-size="15" font-weight="700" text-anchor="end" fill="${GREEN}">${esc(t(T(p.at, p.hi)))}</text>`;
          } else {
            const cw = 78, chh = 40, kx0 = W - 18 - cw * 3 - 8;
            ['m', 'f', 'n'].forEach((g, j) => {
              const q = PAIR[g], x = kx0 + j * (cw + 4), on = bad === g;
              b += `<g class="pr-tap" data-key="pick:${i}:${g}" role="button" tabindex="0" aria-label="${esc(q.pron + ' ' + q.q)}">`;
              b += `<rect x="${x.toFixed(1)}" y="${(y + rowH * 0.3).toFixed(1)}" width="${cw}" height="${chh}" rx="10" fill="${on ? '#FEE2E2' : '#F3EADB'}" stroke="${on ? RED : GOLD}" stroke-width="1.6"/>`;
              b += `<text x="${(x + cw / 2).toFixed(1)}" y="${(y + rowH * 0.3 + 17).toFixed(1)}" font-size="15" font-weight="800" text-anchor="middle" fill="${on ? RED : '#7A5A2A'}">${esc(q.pron)}</text>`;
              b += `<text x="${(x + cw / 2).toFixed(1)}" y="${(y + rowH * 0.3 + 33).toFixed(1)}" font-size="15" text-anchor="middle" fill="${on ? RED : '#7A5A2A'}">${esc(q.q)}</text>`;
              b += '</g>';
            });
          }
        });
        b += `<text x="10" y="${H - 2}" font-size="15" fill="${DIM}">${esc(t(T('the last letter carries the gender', 'आख़िरी अक्षर लिङ्ग बताता है')))}</text>`;
        svg.innerHTML = b;
      }
      function tap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const key = g.getAttribute('data-key');
        if (key === 'again') { done.clear(); tried.clear(); draw(); return; }
        const [, i, pick] = key.split(':');
        const idx = +i;
        if (done.has(idx)) return;
        if (pick === m.items[idx].g) {
          done.set(idx, pick);
          tried.delete(idx);
          api.record(t(T('Answered: ', 'उत्तर दिया: ')) + PAIR[pick].pron + ' ' + m.items[idx].word);
          api.emit('answered');
          if (done.size === m.items.length) api.emit('all');
        } else {
          tried.set(idx, pick);
          api.record(t(T('Wrong pair for ', 'ग़लत जोड़ी ')) + m.items[idx].word);
          api.emit('wrong');
        }
        draw();
      }
      svg.addEventListener('click', tap);
      svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } });
      const ro = new ResizeObserver(() => draw());
      ro.observe(wrap);
      draw();
      return { destroy() { dead = true; ro.disconnect(); svg.removeEventListener('click', tap); }, state() { return { done: [...done.keys()] }; } };
    },
  });
})();
