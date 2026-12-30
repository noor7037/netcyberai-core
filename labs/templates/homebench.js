// Template: Home bench. The child changes choices; the bench adds up the numbers and tests every stated rule.
// Nothing is marked right by hand: each result is worked out from the chosen options. Config:
//   { controls: [{ id, label, options: [{ id, label, values?: {field: number}, tags?: [word], group?: word }] }] (1-6),
//     totals?: [{ field, label, unit? }], rules: [{ id, label, pass, fail, type: 'max'|'min'|'needs'|'same',
//     field?, limit?, tag?, from?: [control ids] }] (1-6), done: text shown when every rule is met }
// Every control starts on its first option. The start must break a rule and some choice must meet them all.
(function () {
  const { esc } = window.NCA_LIB;
  const ID = /^[A-Za-z0-9_-]+$/;
  const DEV = /[\u0900-\u097F]/;
  const bi = (x) => !!(x && typeof x.en === 'string' && x.en.trim() && typeof x.hi === 'string' && DEV.test(x.hi));
  const sum = (chosen, field) => chosen.reduce((s, o) => s + ((o.values && o.values[field]) || 0), 0);
  // chosen: { controlId: option }
  function test(rule, chosen) {
    const all = Object.values(chosen);
    if (rule.type === 'max') return sum(all, rule.field) <= rule.limit;
    if (rule.type === 'min') return sum(all, rule.field) >= rule.limit;
    if (rule.type === 'needs') return all.some((o) => (o.tags || []).includes(rule.tag));
    const g = rule.from.map((c) => chosen[c] && chosen[c].group);
    return !!g[0] && g.every((x) => x === g[0]);
  }
  function anySolution(c) {
    const walk = (i, chosen) => (i === c.controls.length ? c.rules.every((r) => test(r, chosen))
      : c.controls[i].options.some((o) => walk(i + 1, { ...chosen, [c.controls[i].id]: o })));
    return walk(0, {});
  }
  const first = (c) => Object.fromEntries(c.controls.map((x) => [x.id, x.options[0]]));

  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object { controls, rules, done }'];
    const e = [];
    Object.keys(c).forEach((k) => { if (!['controls', 'totals', 'rules', 'done'].includes(k)) e.push('unknown key: ' + k); });
    if (!Array.isArray(c.controls) || c.controls.length < 1 || c.controls.length > 6) return e.concat('controls: 1 to 6');
    if (!Array.isArray(c.rules) || c.rules.length < 1 || c.rules.length > 6) return e.concat('rules: 1 to 6');
    if (!bi(c.done)) e.push('done: needs en and Devanagari hi');
    const cids = new Set();
    c.controls.forEach((x, i) => {
      const w = 'controls[' + i + ']';
      if (!x || !ID.test(x.id || '') || cids.has(x.id)) e.push(w + ': needs its own id');
      cids.add(x && x.id);
      if (!x || !bi(x.label)) e.push(w + ': label needs en and hi');
      if (!x || !Array.isArray(x.options) || x.options.length < 2 || x.options.length > 5) { e.push(w + ': 2 to 5 options'); return; }
      const oids = new Set();
      x.options.forEach((o, j) => {
        if (!o || !ID.test(o.id || '') || oids.has(o.id)) e.push(w + '.options[' + j + ']: needs its own id');
        oids.add(o && o.id);
        if (!o || !bi(o.label)) e.push(w + '.options[' + j + ']: label needs en and hi');
        Object.values((o && o.values) || {}).forEach((v) => { if (!Number.isFinite(v)) e.push(w + ': values must be numbers'); });
      });
    });
    (c.totals || []).forEach((t, i) => { if (!t || !t.field || !bi(t.label)) e.push('totals[' + i + ']: needs field and label'); });
    c.rules.forEach((r, i) => {
      const w = 'rules[' + i + ']';
      if (!r || !ID.test(r.id || '')) e.push(w + ': needs an id');
      if (!r || !bi(r.label) || !bi(r.pass) || !bi(r.fail)) e.push(w + ': label, pass and fail need en and hi');
      if (!r || !['max', 'min', 'needs', 'same'].includes(r.type)) e.push(w + ': type must be max, min, needs or same');
      else if ((r.type === 'max' || r.type === 'min') && (!r.field || !Number.isFinite(r.limit))) e.push(w + ': needs field and limit');
      else if (r.type === 'needs' && !r.tag) e.push(w + ': needs tag');
      else if (r.type === 'same' && !(Array.isArray(r.from) && r.from.length > 1 && r.from.every((f) => cids.has(f)))) e.push(w + ': from needs two or more control ids');
    });
    if (e.length) return e;
    if (c.rules.every((r) => test(r, first(c)))) e.push('the first options already meet every rule; nothing is left to change');
    if (!anySolution(c)) e.push('no choice meets every rule');
    return e;
  }

  function keys(c) {
    const targets = [], events = ['all-met', 'broken'];
    ((c && c.controls) || []).forEach((x) => (x.options || []).forEach((o) => { targets.push('pick:' + x.id + ':' + o.id); events.push('set:' + x.id + ':' + o.id); }));
    return { targets, events };
  }

  const css = `
.hbx { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); max-height: 100%; overflow-y: auto; overflow-x: hidden; }
.hbx > * { flex: 0 0 auto; }
.hbx * { box-sizing: border-box; }
.hbx-c { border: 1.5px solid var(--line); border-radius: 16px; padding: 10px; background: var(--surface); }
.hbx-c h3 { margin: 0 0 8px; font-size: 16px; }
.hbx-o { display: flex; flex-wrap: wrap; gap: 8px; }
.hbx button { min-height: 44px; min-width: 44px; padding: 6px 14px; border-radius: 12px; border: 2px solid var(--line); background: var(--surface); color: var(--ink); font: inherit; font-weight: 700; cursor: pointer; text-align: left; }
.hbx button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.hbx button:focus-visible { outline: 3px solid #0369A1; outline-offset: 2px; }
.hbx-t { display: flex; flex-wrap: wrap; gap: 8px; }
.hbx-t div { flex: 1 1 120px; border-radius: 14px; padding: 8px 12px; background: #E3EEF9; color: #1C1B1A; font-weight: 700; }
.hbx-t b { display: block; font-size: 24px; }
.hbx-r { display: grid; grid-template-columns: 32px 1fr; gap: 8px; align-items: start; border-radius: 14px; padding: 8px 10px; border: 2px solid; color: #1C1B1A; }
.hbx-r.yes { background: #E4F3EA; border-color: #0F766E; }
.hbx-r.no { background: #FBE6E3; border-color: #B42318; }
.hbx-r i { font-style: normal; font-weight: 800; font-size: 22px; text-align: center; }
.hbx-r strong { display: block; }
.hbx-end { margin: 0; padding: 10px 12px; border-radius: 14px; background: #FBF1D3; color: #1C1B1A; font-weight: 700; }`;

  function mount(root, c, api) {
    const T = (x) => esc(api.t(x)), W = (en, hi) => esc(api.t({ en, hi }));
    const chosen = first(c);
    let dead = false;
    const draw = () => {
      const all = Object.values(chosen), met = c.rules.map((r) => test(r, chosen)), n = met.filter(Boolean).length;
      root.innerHTML = `<div class="hbx">${c.controls.map((x) => `<section class="hbx-c"><h3>${T(x.label)}</h3><div class="hbx-o" role="group" aria-label="${T(x.label)}">${x.options.map((o) => `<button type="button" data-key="pick:${esc(x.id)}:${esc(o.id)}" aria-pressed="${chosen[x.id] === o}">${T(o.label)}</button>`).join('')}</div></section>`).join('')}
        ${c.totals ? `<div class="hbx-t">${c.totals.map((t) => `<div>${T(t.label)}<b>${esc(String(sum(all, t.field)))}${t.unit ? ' ' + T(t.unit) : ''}</b></div>`).join('')}</div>` : ''}
        ${c.rules.map((r, i) => `<div class="hbx-r ${met[i] ? 'yes' : 'no'}"><i aria-hidden="true">${met[i] ? '✓' : '✗'}</i><span><strong>${T(r.label)}</strong>${T(met[i] ? r.pass : r.fail)}</span></div>`).join('')}
        <p class="hbx-end" aria-live="polite">${n === c.rules.length ? T(c.done) : W(`${n} of ${c.rules.length} rules met.`, `${c.rules.length} में से ${n} नियम पूरे।`)}</p></div>`;
    };
    const click = (ev) => {
      const b = ev.target.closest('button[data-key]');
      if (!b || dead) return;
      const key = b.dataset.key;
      if (!api.allowed(key)) { api.nudge(key); return; }
      const [, cid, oid] = key.split(':');
      const x = c.controls.find((y) => y.id === cid);
      chosen[cid] = x.options.find((o) => o.id === oid);
      const top = root.firstChild.scrollTop;
      draw();
      root.firstChild.scrollTop = top;
      const ok = c.rules.every((r) => test(r, chosen));
      api.record(api.t(x.label) + ': ' + api.t(chosen[cid].label));
      api.emit('set:' + cid + ':' + oid);
      api.emit(ok ? 'all-met' : 'broken');
      if (ok) api.celebrate();
      const f = [...root.querySelectorAll('button')].find((y) => y.dataset.key === key);
      if (f) f.focus({ preventScroll: true });
    };
    root.addEventListener('click', click);
    draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }

  const t2 = (en, hi) => ({ en, hi });
  const demo = {
    controls: [{ id: 'item', label: t2('What to buy', 'क्या ख़रीदें'), options: [
      { id: 'big', label: t2('Large notebook, ₹60', 'बड़ी कॉपी, ₹60'), values: { cost: 60 } },
      { id: 'small', label: t2('Small notebook, ₹30', 'छोटी कॉपी, ₹30'), values: { cost: 30 } }] }],
    totals: [{ field: 'cost', label: t2('Money needed (₹)', 'लगने वाले पैसे (₹)') }],
    rules: [{ id: 'budget', type: 'max', field: 'cost', limit: 40, label: t2('Spend ₹40 or less', '₹40 या उससे कम ख़र्च'), pass: t2('It fits.', 'बजट में है।'), fail: t2('It costs too much.', 'यह महँगा पड़ता है।') }],
    done: t2('Every rule is met.', 'हर नियम पूरा है।'),
  };
  NCA_T.register({
    id: 'homebench', css, validate, keys, mount, demo,
    meta: {
      id: 'homebench', colour: '#0F766E', tier: 'easy', name: t2('Home bench', 'होम बेंच'),
      about: t2('Change the choices, watch the totals, and see which stated rules are met.', 'चुनाव बदलो, जोड़ देखो, और जानो कि कौन-से नियम पूरे हुए।'),
      subjects: 'home science, business studies, civics, economics, any plan or claim that stated rules can test',
      config: "{ controls: [{ id, label, options: [{ id, label, values?: {field: n}, tags?: [word], group?: word }] }], totals?: [{ field, label, unit? }], rules: [{ id, label, pass, fail, type: 'max'|'min'|'needs'|'same', field?, limit?, tag?, from? }], done }",
      targets: ['pick:<control>:<option>'],
      events: ['set:<control>:<option>', 'all-met', 'broken'],
      notes: 'Every control starts on its first option. validate() refuses a config whose start already passes or that no choice can pass.',
    },
  });
})();
