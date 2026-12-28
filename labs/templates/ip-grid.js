// Template: Share the job. A large task of equal parts is split among grid nodes; time falls as nodes join, plus a
// fixed cost of 1 hour per node for sending and collecting. Config: { parts: 12-240 (one part takes 1 hour), max: 4-12 }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  function validate(c) { return c && Number.isInteger(c.parts) && c.parts >= 12 && c.parts <= 240 && Number.isInteger(c.max) && c.max >= 4 && c.max <= 12 ? [] : ['parts 12-240, max 4-12']; }
  function keys(c) { return { targets: ['join', 'leave', 'again'], events: [...Array.from({ length: c.max }, (_, i) => 'nodes:' + (i + 1)), 'full'] }; }
  const css = `
.ipgrid > * { flex: 0 0 auto; }
.ipgrid { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.ipgrid svg { width: 100%; max-width: 420px; align-self: center; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; }
.ipgrid svg [data-key] { cursor: pointer; }
.ipgrid svg [data-key]:focus-visible { outline: 3px solid #0F766E; }
.ipgrid button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 6px 12px; font: inherit; font-weight: 700; cursor: pointer; }
.ipgrid button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.ipgrid-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.ipgrid-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
@media (prefers-reduced-motion: reduce) { .ipgrid * { animation: none !important; transition: none !important; } }
`;

  function mount(root, c, api) {
    const t = (x) => esc(api.t(x));
    let dead = false, note = null;
    const say = (x) => { note = x; };
    const btn = (key, label, on) => `<button type="button" data-key="${key}"${on === undefined ? '' : ` aria-pressed="${on}"`}>${label}</button>`;
    const hot = (key, label) => `data-key="${key}" role="button" tabindex="0" aria-label="${t(label)}"`;
    const txt = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.s || 14}" font-weight="${o.w || 700}" text-anchor="${o.a || 'middle'}" fill="${o.f || '#1C1B1A'}">${typeof s === 'string' ? esc(s) : t(s)}</text>`;
    const view = (h, label, body, buttons, first) => `<div class="ipgrid"><svg viewBox="0 0 340 ${h}" role="group" aria-label="${t(label)}">${body}</svg>${buttons}<p class="ipgrid-note" aria-live="polite">${t(note || first)}</p></div>`;
    let n = 1;
    const time = (k) => Math.ceil(c.parts / k) + (k > 1 ? k : 0);
    function render() {
      const node = (i) => { const x = 14 + (i % 4) * 82, y = 26 + Math.floor(i / 4) * 66, on = i < n; return `<rect x="${x}" y="${y}" width="58" height="36" rx="5" fill="${on ? '#E3EEF9' : '#FFFDF9'}" stroke="${on ? '#0369A1' : '#E7E1D6'}" stroke-width="2.5"/><rect x="${x + 20}" y="${y + 36}" width="18" height="8" fill="${on ? '#0369A1' : '#E7E1D6'}"/>` + (on ? txt(x + 29, y + 23, String(Math.ceil(c.parts / n)), { s: 15 }) : ''); };
      const h = 26 + Math.ceil(c.max / 4) * 66, w = (300 * time(n)) / time(1);
      const body = txt(170, 18, t2('number on a screen = parts that computer does', 'स्क्रीन की संख्या = उस कंप्यूटर के हिस्से'), { s: 12 }) + Array.from({ length: c.max }, (_, i) => node(i)).join('') +
        txt(20, h + 14, t2(`time: ${time(n)} hours`, `समय: ${time(n)} घंटे`), { s: 15, a: 'start' }) + `<rect x="20" y="${h + 24}" width="${w}" height="18" rx="6" fill="#E8702A" style="transition:width .5s"/>`;
      return view(h + 54, t2('Computers in a grid', 'ग्रिड के कंप्यूटर'), body,
        `<div class="ipgrid-row">${btn('join', t(t2('A computer joins', 'एक कंप्यूटर जुड़े')))}${btn('leave', t(t2('A computer leaves', 'एक कंप्यूटर हटे')))}${btn('again', t(t2('Start again', 'फिर से')))}</div>`,
        t2(`One computer must do all ${c.parts} parts, one hour each.`, `एक कंप्यूटर को सारे ${c.parts} हिस्से करने हैं, हर एक 1 घंटे का।`));
    }
    function act(k) {
      if (k === 'again') { n = 1; say(null); return []; }
      if (k === 'join' && n >= c.max) { say(t2('No more computers are free.', 'और कोई कंप्यूटर ख़ाली नहीं।')); return ['full']; }
      n = Math.max(1, Math.min(c.max, n + (k === 'join' ? 1 : -1)));
      say(t2(`${n} computers: ${Math.ceil(c.parts / n)} hours of work each${n > 1 ? ` and ${n} hours to send parts and collect answers` : ''}.`, `${n} कंप्यूटर: हर एक का ${Math.ceil(c.parts / n)} घंटे काम${n > 1 ? `, और हिस्से भेजने व जवाब जोड़ने के ${n} घंटे` : ''}।`));
      api.record(`${n} nodes: ${time(n)} hours`); return ['nodes:' + n];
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
    id: 'ip-grid', css, validate, keys, mount,
    demo: { parts: 120, max: 8 },
    meta: { id: 'ip-grid', colour: '#C2410C', tier: 'medium', name: t2('Share the job on a grid', 'ग्रिड पर काम बाँटो'), about: t2('Add computers to a grid and watch a large task finish sooner, with a small cost for sharing.', 'ग्रिड में कंप्यूटर जोड़ो और बड़े काम को जल्दी होते देखो, बाँटने की थोड़ी क़ीमत के साथ।'), subjects: 'informatics practices 11, computer science 11 (emerging trends)',
      config: '{ parts: 12-240, max: 4-12 }', targets: ['join', 'leave', 'again'], events: ['nodes:<n>', 'full'], notes: 'Model: equal parts, 1 hour each, plus 1 hour per node for sharing.' },
  });
})();
