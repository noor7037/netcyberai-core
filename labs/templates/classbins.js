// Template: Make classes from raw data. Each value is a dot that moves when the child changes how classes are made.
// mode 'width': choose a class width; dots regroup into exclusive classes [lower, upper) and each column is counted.
// mode 'rule': classes of width 10; 'exclusive' puts v in floor(v/10), 'inclusive' reads the classes as 0-10, 11-20 ...
// mode 'loss': dots sit at their real value; 'marks' slides every dot to its class mark and compares the two means.
// mode 'grid': (x, y) pairs counted in a two-way table; tap a cell to count it, 'totals' adds the margins.
// Config: { mode: 'width'|'rule'|'loss', values: [whole numbers 0-99] }
//      or { mode: 'grid', pairs: [[x, y]], x: { from, size, n, label: {en,hi} }, y: { from, size, n, label: {en,hi} } }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const WIDTHS = [5, 10, 20];
  const inAxis = (a) => a && Number.isInteger(a.from) && Number.isInteger(a.size) && a.size > 0 && a.n >= 2 && a.n <= 4 && a.label && a.label.en && a.label.hi;
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = [], grid = c.mode === 'grid', allow = grid ? ['mode', 'pairs', 'x', 'y'] : ['mode', 'values'];
    Object.keys(c).forEach((k) => { if (!allow.includes(k)) e.push('unknown key: ' + k); });
    if (grid) {
      if (!inAxis(c.x) || !inAxis(c.y)) e.push('x and y: { from, size, n: 2 to 4, label: {en,hi} }');
      else if (!Array.isArray(c.pairs) || !c.pairs.length || !c.pairs.every((p) => Array.isArray(p) && p.length === 2 && [c.x, c.y].every((a, i) => p[i] >= a.from && p[i] < a.from + a.size * a.n))) e.push('pairs: [x, y] inside the classes');
    } else if (['width', 'rule', 'loss'].includes(c.mode)) {
      if (!Array.isArray(c.values) || c.values.length < 10 || c.values.length > 40 || !c.values.every((v) => Number.isInteger(v) && v >= 0 && v <= 99)) e.push('values: 10 to 40 whole numbers 0 to 99');
    } else e.push("mode: 'width', 'rule', 'loss' or 'grid'");
    return e;
  }
  function keys(c) {
    if (c.mode === 'grid') {
      const t = ['totals', 'reset'];
      for (let r = 0; r < c.y.n; r++) for (let k = 0; k < c.x.n; k++) t.push(`cell:${r}-${k}`);
      return { targets: t, events: ['opened', 'totals', 'allopened'] };
    }
    if (c.mode === 'rule') return { targets: ['rule:exclusive', 'rule:inclusive'], events: ['chose:exclusive', 'chose:inclusive'] };
    const w = WIDTHS.map((n) => 'width:' + n), ev = WIDTHS.map((n) => 'tried:' + n);
    return c.mode === 'loss' ? { targets: [...w, 'marks'], events: [...ev, 'marks', 'actual'] } : { targets: w, events: ev };
  }
  const css = `
.cbin { display: flex; flex-direction: column; gap: 8px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.cbin > * { flex: 0 0 auto; }
.cbin button { min-height: 46px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 4px 8px; font: inherit; font-weight: 700; cursor: pointer; }
.cbin button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.cbin-row { display: flex; flex-wrap: wrap; gap: 8px; } .cbin-row button { flex: 1 1 90px; }
.cbin svg { width: 100%; height: auto; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 16px; }
.cbin circle { transition: transform .7s ease-in-out; }
.cbin-grid { display: grid; gap: 4px; align-items: stretch; }
.cbin-grid span { display: flex; align-items: center; justify-content: center; text-align: center; font-size: 12px; font-weight: 700; min-height: 30px; }
.cbin-grid button { min-height: 62px; padding: 2px; border-radius: 10px; line-height: 1.1; background: #FFFDF9; color: #1C1B1A; }
.cbin-dots { display: block; color: #0369A1; font-size: 15px; letter-spacing: 1px; word-break: break-all; }
.cbin-num { display: block; font-size: 17px; }
.cbin-h { margin: 0; font-weight: 800; font-size: 14px; text-align: center; }
.cbin-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 48px; }
@media (prefers-reduced-motion: reduce) { .cbin * { animation: none !important; transition: none !important; } }`;
  const r2 = (v) => String(Math.round(v * 100) / 100);
  function mount(root, c, api) {
    const t = (en, hi) => api.t({ en, hi }), T = (v) => api.t(v);
    const fresh = () => ({ width: 10, rule: 'exclusive', marks: false, open: [], totals: false });
    let S = fresh(), dead = false;
    const btn = (key, label, on) => `<button type="button" data-key="${key}" aria-pressed="${!!on}">${esc(label)}</button>`;
    const vals = c.mode === 'grid' ? [] : c.values.slice().sort((a, b) => a - b);
    const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
    const binOf = (v) => (c.mode === 'rule' && S.rule === 'inclusive' ? Math.max(0, Math.ceil(v / 10) - 1) : Math.floor(v / (c.mode === 'rule' ? 10 : S.width)));
    const txt = (x, y, s, size, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" fill="#1C1B1A" ${extra}>${esc(s)}</text>`;
    const X = (v) => 12 + v * 3.36;
    // where every dot sits, plus the lines and labels behind the dots
    function layout() {
      const pos = [], w = c.mode === 'rule' ? 10 : S.width, n = 100 / w, cw = 336 / n;
      let back = '<path d="M12 220H348" stroke="#1C1B1A" stroke-width="2"/>';
      for (let i = 0; i <= n; i++) back += `<path d="M${12 + i * cw} 36V226" stroke="#CFC6B5" stroke-width="1.5"/>`;
      if (c.mode === 'loss') {
        const stack = {};
        vals.forEach((v) => {
          const i = Math.floor(v / w), key = S.marks ? i : Math.floor(v / 4);
          const k = (stack[key] = (stack[key] || 0) + 1) - 1;
          if (S.marks) { const per = w > 5 ? 2 : 1; pos.push([12 + (i + 0.5) * cw + (per === 2 ? (k % 2 ? 6 : -6) : 0), 212 - Math.floor(k / per) * 11]); }
          else pos.push([X(v), 212 - k * 12]);
        });
        const real = mean(vals), mk = mean(vals.map((v) => (Math.floor(v / w) + 0.5) * w));
        back += `<path d="M${X(real)} 30V220" stroke="#C2410C" stroke-width="2.5"/>`;
        if (S.marks) back += `<path d="M${X(mk)} 30V220" stroke="#6D28D9" stroke-width="2.5" stroke-dasharray="6 5"/>`;
        for (let i = 0; i <= n; i += w === 5 ? 4 : w === 10 ? 2 : 1) back += txt(12 + i * cw, 240, i * w, 11);
        back += txt(180, 20, t('Marks of each student', 'हर छात्र के अंक'), 13, 'font-weight="700"');
      } else {
        const groups = Array.from({ length: n }, () => []);
        vals.forEach((v, j) => groups[Math.min(n - 1, binOf(v))].push(j));
        groups.forEach((g, i) => {
          const per = Math.max(1, Math.floor((cw - 3) / 12)), x0 = 12 + i * cw + cw / 2 - ((per - 1) * 12) / 2;
          g.forEach((j, k) => { pos[j] = [x0 + (k % per) * 12, 212 - Math.floor(k / per) * 12]; });
          back += txt(12 + (i + 0.5) * cw, 212 - Math.ceil(g.length / per) * 12 - 2, g.length, n > 10 ? 11 : 14, 'font-weight="800"');
          if (c.mode === 'rule') {
            const inc = S.rule === 'inclusive';
            back += txt(12 + (i + 0.5) * cw, 238, (inc && i ? i * 10 + 1 : i * 10) + '–' + (i + 1) * 10, 9.5);
          }
        });
        if (c.mode === 'width') for (let i = 0; i <= n; i += w === 5 ? 4 : w === 10 ? 2 : 1) back += txt(12 + i * cw, 240, i * w, 11);
        back += txt(180, 20, t('Number in each class', 'हर वर्ग में संख्या'), 13, 'font-weight="700"');
      }
      return { back, pos };
    }
    function note() {
      if (c.mode === 'rule') {
        const n = vals.filter((v) => v && v % 10 === 0).length;
        return S.rule === 'exclusive'
          ? t(`Exclusive: the upper limit goes to the next class. So 20 is counted in 20–30. ${n} orange dots sit on a limit.`, `अपवर्जी: ऊपरी सीमा अगले वर्ग में जाती है। इसलिए 20 की गिनती 20–30 में होती है। ${n} नारंगी बिंदु किसी सीमा पर हैं।`)
          : t(`Inclusive: both limits stay in the class. So 20 is counted in 11–20. The ${n} orange dots moved one class down.`, `समावेशी: दोनों सीमाएँ वर्ग में रहती हैं। इसलिए 20 की गिनती 11–20 में होती है। ${n} नारंगी बिंदु एक वर्ग पीछे आ गए।`);
      }
      if (c.mode === 'width') {
        const n = 100 / S.width;
        return t(`Class width ${S.width} gives ${n} classes. ${vals.length} values in all.`, `वर्ग चौड़ाई ${S.width} से ${n} वर्ग बनते हैं। कुल ${vals.length} मान।`);
      }
      const real = mean(vals), mk = mean(vals.map((v) => (Math.floor(v / S.width) + 0.5) * S.width));
      return S.marks
        ? t(`Real mean ${r2(real)} (solid line). Mean from class marks ${r2(mk)} (dashed). Gap ${r2(Math.abs(mk - real))}.`, `असली माध्य ${r2(real)} (पूरी रेखा)। वर्ग चिह्न से माध्य ${r2(mk)} (कटी रेखा)। अंतर ${r2(Math.abs(mk - real))}।`)
        : t(`These are the real values. Real mean ${r2(real)}.`, `ये असली मान हैं। असली माध्य ${r2(real)}।`);
    }
    function drawDots() {
      if (!root.querySelector('svg')) {
        const top = c.mode === 'rule' ? `<div class="cbin-row">${btn('rule:exclusive', t('Exclusive', 'अपवर्जी'), true)}${btn('rule:inclusive', t('Inclusive', 'समावेशी'), false)}</div>`
          : `<div class="cbin-row">${WIDTHS.map((w) => btn('width:' + w, t('Width ' + w, 'चौड़ाई ' + w), w === 10)).join('')}</div>${c.mode === 'loss' ? btn('marks', t('Move to class marks', 'वर्ग चिह्न पर ले जाओ'), false) : ''}`;
        root.innerHTML = `<div class="cbin">${top}<svg viewBox="0 0 360 246" role="img" aria-label="${esc(t('Dots grouped into classes', 'वर्गों में बँटे बिंदु'))}"><g data-back></g>${vals.map((v) => `<circle r="5" fill="${c.mode === 'rule' && v && v % 10 === 0 ? '#E8702A' : '#0369A1'}"><title>${v}</title></circle>`).join('')}</svg><p class="cbin-note" aria-live="polite"></p></div>`;
      }
      const { back, pos } = layout();
      root.querySelector('[data-back]').innerHTML = back;
      root.querySelectorAll('circle').forEach((el, j) => { el.style.transform = `translate(${pos[j][0]}px, ${pos[j][1]}px)`; });
      root.querySelectorAll('[data-key]').forEach((b) => {
        const [a, v] = b.dataset.key.split(':');
        b.setAttribute('aria-pressed', String(a === 'width' ? +v === S.width : a === 'rule' ? v === S.rule : S.marks));
      });
      root.querySelector('.cbin-note').textContent = note();
    }
    function drawGrid() {
      const lab = (a, i) => `${a.from + i * a.size}–${a.from + (i + 1) * a.size}`;
      const count = (r, k) => c.pairs.filter(([x, y]) => Math.floor((x - c.x.from) / c.x.size) === k && Math.floor((y - c.y.from) / c.y.size) === r).length;
      const cols = c.x.n + (S.totals ? 2 : 1);
      let h = '<span></span>' + Array.from({ length: c.x.n }, (_, k) => `<span>${lab(c.x, k)}</span>`).join('') + (S.totals ? `<span>${esc(t('Total', 'कुल'))}</span>` : '');
      for (let r = 0; r < c.y.n; r++) {
        h += `<span>${lab(c.y, r)}</span>`;
        for (let k = 0; k < c.x.n; k++) {
          const n = count(r, k), open = S.open.includes(r + '-' + k);
          h += `<button type="button" data-key="cell:${r}-${k}" aria-pressed="${open}" aria-label="${lab(c.y, r)}, ${lab(c.x, k)}: ${n}">${open ? `<span class="cbin-num">${n}</span>` : `<span class="cbin-dots">${'•'.repeat(n)}</span>`}</button>`;
        }
        if (S.totals) h += `<span>${Array.from({ length: c.x.n }, (_, k) => count(r, k)).reduce((a, b) => a + b, 0)}</span>`;
      }
      if (S.totals) {
        h += `<span>${esc(t('Total', 'कुल'))}</span>`;
        for (let k = 0; k < c.x.n; k++) h += `<span>${Array.from({ length: c.y.n }, (_, r) => count(r, k)).reduce((a, b) => a + b, 0)}</span>`;
        h += `<span>${c.pairs.length}</span>`;
      }
      const msg = S.totals ? t(`The margins add up to ${c.pairs.length}. Each margin is a distribution of one variable.`, `किनारों का जोड़ ${c.pairs.length} है। हर किनारा एक चर का बंटन है।`)
        : t(`Each dot is one shop. Tap a cell to count it. Counted: ${S.open.length} of ${c.x.n * c.y.n}.`, `हर बिंदु एक दुकान है। गिनने के लिए खाने पर टैप करो। गिने: ${c.x.n * c.y.n} में से ${S.open.length}।`);
      root.innerHTML = `<div class="cbin"><p class="cbin-h">${esc(T(c.x.label))} →<br>↓ ${esc(T(c.y.label))}</p><div class="cbin-grid" style="grid-template-columns: repeat(${cols}, minmax(0, 1fr))">${h}</div>
        <div class="cbin-row">${btn('totals', t('Add totals', 'जोड़ दिखाओ'), S.totals)}${btn('reset', t('Start again', 'फिर से'), false)}</div><p class="cbin-note" aria-live="polite">${esc(msg)}</p></div>`;
    }
    const draw = () => (c.mode === 'grid' ? drawGrid() : drawDots());
    function act(k) {
      const [a, v] = k.split(':'), ev = [];
      if (a === 'width') { S.width = +v; ev.push('tried:' + v); api.record('used class width ' + v); }
      else if (a === 'rule') { S.rule = v; ev.push('chose:' + v); api.record('used ' + v + ' classes'); }
      else if (a === 'marks') { S.marks = !S.marks; ev.push(S.marks ? 'marks' : 'actual'); api.record(S.marks ? 'moved dots to class marks' : 'showed real values'); }
      else if (a === 'cell') { if (!S.open.includes(v)) S.open.push(v); ev.push('opened'); if (S.open.length === c.x.n * c.y.n) ev.push('allopened'); api.record('counted a cell'); }
      else if (a === 'totals') { S.totals = !S.totals; ev.push('totals'); }
      else if (a === 'reset') S = fresh();
      draw(); ev.forEach((e) => api.emit(e));
      const el = root.querySelector(`[data-key="${k}"]`); if (el) el.focus({ preventScroll: true });
    }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead) return; const k = b.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; } act(k); };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  const demo = { mode: 'width', values: [3, 8, 14, 19, 20, 22, 27, 30, 31, 35, 38, 40, 41, 43, 44, 46, 47, 49, 50, 52, 53, 55, 56, 58, 60, 61, 63, 66, 68, 70, 74, 79, 83, 90, 96] };
  NCA_T.register({
    id: 'classbins', css, validate, keys, mount, demo,
    meta: {
      id: 'classbins', colour: '#0369A1', tier: 'easy', name: t2('Make classes', 'वर्ग बनाओ'),
      about: t2('Group raw data into classes, change the width or the rule, and see what grouping hides.', 'कच्चे आँकड़ों को वर्गों में बाँटो, चौड़ाई या नियम बदलो, और देखो वर्गीकरण क्या छिपाता है।'),
      subjects: 'economics 11 and mathematics 9–11 (frequency distribution)',
      config: "{ mode: 'width'|'rule'|'loss', values[] } or { mode: 'grid', pairs[[x,y]], x: {from,size,n,label}, y: {…} }",
      targets: ['width:<5|10|20>', 'rule:<exclusive|inclusive>', 'marks', 'cell:<r>-<c>', 'totals', 'reset'], events: ['tried:<width>', 'chose:<rule>', 'marks', 'actual', 'opened', 'allopened', 'totals'],
      notes: 'Widths divide 0-100, so the classes are always exclusive and equal.',
    },
  });
})();
