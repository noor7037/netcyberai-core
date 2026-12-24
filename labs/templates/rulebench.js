// Rule bench: the child switches facts about a case on and off, and a rule printed on the screen works out the verdict,
// showing which of its conditions are met. Subject-neutral: definitions, "what counts as", claims tested on evidence.
(function () {
  const { esc } = window.NCA_LIB;
  const ID = /^[A-Za-z0-9-]{1,24}$/;
  const bi = (x) => !!x && typeof x.en === 'string' && typeof x.hi === 'string' && !!x.en.trim() && !!x.hi.trim();
  const list = (x) => (Array.isArray(x) ? x : []);
  const holds = (r, on) => list(r.need).every((i) => on.has(i)) && (!list(r.any).length || r.any.some((i) => on.has(i))) && !list(r.not).some((i) => on.has(i));
  const verdict = (c, on) => { const hit = c.results.filter((r) => holds(r, on)); return c.mode === 'all' ? hit : hit.slice(0, 1); };

  function validate(c) {
    const e = [];
    if (!c || typeof c !== 'object') return ['config must be an object'];
    Object.keys(c).forEach((k) => { if (!['rule', 'mode', 'switches', 'results', 'otherwise'].includes(k)) e.push('unknown key: ' + k); });
    if (!bi(c.rule)) e.push('rule: needs {en, hi}');
    if (c.mode !== 'first' && c.mode !== 'all') e.push("mode: 'first' or 'all'");
    if (!Array.isArray(c.switches) || c.switches.length < 2 || c.switches.length > 6) { e.push('switches: 2 to 6'); return e; }
    const ids = new Set();
    c.switches.forEach((s, i) => { if (!s || !ID.test(s.id || '') || ids.has(s.id)) e.push(`switches[${i}]: needs its own id`); else ids.add(s.id); if (!s || !bi(s.label)) e.push(`switches[${i}].label: needs {en, hi}`); });
    if (!Array.isArray(c.results) || !c.results.length || c.results.length > 6) { e.push('results: 1 to 6'); return e; }
    const rids = new Set();
    c.results.forEach((r, i) => {
      if (!r || !ID.test(r.id || '') || r.id === 'none' || rids.has(r.id)) e.push(`results[${i}]: needs its own id`); else rids.add(r.id);
      if (!r || !bi(r.label) || !bi(r.why)) { e.push(`results[${i}]: label and why need {en, hi}`); return; }
      if (!list(r.need).length && !list(r.any).length) e.push(`results[${i}]: give need or any`);
      [...list(r.need), ...list(r.any), ...list(r.not)].forEach((x) => { if (!ids.has(x)) e.push(`results[${i}]: unknown switch ${x}`); });
    });
    if (!c.otherwise || !bi(c.otherwise.label) || !bi(c.otherwise.why)) e.push('otherwise: needs label and why');
    if (e.length) return e;
    const seen = new Set(), all = [...ids];
    for (let m = 0; m < 1 << all.length; m++) verdict(c, new Set(all.filter((_, i) => m & (1 << i)))).forEach((r) => seen.add(r.id));
    c.results.forEach((r) => { if (!seen.has(r.id)) e.push(`result ${r.id} can never be reached`); });
    return e;
  }

  const keys = (c) => {
    const s = list(c && c.switches).map((x) => x.id), r = list(c && c.results).map((x) => x.id);
    return { targets: ['switch:*', ...s.map((i) => 'switch:' + i), 'reset'], events: [...s.map((i) => 'on:' + i), ...s.map((i) => 'off:' + i), ...r.map((i) => 'result:' + i), 'result:none', 'tapped:reset'] };
  };

  const css = `.rb { display: flex; flex-direction: column; gap: 12px; max-width: 560px; margin: 0 auto; }
.rb > * { flex: 0 0 auto; }
.rb-rule { border: 2px solid var(--line); border-radius: 14px; padding: 10px 12px; font-size: 15px; background: var(--surface); }
.rb-sw { display: grid; gap: 8px; }
.rb button { min-height: 48px; font: inherit; color: var(--ink); background: var(--surface); border: 2px solid var(--line); border-radius: 14px; cursor: pointer; padding: 8px 12px; }
.rb-s { display: flex; align-items: center; gap: 10px; text-align: left; }
.rb-s i { flex: none; width: 46px; height: 26px; border-radius: 99px; background: var(--line); position: relative; }
.rb-s i::after { content: ''; position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 50%; background: #FFFDF9; transition: transform .2s; }
.rb-s[aria-pressed="true"] { border-color: #0F766E; }
.rb-s[aria-pressed="true"] i { background: #0F766E; } .rb-s[aria-pressed="true"] i::after { transform: translateX(20px); }
.rb-out { border: 2px solid #0F766E; border-radius: 14px; padding: 12px; background: var(--surface); }
.rb-out h3 { margin: 0 0 4px; font-size: 20px; } .rb-out p { margin: 0 0 6px; font-size: 15px; }
.rb-out ul { list-style: none; margin: 0; padding: 0; font-size: 14px; }
.rb-out.none { border-color: var(--line); }
@media (prefers-reduced-motion: reduce) { .rb * { transition: none !important; } }`;

  function mount(root, c, api) {
    const t = (x) => esc(api.t(x));
    const on = new Set();
    const label = Object.fromEntries(c.switches.map((s) => [s.id, s.label]));
    const checks = (r) => [
      ...list(r.need).map((i) => [on.has(i), api.t(label[i])]),
      ...(list(r.any).length ? [[r.any.some((i) => on.has(i)), api.t({ en: 'At least one of: ', hi: 'इनमें से कम से कम एक: ' }) + r.any.map((i) => api.t(label[i])).join(' / ')]] : []),
      ...list(r.not).map((i) => [!on.has(i), api.t({ en: 'Not on: ', hi: 'चालू न हो: ' }) + api.t(label[i])]),
    ].map(([ok, text]) => `<li>${ok ? '✓' : '✗'} ${esc(text)}</li>`).join('');
    function draw(focus) {
      const hit = verdict(c, on);
      root.innerHTML = `<div class="rb"><p class="rb-rule"><b>${t({ en: 'The rule', hi: 'नियम' })}:</b> ${t(c.rule)}</p>
<div class="rb-sw">${c.switches.map((s) => `<button type="button" class="rb-s" data-key="switch:${esc(s.id)}" aria-pressed="${on.has(s.id)}"><i aria-hidden="true"></i><span>${t(s.label)}</span></button>`).join('')}</div>
<div aria-live="polite" class="rb-sw">${hit.length ? hit.map((r) => `<div class="rb-out"><h3>${t(r.label)}</h3><p>${t(r.why)}</p><ul>${checks(r)}</ul></div>`).join('') : `<div class="rb-out none"><h3>${t(c.otherwise.label)}</h3><p>${t(c.otherwise.why)}</p></div>`}</div>
<button type="button" data-key="reset">${t({ en: 'Start again', hi: 'फिर से शुरू' })}</button></div>`;
      if (focus) { const el = root.querySelector(`[data-key="${focus}"]`); if (el) el.focus({ preventScroll: true }); }
    }
    function click(ev) {
      const b = ev.target.closest('[data-key]');
      if (!b || !root.contains(b)) return;
      const k = b.dataset.key;
      if (!api.allowed(k)) { api.nudge(k); return; }
      if (k === 'reset') { on.clear(); draw(k); api.emit('tapped:reset'); return; }
      const id = k.slice(7), was = on.has(id);
      if (was) on.delete(id); else on.add(id);
      draw(k);
      const hit = verdict(c, on);
      api.record(api.t(label[id]) + (was ? ' ✗' : ' ✓') + ' → ' + (hit.length ? hit.map((r) => api.t(r.label)).join(', ') : api.t(c.otherwise.label)));
      api.emit((was ? 'off:' : 'on:') + id);
      if (hit.length) hit.forEach((r) => api.emit('result:' + r.id)); else api.emit('result:none');
    }
    root.addEventListener('click', click);
    draw();
    return { destroy() { root.removeEventListener('click', click); } };
  }

  const T = (en, hi) => ({ en, hi });
  NCA_T.register({
    id: 'rulebench', css, validate, keys, mount,
    meta: {
      id: 'rulebench', colour: '#0F766E', tier: 'medium', name: T('Rule bench', 'नियम बेंच'),
      about: T('Switch facts about a case on and off and see what a stated rule decides, and which conditions are met.', 'किसी मामले की बातें चालू-बंद करो और देखो बताया गया नियम क्या तय करता है, और कौन सी शर्तें पूरी हैं।'),
      subjects: 'any subject: definitions, what counts as what, testing a claim on evidence',
      config: "{ rule: {en,hi}, mode: 'first'|'all', switches: [{ id, label }] (2–6), results: [{ id, label, why, need?: [ids], any?: [ids], not?: [ids] }] (1–6), otherwise: { label, why } }",
      targets: ['switch:<id>', 'switch:*', 'reset'], events: ['on:<id>', 'off:<id>', 'result:<id>', 'result:none', 'tapped:reset'],
      notes: 'Every switch starts off. first: the first result whose conditions hold; all: every one that holds. The checker refuses a result that can never be reached.',
    },
    demo: { rule: T('A solid that sinks in water is denser than water.', 'जो ठोस पानी में डूबे, वह पानी से ज़्यादा घना है।'), mode: 'first', switches: [{ id: 'solid', label: T('It is a solid', 'यह ठोस है') }, { id: 'sinks', label: T('It sinks in water', 'यह पानी में डूबता है') }], results: [{ id: 'dense', label: T('Denser than water', 'पानी से ज़्यादा घना'), why: T('Both conditions are met.', 'दोनों शर्तें पूरी हैं।'), need: ['solid', 'sinks'] }], otherwise: { label: T('The rule says nothing yet', 'नियम अभी कुछ नहीं कहता'), why: T('Switch on what you observed.', 'जो देखा, उसे चालू करो।') } },
  });
})();
