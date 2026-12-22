// Template: Kriya. A verb root with a subject, and the child taps the verb form that agrees with it.
// The three forms are computed from the root (ति / तः / न्ति) and the subject pronoun comes from the number,
// so the sentence the plate builds cannot disagree with the form it is asking for.
// Config: { roots: [{ root: 'पठ', en: 'reads', hi: 'पढ़ता है' }, ...] }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });
  const W = 370, H = 421;
  const INK = '#2B2B2B', GOLD = '#A16207', GREEN = '#0F766E', DIM = '#6B7280', RED = '#B91C1C', PURPLE = '#7C3AED';
  const NUM = { 1: T('singular', 'एकवचन'), 2: T('dual', 'द्विवचन'), 3: T('plural', 'बहुवचन') };
  const SUBJ = { 1: 'सः', 2: 'तौ', 3: 'ते' };

  // Person and number: the pronoun is chosen by the cell, so the plate cannot ask about a person it has no pronoun for.
  const PRON = { '1': { 1: 'अहम्', 2: 'आवाम्', 3: 'वयम्' }, '2': { 1: 'त्वम्', 2: 'युवाम्', 3: 'यूयम्' }, '3': { 1: 'सः', 2: 'तौ', 3: 'ते' } };
  function gridErrors(g) {
    const e = [];
    if (!g || typeof g !== 'object') return ['grid must be an object keyed by person 1, 2, 3'];
    for (const p of ['1', '2', '3']) {
      const row = g[p];
      if (!Array.isArray(row) || row.length !== 3) { e.push(`grid.${p}: needs three forms, one per number`); continue; }
      row.forEach((f, i) => { if (typeof f !== 'string' || !f.trim()) e.push(`grid.${p}[${i}]: needs a form`); });
      if (new Set(row).size !== row.length) e.push(`grid.${p}: the three numbers must have different forms`);
    }
    return e;
  }
  function forms(root) {
    const r = String(root || '');
    if (!r || /[्]$/.test(r)) return null;      // the root is given without its virama
    return { 1: r + 'ति', 2: r + 'तः', 3: r + 'न्ति' };
  }
  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['roots', 'verb', 'gloss', 'grid'].includes(k)) e.push('unknown key: ' + k); });
    if (c.grid) {
      if (typeof c.verb !== 'string' || !c.verb) e.push('verb: needs the root, as in अस्');
      ['en', 'hi'].forEach((k) => { if (!c.gloss || !c.gloss[k]) e.push('gloss: needs ' + k); });
      gridErrors(c.grid).forEach((x) => e.push(x));
      if (e.length) return { errors: e, m: null };
      return { errors: e, m: { verb: c.verb, gloss: c.gloss, grid: c.grid, mode: 'grid' } };
    }
    const rs = c.roots;
    if (!Array.isArray(rs) || rs.length < 1 || rs.length > 3) e.push('roots: 1 to 3 verb roots');
    else rs.forEach((x, i) => {
      if (!x || typeof x.root !== 'string' || !x.root) { e.push(`roots[${i}]: needs a root`); return; }
      if (!forms(x.root)) e.push(`roots[${i}]: give the root without a virama, as in पठ`);
      ['en', 'hi'].forEach((k) => { if (!x[k]) e.push(`roots[${i}]: needs ${k}`); });
    });
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { roots: rs.map((x) => ({ root: x.root, en: x.en, hi: x.hi, f: forms(x.root) })) } };
  }

  const CSS = `.kr-wrap{display:block;width:100%}
.kr-stage{display:block;width:100%;height:auto}
.kr-tap{cursor:pointer}`;

  NCA_T.register({
    meta: {
      colour: '#7C3AED',
      tier: 'mid',
      name: { en: 'Who does it, how many', hi: 'कौन करता है, कितने' },
      about: { en: 'A verb changes with the number of the one who does it: ति for one, तः for two, न्ति for many. Read the subject and tap the form that agrees with it.', hi: 'क्रिया करने वाले के वचन के साथ बदलती है: एक के लिए ति, दो के लिए तः, अनेक के लिए न्ति। कर्ता पढ़ो और वह रूप दबाओ जो उससे मिलता है।' },
      subjects: 'sanskrit 6-8 (kriya, vachana)',
      config: "{ roots: [{ root: 'पठ', en: 'reads', hi: 'पढ़ता है' }] }",
      targets: ['form:*', 'again'],
      events: ['right', 'wrong', 'all'],
      notes: 'The three verb forms are built from the root by one rule (ति / तः / न्ति) and the subject pronoun is chosen by the number, so the sentence and the form always agree.',
    },
    id: 'kriya',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys() { return { targets: ['form:*', 'again'], events: ['right', 'wrong', 'all'] }; },
    demo: { verb: 'अस्', gloss: { en: 'to be', hi: 'होना' }, grid: { '1': ['अस्मि', 'स्वः', 'स्मः'], '2': ['असि', 'स्थः', 'स्थ'], '3': ['अस्ति', 'स्तः', 'सन्ति'] } },
    mount(root, config, api) {
      const { m } = analyse(config);
      const t = (x) => api.t(x);
      const wrap = document.createElement('div');
      wrap.className = 'kr-wrap';
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.setAttribute('class', 'kr-stage');
      svg.setAttribute('role', 'img');
      wrap.appendChild(svg);
      root.appendChild(wrap);
      let ri = 0, n = 1, wrong = 0, dead = false, pi = '3';
      // Cell order: a stable per-lab rotation so the three cells are not laid out 1,2,3.
      // Without it a child can tap the cells left to right in the ask order and never read the ask.
      const CELLKEY = (m.mode === 'grid' ? String(m.verb) : m.roots.map((x) => x.root).join('|'));
      let _h = 0; for (const _c of CELLKEY) _h = (_h * 31 + _c.codePointAt(0)) % 1000003;
      const CELLORDER = [1, 2, 3].slice(_h % 3).concat([1, 2, 3].slice(0, _h % 3));
      const isGrid = m.mode === 'grid';
      const done = [];

      function draw() {
        if (dead) return;
        const it = isGrid ? { en: m.gloss.en, hi: m.gloss.hi, root: m.verb, f: { 1: m.grid[pi][0], 2: m.grid[pi][1], 3: m.grid[pi][2] } } : m.roots[ri];
        const subj = isGrid ? PRON[pi][n] : SUBJ[n];
        let b = `<text x="10" y="18" font-size="15" font-weight="800" fill="#7A5A2A">${esc(t(T('read the subject, tap the verb', 'कर्ता पढ़ो, क्रिया दबाओ')))}</text>`;
        b += `<rect x="8" y="24" width="${W - 16}" height="80" rx="14" fill="#F5F3FF" stroke="${PURPLE}44"/>`;
        b += `<text x="20" y="50" font-size="15" font-weight="700" fill="${DIM}">${esc(t(T(it.en, it.hi)))}</text>`;
        b += `<text x="${W / 2}" y="88" font-size="32" font-weight="800" text-anchor="middle" fill="${INK}">${esc(subj + ' ' + it.root + '…')}</text>`;
        b += `<text x="10" y="124" font-size="15" font-weight="800" fill="#B45309">${esc(t(T('Tap the form for ' + NUM[n].en + '.', NUM[n].hi + ' का रूप दबाओ।')))}</text>`;
        const cw = (W - 16 - 16) / 3, top = 136, chh = 88;
        CELLORDER.forEach((k, j) => {
          const x = 16 + j * (cw + 8), bad = wrong === k;
          b += `<g class="kr-tap" data-key="form:${k}" role="button" tabindex="0" aria-label="${esc(it.f[k])}">`;
          b += `<rect x="${x.toFixed(1)}" y="${top}" width="${cw.toFixed(1)}" height="${chh}" rx="12" fill="${bad ? '#FEE2E2' : '#FFFFFF'}" stroke="${bad ? RED : GOLD}" stroke-width="1.8"/>`;
          b += `<text x="${(x + cw / 2).toFixed(1)}" y="${top + 24}" font-size="15" font-weight="800" text-anchor="middle" fill="${bad ? RED : DIM}">${esc(t(NUM[k]))}</text>`;
          b += `<text x="${(x + cw / 2).toFixed(1)}" y="${top + 62}" font-size="19" font-weight="800" text-anchor="middle" fill="${INK}">${esc(it.f[k])}</text>`;
          b += '</g>';
        });
        b += `<rect x="8" y="232" width="${W - 16}" height="104" rx="12" fill="#ECFDF5" stroke="${GREEN}55"/>`;
        b += `<text x="20" y="252" font-size="15" font-weight="800" fill="${GREEN}">${esc(t(T('sentences so far', 'अब तक के वाक्य')))}</text>`;
        if (!done.length) b += `<text x="20" y="274" font-size="15" fill="${DIM}">${esc(t(T('nothing yet', 'अभी कुछ नहीं')))}</text>`;
        done.slice(-4).forEach((d, i) => {
          b += `<text x="20" y="${274 + i * 18}" font-size="15" fill="#3B3325">${esc(d)}</text>`;
        });
        svg.innerHTML = b;
      }
      function tap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const key = g.getAttribute('data-key');
        if (key === 'again') { ri = 0; n = 1; pi = '3'; wrong = 0; done.length = 0; draw(); return; }
        const k = +key.split(':')[1], it = isGrid ? { f: { 1: m.grid[pi][0], 2: m.grid[pi][1], 3: m.grid[pi][2] } } : m.roots[ri];
        const subj = isGrid ? PRON[pi][n] : SUBJ[n];
        if (k === n) {
          done.push(subj + ' ' + it.f[n]);
          api.record(t(T('Right: ', 'सही: ')) + subj + ' ' + it.f[n]);
          api.emit('right');
          wrong = 0;
          if (n === 3) {
            if (isGrid) { const order = ['3', '2', '1'], at = order.indexOf(pi); if (at + 1 >= order.length) api.emit('all'); else { pi = order[at + 1]; n = 1; } }
            else if (ri + 1 >= m.roots.length) api.emit('all');
            else { ri += 1; n = 1; }
          }
          else n += 1;
        } else {
          wrong = k;
          api.record(t(T('Wrong form for ', 'ग़लत रूप ')) + SUBJ[n]);
          api.emit('wrong');
        }
        draw();
      }
      svg.addEventListener('click', tap);
      svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } });
      const ro = new ResizeObserver(() => draw());
      ro.observe(wrap);
      draw();
      return { destroy() { dead = true; ro.disconnect(); svg.removeEventListener('click', tap); }, state() { return { ri, n }; } };
    },
  });
})();
