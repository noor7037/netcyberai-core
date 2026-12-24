// Template: Inside and outside. The child solves a short problem; the lab records only what an observer could record
// (the answer and the time taken). Then the child reports how they did it, which no observer could see. Config:
//   { problems: [{ id, q: {en,hi}, options: [2-4 text], answer: index }] (1-4), ways: [{ id, label: {en,hi} }] (2-4) }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const bi = (x) => x && typeof x === 'object' && !!x.en && !!x.hi;
  const tx = (x) => bi(x) || (typeof x === 'string' && x);
  const ID = /^[a-z0-9-]+$/;
  function validate(c) {
    const e = [];
    if (!c || !Array.isArray(c.problems) || !c.problems.length || c.problems.length > 4) return ['problems: 1 to 4'];
    c.problems.forEach((p, i) => {
      if (!ID.test(p.id || '') || !bi(p.q)) e.push(`problems[${i}]: id and q {en,hi}`);
      if (!Array.isArray(p.options) || p.options.length < 2 || p.options.length > 4 || !p.options.every(tx)) e.push(`problems[${i}]: 2 to 4 options`);
      else if (!Number.isInteger(p.answer) || !p.options[p.answer]) e.push(`problems[${i}]: answer index`);
    });
    if (!Array.isArray(c.ways) || c.ways.length < 2 || c.ways.length > 4 || !c.ways.every((w) => ID.test(w.id || '') && bi(w.label))) e.push('ways: 2 to 4 of { id, label {en,hi} }');
    return e;
  }
  const keys = (c) => ({ targets: ['show', 'opt:*', 'way:*', 'next'], events: ['shown', 'answered', 'told', 'told:all', 'next'] });
  const css = `
.io { display: flex; flex-direction: column; gap: 10px; padding: 8px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.io > * { flex: 0 0 auto; }
.io button { min-height: 44px; min-width: 44px; border-radius: 12px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 6px 14px; font: inherit; font-weight: 700; cursor: pointer; }
.io .io-go { background: #0F766E; border-color: #0F766E; color: #fff; align-self: center; }
.io-q { margin: 0; font-size: 19px; font-weight: 800; text-align: center; }
.io-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.io-two { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.io-two div { border-radius: 14px; padding: 10px; border: 2px solid; color: #1C1B1A; font-size: 15px; }
.io-two b { display: block; margin-bottom: 4px; }
.io-out { background: #E3EEF9; border-color: #0369A1 !important; } .io-in { background: #EFE9FB; border-color: #6D28D9 !important; }
.io-note { margin: 0; padding: 8px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; font-size: 15px; }`;
  function mount(root, c, api) {
    const T = (x) => esc(api.t(x)), t = (en, hi) => T({ en, hi });
    const S = { i: 0, phase: 'wait', t0: 0, secs: 0, pick: null, way: null, done: 0 };
    const btn = (k, html, cls) => `<button type="button" data-key="${k}"${cls ? ` class="${cls}"` : ''}>${html}</button>`;
    function draw() {
      const p = c.problems[S.i];
      let h = `<p class="io-note">${t('Problem', 'सवाल')} ${S.i + 1} / ${c.problems.length}</p>`;
      if (S.phase === 'wait') h += `<p class="io-q">${t('The problem is hidden. The clock starts when you show it.', 'सवाल अभी छिपा है। दिखाते ही घड़ी चलेगी।')}</p>${btn('show', t('Show the problem', 'सवाल दिखाओ'), 'io-go')}`;
      else {
        h += `<p class="io-q">${T(p.q)}</p>`;
        if (S.phase === 'solve') h += `<div class="io-row">${p.options.map((o, j) => btn('opt:' + j, T(o))).join('')}</div>`;
        else {
          h += `<div class="io-two" aria-live="polite"><div class="io-out"><b>${t('Anyone watching can record', 'देखने वाला दर्ज कर सकता है')}</b>${t('Answer', 'जवाब')}: ${T(p.options[S.pick])}<br>${t('Time', 'समय')}: ${S.secs.toFixed(1)} s</div>
            <div class="io-in"><b>${t('Only you can report', 'सिर्फ़ तुम बता सकते हो')}</b>${S.way == null ? '?' : T(c.ways[S.way].label)}</div></div>`;
          if (S.phase === 'report') h += `<p class="io-note">${t('What went on inside your head?', 'तुम्हारे दिमाग़ में अंदर क्या चला?')}</p><div class="io-row">${c.ways.map((w, j) => btn('way:' + w.id, T(w.label))).join('')}</div>`;
          else {
            h += `<p class="io-note">${S.pick === p.answer ? t('Your answer fits the problem.', 'तुम्हारा जवाब सवाल पर सही बैठता है।') : t('The answer that fits is:', 'सही बैठने वाला जवाब है:') + ' ' + T(p.options[p.answer]) + '.'} ${t('The steps in between stayed private until you told them.', 'बीच के स्टेप तब तक निजी रहे जब तक तुमने बताए नहीं।')}</p>`;
            if (S.i < c.problems.length - 1) h += btn('next', t('Next problem', 'अगला सवाल'), 'io-go');
          }
        }
      }
      root.innerHTML = `<div class="io">${h}</div>`;
    }
    const click = (ev) => {
      const b = ev.target.closest('button[data-key]'); if (!b) return;
      const k = b.dataset.key;
      if (!api.allowed(k)) { api.nudge(k); return; }
      const out = [];
      if (k === 'show') { S.phase = 'solve'; S.t0 = performance.now(); out.push('shown'); }
      else if (k.startsWith('opt:')) { S.pick = +k.slice(4); S.secs = (performance.now() - S.t0) / 1000; S.phase = 'report'; out.push('answered'); }
      else if (k.startsWith('way:')) {
        S.way = c.ways.findIndex((w) => w.id === k.slice(4)); S.phase = 'done'; S.done++;
        out.push('told'); if (S.done >= c.problems.length) out.push('told:all');
        api.record(api.t(c.problems[S.i].q) + ': ' + S.secs.toFixed(1) + ' s');
      } else if (k === 'next') { S.i++; S.phase = 'wait'; S.way = null; out.push('next'); }
      draw(); out.forEach((e) => api.emit(e));
    };
    root.addEventListener('click', click); draw();
    return { destroy() { root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'insideout', css, validate, keys, mount,
    demo: { problems: [{ id: 'sum', q: t2('27 + 35 = ?', '27 + 35 = ?'), options: ['52', '62', '63'], answer: 1 }], ways: [{ id: 'tens', label: t2('Added tens first', 'पहले दहाई जोड़ी') }, { id: 'round', label: t2('Rounded, then fixed', 'गोल करके ठीक किया') }, { id: 'other', label: t2('Some other way', 'कोई और तरीक़ा') }] },
    meta: {
      id: 'insideout', colour: '#6D28D9', tier: 'light', name: t2('Inside and outside', 'अंदर और बाहर'),
      about: t2('Solve a problem, see what an observer could record, then report what went on inside.', 'सवाल हल करो, देखो बाहर से क्या दर्ज होता है, फिर बताओ अंदर क्या चला।'),
      subjects: 'psychology 11–12 (behaviour and mental processes, introspection, thinking)',
      config: "{ problems: [{ id, q, options: [2-4], answer }] (1-4), ways: [{ id, label }] (2-4) }",
      targets: ['show', 'opt:*', 'way:*', 'next'], events: ['shown', 'answered', 'told', 'told:all', 'next'],
      notes: 'Records real response time. The child’s report is stored as told; nothing is scored about the person.',
    },
  });
})();
