// Template: Share it out. A limited resource (land, hours, workers, money units) is shared among alternative uses. The
// output of every use is read from that use's own table, so giving more to one use means visibly giving up another.
// Config:
//   { resource: {en,hi}, unit: {en,hi}, total: 2–12,
//     uses: [2–3 { id, name: {en,hi}, output: {en,hi}, yields: [total+1 numbers, from 0, never falling], start: units }] }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const COL = [['#C2410C', '#FBF1D3'], ['#0F766E', '#E4F3EA'], ['#6D28D9', '#EFE9FB']];
  const isBi = (x) => !!x && typeof x.en === 'string' && typeof x.hi === 'string' && !!x.en.trim() && !!x.hi.trim();
  const isInt = (x) => Number.isInteger(x) && x >= 0;
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = [];
    Object.keys(c).forEach((k) => { if (!['resource', 'unit', 'total', 'uses'].includes(k)) e.push('unknown key: ' + k); });
    if (!isBi(c.resource)) e.push('resource: {en, hi}');
    if (!isBi(c.unit)) e.push('unit: {en, hi}');
    if (!isInt(c.total) || c.total < 2 || c.total > 12) e.push('total: a whole number from 2 to 12');
    if (!Array.isArray(c.uses) || c.uses.length < 2 || c.uses.length > 3) return e.concat('uses: 2 or 3 uses');
    const ids = new Set(); let used = 0;
    c.uses.forEach((u, i) => {
      const w = 'uses[' + i + ']';
      if (!u || typeof u.id !== 'string' || !/^[a-z0-9-]+$/.test(u.id) || ids.has(u.id)) { e.push(w + ': a unique id in small letters'); return; }
      ids.add(u.id);
      if (!isBi(u.name) || !isBi(u.output)) e.push(w + ': name and output as {en, hi}');
      const y = u.yields;
      if (!Array.isArray(y) || y.length !== c.total + 1 || y[0] !== 0 || y.some((v, j) => typeof v !== 'number' || !isFinite(v) || (j && v < y[j - 1]))) e.push(w + ': yields needs total + 1 numbers, starting at 0 and never falling');
      if (!isInt(u.start)) e.push(w + ': start is a whole number'); else used += u.start;
    });
    if (used > c.total) e.push('the start units add up to more than total');
    return e;
  }
  function keys(c) {
    const ids = (c.uses || []).map((u) => u.id);
    return { targets: [...ids.flatMap((i) => ['plus:' + i, 'minus:' + i]), 'reset'], events: ['changed', 'nofree', 'freed', 'full', 'traded'] };
  }
  const css = `
.alcx { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.alcx > * { flex: 0 0 auto; }
.alcx button { min-height: 48px; min-width: 48px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); font: inherit; font-size: 20px; font-weight: 800; cursor: pointer; }
.alcx .alcx-reset { font-size: 15px; padding: 0 16px; align-self: flex-start; }
.alcx-h { margin: 0; font-weight: 800; font-size: 17px; }
.alcx-pool { display: flex; flex-wrap: wrap; gap: 5px; padding: 10px; border-radius: 16px; background: #FFFDF9; border: 1.5px solid #E7E1D6; }
.alcx-u { width: 24px; height: 24px; border-radius: 6px; border: 2px dashed #1C1B1A55; transition: background .3s, transform .3s; }
.alcx-u.on { border-style: solid; border-color: #1C1B1A33; animation: alcx-in .35s ease-out; }
@keyframes alcx-in { from { transform: scale(.4); } }
.alcx-card { border-radius: 16px; border: 2px solid; padding: 10px; color: #1C1B1A; display: grid; grid-template-columns: 1fr auto; gap: 8px; align-items: center; }
.alcx-card b { font-size: 17px; } .alcx-card p { margin: 2px 0 0; font-size: 15px; }
.alcx-ctl { display: flex; align-items: center; gap: 8px; } .alcx-ctl output { min-width: 28px; text-align: center; font-size: 22px; font-weight: 800; }
.alcx-ctl button { background: #FFFDF9; color: #1C1B1A; }
.alcx-bar { grid-column: 1 / -1; height: 10px; border-radius: 6px; background: #FFFDF9; overflow: hidden; }
.alcx-bar i { display: block; height: 100%; transition: width .35s; }
.alcx-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 48px; }
@media (prefers-reduced-motion: reduce) { .alcx * { animation: none !important; transition: none !important; } }`;
  function mount(root, c, api) {
    const t = (en, hi) => api.t({ en, hi }), T = (x) => api.t(x);
    const fresh = () => ({ n: Object.fromEntries(c.uses.map((u) => [u.id, u.start])), gave: null, note: null });
    let S = fresh(), dead = false;
    const free = () => c.total - c.uses.reduce((a, u) => a + S.n[u.id], 0);
    function draw() {
      const cells = [];
      c.uses.forEach((u, i) => { for (let k = 0; k < S.n[u.id]; k++) cells.push(`<span class="alcx-u on" style="background:${COL[i][0]}"></span>`); });
      for (let k = 0; k < free(); k++) cells.push('<span class="alcx-u"></span>');
      root.innerHTML = `<div class="alcx"><p class="alcx-h">${esc(T(c.resource))}: ${c.total} ${esc(T(c.unit))} · ${esc(t('free', 'खाली'))}: ${free()}</p>
        <div class="alcx-pool" aria-hidden="true">${cells.join('')}</div>
        ${c.uses.map((u, i) => `<div class="alcx-card" style="background:${COL[i][1]};border-color:${COL[i][0]}"><div><b>${esc(T(u.name))}</b><p>${u.yields[S.n[u.id]]} ${esc(T(u.output))}</p></div>
          <div class="alcx-ctl"><button type="button" data-key="minus:${u.id}" aria-label="${esc(T(u.name))} −">−</button><output>${S.n[u.id]}</output><button type="button" data-key="plus:${u.id}" aria-label="${esc(T(u.name))} +">+</button></div>
          <div class="alcx-bar"><i style="width:${(u.yields[S.n[u.id]] / Math.max(1, u.yields[c.total])) * 100}%;background:${COL[i][0]}"></i></div></div>`).join('')}
        <p class="alcx-note" aria-live="polite">${esc(S.note ? T(S.note) : t('Use + and − to share the resource.', '+ और − से संसाधन बाँटो।'))}</p>
        <button type="button" class="alcx-reset" data-key="reset">${esc(t('Start again', 'फिर से शुरू करो'))}</button></div>`;
    }
    function act(k) {
      const [a, id] = k.split(':'), ev = [];
      if (a === 'reset') { S = fresh(); ev.push('changed'); }
      else {
        const u = c.uses.find((x) => x.id === id); if (!u) return;
        const n = S.n[id];
        if (a === 'plus') {
          if (!free()) { S.note = t2('Nothing is free. To give more here, first take one away from another use.', 'कुछ भी खाली नहीं है। यहाँ और देना है तो पहले किसी दूसरे काम से एक हटाओ।'); ev.push('nofree'); }
          else {
            S.n[id] = n + 1; const gain = +(u.yields[n + 1] - u.yields[n]).toFixed(2), g = S.gave;
            if (g && g.id !== id) {
              S.note = t2(`You gained ${gain} ${u.output.en} of ${u.name.en} and gave up ${g.lost} ${g.u.output.en} of ${g.u.name.en}.`, `तुम्हें ${u.name.hi} के ${gain} ${u.output.hi} मिले और ${g.u.name.hi} के ${g.lost} ${g.u.output.hi} छोड़ने पड़े।`);
              ev.push('traded'); api.record(`moved 1 ${c.unit.en} from ${g.u.name.en} to ${u.name.en}`); S.gave = null;
            } else { S.note = t2(`${u.name.en}: +${gain} ${u.output.en}.`, `${u.name.hi}: +${gain} ${u.output.hi}।`); S.gave = null; }
            ev.push('changed'); if (!free()) ev.push('full');
          }
        } else {
          if (!n) return;
          S.n[id] = n - 1; const lost = +(u.yields[n] - u.yields[n - 1]).toFixed(2);
          S.gave = { id, u, lost };
          S.note = t2(`One is free now. ${u.name.en} lost ${lost} ${u.output.en}.`, `अब एक खाली है। ${u.name.hi} के ${lost} ${u.output.hi} घट गए।`);
          ev.push('freed', 'changed');
        }
      }
      draw(); ev.forEach((e) => api.emit(e));
      const f = root.querySelector(`[data-key="${k}"]`); if (f) f.focus({ preventScroll: true });
    }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead) return; const k = b.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; } act(k); };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'allocate', css, validate, keys, mount,
    demo: { resource: t2('Land', 'ज़मीन'), unit: t2('acres', 'एकड़'), total: 6, uses: [
      { id: 'wheat', name: t2('Wheat', 'गेहूँ'), output: t2('quintals', 'क्विंटल'), yields: [0, 20, 40, 60, 80, 100, 120], start: 6 },
      { id: 'cotton', name: t2('Cotton', 'कपास'), output: t2('quintals', 'क्विंटल'), yields: [0, 8, 16, 24, 32, 40, 48], start: 0 }] },
    meta: {
      id: 'allocate', colour: '#C2410C', tier: 'easy', name: t2('Share it out', 'बाँटकर देखो'),
      about: t2('Share a limited resource among alternative uses and see what you give up each time.', 'सीमित संसाधन को अलग-अलग कामों में बाँटो और देखो हर बार क्या छोड़ना पड़ता है।'),
      subjects: 'economics 9–12 (scarcity, choice, opportunity cost), business studies, geography (land use)',
      config: '{ resource: {en,hi}, unit: {en,hi}, total: 2–12, uses: [2–3 { id, name: {en,hi}, output: {en,hi}, yields: [total+1 numbers from 0, never falling], start }] }',
      targets: ['plus:<id>', 'minus:<id>', 'reset'], events: ['changed', 'nofree', 'freed', 'full', 'traded'],
      notes: 'Outputs are read from the tables given; numbers are sample numbers, never presented as real data.',
    },
  });
})();
