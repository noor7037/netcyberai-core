// Template: Open the doors. A few conditions can be switched on or off; a few doors (things that become possible, or that
// happen) each need some of those conditions. One stated rule: a door is open only when every condition it needs is on.
// The child switches conditions, sees which doors open and why the others stay shut, and works through missions that are
// judged from the same rule. Config:
//   { case: {en,hi}, note: {en,hi} (say what kind of model this is),
//     conditions: [{ id, label: {en,hi} }] (2-6), start?: [condition ids that begin on],
//     doors: [{ id, label: {en,hi}, needs: [condition ids] (1-4), why: {en,hi} }] (2-6),
//     missions?: [{ id, ask: {en,hi}, open?: [door ids], shut?: [door ids], without?: [condition ids], after: {en,hi} }] (0-3) }
// Targets: cond:<id>, reset. Events: switched:<condition id>, opened:<door id>, closed:<door id>, solved:<mission id>, done, reset.
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,23}$/;
  const isT = (x) => !!x && typeof x === 'object' && typeof x.en === 'string' && !!x.en.trim() && typeof x.hi === 'string' && !!x.hi.trim();
  const W = {
    rule: { en: 'Rule: a door opens only when everything it needs is on.', hi: 'नियम: दरवाज़ा तभी खुलता है जब उसकी हर ज़रूरत चालू हो।' },
    on: { en: 'ON', hi: 'चालू' }, off: { en: 'OFF', hi: 'बंद' },
    open: { en: 'Open', hi: 'खुला' }, shut: { en: 'Shut. Missing:', hi: 'बंद। कमी:' },
    mission: { en: 'Task', hi: 'काम' },
    all: { en: 'All tasks done. Try your own settings.', hi: 'सारे काम हो गए। अब अपनी सेटिंग आज़माओ।' },
    again: { en: 'Start again', hi: 'फिर से' },
  };
  const openSet = (c, on) => c.doors.filter((d) => d.needs.every((n) => on.has(n))).map((d) => d.id);
  const meets = (c, m, on) => {
    const o = new Set(openSet(c, on));
    return (m.open || []).every((d) => o.has(d)) && (m.shut || []).every((d) => !o.has(d)) && (m.without || []).every((x) => !on.has(x));
  };
  const DOOR = (open) => '<svg viewBox="0 0 40 48" width="34" height="42" aria-hidden="true"><rect x="4" y="3" width="32" height="42" rx="3" fill="' + (open ? '#E4F3EA' : '#FBE6E3') + '" stroke="' + (open ? '#0F766E' : '#B42318') + '" stroke-width="3"/>'
    + (open ? '<path class="od-leaf" d="M6 5l18 6v32L6 43z" fill="#0F766E"/><circle cx="19" cy="27" r="2" fill="#FFFDF9"/>' : '<rect x="8" y="7" width="24" height="36" rx="2" fill="#B42318"/><circle cx="27" cy="26" r="2.4" fill="#FFFDF9"/>') + '</svg>';

  NCA_T.register({
    id: 'open-doors',
    meta: {
      colour: '#0F766E', tier: 'medium',
      name: { en: 'Open the doors', hi: 'दरवाज़े खोलो' },
      about: { en: 'Switch conditions on and off and see which doors open. A door opens only when every condition it needs is on.', hi: 'हालात चालू-बंद करो और देखो कौन से दरवाज़े खुलते हैं। दरवाज़ा तभी खुलता है जब उसकी हर ज़रूरत चालू हो।' },
      subjects: 'sociology, social science, science 8–12: any outcome that depends on several conditions together',
      config: '{ case, note, conditions: [{ id, label }] (2-6), start?: [id], doors: [{ id, label, needs: [id], why }] (2-6), missions?: [{ id, ask, open?, shut?, without?, after }] (0-3) }',
      targets: ['cond:<id>', 'reset'],
      events: ['switched:<id>', 'opened:<id>', 'closed:<id>', 'solved:<id>', 'done', 'reset'],
      notes: 'Door states and missions are computed from the needs lists; validate() rejects a mission that cannot be met.',
    },
    css: `
.od-wrap { display: flex; flex-direction: column; gap: 8px; padding: 8px; color: #1C1B1A; background: #FFFDF9; border-radius: 14px; }
.od-wrap > * { flex: 0 0 auto; }
.od-case { border: 2px solid #E8702A; background: #FBF1D3; border-radius: 12px; padding: 8px 10px; font-weight: 700; }
.od-small { font-size: .86em; color: #4B5563; line-height: 1.4; }
.od-conds { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.od-cond { min-height: 48px; border-radius: 12px; border: 2px solid #0369A1; background: #FFFDF9; color: #1C1B1A; font: inherit; font-weight: 700; cursor: pointer; padding: 6px 8px; line-height: 1.3; }
.od-cond[aria-pressed="true"] { background: #0369A1; color: #FFFDF9; }
.od-cond small { display: block; font-weight: 600; }
.od-door { display: flex; gap: 10px; align-items: center; border: 2px solid #E7E1D6; border-radius: 12px; padding: 6px 8px; line-height: 1.35; }
.od-door svg { flex: none; }
.od-task { border: 2px dashed #6D28D9; background: #EFE9FB; border-radius: 12px; padding: 8px 10px; line-height: 1.4; }
.od-say { min-height: 1.4em; line-height: 1.4; }
.od-new .od-leaf { animation: od-swing .6s ease-out 1; transform-origin: 6px 24px; }
@keyframes od-swing { from { transform: scaleX(1.8); } to { transform: scaleX(1); } }
@media (prefers-reduced-motion: reduce) { .od-new .od-leaf { animation: none; } }
`,
    validate(c) {
      const e = [];
      if (!c || typeof c !== 'object') return ['config must be an object'];
      Object.keys(c).forEach((k) => { if (!['case', 'note', 'conditions', 'start', 'doors', 'missions'].includes(k)) e.push('unknown key: ' + k); });
      if (!isT(c.case) || !isT(c.note)) e.push('case and note need en and hi');
      if (!Array.isArray(c.conditions) || c.conditions.length < 2 || c.conditions.length > 6) return e.concat('conditions: 2 to 6');
      const cs = new Set();
      c.conditions.forEach((x, i) => { if (!x || !ID.test(x.id || '') || cs.has(x.id) || !isT(x.label)) e.push('condition ' + (i + 1) + ': needs a unique id and a label'); else cs.add(x.id); });
      if (c.start && !c.start.every((x) => cs.has(x))) e.push('start: names an unknown condition');
      if (!Array.isArray(c.doors) || c.doors.length < 2 || c.doors.length > 6) return e.concat('doors: 2 to 6');
      const ds = new Set();
      c.doors.forEach((d, i) => {
        if (!d || !ID.test(d.id || '') || ds.has(d.id) || !isT(d.label) || !isT(d.why)) e.push('door ' + (i + 1) + ': needs a unique id, label and why'); else ds.add(d.id);
        if (!d || !Array.isArray(d.needs) || !d.needs.length || d.needs.length > 4 || !d.needs.every((x) => cs.has(x))) e.push('door ' + (i + 1) + ': needs 1 to 4 known conditions');
      });
      if (e.length) return e;
      (c.missions || []).forEach((m, i) => {
        if (!m || !ID.test(m.id || '') || !isT(m.ask) || !isT(m.after)) { e.push('mission ' + (i + 1) + ': needs id, ask and after'); return; }
        if (!(m.open || []).concat(m.shut || []).every((x) => ds.has(x)) || !(m.without || []).every((x) => cs.has(x))) { e.push('mission ' + m.id + ': names an unknown door or condition'); return; }
        const ids = c.conditions.map((x) => x.id);
        let can = false;
        for (let bits = 0; bits < (1 << ids.length) && !can; bits++) can = meets(c, m, new Set(ids.filter((_, k) => bits & (1 << k))));
        if (!can) e.push('mission ' + m.id + ': no setting can meet it');
      });
      if ((c.missions || [])[0] && meets(c, c.missions[0], new Set(c.start || []))) e.push('the first mission is already met at the start');
      return e;
    },
    keys(c) {
      const cs = ((c || {}).conditions || []).map((x) => x.id), ds = ((c || {}).doors || []).map((x) => x.id), ms = ((c || {}).missions || []).map((x) => x.id);
      return { targets: ['reset', ...cs.map((i) => 'cond:' + i)], events: ['done', 'reset', ...cs.map((i) => 'switched:' + i), ...ds.map((i) => 'opened:' + i), ...ds.map((i) => 'closed:' + i), ...ms.map((i) => 'solved:' + i)] };
    },
    demo: {
      case: { en: 'A school wants to start an evening class', hi: 'एक स्कूल शाम की क्लास शुरू करना चाहता है' },
      note: { en: 'A simple model for thinking, not data.', hi: 'सोचने के लिए एक आसान मॉडल, आँकड़े नहीं।' },
      conditions: [{ id: 'room', label: { en: 'A free room', hi: 'ख़ाली कमरा' } }, { id: 'teacher', label: { en: 'A teacher', hi: 'शिक्षक' } }, { id: 'bus', label: { en: 'A late bus', hi: 'देर वाली बस' } }],
      doors: [
        { id: 'town', label: { en: 'Town students can attend', hi: 'कस्बे के विद्यार्थी आ सकते हैं' }, needs: ['room', 'teacher'], why: { en: 'A class needs a room and a teacher.', hi: 'क्लास को कमरा और शिक्षक चाहिए।' } },
        { id: 'village', label: { en: 'Village students can attend', hi: 'गाँव के विद्यार्थी आ सकते हैं' }, needs: ['room', 'teacher', 'bus'], why: { en: 'They also need a way home.', hi: 'उन्हें घर लौटने का साधन भी चाहिए।' } },
      ],
      missions: [{ id: 'm1', ask: { en: 'Let village students attend.', hi: 'गाँव के विद्यार्थियों को आने दो।' }, open: ['village'], after: { en: 'All three were needed.', hi: 'तीनों चाहिए थे।' } }],
    },
    mount(root, c, api) {
      let on, was, task, said;
      const T = (o) => esc(api.t(o));
      const start = () => { on = new Set(c.start || []); was = new Set(openSet(c, on)); task = 0; said = null; };
      const label = (list, id) => api.t((list.find((x) => x.id === id) || {}).label);
      function render(fresh) {
        const open = new Set(openSet(c, on));
        const conds = c.conditions.map((x) => '<button type="button" class="od-cond" data-key="cond:' + x.id + '" aria-pressed="' + on.has(x.id) + '">' + T(x.label) + '<small>' + T(on.has(x.id) ? W.on : W.off) + '</small></button>').join('');
        const doors = c.doors.map((d) => {
          const o = open.has(d.id);
          return '<div class="od-door' + (fresh && fresh.includes(d.id) ? ' od-new' : '') + '">' + DOOR(o) + '<div><b>' + T(d.label) + '</b><div class="od-small">'
            + (o ? T(W.open) + '. ' + T(d.why) : T(W.shut) + ' ' + esc(d.needs.filter((n) => !on.has(n)).map((n) => label(c.conditions, n)).join(', '))) + '</div></div></div>';
        }).join('');
        const ms = c.missions || [];
        const box = !ms.length ? '' : '<div class="od-task">' + (task < ms.length ? '<b>' + T(W.mission) + ' ' + (task + 1) + '/' + ms.length + ':</b> ' + T(ms[task].ask) : T(W.all)) + '</div>';
        root.innerHTML = '<div class="od-wrap"><div class="od-case">' + T(c.case) + '</div><div class="od-small">' + T(c.note) + ' ' + T(W.rule) + '</div>'
          + box + '<div class="od-conds">' + conds + '</div><div aria-live="polite">' + doors + '</div><div class="od-say" aria-live="polite">' + (said ? T(said) : '') + '</div>'
          + '<button type="button" class="od-cond" data-key="reset">' + T(W.again) + '</button></div>';
      }
      function onClick(ev) {
        const b = ev.target.closest('[data-key]');
        if (!b) return;
        const k = b.dataset.key;
        if (!api.allowed(k)) { api.nudge(k); return; }
        if (k === 'reset') { start(); render(); api.emit('reset'); return; }
        const id = k.slice(5);
        if (on.has(id)) on.delete(id); else on.add(id);
        const now = new Set(openSet(c, on));
        const opened = [...now].filter((d) => !was.has(d)), closed = [...was].filter((d) => !now.has(d));
        was = now;
        const m = (c.missions || [])[task];
        const solved = m && meets(c, m, on);
        said = solved ? m.after : null;
        if (solved) task++;
        render(opened);
        api.emit('switched:' + id);
        opened.forEach((d) => api.emit('opened:' + d));
        closed.forEach((d) => api.emit('closed:' + d));
        api.record(api.t({ en: 'Switched ', hi: 'बदला: ' }) + label(c.conditions, id));
        if (solved) {
          api.emit('solved:' + m.id);
          if (task === c.missions.length) { api.celebrate(); api.emit('done'); }
        }
      }
      root.addEventListener('click', onClick);
      start();
      render();
      return { destroy() { root.removeEventListener('click', onClick); } };
    },
  });
})();
