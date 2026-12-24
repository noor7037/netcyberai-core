// Template: Doubling every two years. A model chip starts with a number of transistors. Each press moves two years on and
// doubles it (Moore's law). The child can also show the line that only adds the same number each time, and compare.
// Config: { start: 1000-10000 (whole), steps: 3-8 }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const isText = (x) => x && x.en && x.hi;
  const isId = (x) => typeof x === 'string' && /^[a-z]+$/.test(x);
  function validate(c) {
    const e = [];
    if (!c || !Number.isInteger(c.start) || c.start < 1000 || c.start > 10000) e.push('start: a whole number 1000-10000');
    if (!c || !Number.isInteger(c.steps) || c.steps < 3 || c.steps > 8) e.push('steps: 3 to 8');
    return e;
  }
  function keys(c) {
    return { targets: ['wait', 'compare', 'again'], events: [...Array.from({ length: c.steps }, (_, i) => 'step:' + (i + 1)), 'compared', 'end'] };
  }
  const css = `
.ipmoore > * { flex: 0 0 auto; }
.ipmoore { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.ipmoore button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 6px 12px; font: inherit; font-weight: 700; cursor: pointer; }
.ipmoore button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.ipmoore-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; align-items: center; }
.ipmoore-board { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 12px 10px; color: #1C1B1A; overflow-wrap: anywhere; }
.ipmoore-board p { margin: 4px 0; }
.ipmoore-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.ipmoore-note.ok { background: #E4F3EA; color: #1C1B1A; } .ipmoore-note.no { background: #FBE6E3; color: #1C1B1A; }
.ipmoore-bar { height: 14px; border-radius: 8px; transition: width .4s; min-width: 3px; }
@media (prefers-reduced-motion: reduce) { .ipmoore * { animation: none !important; transition: none !important; } }`;

  function mount(root, c, api) {
    const t = (x) => esc(api.t(x));
    let dead = false, note = null, cls = '';
    const btn = (key, html, extra) => `<button type="button" data-key="${esc(key)}" ${extra || ''}>${html}</button>`;
    const say = (x, k) => { note = x; cls = k || ''; };
    const noteBox = (first) => `<p class="ipmoore-note ${cls}" aria-live="polite">${t(note || first)}</p>`;
    let n = 0, both = false;
    const fmt = (x) => x.toLocaleString('en-IN');
    function view() {
      const d = (i) => c.start * 2 ** i, a = (i) => c.start * (i + 1), max = d(c.steps);
      const rows = Array.from({ length: n + 1 }, (_, i) => `<p><b>${t(t2('After', 'बाद में'))} ${i * 2} ${t(t2('years', 'साल'))}</b></p>
        <p>${t(t2('Doubling', 'दोगुना'))}: ${fmt(d(i))}</p><div class="ipmoore-bar" style="width:${(100 * d(i)) / max}%;background:#0F766E"></div>
        ${both ? `<p>${t(t2('Adding the same', 'बराबर जोड़ना'))}: ${fmt(a(i))}</p><div class="ipmoore-bar" style="width:${(100 * a(i)) / max}%;background:#E8702A"></div>` : ''}`).join('');
      return `<div class="ipmoore"><div class="ipmoore-board"><p><b>${t(t2('Transistors on one chip', 'एक चिप पर ट्रांज़िस्टर'))}</b></p>${rows}</div>
        <div class="ipmoore-row">${btn('wait', t(t2('Wait 2 years', '2 साल आगे')))}${btn('compare', t(t2('Show plain adding', 'सिर्फ़ जोड़ वाली लाइन दिखाओ')), `aria-pressed="${both}"`)}${btn('again', t(t2('Start again', 'फिर से')))}</div>
        ${noteBox(t2('Before you press, say the next number out loud.', 'दबाने से पहले अगली संख्या ज़ोर से बोलो।'))}</div>`;
    }
    function act(k) {
      if (k === 'again') { n = 0; both = false; say(null); return []; }
      if (k === 'compare') { both = true; say(t2('Plain adding grows by the same step. Doubling pulls further ahead each time.', 'सिर्फ़ जोड़ने में हर बार बराबर बढ़ता है। दोगुना होने में फ़र्क़ हर बार बड़ा होता जाता है।')); return ['compared']; }
      if (n >= c.steps) { say(t2('This model stops here.', 'यह मॉडल यहीं रुकता है।'), 'no'); return ['end']; }
      n++;
      say(t2(`Two more years: ${fmt(c.start * 2 ** (n - 1))} × 2 = ${fmt(c.start * 2 ** n)}.`, `दो साल और: ${fmt(c.start * 2 ** (n - 1))} × 2 = ${fmt(c.start * 2 ** n)}।`), 'ok'); api.record('years ' + n * 2);
      return ['step:' + n];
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
    id: 'ip-moore', css, validate, keys, mount,
    demo: { start: 2000, steps: 5 },
    meta: {
      id: 'ip-moore', colour: '#0F766E', tier: 'light', name: t2('Doubling every two years', 'हर दो साल में दोगुना'),
      about: t2('Move a chip forward two years at a time and compare doubling with plain adding.', 'चिप को दो-दो साल आगे बढ़ाओ और दोगुना होने की तुलना सिर्फ़ जोड़ने से करो।'),
      subjects: 'informatics practices 11, computer science 11 (Moore\'s law)',
      config: '{ start: 1000-10000, steps: 3-8 }',
      targets: ['wait', 'compare', 'again'],
      events: ['step:<n>', 'compared', 'end'],
      notes: 'A model: exact doubling every two years.',
    },
  });
})();
