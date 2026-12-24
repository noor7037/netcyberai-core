// Template: Cause-chain bench. The child sets two to four conditions, presses Run and watches a chain of stages: each
// stage happens only if the one before it happened and its own stated condition is met, so the first unmet condition
// stops the chain and says why. Works for any process where every step needs something (setting curd, making a
// recombinant protein, a fuel from a raw material, an airway to a lung). The rule is shown on screen. Config:
//   { rule: {en,hi},
//     controls: [{ id, label, start: option id, options: [{ id, label }] (2–4) }] (1–4),
//     stages:  [{ id, label, when: [{ controlId: optionId, … }, …] (any one is enough), ok, stop }] (2–5),
//     notes?:  [{ when: { controlId: optionId }, text }] }
// validate() runs every combination: at least one must finish the chain and at least one must stop it.
(function () {
  const { esc } = window.NCA_LIB;
  const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/;
  const DEV = /[\u0900-\u097F]/;
  const isBi = (x) => !!x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && !!x.en.trim() && DEV.test(x.hi);
  const arr = (x) => (Array.isArray(x) ? x : []);
  const fits = (cond, state) => Object.entries(cond).every(([k, v]) => state[k] === v);
  // How many stages happen, from the first, with these choices.
  const reach = (c, state) => { let n = 0; for (const s of c.stages) { if (!s.when.some((w) => fits(w, state))) break; n++; } return n; };

  function validate(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object { rule, controls, stages }'];
    Object.keys(c).forEach((k) => { if (!['rule', 'controls', 'stages', 'notes'].includes(k)) e.push('unknown key: ' + k); });
    if (!isBi(c.rule)) e.push('rule: {en, hi} saying the rule the bench works by');
    const opts = {};
    if (arr(c.controls).length < 1 || arr(c.controls).length > 4) e.push('controls: 1 to 4');
    arr(c.controls).forEach((x, i) => {
      const w = 'controls[' + i + ']';
      if (!x || !ID.test(x.id || '') || opts[x.id]) { e.push(w + ': needs a new id'); return; }
      if (!isBi(x.label)) e.push(w + ': label needs en and hi');
      if (arr(x.options).length < 2 || arr(x.options).length > 4) e.push(w + ': 2 to 4 options');
      opts[x.id] = [];
      arr(x.options).forEach((o) => { if (!o || !ID.test(o.id || '') || opts[x.id].includes(o.id) || !isBi(o.label)) e.push(w + ': every option needs a new id and an en/hi label'); else opts[x.id].push(o.id); });
      if (!opts[x.id].includes(x.start)) e.push(w + ': start must be one of its options');
    });
    const cond = (w, at) => {
      if (!w || typeof w !== 'object' || !Object.keys(w).length) { e.push(at + ': a condition names at least one control'); return; }
      Object.entries(w).forEach(([k, v]) => { if (!opts[k] || !opts[k].includes(v)) e.push(at + ': ' + k + '=' + v + ' is not a choice on the bench'); });
    };
    if (arr(c.stages).length < 2 || arr(c.stages).length > 5) e.push('stages: 2 to 5');
    arr(c.stages).forEach((s, i) => {
      const w = 'stages[' + i + ']';
      if (!s || !ID.test(s.id || '')) { e.push(w + ': needs an id'); return; }
      if (!isBi(s.label) || !isBi(s.ok) || !isBi(s.stop)) e.push(w + ': label, ok and stop each need en and hi');
      if (!arr(s.when).length) e.push(w + ': when needs at least one condition');
      arr(s.when).forEach((x) => cond(x, w));
    });
    arr(c.notes).forEach((n, i) => { cond(n && n.when, 'notes[' + i + ']'); if (!n || !isBi(n.text)) e.push('notes[' + i + ']: text needs en and hi'); });
    if (e.length) return e;
    let states = [{}];
    c.controls.forEach((x) => { states = states.flatMap((s) => x.options.map((o) => ({ ...s, [x.id]: o.id }))); });
    if (!states.some((s) => reach(c, s) === c.stages.length)) e.push('no choice of conditions finishes the chain');
    if (states.every((s) => reach(c, s) === c.stages.length)) e.push('every choice finishes the chain, so there is nothing to find out');
    return e;
  }

  function keys(c) {
    const targets = ['opt:*', 'run', 'reset'], events = ['ran', 'full', 'reset'];
    arr(c && c.controls).forEach((x) => arr(x.options).forEach((o) => { targets.push('opt:' + x.id + ':' + o.id); events.push('set:' + x.id + ':' + o.id); }));
    for (let i = 0; i <= arr(c && c.stages).length; i++) events.push('reach:' + i);
    return { targets, events };
  }

  const css = `
.cb-wrap { display: flex; flex-direction: column; gap: 14px; padding: 12px; color: var(--ink, #1C1B1A); }
.cb-rule { margin: 0; padding: 10px 12px; border-radius: 12px; background: #E3EEF9; color: #1C1B1A; font-weight: 600; line-height: 1.5; }
.cb-wrap > * { flex: 0 0 auto; }
.cb-ctl { border: 0; padding: 0; margin: 0; min-width: 0; }
.cb-ctl legend { font-weight: 800; padding: 0 0 6px; }
.cb-opts { display: flex; flex-wrap: wrap; gap: 8px; }
.cb-wrap button { min-height: 44px; border-radius: 14px; border: 2px solid var(--line, #E7E1D6); background: var(--surface, #FFFDF9); color: var(--ink, #1C1B1A); padding: 6px 14px; font: inherit; font-weight: 700; cursor: pointer; }
.cb-wrap button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.cb-wrap button.cb-run { background: #C2410C; border-color: #C2410C; color: #fff; }
.cb-acts { display: flex; flex-wrap: wrap; gap: 8px; }
.cb-chain { list-style: none; margin: 0; padding: 0; }
.cb-st { display: flex; gap: 12px; position: relative; padding-bottom: 12px; }
.cb-st:not(:last-child)::before { content: ''; position: absolute; left: 20px; top: 42px; bottom: 0; width: 4px; border-radius: 2px; background: var(--line, #E7E1D6); }
.cb-st.on:not(:last-child)::before { background: #0F766E; }
.cb-dot { flex: 0 0 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; font-weight: 800; font-size: 18px; border: 3px solid var(--line, #E7E1D6); background: var(--surface, #FFFDF9); }
.cb-st.on .cb-dot { background: #0F766E; border-color: #0F766E; color: #fff; animation: cb-pop .45s ease both; }
.cb-st.off .cb-dot { background: #B42318; border-color: #B42318; color: #fff; }
.cb-txt { align-self: center; min-width: 0; }
.cb-txt b { display: block; line-height: 1.4; }
.cb-txt span { font-size: .9em; opacity: .8; }
.cb-out { margin: 0; min-height: 24px; padding: 12px; border-radius: 12px; background: var(--sunk, #F4EFE7); font-weight: 700; line-height: 1.55; }
.cb-out.good { background: #E4F3EA; color: #1C1B1A; }
.cb-out.bad { background: #FBE6E3; color: #1C1B1A; }
@keyframes cb-pop { from { transform: scale(.6); } 60% { transform: scale(1.12); } to { transform: scale(1); } }
@media (prefers-reduced-motion: reduce) { .cb-wrap * { animation: none !important; } }
`;

  function mount(root, config, api) {
    const t = (en, hi) => api.t({ en, hi });
    const fresh = () => Object.fromEntries(config.controls.map((c) => [c.id, c.start]));
    let state = fresh(), ran = false, dead = false;
    function render() {
      const active = root.contains(document.activeElement) ? document.activeElement.getAttribute('data-key') : null;
      const n = ran ? reach(config, state) : -1, full = n === config.stages.length;
      const note = ran ? (config.notes || []).find((x) => fits(x.when, state)) : null;
      const out = !ran ? t('Set the conditions, then press Run.', 'हालात चुनो, फिर "चलाओ" दबाओ।')
        : api.t(full ? config.stages[n - 1].ok : config.stages[n].stop) + (note ? ' ' + api.t(note.text) : '');
      root.innerHTML = `<div class="cb-wrap"><p class="cb-rule">${esc(api.t(config.rule))}</p>
${config.controls.map((c) => `<fieldset class="cb-ctl"><legend>${esc(api.t(c.label))}</legend><div class="cb-opts">${c.options.map((o) => `<button type="button" data-key="opt:${esc(c.id)}:${esc(o.id)}" aria-pressed="${state[c.id] === o.id}">${esc(api.t(o.label))}</button>`).join('')}</div></fieldset>`).join('')}
<div class="cb-acts"><button type="button" class="cb-run" data-key="run">▶ ${esc(t('Run', 'चलाओ'))}</button><button type="button" data-key="reset">${esc(t('Start again', 'फिर से शुरू करो'))}</button></div>
<ol class="cb-chain">${config.stages.map((s, i) => {
        const cls = !ran ? '' : i < n ? 'on' : i === n ? 'off' : '';
        const word = !ran ? '' : i < n ? t('happens', 'होता है') : i === n ? t('stops here', 'यहाँ रुक गया') : t('not reached', 'यहाँ तक पहुँचा ही नहीं');
        return `<li class="cb-st ${cls}"><i class="cb-dot" aria-hidden="true" style="font-style:normal;animation-delay:${(i * 0.18).toFixed(2)}s">${cls === 'on' ? '✓' : cls === 'off' ? '✗' : i + 1}</i><div class="cb-txt"><b>${esc(api.t(s.label))}</b><span>${esc(word)}</span></div></li>`;
      }).join('')}</ol>
<p class="cb-out ${ran ? (full ? 'good' : 'bad') : ''}" aria-live="polite">${esc(out)}</p></div>`;
      if (active) { const el = root.querySelector('[data-key="' + active + '"]'); if (el) el.focus({ preventScroll: true }); }
    }
    function onClick(ev) {
      const b = ev.target.closest('[data-key]');
      if (!b || dead) return;
      const k = b.getAttribute('data-key');
      if (!api.allowed(k)) { api.nudge(k); return; }
      if (k === 'reset') { state = fresh(); ran = false; render(); api.emit('reset'); return; }
      if (k === 'run') {
        ran = true; render();
        const n = reach(config, state);
        api.record(config.controls.map((c) => c.id + '=' + state[c.id]).join(', ') + ' → ' + n + '/' + config.stages.length);
        api.emit('ran'); api.emit('reach:' + n);
        if (n === config.stages.length) { api.emit('full'); if (api.celebrate) api.celebrate(); }
        return;
      }
      const [, c, o] = k.split(':');
      state[c] = o; ran = false; render(); api.emit('set:' + c + ':' + o);
    }
    root.addEventListener('click', onClick);
    render();
    return { destroy() { dead = true; root.removeEventListener('click', onClick); root.innerHTML = ''; } };
  }

  const b = (en, hi) => ({ en, hi });
  NCA_T.register({
    id: 'chainbench',
    meta: { colour: '#C2410C', tier: 'mid', name: b('Cause-chain bench', 'कारण-कड़ी बेंच'), about: b('Set the conditions, run the chain and find the step that stops it.', 'हालात चुनो, कड़ी चलाओ और रोकने वाला स्टेप ढूँढो।'), subjects: 'science, biology, biotechnology 6-12 (any process where each step needs a condition)', config: '{ rule, controls: [{id,label,start,options}], stages: [{id,label,when,ok,stop}], notes? }', targets: ['opt:*', 'run', 'reset'], events: ['set:<control>:<option>', 'ran', 'reach:<n>', 'full', 'reset'], notes: 'A stage happens only if all stages before it happened and one of its conditions is met.' },
    css, validate, keys, mount,
    demo: {
      rule: b('A seed swells only with water, and a root comes out only in warmth.', 'बीज पानी से ही फूलता है, और जड़ गरमी में ही निकलती है।'),
      controls: [{ id: 'water', label: b('Water', 'पानी'), start: 'no', options: [{ id: 'no', label: b('Dry', 'सूखा') }, { id: 'yes', label: b('Moist', 'गीला') }] }, { id: 'warm', label: b('Temperature', 'तापमान'), start: 'cold', options: [{ id: 'cold', label: b('Fridge', 'फ़्रिज') }, { id: 'room', label: b('Room', 'कमरा') }] }],
      stages: [{ id: 'soak', label: b('The seed swells', 'बीज फूलता है'), when: [{ water: 'yes' }], ok: b('The seed has swollen.', 'बीज फूल गया।'), stop: b('A dry seed cannot swell.', 'सूखा बीज नहीं फूलता।') }, { id: 'sprout', label: b('A root comes out', 'जड़ निकलती है'), when: [{ warm: 'room' }], ok: b('The seed has sprouted.', 'बीज अंकुरित हो गया।'), stop: b('It is too cold for growth.', 'बढ़ने के लिए बहुत ठंडा है।') }],
    },
  });
})();
