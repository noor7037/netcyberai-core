// Template: Waiting room. The child picks who else is in a drawn room, lets smoke come in, and sees how many in a
// hundred reported it, using the percentages given in the config (published study results). Config:
//   { source: {en,hi}, conditions: [{ id, label: {en,hi}, others: 0-2, idle: boolean, percent: 0-100 }] (2-4) }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const bi = (x) => x && typeof x.en === 'string' && typeof x.hi === 'string';
  const validate = (c) => (c && bi(c.source) && Array.isArray(c.conditions) && c.conditions.length >= 2 && c.conditions.length <= 4 && c.conditions.every((k) => k && k.id && bi(k.label) && [0, 1, 2].includes(k.others) && typeof k.idle === 'boolean' && Number.isInteger(k.percent) && k.percent >= 0 && k.percent <= 100) ? [] : ['config: source, 2-4 conditions of {id,label,others 0-2,idle,percent}']);
  const keys = (c) => ({ targets: [...(c.conditions || []).map((k) => 'c:' + k.id), 'c:*', 'smoke'], events: ['picked', 'ran', ...(c.conditions || []).map((k) => 'ran:' + k.id), 'ran:all'] });
  const css = `
.sm { display: flex; flex-direction: column; gap: 8px; padding: 8px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.sm > * { flex: 0 0 auto; }
.sm svg { width: 100%; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 16px; }
.sm button { min-height: 44px; border-radius: 12px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 4px 10px; font: inherit; font-weight: 700; cursor: pointer; }
.sm button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.sm .sm-go { background: #0F766E; border-color: #0F766E; color: #fff; }
.sm-row { display: flex; flex-wrap: wrap; gap: 6px; } .sm-row button { flex: 1 1 90px; }
.sm-note { margin: 0; font-size: 13px; font-weight: 600; }
.sm-puff { animation: sm-up 2.4s ease-in-out infinite; } @keyframes sm-up { 0% { opacity: 0; transform: translate(0, 0); } 40% { opacity: .9; } 100% { opacity: 0; transform: translate(34px, -16px); } }`;
  const person = (x, col, idle) => `<g stroke="${col}" stroke-width="3" fill="none" stroke-linecap="round"><circle cx="${x}" cy="70" r="9" fill="#FFFDF9"/><path d="M${x} 79v24M${x - 11} 90h22M${x} 103l-9 17M${x} 103l9 17"/></g>${idle ? `<path d="M${x - 9} 55h18" stroke="#1C1B1A" stroke-width="3"/>` : ''}`;
  function mount(root, c, api) {
    const T = (x) => esc(api.t(x));
    const S = { i: 0, smoke: false, done: {} };
    function draw() {
      const k = c.conditions[S.i], n = S.done[k.id] ? k.percent : null;
      const dots = Array.from({ length: 100 }, (_, i) => `<circle cx="${22 + (i % 25) * 11.5}" cy="${150 + Math.floor(i / 25) * 12}" r="4.5" fill="${n != null && i < n ? '#0F766E' : '#E7E1D6'}"/>`).join('');
      root.innerHTML = `<div class="sm"><svg viewBox="0 0 320 200" role="img" aria-label="${T(k.label)}"><path d="M10 126h300M262 126V50h34v76" stroke="#1C1B1A" stroke-width="2.5" fill="none"/><circle cx="270" cy="90" r="3" fill="#1C1B1A"/><path d="M18 20h40v22H18zM24 26h28M24 31h28M24 36h28" stroke="#1C1B1A" stroke-width="2" fill="none"/>
        ${S.smoke ? [0, 1, 2, 3, 4].map((j) => `<circle class="sm-puff" style="animation-delay:${j * 0.45}s" cx="${70 + j * 16}" cy="${44 + (j % 2) * 8}" r="${11 + j}" fill="#E7E1D6"/>`).join('') : ''}
        ${person(96, '#E8702A')}${Array.from({ length: k.others }, (_, j) => person(152 + j * 52, k.idle ? '#6D28D9' : '#0369A1', k.idle)).join('')}${dots}</svg>
        <p class="sm-note" aria-live="polite">${n == null ? T(t2('Choose who is in the room, then let the smoke in. Each dot below is one student in a hundred.', 'चुनो कि कमरे में कौन है, फिर धुआँ आने दो। नीचे हर बिंदु सौ में से एक विद्यार्थी है।')) : `${n} / 100 ${T(t2('reported the smoke.', 'ने धुएँ की ख़बर दी।'))} ${T(c.source)}`}</p>
        <div class="sm-row">${c.conditions.map((q, i) => `<button type="button" data-key="c:${esc(q.id)}" aria-pressed="${S.i === i}">${T(q.label)}${S.done[q.id] ? ' · ' + q.percent + '%' : ''}</button>`).join('')}</div>
        <button type="button" class="sm-go" data-key="smoke">${T(t2('Let the smoke in', 'धुआँ आने दो'))}</button></div>`;
    }
    const click = (ev) => {
      const b = ev.target.closest('button[data-key]'); if (!b) return;
      const key = b.dataset.key;
      if (!api.allowed(key)) { api.nudge(key); return; }
      const out = [];
      if (key === 'smoke') { const k = c.conditions[S.i]; S.smoke = true; S.done[k.id] = true; out.push('ran', 'ran:' + k.id); api.record(k.id + ': ' + k.percent + '%'); if (Object.keys(S.done).length === c.conditions.length) out.push('ran:all'); }
      else { S.i = c.conditions.findIndex((q) => 'c:' + q.id === key); S.smoke = false; out.push('picked'); }
      draw(); out.forEach((e) => api.emit(e));
    };
    root.addEventListener('click', click); draw();
    return { destroy() { root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  const demo = { source: t2('(Latane and Darley, 1970)', '(लताने और डार्ली, 1970)'), conditions: [{ id: 'alone', label: t2('Alone', 'अकेले'), others: 0, idle: false, percent: 75 }, { id: 'three', label: t2('Three students', 'तीन विद्यार्थी'), others: 2, idle: false, percent: 38 }, { id: 'idle', label: t2('Two who do nothing', 'दो जो कुछ न करें'), others: 2, idle: true, percent: 10 }] };
  NCA_T.register({ id: 'smokeroom', css, validate, keys, mount, demo, meta: { id: 'smokeroom', colour: '#0F766E', tier: 'medium', name: t2('Waiting room', 'इंतज़ार का कमरा'), about: t2('Change who is in the room and see who reports the smoke.', 'कमरे के लोग बदलो और देखो धुएँ की ख़बर कौन देता है।'), subjects: 'psychology 11–12 (experiment, social influence)', config: '{ source, conditions: [{ id, label, others, idle, percent }] }', targets: ['c:*', 'smoke'], events: ['picked', 'ran', 'ran:all'], notes: 'Percentages come from the config and must match a published study.' } });
})();
