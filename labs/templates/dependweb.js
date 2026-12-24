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
.dependweb { display: flex; flex-direction: column; gap: 10px; padding: 12px; }
.dependweb p { margin: 0; }
.dependweb-ask { font-weight: 700; font-size: 16px; }
.dependweb-list { display: flex; flex-direction: column; gap: 8px; }
.dependweb button { min-height: 56px; text-align: left; border-radius: 12px; border: 2px solid #0F766E; background: #E4F3EA; color: #1C1B1A; padding: 8px 12px; cursor: pointer; font-size: 15px; font-weight: 700; }
.dependweb button small { display: block; font-weight: 500; font-size: 13px; margin-top: 2px; }
.dependweb button[data-state="stopped"] { border-color: #B42318; background: #FBE6E3; border-style: dashed; }
.dependweb button[data-state="off"] { border-color: #1C1B1A; background: #E7E1D6; }
.dependweb button[data-key="reset"] { text-align: center; min-height: 44px; background: #FFFDF9; }
.dependweb-note { padding: 10px 12px; border-radius: 12px; background: #E3EEF9; color: #1C1B1A; font-weight: 600; }
.dependweb-small { font-size: 13px; }
`;

  function mount(root, c, api) {
    const t = (en, hi) => api.t({ en, hi });
    let off = new Set(), last = null;
    const name = (id) => api.t(c.nodes.find((x) => x.id === id).label);
    function draw(focus) {
      const up = working(c.nodes, off);
      const stopped = c.nodes.filter((x) => !up.has(x.id) && !off.has(x.id));
      const msg = !off.size ? t('Everything is working. Switch one box off and watch what stops.', 'सब चल रहा है। कोई एक डिब्बा बंद करो और देखो क्या रुकता है।')
        : (stopped.length ? `${t('Also stopped', 'ये भी रुक गए')}: ${stopped.map((x) => api.t(x.label)).join(', ')}` : t('Only that box stopped. Nothing else depends on it.', 'सिर्फ़ वही डिब्बा रुका। कोई और उस पर निर्भर नहीं है।'));
      root.innerHTML = `<div class="dependweb"><p class="dependweb-ask">${esc(c.say ? api.t(c.say) : t('What stops if one part is missing?', 'एक हिस्सा न रहे तो क्या-क्या रुकेगा?'))}</p>
        <div class="dependweb-list">${c.nodes.map((x) => {
    const state = off.has(x.id) ? 'off' : up.has(x.id) ? 'on' : 'stopped';
    const word = state === 'off' ? t('switched off', 'बंद किया') : state === 'on' ? t('working', 'चल रहा') : t('stopped', 'रुक गया');
    return `<button type="button" data-key="node:${x.id}" data-state="${state}" aria-pressed="${off.has(x.id)}">${esc(api.t(x.label))}: ${esc(word)}<small>${x.needs.length ? `${esc(t('needs', 'इसे चाहिए'))}: ${esc(x.needs.map(name).join(', '))}` : esc(t('needs nothing else in this model', 'इस मॉडल में और कुछ नहीं चाहिए'))}</small></button>`;
  }).join('')}<button type="button" data-key="reset">${esc(t('Start again', 'फिर से शुरू करो'))}</button></div>
        <p class="dependweb-note" aria-live="polite">${esc(msg)}</p>
        <p class="dependweb-small">${esc(t('Rule: a box works only if it is on and everything it needs is working. This is a simple model of the chapter.', 'नियम: डिब्बा तभी चलता है जब वह चालू हो और उसे जो चाहिए वह सब चल रहा हो। यह चैप्टर का सीधा-सादा मॉडल है।'))}</p></div>`;
      if (focus) { const el = root.querySelector(`[data-key="${focus}"]`); if (el) el.focus(); }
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
    root.addEventListener('click', onClick);
    draw();
    return { destroy() { root.removeEventListener('click', onClick); root.innerHTML = ''; } };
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
