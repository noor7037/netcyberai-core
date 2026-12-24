// Template: Choose the software. Each case states what a person needs. The child picks a program and sees every need
// checked against what that program offers: money, source code and whether it can be made to order.
// Config: { cases: [ { id, need: {en,hi}, free: bool, code: bool, custom: bool } × 1-4 ],
//           options: [ { id, name: {en,hi}, free: bool, code: bool, custom: bool } × 2-5 ] }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const isText = (x) => x && x.en && x.hi;
  const isId = (x) => typeof x === 'string' && /^[a-z]+$/.test(x);
  const F = ['free', 'code', 'custom'];
  const flags = (x) => F.every((f) => typeof x[f] === 'boolean');
  function validate(c) {
    if (!c || !Array.isArray(c.cases) || !c.cases.length || c.cases.length > 4) return ['cases: 1 to 4'];
    if (!Array.isArray(c.options) || c.options.length < 2 || c.options.length > 5) return ['options: 2 to 5'];
    const e = [];
    c.cases.forEach((x, i) => {
      if (!x || !isId(x.id) || !isText(x.need) || !flags(x)) e.push(`case ${i}: id, need {en,hi}, free, code, custom`);
      else if (!c.options.some((o) => o && F.every((f) => !x[f] || o[f]))) e.push(`case ${i}: no option meets it`);
    });
    c.options.forEach((x, i) => { if (!x || !isId(x.id) || !isText(x.name) || !flags(x)) e.push(`option ${i}: id, name {en,hi}, free, code, custom`); });
    return e;
  }
  function keys(c) {
    return { targets: [...c.cases.map((x) => 'case:' + x.id), 'case:*', ...c.options.map((x) => 'pick:' + x.id), 'pick:*', 'again'], events: [...c.cases.flatMap((x) => ['opened:' + x.id, 'fits:' + x.id, 'fails:' + x.id])] };
  }
  const css = `
.ippick > * { flex: 0 0 auto; }
.ippick { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.ippick button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 6px 12px; font: inherit; font-weight: 700; cursor: pointer; }
.ippick button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.ippick-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; align-items: center; }
.ippick-board { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 12px 10px; color: #1C1B1A; overflow-wrap: anywhere; }
.ippick-board p { margin: 4px 0; }
.ippick-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.ippick-note.ok { background: #E4F3EA; color: #1C1B1A; } .ippick-note.no { background: #FBE6E3; color: #1C1B1A; }
.ippick-bar { height: 14px; border-radius: 8px; transition: width .4s; min-width: 3px; }
@media (prefers-reduced-motion: reduce) { .ippick * { animation: none !important; transition: none !important; } }`;

  function mount(root, c, api) {
    const t = (x) => esc(api.t(x));
    let dead = false, note = null, cls = '';
    const btn = (key, html, extra) => `<button type="button" data-key="${esc(key)}" ${extra || ''}>${html}</button>`;
    const say = (x, k) => { note = x; cls = k || ''; };
    const noteBox = (first) => `<p class="ippick-note ${cls}" aria-live="polite">${t(note || first)}</p>`;
    let cur = c.cases[0].id, got = null;
    const WANT = { free: t2('No money to pay', 'पैसे न देने पड़ें'), code: t2('Source code to study and change', 'पढ़ने और बदलने को सोर्स कोड'), custom: t2('Made to their own rules', 'उनके अपने नियमों के हिसाब से बना') };
    function view() {
      const x = c.cases.find((y) => y.id === cur), o = got && c.options.find((y) => y.id === got);
      const rows = F.filter((f) => x[f]).map((f) => `<p>${t(WANT[f])}${o ? `: <b style="color:${o[f] ? '#0F766E' : '#B42318'}">${o[f] ? '✓ ' + t(t2('yes', 'हाँ')) : '✗ ' + t(t2('no', 'नहीं'))}</b>` : ''}</p>`).join('');
      return `<div class="ippick"><div class="ippick-row">${c.cases.map((y, i) => btn('case:' + y.id, `${t(t2('Case', 'केस'))} ${i + 1}`, `aria-pressed="${y.id === cur}"`)).join('')}</div>
        <div class="ippick-board"><p><b>${t(x.need)}</b></p><p>${t(t2('This person needs:', 'इन्हें चाहिए:'))}</p>${rows}</div>
        <div class="ippick-row">${c.options.map((y) => btn('pick:' + y.id, t(y.name), `aria-pressed="${y.id === got}"`)).join('')}${btn('again', t(t2('Start again', 'फिर से')))}</div>
        ${noteBox(t2('Pick a program and check it against each need.', 'कोई प्रोग्राम चुनो और हर ज़रूरत पर जाँचो।'))}</div>`;
    }
    function act(k) {
      if (k === 'again') { cur = c.cases[0].id; got = null; say(null); return []; }
      const [op, id] = k.split(':');
      if (op === 'case') { cur = id; got = null; say(null); return ['opened:' + id]; }
      got = id;
      const x = c.cases.find((y) => y.id === cur), o = c.options.find((y) => y.id === id), ok = F.every((f) => !x[f] || o[f]);
      say(ok ? t2(`${o.name.en} meets every need in this case.`, `${o.name.hi} इस केस की हर ज़रूरत पूरी करता है।`) : t2(`${o.name.en} misses at least one need. Look for the cross.`, `${o.name.hi} से कम से कम एक ज़रूरत पूरी नहीं होती। क्रॉस वाली पंक्ति देखो।`), ok ? 'ok' : 'no');
      api.record('case ' + cur + ' chose ' + id);
      return [(ok ? 'fits:' : 'fails:') + cur];
    }
    const draw = () => { root.innerHTML = view(); };
    const click = (ev) => {
      const b = ev.target.closest('button[data-key]'); if (!b || dead) return;
      const k = b.dataset.key;
      if (!api.allowed(k)) { api.nudge(k); return; }
      const out = act(k) || []; draw(); out.forEach((e) => api.emit(e));
      const f = [...root.querySelectorAll('button')].find((x) => x.dataset.key === k); if (f) f.focus({ preventScroll: true });
    };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'ip-pick', css, validate, keys, mount,
    demo: { cases: [{ id: 'lab', need: { en: 'A college wants free software whose code students can study.', hi: 'एक कॉलेज को मुफ़्त सॉफ़्टवेयर चाहिए जिसका कोड छात्र पढ़ सकें।' }, free: true, code: true, custom: false }], options: [{ id: 'open', name: { en: 'A FOSS program', hi: 'FOSS प्रोग्राम' }, free: true, code: true, custom: false }, { id: 'gratis', name: { en: 'A freeware program', hi: 'फ़्रीवेयर प्रोग्राम' }, free: true, code: false, custom: false }] },
    meta: {
      id: 'ip-pick', colour: '#C2410C', tier: 'medium', name: t2('Choose the software', 'सॉफ़्टवेयर चुनो'),
      about: t2('Pick a program for a need and see each requirement checked.', 'ज़रूरत के लिए प्रोग्राम चुनो और हर शर्त की जाँच देखो।'),
      subjects: 'informatics practices 11, computer science 11 (FOSS, freeware, proprietary, customised)',
      config: '{ cases: [{ id, need, free, code, custom }] (1-4), options: [{ id, name, free, code, custom }] (2-5) }',
      targets: ['case:<id>', 'pick:<id>', 'again'],
      events: ['opened:<id>', 'fits:<id>', 'fails:<id>'],
      notes: 'Each case lists what is needed; the chosen program is checked against every need.',
    },
  });
})();
