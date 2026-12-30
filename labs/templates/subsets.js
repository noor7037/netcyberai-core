// Template: Subset maker. Each member of a set gets one switch: in or out. The child keeps every different subset on a
// shelf sorted by size, until all 2 × 2 × … of them are found. The same choice of members is never counted twice.
// The shelf is counted, not stored, so its totals (1, 3, 3, 1 …) are always true. Config:
//   { members: [1-5 different short strings], group?: text for what is being chosen }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = [];
    Object.keys(c).forEach((k) => { if (!['members', 'group'].includes(k)) e.push('unknown key: ' + k); });
    if (!Array.isArray(c.members) || c.members.length < 1 || c.members.length > 5) e.push('members: 1 to 5');
    else { if (c.members.some((x) => typeof x !== 'string' || !x || x.length > 8)) e.push('each member is a string of 1 to 8 letters'); if (new Set(c.members).size !== c.members.length) e.push('members must all be different'); }
    if (c.group && !(c.group.en && c.group.hi)) e.push('group needs en and hi');
    return e;
  }
  const keys = (c) => ({ targets: ['bench', ...c.members.map((_, i) => 'member:' + i), 'member:*', 'keep', 'clear'], events: ['toggled', 'kept', 'repeat', ...Array.from({ length: c.members.length + 1 }, (_, i) => 'size:' + i), 'all'] });
  const css = `
.sbs > * { flex: 0 0 auto; }
.sbs { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.sbs-row { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; }
.sbs button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 14px; font: inherit; font-weight: 700; font-size: 17px; cursor: pointer; }
.sbs-sw { display: grid; justify-items: center; gap: 2px; padding: 8px 12px !important; min-width: 68px !important; transition: transform .2s; } .sbs-sw b { font-size: 22px; } .sbs-sw small { font-size: 14px; }
.sbs-sw[aria-pressed="true"] { background: #E4F3EA; border-color: #0F766E; color: #1C1B1A; transform: translateY(-6px); }
.sbs .keep { background: #0F766E; border-color: #0F766E; color: #fff; }
.sbs-now { text-align: center; font-size: 26px; font-weight: 800; margin: 0; }
.sbs-bench, .sbs-shelf { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 14px 10px; color: #1C1B1A; display: grid; gap: 12px; }
.sbs-sz { display: grid; grid-template-columns: 92px 1fr auto; gap: 8px; align-items: center; border-bottom: 1.5px solid #E7E1D6; padding-bottom: 8px; min-height: 40px; } .sbs-sz:last-child { border: 0; padding: 0; } .sbs-sz > span { font-size: 14px; font-weight: 700; } .sbs-sz > b { font-size: 16px; }
.sbs-chips { display: flex; flex-wrap: wrap; gap: 5px; } .sbs-chips i { font-style: normal; font-weight: 700; font-size: 15px; background: #FBF1D3; border-radius: 8px; padding: 3px 7px; } .sbs-chips i.new { background: #F8C9A9; animation: sbs-in .4s ease-out; }
@keyframes sbs-in { from { transform: translateY(-20px); opacity: 0; } }
.sbs-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; } .sbs-note.ok { background: #E4F3EA; color: #1C1B1A; } .sbs-note.no { background: #FBE6E3; color: #1C1B1A; }
@media (prefers-reduced-motion: reduce) { .sbs * { animation: none !important; transition: none !important; } }`;
  function mount(root, c, api) {
    const n = c.members.length, all = 1 << n, t = (en, hi) => esc(api.t({ en, hi }));
    const S = { m: 0, got: [], last: -1, msg: null }; let dead = false;
    const size = (m) => c.members.filter((_, i) => m >> i & 1).length, show = (m) => (m ? `{${c.members.filter((_, i) => m >> i & 1).map(esc).join(', ')}}` : 'φ');
    const need = (k) => Array.from({ length: all }, (_, m) => m).filter((m) => size(m) === k).length;
    function draw() {
      const done = S.got.length === all;
      root.innerHTML = `<div class="sbs"><div class="sbs-bench" data-key="bench"><p style="margin:0;text-align:center;font-weight:700">${c.group ? esc(api.t(c.group)) : `A = {${c.members.map(esc).join(', ')}}`}</p><div class="sbs-row">${c.members.map((x, i) => { const on = S.m >> i & 1; return `<button type="button" class="sbs-sw" data-key="member:${i}" aria-pressed="${!!on}"><b>${esc(x)}</b><small>${on ? t('in', 'अंदर') : t('out', 'बाहर')}</small></button>`; }).join('')}</div>
        <p class="sbs-now">${show(S.m)}</p><div class="sbs-row"><button type="button" class="keep" data-key="keep">${t('Keep this subset', 'यह उपसमुच्चय रखो')}</button></div></div>
        <div class="sbs-shelf">${Array.from({ length: n + 1 }, (_, k) => { const G = S.got.filter((m) => size(m) === k); return `<div class="sbs-sz"><span>${k} ${k === 1 ? t('member', 'अवयव') : t('members', 'अवयव')}</span><div class="sbs-chips">${G.map((m) => `<i${m === S.last ? ' class="new"' : ''}>${show(m)}</i>`).join('')}</div><b>${G.length}${G.length === need(k) ? ' ✓' : ''}</b></div>`; }).join('')}</div>
        <p class="sbs-note ${done ? 'ok' : S.msg ? S.msg[1] : ''}" aria-live="polite">${done ? `${t('All found:', 'सारे मिल गए:')} ${Array(n).fill(2).join(' × ')} = ${all}` : S.msg ? S.msg[0] : t('Tap members in or out, then keep the subset.', 'अवयवों को अंदर या बाहर करो, फिर उपसमुच्चय रख लो।')} ${done ? '' : `<b>${S.got.length}</b>`}</p>
        <div class="sbs-row"><button type="button" data-key="clear">${t('Start again', 'फिर से शुरू करो')}</button></div></div>`;
    }
    function act(k) {
      const [a, v] = k.split(':'), out = [];
      if (a === 'member') { S.m ^= 1 << +v; S.msg = null; out.push('toggled'); }
      else if (a === 'clear') { S.m = 0; S.got = []; S.last = -1; S.msg = null; }
      else if (a === 'keep') {
        if (S.got.includes(S.m)) { S.msg = [`${show(S.m)} ${t('is already on the shelf.', 'पहले से रखा है।')}`, 'no']; out.push('repeat'); }
        else { S.got.push(S.m); S.last = S.m; S.msg = [`${show(S.m)} ⊂ A`, 'ok']; out.push('kept'); const z = size(S.m); if (S.got.filter((m) => size(m) === z).length === need(z)) out.push('size:' + z); if (S.got.length === all) { out.push('all'); api.celebrate(); api.record(`${all} ✓`); } }
      } else return;
      draw(); out.forEach((e) => api.emit(e));
      const f = [...root.querySelectorAll('button')].find((x) => x.dataset.key === k); if (f) f.focus({ preventScroll: true });
    }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead) return; const k = b.dataset.key; if (!api.allowed(k) && !(k !== 'clear' && api.allowed('bench'))) { api.nudge(k); return; } act(k); };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'subsets', css, validate, keys, mount, demo: { members: ['1', '2', '3'] },
    meta: {
      id: 'subsets', colour: '#6D28D9', tier: 'easy', name: t2('Subset maker', 'उपसमुच्चय बनाओ'),
      about: t2('Switch members in or out, keep every different subset, and see why there are 2 × 2 × 2 of them.', 'अवयवों को अंदर-बाहर करो, हर अलग उपसमुच्चय रखो, और देखो कि वे 2 × 2 × 2 क्यों हैं।'),
      subjects: 'maths 11–12 (subsets, combinations, binomial coefficients, sample spaces)',
      config: '{ members: [string ×1–5, all different], group?: {en,hi} }',
      targets: ['bench', 'member:<n>', 'keep', 'clear'], events: ['toggled', 'kept', 'repeat', 'size:<k>', 'all'],
      notes: 'bench allows every switch and the keep button in one guided step. size:<k> fires when every subset with k members is on the shelf. The empty set is kept by pressing keep with every switch out.',
    },
  });
})();
