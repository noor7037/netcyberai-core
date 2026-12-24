// Template: What if. The child changes one setting and a stated rule, printed on screen, works out the result.
//   kind 'reach':  a length is set; each site gets the thing only if the length reaches its depth (length >= need).
//     { kind, rule, set, unit, lengths: [n ×2–6], sites: [{ id, label, need }] (2–4), yes, no }
//   kind 'divide': time = amount ÷ rate.
//     { kind, rule, amount: { label, unit, options: [n ×1–5] }, rates: [{ id, label, value }] (2–5), result: { label, unit } }
//   kind 'stock':  each year stock = stock + renew − use, kept between 0 and start.
//     { kind, rule, stock, start, renew, years, uses: [{ id, label, value }] (2–5), steady, falls }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const isBi = (x) => !!x && typeof x.en === 'string' && typeof x.hi === 'string' && !!x.en.trim() && !!x.hi.trim();
  const isN = (x) => typeof x === 'number' && isFinite(x) && x >= 0;
  const ID = /^[A-Za-z0-9_-]{1,32}$/;
  const css = `
.wf{font-family:var(--font-body,system-ui,sans-serif);color:var(--ink);width:100%;display:flex;flex-direction:column;gap:10px}
.wf > *{flex:0 0 auto}
.wf *{box-sizing:border-box}
.wf p{margin:0;line-height:1.4}
.wf-rule{font-size:.88rem;background:#FBF1D3;color:#1C1B1A;border-radius:10px;padding:8px 10px}
.wf-lab{font-weight:700;font-size:.9rem}
.wf-row{display:flex;flex-wrap:wrap;gap:6px}
.wf button{min-height:46px;min-width:64px;flex:1 1 0;border-radius:10px;border:1.5px solid #0369A1;background:#E3EEF9;color:#1C1B1A;font:700 .86rem/1.2 var(--font-display,inherit);padding:6px;cursor:pointer}
.wf button[aria-pressed=true]{background:#0369A1;color:#fff}
.wf button:focus-visible{outline:3px solid #6D28D9;outline-offset:1px}
.wf-out{border:1.5px solid #E7E1D6;border-radius:12px;background:#FFFDF9;color:#1C1B1A;padding:10px 12px;display:flex;flex-direction:column;gap:8px}
.wf-item{display:flex;flex-direction:column;gap:3px;font-size:.9rem}
.wf-bar{height:14px;border-radius:7px;background:#E7E1D6;overflow:hidden}
.wf-bar>i{display:block;height:100%;background:#0F766E;transition:width .5s}
.wf-bar>i.wf-bad{background:#B42318}
.wf-say{font-weight:700;border-radius:8px;padding:6px 8px;background:#E4F3EA}
.wf-say.wf-bad{background:#FBE6E3}
@media (prefers-reduced-motion:reduce){.wf-bar>i{transition:none}}
`;
  const series = (c, use) => { const out = [c.start]; for (let y = 0; y < c.years; y++) out.push(Math.max(0, Math.min(c.start, out[y] + c.renew - use))); return out; };
  const round = (v) => (v >= 10 ? Math.round(v) : Math.round(v * 10) / 10);
  function validate(c) {
    const e = [];
    if (!c || !['reach', 'divide', 'stock'].includes(c.kind)) return ["kind: 'reach', 'divide' or 'stock'"];
    if (!isBi(c.rule)) e.push('rule: {en, hi}');
    const words = (ks) => ks.forEach((k) => { if (!isBi(c[k])) e.push(k + ': {en, hi}'); });
    const list = (arr, name, num) => {
      if (!Array.isArray(arr) || arr.length < 2 || arr.length > 5) { e.push(name + ': 2 to 5 entries'); return; }
      const ids = new Set();
      arr.forEach((x, i) => {
        if (!x || !ID.test(x.id || '') || ids.has(x.id)) e.push(`${name}[${i}].id: a unique id`); else ids.add(x.id);
        if (!x || !isBi(x.label)) e.push(`${name}[${i}].label: {en, hi}`);
        if (!x || !isN(x[num])) e.push(`${name}[${i}].${num}: a number, 0 or more`);
      });
    };
    if (c.kind === 'reach') {
      words(['set', 'unit', 'yes', 'no']);
      if (!Array.isArray(c.lengths) || c.lengths.length < 2 || c.lengths.length > 6 || !c.lengths.every(isN)) e.push('lengths: 2 to 6 numbers');
      list(c.sites, 'sites', 'need');
    } else if (c.kind === 'divide') {
      const a = c.amount || {}, r = c.result || {};
      if (!isBi(a.label) || !isBi(a.unit) || !Array.isArray(a.options) || !a.options.length || a.options.length > 5 || !a.options.every((v) => isN(v) && v > 0)) e.push('amount: label, unit, 1 to 5 options above 0');
      if (!isBi(r.label) || !isBi(r.unit)) e.push('result: label and unit');
      list(c.rates, 'rates', 'value');
      if (Array.isArray(c.rates) && c.rates.some((x) => x && !(x.value > 0))) e.push('rates: every value above 0');
    } else {
      words(['stock', 'steady', 'falls']);
      ['start', 'renew', 'years'].forEach((k) => { if (!isN(c[k]) || !c[k]) e.push(k + ': a number above 0'); });
      if (c.years > 20) e.push('years: 20 at most');
      list(c.uses, 'uses', 'value');
    }
    return e;
  }
  function keys(c) {
    const ids = (a) => (Array.isArray(a) ? a : []).map((x) => x && x.id).filter(Boolean);
    if (c && c.kind === 'reach') {
      const t = (c.lengths || []).map((v) => 'set:' + v);
      return { targets: ['set:*'].concat(t), events: t.map((k) => 'picked:' + k).concat(['result:all', 'result:some', 'result:none']) };
    }
    if (c && c.kind === 'divide') {
      const t = ((c.amount && c.amount.options) || []).map((v) => 'amount:' + v).concat(ids(c.rates).map((i) => 'rate:' + i));
      return { targets: ['amount:*', 'rate:*'].concat(t), events: t.map((k) => 'picked:' + k).concat(['result:shown']) };
    }
    const t = ids(c && c.uses).map((i) => 'use:' + i);
    return { targets: ['use:*'].concat(t), events: t.map((k) => 'picked:' + k).concat(['result:steady', 'result:falls']) };
  }
  function mount(root, c, api) {
    const S = { set: null, amount: c.kind === 'divide' ? c.amount.options[0] : null, rate: null, use: null };
    const T = (x) => esc(api.t(x));
    const btn = (key, label, pressed) => `<button type="button" data-key="${key}" aria-pressed="${pressed}">${label}</button>`;
    const bar = (pct, bad) => `<div class="wf-bar" aria-hidden="true"><i class="${bad ? 'wf-bad' : ''}" style="width:${Math.max(0, Math.min(100, pct))}%"></i></div>`;
    const wait = () => `<p>${T(t2('Choose a setting above to see the result.', 'नतीजा देखने के लिए ऊपर से कोई विकल्प चुनो।'))}</p>`;
    function body() {
      if (c.kind === 'reach') {
        const top = Math.max(...c.sites.map((x) => x.need), ...c.lengths);
        const chips = `<p class="wf-lab">${T(c.set)}</p><div class="wf-row">${c.lengths.map((v) => btn('set:' + v, `${v} ${T(c.unit)}`, S.set === v)).join('')}</div>`;
        const rows = c.sites.map((x) => {
          const got = S.set != null && S.set >= x.need;
          return `<div class="wf-item"><b>${T(x.label)}: ${x.need} ${T(c.unit)}</b>${bar((x.need / top) * 100, S.set != null && !got)}${S.set == null ? '' : `<span class="wf-say${got ? '' : ' wf-bad'}">${S.set} ${got ? '≥' : '<'} ${x.need}: ${T(got ? c.yes : c.no)}</span>`}</div>`;
        }).join('');
        return `${chips}<div class="wf-out" aria-live="polite">${rows}</div>`;
      }
      if (c.kind === 'divide') {
        const a = `<p class="wf-lab">${T(c.amount.label)}</p><div class="wf-row">${c.amount.options.map((v) => btn('amount:' + v, `${v} ${T(c.amount.unit)}`, S.amount === v)).join('')}</div>`;
        const r = `<div class="wf-row">${c.rates.map((x) => btn('rate:' + x.id, `${T(x.label)}<br>${x.value} ${T(c.amount.unit)}/h`, S.rate === x.id)).join('')}</div>`;
        const slow = Math.min(...c.rates.map((x) => x.value));
        const x = c.rates.find((y) => y.id === S.rate);
        const out = x ? `<p class="wf-say">${T(c.result.label)}: ${S.amount} ÷ ${x.value} = ${round(S.amount / x.value)} ${T(c.result.unit)}</p>${bar((slow / x.value) * 100)}` : wait();
        return `${a}${r}<div class="wf-out" aria-live="polite">${out}</div>`;
      }
      const chips = `<div class="wf-row">${c.uses.map((x) => btn('use:' + x.id, T(x.label), S.use === x.id)).join('')}</div>`;
      const u = c.uses.find((y) => y.id === S.use);
      let out = wait();
      if (u) {
        const s = series(c, u.value), end = s[s.length - 1], steady = end >= c.start;
        out = s.map((v, y) => (y % Math.ceil(c.years / 5) && y !== c.years ? '' : `<div class="wf-item"><span>${T(t2('Year', 'साल'))} ${y}: ${T(c.stock)} ${v}</span>${bar((v / c.start) * 100, !steady)}</div>`)).join('')
          + `<p class="wf-say${steady ? '' : ' wf-bad'}">${u.value} ${u.value > c.renew ? '>' : '≤'} ${c.renew}: ${T(steady ? c.steady : c.falls)}</p>`;
      }
      return `${chips}<div class="wf-out" aria-live="polite">${out}</div>`;
    }
    function draw() {
      const focus = document.activeElement && root.contains(document.activeElement) ? document.activeElement.getAttribute('data-key') : null;
      root.innerHTML = `<div class="wf"><p class="wf-rule">${T(c.rule)}</p>${body()}</div>`;
      if (focus) { const el = root.querySelector(`[data-key="${focus}"]`); if (el) el.focus(); }
    }
    function result() {
      if (c.kind === 'reach') { const n = c.sites.filter((x) => S.set >= x.need).length; return n === c.sites.length ? 'all' : n ? 'some' : 'none'; }
      if (c.kind === 'divide') return S.rate ? 'shown' : null;
      const s = series(c, c.uses.find((x) => x.id === S.use).value); return s[s.length - 1] >= c.start ? 'steady' : 'falls';
    }
    function click(ev) {
      const b = ev.target.closest('button[data-key]');
      if (!b) return;
      const key = b.getAttribute('data-key');
      if (!api.allowed(key)) { api.nudge(key); return; }
      const [kind, id] = key.split(':');
      S[kind] = kind === 'set' || kind === 'amount' ? +id : id;
      draw();
      const r = result();
      api.record(`Chose ${kind} ${id}${r ? ': ' + r : ''}`);
      api.emit('picked:' + key);
      if (r) api.emit('result:' + r);
    }
    root.addEventListener('click', click);
    draw();
    return { destroy() { root.removeEventListener('click', click); } };
  }
  const demo = { kind: 'reach', rule: t2('A pump gives water only if its pipe is at least as long as the water is deep.', 'पंप तभी पानी देता है जब पाइप कम से कम पानी की गहराई जितना लंबा हो।'), set: t2('Pipe length', 'पाइप की लंबाई'), unit: t2('m', 'm'), lengths: [5, 15, 30], sites: [{ id: 'near', label: t2('Near the stream', 'नाले के पास'), need: 5 }, { id: 'high', label: t2('High ground', 'ऊँची ज़मीन'), need: 30 }], yes: t2('water', 'पानी आया'), no: t2('dry', 'सूखा') };
  NCA_T.register({
    id: 'whatif', css, validate, keys, mount, demo,
    meta: {
      id: 'whatif', colour: '#0F766E', tier: 'light', name: t2('What if', 'अगर ऐसा हो तो'),
      about: t2('Change one setting and see the result that a printed rule works out.', 'एक चीज़ बदलो और लिखे हुए नियम से निकला नतीजा देखो।'),
      subjects: 'geography, economics, science 9–12 (cause and effect, time = distance ÷ speed, use against renewal)',
      config: "{ kind:'reach'|'divide'|'stock', rule, … } as in the file header",
      targets: ['set:<n>', 'amount:<n>', 'rate:<id>', 'use:<id>'], events: ['picked:<key>', 'result:all', 'result:some', 'result:none', 'result:shown', 'result:steady', 'result:falls'],
      notes: 'The three rules are fixed in code; the config gives only numbers and words.',
    },
  });
})();
