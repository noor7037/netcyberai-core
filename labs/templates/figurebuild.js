// Template: Shape the figure. A figure matches a goal only when every part the goal names shows the named choice.
// Config: { base: [shapes], parts: [2-5 of {id,name,at:[x,y],options:[2-4 of {id,name,shapes}]}], goals: [1-3 of {id,name,need:{part:option}}] }; shape {d, fill, line, w}
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const isBi = (x) => x && typeof x.en === 'string' && x.en.trim() && typeof x.hi === 'string' && x.hi.trim();

  const COL = { ink: '#1C1B1A', saffron: '#E8702A', deep: '#C2410C', teal: '#0F766E', plum: '#6D28D9', red: '#B42318', sky: '#0369A1', clay: '#B5651D', stone: '#A08F7B', sand: '#C9B9A4', paper: '#FFFDF9', bronze: '#6E4B22', dark: '#5C5046', none: 'none' };
  const ID = /^[a-z][a-z0-9-]{0,20}$/;
  const PATH = /^[MmLlHhVvCcSsQqTtAaZz0-9 ,.\-]+$/;
  const okShapes = (s) => Array.isArray(s) && s.every((x) => x && PATH.test(x.d || '') && (x.fill === undefined || COL[x.fill]) && (x.line === undefined || COL[x.line]));
  function validate(c) {
    if (!c || !Array.isArray(c.parts) || !Array.isArray(c.goals) || !okShapes(c.base)) return ['config needs base shapes, parts and goals'];
    const e = [], map = {};
    Object.keys(c).forEach((k) => { if (!['base', 'parts', 'goals'].includes(k)) e.push('unknown key: ' + k); });
    if (c.parts.length < 2 || c.parts.length > 5) e.push('parts: 2 to 5');
    c.parts.forEach((p, i) => {
      if (!p || !ID.test(p.id || '') || map[p.id] || !isBi(p.name) || !Array.isArray(p.at) || !Array.isArray(p.options) || p.options.length < 2 || p.options.length > 4) return e.push(`parts[${i}]: needs id, name, at and 2 to 4 options`);
      map[p.id] = new Set();
      p.options.forEach((o) => { if (!o || !ID.test(o.id || '') || !isBi(o.name) || !okShapes(o.shapes)) e.push(`parts[${i}]: bad option`); else map[p.id].add(o.id); });
      return null;
    });
    if (!c.goals.length || c.goals.length > 3) e.push('goals: 1 to 3');
    c.goals.forEach((g, i) => {
      if (!g || !ID.test(g.id || '') || !isBi(g.name) || !g.need) return e.push(`goals[${i}]: needs id, name and need`);
      Object.entries(g.need).forEach(([p, o]) => { if (!map[p] || !map[p].has(o)) e.push(`goals[${i}]: ${p}:${o} is not a choice`); });
      if (c.parts.every((p) => !g.need[p.id] || p.options[0].id === g.need[p.id])) e.push(`goals[${i}]: already met at the start`);
      return null;
    });
    return e;
  }
  function keys(c) {
    const parts = (c && c.parts) || [], goals = (c && c.goals) || [];
    return { targets: ['part:*', ...parts.map((p) => 'part:' + p.id), 'check'], events: [...parts.flatMap((p) => (p.options || []).map((o) => `set:${p.id}:${o.id}`)), ...goals.map((g) => 'goal:' + g.id), 'differs', 'all-goals'] };
  }
  function scene(c, api, T, t) {
    const at = c.parts.map(() => 0), done = new Set();
    let note = '', last = -1;
    const shape = (s) => `<path d="${s.d}" fill="${COL[s.fill || 'none']}" stroke="${COL[s.line || (s.fill ? 'dark' : 'ink')]}" stroke-width="${+s.w || 2}" stroke-linejoin="round" stroke-linecap="round"/>`;
    const goal = () => c.goals.find((g) => !done.has(g.id));
    return {
      html() {
        const g = goal();
        const art = c.base.map(shape).join('') + c.parts.map((p, i) => `<g class="${i === last ? 'fgb-new' : ''}">${p.options[at[i]].shapes.map(shape).join('')}</g>`).join('');
        const dots = c.parts.map((p, i) => { const [x, y] = p.at, lx = x < 110 ? 22 : 198; return `<g data-key="part:${esc(p.id)}" role="button" tabindex="0" aria-label="${T(p.name)}: ${T(p.options[at[i]].name)}"><path d="M${lx} ${y}H${x}" stroke="#5C5046" stroke-width="1" stroke-dasharray="3 3"/><circle cx="${lx}" cy="${y}" r="19" fill="#E8702A"/><text x="${lx}" y="${y + 6}" text-anchor="middle" font-size="16" font-weight="800" fill="#1C1B1A">${i + 1}</text></g>`; }).join('');
        return `<p class="fgb-goal">${g ? t('Make:', 'बनाओ:') + ' ' + T(g.name) : t('All made. Try any mix.', 'सब बन गए। कोई भी मेल आज़माओ।')}</p>
          <svg viewBox="0 0 220 270" style="max-width:340px" role="group" aria-label="${t('Your figure, a sketch', 'तुम्हारी आकृति, एक स्केच')}"><rect width="220" height="270" fill="#EDE3D3"/>${art}${dots}</svg>
          <div>${c.parts.map((p, i) => `<div><b>${i + 1}. ${T(p.name)}:</b> ${T(p.options[at[i]].name)}</div>`).join('')}</div>
          <div class="fgb-row"><button type="button" data-key="check">${t('Compare', 'मिलाओ')}</button></div>
          <p class="fgb-note" aria-live="polite">${note || t('Tap a number on the drawing to change that part.', 'हिस्सा बदलने के लिए चित्र पर उसका नंबर टैप करो।')}</p>`;
      },
      act(k) {
        if (k === 'check') {
          const g = goal(); if (!g) return null;
          const off = c.parts.filter((p, i) => g.need[p.id] && p.options[at[i]].id !== g.need[p.id]);
          last = -1;
          if (off.length) { note = t('Not yet. Look again at:', 'अभी नहीं। फिर देखो:') + ' ' + off.map((p) => T(p.name)).join(', '); return ['differs']; }
          done.add(g.id); note = t('It matches:', 'मिल गया:') + ' ' + T(g.name); api.record(api.t(g.name));
          if (done.size === c.goals.length) { api.celebrate(); return ['goal:' + g.id, 'all-goals']; }
          return ['goal:' + g.id];
        }
        const i = c.parts.findIndex((p) => 'part:' + p.id === k); if (i < 0) return null;
        at[i] = (at[i] + 1) % c.parts[i].options.length; last = i; note = '';
        return [`set:${c.parts[i].id}:${c.parts[i].options[at[i]].id}`];
      },
    };
  }
  const css = `
.fgb { display: flex; flex-direction: column; gap: 10px; padding: 10px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.fgb > * { flex: 0 0 auto; }
.fgb svg { display: block; width: 100%; max-width: 420px; margin: 0 auto; border-radius: 16px; }
.fgb [data-key] { cursor: pointer; }
.fgb button { min-height: 44px; min-width: 44px; padding: 8px 12px; border-radius: 14px; border: 2px solid var(--line); background: var(--surface); color: var(--ink); font: inherit; font-weight: 700; cursor: pointer; }
.fgb-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.fgb-goal { margin: 0; font-weight: 800; }
.fgb-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.fgb-new { animation: fgb-new .5s ease; } @keyframes fgb-new { from { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .fgb-new { animation: none; } }`;
  function mount(root, c, api) {
    const T = (x) => esc(api.t(x)), t = (en, hi) => T({ en, hi });
    const view = scene(c, api, T, t);
    const draw = () => { root.innerHTML = `<div class="fgb">${view.html()}</div>`; };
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
    id: 'figurebuild', css, validate, keys, mount,
    demo: { base: [{ d: 'M80 250L90 110H130L140 250Z', fill: 'clay' }], parts: [{ id: 'head', name: t2('Head', 'सिर'), at: [110, 70], options: [{ id: 'round', name: t2('round', 'गोल'), shapes: [{ d: 'M90 75a20 20 0 1 0 40 0a20 20 0 1 0 -40 0', fill: 'clay' }] }, { id: 'square', name: t2('square', 'चौकोर'), shapes: [{ d: 'M90 55h40v40h-40z', fill: 'clay' }] }] }, { id: 'neck', name: t2('Neck', 'गर्दन'), at: [110, 110], options: [{ id: 'bare', name: t2('bare', 'ख़ाली'), shapes: [] }, { id: 'beads', name: t2('necklace', 'हार'), shapes: [{ d: 'M92 112q18 24 36 0', line: 'saffron', w: 5 }] }] }], goals: [{ id: 'one', name: t2('square head with a necklace', 'चौकोर सिर और हार'), need: { head: 'square', neck: 'beads' } }] },
    meta: {
      id: 'figurebuild', colour: '#8C1B12', tier: 'mid', name: t2('Shape the figure', 'आकृति गढ़ो'),
      about: t2('Tap parts of a drawn figure to change them and see whether it matches a described figure.', 'बनी हुई आकृति के हिस्से टैप करके बदलो और देखो कि वह बताई गई आकृति से मिलती है या नहीं।'),
      subjects: 'fine art 6–12 (sculpture, figures), history (material culture)',
      config: '{ base: [shapes], parts: [2-5 of {id,name,at:[x,y],options:[2-4 of {id,name,shapes}]}], goals: [1-3 of {id,name,need:{part:option}}] }; shape {d, fill, line, w}',
      targets: ['part:<id>', 'check'], events: ['set:<part>:<option>', 'goal:<id>', 'differs', 'all-goals'],
      notes: 'A figure matches a goal only when every part the goal names shows the named choice.',
    },
  });
})();
