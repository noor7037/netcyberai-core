// Week bars: seven drawn bars, one for each day. The child taps a day to add minutes (or any amount) and a printed rule
// says whether the week meets the target: every day, a weekly total, or enough days. Subject-neutral.
(function () {
  const { esc } = window.NCA_LIB;
  const bi = (x) => !!x && typeof x.en === 'string' && typeof x.hi === 'string' && !!x.en.trim() && !!x.hi.trim();
  const DAYS = [['Mon', 'सोम'], ['Tue', 'मंगल'], ['Wed', 'बुध'], ['Thu', 'गुरु'], ['Fri', 'शुक्र'], ['Sat', 'शनि'], ['Sun', 'रवि']];
  const judge = (g, v) => {
    const total = v.reduce((a, b) => a + b, 0), days = v.filter((x) => x >= g.value).length;
    if (g.kind === 'weekly') return { met: total >= g.value, have: total, want: g.value };
    const want = g.kind === 'daily' ? 7 : g.days;
    return { met: days >= want, have: days, want };
  };

  function validate(c) {
    const e = [];
    if (!c || typeof c !== 'object') return ['config must be an object'];
    Object.keys(c).forEach((k) => { if (!['rule', 'unit', 'step', 'max', 'start', 'goal', 'met', 'short'].includes(k)) e.push('unknown key: ' + k); });
    ['rule', 'unit', 'met', 'short'].forEach((k) => { if (!bi(c[k])) e.push(k + ': needs {en, hi}'); });
    if (!(c.step > 0) || !(c.max > 0) || c.max % c.step) e.push('max must be a whole number of steps');
    if (!Array.isArray(c.start) || c.start.length !== 7 || c.start.some((x) => !(x >= 0 && x <= c.max) || x % c.step)) e.push('start: 7 amounts, each a whole number of steps');
    const g = c.goal || {};
    if (!['daily', 'weekly', 'days'].includes(g.kind) || !(g.value > 0)) e.push('goal: kind daily, weekly or days, with a value');
    if (g.kind === 'days' && !(g.days >= 1 && g.days <= 7)) e.push('goal.days: 1 to 7');
    if (!e.length && !judge(g, Array(7).fill(c.max)).met) e.push('the goal can never be met');
    if (!e.length && judge(g, c.start).met) e.push('the starting week already meets the goal');
    return e;
  }

  const keys = () => ({ targets: ['day:*', ...DAYS.map((_, i) => 'day:' + i), 'reset'], events: [...DAYS.map((_, i) => 'set:' + i), 'met', 'notmet', 'tapped:reset'] });

  const css = `.wk { display: flex; flex-direction: column; gap: 10px; max-width: 520px; margin: 0 auto; }
.wk > * { flex: 0 0 auto; }
.wk p { margin: 0; font-size: 14px; }
.wk svg { width: 100%; height: auto; display: block; touch-action: manipulation; }
.wk g[data-key] { cursor: pointer; }
.wk g[data-key]:focus-visible rect.hit { stroke: currentColor; stroke-width: 2; }
.wk-bar { transition: y .3s, height .3s; }
.wk button { min-height: 48px; font: inherit; color: var(--ink); background: var(--surface); border: 2px solid var(--line); border-radius: 12px; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .wk * { transition: none !important; } }`;

  function mount(root, c, api) {
    const t = (x) => esc(api.t(x));
    let v = c.start.slice();
    const day = (i) => api.t({ en: DAYS[i][0], hi: DAYS[i][1] });
    const H = 170, y = (x) => 30 + H - (x / c.max) * H;
    function draw(focus) {
      const r = judge(c.goal, v);
      const line = c.goal.kind === 'weekly' ? '' : `<path d="M6 ${y(c.goal.value)}H354" stroke="#C2410C" stroke-width="2" stroke-dasharray="6 5"/>`;
      const bars = v.map((x, i) => {
        const X = 8 + i * 50, ok = c.goal.kind === 'weekly' ? r.met : x >= c.goal.value;
        return `<g data-key="day:${i}" role="button" tabindex="0" aria-label="${esc(`${day(i)}: ${x} ${api.t(c.unit)}`)}"><rect class="hit" x="${X}" y="4" width="44" height="222" rx="8" fill="transparent"/><rect x="${X + 6}" y="30" width="32" height="${H}" rx="6" fill="none" stroke="#E7E1D6" stroke-width="1.5"/><rect class="wk-bar" x="${X + 6}" y="${y(x)}" width="32" height="${30 + H - y(x)}" rx="4" fill="${ok ? '#0F766E' : '#E8702A'}"/><text x="${X + 22}" y="20" text-anchor="middle" font-size="14" font-weight="700" fill="currentColor">${x}</text><text x="${X + 22}" y="222" text-anchor="middle" font-size="13" font-weight="600" fill="currentColor">${esc(day(i))}</text></g>`;
      }).join('');
      const count = c.goal.kind === 'weekly' ? `${r.have} / ${r.want} ${api.t(c.unit)}` : `${r.have} / ${r.want} ${api.t({ en: 'days', hi: 'दिन' })}`;
      root.innerHTML = `<div class="wk"><p><b>${t({ en: 'The rule', hi: 'नियम' })}:</b> ${t(c.rule)}</p><svg viewBox="0 0 360 230">${bars}${line}</svg>
<p aria-live="polite"><b>${esc(count)}.</b> ${t(r.met ? c.met : c.short)}</p><button type="button" data-key="reset">${t({ en: 'Start again', hi: 'फिर से शुरू' })}</button></div>`;
      if (focus) { const el = root.querySelector(`[data-key="${focus}"]`); if (el) el.focus({ preventScroll: true }); }
    }
    function act(k) {
      if (!api.allowed(k)) { api.nudge(k); return; }
      if (k === 'reset') { v = c.start.slice(); draw(k); api.emit('tapped:reset'); return; }
      const i = +k.slice(4);
      v[i] = v[i] >= c.max ? 0 : v[i] + c.step;
      draw(k);
      const r = judge(c.goal, v);
      api.record(`${day(i)}: ${v[i]} ${api.t(c.unit)} → ${r.have}/${r.want}`);
      api.emit('set:' + i);
      api.emit(r.met ? 'met' : 'notmet');
    }
    function click(ev) { const b = ev.target.closest('[data-key]'); if (b && root.contains(b)) act(b.getAttribute('data-key')); }
    function key(ev) { const b = ev.target.closest('g[data-key]'); if (b && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); act(b.getAttribute('data-key')); } }
    root.addEventListener('click', click);
    root.addEventListener('keydown', key);
    draw();
    return { destroy() { root.removeEventListener('click', click); root.removeEventListener('keydown', key); } };
  }

  const T = (en, hi) => ({ en, hi });
  NCA_T.register({
    id: 'weekbars', css, validate, keys, mount,
    meta: {
      id: 'weekbars', colour: '#C2410C', tier: 'medium', name: T('Week bars', 'हफ़्ते के दंड'),
      about: T('Tap seven day bars up and down and see whether the week meets a stated target.', 'सात दिनों के दंड टैप करके बढ़ाओ और देखो कि हफ़्ता बताया गया लक्ष्य पूरा करता है या नहीं।'),
      subjects: 'any subject: plans over a week, totals and daily targets',
      config: "{ rule, unit, step, max, start: 7 amounts, goal: {kind: 'daily'|'weekly'|'days', value, days?}, met, short }",
      targets: ['day:<0-6>', 'day:*', 'reset'], events: ['set:<0-6>', 'met', 'notmet', 'tapped:reset'],
      notes: 'A tap adds one step; past max the bar returns to zero.',
    },
    demo: { rule: T('Read at least 20 minutes on five days.', 'पाँच दिन कम से कम 20 मिनट पढ़ो।'), unit: T('minutes', 'मिनट'), step: 10, max: 40, start: [0, 0, 0, 0, 0, 0, 0], goal: { kind: 'days', value: 20, days: 5 }, met: T('The plan is met.', 'योजना पूरी हुई।'), short: T('Not yet.', 'अभी नहीं।') },
  });
})();
