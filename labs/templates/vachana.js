// Template: Vachana. One form at a time, and the child names its number. The queue is built from the stems in
// config, and each form's number is computed by comparing it with the three forms its stem can take, so the
// answer is never typed in beside the form.
// Config: { stems: [{ stem: 'बालक', g: 'm', en: 'boy', hi: 'लड़का' }, ...] }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });
  const W = 370, H = 421;
  const INK = '#2B2B2B', GOLD = '#A16207', GREEN = '#0F766E', DIM = '#6B7280', RED = '#B91C1C', BLUE = '#1D4ED8';
  const NUM = { 1: T('singular', 'एकवचन'), 2: T('dual', 'द्विवचन'), 3: T('plural', 'बहुवचन') };

  function forms(stem, g) {
    const s = String(stem || '');
    if (!s) return null;
    if (g === 'm') return { 1: s + 'ः', 2: s + 'ौ', 3: s + 'ाः' };
    if (g === 'f') { if (!s.endsWith('ा')) return null; const b = s.slice(0, -1); return { 1: s, 2: b + 'े', 3: b + 'ाः' }; }
    if (g === 'n') return { 1: s + 'म्', 2: s + 'े', 3: s + 'ानि' };
    return null;
  }
  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (k !== 'stems') e.push('unknown key: ' + k); });
    const st = c.stems;
    if (!Array.isArray(st) || st.length < 1 || st.length > 3) e.push('stems: 1 to 3 noun stems');
    else st.forEach((x, i) => {
      if (!x || typeof x.stem !== 'string' || !x.stem) { e.push(`stems[${i}]: needs a stem`); return; }
      if (!['m', 'f', 'n'].includes(x.g)) e.push(`stems[${i}]: g must be m, f or n`);
      else if (!forms(x.stem, x.g)) e.push(`stems[${i}]: a feminine stem must end in ा`);
      ['en', 'hi'].forEach((k) => { if (!x[k]) e.push(`stems[${i}]: needs ${k}`); });
    });
    if (e.length) return { errors: e, m: null };
    const queue = [];
    st.forEach((x) => {
      const f = forms(x.stem, x.g);
      [1, 2, 3].forEach((n) => queue.push({ form: f[n], n, stem: x.stem, g: x.g, en: x.en, hi: x.hi }));
    });
    return { errors: e, m: { queue } };
  }

  const CSS = `.va-wrap{display:block;width:100%}
.va-stage{display:block;width:100%;height:auto}
.va-tap{cursor:pointer}`;

  NCA_T.register({
    meta: {
      colour: '#0369A1',
      tier: 'mid',
      name: { en: 'One, two or many?', hi: 'एक, दो या अनेक?' },
      about: { en: 'The last letter of a noun tells its number: ः, म् and a bare ा are one; ौ and े are two; ाः and आनि are many. Read the form and name its number.', hi: 'संज्ञा का आख़िरी अक्षर वचन बताता है: ः, म् और अकेला ा एक हैं; ौ और े दो हैं; ाः और आनि अनेक हैं। रूप पढ़ो और उसका वचन बोलो।' },
      subjects: 'sanskrit 6-8 (vachana)',
      config: "{ stems: [{ stem: 'बालक', g: 'm', en: 'boy', hi: 'लड़का' }] }",
      targets: ['num:*', 'again'],
      events: ['right', 'wrong', 'all'],
      notes: 'Each form\'s number is found by building the stem\'s three forms and matching, so the plate cannot label a form with a number its ending does not carry.',
    },
    id: 'vachana',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys() { return { targets: ['num:*', 'again'], events: ['right', 'wrong', 'all'] }; },
    demo: { stems: [{ stem: 'बालिका', g: 'f', en: 'girl', hi: 'लड़की' }, { stem: 'पत्र', g: 'n', en: 'letter', hi: 'पत्र' }] },
    mount(root, config, api) {
      const { m } = analyse(config);
      const t = (x) => api.t(x);
      const wrap = document.createElement('div');
      wrap.className = 'va-wrap';
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.setAttribute('class', 'va-stage');
      svg.setAttribute('role', 'img');
      wrap.appendChild(svg);
      root.appendChild(wrap);
      let qi = 0, wrong = 0, dead = false;
      // Cell order: a stable per-lab rotation so the three cells are not laid out 1,2,3.
      // Without it a child can tap the cells left to right in the ask order and never read the ask.
      const CELLKEY = m.queue.map((x) => x.stem).filter((v, i, a) => a.indexOf(v) === i).join('|');
      let _h = 0; for (const _c of CELLKEY) _h = (_h * 31 + _c.codePointAt(0)) % 1000003;
      const CELLORDER = [1, 2, 3].slice(_h % 3).concat([1, 2, 3].slice(0, _h % 3));
      const done = [];

      function draw() {
        if (dead) return;
        const it = m.queue[qi] || m.queue[m.queue.length - 1];
        let b = `<text x="10" y="18" font-size="13" font-weight="800" fill="#7A5A2A">${esc(t(T('read the ending, name the number', 'अंत पढ़ो, वचन बोलो')))}</text>`;
        b += `<rect x="8" y="28" width="${W - 16}" height="120" rx="14" fill="#F0F9FF" stroke="${BLUE}44"/>`;
        b += `<text x="20" y="56" font-size="13" font-weight="700" fill="${DIM}">${esc(t(T(it.en, it.hi)))}</text>`;
        b += `<text x="${W / 2}" y="118" font-size="42" font-weight="800" text-anchor="middle" fill="${INK}">${esc(it.form)}</text>`;
        b += `<text x="10" y="176" font-size="15" font-weight="800" fill="#B45309">${esc(t(T('Which number is this form?', 'यह रूप कौन-सा वचन है?')))}</text>`;
        const cw = (W - 16 - 16) / 3, top = 192, chh = 84;
        CELLORDER.forEach((k, j) => {
          const x = 16 + j * (cw + 8), bad = wrong === k;
          b += `<g class="va-tap" data-key="num:${k}" role="button" tabindex="0" aria-label="${esc(NUM[k].en)}">`;
          b += `<rect x="${x.toFixed(1)}" y="${top}" width="${cw.toFixed(1)}" height="${chh}" rx="12" fill="${bad ? '#FEE2E2' : '#FFFFFF'}" stroke="${bad ? RED : GOLD}" stroke-width="1.8"/>`;
          b += `<text x="${(x + cw / 2).toFixed(1)}" y="${top + 34}" font-size="15" font-weight="800" text-anchor="middle" fill="${bad ? RED : '#7A5A2A'}">${esc(t(NUM[k]))}</text>`;
          b += `<text x="${(x + cw / 2).toFixed(1)}" y="${top + 62}" font-size="11" text-anchor="middle" fill="${DIM}">${esc(k === 1 ? 'एक' : k === 2 ? 'दो' : 'अनेक')}</text>`;
          b += '</g>';
        });
        b += `<rect x="8" y="292" width="${W - 16}" height="112" rx="12" fill="#ECFDF5" stroke="${GREEN}55"/>`;
        b += `<text x="20" y="318" font-size="12" font-weight="800" fill="${GREEN}">${esc(t(T('endings so far', 'अब तक के अंत')))}</text>`;
        if (!done.length) b += `<text x="20" y="342" font-size="12" fill="${DIM}">${esc(t(T('nothing yet', 'अभी कुछ नहीं')))}</text>`;
        done.slice(-4).forEach((d, i) => {
          b += `<text x="20" y="${340 + i * 18}" font-size="12" fill="#3B3325">${esc(d)}</text>`;
        });
        b += `<text x="10" y="${H - 2}" font-size="11" fill="${DIM}">${esc(t(T('one, two or many: the ending says which', 'एक, दो या अनेक: अंत बताता है')))}</text>`;
        svg.innerHTML = b;
      }
      function tap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const key = g.getAttribute('data-key');
        if (key === 'again') { qi = 0; wrong = 0; done.length = 0; draw(); return; }
        const k = +key.split(':')[1], it = m.queue[qi];
        if (!it) return;
        if (k === it.n) {
          done.push(it.form + ' — ' + t(NUM[it.n]));
          api.record(t(T('Right: ', 'सही: ')) + it.form);
          api.emit('right');
          wrong = 0;
          if (qi + 1 >= m.queue.length) api.emit('all'); else qi += 1;
        } else {
          wrong = k;
          api.record(t(T('Wrong number for ', 'ग़लत वचन ')) + it.form);
          api.emit('wrong');
        }
        draw();
      }
      svg.addEventListener('click', tap);
      svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } });
      const ro = new ResizeObserver(() => draw());
      ro.observe(wrap);
      draw();
      return { destroy() { dead = true; ro.disconnect(); svg.removeEventListener('click', tap); }, state() { return { qi, done: done.slice() }; } };
    },
  });
})();
