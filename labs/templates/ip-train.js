// Template: Teach a spam filter. Messages are dots on a graph (exclamation marks across, links up). The child adds
// labelled examples; the filter gives each test message the label of the nearest example, so more varied examples
// make fewer mistakes. Config: { train: [ {x:0-10, y:0-10, spam:bool} × 4-10 ], test: [ same × 4-10 ] }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const pt = (p) => p && p.x >= 0 && p.x <= 10 && p.y >= 0 && p.y <= 10 && typeof p.spam === 'boolean';
  function validate(c) {
    if (!c || !Array.isArray(c.train) || c.train.length < 4 || c.train.length > 10 || !c.train.every(pt)) return ['train: 4 to 10 points {x, y, spam}'];
    if (!Array.isArray(c.test) || c.test.length < 4 || c.test.length > 10 || !c.test.every(pt)) return ['test: 4 to 10 points'];
    return c.train[0].spam === c.train[1].spam ? ['train: the first two need different labels'] : [];
  }
  function keys(c) { return { targets: ['add', 'run', 'again'], events: [...c.train.slice(2).map((_, i) => 'examples:' + (i + 3)), 'full', 'tested', 'right'] }; }
  const css = `
.iptrain > * { flex: 0 0 auto; }
.iptrain { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.iptrain svg { width: 100%; max-width: 420px; align-self: center; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; }
.iptrain svg [data-key] { cursor: pointer; }
.iptrain svg [data-key]:focus-visible { outline: 3px solid #0F766E; }
.iptrain button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 6px 12px; font: inherit; font-weight: 700; cursor: pointer; }
.iptrain button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.iptrain-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.iptrain-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
@media (prefers-reduced-motion: reduce) { .iptrain * { animation: none !important; transition: none !important; } }
`;

  function mount(root, c, api) {
    const t = (x) => esc(api.t(x));
    let dead = false, note = null;
    const say = (x) => { note = x; };
    const btn = (key, label, on) => `<button type="button" data-key="${key}"${on === undefined ? '' : ` aria-pressed="${on}"`}>${label}</button>`;
    const hot = (key, label) => `data-key="${key}" role="button" tabindex="0" aria-label="${t(label)}"`;
    const txt = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.s || 14}" font-weight="${o.w || 700}" text-anchor="${o.a || 'middle'}" fill="${o.f || '#1C1B1A'}">${typeof s === 'string' ? esc(s) : t(s)}</text>`;
    const view = (h, label, body, buttons, first) => `<div class="iptrain"><svg viewBox="0 0 340 ${h}" role="group" aria-label="${t(label)}">${body}</svg>${buttons}<p class="iptrain-note" aria-live="polite">${t(note || first)}</p></div>`;
    let n = 2, run = false;
    const X = (v) => 40 + v * 28, Y = (v) => 232 - v * 20;
    const guess = (p) => c.train.slice(0, n).reduce((b, q) => { const d = (p.x - q.x) ** 2 + (p.y - q.y) ** 2; return d < b.d ? { d, s: q.spam } : b; }, { d: 1e9 }).s;
    const wrong = () => c.test.filter((p) => guess(p) !== p.spam).length;
    const mark = (p, fill, st) => (p.spam ? `<rect x="${X(p.x) - 7}" y="${Y(p.y) - 7}" width="14" height="14" rx="2" fill="${fill}" stroke="${st}" stroke-width="2.5"/>` : `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="8" fill="${fill}" stroke="${st}" stroke-width="2.5"/>`);
    function render() {
      const body = `<path d="M40 24V232H326" fill="none" stroke="#1C1B1A" stroke-width="2"/>` + txt(183, 252, t2('exclamation marks (!) in the message', 'मैसेज में ! के निशान'), { s: 12 }) + txt(48, 20, t2('links', 'लिंक'), { s: 12, a: 'start' }) +
        c.train.slice(0, n).map((p) => mark(p, p.spam ? '#B42318' : '#0F766E', '#1C1B1A')).join('') +
        (run ? c.test.map((p) => { const g = guess(p); return mark({ ...p, spam: g }, '#FFFDF9', g ? '#B42318' : '#0F766E') + (g === p.spam ? '' : txt(X(p.x) + 14, Y(p.y) + 5, '✗', { s: 18, f: '#B42318' })); }).join('') : '') +
        txt(20, 274, t2('■ spam   ● not spam   hollow = test message', '■ स्पैम   ● स्पैम नहीं   खोखला = टेस्ट मैसेज'), { s: 12, a: 'start' });
      return view(286, t2('A graph of example messages', 'उदाहरण मैसेज का ग्राफ़'), body,
        `<div class="ipt-row iptrain-row">${btn('add', t(t2('Add a training example', 'एक ट्रेनिंग उदाहरण जोड़ो')))}${btn('run', t(t2('Test the filter', 'फ़िल्टर जाँचो')))}${btn('again', t(t2('Start again', 'फिर से')))}</div>`,
        t2('The filter knows only two examples. Test it.', 'फ़िल्टर को सिर्फ़ दो उदाहरण पता हैं। उसे जाँचो।'));
    }
    function act(k) {
      if (k === 'again') { n = 2; run = false; say(null); return []; }
      if (k === 'add') {
        if (n >= c.train.length) { say(t2('All the examples are in.', 'सारे उदाहरण जुड़ चुके हैं।')); return ['full']; }
        n++; const p = c.train[n - 1];
        say(p.spam ? t2('Added one more spam example. The filter learns from it.', 'एक और स्पैम उदाहरण जुड़ा। फ़िल्टर इससे सीखता है।') : t2('Added one more good message. The filter learns from it.', 'एक और सही मैसेज जुड़ा। फ़िल्टर इससे सीखता है।'));
        return ['examples:' + n];
      }
      run = true; const w = wrong(), tot = c.test.length;
      say(t2(`With ${n} examples the filter got ${tot - w} of ${tot} test messages right.`, `${n} उदाहरणों से फ़िल्टर ने ${tot} में से ${tot - w} टेस्ट मैसेज सही पहचाने।`));
      api.record(`examples ${n}: ${tot - w} of ${tot}`); return w ? ['tested'] : ['tested', 'right'];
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
    id: 'ip-train', css, validate, keys, mount,
    demo: { train: [{ x: 1, y: 1, spam: false }, { x: 9, y: 8, spam: true }, { x: 7, y: 2, spam: true }, { x: 2, y: 6, spam: false }, { x: 4, y: 7, spam: true }, { x: 4, y: 2, spam: false }], test: [{ x: 8, y: 2, spam: true }, { x: 2, y: 5, spam: false }, { x: 4, y: 8, spam: true }, { x: 4, y: 1, spam: false }, { x: 8, y: 7, spam: true }, { x: 2, y: 1, spam: false }] },
    meta: { id: 'ip-train', colour: '#6D28D9', tier: 'medium', name: t2('Teach a spam filter', 'स्पैम फ़िल्टर सिखाओ'), about: t2('Add labelled examples and see the filter make fewer mistakes on new messages.', 'लेबल वाले उदाहरण जोड़ो और देखो कि नए मैसेज पर फ़िल्टर की ग़लतियाँ घटती हैं।'), subjects: 'informatics practices 11, computer science 11 (emerging trends)',
      config: '{ train: [{x,y,spam}] (4-10), test: [{x,y,spam}] (4-10) }', targets: ['add', 'run', 'again'], events: ['examples:<n>', 'full', 'tested', 'right'], notes: 'Model rule: the nearest training example decides the label.' },
  });
})();
