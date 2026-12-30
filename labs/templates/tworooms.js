// Template: Two rooms. Room A and room B start exactly alike. The child taps things in room B to change them and then
// runs the test. Rule: only the factor under study differs = fair test; it differs with others = mixed (cannot tell
// which caused the result); it does not differ = nothing to compare. Config:
//   { factors: [{ id, icon: 'noise'|'light'|'sleep'|'phone', label: {en,hi}, a: {en,hi}, b: {en,hi} }] (3-4), iv: id, outcome: {en,hi} }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const bi = (x) => x && typeof x.en === 'string' && typeof x.hi === 'string';
  const ICON = {
    noise: (on) => `<path d="M0 8h7l9-8v28l-9-8H0z" fill="#E3EEF9" stroke="#1C1B1A" stroke-width="2"/>${on ? '<path d="M22 6q6 8 0 16M28 2q10 12 0 24" fill="none" stroke="#B42318" stroke-width="2.5"/>' : ''}`,
    light: (on) => `<circle cx="14" cy="11" r="10" fill="${on ? '#E8702A' : '#E7E1D6'}" stroke="#1C1B1A" stroke-width="2"/><path d="M10 22h8M11 27h6" stroke="#1C1B1A" stroke-width="2"/>`,
    sleep: (on) => `<path d="M0 26V6M0 18h30v8M6 14h8" fill="none" stroke="#1C1B1A" stroke-width="2.5"/>${on ? '<path d="M20 2h8l-8 9h8" fill="none" stroke="#C2410C" stroke-width="2.5"/>' : '<path d="M18 4h12v10H18z" fill="#EFE9FB" stroke="#6D28D9" stroke-width="2"/>'}`,
    phone: (on) => `<rect x="6" y="0" width="17" height="28" rx="4" fill="${on ? '#0369A1' : '#FFFDF9'}" stroke="#1C1B1A" stroke-width="2"/>${on ? '' : '<path d="M0 0l30 28" stroke="#B42318" stroke-width="3"/>'}`
  };
  function validate(c) {
    if (!c || !Array.isArray(c.factors) || c.factors.length < 3 || c.factors.length > 4 || !bi(c.outcome)) return ['factors (3-4) and outcome {en,hi}'];
    if (!c.factors.every((f) => f && f.id && ICON[f.icon] && bi(f.label) && bi(f.a) && bi(f.b))) return ['each factor: id, icon noise|light|sleep|phone, label, a, b'];
    return c.factors.some((f) => f.id === c.iv) ? [] : ['iv must be a factor id'];
  }
  const keys = (c) => ({ targets: [...(c.factors || []).map((f) => 'f:' + f.id), 'f:*', 'test'], events: ['changed', 'tested', 'tested:fair', 'tested:mixed', 'tested:same'] });
  const css = `
.tr { display: flex; flex-direction: column; gap: 8px; padding: 8px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.tr > * { flex: 0 0 auto; }
.tr svg { width: 100%; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 16px; } .tr g[data-key] { cursor: pointer; }
.tr button { min-height: 44px; border-radius: 12px; border: 1.5px solid #0F766E; background: #0F766E; color: #fff; font: inherit; font-weight: 800; cursor: pointer; }
.tr-note { margin: 0; padding: 8px 10px; border-radius: 12px; background: var(--sunk); font-size: 14px; font-weight: 700; }`;
  const W = { fair: t2('Fair test. Only one thing differs, so a change in the result can be linked to it.', 'निष्पक्ष टेस्ट। सिर्फ़ एक चीज़ अलग है, इसलिए नतीजे का फ़र्क़ उससे जोड़ा जा सकता है।'), mixed: t2('Mixed up. More than one thing differs, so you cannot tell which one changed the result.', 'घालमेल। एक से ज़्यादा चीज़ें अलग हैं, इसलिए पता नहीं चलेगा कि नतीजा किससे बदला।'), same: t2('Nothing to compare. The thing you are studying is the same in both rooms.', 'तुलना को कुछ नहीं। जिसका असर देखना है, वह दोनों कमरों में एक सा है।') };
  function mount(root, c, api) {
    const T = (x) => esc(api.t(x));
    const S = { b: {}, res: null };
    const room = (x, name, side) => `<rect x="${x}" y="24" width="152" height="${c.factors.length * 54 + 10}" rx="12" fill="${side ? '#FBF1D3' : '#E3EEF9'}" stroke="#E7E1D6"/><text x="${x + 76}" y="16" font-size="14" font-weight="800" text-anchor="middle" fill="#1C1B1A">${T(name)}</text>`
      + c.factors.map((f, i) => { const on = side && S.b[f.id], y = 32 + i * 54; return `<g ${side ? `data-key="f:${esc(f.id)}" role="button" tabindex="0"` : ''}><rect x="${x + 6}" y="${y}" width="140" height="48" rx="10" fill="#FFFDF9" stroke="${on ? '#C2410C' : '#E7E1D6'}" stroke-width="${on ? 3 : 1.5}"/><g transform="translate(${x + 14} ${y + 10})">${ICON[f.icon](!on)}</g><text x="${x + 52}" y="${y + 21}" font-size="13" font-weight="700" fill="#1C1B1A">${T(f.label)}</text><text x="${x + 52}" y="${y + 38}" font-size="13" fill="#1C1B1A">${T(on ? f.b : f.a)}</text></g>`; }).join('');
    function draw() {
      root.innerHTML = `<div class="tr"><svg viewBox="0 0 320 ${c.factors.length * 54 + 40}">${room(4, t2('Room A', 'कमरा A'), false)}${room(164, t2('Room B: tap to change', 'कमरा B: टैप करो'), true)}</svg>
        <button type="button" data-key="test">${T(t2('Run the test', 'टेस्ट चलाओ'))}: ${T(c.outcome)}</button>
        <p class="tr-note" aria-live="polite">${S.res ? T(W[S.res]) : T(t2('Set up room B, then run the test.', 'कमरा B सजाओ, फिर टेस्ट चलाओ।'))}</p></div>`;
    }
    const act = (ev) => {
      if (ev.type === 'keydown' && ev.key !== 'Enter' && ev.key !== ' ') return;
      const b = ev.target.closest('[data-key]'); if (!b) return;
      if (ev.type === 'keydown') { if (b.tagName === 'BUTTON') return; ev.preventDefault(); }
      const k = b.getAttribute('data-key');
      if (!api.allowed(k)) { api.nudge(k); return; }
      const out = [];
      if (k === 'test') { const d = c.factors.filter((f) => S.b[f.id]).map((f) => f.id); S.res = !d.includes(c.iv) ? 'same' : d.length === 1 ? 'fair' : 'mixed'; out.push('tested', 'tested:' + S.res); api.record(S.res); }
      else { const id = k.slice(2); S.b[id] = !S.b[id]; S.res = null; out.push('changed'); }
      draw(); out.forEach((e) => api.emit(e));
    };
    root.addEventListener('click', act); root.addEventListener('keydown', act); draw();
    return { destroy() { root.removeEventListener('click', act); root.removeEventListener('keydown', act); root.innerHTML = ''; } };
  }
  const demo = { iv: 'noise', outcome: t2('words remembered', 'याद रहे शब्द'), factors: [{ id: 'noise', icon: 'noise', label: t2('Noise', 'शोर'), a: t2('quiet', 'शांति'), b: t2('loud', 'तेज़') }, { id: 'light', icon: 'light', label: t2('Lamp', 'बत्ती'), a: t2('bright', 'तेज़'), b: t2('dim', 'धीमी') }, { id: 'sleep', icon: 'sleep', label: t2('Sleep', 'नींद'), a: t2('8 hours', '8 घंटे'), b: t2('4 hours', '4 घंटे') }] };
  NCA_T.register({ id: 'tworooms', css, validate, keys, mount, demo, meta: { id: 'tworooms', colour: '#0369A1', tier: 'medium', name: t2('Two rooms', 'दो कमरे'), about: t2('Set up two rooms and see whether the test is fair.', 'दो कमरे सजाओ और देखो कि टेस्ट निष्पक्ष है या नहीं।'), subjects: 'psychology 11–12, science fair tests', config: '{ factors: [{ id, icon, label, a, b }] (3-4), iv, outcome }', targets: ['f:*', 'test'], events: ['changed', 'tested', 'tested:fair', 'tested:mixed', 'tested:same'], notes: 'Judges the design only; it invents no result numbers.' } });
})();
