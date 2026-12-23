// Template: Rupam. One noun stem at a time, with its three forms computed from its gender and number:
// masculine अ-stems take ः / औ / आः, feminine आ-stems take ा / े / ाः, neuter अ-stems take म् / े / आनि.
// The child is asked for one number at a time and taps the form that carries it.
// Config: { stems: [{ stem: 'बालक', g: 'm', en: 'boy', hi: 'लड़का' }, ...] }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });
  const W = 370, H = 421;
  const INK = '#2B2B2B', GOLD = '#A16207', GREEN = '#0F766E', DIM = '#6B7280', RED = '#B91C1C', PURPLE = '#6D28D9';
  const NUM = { 1: T('singular', 'एकवचन'), 2: T('dual', 'द्विवचन'), 3: T('plural', 'बहुवचन') };
  const GNAME = { m: T('masculine', 'पुल्लिङ्ग'), f: T('feminine', 'स्त्रीलिङ्ग'), n: T('neuter', 'नपुंसकलिङ्ग') };

  // The form is computed from the stem and the gender, never typed in.
  function forms(stem, g) {
    const s = String(stem || '');
    if (!s) return null;
    if (g === 'm') return { 1: s + 'ः', 2: s + 'ौ', 3: s + 'ाः' };
    if (g === 'f') {
      if (!s.endsWith('ा')) return null;
      const base = s.slice(0, -1);
      return { 1: s, 2: base + 'े', 3: base + 'ाः' };
    }
    if (g === 'n') return { 1: s + 'म्', 2: s + 'े', 3: s + 'ानि' };
    return null;
  }
  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (k !== 'stems') e.push('unknown key: ' + k); });
    const st = c.stems;
    if (!Array.isArray(st) || st.length < 2 || st.length > 3) e.push('stems: 2 to 3 noun stems');
    else st.forEach((x, i) => {
      if (!x || typeof x.stem !== 'string' || !x.stem) { e.push(`stems[${i}]: needs a stem`); return; }
      if (!['m', 'f', 'n'].includes(x.g)) e.push(`stems[${i}]: g must be m, f or n`);
      else if (!forms(x.stem, x.g)) e.push(`stems[${i}]: a feminine stem must end in ा`);
      ['en', 'hi'].forEach((k) => { if (!x[k]) e.push(`stems[${i}]: needs ${k}`); });
    });
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { stems: st.map((x) => ({ stem: x.stem, g: x.g, en: x.en, hi: x.hi, f: forms(x.stem, x.g) })) } };
  }

  const CSS = `.ru-wrap{display:block;width:100%}
.ru-stage{display:block;width:100%;height:auto}
.ru-tap{cursor:pointer}`;

  NCA_T.register({
    meta: {
      colour: '#6D28D9',
      tier: 'mid',
      name: { en: 'One stem, three numbers', hi: 'एक प्रातिपदिक, तीन वचन' },
      about: { en: 'A noun stem changes its ending with its gender and its number. Read the stem, and tap the form the plate asks for: singular, dual or plural.', hi: 'संज्ञा का अंत उसके लिंग और वचन के साथ बदलता है। प्रातिपदिक पढ़ो और वह रूप दबाओ जो तख़्ती माँगती है: एकवचन, द्विवचन या बहुवचन।' },
      subjects: 'sanskrit 6-8 (linga, vachana)',
      config: "{ stems: [{ stem: 'बालक', g: 'm', en: 'boy', hi: 'लड़का' }] }",
      targets: ['form:*', 'again'],
      events: ['picked', 'wrong', 'row', 'all'],
      notes: 'Every form is built from the stem by its gender rule (m: ः औ ाः, f: ा े ाः, n: म् े आनि), so the plate cannot show a form the stem does not take.',
    },
    id: 'rupam',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys() { return { targets: ['form:*', 'again'], events: ['picked', 'wrong', 'row', 'all'] }; },
    demo: { stems: [{ stem: 'बालक', g: 'm', en: 'boy', hi: 'लड़का' }, { stem: 'बालिका', g: 'f', en: 'girl', hi: 'लड़की' }, { stem: 'पत्र', g: 'n', en: 'letter', hi: 'पत्र' }] },
    mount(root, config, api) {
      const { m } = analyse(config);
      const t = (x) => api.t(x);
      const wrap = document.createElement('div');
      wrap.className = 'ru-wrap';
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.setAttribute('class', 'ru-stage');
      svg.setAttribute('role', 'img');
      wrap.appendChild(svg);
      root.appendChild(wrap);
      let si = 0;
      // Cell order: a stable per-lab rotation so the three cells are not laid out 1,2,3.
      // Without it a child can tap the cells left to right in the ask order and never read the ask.
      const CELLKEY = m.stems.map((x) => x.stem).join('|');
      let _h = 0; for (const _c of CELLKEY) _h = (_h * 31 + _c.codePointAt(0)) % 1000003;
      const CELLORDER = [1, 2, 3].slice(_h % 3).concat([1, 2, 3].slice(0, _h % 3));
      const got = new Set();
      let wrong = 0;
      let dead = false;
      const want = () => { for (const n of [1, 2, 3]) if (!got.has(n)) return n; return 0; };

      function draw() {
        if (dead) return;
        const it = m.stems[si], n = want();
        let b = `<text x="10" y="18" font-size="15" font-weight="800" fill="#7A5A2A">${esc(t(T('one stem, three numbers', 'एक प्रातिपदिक, तीन वचन')))}</text>`;
        b += `<rect x="8" y="28" width="${W - 16}" height="86" rx="14" fill="#F5F3FF" stroke="${PURPLE}55"/>`;
        b += `<text x="20" y="58" font-size="15" font-weight="800" fill="${PURPLE}">${esc(t(GNAME[it.g]))}</text>`;
        b += `<text x="20" y="92" font-size="30" font-weight="800" fill="${INK}">${esc(it.stem)}</text>`;
        b += `<text x="${W - 20}" y="92" font-size="15" font-weight="700" text-anchor="end" fill="${DIM}">${esc(t(T(it.en, it.hi)))}</text>`;
        b += `<text x="10" y="140" font-size="15" font-weight="800" fill="${n ? '#B45309' : GREEN}">${esc(n ? t(T('Tap the ' + NUM[n].en + ' form.', NUM[n].hi + ' का रूप दबाओ।')) : t(T('All three numbers done. The next stem is ready.', 'तीनों वचन हो गए। अगला प्रातिपदिक तैयार है।')))}</text>`;
        const cw = (W - 16 - 16) / 3, top = 156, chh = 120;
        CELLORDER.forEach((k, j) => {
          const x = 8 + 8 + j * (cw + 8), done = got.has(k), bad = wrong === k;
          b += `<g class="ru-tap" data-key="form:${k}" role="button" tabindex="0" aria-label="${esc(NUM[k].en)}">`;
          b += `<rect x="${x.toFixed(1)}" y="${top}" width="${cw.toFixed(1)}" height="${chh}" rx="12" fill="${done ? '#ECFDF5' : bad ? '#FEE2E2' : '#FFFFFF'}" stroke="${done ? GREEN : bad ? RED : '#E3DAC8'}" stroke-width="${done || bad ? 2 : 1.2}"/>`;
          b += `<text x="${(x + cw / 2).toFixed(1)}" y="${top + 24}" font-size="15" font-weight="800" text-anchor="middle" fill="${done ? GREEN : DIM}">${esc(t(NUM[k]))}</text>`;
          b += `<text x="${(x + cw / 2).toFixed(1)}" y="${top + 78}" font-size="22" font-weight="800" text-anchor="middle" fill="${done ? GREEN : INK}">${esc(it.f[k])}</text>`;
          b += '</g>';
        });
        b += `<rect x="8" y="${top + chh + 14}" width="${W - 16}" height="72" rx="12" fill="#FFF7E8" stroke="${GOLD}55"/>`;
        b += `<text x="20" y="${top + chh + 40}" font-size="15" font-weight="800" fill="#7A5A2A">${esc(t(T('the ending carries the gender and the number', 'अंत लिंग और वचन दोनों बताता है')))}</text>`;
        b += `<text x="20" y="${top + chh + 62}" font-size="15" fill="#3B3325">${esc(it.f[1] + ', ' + it.f[2] + ', ' + it.f[3])}</text>`;
        svg.innerHTML = b;
      }
      function tap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const key = g.getAttribute('data-key');
        if (key === 'again') { si = 0; got.clear(); wrong = 0; draw(); return; }
        const k = +key.split(':')[1], n = want();
        if (!n) return;
        if (k === n) {
          got.add(k); wrong = 0;
          api.record(t(T('Tapped ', 'दबाया ')) + m.stems[si].f[k] + ' (' + t(NUM[k]) + ')');
          api.emit('picked');
          if (got.size === 3) {
            api.emit('row');
            if (si + 1 >= m.stems.length) api.emit('all');
            else { si += 1; got.clear(); }
          }
        } else { wrong = k; api.record(t(T('Wrong number for ', 'गलत वचन ')) + m.stems[si].stem); api.emit('wrong'); }
        draw();
      }
      svg.addEventListener('click', tap);
      svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } });
      const ro = new ResizeObserver(() => draw());
      ro.observe(wrap);
      draw();
      return { destroy() { dead = true; ro.disconnect(); svg.removeEventListener('click', tap); }, state() { return { si, got: [...got] }; } };
    },
  });
})();
