// Template: Decision desk. The child makes one choice on each card, runs it, and reads what follows. Every result is
// worked out from rules the lab states and shows: each line is a formula over the numbers the choices set. A choice can
// be the child's own decision or something that just happens (a fire, a weak season). Past runs stay side by side.
// Nothing is scored by opinion: the verdict shown is the first one whose condition is true for the numbers.
// Config:
//   { vars?: { name: number }, levers: [1-6 { id, label, world?: true, options: [2-4 { id, label, set: { name: number } }] }],
//     lines: [1-10 { id, label, how, f: formula, unit?: 'rs'|'pct'|'x'|'', hide?: true, main?: true }],
//     verdicts: [1-8 { id, when: formula, tone: 'good'|'bad'|'note', text }],
//     scene?: [1-5 { id, icon, f: formula, per?: number, label }] }
// A scene is the picture at the top: each row draws one small icon for every `per` of its formula (at most 20), and
// redraws as soon as a choice is made. Icons: person crate coin shop bag doc truck factory flame share house. An option may
// carry the same `icon` name, which is drawn on its button.
// Formulas: numbers, names, + - * / ( ), < > <= >= == (1 when true), min(a,b) max(a,b). Later lines may use earlier ids.
(function () {
  const { esc } = window.NCA_LIB;

  // A small arithmetic reader; no eval. compile(text) returns { run(scope), names }.
  function compile(text) {
    const tk = String(text).match(/\s+|\d+(\.\d+)?|[A-Za-z_]\w*|<=|>=|==|[-+*/()<>,]|./g) || [];
    const a = tk.filter((x) => x.trim()); let i = 0; const names = new Set();
    const eat = (x) => { if (a[i] !== x) throw new Error(`expected "${x}" in "${text}"`); i++; };
    const atom = () => {
      const x = a[i++];
      if (x === '(') { const v = cmp(); eat(')'); return v; }
      if (x === '-') { const v = atom(); return (s) => -v(s); }
      if (/^\d/.test(x || '')) { const n = +x; return () => n; }
      if (x === 'min' || x === 'max') { eat('('); const l = cmp(); eat(','); const r = cmp(); eat(')'); return (s) => Math[x](l(s), r(s)); }
      if (/^[A-Za-z_]/.test(x || '')) { names.add(x); return (s) => s[x]; }
      throw new Error(`cannot read "${text}"`);
    };
    const bin = (next, ops) => () => {
      let l = next();
      while (a[i] in ops) { const op = ops[a[i++]], p = l, r = next(); l = (s) => op(p(s), r(s)); }
      return l;
    };
    const mul = bin(atom, { '*': (x, y) => x * y, '/': (x, y) => x / y });
    const add = bin(mul, { '+': (x, y) => x + y, '-': (x, y) => x - y });
    const cmp = bin(add, { '<': (x, y) => +(x < y), '>': (x, y) => +(x > y), '<=': (x, y) => +(x <= y), '>=': (x, y) => +(x >= y), '==': (x, y) => +(x === y) });
    const run = cmp();
    if (i !== a.length) throw new Error(`cannot read "${text}"`);
    return { run, names };
  }

  // Work out every line and the verdict for one set of picks ({ leverId: optionId }).
  function solve(c, picks) {
    const s = Object.assign({}, c.vars);
    for (const lv of c.levers) Object.assign(s, lv.options.find((o) => o.id === picks[lv.id]).set);
    for (const l of c.lines) s[l.id] = Math.round(compile(l.f).run(s) * 100) / 100;
    const v = c.verdicts.find((x) => compile(x.when).run(s));
    return { s, verdict: v || null };
  }
  const combos = (c) => c.levers.reduce((all, lv) => all.flatMap((p) => lv.options.map((o) => Object.assign({}, p, { [lv.id]: o.id }))), [{}]);

  // small drawings in a 16 x 18 box
  const ICON = {
    person: '<circle cx="8" cy="4" r="3.5" fill="#F2C9A0" stroke="#1C1B1A"/><path d="M2 18L3 11Q8 6 13 11L14 18Z" fill="#0F766E" stroke="#1C1B1A"/>',
    crate: '<rect x="2" y="5" width="12" height="12" fill="#D9A05B" stroke="#1C1B1A"/><path d="M2 5L14 17M14 5L2 17" stroke="#1C1B1A"/>',
    coin: '<circle cx="8" cy="11" r="7" fill="#F4C430" stroke="#1C1B1A"/><path d="M5 9h6M5 12h5" stroke="#1C1B1A"/>',
    shop: '<rect x="2" y="9" width="12" height="9" fill="#FFFDF9" stroke="#1C1B1A"/><path d="M0 9L3 3h10l3 6Z" fill="#E8702A" stroke="#1C1B1A"/><rect x="6" y="12" width="4" height="6" fill="#FBF1D3" stroke="#1C1B1A"/>',
    bag: '<path d="M3 18Q0 10 6 7h4Q16 10 13 18Z" fill="#D9A05B" stroke="#1C1B1A"/><path d="M5 6h6" stroke="#1C1B1A" stroke-width="2"/>',
    doc: '<path d="M3 3h7l3 3v12H3Z" fill="#FFFDF9" stroke="#6D28D9" stroke-width="1.4"/><path d="M5 9h6M5 12h6M5 15h4" stroke="#6D28D9"/>',
    truck: '<rect x="0" y="6" width="10" height="8" fill="#E3EEF9" stroke="#0369A1"/><path d="M10 9h4l2 3v2h-6Z" fill="#FBF1D3" stroke="#C2410C"/><circle cx="4" cy="16" r="2"/><circle cx="12" cy="16" r="2"/>',
    factory: '<path d="M1 18V9l4-3v3l4-3v3h3V2h3v16Z" fill="#EFE9FB" stroke="#6D28D9"/>',
    flame: '<path d="M8 18Q1 15 4 8q1 3 3 3Q5 5 10 1q-1 5 3 7 3 8-5 10Z" fill="#E8702A" stroke="#B42318"/>',
    house: '<path d="M2 18V9L8 3l6 6v9Z" fill="#FFFDF9" stroke="#1C1B1A"/><path d="M0 10L8 2l8 8Z" fill="#B42318" stroke="#1C1B1A"/><rect x="6" y="12" width="4" height="6" fill="#FBF1D3" stroke="#1C1B1A"/>',
    share: '<path d="M2 3h12v10q0 4-6 5-6-1-6-5Z" fill="#E4F3EA" stroke="#0F766E" stroke-width="1.4"/><path d="M5 10l2 2 4-5" fill="none" stroke="#0F766E" stroke-width="1.6"/>',
  };
  const icon = (k, x, y, cls) => `<g transform="translate(${x} ${y})"><g${cls ? ` class="${cls}"` : ''}>${ICON[k]}</g></g>`;

  // the scene numbers for any set of picks, complete or not: a number not chosen yet counts as 0
  function peek(c, picks) {
    const s = {};
    for (const lv of c.levers) { for (const k of Object.keys(lv.options[0].set)) s[k] = 0; const o = lv.options.find((x) => x.id === picks[lv.id]); if (o) Object.assign(s, o.set); }
    Object.assign(s, c.vars);
    for (const l of c.lines) { const v = compile(l.f).run(s); s[l.id] = Number.isFinite(v) ? v : 0; }
    return s;
  }

  const bi = (x) => x && (typeof x === 'string' || (x.en && x.hi));
  const okId = (x) => /^[A-Za-z_]\w*$/.test(x || '');
  function validate(c) {
    const E = [];
    if (!Array.isArray(c.levers) || c.levers.length < 1 || c.levers.length > 6) return ['levers: 1 to 6'];
    if (!Array.isArray(c.lines) || c.lines.length < 1 || c.lines.length > 10) return ['lines: 1 to 10'];
    if (!Array.isArray(c.verdicts) || c.verdicts.length < 1 || c.verdicts.length > 8) return ['verdicts: 1 to 8'];
    const known = new Set(Object.keys(c.vars || {}));
    let set0 = null;
    for (const lv of c.levers) {
      if (!okId(lv.id) || !bi(lv.label)) E.push('lever: needs an id and a label');
      if (!Array.isArray(lv.options) || lv.options.length < 2 || lv.options.length > 4) return E.concat(`lever ${lv.id}: 2 to 4 options`);
      set0 = Object.keys(lv.options[0].set || {}).sort().join();
      for (const o of lv.options) {
        if (!okId(o.id) || !bi(o.label)) E.push(`lever ${lv.id}: every option needs an id and a label`);
        if (Object.keys(o.set || {}).sort().join() !== set0) E.push(`lever ${lv.id}: every option must set the same names`);
        if (!Object.values(o.set || {}).every(Number.isFinite)) E.push(`lever ${lv.id}: set values must be numbers`);
        Object.keys(o.set || {}).forEach((k) => known.add(k));
      }
    }
    for (const l of c.lines) {
      if (!okId(l.id) || !bi(l.label) || !bi(l.how)) E.push(`line ${l.id}: needs id, label and how`);
      try { for (const n of compile(l.f).names) if (!known.has(n)) E.push(`line ${l.id}: unknown name ${n}`); } catch (e) { E.push(e.message); }
      known.add(l.id);
    }
    for (const v of c.verdicts) {
      if (!okId(v.id) || !bi(v.text) || !['good', 'bad', 'note'].includes(v.tone)) E.push(`verdict ${v.id}: needs id, text and a tone`);
      try { for (const n of compile(v.when).names) if (!known.has(n)) E.push(`verdict ${v.id}: unknown name ${n}`); } catch (e) { E.push(e.message); }
    }
    for (const r of c.scene || []) {
      if (!okId(r.id) || !bi(r.label) || !ICON[r.icon]) E.push(`scene ${r.id}: needs id, label and a known icon`);
      try { for (const n of compile(r.f).names) if (!known.has(n)) E.push(`scene ${r.id}: unknown name ${n}`); } catch (e) { E.push(e.message); }
    }
    for (const lv of c.levers) for (const o of lv.options) if (o.icon && !ICON[o.icon]) E.push(`lever ${lv.id}: unknown icon ${o.icon}`);
    if (E.length) return E;
    for (const p of combos(c)) {
      const r = solve(c, p);
      if (c.lines.some((l) => !Number.isFinite(r.s[l.id]))) return ['a choice gives a number that is not finite: ' + JSON.stringify(p)];
      if (!r.verdict) return ['no verdict is true for ' + JSON.stringify(p)];
    }
    return E;
  }

  function keys(c) {
    const lv = (c && c.levers) || [];
    return {
      targets: [...lv.map((x) => 'lever:' + x.id), ...lv.flatMap((x) => (x.options || []).map((o) => `pick:${x.id}:${o.id}`)), 'run', 'reset'],
      events: [...lv.map((x) => `picked:${x.id}:*`), 'ran', 'verdict:*', 'reset'],
    };
  }

  const css = `
.dcn{display:flex;flex-direction:column;gap:12px;padding:12px;color:var(--ink,#1C1B1A)}
.dcn>*{flex:0 0 auto}
.dcn-stage{display:block;width:100%;height:auto;background:#FFFDF9;border:1.5px solid #E7E1D6;border-radius:14px}
.dcn-stage text{font-size:13px;font-weight:700;fill:#1C1B1A}
.dcn-pop{animation:dcn-pop .5s ease-out}
@keyframes dcn-pop{from{opacity:0;transform:translateY(-8px)}}
@media (prefers-reduced-motion:reduce){.dcn-pop{animation:none}}
.dcn button svg{width:22px;height:24px;vertical-align:middle;margin-right:6px}
.dcn-lv{border:1.5px solid var(--line,#E7E1D6);border-radius:14px;padding:10px;background:var(--surface,#FFFDF9)}
.dcn-lv.world{border-style:dashed;border-color:#6D28D9}
.dcn-lv h4{margin:0 0 8px;font-size:15px}
.dcn-lv h4 small{display:block;font-weight:500;color:#6D28D9}
.dcn-row{display:flex;flex-wrap:wrap;gap:8px}
.dcn button{min-height:44px;padding:8px 14px;border-radius:12px;border:2px solid var(--line,#E7E1D6);background:var(--surface,#FFFDF9);color:inherit;font:inherit;font-weight:600;cursor:pointer;flex:1 1 130px}
.dcn button[aria-pressed=true]{border-color:#0F766E;background:#0F766E;color:#fff}
.dcn button.dcn-run{background:#C2410C;border-color:#C2410C;color:#fff;font-size:17px}
.dcn button.dcn-run[aria-disabled=true]{opacity:.55}
.dcn button.dcn-reset{flex:0 0 auto}
.dcn-rules{border-radius:14px;background:#FBF1D3;color:#1C1B1A;padding:8px 12px;font-size:14px}
.dcn-rules summary{font-weight:700;min-height:32px;cursor:pointer}
.dcn-rules ul{margin:4px 0;padding-left:18px}
.dcn-out{display:flex;flex-direction:column;gap:6px}
.dcn-line{display:grid;grid-template-columns:1fr auto;gap:2px 10px;padding:6px 10px;border-radius:10px;background:var(--sunk,#E3EEF9)}
.dcn-line b{font-variant-numeric:tabular-nums;text-align:right}
.dcn-line.main{font-size:19px;border:2px solid #0369A1}
.dcn-line.neg b{color:#B42318}
.dcn-bar{grid-column:1/-1;height:8px;border-radius:6px;background:var(--line,#E7E1D6);overflow:hidden}
.dcn-bar i{display:block;height:100%;background:#0F766E;transform-origin:left;animation:dcn-grow .7s ease-out}
.dcn-line.neg .dcn-bar i{background:#B42318}
@keyframes dcn-grow{from{transform:scaleX(0)}}
@media (prefers-reduced-motion:reduce){.dcn-bar i{animation:none}}
.dcn-v{margin:0;padding:10px 12px;border-radius:12px;font-weight:700;background:#E3EEF9;color:#1C1B1A}
.dcn-v.good{background:#E4F3EA}.dcn-v.bad{background:#FBE6E3}
.dcn-hist{width:100%;border-collapse:collapse;font-size:13px}
.dcn-hist th,.dcn-hist td{border-bottom:1px solid var(--line,#E7E1D6);padding:5px 4px;text-align:left;vertical-align:top}
.dcn-hist td:last-child,.dcn-hist th:last-child{text-align:right;white-space:nowrap}`;

  function mount(root, c, api) {
    const T = (x) => esc(api.t(x)), t = (en, hi) => T({ en, hi });
    let picks = {}, result = null, history = [], dead = false;
    const main = c.lines.find((l) => l.main) || c.lines[c.lines.length - 1];
    // the largest size each line can reach over every possible set of choices, for honest bars
    const top = {};
    for (const p of combos(c)) { const r = solve(c, p); for (const l of c.lines) top[l.id] = Math.max(top[l.id] || 0, Math.abs(r.s[l.id])); }
    const num = (v, u) => {
      const s = Math.abs(v).toLocaleString('en-IN', { maximumFractionDigits: 2 }), m = v < 0 ? '−' : '';
      return u === 'rs' ? `${m}₹${s}` : u === 'pct' ? `${m}${s}%` : u === 'x' ? `${m}${s} ×` : m + s;
    };
    const label = (lv) => T(lv.options.find((o) => o.id === picks[lv.id]).label);
    const stage = () => {
      if (!c.scene) return '';
      const s = peek(c, picks), rows = c.scene.map((r, i) => {
        const v = Math.max(0, compile(r.f).run(s) || 0), n = Math.min(20, Math.round(v / (r.per || 1))), y = i * 48;
        return `<text x="10" y="${y + 19}">${T(r.label)}: ${num(Math.round(v * 100) / 100, '')}</text><path d="M10 ${y + 47}H350" stroke="#E7E1D6" fill="none"/>${Array.from({ length: n }, (_, k) => icon(r.icon, 10 + k * 17, y + 25, 'dcn-pop')).join('')}`;
      });
      return `<svg class="dcn-stage" viewBox="0 0 360 ${c.scene.length * 48 + 4}" role="img" aria-label="${c.scene.map((r) => T(r.label) + ' ' + Math.round(Math.max(0, compile(r.f).run(s) || 0))).join(', ')}">${rows.join('')}</svg>`;
    };
    const pic = (o) => (o.icon ? `<svg viewBox="-1 -1 18 21" aria-hidden="true">${ICON[o.icon]}</svg>` : '');
    function draw() {
      const ready = c.levers.every((l) => picks[l.id]);
      root.innerHTML = `<div class="dcn">
        ${stage()}
        <details class="dcn-rules" ${c.scene ? '' : 'open'}><summary>${t('Rules of this game (practice numbers)', 'इस खेल के नियम (अभ्यास वाली संख्याएँ)')}</summary><ul>${c.lines.map((l) => `<li><b>${T(l.label)}:</b> ${T(l.how)}</li>`).join('')}</ul></details>
        ${c.levers.map((lv) => `<div class="dcn-lv ${lv.world ? 'world' : ''}" data-key="lever:${esc(lv.id)}" role="group" aria-label="${T(lv.label)}"><h4>${lv.world ? `<small>${t('What happens', 'क्या होता है')}</small>` : ''}${T(lv.label)}</h4><div class="dcn-row">${lv.options.map((o) => `<button type="button" data-key="pick:${esc(lv.id)}:${esc(o.id)}" aria-pressed="${picks[lv.id] === o.id}">${pic(o)}${T(o.label)}</button>`).join('')}</div></div>`).join('')}
        <div class="dcn-row"><button type="button" class="dcn-run" data-key="run" aria-disabled="${!ready}">${t('Run it', 'चलाकर देखो')}</button><button type="button" class="dcn-reset" data-key="reset">${t('Start again', 'फिर से शुरू')}</button></div>
        <div class="dcn-out" aria-live="polite">${result ? c.lines.filter((l) => !l.hide).map((l) => { const v = result.s[l.id]; return `<div class="dcn-line ${l === main ? 'main' : ''} ${v < 0 ? 'neg' : ''}"><span>${T(l.label)}</span><b>${num(v, l.unit)}</b><span class="dcn-bar" aria-hidden="true"><i style="width:${top[l.id] ? (Math.abs(v) / top[l.id]) * 100 : 0}%"></i></span></div>`; }).join('') + `<p class="dcn-v ${result.verdict.tone}">${T(result.verdict.text)}</p>` : `<p class="dcn-v">${ready ? t('Ready. Press Run it.', 'तैयार। "चलाकर देखो" दबाओ।') : t('Make one choice on every card.', 'हर कार्ड पर एक चुनाव करो।')}</p>`}</div>
        ${history.length > 1 ? `<table class="dcn-hist"><caption>${t('Your runs side by side', 'तुम्हारे रन साथ-साथ')}</caption><tr><th>${t('Choices', 'चुनाव')}</th><th>${T(main.label)}</th></tr>${history.map((h) => `<tr><td>${c.levers.map((lv) => T(lv.options.find((o) => o.id === h.p[lv.id]).label)).join(' · ')}</td><td>${num(h.v, main.unit)}</td></tr>`).join('')}</table>` : ''}
      </div>`;
    }
    function act(k) {
      const [a, lid, oid] = k.split(':'), out = [];
      if (a === 'pick') { picks[lid] = oid; result = null; out.push(`picked:${lid}:${oid}`); }
      else if (a === 'reset') { picks = {}; result = null; history = []; out.push('reset'); }
      else if (a === 'run') {
        if (!c.levers.every((l) => picks[l.id])) { api.toast(api.t({ en: 'Make every choice first.', hi: 'पहले हर कार्ड पर चुनाव करो।' })); return; }
        result = solve(c, picks);
        if (!history.some((h) => c.levers.every((l) => h.p[l.id] === picks[l.id]))) history = history.concat({ p: Object.assign({}, picks), v: result.s[main.id] }).slice(-4);
        api.record(c.levers.map(label).join(', ') + ' → ' + api.t(main.label) + ' ' + num(result.s[main.id], main.unit));
        out.push('ran', 'verdict:' + result.verdict.id);
      } else return;
      draw(); out.forEach((e) => api.emit(e));
      const f = [...root.querySelectorAll('button')].find((x) => x.dataset.key === k); if (f) f.focus({ preventScroll: true });
    }
    const click = (ev) => {
      const b = ev.target.closest('button[data-key]'); if (!b || dead) return;
      const k = b.dataset.key, g = b.closest('.dcn-lv');
      if (!api.allowed(k) && !(g && api.allowed(g.dataset.key))) { api.nudge(k); return; }
      act(k);
    };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }

  const t2 = (en, hi) => ({ en, hi });
  NCA_T.register({
    id: 'decision', css, validate, keys, mount,
    demo: {
      vars: { cost: 20 },
      levers: [
        { id: 'price', label: t2('Price of one cup', 'एक कप का दाम'), options: [{ id: 'low', label: t2('₹25', '₹25'), set: { price: 25, buyers: 100 } }, { id: 'high', label: t2('₹40', '₹40'), set: { price: 40, buyers: 40 } }] },
        { id: 'day', label: t2('The weather', 'मौसम'), world: true, options: [{ id: 'cold', label: t2('Cold day', 'ठंडा दिन'), set: { k: 1 } }, { id: 'hot', label: t2('Hot day', 'गर्म दिन'), set: { k: 0.5 } }] },
      ],
      lines: [
        { id: 'sold', label: t2('Cups sold', 'बिके कप'), how: t2('buyers at that price, half on a hot day', 'उस दाम पर ग्राहक, गर्म दिन में आधे'), f: 'buyers * k' },
        { id: 'profit', label: t2('Profit', 'लाभ'), how: t2('cups sold × (price − ₹20 cost)', 'बिके कप × (दाम − ₹20 लागत)'), f: 'sold * (price - cost)', unit: 'rs', main: true },
      ],
      scene: [{ id: 'cups', icon: 'bag', f: 'buyers * k', per: 5, label: t2('Cups sold (one picture is 5)', 'बिके कप (एक चित्र = 5)') }],
      verdicts: [{ id: 'big', when: 'profit >= 500', tone: 'good', text: t2('A good day.', 'अच्छा दिन।') }, { id: 'small', when: 'profit < 500', tone: 'note', text: t2('A thin day.', 'हल्का दिन।') }],
    },
    meta: {
      id: 'decision', colour: '#C2410C', tier: 'medium', name: t2('Decision desk', 'फ़ैसले की मेज़'),
      about: t2('Make choices, meet what happens, and read the money and other results worked out from stated rules; past runs stay side by side.', 'चुनाव करो, जो होता है उसका सामना करो, और बताए गए नियमों से निकले पैसे और बाक़ी नतीजे पढ़ो; पिछले रन साथ दिखते हैं।'),
      subjects: 'business studies 11–12, economics 9–12, accountancy, social science 6–10 (any decision with numbers)',
      config: "{ vars?: {name: number}, levers: [1-6 { id, label, world?, options: [2-4 { id, label, set: {name: number} }] }], lines: [1-10 { id, label, how, f: formula, unit?: 'rs'|'pct'|'x', hide?, main? }], verdicts: [1-8 { id, when: formula, tone: 'good'|'bad'|'note', text }], scene?: [1-5 { id, icon, f, per?, label }] }. Formulas: + - * / ( ) < > <= >= == min(a,b) max(a,b).",
      targets: ['lever:<id>', 'pick:<lever>:<option>', 'run', 'reset'],
      events: ['picked:<lever>:*', 'ran', 'verdict:<id>', 'reset'],
      notes: 'Every combination is checked: finite numbers and at least one true verdict. The first true verdict shows.',
    },
  });
})();
