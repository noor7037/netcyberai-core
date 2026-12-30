// Wheel bench: a drawn wheel with one spoke for each side of something (health, fitness, a good goal). The child switches
// actions on and off and the shaded shape grows or shrinks; a printed rule says what each action adds. Subject-neutral.
(function () {
  const { esc } = window.NCA_LIB;
  const ID = /^[A-Za-z0-9-]{1,24}$/;
  const bi = (x) => !!x && typeof x.en === 'string' && typeof x.hi === 'string' && !!x.en.trim() && !!x.hi.trim();
  const list = (x) => (Array.isArray(x) ? x : []);
  const scores = (c, on) => c.spokes.map((s) => Math.max(0, Math.min(c.max, c.acts.reduce((a, x) => a + (on.has(x.id) ? x.gives[s.id] || 0 : 0), 0))));

  function validate(c) {
    const e = [];
    if (!c || typeof c !== 'object') return ['config must be an object'];
    Object.keys(c).forEach((k) => { if (!['rule', 'spokes', 'max', 'acts', 'full', 'gap'].includes(k)) e.push('unknown key: ' + k); });
    if (!bi(c.rule) || !bi(c.full) || !bi(c.gap)) e.push('rule, full and gap: each needs {en, hi}');
    if (!Number.isInteger(c.max) || c.max < 1 || c.max > 5) e.push('max: 1 to 5');
    if (!Array.isArray(c.spokes) || c.spokes.length < 3 || c.spokes.length > 6) { e.push('spokes: 3 to 6'); return e; }
    const sp = new Set();
    c.spokes.forEach((s, i) => { if (!s || !ID.test(s.id || '') || sp.has(s.id)) e.push(`spokes[${i}]: needs its own id`); else sp.add(s.id); if (!s || !bi(s.label)) e.push(`spokes[${i}].label: needs {en, hi}`); });
    if (!Array.isArray(c.acts) || c.acts.length < 3 || c.acts.length > 8) { e.push('acts: 3 to 8'); return e; }
    const ids = new Set();
    c.acts.forEach((a, i) => {
      if (!a || !ID.test(a.id || '') || ids.has(a.id)) e.push(`acts[${i}]: needs its own id`); else ids.add(a.id);
      if (!a || !bi(a.label) || !bi(a.note)) e.push(`acts[${i}]: label and note need {en, hi}`);
      Object.entries((a && a.gives) || {}).forEach(([k, v]) => { if (!sp.has(k) || !Number.isInteger(v)) e.push(`acts[${i}].gives: unknown spoke or not a whole number`); });
      if (!a || !a.gives || !Object.keys(a.gives).length) e.push(`acts[${i}].gives: needs at least one spoke`);
    });
    if (!e.length && !scores(c, new Set(c.acts.filter((a) => Object.values(a.gives).every((v) => v > 0)).map((a) => a.id))).every((v) => v > 0)) e.push('the wheel can never be filled on every side');
    return e;
  }

  const keys = (c) => {
    const a = list(c && c.acts).map((x) => x.id);
    return { targets: ['act:*', ...a.map((i) => 'act:' + i), 'reset'], events: [...a.map((i) => 'on:' + i), ...a.map((i) => 'off:' + i), 'filled', 'gap', 'tapped:reset'] };
  };

  const css = `.wh { display: flex; flex-direction: column; gap: 10px; max-width: 520px; margin: 0 auto; }
.wh > * { flex: 0 0 auto; }
.wh p { margin: 0; font-size: 14px; }
.wh svg { width: 100%; height: auto; display: block; }
.wh-shape { transition: d .35s; }
.wh-acts { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.wh button { min-height: 48px; font: inherit; font-size: 14px; color: var(--ink); background: var(--surface); border: 2px solid var(--line); border-radius: 12px; padding: 6px 8px; cursor: pointer; }
.wh button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
@media (prefers-reduced-motion: reduce) { .wh * { transition: none !important; } }`;

  function mount(root, c, api) {
    const t = (x) => esc(api.t(x));
    const on = new Set();
    let last = '';
    const n = c.spokes.length;
    const pt = (i, r) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2; return [+(180 + r * Math.cos(a)).toFixed(1), +(150 + r * Math.sin(a)).toFixed(1)]; };
    const poly = (rs) => 'M' + rs.map((r, i) => pt(i, r).join(' ')).join('L') + 'Z';
    function wheel() {
      const v = scores(c, on), R = 92;
      const rings = Array.from({ length: c.max }, (_, k) => `<path d="${poly(v.map(() => (R * (k + 1)) / c.max))}" fill="none" stroke="#E7E1D6" stroke-width="1.5"/>`).join('');
      const spokes = c.spokes.map((s, i) => {
        const [x, y] = pt(i, R), [lx, ly] = pt(i, R + 16), anchor = Math.abs(lx - 180) < 8 ? 'middle' : lx > 180 ? 'start' : 'end';
        const dy = ly < 100 ? -2 : ly > 200 ? 12 : 4;
        return `<path d="M180 150L${x} ${y}" stroke="#E7E1D6" stroke-width="1.5"/><text x="${lx}" y="${ly + dy}" text-anchor="${anchor}" font-size="13" font-weight="700" fill="currentColor">${t(s.label)} ${v[i]}</text>`;
      }).join('');
      const dots = v.map((s, i) => { const [x, y] = pt(i, (R * s) / c.max); return `<circle cx="${x}" cy="${y}" r="5" fill="${s ? '#0F766E' : '#C2410C'}"/>`; }).join('');
      return `<svg viewBox="0 0 360 292" role="img" aria-label="${esc(c.spokes.map((s, i) => `${api.t(s.label)} ${v[i]}`).join(', '))}">${rings}${spokes}<path class="wh-shape" d="${poly(v.map((s) => (R * s) / c.max))}" fill="#0F766E" fill-opacity=".28" stroke="#0F766E" stroke-width="2.5"/>${dots}</svg>`;
    }
    function draw(focus) {
      const full = scores(c, on).every((v) => v > 0);
      const note = c.acts.find((a) => a.id === last);
      root.innerHTML = `<div class="wh"><p><b>${t({ en: 'The rule', hi: 'नियम' })}:</b> ${t(c.rule)}</p>${wheel()}
<p aria-live="polite"><b>${t(full ? c.full : c.gap)}</b>${note && on.has(last) ? ' ' + t(note.note) : ''}</p>
<div class="wh-acts">${c.acts.map((a) => `<button type="button" data-key="act:${esc(a.id)}" aria-pressed="${on.has(a.id)}">${t(a.label)}</button>`).join('')}</div>
<button type="button" data-key="reset">${t({ en: 'Start again', hi: 'फिर से शुरू' })}</button></div>`;
      if (focus) { const el = root.querySelector(`[data-key="${focus}"]`); if (el) el.focus({ preventScroll: true }); }
    }
    function click(ev) {
      const b = ev.target.closest('[data-key]');
      if (!b || !root.contains(b)) return;
      const k = b.dataset.key;
      if (!api.allowed(k)) { api.nudge(k); return; }
      if (k === 'reset') { on.clear(); last = ''; draw(k); api.emit('tapped:reset'); return; }
      const id = k.slice(4), was = on.has(id);
      if (was) on.delete(id); else on.add(id);
      last = id; draw(k);
      const v = scores(c, on), full = v.every((x) => x > 0);
      api.record(api.t(c.acts.find((a) => a.id === id).label) + (was ? ' ✗' : ' ✓') + ' → ' + c.spokes.map((s, i) => `${api.t(s.label)} ${v[i]}`).join(', '));
      api.emit((was ? 'off:' : 'on:') + id);
      api.emit(full ? 'filled' : 'gap');
    }
    root.addEventListener('click', click);
    draw();
    return { destroy() { root.removeEventListener('click', click); } };
  }

  const T = (en, hi) => ({ en, hi });
  NCA_T.register({
    id: 'wheelbench', css, validate, keys, mount,
    meta: {
      id: 'wheelbench', colour: '#0F766E', tier: 'medium', name: T('Wheel bench', 'पहिया बेंच'),
      about: T('Switch actions on and off and watch a wheel of several sides grow or shrink by a printed rule.', 'काम चालू-बंद करो और बताए गए नियम से कई पहलुओं वाले पहिए को बढ़ते-घटते देखो।'),
      subjects: 'any subject: balance between several sides of one thing',
      config: '{ rule, spokes: [{ id, label }] (3–6), max: 1–5, acts: [{ id, label, gives: {spoke: whole number}, note }] (3–8), full, gap }',
      targets: ['act:<id>', 'act:*', 'reset'], events: ['on:<id>', 'off:<id>', 'filled', 'gap', 'tapped:reset'],
      notes: 'filled means every side is above zero. A negative number in gives takes away.',
    },
    demo: { rule: T('Each action adds one step to the sides it uses.', 'हर काम जिन पहलुओं को छूता है, उनमें एक क़दम जोड़ता है।'), max: 3, spokes: [{ id: 'body', label: T('Body', 'शरीर') }, { id: 'mind', label: T('Mind', 'मन') }, { id: 'friend', label: T('Friends', 'दोस्त') }], acts: [{ id: 'run', label: T('Run', 'दौड़'), gives: { body: 1 }, note: T('The body works.', 'शरीर काम करता है।') }, { id: 'read', label: T('Puzzle', 'पहेली'), gives: { mind: 1 }, note: T('The mind works.', 'दिमाग़ चलता है।') }, { id: 'team', label: T('Team game', 'टीम खेल'), gives: { body: 1, friend: 1 }, note: T('Play with others.', 'दूसरों के साथ खेल।') }], full: T('Every side has something.', 'हर पहलू में कुछ है।'), gap: T('A side is still empty.', 'एक पहलू अभी ख़ाली है।') },
  });
})();
