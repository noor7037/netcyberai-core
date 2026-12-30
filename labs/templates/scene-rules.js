// Template: A scene that follows rules. A drawn scene (people, homes, doors, links, rings, labels) with switches drawn
// inside it. Tapping a switch changes the drawing; stated readouts, worked out from which switches are on, say what the
// scene now shows. Config:
//   { case: {en,hi}, note: {en,hi} (say what kind of model this is), rule: {en,hi}, h: height of the drawing (120-340),
//     switches: [{ id, label: {en,hi}, group? }] (2-6; switches sharing a group are a pick-one),  start?: [ids],
//     layers: [{ kind: person|house|door|link|ring|label|box, x, y, x2?, y2?, r?, w?, h?, c?: colour name, text?: {en,hi},
//                when?: [ids], unless?: [ids], to?: {x,y}, toWhen?: [ids] }] (1-60),
//     readouts: [{ id, when?: [ids], unless?: [ids], say: {en,hi} }] (2-10; the first that matches is shown),
//     missions?: [{ id, ask: {en,hi}, reach: readoutId, after: {en,hi} }] (0-3) }
// Targets: switch:<id>, reset. Events: switched:<id>, shown:<readout>, solved:<mission>, done, reset.
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,23}$/;
  const isT = (x) => !!x && typeof x === 'object' && typeof x.en === 'string' && !!x.en.trim() && typeof x.hi === 'string' && !!x.hi.trim();
  const C = { saffron: '#E8702A', deep: '#C2410C', teal: '#0F766E', plum: '#6D28D9', blush: '#B42318', sky: '#0369A1', ink: '#1C1B1A' };
  const TINT = { saffron: '#FBF1D3', deep: '#FBF1D3', teal: '#E4F3EA', plum: '#EFE9FB', blush: '#FBE6E3', sky: '#E3EEF9', ink: '#FFFDF9' };
  const KINDS = ['person', 'house', 'door', 'link', 'ring', 'label', 'box'];
  const match = (x, on) => (x.when || []).every((i) => on.has(i)) && !(x.unless || []).some((i) => on.has(i));
  const readout = (c, on) => c.readouts.find((r) => match(r, on));
  // every setting a child can reach: at most one switch of a group is on
  function settings(c) {
    const out = [];
    for (let b = 0; b < (1 << c.switches.length); b++) {
      const on = c.switches.filter((_, k) => b & (1 << k));
      const g = on.map((s) => s.group).filter(Boolean);
      if (new Set(g).size === g.length) out.push(new Set(on.map((s) => s.id)));
    }
    return out;
  }
  const W = { on: { en: 'ON', hi: 'चालू' }, off: { en: 'OFF', hi: 'बंद' }, task: { en: 'Task', hi: 'काम' }, all: { en: 'All tasks done. Keep trying settings.', hi: 'सारे काम हो गए। और सेटिंग आज़माओ।' }, again: { en: 'Start again', hi: 'फिर से' } };
  // break a label into lines of at most n characters, never inside a word
  const wrap = (s, n) => s.split(' ').reduce((a, w) => { const last = a[a.length - 1]; if (last !== undefined && (last + ' ' + w).length <= n) a[a.length - 1] = last + ' ' + w; else a.push(w); return a; }, []);
  const lines = (x, y, s, n, size, attrs) => '<text font-size="' + size + '" text-anchor="middle" ' + attrs + '>' + wrap(s, n).map((l, i) => '<tspan x="' + x + '" y="' + (y + i * (size + 4)) + '">' + esc(l) + '</tspan>').join('') + '</text>';
  function draw(l, at, T) {
    const col = C[l.c] || C.ink, tint = TINT[l.c] || TINT.ink, x = at.x, y = at.y;
    if (l.kind === 'person') return '<g transform="translate(' + x + ' ' + y + ')" fill="' + col + '"><circle cx="0" cy="-30" r="8"/><path d="M-10 0l2-18q8-7 16 0l2 18h-6l-2 12h-4l-2-12z"/></g>' + (l.text ? lines(x, y + 28, T(l.text), 16, 12, 'fill="#1C1B1A" font-weight="600"') : '');
    if (l.kind === 'house') return '<path d="M' + (x - 24) + ' ' + y + 'L' + x + ' ' + (y - 20) + 'L' + (x + 24) + ' ' + y + 'z" fill="' + col + '"/><rect x="' + (x - 20) + '" y="' + y + '" width="40" height="30" fill="' + tint + '" stroke="' + col + '" stroke-width="2"/><rect x="' + (x - 6) + '" y="' + (y + 12) + '" width="12" height="18" fill="' + col + '"/>' + (l.text ? lines(x, y + 46, T(l.text), 16, 12, 'fill="#1C1B1A" font-weight="600"') : '');
    if (l.kind === 'door') return '<rect x="' + (x - 17) + '" y="' + y + '" width="34" height="48" rx="2" fill="' + tint + '" stroke="' + col + '" stroke-width="3"/><path d="M' + (x - 15) + ' ' + (y + 2) + 'l14 6v34l-14 4z" fill="' + col + '"/>' + (l.text ? lines(x, y + 64, T(l.text), 14, 12, 'fill="#1C1B1A" font-weight="600"') : '');
    if (l.kind === 'link') return '<path class="sr-link" d="M' + x + ' ' + y + 'L' + l.x2 + ' ' + l.y2 + '" stroke="' + col + '" stroke-width="3" fill="none"/>';
    if (l.kind === 'ring') return '<ellipse class="sr-ring" cx="' + x + '" cy="' + y + '" rx="' + (l.r || 60) + '" ry="' + (l.h || l.r || 60) + '" fill="none" stroke="' + col + '" stroke-width="4" stroke-dasharray="10 6"/>';
    if (l.kind === 'box') return '<rect x="' + x + '" y="' + y + '" width="' + l.w + '" height="' + l.h + '" rx="' + Math.min(10, l.w / 7, l.h / 7) + '" fill="' + tint + '" stroke="' + col + '" stroke-width="2"/>';
    return lines(x, y, T(l.text), l.w || 40, 13, 'fill="' + col + '" font-weight="800"');
  }

  NCA_T.register({
    id: 'scene-rules',
    meta: {
      colour: '#6D28D9', tier: 'medium',
      name: { en: 'Change the scene', hi: 'दृश्य बदलो' },
      about: { en: 'Tap the switches and watch a drawn scene change by a stated rule.', hi: 'स्विच दबाओ और बताए गए नियम से चित्र को बदलते देखो।' },
      subjects: 'sociology and social science 8–12: groups, roles, status, institutions, social control, culture',
      config: '{ case, note, rule, h, switches: [{ id, label, group? }], start?, layers: [{ kind, x, y, when?, unless?, to?, toWhen?, c?, text? }], readouts: [{ id, when?, unless?, say }], missions?: [{ id, ask, reach, after }] }',
      targets: ['switch:<id>', 'reset'],
      events: ['switched:<id>', 'shown:<readout>', 'solved:<mission>', 'done', 'reset'],
      notes: 'validate() rejects a setting with no readout, a readout that can never show and a mission that cannot be reached.',
    },
    css: `
.sr-wrap { display: flex; flex-direction: column; gap: 8px; padding: 8px; color: #1C1B1A; background: #FFFDF9; border-radius: 14px; }
.sr-wrap > * { flex: 0 0 auto; }
.sr-case { border: 2px solid #E8702A; background: #FBF1D3; border-radius: 12px; padding: 8px 10px; font-weight: 700; line-height: 1.4; }
.sr-small { font-size: .86em; color: #4B5563; line-height: 1.4; }
.sr-task { border: 2px dashed #6D28D9; background: #EFE9FB; border-radius: 12px; padding: 8px 10px; line-height: 1.4; }
.sr-wrap svg { display: block; width: 100%; height: auto; max-width: 520px; align-self: center; }
.sr-sw { cursor: pointer; }
.sr-sw:focus-visible rect { stroke: #E8702A; stroke-width: 4; }
.sr-say { border: 2px solid #0F766E; background: #E4F3EA; border-radius: 12px; padding: 8px 10px; font-weight: 700; line-height: 1.4; min-height: 2.8em; }
.sr-btn { min-height: 46px; border-radius: 12px; border: 2px solid #0369A1; background: #FFFDF9; color: #1C1B1A; font: inherit; font-weight: 700; cursor: pointer; }
.sr-l { transition: transform .7s ease; }
.sr-new { animation: sr-in .6s ease-out; }
.sr-link { stroke-dasharray: 8 5; animation: sr-flow 1.4s linear infinite; }
.sr-ring { animation: sr-flow 3s linear infinite; }
@keyframes sr-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes sr-flow { to { stroke-dashoffset: -32; } }
@media (prefers-reduced-motion: reduce) { .sr-l { transition: none; } .sr-new, .sr-link, .sr-ring { animation: none; } }
`,
    validate(c) {
      const e = [];
      if (!c || typeof c !== 'object') return ['config must be an object'];
      Object.keys(c).forEach((k) => { if (!['case', 'note', 'rule', 'h', 'switches', 'start', 'layers', 'readouts', 'missions'].includes(k)) e.push('unknown key: ' + k); });
      if (!isT(c.case) || !isT(c.note) || !isT(c.rule)) e.push('case, note and rule need en and hi');
      if (!(c.h >= 120 && c.h <= 340)) e.push('h: 120 to 340');
      if (!Array.isArray(c.switches) || c.switches.length < 2 || c.switches.length > 6) return e.concat('switches: 2 to 6');
      const ids = new Set();
      c.switches.forEach((s, i) => { if (!s || !ID.test(s.id || '') || ids.has(s.id) || !isT(s.label)) e.push('switch ' + (i + 1) + ': needs a unique id and a label'); else ids.add(s.id); });
      const known = (a) => (a || []).every((x) => ids.has(x));
      if (!known(c.start)) e.push('start: unknown switch');
      if (!Array.isArray(c.layers) || !c.layers.length || c.layers.length > 60) return e.concat('layers: 1 to 60');
      c.layers.forEach((l, i) => {
        const n = 'layer ' + (i + 1) + ': ';
        if (!l || !KINDS.includes(l.kind) || !Number.isFinite(l.x) || !Number.isFinite(l.y)) { e.push(n + 'needs a kind, x and y'); return; }
        if (l.x < 0 || l.x > 360 || l.y < 0 || l.y > c.h) e.push(n + 'is outside the drawing');
        if (l.kind === 'link' && !(Number.isFinite(l.x2) && Number.isFinite(l.y2))) e.push(n + 'a link needs x2 and y2');
        if (l.kind === 'box' && !(l.w > 0 && l.h > 0)) e.push(n + 'a box needs w and h');
        if ((l.kind === 'label' || l.text) && !isT(l.text)) e.push(n + 'text needs en and hi');
        if (l.to && !(Number.isFinite(l.to.x) && Number.isFinite(l.to.y) && (l.toWhen || []).length)) e.push(n + 'to needs x, y and toWhen');
        if (!known(l.when) || !known(l.unless) || !known(l.toWhen)) e.push(n + 'unknown switch');
      });
      if (!Array.isArray(c.readouts) || c.readouts.length < 2 || c.readouts.length > 10) return e.concat('readouts: 2 to 10');
      const rs = new Set();
      c.readouts.forEach((r, i) => { if (!r || !ID.test(r.id || '') || rs.has(r.id) || !isT(r.say) || !known(r.when) || !known(r.unless)) e.push('readout ' + (i + 1) + ': needs a unique id, say and known switches'); else rs.add(r.id); });
      if (e.length) return e;
      const all = settings(c), seen = new Set();
      all.forEach((on) => { const r = readout(c, on); if (!r) e.push('no readout for the setting [' + [...on].join(', ') + ']'); else seen.add(r.id); });
      c.readouts.forEach((r) => { if (!seen.has(r.id)) e.push('readout ' + r.id + ' can never show'); });
      (c.missions || []).forEach((m) => { if (!m || !ID.test(m.id || '') || !isT(m.ask) || !isT(m.after) || !seen.has(m.reach)) e.push('mission: needs id, ask, after and a readout that can show'); });
      if (!e.length && (c.missions || [])[0] && readout(c, new Set(c.start || [])).id === c.missions[0].reach) e.push('the first mission is already met at the start');
      return e;
    },
    keys(c) {
      const s = ((c || {}).switches || []).map((x) => x.id), r = ((c || {}).readouts || []).map((x) => x.id), m = ((c || {}).missions || []).map((x) => x.id);
      return { targets: ['reset', ...s.map((i) => 'switch:' + i)], events: ['done', 'reset', ...s.map((i) => 'switched:' + i), ...r.map((i) => 'shown:' + i), ...m.map((i) => 'solved:' + i)] };
    },
    demo: {
      case: { en: 'Six people wait at a bus stop', hi: 'बस स्टॉप पर छह लोग इंतज़ार में हैं' },
      note: { en: 'A simple model for thinking.', hi: 'सोचने के लिए आसान मॉडल।' },
      rule: { en: 'Meeting again and again with a sense of "we" makes a group.', hi: 'बार-बार मिलना और "हम" की भावना मिलकर समूह बनाते हैं।' },
      h: 200,
      switches: [{ id: 'meet', label: { en: 'Meet every week', hi: 'हर हफ़्ते मिलें' } }, { id: 'we', label: { en: 'A sense of "we"', hi: '"हम" की भावना' } }],
      layers: [
        { kind: 'person', x: 70, y: 90, c: 'sky' }, { kind: 'person', x: 180, y: 70, c: 'deep' }, { kind: 'person', x: 290, y: 90, c: 'teal' },
        { kind: 'link', x: 90, y: 70, x2: 160, y2: 55, c: 'ink', when: ['meet'] }, { kind: 'link', x: 200, y: 55, x2: 270, y2: 70, c: 'ink', when: ['meet'] },
        { kind: 'ring', x: 180, y: 80, r: 160, h: 70, c: 'plum', when: ['meet', 'we'] },
      ],
      readouts: [{ id: 'group', when: ['meet', 'we'], say: { en: 'A social group.', hi: 'एक सामाजिक समूह।' } }, { id: 'quasi', say: { en: 'Not yet a group.', hi: 'अभी समूह नहीं।' } }],
      missions: [{ id: 'm1', ask: { en: 'Make them a group.', hi: 'इन्हें समूह बनाओ।' }, reach: 'group', after: { en: 'Both were needed.', hi: 'दोनों चाहिए थे।' } }],
    },
    mount(root, c, api) {
      let on, task, said, shown;
      const T = (o) => api.t(o);
      const H = () => c.h + 8 + Math.ceil(c.switches.length / 2) * 62;
      const reset = () => { on = new Set(c.start || []); task = 0; said = null; shown = new Set(); };
      function scene(fresh) {
        const items = c.layers.map((l, i) => {
          if (!match(l, on)) return '';
          const moved = l.to && l.toWhen.every((x) => on.has(x));
          shown.add(i);
          const d = draw(l, l, T);
          return '<g class="sr-l' + (fresh && !fresh.has(i) ? ' sr-new' : '') + '" data-i="' + i + '" style="transform:translate(' + (moved ? l.to.x - l.x : 0) + 'px,' + (moved ? l.to.y - l.y : 0) + 'px)">' + d + '</g>';
        }).join('');
        const sw = c.switches.map((s, i) => {
          const x = i % 2 ? 184 : 4, y = c.h + 8 + Math.floor(i / 2) * 62, is = on.has(s.id);
          const text = wrap(T(s.label), 21);
          return '<g class="sr-sw" data-key="switch:' + s.id + '" role="button" tabindex="0" aria-pressed="' + is + '" aria-label="' + esc(T(s.label) + ': ' + T(is ? W.on : W.off)) + '">'
            + '<rect x="' + x + '" y="' + y + '" width="172" height="56" rx="12" fill="' + (is ? '#0369A1' : '#FFFDF9') + '" stroke="#0369A1" stroke-width="2"/>'
            + '<circle cx="' + (x + 18) + '" cy="' + (y + 28) + '" r="8" fill="' + (is ? '#FFFDF9' : '#FFFDF9') + '" stroke="' + (is ? '#FFFDF9' : '#0369A1') + '" stroke-width="2"/>' + (is ? '<circle cx="' + (x + 18) + '" cy="' + (y + 28) + '" r="4" fill="#0369A1"/>' : '')
            + lines(x + 100, y + 33 - (text.length - 1) * 8, T(s.label), 21, 12, 'fill="' + (is ? '#FFFDF9' : '#1C1B1A') + '" font-weight="700"') + '</g>';
        }).join('');
        return '<svg viewBox="0 0 360 ' + H() + '">' + items + sw + '</svg>';
      }
      function render(before) {
        const ms = c.missions || [], r = readout(c, on);
        const box = !ms.length ? '' : '<div class="sr-task">' + (task < ms.length ? '<b>' + esc(T(W.task)) + ' ' + (task + 1) + '/' + ms.length + ':</b> ' + esc(T(ms[task].ask)) : esc(T(W.all))) + '</div>';
        root.innerHTML = '<div class="sr-wrap"><div class="sr-case">' + esc(T(c.case)) + '</div><div class="sr-small">' + esc(T(c.note)) + ' ' + esc(T(c.rule)) + '</div>' + box
          + scene(before) + '<div class="sr-say" aria-live="polite">' + esc(T(r.say)) + (said ? ' ' + esc(T(said)) : '') + '</div>'
          + '<button type="button" class="sr-btn" data-key="reset">' + esc(T(W.again)) + '</button></div>';
      }
      function act(k) {
        if (!api.allowed(k)) { api.nudge(k); return; }
        if (k === 'reset') { reset(); render(); api.emit('reset'); return; }
        const id = k.slice(7), s = c.switches.find((x) => x.id === id);
        const before = new Set(c.layers.map((l, i) => (match(l, on) ? i : -1)));
        if (on.has(id)) on.delete(id);
        else { if (s.group) c.switches.filter((x) => x.group === s.group).forEach((x) => on.delete(x.id)); on.add(id); }
        const r = readout(c, on), m = (c.missions || [])[task], solved = m && m.reach === r.id;
        said = solved ? m.after : null;
        if (solved) task++;
        render(before);
        api.emit('switched:' + id);
        api.emit('shown:' + r.id);
        api.record(T({ en: 'Switched ', hi: 'बदला: ' }) + T(s.label));
        if (solved) { api.emit('solved:' + m.id); if (task === c.missions.length) { api.celebrate(); api.emit('done'); } }
      }
      const onClick = (ev) => { const b = ev.target.closest('[data-key]'); if (b) act(b.getAttribute('data-key')); };
      const onKey = (ev) => { const b = ev.target.closest('.sr-sw'); if (b && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); act(b.getAttribute('data-key')); } };
      root.addEventListener('click', onClick); root.addEventListener('keydown', onKey);
      reset(); render();
      return { destroy() { root.removeEventListener('click', onClick); root.removeEventListener('keydown', onKey); } };
    },
  });
})();
