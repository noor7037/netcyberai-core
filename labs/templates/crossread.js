// Template: Cross-reading table. The child switches rows and columns of a fact table on and off, and a stated rule
// works out what that choice is. mode 'approach': one column over every row, or one row over two or more columns.
// mode 'compare': two rows are compared and the differing cells are counted. The config holds the facts. Config:
//   { mode: 'approach', rows: [{ id, label }] (2–4), cols: [{ id, label }] (2–3), cells: { <rowId>: { <colId>: {en,hi} } },
//     down: { name, note }, across: { name, note } }
//   { mode: 'compare', rows, cols, cells, unit: { name, note } }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const isBi = (x) => !!x && typeof x.en === 'string' && typeof x.hi === 'string' && !!x.en.trim() && !!x.hi.trim();
  const ID = /^[A-Za-z0-9_-]{1,32}$/;
  const css = `
.xr{font-family:var(--font-body,system-ui,sans-serif);color:var(--ink);width:100%;display:flex;flex-direction:column;gap:10px}
.xr > *{flex:0 0 auto}
.xr *{box-sizing:border-box}
.xr-grid{display:grid;gap:4px;width:100%}
.xr-h,.xr-c{border-radius:10px;border:1.5px solid #E7E1D6;padding:6px 4px;min-width:0;overflow-wrap:break-word;text-align:center;font-size:.82rem;line-height:1.25}
.xr-h{min-height:48px;font:700 .84rem/1.2 var(--font-display,inherit);cursor:pointer;background:#E3EEF9;color:#1C1B1A}
.xr-h.xr-r{background:#FBF1D3}
.xr-h[aria-pressed=true]{background:#0369A1;border-color:#0369A1;color:#fff}
.xr-h.xr-r[aria-pressed=true]{background:#C2410C;border-color:#C2410C}
.xr-h:focus-visible{outline:3px solid #6D28D9;outline-offset:1px}
.xr-c{background:#FFFDF9;color:#1C1B1A;display:flex;align-items:center;justify-content:center;transition:background .25s,opacity .25s}
.xr-c.xr-col{background:#E3EEF9;border-color:#0369A1}
.xr-c.xr-row{background:#FBF1D3;border-color:#C2410C}
.xr-c.xr-dim{opacity:.4}
.xr-rule{margin:0;font-size:.86rem;line-height:1.35}
.xr-out{border:1.5px solid #E7E1D6;border-radius:12px;background:#FFFDF9;color:#1C1B1A;padding:10px 12px;min-height:128px}
.xr-out h4{margin:0 0 4px;font:700 1rem/1.3 var(--font-display,inherit)}
.xr-out p{margin:4px 0;font-size:.9rem;line-height:1.4}
.xr-out ul{margin:4px 0;padding-left:18px;font-size:.9rem;line-height:1.4}
.xr-find{background:#E4F3EA;border-radius:8px;padding:6px 8px;font-weight:700}
@media (prefers-reduced-motion:reduce){.xr-c{transition:none}}
`;
  function validate(c) {
    const e = [];
    if (!c || typeof c !== 'object') return ['config must be an object'];
    const approach = c.mode === 'approach';
    if (!approach && c.mode !== 'compare') e.push("mode: 'approach' or 'compare'");
    Object.keys(c).forEach((k) => { if (!['mode', 'rows', 'cols', 'cells', 'down', 'across', 'unit'].includes(k)) e.push('unknown key: ' + k); });
    const ids = new Set();
    const list = (k, lo, hi) => {
      if (!Array.isArray(c[k]) || c[k].length < lo || c[k].length > hi) { e.push(`${k}: ${lo} to ${hi} entries`); return []; }
      c[k].forEach((x, i) => {
        if (!x || !ID.test(x.id || '') || ids.has(x.id)) e.push(`${k}[${i}].id: a unique id`); else ids.add(x.id);
        if (!x || !isBi(x.label) || x.label.en.length > 24 || x.label.hi.length > 24) e.push(`${k}[${i}].label: {en, hi}, 24 characters at most`);
      });
      return c[k];
    };
    const rows = list('rows', 2, 4), cols = list('cols', 2, 3);
    rows.forEach((r) => cols.forEach((k) => {
      const v = r && k && c.cells && c.cells[r.id] && c.cells[r.id][k.id];
      if (!isBi(v) || v.en.length > 34 || v.hi.length > 34) e.push(`cells.${r && r.id}.${k && k.id}: {en, hi}, 34 characters at most`);
    }));
    (approach ? ['down', 'across'] : ['unit']).forEach((k) => { if (!c[k] || !isBi(c[k].name) || !isBi(c[k].note)) e.push(`${k}: needs name and note in {en, hi}`); });
    return e;
  }
  function keys(c) {
    const ids = (a) => (c && Array.isArray(c[a]) ? c[a] : []).map((x) => x && x.id).filter(Boolean);
    const targets = ids('cols').map((i) => 'col:' + i).concat(ids('rows').map((i) => 'row:' + i));
    const results = c && c.mode === 'compare' ? ['result:compared', 'result:open'] : ['result:systematic', 'result:regional', 'result:open'];
    return { targets: ['col:*', 'row:*'].concat(targets), events: targets.map((k) => 'toggled:' + k).concat(results) };
  }
  // The rule, kept apart from the drawing: which result the picked rows and columns make.
  function judge(c, rows, cols) {
    if (c.mode === 'compare') {
      if (rows.length !== 2 || !cols.length) return { kind: 'open' };
      return { kind: 'compared', differ: cols.filter((k) => c.cells[rows[0]][k].en !== c.cells[rows[1]][k].en) };
    }
    if (cols.length === 1 && rows.length === c.rows.length) return { kind: 'systematic' };
    if (rows.length === 1 && cols.length >= 2) return { kind: 'regional' };
    return { kind: 'open' };
  }
  function mount(root, c, api) {
    const on = { row: new Set(), col: new Set() };
    const T = (x) => esc(api.t(x));
    const picked = (kind) => (kind === 'row' ? c.rows : c.cols).filter((x) => on[kind].has(x.id)).map((x) => x.id);
    const rule = c.mode === 'compare'
      ? t2('Rule: pick 2 places and at least 1 feature. Every feature that is not the same counts as 1 difference.', 'नियम: 2 जगहें और कम से कम 1 बनावट चुनो। जो बनावट एक जैसी नहीं, वह 1 फ़र्क़ गिनी जाती है।')
      : t2('Rule: 1 theme with all the places is systematic. 1 place with 2 or more themes is regional.', 'नियम: 1 विषय और सारी जगहें हों तो क्रमबद्ध। 1 जगह और 2 या ज़्यादा विषय हों तो प्रादेशिक।');
    function result() {
      const r = judge(c, picked('row'), picked('col'));
      if (r.kind === 'open') return `<h4>${T(t2('Not a result yet', 'अभी नतीजा नहीं बना'))}</h4><p>${T(t2('Switch places and themes on or off until the rule is met.', 'जगहें और विषय चालू-बंद करो, जब तक नियम पूरा न हो।'))}</p>`;
      if (r.kind === 'compared') {
        const [a, b] = c.rows.filter((x) => on.row.has(x.id));
        const lines = c.cols.filter((k) => on.col.has(k.id)).map((k) => `<li><b>${T(k.label)}:</b> ${T(c.cells[a.id][k.id])} / ${T(c.cells[b.id][k.id])} ${r.differ.includes(k.id) ? '≠' : '='}</li>`).join('');
        return `<h4>${T(c.unit.name)}: ${r.differ.length} / ${on.col.size}</h4><p>${T(a.label)} / ${T(b.label)}</p><ul>${lines}</ul><p class="xr-find">${T(c.unit.note)}</p>`;
      }
      const way = r.kind === 'systematic' ? c.down : c.across;
      return `<h4>${T(way.name)}</h4><p class="xr-find">${T(way.note)}</p>`;
    }
    function draw() {
      const focus = document.activeElement && root.contains(document.activeElement) ? document.activeElement.getAttribute('data-key') : null;
      const head = (kind, x) => `<button type="button" class="xr-h${kind === 'row' ? ' xr-r' : ''}" data-key="${kind}:${x.id}" aria-pressed="${on[kind].has(x.id)}">${T(x.label)}</button>`;
      const cell = (r, k) => {
        const hit = on.row.has(r.id) && on.col.has(k.id);
        return `<div class="xr-c${hit ? ' xr-col' : on.row.size || on.col.size ? ' xr-dim' : ''}">${T(c.cells[r.id][k.id])}</div>`;
      };
      root.innerHTML = `<div class="xr"><p class="xr-rule">${T(rule)}</p><div class="xr-grid" style="grid-template-columns:repeat(${c.cols.length + 1},minmax(0,1fr))"><div></div>${c.cols.map((k) => head('col', k)).join('')}${c.rows.map((r) => head('row', r) + c.cols.map((k) => cell(r, k)).join('')).join('')}</div><div class="xr-out" aria-live="polite">${result()}</div></div>`;
      if (focus) { const el = root.querySelector(`[data-key="${focus}"]`); if (el) el.focus(); }
    }
    function click(ev) {
      const b = ev.target.closest('button[data-key]');
      if (!b) return;
      const key = b.getAttribute('data-key');
      if (!api.allowed(key)) { api.nudge(key); return; }
      const [kind, id] = key.split(':');
      if (on[kind].has(id)) on[kind].delete(id); else on[kind].add(id);
      draw();
      const r = judge(c, picked('row'), picked('col'));
      api.record('Picked ' + picked('row').join(', ') + ' and ' + picked('col').join(', ') + ': ' + r.kind);
      api.emit('toggled:' + key);
      api.emit('result:' + r.kind);
    }
    root.addEventListener('click', click);
    draw();
    return { destroy() { root.removeEventListener('click', click); } };
  }
  const demo = {
    mode: 'approach',
    rows: [{ id: 'a', label: t2('Thar desert', 'थार मरुस्थल') }, { id: 'b', label: t2('Kerala', 'केरल') }],
    cols: [{ id: 'rain', label: t2('Rain', 'वर्षा') }, { id: 'crop', label: t2('Crop', 'फ़सल') }],
    cells: { a: { rain: t2('Very little', 'बहुत कम'), crop: t2('Bajra', 'बाजरा') }, b: { rain: t2('Very heavy', 'बहुत भारी'), crop: t2('Rice', 'धान') } },
    down: { name: t2('One theme', 'एक विषय'), note: t2('One thing is followed through every place.', 'एक चीज़ को हर जगह देखा गया।') },
    across: { name: t2('One place', 'एक जगह'), note: t2('All things of one place are read together.', 'एक जगह की सारी चीज़ें साथ पढ़ी गईं।') }
  };
  NCA_T.register({
    id: 'crossread', css, validate, keys, mount, demo,
    meta: {
      id: 'crossread', colour: '#0369A1', tier: 'light', name: t2('Cross-reading table', 'दो तरह से पढ़ने वाली टेबल'),
      about: t2('Switch places and themes on and off; a stated rule names the approach, or counts the differences.', 'जगहें और विषय चालू-बंद करो; एक लिखा हुआ नियम उपागम का नाम बताता है, या फ़र्क़ गिनता है।'),
      subjects: 'geography 11–12 (systematic and regional approaches); any table compared by column and by row',
      config: "{ mode:'approach'|'compare', rows:[{id,label}], cols:[{id,label}], cells:{row:{col:text}}, down/across:{name,note} | unit:{name,note} }",
      targets: ['col:<id>', 'row:<id>', 'col:*', 'row:*'], events: ['toggled:col:<id>', 'toggled:row:<id>', 'result:systematic', 'result:regional', 'result:compared', 'result:open'],
      notes: 'The rule is in judge(); the config holds only facts.',
    },
  });
})();
