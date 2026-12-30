// Flow bench: two amounts are stepped up or down (how much each time, how many times a minute); the drawn heart or lungs
// move and litre jugs fill with the product. Rule: amount each time x times a minute = amount in one minute.
(function () {
  const { esc } = window.NCA_LIB;
  const bi = (x) => !!x && typeof x.en === 'string' && typeof x.hi === 'string' && !!x.en.trim() && !!x.hi.trim();
  const litres = (a, b) => (a * b) / 1000;

  function validate(c) {
    const e = [];
    if (!c || typeof c !== 'object') return ['config must be an object'];
    Object.keys(c).forEach((k) => { if (!['rule', 'organ', 'a', 'b', 'goal', 'jug', 'met', 'short'].includes(k)) e.push('unknown key: ' + k); });
    ['rule', 'met', 'short'].forEach((k) => { if (!bi(c[k])) e.push(k + ': needs {en, hi}'); });
    if (c.organ !== 'heart' && c.organ !== 'lungs') e.push("organ: 'heart' or 'lungs'");
    ['a', 'b'].forEach((k) => {
      const q = c[k] || {};
      if (!bi(q.label) || !bi(q.unit)) e.push(k + ': label and unit need {en, hi}');
      if (!(q.step > 0) || !(q.min > 0) || !(q.max > q.min) || (q.max - q.min) % q.step || !(q.start >= q.min && q.start <= q.max) || (q.start - q.min) % q.step) e.push(k + ': min, max, step, start must line up');
    });
    if (!(c.goal > 0) || !(c.jug > 0)) e.push('goal and jug: positive litres');
    if (!e.length && litres(c.a.max, c.b.max) < c.goal) e.push('the goal can never be met');
    if (!e.length && litres(c.a.start, c.b.start) >= c.goal) e.push('the start already meets the goal');
    if (!e.length && litres(c.a.max, c.b.max) / c.jug > 30) e.push('jug too small: more than 30 jugs');
    return e;
  }

  const keys = () => ({ targets: ['up:a', 'down:a', 'up:b', 'down:b', 'reset'], events: ['up:a', 'down:a', 'up:b', 'down:b', 'met', 'notmet', 'tapped:reset'] });

  const css = `.fb { display: flex; flex-direction: column; gap: 10px; max-width: 520px; margin: 0 auto; }
.fb > * { flex: 0 0 auto; }
.fb p { margin: 0; font-size: 14px; }
.fb svg { width: 100%; height: auto; display: block; }
.fb-row { display: grid; grid-template-columns: 56px 1fr 56px; gap: 8px; align-items: center; text-align: center; font-size: 14px; }
.fb button { min-height: 48px; font: inherit; font-size: 20px; color: var(--ink); background: var(--surface); border: 2px solid var(--line); border-radius: 12px; cursor: pointer; }
.fb button[data-key="reset"] { font-size: 14px; }
.fb-organ { transform-box: fill-box; transform-origin: center; animation: fb-beat var(--fb-t) ease-in-out infinite; }
@keyframes fb-beat { 50% { transform: scale(var(--fb-s)); } }
@media (prefers-reduced-motion: reduce) { .fb * { animation: none !important; } }`;

  const HEART = 'M62 118C20 90 12 62 26 46C38 33 55 37 62 52C69 37 86 33 98 46C112 62 104 90 62 118Z';
  const LUNGS = 'M56 46C34 50 18 82 20 108C22 124 44 120 56 110ZM68 46C90 50 106 82 104 108C102 124 80 120 68 110Z';

  function mount(root, c, api) {
    const t = (x) => esc(api.t(x));
    let a = c.a.start, b = c.b.start;
    function picture(total) {
      const n = Math.ceil(litres(c.a.max, c.b.max) / c.jug), cols = Math.min(6, n), w = 220 / cols;
      const rows = Math.ceil(n / cols), h = Math.min(62, 150 / rows);
      let jugs = '';
      for (let i = 0; i < n; i++) {
        const x = 132 + (i % cols) * w, y = 8 + Math.floor(i / cols) * (h + 6), f = Math.max(0, Math.min(1, total / c.jug - i));
        jugs += `<rect x="${x + 3}" y="${y + h * (1 - f)}" width="${w - 6}" height="${h * f}" fill="${c.organ === 'heart' ? '#B42318' : '#2563A8'}"/><rect x="${x + 3}" y="${y}" width="${w - 6}" height="${h}" rx="4" fill="none" stroke="currentColor" stroke-width="1.5"/>`;
      }
      const shape = c.organ === 'heart' ? `<path d="${HEART}" fill="#B42318"/>` : `<path d="M62 14V56M62 56L48 68M62 56L76 68" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="${LUNGS}" fill="#E58C8A"/>`;
      const size = c.organ === 'heart' ? 1 + (a - c.a.min) / (c.a.max - c.a.min) * 0.1 + 0.04 : 1 + (a - c.a.min) / (c.a.max - c.a.min) * 0.16 + 0.03;
      return `<svg viewBox="0 0 360 ${Math.max(140, rows * (h + 6) + 34)}" role="img" aria-label="${total} L"><g class="fb-organ" style="--fb-t:${(60 / b).toFixed(2)}s;--fb-s:${size.toFixed(2)}">${shape}</g>${jugs}<text x="242" y="${rows * (h + 6) + 28}" text-anchor="middle" font-size="15" font-weight="700" fill="currentColor">${total} L ${t({ en: 'in one minute', hi: 'एक मिनट में' })}</text></svg>`;
    }
    const row = (k, q, v) => `<div class="fb-row"><button type="button" data-key="down:${k}" aria-label="${t({ en: 'less', hi: 'कम' })}: ${t(q.label)}">−</button><span>${t(q.label)}<br><b>${v} ${t(q.unit)}</b></span><button type="button" data-key="up:${k}" aria-label="${t({ en: 'more', hi: 'ज़्यादा' })}: ${t(q.label)}">+</button></div>`;
    function draw(focus) {
      const total = +litres(a, b).toFixed(2), met = total >= c.goal;
      root.innerHTML = `<div class="fb"><p><b>${t({ en: 'The rule', hi: 'नियम' })}:</b> ${t(c.rule)}</p>${picture(total)}<p aria-live="polite"><b>${a} × ${b} = ${a * b} mL = ${total} L.</b> ${t(met ? c.met : c.short)}</p>${row('a', c.a, a)}${row('b', c.b, b)}<button type="button" data-key="reset">${t({ en: 'Start again', hi: 'फिर से शुरू' })}</button></div>`;
      if (focus) { const el = root.querySelector(`[data-key="${focus}"]`); if (el) el.focus({ preventScroll: true }); }
    }
    function act(k) {
      if (!api.allowed(k)) { api.nudge(k); return; }
      if (k === 'reset') { a = c.a.start; b = c.b.start; draw(k); api.emit('tapped:reset'); return; }
      const [dir, q] = k.split(':'), d = dir === 'up' ? 1 : -1;
      if (q === 'a') a = Math.max(c.a.min, Math.min(c.a.max, a + d * c.a.step));
      else b = Math.max(c.b.min, Math.min(c.b.max, b + d * c.b.step));
      draw(k);
      api.record(`${a} × ${b} = ${a * b} mL`);
      api.emit(k);
      api.emit(litres(a, b) >= c.goal ? 'met' : 'notmet');
    }
    function click(ev) { const el = ev.target.closest('[data-key]'); if (el && root.contains(el)) act(el.getAttribute('data-key')); }
    root.addEventListener('click', click);
    draw();
    return { destroy() { root.removeEventListener('click', click); } };
  }

  const T = (en, hi) => ({ en, hi });
  NCA_T.register({
    id: 'flowbench', css, validate, keys, mount,
    meta: {
      id: 'flowbench', colour: '#B42318', tier: 'medium', name: T('Flow bench', 'बहाव बेंच'),
      about: T('Change how much moves each time and how often, and watch the litres in one minute fill up.', 'हर बार कितना और कितनी बार, यह बदलो और एक मिनट के लीटर भरते देखो।'),
      subjects: 'any subject: an amount each time multiplied by times per minute (heart, breathing)',
      config: "{ rule, organ: 'heart'|'lungs', a: {label, unit, min, max, step, start}, b: {same}, goal: litres, jug: litres per jug, met, short }",
      targets: ['up:a', 'down:a', 'up:b', 'down:b', 'reset'], events: ['up:a', 'down:a', 'up:b', 'down:b', 'met', 'notmet', 'tapped:reset'],
      notes: 'Amounts are in mL; total is shown in litres.',
    },
    demo: { rule: T('Amount in one minute = amount each beat × beats each minute.', 'एक मिनट की मात्रा = हर धड़कन की मात्रा × मिनट की धड़कनें।'), organ: 'heart', a: { label: T('Each beat', 'हर धड़कन'), unit: T('mL', 'मिली'), min: 50, max: 120, step: 10, start: 70 }, b: { label: T('Beats a minute', 'मिनट में धड़कन'), unit: T('beats', 'धड़कन'), min: 60, max: 180, step: 10, start: 70 }, goal: 10, jug: 1, met: T('The goal is reached.', 'लक्ष्य पूरा।'), short: T('Not there yet.', 'अभी नहीं।') },
  });
})();
