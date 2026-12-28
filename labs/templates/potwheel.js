// Template: On the potter’s wheel. Holes make a strainer; a tiny pot is a miniature; a rim narrower than the belly with a pinched neck stores; a rim at least as wide as the belly is an open bowl.
// Config: { goals: [1-4 of 'jar'|'bowl'|'strainer'|'miniature'] }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const isBi = (x) => x && typeof x.en === 'string' && x.en.trim() && typeof x.hi === 'string' && x.hi.trim();

  const AT = ['rim', 'neck', 'belly', 'foot'], Y = [50, 90, 160, 228];
  const NAMES = { rim: t2('rim', 'मुँह'), neck: t2('neck', 'गर्दन'), belly: t2('belly', 'पेट'), foot: t2('foot', 'तला') };
  const KIND = { jar: t2('a storing jar', 'सामान रखने का घड़ा'), bowl: t2('an open bowl', 'खुला कटोरा'), strainer: t2('a perforated straining pot', 'छेद वाला छानने का बर्तन'), miniature: t2('a miniature vessel', 'नन्हा बर्तन'), other: t2('no clear type yet', 'अभी कोई साफ़ क़िस्म नहीं') };
  const kind = (w, holes, small) => (holes ? 'strainer' : small ? 'miniature' : w.neck < w.belly && w.rim < w.belly ? 'jar' : w.rim >= w.belly ? 'bowl' : 'other');
  function validate(c) {
    if (!c || !Array.isArray(c.goals) || !c.goals.length || c.goals.length > 4 || Object.keys(c).length !== 1) return ['goals: 1 to 4'];
    return c.goals.every((g) => g !== 'other' && KIND[g]) ? [] : ['goals: jar, bowl, strainer, miniature'];
  }
  const keys = (c) => ({ targets: [...AT.flatMap((a) => ['wider:' + a, 'narrower:' + a]), 'wider:*', 'narrower:*', 'holes', 'size', 'check'], events: ['changed', ...Object.keys(KIND).map((k) => 'shape:' + k), ...((c && c.goals) || []).map((g) => 'goal:' + g), 'all-goals'] });
  function scene(c, api, T, t) {
    const w = { rim: 3, neck: 3, belly: 3, foot: 3 };
    let holes = false, small = false, note = '';
    const done = new Set();
    return {
      html() {
        const g = c.goals.find((x) => !done.has(x)), k = small ? 0.45 : 1, x = AT.map((a) => w[a] * 17);
        const side = (s) => [`${180 + s * x[0]} ${Y[0]}`, `Q${180 + s * x[1]} ${Y[0] + 12} ${180 + s * x[1]} ${Y[1]}`, `C${180 + s * x[2]} ${Y[1] + 20} ${180 + s * x[2]} ${Y[2] - 30} ${180 + s * x[2]} ${Y[2]}`, `C${180 + s * x[2]} ${Y[2] + 30} ${180 + s * x[3]} ${Y[3] - 30} ${180 + s * x[3]} ${Y[3]}`];
        const r = side(1), l = side(-1);
        const body = `M${l[0]} L${r[0]} ${r.slice(1).join(' ')} L${180 - x[3]} ${Y[3]} C${180 - x[3]} ${Y[3] - 30} ${180 - x[2]} ${Y[2] + 30} ${180 - x[2]} ${Y[2]} C${180 - x[2]} ${Y[2] - 30} ${180 - x[2]} ${Y[1] + 20} ${180 - x[1]} ${Y[1]} Q${180 - x[1]} ${Y[0] + 12} ${180 - x[0]} ${Y[0]} Z`;
        const dots = holes ? [120, 140, 160, 180, 200].flatMap((y) => [-2, -1, 0, 1, 2].map((i) => `<circle cx="${180 + i * x[2] * 0.3}" cy="${y}" r="3.5" fill="#1C1B1A"/>`)).join('') + `<ellipse cx="180" cy="${Y[3] - 6}" rx="${x[3] * 0.6}" ry="6" fill="#1C1B1A"/>` : '';
        const arrows = AT.map((a, i) => `<g data-key="narrower:${a}" role="button" tabindex="0" aria-label="${t('Narrower at', 'पतला करो:')} ${T(NAMES[a])}"><circle cx="28" cy="${Y[i]}" r="19" fill="#FFFDF9" stroke="#5C5046" stroke-width="2"/><path d="M20 ${Y[i]}h16" stroke="#1C1B1A" stroke-width="3"/></g><g data-key="wider:${a}" role="button" tabindex="0" aria-label="${t('Wider at', 'चौड़ा करो:')} ${T(NAMES[a])}"><circle cx="332" cy="${Y[i]}" r="19" fill="#FFFDF9" stroke="#5C5046" stroke-width="2"/><path d="M324 ${Y[i]}h16M332 ${Y[i] - 8}v16" stroke="#1C1B1A" stroke-width="3"/></g>`).join('');
        const labels = AT.map((a, i) => `<text x="54" y="${Y[i] + 5}" font-size="13" font-weight="700" fill="#1C1B1A">${T(NAMES[a])}</text>`).join('');
        return `<p class="pwh-goal">${g ? t('Make', 'बनाओ') + ' ' + T(KIND[g]) : t('All vessels made. Try any shape.', 'सारे बर्तन बन गए। कोई भी आकार आज़माओ।')}</p>
          <svg viewBox="0 0 360 270" role="group" aria-label="${t('Pot on the wheel, a sketch', 'चाक पर बर्तन, एक स्केच')}"><rect width="360" height="270" fill="#EDE3D3"/><ellipse cx="180" cy="244" rx="92" ry="14" fill="#5C5046"/><path class="pwh-spin" d="M92 244a88 11 0 0 0 176 0" fill="none" stroke="#FFFDF9" stroke-width="3" stroke-dasharray="14 18"/><g transform="translate(${180 * (1 - k)} ${228 * (1 - k)}) scale(${k})"><path d="${body}" fill="#B5651D" stroke="#5C2E0E" stroke-width="3"/>${dots}</g>${arrows}${labels}</svg>
          <div class="pwh-row"><button type="button" data-key="holes" aria-pressed="${holes}">${holes ? t('Close the holes', 'छेद बंद करो') : t('Punch holes', 'छेद करो')}</button><button type="button" data-key="size" aria-pressed="${small}">${small ? t('Make it full size', 'पूरा साइज़ करो') : t('Make it tiny', 'नन्हा बनाओ')}</button><button type="button" data-key="check">${t('What is it?', 'यह क्या बना?')}</button></div>
          <p class="pwh-note" aria-live="polite">${note || t('Use − and + beside each height.', 'हर ऊँचाई के पास − और + दबाओ।')}</p>`;
      },
      act(key) {
        if (key === 'holes') { holes = !holes; note = ''; return ['changed']; }
        if (key === 'size') { small = !small; note = ''; return ['changed']; }
        if (key === 'check') {
          const kd = kind(w, holes, small), g = c.goals.find((x) => !done.has(x)), out = ['shape:' + kd];
          note = t('This is', 'यह है') + ' ' + T(KIND[kd]) + '.';
          if (g && g === kd) { done.add(g); out.push('goal:' + g); api.record(api.t(KIND[kd])); if (done.size === c.goals.length) { api.celebrate(); out.push('all-goals'); } }
          return out;
        }
        const [dir, a] = key.split(':'), n = (w[a] || 0) + (dir === 'wider' ? 1 : -1);
        if (!w[a] || n < 1 || n > 5) return null;
        w[a] = n; note = ''; return ['changed'];
      },
    };
  }
  const css = `
.pwh { display: flex; flex-direction: column; gap: 10px; padding: 10px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.pwh > * { flex: 0 0 auto; }
.pwh svg { display: block; width: 100%; max-width: 420px; margin: 0 auto; border-radius: 16px; }
.pwh [data-key] { cursor: pointer; }
.pwh button { min-height: 44px; min-width: 44px; padding: 8px 12px; border-radius: 14px; border: 2px solid var(--line); background: var(--surface); color: var(--ink); font: inherit; font-weight: 700; cursor: pointer; }
.pwh-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.pwh-goal { margin: 0; font-weight: 800; }
.pwh-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.pwh-spin { animation: pwh-spin .8s linear infinite; } @keyframes pwh-spin { to { stroke-dashoffset: -32; } }
@media (prefers-reduced-motion: reduce) { .pwh-spin { animation: none; } }`;
  function mount(root, c, api) {
    const T = (x) => esc(api.t(x)), t = (en, hi) => T({ en, hi });
    const view = scene(c, api, T, t);
    const draw = () => { root.innerHTML = `<div class="pwh">${view.html()}</div>`; };
    const press = (el) => {
      const k = el.getAttribute('data-key');
      if (!api.allowed(k)) { api.nudge(k); return; }
      const out = view.act(k);
      if (!out) return;
      draw(); out.forEach((e) => api.emit(e));
      const f = [...root.querySelectorAll('[data-key]')].find((x) => x.getAttribute('data-key') === k);
      if (f && f.focus) f.focus({ preventScroll: true });
    };
    const click = (ev) => { const b = ev.target.closest('[data-key]'); if (b && root.contains(b)) press(b); };
    const keydown = (ev) => { const b = ev.target.closest('g[data-key]'); if (b && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); press(b); } };
    root.addEventListener('click', click); root.addEventListener('keydown', keydown); draw();
    return { destroy() { root.removeEventListener('click', click); root.removeEventListener('keydown', keydown); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'potwheel', css, validate, keys, mount,
    demo: { goals: ['jar', 'bowl'] },
    meta: {
      id: 'potwheel', colour: '#B42318', tier: 'mid', name: t2('On the potter’s wheel', 'कुम्हार के चाक पर'),
      about: t2('Widen or narrow a pot at four heights, punch holes, and see what kind of vessel results.', 'बर्तन को चार ऊँचाइयों पर चौड़ा या पतला करो, छेद करो और देखो कैसा बर्तन बना।'),
      subjects: 'fine art 6–12 (pottery), history (Harappan craft)',
      config: "{ goals: [1-4 of 'jar'|'bowl'|'strainer'|'miniature'] }",
      targets: ['wider:rim|neck|belly|foot', 'narrower:rim|neck|belly|foot', 'holes', 'size', 'check'], events: ['changed', 'shape:<kind>', 'goal:<kind>', 'all-goals'],
      notes: 'Holes make a strainer; a tiny pot is a miniature; a rim narrower than the belly with a pinched neck stores; a rim at least as wide as the belly is an open bowl.',
    },
  });
})();
