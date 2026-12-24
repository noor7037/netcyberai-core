// Template: Interval line. Set the two ends of an interval on the real line, choose whether each end is in or out, and
// test numbers against it.
//   build:   an interval is asked for in one form; the child builds it and the other form is written as it changes.
//   combine: two intervals are drawn; the child builds their intersection or union on the line below.
// All answers are compared exactly. An end written as null has no limit (−∞ or ∞) and is always open. Config:
//   { mode: 'build', min, max, show: 'rule'|'bracket', asks: [{ lo, hi, loIn, hiIn }] }
//   { mode: 'combine', min, max, asks: [{ a: interval, b: interval, op: '∩'|'∪' }] }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const mi = (n) => String(n).replace('-', '−');
  const F = (v) => (v.lo === null ? -Infinity : v.lo), G = (v) => (v.hi === null ? Infinity : v.hi);
  const norm = (v) => ({ lo: v.lo, hi: v.hi, loIn: v.lo !== null && !!v.loIn, hiIn: v.hi !== null && !!v.hiIn });
  const eq = (a, b) => a.lo === b.lo && a.hi === b.hi && a.loIn === b.loIn && a.hiIn === b.hiIn;
  const has = (v, x) => (v.lo === null || (v.loIn ? x >= v.lo : x > v.lo)) && (v.hi === null || (v.hiIn ? x <= v.hi : x < v.hi));
  // the single interval a ∩ b or a ∪ b, or null when the answer is empty, a single point or two pieces
  function join(a, b, op) {
    a = norm(a); b = norm(b); const cut = op === '∩';
    const loA = F(a) === F(b) ? null : (F(a) > F(b)) === cut ? a : b, hiA = G(a) === G(b) ? null : (G(a) < G(b)) === cut ? a : b;
    const r = { lo: (loA || a).lo, hi: (hiA || a).hi, loIn: loA ? loA.loIn : cut ? a.loIn && b.loIn : a.loIn || b.loIn, hiIn: hiA ? hiA.hiIn : cut ? a.hiIn && b.hiIn : a.hiIn || b.hiIn };
    if (cut) return F(r) < G(r) ? r : null;
    const [p, q] = F(a) <= F(b) ? [a, b] : [b, a];
    return G(p) > F(q) || (G(p) === F(q) && (p.hiIn || q.loIn)) ? r : null;
  }
  const badI = (v, c) => (!v || typeof v !== 'object' ? 'must be { lo, hi, loIn, hiIn }' : ['lo', 'hi'].some((k) => v[k] !== null && (!Number.isInteger(v[k]) || v[k] < c.min || v[k] > c.max)) ? 'ends must be whole numbers on the line, or null' : F(v) >= G(v) ? 'lo must be less than hi' : '');
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = [];
    if (!['build', 'combine'].includes(c.mode)) return ['mode must be build or combine'];
    Object.keys(c).forEach((k) => { if (!['mode', 'min', 'max', 'asks', ...(c.mode === 'build' ? ['show'] : [])].includes(k)) e.push('unknown key: ' + k); });
    if (!Number.isInteger(c.min) || !Number.isInteger(c.max) || c.max - c.min < 4 || c.max - c.min > 16) return [...e, 'min and max: whole numbers, 4 to 16 apart'];
    if (c.mode === 'build' && !['rule', 'bracket'].includes(c.show)) e.push('show must be rule or bracket');
    if (!Array.isArray(c.asks) || !c.asks.length || c.asks.length > 6) return [...e, 'asks: 1 to 6'];
    c.asks.forEach((q, i) => {
      if (c.mode === 'build') { const m = badI(q, c); if (m) e.push(`asks ${i}: ${m}`); return; }
      const m = !q || !['∩', '∪'].includes(q.op) ? 'op must be ∩ or ∪' : badI(q.a, c) || badI(q.b, c); if (m) e.push(`asks ${i}: ${m}`); else if (!join(q.a, q.b, q.op)) e.push(`asks ${i}: the answer is not one interval`);
    });
    return e;
  }
  const keys = (c) => ({ targets: ['end:*', 'end:lo:*', 'end:hi:*', 'test:*', ...c.asks.map((_, i) => 'ask:' + i), 'ask:*'], events: ['changed', 'tested:in', 'tested:out', ...c.asks.flatMap((_, i) => ['picked:' + i, 'built:' + i])] });
  const br = (v) => `${v.loIn ? '[' : '('}${v.lo === null ? '−∞' : mi(v.lo)}, ${v.hi === null ? '∞' : mi(v.hi)}${v.hiIn ? ']' : ')'}`;
  const ru = (v) => (v.lo === null && v.hi === null ? '{x : x ∈ R}' : v.lo === null ? `{x : x ∈ R, x ${v.hiIn ? '≤' : '<'} ${mi(v.hi)}}` : v.hi === null ? `{x : x ∈ R, x ${v.loIn ? '≥' : '>'} ${mi(v.lo)}}` : `{x : x ∈ R, ${mi(v.lo)} ${v.loIn ? '≤' : '<'} x ${v.hiIn ? '≤' : '<'} ${mi(v.hi)}}`);
  const css = `
.ivl > * { flex: 0 0 auto; }
.ivl { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.ivl-row { display: flex; flex-wrap: wrap; gap: 8px; }
.ivl button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 10px; font: inherit; font-weight: 700; font-size: 16px; cursor: pointer; }
.ivl button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.ivl-box { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 12px 8px; color: #1C1B1A; text-align: center; } .ivl-box svg { display: block; width: 100%; max-width: 560px; margin: 0 auto; }
.ivl-h { margin: 0; font-weight: 700; font-size: 18px; text-align: center; } .ivl-f { display: grid; gap: 4px; font-weight: 800; font-size: 18px; margin-top: 6px; } .ivl-f small { font-size: 14px; color: #C2410C; }
.ivl-ends { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; } .ivl-end { border: 1.5px solid var(--line); border-radius: 14px; padding: 8px; display: grid; gap: 8px; } .ivl-end p { margin: 0; font-weight: 700; font-size: 15px; } .ivl-end div { display: flex; flex-wrap: wrap; gap: 6px; }
.ivl-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; } .ivl-note.ok { background: #E4F3EA; color: #1C1B1A; } .ivl-note.no { background: #FBE6E3; color: #1C1B1A; }
.ivl-t { display: flex; gap: 8px; align-items: center; justify-content: center; font-weight: 700; } .ivl-t b { min-width: 56px; text-align: center; font-size: 18px; }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), mid = Math.round((c.min + c.max) / 2);
    const fresh = () => ({ lo: mid - 1, hi: mid + 1, loIn: false, hiIn: false });
    const S = { i: 0, v: fresh(), x: mid, msg: null }; let dead = false;
    const goal = () => { const q = c.asks[S.i]; return norm(c.mode === 'build' ? q : join(q.a, q.b, q.op)); };
    const X = (v) => 24 + (v - c.min) * 312 / (c.max - c.min);
    function bar(v, y, col) {
      const a = v.lo === null ? 6 : X(v.lo), b = v.hi === null ? 354 : X(v.hi), dot = (x, on) => `<circle cx="${x}" cy="${y}" r="7" fill="${on ? col : '#FFFDF9'}" stroke="${col}" stroke-width="3"/>`;
      return `<path d="M${a} ${y}H${b}" stroke="${col}" stroke-width="6"/>${v.lo === null ? `<path d="M16 ${y - 8}L5 ${y}L16 ${y + 8}" fill="none" stroke="${col}" stroke-width="4"/>` : dot(a, v.loIn)}${v.hi === null ? `<path d="M344 ${y - 8}L355 ${y}L344 ${y + 8}" fill="none" stroke="${col}" stroke-width="4"/>` : dot(b, v.hiIn)}`;
    }
    function line() {
      const q = c.asks[S.i], two = c.mode === 'combine', y = two ? 128 : 60, st = c.max - c.min > 10 ? 2 : 1, inn = has(S.v, S.x);
      return `<svg viewBox="0 0 360 ${y + 44}" role="img" aria-label="${esc(br(S.v))}">${two ? `<text x="12" y="20" font-size="15" font-weight="700" fill="#0369A1">A = ${br(norm(q.a))}</text>${bar(norm(q.a), 34, '#0369A1')}<text x="12" y="64" font-size="15" font-weight="700" fill="#6D28D9">B = ${br(norm(q.b))}</text>${bar(norm(q.b), 78, '#6D28D9')}` : ''}
        <path d="M4 ${y}H356" stroke="#1C1B1A" stroke-width="2"/>${Array.from({ length: c.max - c.min + 1 }, (_, k) => c.min + k).map((v) => `<path d="M${X(v)} ${y - 6}V${y + 6}" stroke="#1C1B1A" stroke-width="1.5"/>${(v - c.min) % st ? '' : `<text x="${X(v)}" y="${y + 28}" text-anchor="middle" font-size="14" font-weight="700" fill="#1C1B1A">${mi(v)}</text>`}`).join('')}${bar(S.v, y, '#C2410C')}<path d="M${X(S.x)} ${y - 12}l-8 -14h16z" fill="${inn ? '#0F766E' : '#B42318'}"/></svg>`;
    }
    const b = (key, html, on, label) => `<button type="button" data-key="${key}"${on == null ? '' : ` aria-pressed="${!!on}"`}${label ? ` aria-label="${label}"` : ''}>${html}</button>`;
    function draw() {
      const q = c.asks[S.i], ok = eq(S.v, goal());
      const end = (k) => { const v = S.v[k], nm = k === 'lo' ? t('Left end', 'बायाँ सिरा') : t('Right end', 'दायाँ सिरा'); return `<div class="ivl-end" data-key="end:${k}:*"><p>${nm}: ${v === null ? (k === 'lo' ? '−∞' : '∞') : mi(v)}</p><div>${b(`end:${k}:-`, '◀', null, nm + ' −1')}${b(`end:${k}:+`, '▶', null, nm + ' +1')}${b(`end:${k}:inf`, k === 'lo' ? '−∞' : '∞', v === null, nm + ' ' + t('no limit', 'कोई हद नहीं'))}</div><div>${b(`end:${k}:in`, S.v[k + 'In'] ? t('● in', '● शामिल') : t('○ out', '○ बाहर'), S.v[k + 'In'])}</div></div>`; };
      root.innerHTML = `<div class="ivl">${c.asks.length > 1 ? `<div class="ivl-row" role="group">${c.asks.map((_, i) => b('ask:' + i, (i + 1) + '', i === S.i)).join('')}</div>` : ''}
        <p class="ivl-h">${t('Build', 'बनाओ')}: ${c.mode === 'combine' ? `A ${q.op} B` : c.show === 'rule' ? ru(norm(q)) : br(norm(q))}</p>
        <div class="ivl-box">${line()}<div class="ivl-f"><small>${t('What you have now', 'अभी तुम्हारे पास')}</small><span>${br(S.v)}</span><span>${ru(S.v)}</span></div></div>
        <div class="ivl-ends" data-key="end:*">${end('lo')}${end('hi')}</div>
        <p class="ivl-note ${ok ? 'ok' : S.msg ? S.msg[1] : ''}" aria-live="polite">${S.msg && S.msg[2] ? S.msg[0] : ok ? t('Built. Both forms name the same set of real numbers.', 'बन गया। दोनों रूप वास्तविक संख्याओं का एक ही समुच्चय बताते हैं।') : t('A filled dot is in the set. A hollow dot is not.', 'भरा हुआ बिंदु समुच्चय में है। ख़ाली बिंदु नहीं है।')}</p>
        <div class="ivl-t">${t('Test a number', 'संख्या जाँचो')} ${b('test:-', '−', null, '−0.5')}<b>${mi(S.x)}</b>${b('test:+', '+', null, '+0.5')}</div></div>`;
    }
    function act(k) {
      const [a, v, d] = k.split(':'), out = [];
      if (a === 'ask') { S.i = +v; S.v = fresh(); S.msg = null; out.push('picked:' + v); }
      else if (a === 'end') {
        const n = { ...S.v };
        if (d === 'inf') { if (n[v] === null) n[v] = v === 'lo' ? c.min : c.max; else { n[v] = null; n[v + 'In'] = false; } }
        else if (d === 'in') { if (n[v] === null) { S.msg = [t('∞ is not a number, so that end stays open.', '∞ कोई संख्या नहीं है, इसलिए वह सिरा खुला ही रहता है।'), 'no', true]; draw(); return; } n[v + 'In'] = !n[v + 'In']; }
        else { n[v] = n[v] === null ? (v === 'lo' ? c.min : c.max) : n[v] + (d === '+' ? 1 : -1); if (n[v] < c.min || n[v] > c.max) return; }
        if (F(n) >= G(n)) return;
        S.v = n; S.msg = null; out.push('changed'); if (eq(n, goal())) { out.push('built:' + S.i); api.record(br(n) + ' ✓'); }
      } else if (a === 'test') {
        const x = S.x + (v === '+' ? 0.5 : -0.5); if (x < c.min || x > c.max) return; S.x = x; const y = has(S.v, x), s = S.v.lo === null && S.v.hi === null ? `${mi(x)} ∈ R` : ru(S.v).replace('{x : x ∈ R, ', '').replace('}', '').replace('x', mi(x));
        S.msg = [`${s}: ${y ? t('true', 'सही') : t('false', 'ग़लत')}. ${mi(x)} ${y ? '∈' : '∉'} ${br(S.v)}`, y ? 'ok' : 'no', true]; out.push(y ? 'tested:in' : 'tested:out');
      } else return;
      draw(); out.forEach((e) => api.emit(e));
      const f = [...root.querySelectorAll('button')].find((z) => z.dataset.key === k); if (f) f.focus({ preventScroll: true });
    }
    const click = (ev) => { const z = ev.target.closest('button[data-key]'); if (!z || dead) return; if (!api.allowed(z.dataset.key)) { api.nudge(z.dataset.key); return; } act(z.dataset.key); };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'interval', css, validate, keys, mount,
    demo: { mode: 'build', min: -5, max: 5, show: 'rule', asks: [{ lo: -2, hi: 3, loIn: true, hiIn: false }, { lo: 1, hi: null, loIn: true, hiIn: false }] },
    meta: {
      id: 'interval', colour: '#0369A1', tier: 'easy', name: t2('Interval line', 'अंतराल रेखा'),
      about: t2('Build an interval on the real line, choose which ends are in, test numbers, and combine two intervals.', 'वास्तविक रेखा पर अंतराल बनाओ, तय करो कौन सा सिरा शामिल है, संख्याएँ जाँचो और दो अंतराल मिलाओ।'),
      subjects: 'maths 11–12 (intervals, linear inequalities, domain and range), economics (price bands)',
      config: "{ mode: 'build', min, max (4–16 apart), show: 'rule'|'bracket', asks: [{ lo: number|null, hi: number|null, loIn, hiIn } ×1–6] } | { mode: 'combine', min, max, asks: [{ a: interval, b: interval, op: '∩'|'∪' }] } (the answer must be one interval)",
      targets: ['end:*', 'end:lo:*', 'end:hi:*', 'test:*', 'test:+', 'test:-', 'ask:<n>'],
      events: ['changed', 'built:<n>', 'picked:<n>', 'tested:in', 'tested:out'],
      notes: 'end:* allows every end control in one guided step. Test numbers move by 0.5 from the middle of the line.',
    },
  });
})();
