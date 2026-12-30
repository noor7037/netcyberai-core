// Template: Lay the drains. Water leaves a house only if laid drain pieces join that house to the outlet.
// Config: { houses: [2-4 of 'a1'..'c3'], outlet: 'a1'..'c3', budget: 3-8 }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const isBi = (x) => x && typeof x.en === 'string' && x.en.trim() && typeof x.hi === 'string' && x.hi.trim();

  const NODE = /^[abc][123]$/;
  const xy = (n) => [70 + (n.charCodeAt(0) - 97) * 110, 50 + (+n[1] - 1) * 85];
  const SEGS = [];
  for (const r of [1, 2, 3]) SEGS.push(`a${r}-b${r}`, `b${r}-c${r}`);
  for (const col of ['a', 'b', 'c']) SEGS.push(`${col}1-${col}2`, `${col}2-${col}3`);
  function reach(laid, from) {
    const seen = new Set([from]); let grew = true;
    while (grew) { grew = false; for (const s of laid) { const [p, q] = s.split('-'); if (seen.has(p) !== seen.has(q)) { seen.add(p); seen.add(q); grew = true; } } }
    return seen;
  }
  function validate(c) {
    if (!c || !Array.isArray(c.houses)) return ['config needs houses, outlet and budget'];
    const e = [];
    Object.keys(c).forEach((k) => { if (!['houses', 'outlet', 'budget'].includes(k)) e.push('unknown key: ' + k); });
    if (c.houses.length < 2 || c.houses.length > 4 || !c.houses.every((h) => NODE.test(h))) e.push('houses: 2 to 4 grid points a1..c3');
    if (!NODE.test(c.outlet || '') || c.houses.includes(c.outlet)) e.push('outlet: a grid point that is not a house');
    if (!Number.isInteger(c.budget) || c.budget < 3 || c.budget > 8) e.push('budget: 3 to 8');
    return e;
  }
  const keys = () => ({ targets: ['seg:*', ...SEGS.map((s) => 'seg:' + s), 'pour', 'reset'], events: [...SEGS.flatMap((s) => ['laid:' + s, 'lifted:' + s]), 'stuck', 'all-drained', 'planned', 'reset'] });
  function scene(c, api, T, t) {
    let laid = new Set(), poured = false, note = '';
    const wet = () => reach(laid, c.outlet);
    return {
      html() {
        const ok = wet();
        const line = (s) => { const [p, q] = s.split('-').map(xy), on = laid.has(s), flow = on && poured && ok.has(s.split('-')[0]);
          return `<g data-key="seg:${s}" role="button" tabindex="0" aria-pressed="${on}" aria-label="${t('Drain', 'नाली')} ${s}"><path d="M${p}L${q}" stroke="transparent" stroke-width="34"/><path d="M${p}L${q}" stroke="${on ? '#5C5046' : '#B7A793'}" stroke-width="${on ? 13 : 4}" ${on ? '' : 'stroke-dasharray="5 7"'} fill="none"/>${flow ? `<path class="drn-flow" d="M${p}L${q}" stroke="#0369A1" stroke-width="6" stroke-dasharray="10 8" fill="none"/>` : ''}</g>`; };
        const house = (h, i) => { const [x, y] = xy(h), dry = ok.has(h); return `<g><rect x="${x - 19}" y="${y - 14}" width="38" height="28" rx="3" fill="#C2410C"/><path d="M${x - 23} ${y - 14}L${x} ${y - 32}L${x + 23} ${y - 14}Z" fill="#8C1B12"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14" font-weight="800" fill="#FFFDF9">${i + 1}</text>${poured && !dry ? `<ellipse cx="${x}" cy="${y + 20}" rx="24" ry="8" fill="#0369A1" opacity=".8"/>` : ''}</g>`; };
        const [ox, oy] = xy(c.outlet);
        return `<p class="drn-goal">${t('Drain every house with at most', 'हर घर का पानी निकालो, ज़्यादा से ज़्यादा')} ${c.budget} ${t('pieces', 'टुकड़ों से')} · ${laid.size}</p>
          <svg viewBox="0 0 360 270" role="group" aria-label="${t('Street grid seen from above, a sketch', 'ऊपर से सड़कों की जाली, एक स्केच')}"><rect width="360" height="270" fill="#EDE3D3"/>${SEGS.map(line).join('')}${c.houses.map(house).join('')}<circle cx="${ox}" cy="${oy}" r="17" fill="#0369A1"/><text x="${ox}" y="${oy + 36}" text-anchor="middle" font-size="14" font-weight="800" fill="#1C1B1A">${t('outlet', 'निकास')}</text></svg>
          <div class="drn-row"><button type="button" data-key="pour">${t('Pour water', 'पानी डालो')}</button><button type="button" data-key="reset">${t('Start again', 'फिर से शुरू करो')}</button></div>
          <p class="drn-note" aria-live="polite">${note || t('Tap a dotted line to lay a drain piece.', 'नाली का टुकड़ा बिछाने के लिए बिंदु वाली लकीर टैप करो।')}</p>`;
      },
      act(k) {
        if (k === 'reset') { laid = new Set(); poured = false; note = ''; return ['reset']; }
        if (k === 'pour') {
          poured = true;
          const dry = c.houses.filter((h) => wet().has(h)).length;
          if (dry < c.houses.length) { note = t('Water stands at houses with no unbroken drain to the outlet. Drained:', 'जिन घरों से निकास तक पूरी नाली नहीं, वहाँ पानी रुका है। निकले:') + ` ${dry}/${c.houses.length}`; return ['stuck']; }
          if (laid.size > c.budget) { note = t('All drain, but you used too many pieces. Can houses share a drain?', 'सबका पानी निकला, पर टुकड़े ज़्यादा लगे। क्या घर एक नाली बाँट सकते हैं?'); return ['all-drained']; }
          note = t('All houses drain within the limit. Shared drains save work.', 'सीमा के अंदर सब घरों का पानी निकल गया। साझी नाली से काम बचता है।'); api.record(`${laid.size}`); api.celebrate(); return ['all-drained', 'planned'];
        }
        const s = k.slice(4); if (!SEGS.includes(s)) return null;
        poured = false; note = '';
        if (laid.has(s)) { laid.delete(s); return ['lifted:' + s]; }
        laid.add(s); return ['laid:' + s];
      },
    };
  }
  const css = `
.drn { display: flex; flex-direction: column; gap: 10px; padding: 10px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.drn > * { flex: 0 0 auto; }
.drn svg { display: block; width: 100%; max-width: 420px; margin: 0 auto; border-radius: 16px; }
.drn [data-key] { cursor: pointer; }
.drn button { min-height: 44px; min-width: 44px; padding: 8px 12px; border-radius: 14px; border: 2px solid var(--line); background: var(--surface); color: var(--ink); font: inherit; font-weight: 700; cursor: pointer; }
.drn-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.drn-goal { margin: 0; font-weight: 800; }
.drn-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.drn-flow { animation: drn-flow 1s linear infinite; } @keyframes drn-flow { to { stroke-dashoffset: -36; } }
@media (prefers-reduced-motion: reduce) { .drn-flow { animation: none; } }`;
  function mount(root, c, api) {
    const T = (x) => esc(api.t(x)), t = (en, hi) => T({ en, hi });
    const view = scene(c, api, T, t);
    const draw = () => { root.innerHTML = `<div class="drn">${view.html()}</div>`; };
    const press = (el) => {
      const k = el.getAttribute('data-key');
      if (!api.allowed(k)) { api.nudge(k); return; }
      const out = view.act(k);
      if (!out) return;
      draw(); out.forEach((e) => api.emit(e));
      const f = [...root.querySelectorAll('[data-key]')].find((x) => x.getAttribute('data-key') === k);
      if (f && f.focus) f.focus({ preventScroll: true });
    };
    const click = (ev) => { const b = ev.target.closest('[data-key]'); if (b && root.contains(b)) press(b); };
    const keydown = (ev) => { const b = ev.target.closest('g[data-key]'); if (b && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); press(b); } };
    root.addEventListener('click', click); root.addEventListener('keydown', keydown); draw();
    return { destroy() { root.removeEventListener('click', click); root.removeEventListener('keydown', keydown); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'drainplan', css, validate, keys, mount,
    demo: { houses: ['a1', 'c1'], outlet: 'b3', budget: 5 },
    meta: {
      id: 'drainplan', colour: '#0369A1', tier: 'mid', name: t2('Lay the drains', 'नालियाँ बिछाओ'),
      about: t2('Lay drain pieces on a street grid, pour water and see which houses drain.', 'सड़कों की जाली पर नालियाँ बिछाओ, पानी डालो और देखो किस घर का पानी निकलता है।'),
      subjects: 'history 6–12 (Harappan town planning), geography (drainage)',
      config: "{ houses: [2-4 of 'a1'..'c3'], outlet: 'a1'..'c3', budget: 3-8 }",
      targets: ['seg:<a1-a2>', 'pour', 'reset'], events: ['laid:<seg>', 'lifted:<seg>', 'stuck', 'all-drained', 'planned', 'reset'],
      notes: 'Water leaves a house only if laid drain pieces join that house to the outlet.',
    },
  });
})();
