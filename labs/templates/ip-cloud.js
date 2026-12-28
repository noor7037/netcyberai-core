// Template: Who looks after what. A tower of layers for running a web application. The child picks own computer,
// IaaS, PaaS or SaaS and the tower colours each layer by who manages it. Config: {} (no settings)
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  function validate(c) { return c && typeof c === 'object' ? [] : ['config: {}']; }
  function keys() { return { targets: ['model:own', 'model:iaas', 'model:paas', 'model:saas', 'model:*'], events: ['model:own', 'model:iaas', 'model:paas', 'model:saas'] }; }
  const css = `
.ipcloud > * { flex: 0 0 auto; }
.ipcloud { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.ipcloud svg { width: 100%; max-width: 420px; align-self: center; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; }
.ipcloud svg [data-key] { cursor: pointer; }
.ipcloud svg [data-key]:focus-visible { outline: 3px solid #0F766E; }
.ipcloud button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 6px 12px; font: inherit; font-weight: 700; cursor: pointer; }
.ipcloud button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.ipcloud-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.ipcloud-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
@media (prefers-reduced-motion: reduce) { .ipcloud * { animation: none !important; transition: none !important; } }
`;

  function mount(root, c, api) {
    const t = (x) => esc(api.t(x));
    let dead = false, note = null;
    const say = (x) => { note = x; };
    const btn = (key, label, on) => `<button type="button" data-key="${key}"${on === undefined ? '' : ` aria-pressed="${on}"`}>${label}</button>`;
    const hot = (key, label) => `data-key="${key}" role="button" tabindex="0" aria-label="${t(label)}"`;
    const txt = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.s || 14}" font-weight="${o.w || 700}" text-anchor="${o.a || 'middle'}" fill="${o.f || '#1C1B1A'}">${typeof s === 'string' ? esc(s) : t(s)}</text>`;
    const view = (h, label, body, buttons, first) => `<div class="ipcloud"><svg viewBox="0 0 340 ${h}" role="group" aria-label="${t(label)}">${body}</svg>${buttons}<p class="ipcloud-note" aria-live="polite">${t(note || first)}</p></div>`;
    let m = 'own';
    const L = [t2('your data and settings', 'तुम्हारा डेटा और सेटिंग'), t2('application', 'एप्लीकेशन'), t2('platform: Python, MySQL, web server', 'प्लेटफ़ॉर्म: Python, MySQL, वेब सर्वर'), t2('operating system', 'ऑपरेटिंग सिस्टम'), t2('servers, storage, network', 'सर्वर, स्टोरेज, नेटवर्क')];
    const MINE = { own: 5, iaas: 4, paas: 2, saas: 1 };
    const NAME = { own: t2('Own computers', 'अपने कंप्यूटर'), iaas: t2('IaaS', 'IaaS'), paas: t2('PaaS', 'PaaS'), saas: t2('SaaS', 'SaaS') };
    function render() {
      const body = L.map((x, i) => { const me = i < MINE[m]; return `<rect x="20" y="${34 + i * 40}" width="300" height="34" rx="8" fill="${me ? '#FBF1D3' : '#E3EEF9'}" stroke="${me ? '#C2410C' : '#0369A1'}" stroke-width="2" style="transition:fill .4s"/>` + txt(170, 56 + i * 40, x, { s: 13 }); }).join('') +
        txt(170, 22, NAME[m], { s: 16 }) + `<rect x="30" y="244" width="16" height="16" fill="#FBF1D3" stroke="#C2410C" stroke-width="2"/>` + txt(52, 257, t2('you look after', 'तुम सँभालते हो'), { s: 13, a: 'start' }) + `<rect x="180" y="244" width="16" height="16" fill="#E3EEF9" stroke="#0369A1" stroke-width="2"/>` + txt(202, 257, t2('provider does', 'प्रोवाइडर'), { s: 13, a: 'start' });
      return view(272, t2('Layers needed to run an application', 'एप्लीकेशन चलाने की परतें'), body,
        `<div class="ipcloud-row">${Object.keys(NAME).map((k) => btn('model:' + k, t(NAME[k]), m === k)).join('')}</div>`,
        t2('On your own computers you look after every layer.', 'अपने कंप्यूटर पर हर परत तुम सँभालते हो।'));
    }
    function act(k) {
      m = k.slice(6); const n = MINE[m];
      say(t2(`${NAME[m].en}: you look after ${n} of 5 layers, the provider looks after ${5 - n}.`, `${NAME[m].hi}: तुम 5 में से ${n} परतें सँभालते हो, प्रोवाइडर ${5 - n}।`)); api.record('chose ' + m); return ['model:' + m];
    }
    const draw = () => { root.innerHTML = render(); };
    const go = (ev) => {
      if (ev.type === 'keydown' && !(ev.key === 'Enter' || ev.key === ' ')) return;
      const b = ev.target.closest('[data-key]'); if (!b || dead || (ev.type === 'keydown' && b.tagName === 'BUTTON')) return;
      if (ev.type === 'keydown') ev.preventDefault();
      const k = b.getAttribute('data-key');
      if (!api.allowed(k)) { api.nudge(k); return; }
      const out = act(k) || []; draw(); out.forEach((e) => api.emit(e));
      const f = [...root.querySelectorAll('[data-key]')].find((x) => x.getAttribute('data-key') === k); if (f && f.focus) f.focus({ preventScroll: true });
    };
    root.addEventListener('click', go); root.addEventListener('keydown', go); draw();
    return { destroy() { dead = true; root.removeEventListener('click', go); root.removeEventListener('keydown', go); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'ip-cloud', css, validate, keys, mount,
    demo: {},
    meta: { id: 'ip-cloud', colour: '#0369A1', tier: 'medium', name: t2('Who looks after what?', 'क्या कौन सँभाले?'), about: t2('Switch between own computers, IaaS, PaaS and SaaS and see the layers change hands.', 'अपने कंप्यूटर, IaaS, PaaS और SaaS बदलो और देखो कौन सी परत किसके हाथ जाती है।'), subjects: 'informatics practices 11, computer science 11 (emerging trends)',
      config: '{}', targets: ['model:<id>'], events: ['model:<id>'], notes: 'A simplified five layer picture.' },
  });
})();
