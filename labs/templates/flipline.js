// Template: Flip line. What an operation does to an inequality, seen on the number line.
//   pair:  two numbers sit on the line; add, subtract, multiply or divide both and see whether their order survives.
//   solve: a linear inequality is worked down one step at a time; when both sides are divided by a negative number the
//          child must decide what happens to the sign, and a test number shows whether the choice was right.
// Config: { mode: 'pair', a, b, ops: [['+'|'−'|'×'|'÷', n] ×1–6] } | { mode: 'solve', asks: [{ a, b, c, d, op: '<'|'>'|'≤'|'≥' } ×1–5] }  (ax + b op cx + d)
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const isInt = Number.isInteger, LIM = 12, mi = (n) => String(Math.round(n * 100) / 100).replace('-', '−');
  const FL = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' }, CMP = { '<': (a, b) => a < b, '>': (a, b) => a > b, '≤': (a, b) => a <= b, '≥': (a, b) => a >= b };
  const AP = { '+': (x, n) => x + n, '−': (x, n) => x - n, '×': (x, n) => x * n, '÷': (x, n) => x / n };
  const side = (a, b) => (!a ? mi(b) : `${a === 1 ? '' : a === -1 ? '−' : mi(a)}x${b ? ` ${b < 0 ? '−' : '+'} ${mi(Math.abs(b))}` : ''}`);
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = [], ok = { pair: ['a', 'b', 'ops'], solve: ['asks'] }[c.mode];
    if (!ok) return ['mode must be pair or solve'];
    Object.keys(c).forEach((k) => { if (!['mode', ...ok].includes(k)) e.push('unknown key: ' + k); });
    if (c.mode === 'pair') { if (!isInt(c.a) || !isInt(c.b) || c.a >= c.b || Math.max(Math.abs(c.a), Math.abs(c.b)) > LIM) e.push('a < b, whole numbers from −12 to 12'); if (!Array.isArray(c.ops) || !c.ops.length || c.ops.length > 6 || c.ops.some((o) => !Array.isArray(o) || !AP[o[0]] || !isInt(o[1]) || (!o[1] && o[0] !== '+'))) e.push('ops: 1 to 6 like ["×", -1], never × 0 or ÷ 0'); }
    else if (!Array.isArray(c.asks) || !c.asks.length || c.asks.length > 5) e.push('asks: 1 to 5');
    else c.asks.forEach((q, i) => { if (!q || !FL[q.op] || ['a', 'b', 'c', 'd'].some((k) => !isInt(q[k])) || q.a === q.c) { e.push(`asks ${i}: { a, b, c, d, op } whole numbers, a not equal to c`); return; } const s = (q.d - q.b) / (q.a - q.c); if (Math.abs(s) > 9 || !isInt(s * 2)) e.push(`asks ${i}: the end must be a whole or half number from −9 to 9`); });
    return e;
  }
  const keys = (c) => (c.mode === 'pair' ? { targets: ['op:*', ...c.ops.map((_, i) => 'op:' + i), 'clear'], events: ['moved', 'kept', 'flipped', 'off', ...c.ops.map((_, i) => 'did:' + i)] } : { targets: ['step:*', 'sign:*', 'test:*', 'ask:*', ...c.asks.map((_, i) => 'ask:' + i)], events: ['stepped', 'choose', 'sign:right', 'sign:wrong', 'tested:in', 'tested:out', ...c.asks.flatMap((_, i) => ['picked:' + i, 'solved:' + i])] });
  const css = `
.fpl > * { flex: 0 0 auto; }
.fpl { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.fpl-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.fpl button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 14px; font: inherit; font-weight: 700; font-size: 16px; cursor: pointer; }
.fpl button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; } .fpl button:disabled { opacity: .45; cursor: default; }
.fpl-box { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 6px; color: #1C1B1A; } .fpl-box svg { display: block; width: 100%; max-width: 520px; margin: 0 auto; }
.fpl-jump { animation: fpl-j 1s ease-in-out; } @keyframes fpl-j { from { stroke-dashoffset: 420; } to { stroke-dashoffset: 0; } } @media (prefers-reduced-motion: reduce) { .fpl-jump { animation: none; } }
.fpl-say { margin: 0; text-align: center; font-weight: 800; font-size: 22px; } .fpl-log { margin: 0; padding: 0; list-style: none; display: grid; gap: 4px; text-align: center; font-weight: 700; font-size: 18px; } .fpl-log li:last-child { font-size: 22px; font-weight: 800; color: #C2410C; } .fpl-log small { font-size: 14px; color: #5B5546; }
.fpl-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; } .fpl-note.ok { background: #E4F3EA; color: #1C1B1A; } .fpl-note.no { background: #FBE6E3; color: #1C1B1A; }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), S = { i: 0, a: c.a, b: c.b, was: null, msg: null, log: [], x: 0, ask: false }; let dead = false;
    const X = (v, L = LIM) => 180 + (v * 164) / L;
    const start = () => { const q = c.asks[S.i]; S.log = [{ ...q }]; S.x = 0; S.ask = false; S.msg = null; };
    if (c.mode === 'solve') start();
    const last = () => S.log[S.log.length - 1], done = () => { const q = last(); return q.a === 1 && !q.b && !q.c; };
    const axis = (y, L, st) => `<path d="M6 ${y}H354" stroke="#1C1B1A" stroke-width="2"/>${Array.from({ length: 2 * L + 1 }, (_, i) => i - L).map((v) => `<path d="M${X(v, L)} ${y - 5}V${y + 5}" stroke="#1C1B1A" stroke-width="1.5"/>${v % st ? '' : `<text x="${X(v, L)}" y="${y + 24}" text-anchor="middle" font-size="14" font-weight="700" fill="#1C1B1A">${mi(v)}</text>`}`).join('')}<path d="M${X(0, L)} ${y - 14}V${y + 8}" stroke="#1C1B1A" stroke-width="3"/>`;
    const flag = (v, y, col, s) => `<path d="M${X(v)} ${y}v-34" stroke="${col}" stroke-width="3"/><circle cx="${X(v)}" cy="${y - 40}" r="14" fill="${col}"/><text x="${X(v)}" y="${y - 35}" text-anchor="middle" font-size="16" font-weight="800" fill="#FFFDF9">${s}</text><circle cx="${X(v)}" cy="${y}" r="6" fill="${col}"/>`;
    function pair() {
      const y = 132, hop = (p, q, col) => { const h = Math.min(66, 24 + Math.abs(p - q) * 4); return p === q ? '' : `<path class="fpl-jump" d="M${X(p)} ${y}C${X(p)} ${y - h - 40} ${X(q)} ${y - h - 40} ${X(q)} ${y - 58}" fill="none" stroke="${col}" stroke-width="2.5" stroke-dasharray="7 5" opacity=".75"/>`; };
      return `<svg viewBox="0 0 360 170" role="img" aria-label="${mi(S.a)}, ${mi(S.b)}">${S.was ? hop(S.was[0], S.a, '#0369A1') + hop(S.was[1], S.b, '#C2410C') : ''}${axis(y, LIM, 4)}${flag(S.a, y, '#0369A1', 'A')}${flag(S.b, y, '#C2410C', 'B')}</svg>`;
    }
    function ray() {
      const q = c.asks[S.i], L = 10, y = 60, m = q.a - q.c, e = (q.d - q.b) / m, op = m < 0 ? FL[q.op] : q.op, r = op === '>' || op === '≥', inn = CMP[q.op](q.a * S.x + q.b, q.c * S.x + q.d), on = done();
      return `<svg viewBox="0 0 360 96" role="img" aria-label="${t('Number line', 'संख्या रेखा')}">${axis(y, L, 2)}${on ? `<path d="M${X(e, L)} ${y}H${r ? 350 : 10}" stroke="#C2410C" stroke-width="7"/><path d="M${r ? 342 : 18} ${y - 9}L${r ? 354 : 6} ${y}L${r ? 342 : 18} ${y + 9}" fill="none" stroke="#C2410C" stroke-width="4"/><circle cx="${X(e, L)}" cy="${y}" r="8" fill="${op === '≤' || op === '≥' ? '#C2410C' : '#FFFDF9'}" stroke="#C2410C" stroke-width="3"/>` : ''}<path d="M${X(S.x, L)} ${y - 14}l-9 -16h18z" fill="${inn ? '#0F766E' : '#B42318'}"/><text x="${X(S.x, L)}" y="${y - 34}" text-anchor="middle" font-size="15" font-weight="800" fill="${inn ? '#0F766E' : '#B42318'}">${inn ? '✓' : '✗'}</text></svg>`;
    }
    const show = (q) => `${side(q.a, q.b)} ${esc(q.op)} ${side(q.c, q.d)}`;
    function draw() {
      if (c.mode === 'pair') {
        const lt = S.a < S.b;
        root.innerHTML = `<div class="fpl"><div class="fpl-box">${pair()}<p class="fpl-say"><span style="color:#0369A1">${mi(S.a)}</span> ${lt ? '&lt;' : '&gt;'} <span style="color:#C2410C">${mi(S.b)}</span></p></div><p class="fpl-note ${S.msg ? S.msg[1] : ''}" aria-live="polite">${S.msg ? S.msg[0] : t('A is to the left, so A < B. Do the same thing to both.', 'A बाईं ओर है, इसलिए A < B। दोनों के साथ एक ही काम करो।')}</p><div class="fpl-row" data-key="op:*">${c.ops.map((o, i) => `<button type="button" data-key="op:${i}">${o[0]} ${o[1] < 0 ? `(${mi(o[1])})` : o[1]}</button>`).join('')}<button type="button" data-key="clear">${t('Back to start', 'शुरू पर लौटो')}</button></div></div>`; return;
      }
      const q = last(), B = (k, h, off) => `<button type="button" data-key="${k}"${off ? ' disabled' : ''}>${h}</button>`, oq = c.asks[S.i], l = oq.a * S.x + oq.b, r = oq.c * S.x + oq.d, inn = CMP[oq.op](l, r);
      root.innerHTML = `<div class="fpl">${c.asks.length > 1 ? `<div class="fpl-row" role="group">${c.asks.map((_, i) => `<button type="button" data-key="ask:${i}" aria-pressed="${i === S.i}">${i + 1}</button>`).join('')}</div>` : ''}
        <div class="fpl-box"><ol class="fpl-log">${S.log.map((z) => `<li>${show(z)}</li>`).join('')}</ol>${ray()}</div>
        ${S.ask ? `<p class="fpl-note">${t('You are dividing both sides by', 'तुम दोनों पक्षों को इससे भाग दे रहे हो:')} ${mi(q.a)}. ${t('What happens to the sign?', 'चिह्न का क्या होगा?')}</p><div class="fpl-row" data-key="sign:*">${B('sign:keep', `${t('Keep', 'वही रखो')} ${esc(q.op)}`)}${B('sign:flip', `${t('Turn it round', 'उलट दो')} ${esc(FL[q.op])}`)}</div>` : `<div class="fpl-row" data-key="step:*">${done() ? '' : B('step:x', `${q.c < 0 ? '+' : '−'} ${side(Math.abs(q.c) || 1, 0)} ${t('on both sides', 'दोनों ओर')}`, !q.c)}${done() ? '' : B('step:n', `${q.b < 0 ? '+' : '−'} ${mi(Math.abs(q.b))} ${t('on both sides', 'दोनों ओर')}`, !q.b)}${done() ? '' : B('step:d', `÷ ${q.a < 0 ? `(${mi(q.a)})` : mi(q.a)}`, !!q.c || !!q.b || q.a === 1)}</div>`}
        ${S.ask ? '' : `<p class="fpl-note ${S.msg ? S.msg[1] : ''}" aria-live="polite">${S.msg ? S.msg[0] : `x = ${mi(S.x)}: ${mi(l)} ${esc(oq.op)} ${mi(r)} ${inn ? t('is true.', 'सही है।') : t('is false.', 'ग़लत है।')}`}</p>`}
        <div class="fpl-row" data-key="test:*"><b>${t('Test x', 'x जाँचो')}</b>${B('test:-', '−1')}<b>${mi(S.x)}</b>${B('test:+', '+1')}</div></div>`;
    }
    function act(k) {
      const [a, v] = k.split(':'), out = [];
      if (a === 'clear') { S.a = c.a; S.b = c.b; S.was = null; S.msg = null; }
      else if (a === 'op') {
        const [o, n] = c.ops[+v], x = AP[o](S.a, n), y = AP[o](S.b, n);
        if (Math.max(Math.abs(x), Math.abs(y)) > LIM) { S.msg = [`${mi(x)}, ${mi(y)}: ${t('off this line. Go back to the start.', 'इस रेखा से बाहर। शुरू पर लौटो।')}`, '']; S.was = null; out.push('off'); }
        else { const f = (S.a < S.b) !== (x < y); S.was = [S.a, S.b]; S.a = x; S.b = y; S.msg = f ? [t('They have changed places, so the sign turns round.', 'दोनों की जगह बदल गई, इसलिए चिह्न उलट गया।'), 'no'] : [t('The order is the same, so the sign stays.', 'क्रम वही है, इसलिए चिह्न वही रहा।'), 'ok']; out.push('moved', f ? 'flipped' : 'kept', 'did:' + v); api.record(`${o} ${n}: ${mi(x)} ${x < y ? '<' : '>'} ${mi(y)}`); }
      } else if (a === 'ask') { S.i = +v; start(); out.push('picked:' + v); }
      else if (a === 'test') { const x = S.x + (v === '+' ? 1 : -1); if (Math.abs(x) > 10) return; S.x = x; S.msg = null; const q = c.asks[S.i]; out.push(CMP[q.op](q.a * x + q.b, q.c * x + q.d) ? 'tested:in' : 'tested:out'); }
      else if (a === 'step') {
        const q = last(); S.msg = null;
        if (v === 'x' && q.c) S.log.push({ ...q, a: q.a - q.c, c: 0 }); else if (v === 'n' && q.b) S.log.push({ ...q, b: 0, d: q.d - q.b });
        else if (v === 'd' && !q.c && !q.b && q.a !== 1) { if (q.a < 0) { S.ask = true; out.push('choose'); } else S.log.push({ a: 1, b: 0, c: 0, d: q.d / q.a, op: q.op }); } else return;
        out.push('stepped');
      } else if (a === 'sign') {
        const q = last(), e = q.d / q.a, x = Math.ceil(e) + 1;
        if (v === 'flip') { S.log.push({ a: 1, b: 0, c: 0, d: e, op: FL[q.op] }); S.ask = false; out.push('sign:right'); }
        else { S.ask = false; const y = CMP[q.op](x, e) ? x : Math.floor(e) - 1, z = c.asks[S.i], l = z.a * y + z.b, r = z.c * y + z.d; S.x = Math.max(-10, Math.min(10, y)); S.msg = [`x ${esc(q.op)} ${mi(e)} ${t('would let in', 'में यह भी आ जाता:')} x = ${mi(y)}. ${t('But', 'पर')} ${mi(l)} ${esc(z.op)} ${mi(r)} ${t('is false. Divide again.', 'ग़लत है। फिर से भाग दो।')}`, 'no']; out.push('sign:wrong'); }
      } else return;
      if (c.mode === 'solve' && ['step', 'sign'].includes(a) && done()) { out.push('solved:' + S.i); api.record(show(last()).replace(/&lt;/g, '<').replace(/&gt;/g, '>')); }
      draw(); out.forEach((e) => api.emit(e)); const f = [...root.querySelectorAll('button')].find((z) => z.dataset.key === k); if (f) f.focus({ preventScroll: true });
    }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead || b.disabled) return; const k = b.dataset.key, g = k.split(':')[0]; if (!api.allowed(k) && !api.allowed(g + ':*') && !(g === 'sign' && api.allowed('step:*'))) { api.nudge(k); return; } act(k); };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'flipline', css, validate, keys, mount, demo: { mode: 'pair', a: 2, b: 5, ops: [['+', 3], ['−', 6], ['×', 2], ['×', -1]] },
    meta: {
      id: 'flipline', colour: '#0369A1', tier: 'easy', name: t2('Flip line', 'पलटने वाली रेखा'),
      about: t2('Do the same thing to two numbers and see when their order turns round; then solve an inequality step by step and choose the sign yourself.', 'दो संख्याओं के साथ एक ही काम करो और देखो क्रम कब उलटता है; फिर असमिका को क़दम-क़दम हल करो और चिह्न ख़ुद चुनो।'),
      subjects: 'maths 11 (linear inequalities), maths 7–8 (integers, order)',
      config: "{ mode: 'pair', a, b (a < b, −12 to 12), ops: [['+'|'−'|'×'|'÷', n] ×1–6] } | { mode: 'solve', asks: [{ a, b, c, d, op: '<'|'>'|'≤'|'≥' } ×1–5] } for ax + b op cx + d",
      targets: ['op:*', 'op:<n>', 'clear', 'step:*', 'sign:*', 'test:*', 'ask:<n>'], events: ['moved', 'kept', 'flipped', 'off', 'did:<n>', 'stepped', 'choose', 'sign:right', 'sign:wrong', 'solved:<n>', 'picked:<n>', 'tested:in', 'tested:out'],
      notes: 'step:* also allows the sign choice. A wrong sign is answered with a number that the wrong answer would let in.',
    },
  });
})();
