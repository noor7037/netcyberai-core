// Template: Unit cost desk. One set of figures, three desks. The child works out last month's result, watches the cost of one
// unit fall as the fixed cost is shared by more units, then forecasts plans and picks the one with the highest profit.
//   result:  profit = units x price - (fixed + running cost of one x units)      (a period that is over)
//   cost:    cost of one unit = fixed / units + running cost of one              (looks inside a product)
//   plan:    forecast profit of each plan by the same rule, with its own units, price and extra fixed cost (looks ahead)
// Config: { product: text (plural), one: text (one unit), period: text, fixed: [1-4 of { name, amount }], each: [1-4 of { name, amount }],
//   last: { units, price }, range: { min, max, step }, plans: [2-3 of { id, name, units, price, extra }] }   amounts in whole rupees
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const sum = (a) => a.reduce((s, x) => s + x.amount, 0);
  const grp = (n) => { const s = String(n); return s.length < 4 ? s : s.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',') + ',' + s.slice(-3); };
  const inr = (v) => { const a = Math.round(Math.abs(v) * 100) / 100, r = Math.floor(a), q = Math.round((a - r) * 100); return (v < 0 ? '−' : '') + '₹' + grp(r) + (q ? '.' + String(q).padStart(2, '0') : ''); };
  const read = (s) => { const x = String(s).replace(/[₹,\s]/g, ''); return /^\d+(\.\d+)?$/.test(x) ? +x : null; };
  const one = (c, u) => sum(c.fixed) / u + sum(c.each), profit = (c, u, p, x) => u * p - sum(c.fixed) - (x || 0) - sum(c.each) * u;
  const okT = (x) => !!(x && typeof x.en === 'string' && x.en.trim() && typeof x.hi === 'string' && x.hi.trim());
  const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = []; ['product', 'one', 'period'].forEach((k) => { if (!okT(c[k])) e.push(k + ': needs en and hi'); });
    ['fixed', 'each'].forEach((k) => { if (!Array.isArray(c[k]) || !c[k].length || c[k].length > 4 || !c[k].every((x) => okT(x.name) && int(x.amount, 1, 1e8))) e.push(k + ': 1 to 4 of { name, amount }'); });
    if (!c.last || !int(c.last.units, 1, 1e6) || !int(c.last.price, 1, 1e6)) e.push('last: units and price');
    const r = c.range; if (!r || !int(r.min, 1, 1e6) || !int(r.max, r.min + 1, 1e6) || !int(r.step, 1, r.max)) e.push('range: min, max, step');
    if (!Array.isArray(c.plans) || c.plans.length < 2 || c.plans.length > 3 || !c.plans.every((p) => /^[a-z0-9-]+$/.test(p.id || '') && okT(p.name) && int(p.units, 1, 1e6) && int(p.price, 1, 1e6) && int(p.extra, 0, 1e8))) e.push('plans: 2 or 3 of { id, name, units, price, extra }');
    if (e.length) return e;
    if (c.last.units < r.min || c.last.units > r.max || (c.last.units - r.min) % r.step) e.push('last.units must lie on the range');
    if (!Number.isInteger(one(c, c.last.units) * 100)) e.push('the cost of one unit at last.units must be exact in paise');
    const f = c.plans.map((p) => profit(c, p.units, p.price, p.extra)).sort((a, b) => b - a); if (f[0] === f[1]) e.push('two plans tie for the best forecast');
    return e;
  }
  const keys = (c) => ({ targets: ['desk:*', 'desk:open:result', 'desk:open:cost', 'desk:open:plan', 'desk:units', 'desk:write:profit', 'desk:write:one', ...c.plans.map((p) => 'desk:plan:' + p.id), 'desk:plan:*'], events: ['opened:result', 'opened:cost', 'opened:plan', 'units:more', 'units:less', 'units:most', 'found:profit', 'found:one', 'figure:wrong', 'chose:best', 'chose:other'] });
  const css = `
.ucst { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); } .ucst > * { flex: 0 0 auto; }
.ucst button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 8px 14px; font: inherit; font-weight: 700; cursor: pointer; } .ucst button[aria-pressed="true"] { background: #FBF1D3; border-color: #E8702A; color: #1C1B1A; } .ucst button.go { background: #0F766E; border-color: #0F766E; color: #fff; }
.ucst-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; } .ucst-tabs button { flex: 1 1 0; min-width: 0; padding: 8px 4px; font-size: 13px; } .ucst-tabs small { display: block; font-weight: 600; font-size: 13px; }
.ucst-p { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 14px; padding: 12px; color: #1C1B1A; } .ucst-p table { width: 100%; border-collapse: collapse; font-size: 15px; } .ucst-p td { padding: 6px 2px; border-bottom: 1px solid #E7E1D6; } .ucst-p td:last-child { text-align: right; font-weight: 700; white-space: nowrap; } .ucst-p .sum td { border-top: 2px solid #1C1B1A; font-weight: 800; }
.ucst-p svg { display: block; width: 100%; max-width: 460px; margin: auto; } .ucst-p rect { transition: all .3s ease; } .ucst h3 { margin: 0 0 6px; font-size: 17px; }
.ucst-plans { display: grid; grid-template-columns: repeat(auto-fit, minmax(92px, 1fr)); gap: 6px; } .ucst .ucst-plans button { padding: 8px 4px; background: #FFFDF9; color: #1C1B1A; font-size: 14px; display: flex; flex-direction: column; align-items: center; } .ucst-plans small, .ucst-plans i { font-style: normal; font-size: 13px; font-weight: 600; } .ucst-plans b { flex: 1; } .ucst-plans svg { width: 100%; max-width: 130px; } .ucst-plans em { font-style: normal; font-weight: 800; border-top: 2px solid #1C1B1A; width: 88%; } .ucst .s { color: #0F766E; } .ucst .e { color: #B42318; } .ucst-key { margin: 0; padding: 6px 10px; font-size: 14px; font-weight: 700; background: #FFFDF9; border-radius: 10px; }
.ucst-ask { display: flex; flex-wrap: wrap; gap: 8px; padding: 10px; border: 1.5px dashed #E8702A; border-radius: 14px; } .ucst-ask label { flex: 1 1 100%; font-weight: 700; } .ucst input { min-height: 44px; width: 150px; border-radius: 12px; border: 1.5px solid var(--ink-2); background: var(--surface); color: var(--ink); padding: 0 12px; font: inherit; font-size: 18px; font-weight: 700; }
.ucst-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; } .ucst-note.ok { background: #E4F3EA; color: #1C1B1A; } .ucst-note.no { background: #FBE6E3; color: #1C1B1A; }
@media (prefers-reduced-motion: reduce) { .ucst * { transition: none !important; } }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), T = (x) => esc(api.t(x));
    const S = { tab: 'result', u: c.last.units, got: {}, pick: null, note: null, tone: '', typed: '' }; let dead = false;
    const F = sum(c.fixed), V = sum(c.each), row = (n, v, k) => `<tr class="${k || ''}"><td>${n}</td><td>${v}</td></tr>`;
    const btn = (key, html, on, cls) => `<button type="button" data-key="${key}" class="${cls || ''}"${on == null ? '' : ` aria-pressed="${!!on}"`}>${html}</button>`;
    const ask = (k, lab) => `<div class="ucst-ask"><label for="ucst-in">${lab}</label><input id="ucst-in" inputmode="decimal" autocomplete="off" placeholder="₹" value="${esc(S.typed)}">${btn('desk:write:' + k, t('Write it', 'लिखो'), null, 'go')}</div>`;
    function result() {
      const u = c.last.units, r = u * c.last.price, all = F + V * u, top = Math.max(r, all), h = (v) => (190 * v) / top, C = ['#FBE6E3', '#FBF1D3', '#EFE9FB', '#E3EEF9'];
      let y = 204, low = 182; const parts = [...c.fixed.map((x) => [T(x.name), x.amount]), ...c.each.map((x) => [T(x.name), x.amount * u, `${grp(u)} × ${inr(x.amount)} = `])].map(([n, v, by], i) => { y -= h(v); const m = Math.min(y + h(v) / 2, low); low = m - 33; return `<rect x="150" y="${y.toFixed(1)}" width="52" height="${h(v).toFixed(1)}" fill="${C[i % 4]}" stroke="#C2410C" stroke-width="2"/><text x="210" y="${(m - 2).toFixed(1)}" font-size="13" font-weight="600" fill="#1C1B1A">${n}</text><text x="210" y="${(m + 14).toFixed(1)}" font-size="13" font-weight="800" fill="#1C1B1A">${by || ''}${inr(v)}</text>`; }).join('');
      const gap = Math.abs(r - all), gy = 204 - h(top), gx = r >= all ? 150 : 40;
      return `<div class="ucst-p"><h3>${T(c.period)}</h3><svg viewBox="0 0 360 236" role="img" aria-label="${t('Sales against total expenses', 'विक्रय और कुल व्यय')}"><rect x="40" y="${(204 - h(r)).toFixed(1)}" width="80" height="${h(r).toFixed(1)}" fill="#E4F3EA" stroke="#0F766E" stroke-width="2"/><text x="80" y="${(196 - h(r) / 2).toFixed(1)}" font-size="13" font-weight="600" text-anchor="middle" fill="#1C1B1A">${grp(u)} ×</text><text x="80" y="${(212 - h(r) / 2).toFixed(1)}" font-size="13" font-weight="600" text-anchor="middle" fill="#1C1B1A">${inr(c.last.price)}</text>${parts}<rect x="${gx}" y="${gy.toFixed(1)}" width="${gx === 150 ? 52 : 80}" height="${h(gap).toFixed(1)}" fill="${S.got.profit ? '#0F766E' : '#FFFDF9'}" stroke="#0F766E" stroke-width="2" stroke-dasharray="${S.got.profit ? '0' : '5 4'}"/><text x="210" y="${Math.min(gy + h(gap) / 2 + 5, low + 8).toFixed(1)}" font-size="14" font-weight="800" fill="#0F766E">${r >= all ? t('Profit', 'लाभ') : t('Loss', 'हानि')} ${S.got.profit ? inr(gap) : '?'}</text><path d="M20 204H346" stroke="#1C1B1A" stroke-width="2"/><text x="80" y="225" font-size="13" font-weight="800" text-anchor="middle" fill="#1C1B1A">${t('Sales', 'विक्रय')} ${inr(r)}</text><text x="246" y="225" font-size="13" font-weight="800" text-anchor="middle" fill="#1C1B1A">${t('Expenses', 'व्यय')} ${inr(all)}</text></svg></div>${S.got.profit ? '' : ask('profit', t('Sales − total expenses = ?', 'विक्रय − कुल व्यय = ?'))}`;
    }
    function cost() {
      const u = S.u, hi = one(c, c.range.min), f = F / u, H = 150, y = (v) => (v / hi) * H, w = 300, show = S.got.one || u !== c.last.units;
      const pts = []; for (let q = c.range.min; q <= c.range.max; q += c.range.step) pts.push(`${(30 + ((q - c.range.min) / (c.range.max - c.range.min)) * w).toFixed(1)},${(170 - y(one(c, q))).toFixed(1)}`);
      const x = 30 + ((u - c.range.min) / (c.range.max - c.range.min)) * w, bx = Math.min(300, Math.max(16, x - 14));
      return `<div class="ucst-p"><h3>${t('Cost of', 'लागत:')} ${T(c.one)}</h3><svg viewBox="0 0 360 200" role="img" aria-label="${t('Cost of one unit against the number made', 'बनाई गई गिनती के साथ एक की लागत')}"><path d="M24 14V170H346" fill="none" stroke="#1C1B1A" stroke-width="2"/><polyline points="${pts.join(' ')}" fill="none" stroke="#6D28D9" stroke-width="2.5" stroke-dasharray="6 5"/><rect x="${bx}" y="${(170 - y(V)).toFixed(1)}" width="28" height="${y(V).toFixed(1)}" fill="#E4F3EA" stroke="#0F766E" stroke-width="2"/><rect x="${bx}" y="${(170 - y(V + f)).toFixed(1)}" width="28" height="${y(f).toFixed(1)}" fill="#FBF1D3" stroke="#C2410C" stroke-width="2"/><text x="30" y="190" font-size="13" fill="#1C1B1A">${grp(c.range.min)}</text><text x="330" y="190" font-size="13" text-anchor="middle" fill="#1C1B1A">${grp(c.range.max)}</text><text x="185" y="190" font-size="13" font-weight="700" text-anchor="middle" fill="#1C1B1A">${T(c.product)}</text></svg>
        <table><tbody>${row(`<span style="background:#FBF1D3;border:1.5px solid #C2410C;padding:0 6px"></span> ${t('Fixed cost shared', 'बँटी हुई स्थिर लागत')}: ${inr(F)} ÷ ${grp(u)}`, show ? inr(f) : '…')}${row(`<span style="background:#E4F3EA;border:1.5px solid #0F766E;padding:0 6px"></span> ${t('Running cost of one', 'एक पर सीधी लागत')}`, inr(V))}${row(t('Cost of one', 'एक की लागत'), show ? inr(f + V) : '?', 'sum')}</tbody></table></div>
        ${S.got.one ? `<div class="ucst-row" data-key="desk:units">${btn('desk:units:less', '−')}<b>${grp(u)} ${T(c.product)}</b>${btn('desk:units:more', '+')}</div>` : ask('one', `${t('Fixed cost ÷ number made + running cost of one = ?', 'स्थिर लागत ÷ गिनती + एक पर सीधी लागत = ?')}`)}`;
    }
    function plan() {
      const fs = c.plans.map((p) => profit(c, p.units, p.price, p.extra)), ex = (p) => F + p.extra + V * p.units, top = Math.max(...c.plans.map((p) => Math.max(ex(p), p.units * p.price))), h = (v) => (110 * v) / top;
      return `<div class="ucst-plans">${c.plans.map((p, i) => `<button type="button" data-key="desk:plan:${p.id}" aria-pressed="${S.pick === p.id}"><b>${T(p.name)}</b><small>${grp(p.units)} × ${inr(p.price)}</small><svg viewBox="0 0 110 126" aria-hidden="true"><rect x="12" y="${(120 - h(p.units * p.price)).toFixed(1)}" width="38" height="${h(p.units * p.price).toFixed(1)}" fill="#E4F3EA" stroke="#0F766E" stroke-width="2.5"/><rect x="58" y="${(120 - h(ex(p))).toFixed(1)}" width="38" height="${h(ex(p)).toFixed(1)}" fill="#FBE6E3" stroke="#B42318" stroke-width="2.5"/>${S.pick && fs[i] > 0 ? `<rect x="58" y="${(120 - h(p.units * p.price)).toFixed(1)}" width="38" height="${h(fs[i]).toFixed(1)}" fill="#0F766E"/>` : ''}<path d="M4 120H106" stroke="#1C1B1A" stroke-width="2.5"/></svg><i class="s">${inr(p.units * p.price)}</i><i class="e">− ${inr(ex(p))}</i><em>= ${S.pick ? inr(fs[i]) : '?'}</em></button>`).join('')}</div><p class="ucst-key"><span class="s">■ ${t('expected sales', 'अनुमानित विक्रय')}</span> <span class="e">■ ${t('expected expenses', 'अनुमानित व्यय')}</span></p>`;
    }
    const TAB = { result: [t2('Financial', 'वित्तीय'), t2('what happened', 'क्या हुआ')], cost: [t2('Cost', 'लागत'), t2('cost of one', 'एक कितने का')], plan: [t2('Management', 'प्रबंधकीय'), t2('what next', 'अब क्या')] };
    function draw() { root.innerHTML = `<div class="ucst"><div class="ucst-row ucst-tabs">${Object.keys(TAB).map((k) => btn('desk:open:' + k, `${T(TAB[k][0])}<small>${T(TAB[k][1])}</small>`, S.tab === k)).join('')}</div>${{ result, cost, plan }[S.tab]()}<p class="ucst-note ${S.tone}" aria-live="polite">${S.note ? T(S.note) : { result: t('The month is over. Find its result.', 'महीना बीत चुका है। उसका नतीजा निकालो।'), cost: t('Look inside one unit.', 'एक यूनिट के अंदर देखो।'), plan: t('Work out each plan, then choose the one with the best result.', 'हर योजना का हिसाब लगाओ, फिर सबसे अच्छे नतीजे वाली चुनो।') }[S.tab]}</p></div>`; }
    function act(k, typed) {
      const [, a, v] = k.split(':'), out = []; let note = null, tone = '';
      if (a === 'open') { S.tab = v; S.typed = ''; out.push('opened:' + v); }
      else if (a === 'write') {
        const want = v === 'profit' ? Math.abs(profit(c, c.last.units, c.last.price)) : one(c, c.last.units), p = read(typed);
        if (p != null && Math.abs(p - want) < 0.005) { S.got[v] = true; S.typed = ''; tone = 'ok'; note = v === 'profit' ? t2(`Yes: ${inr(want)}.`, `हाँ: ${inr(want)}।`) : t2(`Yes: ${inr(want)}. Now use + and − to change how many are made.`, `हाँ: ${inr(want)}। अब + और − से गिनती बदलो।`); out.push('found:' + v); api.record(v + ' = ' + inr(want)); }
        else { S.typed = typed; tone = 'no'; note = p == null ? t2('Write only the number.', 'सिर्फ़ संख्या लिखो।') : v === 'profit' ? t2('Not yet. Take the total expenses from the sales.', 'अभी नहीं। विक्रय में से कुल व्यय घटाओ।') : t2('Not yet. First share the fixed cost, then add the running cost of one.', 'अभी नहीं। पहले स्थिर लागत बाँटो, फिर एक की सीधी लागत जोड़ो।'); out.push('figure:wrong'); }
      } else if (a === 'units') {
        const n = S.u + (v === 'more' ? 1 : -1) * c.range.step; if (n < c.range.min || n > c.range.max) return; const was = one(c, S.u); S.u = n;
        note = t2(`Cost of one: ${inr(was)} → ${inr(one(c, n))}. The fixed cost is shared by ${n > c.last.units ? 'more' : 'fewer'} units than last month.`, `एक की लागत: ${inr(was)} → ${inr(one(c, n))}। स्थिर लागत अब पिछली बार से ${n > c.last.units ? 'ज़्यादा' : 'कम'} यूनिट में बँटी है।`);
        if (n === c.last.units) note = t2(`Back at last month’s number: ${inr(one(c, n))}.`, `पिछली बार वाली गिनती: ${inr(one(c, n))}।`); out.push('units:' + v); if (n === c.range.max) out.push('units:most');
      } else if (a === 'plan') {
        const best = c.plans.reduce((b, p) => (profit(c, p.units, p.price, p.extra) > profit(c, b.units, b.price, b.extra) ? p : b)), ok = best.id === v; S.pick = v; tone = ok ? 'ok' : 'no';
        note = ok ? t2('Yes. By these estimates this plan gives the best result.', 'हाँ। इन अनुमानों से सबसे अच्छा नतीजा इसी योजना का है।') : t2('Compare the expected results. Another plan does better.', 'अनुमानित नतीजों की तुलना करो। दूसरी योजना का नतीजा बेहतर है।'); out.push(ok ? 'chose:best' : 'chose:other');
      } else return;
      S.note = note; S.tone = tone; draw(); out.forEach((e) => api.emit(e));
      const f = [...root.querySelectorAll('button')].find((x) => x.dataset.key === k); if (f) f.focus({ preventScroll: true });
    }
    const go = (b) => { const k = b.dataset.key; if (!api.allowed(k) && !(k.startsWith('desk:units') && api.allowed('desk:units'))) { api.nudge(k); return; } const i = root.querySelector('#ucst-in'); act(k, i ? i.value : ''); };
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (b && !dead) go(b); };
    const key = (ev) => { if (ev.key === 'Enter' && ev.target.id === 'ucst-in') { ev.preventDefault(); go(ev.target.parentNode.querySelector('button')); } };
    root.addEventListener('click', click); root.addEventListener('keydown', key); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.removeEventListener('keydown', key); root.innerHTML = ''; } };
  }
  const demo = { product: t2('cakes', 'केक'), one: t2('one cake', 'एक केक'), period: t2('Last month', 'पिछला महीना'), fixed: [{ name: t2('Rent', 'किराया'), amount: 12000 }, { name: t2('Baker’s salary', 'बेकर का वेतन'), amount: 18000 }], each: [{ name: t2('Flour, eggs, cream', 'मैदा, अंडे, क्रीम'), amount: 110 }, { name: t2('Box and gas', 'डिब्बा और गैस'), amount: 40 }], last: { units: 300, price: 300 }, range: { min: 100, max: 600, step: 50 }, plans: [{ id: 'same', name: t2('Go on as now', 'जैसा है वैसा ही'), units: 300, price: 300, extra: 0 }, { id: 'counter', name: t2('Second counter', 'दूसरा काउंटर'), units: 500, price: 300, extra: 20000 }] };
  NCA_T.register({ id: 'unitcost', css, validate, keys, mount, demo, meta: {
    id: 'unitcost', colour: '#6D28D9', tier: 'medium', name: t2('Unit cost desk', 'यूनिट लागत डेस्क'),
    about: t2('Find last month’s profit, see how the cost of one unit changes with the number made, and choose a plan by its forecast.', 'पिछले महीने का लाभ निकालो, देखो कि गिनती बदलने से एक यूनिट की लागत कैसे बदलती है, और अनुमान से योजना चुनो।'),
    subjects: 'accountancy 11 (branches of accounting), business studies 11–12, economics 11 (average cost)',
    config: '{ product, one, period: {en,hi}, fixed: [{ name, amount } ×1–4], each: [{ name, amount } ×1–4], last: { units, price }, range: { min, max, step }, plans: [{ id, name, units, price, extra } ×2–3] }',
    targets: ['desk:*', 'desk:open:<result|cost|plan>', 'desk:write:profit', 'desk:write:one', 'desk:units', 'desk:plan:<id>', 'desk:plan:*'],
    events: ['opened:<desk>', 'found:profit', 'found:one', 'figure:wrong', 'units:more', 'units:less', 'units:most', 'chose:best', 'chose:other'],
    notes: 'Profit = units × price − fixed − running cost × units. The + and − for units appear after the child has found the cost of one.' } });
})();
