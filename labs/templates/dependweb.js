// Template: What depends on what. Boxes of work or supply that need one another. The child switches one off or on and
// sees what stops, worked out by one stated rule: a box works only while it is switched on and every box it needs is
// working. Rings of boxes that need each other keep going until one of them is broken. The model is a simplification
// and the screen says so. Config:
//   { nodes: [{ id, label: {en,hi}, needs: [ids] }] (3–8), goal: id, say?: {en,hi} }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const ID = /^[a-z][a-z0-9]{0,15}$/;
  const isBi = (x) => x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && x.en.trim() && x.hi.trim();

  function validate(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    Object.keys(c).forEach((k) => { if (!['nodes', 'goal', 'say'].includes(k)) e.push('unknown key: ' + k); });
    const n = Array.isArray(c.nodes) ? c.nodes : [];
    if (n.length < 3 || n.length > 8) e.push('nodes: 3 to 8');
    const ids = new Set(n.map((x) => x && x.id));
    if (ids.size !== n.length) e.push('node ids must differ');
    n.forEach((x, i) => {
      if (!x || !ID.test(String(x.id || ''))) e.push(`node ${i + 1}: short lowercase id needed`);
      else if (!isBi(x.label)) e.push(`node ${x.id}: label needs en and hi`);
      else if (!Array.isArray(x.needs) || x.needs.some((d) => !ids.has(d) || d === x.id)) e.push(`node ${x.id}: needs must list other node ids`);
    });
    if (!ids.has(c.goal)) e.push('goal must be a node id');
    if (c.say !== undefined && !isBi(c.say)) e.push('say needs en and hi');
    return e;
  }

  // the rule: start from everything switched on, then keep removing boxes whose needs are not working
  function working(nodes, off) {
    const up = new Set(nodes.filter((x) => !off.has(x.id)).map((x) => x.id));
    for (let changed = true; changed;) {
      changed = false;
      nodes.forEach((x) => { if (up.has(x.id) && !x.needs.every((d) => up.has(d))) { up.delete(x.id); changed = true; } });
    }
    return up;
  }

  function keys(c) {
    const n = (c && c.nodes) || [];
    return { targets: n.map((x) => 'node:' + x.id).concat('reset'), events: n.flatMap((x) => ['off:' + x.id, 'on:' + x.id]).concat('goal:stopped', 'goal:working') };
  }

  const css = `
.dependweb > * { flex: 0 0 auto; }
.dependweb { display: flex; flex-direction: column; gap: 10px; padding: 12px; }
.dependweb p { margin: 0; }
.dependweb-ask { font-weight: 700; font-size: 16px; }
.dependweb svg { width: 100%; max-width: 460px; height: auto; align-self: center; }
.dependweb-node { cursor: pointer; }
.dependweb-name { font-size: 13px; font-weight: 700; line-height: 1.25; text-align: center; color: #1C1B1A; }
.dependweb button { min-height: 44px; border-radius: 12px; border: 2px solid #E7E1D6; background: #FFFDF9; color: #1C1B1A; font-weight: 700; cursor: pointer; }
.dependweb-flow { animation: dependweb-f 1s linear infinite; }
@keyframes dependweb-f { to { stroke-dashoffset: -26; } }
.dependweb-spin { animation: dependweb-s 3s linear infinite; }
@keyframes dependweb-s { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .dependweb-flow, .dependweb-spin { animation: none; } }
.dependweb-note { padding: 10px 12px; border-radius: 12px; background: #E3EEF9; color: #1C1B1A; font-weight: 600; }
.dependweb-small { font-size: 13px; }
`;

  // rows by depth: a box sits one row below the deepest box it needs (rings stop counting when they close)
  function layout(nodes) {
    const depth = (id, seen) => { const x = nodes.find((n) => n.id === id), d = x.needs.filter((k) => !seen.has(k)).map((k) => depth(k, new Set(seen).add(k))); return d.length ? 1 + Math.max(...d) : 0; };
    const rows = [];
    nodes.forEach((x) => { const d = depth(x.id, new Set([x.id])); (rows[d] = rows[d] || []).push(x); });
    const at = {}; let y = 6;
    rows.filter(Boolean).forEach((row) => {
      for (let i = 0; i < row.length; i += 2) {
        const pair = row.slice(i, i + 2);
        pair.forEach((x, k) => { at[x.id] = { x: pair.length === 1 ? 90 : 6 + k * 180, y, w: pair.length === 1 ? 180 : 168, h: 88 }; });
        y += 110;
      }
    });
    return { at, h: y - 18 };
  }
  const gear = (cx, cy, on, col) => `<g transform="translate(${cx} ${cy})"><g class="${on ? 'dependweb-spin' : ''}"><circle r="9" fill="none" stroke="${col}" stroke-width="5" stroke-dasharray="4 3"/><circle r="6" fill="${col}"/></g></g>`;

  function mount(root, c, api) {
    const t = (en, hi) => api.t({ en, hi });
    let off = new Set(), last = null;
    const { at, h } = layout(c.nodes);
    function svg(up) {
      const lines = c.nodes.flatMap((x) => x.needs.map((d) => {
        const a = at[d], b = at[x.id], ax = a.x + a.w / 2, bx = b.x + b.w / 2, down = b.y > a.y, side = b.y === a.y;
        const x1 = side ? (bx > ax ? a.x + a.w : a.x) : ax, y1 = side ? a.y + 52 : down ? a.y + a.h : a.y;
        const x2 = side ? (bx > ax ? b.x : b.x + b.w) : bx + (down ? 0 : 40), y2 = side ? b.y + 52 : down ? b.y : b.y + b.h;
        const flows = up.has(d) && up.has(x.id), col = flows ? '#0F766E' : '#B42318', ang = Math.atan2(y2 - y1, x2 - x1), head = (s2) => `${x2 - 9 * Math.cos(ang + s2)} ${y2 - 9 * Math.sin(ang + s2)}`;
        return `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${col}" stroke-width="3" fill="none" class="${flows ? 'dependweb-flow' : ''}" stroke-dasharray="${flows ? '7 6' : '2 5'}"/><path d="M${head(0.5)}L${x2} ${y2}L${head(-0.5)}" stroke="${col}" stroke-width="3" fill="none"/>`;
      })).join('');
      const boxes = c.nodes.map((x) => {
        const b = at[x.id], state = off.has(x.id) ? 'off' : up.has(x.id) ? 'on' : 'stopped';
        const fill = state === 'on' ? '#E4F3EA' : state === 'off' ? '#E7E1D6' : '#FBE6E3', col = state === 'on' ? '#0F766E' : state === 'off' ? '#1C1B1A' : '#B42318';
        const word = state === 'off' ? t('switched off', 'बंद किया') : state === 'on' ? t('working', 'चल रहा') : t('stopped', 'रुक गया');
        return `<g data-key="node:${x.id}" data-state="${state}" role="button" tabindex="0" aria-pressed="${off.has(x.id)}" aria-label="${esc(api.t(x.label) + ': ' + word)}" class="dependweb-node">
          <path d="M${b.x} ${b.y + 22}l${b.w / 2} -20l${b.w / 2} 20v${b.h - 22}h-${b.w}z" fill="${fill}" stroke="${col}" stroke-width="2.5" stroke-dasharray="${state === 'stopped' ? '6 4' : 'none'}"/>
          ${gear(b.x + 22, b.y + b.h - 18, state === 'on', col)}
          <text x="${b.x + b.w / 2 + 16}" y="${b.y + b.h - 13}" text-anchor="middle" font-size="12" fill="${col}" font-weight="800">${esc(word)}</text>
          <foreignObject x="${b.x + 6}" y="${b.y + 21}" width="${b.w - 12}" height="46"><div xmlns="http://www.w3.org/1999/xhtml" class="dependweb-name">${esc(api.t(x.label))}</div></foreignObject></g>`;
      }).join('');
      return `<svg viewBox="0 0 360 ${h}">${lines}${boxes}</svg>`;
    }
    function draw(focus) {
      const up = working(c.nodes, off);
      const stopped = c.nodes.filter((x) => !up.has(x.id) && !off.has(x.id));
      const msg = !off.size ? t('All working. Tap one workshop to close it.', 'सब चल रहा है। एक जगह दबाकर बंद करो।')
        : (stopped.length ? `${t('Also stopped', 'ये भी रुक गए')}: ${stopped.map((x) => api.t(x.label)).join(', ')}` : t('Only that one stopped.', 'सिर्फ़ वही रुका।'));
      root.innerHTML = `<div class="dependweb"><p class="dependweb-ask">${esc(c.say ? api.t(c.say) : t('What stops if one part is missing?', 'एक हिस्सा न रहे तो क्या-क्या रुकेगा?'))}</p>
        ${svg(up)}<p class="dependweb-note" aria-live="polite">${esc(msg)}</p>
        <button type="button" data-key="reset">${esc(t('Start again', 'फिर से शुरू करो'))}</button>
        <p class="dependweb-small">${esc(t('Arrows show what is needed. A part works only if it is on and everything it needs is working. A simple model.', 'तीर बताते हैं किसे क्या चाहिए। हिस्सा तभी चलता है जब चालू हो और उसकी हर ज़रूरत चल रही हो। सीधा-सादा मॉडल।'))}</p></div>`;
      if (focus) { const el = root.querySelector(`[data-key="${focus}"]`); if (el && el.focus) el.focus(); }
    }
    function onClick(ev) {
      const b = ev.target.closest('[data-key]');
      if (!b || !root.contains(b)) return;
      const k = b.getAttribute('data-key');
      if (!api.allowed(k)) { api.nudge(k); return; }
      if (k === 'reset') { off = new Set(); last = null; draw(k); return; }
      const id = k.slice(5), was = off.has(id);
      if (was) off.delete(id); else off.add(id);
      draw(k);
      api.record(`switched ${was ? 'on' : 'off'} ${id} and watched what depends on it`);
      api.emit((was ? 'on:' : 'off:') + id);
      const goal = working(c.nodes, off).has(c.goal);
      if (goal !== last) { api.emit(goal ? 'goal:working' : 'goal:stopped'); last = goal; }
    }
    const onKey = (ev) => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.closest('g[data-key]')) { ev.preventDefault(); onClick(ev); } };
    root.addEventListener('click', onClick);
    root.addEventListener('keydown', onKey);
    draw();
    return { destroy() { root.removeEventListener('click', onClick); root.removeEventListener('keydown', onKey); root.innerHTML = ''; } };
  }

  const demo = { goal: 'bread', nodes: [
    { id: 'wheat', label: t2('Wheat from the field', 'खेत से गेहूँ'), needs: [] },
    { id: 'mill', label: t2('Miller', 'चक्की वाला'), needs: ['wheat'] },
    { id: 'bread', label: t2('Baker', 'बेकर'), needs: ['mill'] }] };

  NCA_T.register({
    id: 'dependweb', css, validate, keys, mount, demo,
    meta: {
      id: 'dependweb', colour: '#0F766E', tier: 'medium', name: t2('What depends on what', 'कौन किस पर निर्भर'),
      about: t2('Switch off one part of a system and see what else stops.', 'किसी व्यवस्था का एक हिस्सा बंद करो और देखो और क्या रुकता है।'),
      subjects: 'history, economics, geography, civics',
      config: '{ nodes: [{ id, label: {en,hi}, needs: [ids] }] (3–8), goal: id, say?: {en,hi} }',
      targets: ['node:<id>', 'reset'], events: ['off:<id>', 'on:<id>', 'goal:stopped', 'goal:working'],
      notes: 'A box works only while it is on and all its needs work.',
    },
  });
})();
