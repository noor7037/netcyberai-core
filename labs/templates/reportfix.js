// Template: Report repair. Two reports that cannot be compared yet. The child repairs them one fault at a time and sees how the
// comparison, and the decision, changes. Every bar is worked out from the lines of the reports as they stand after the repairs:
//   latest: the old report gives way to the newest one (relevance)      proof: income without a bill is struck out (reliability)
//   unit:   all amounts written in rupees (comparability)               period: the result divided by its months (comparability)
//   layout: income and expenses grouped, with a total (understandability)
// Config: { question: text, repairs: [2-5 of the ids above, in button order], reports: [2 of { id, name: text, months, unit: 1|1000|100000,
//   lines: [2-6 of { name, amount (in the report's unit; income +, expense -), proof?: false }], latest?: { months, lines } }] }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const FIX = {
    latest: { b: t2('Bring the latest report', 'सबसे नई रिपोर्ट लाओ'), q: t2('Relevance', 'प्रासंगिकता'), s: t2('Now the figures are recent enough to guide today’s decision.', 'अब रक़में इतनी नई हैं कि आज के फ़ैसले में काम आएँ।') },
    proof: { b: t2('Strike out income without a bill', 'बिना बिल की आय काट दो'), q: t2('Reliability', 'विश्वसनीयता'), s: t2('Only figures that someone else can verify are left.', 'अब सिर्फ़ वही रक़में हैं जिन्हें कोई और भी जाँच सके।') },
    unit: { b: t2('Write every amount in ₹', 'सब रक़में ₹ में लिखो'), q: t2('Comparability', 'तुलनीयता'), s: t2('Both reports now use the same unit.', 'अब दोनों रिपोर्ट की इकाई एक है।') },
    period: { b: t2('Work out one month', 'एक महीने का निकालो'), q: t2('Comparability', 'तुलनीयता'), s: t2('Both results are now for the same period.', 'अब दोनों नतीजे बराबर अवधि के हैं।') },
    layout: { b: t2('Group and total the lines', 'लाइनें छाँटकर कुल लगाओ'), q: t2('Understandability', 'बोधगम्यता'), s: t2('Income, expenses and the result can be read at a glance.', 'आय, व्यय और नतीजा एक नज़र में पढ़ सकते हैं।') },
  };
  const UNIT = { 1: t2('₹', '₹'), 1000: t2('₹ thousand', 'हज़ार ₹'), 100000: t2('₹ lakh', 'लाख ₹') };
  const grp = (n) => { const s = String(n); return s.length < 4 ? s : s.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',') + ',' + s.slice(-3); };
  const num = (v) => { const a = Math.round(Math.abs(v) * 100) / 100, r = Math.floor(a), q = Math.round((a - r) * 100); return (v < 0 ? '−' : '') + grp(r) + (q ? '.' + String(q).padStart(2, '0') : ''); };
  const money = (v, k) => t2((v < 0 ? '−' : '') + '₹' + num(Math.abs(v)) + ({ 1: '', 1000: ' thousand', 100000: ' lakh' })[k], (v < 0 ? '−' : '') + '₹' + num(Math.abs(v)) + ({ 1: '', 1000: ' हज़ार', 100000: ' लाख' })[k]);
  const now = (r, on) => (on.latest && r.latest ? r.latest : r);
  const linesOf = (r, on) => now(r, on).lines.filter((l) => !(on.proof && l.proof === false));
  const shown = (r, on) => (linesOf(r, on).reduce((s, l) => s + l.amount, 0) * (on.unit ? r.unit : 1)) / (on.period ? now(r, on).months : 1);
  const okT = (x) => !!(x && typeof x.en === 'string' && x.en.trim() && typeof x.hi === 'string' && x.hi.trim());
  const all = (c) => Object.fromEntries(c.repairs.map((k) => [k, true]));
  const best = (c) => { const [a, b] = c.reports; return shown(a, all(c)) > shown(b, all(c)) ? a.id : b.id; };
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = [], ls = (a) => Array.isArray(a) && a.length >= 2 && a.length <= 6 && a.every((l) => okT(l.name) && typeof l.amount === 'number' && l.amount !== 0 && !(l.proof === false && l.amount < 0));
    if (!okT(c.question)) e.push('question: needs en and hi');
    if (!Array.isArray(c.repairs) || c.repairs.length < 2 || new Set(c.repairs).size !== c.repairs.length || !c.repairs.every((k) => Object.prototype.hasOwnProperty.call(FIX, k))) e.push('repairs: 2 to 5 different ids of ' + Object.keys(FIX).join(', '));
    if (!Array.isArray(c.reports) || c.reports.length !== 2) return [...e, 'reports: exactly 2'];
    c.reports.forEach((r, i) => { const w = `report ${i + 1}`; if (!/^[a-z0-9-]+$/.test(r.id || '')) e.push(w + ': id'); if (!okT(r.name)) e.push(w + ': name'); if (!UNIT[r.unit]) e.push(w + ': unit 1, 1000 or 100000'); if (!Number.isInteger(r.months) || r.months < 1) e.push(w + ': months'); if (!ls(r.lines)) e.push(w + ': lines (only income may lack proof)'); if (r.latest && (!Number.isInteger(r.latest.months) || r.latest.months < 1 || !ls(r.latest.lines))) e.push(w + ': latest'); });
    if (e.length) return e;
    const [a, b] = c.reports, U = c.repairs, need = (k, f) => { if (f && !U.includes(k)) e.push(`these reports need the repair "${k}"`); };
    need('unit', a.unit !== b.unit); need('latest', a.latest || b.latest); need('proof', [a, b].some((r) => now(r, { latest: true }).lines.some((l) => l.proof === false))); need('period', now(a, { latest: true }).months !== now(b, { latest: true }).months);
    if (!e.length && shown(a, all(c)) === shown(b, all(c))) e.push('the repaired reports tie');
    return e;
  }
  const keys = (c) => ({ targets: ['fix:*', ...c.repairs.map((k) => 'fix:do:' + k), 'fix:do:*', ...c.reports.map((r) => 'fix:choose:' + r.id), 'fix:choose:*'], events: [...c.repairs.map((k) => 'fixed:' + k), 'fixed:all', 'chose:right', 'chose:wrong', 'chose:early'] });
  const css = `
.rfix { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); } .rfix > * { flex: 0 0 auto; } .rfix h3 { margin: 0; font-size: 17px; }
.rfix button { min-height: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 8px 14px; font: inherit; font-weight: 700; cursor: pointer; text-align: left; } .rfix button:disabled { background: #E4F3EA; border-color: #0F766E; color: #1C1B1A; cursor: default; } .rfix button.pick { background: #0F766E; border-color: #0F766E; color: #fff; text-align: center; }
.rfix-two { display: grid; gap: 10px; } @media (min-width: 640px) { .rfix-two { grid-template-columns: 1fr 1fr; } } .rfix-row { display: flex; flex-wrap: wrap; gap: 8px; }
.rfix-p { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-top: 6px solid #0369A1; border-radius: 12px; padding: 10px; color: #1C1B1A; } .rfix-p.b { border-top-color: #C2410C; } .rfix-p p { margin: 2px 0 6px; font-size: 14px; } .rfix-p table { width: 100%; border-collapse: collapse; font-size: 15px; } .rfix-p td { padding: 5px 2px; border-bottom: 1px solid #E7E1D6; } .rfix-p td:last-child { text-align: right; font-weight: 700; white-space: nowrap; } .rfix-p .sum td { font-weight: 800; border-top: 2px solid #1C1B1A; } .rfix-p .cut td { text-decoration: line-through; color: #B42318; } .rfix-p em { font-style: normal; font-size: 13px; color: #B42318; font-weight: 700; }
.rfix button.flaw { min-height: 44px; padding: 4px 9px; border: 2px dashed #B42318; border-radius: 8px; background: #FBE6E3; color: #1C1B1A; font-size: 14px; } .rfix button.flaw.stamp { transform: rotate(-3deg); border-style: solid; color: #B42318; } .rfix .good { display: inline-block; padding: 4px 9px; border-radius: 8px; background: #E4F3EA; color: #1C1B1A; font-size: 14px; font-weight: 700; } .rfix-meta { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin: 4px 0 6px; } .rfix-clip { display: block; width: 26px; height: 26px; float: right; margin-top: -16px; }
.rfix-bars svg { display: block; width: 100%; max-width: 520px; margin: auto; } .rfix-bars rect { transition: width .4s ease; } .rfix-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; } .rfix-note.ok { background: #E4F3EA; color: #1C1B1A; } .rfix-note.no { background: #FBE6E3; color: #1C1B1A; }
@media (prefers-reduced-motion: reduce) { .rfix * { transition: none !important; } }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), T = (x) => esc(api.t(x)); const S = { on: {}, note: null, tone: '' }; let dead = false;
    const unitOf = (r) => UNIT[S.on.unit ? 1 : r.unit];
    function paper(r, i) {
      const n = now(r, S.on), k = S.on.unit ? r.unit : 1, tot = shown(r, Object.assign({}, S.on, { period: false }));
      const ls = S.on.layout || !c.repairs.includes('layout') ? [...n.lines].sort((a, b) => (b.amount > 0) - (a.amount > 0)) : n.lines.map((_, j) => n.lines[(j * 2 + 1) % n.lines.length === 0 && n.lines.length % 2 === 0 ? 0 : (j + 1) % n.lines.length]);
      const fx = (k, html, cls) => (c.repairs.includes(k) && !S.on[k] ? `<button type="button" class="flaw ${cls || ''}" data-key="fix:do:${k}">${html}</button>` : `<span class="good">${html}</span>`), tidy = S.on.layout || !c.repairs.includes('layout');
      return `<div class="rfix-p ${i ? 'b' : ''}"><svg class="rfix-clip" viewBox="0 0 26 26" aria-hidden="true"><path d="M8 4v14a5 5 0 0 0 10 0V6a3 3 0 0 0-6 0v11" fill="none" stroke="#1C1B1A" stroke-width="2.2" stroke-linecap="round"/></svg><h3>${T(r.name)}</h3><div class="rfix-meta">${fx('period', S.on.period ? t('for 1 month', '1 महीने का') : `${n.months} ${t('months', 'महीने')}`)}${fx('unit', t('in', 'रक़म') + ' ' + T(unitOf(r)))}${r.latest && !S.on.latest ? fx('latest', t('two years old', 'दो साल पुरानी'), 'stamp') : ''}${tidy ? '' : fx('layout', t('jumbled lines', 'मिली-जुली लाइनें'))}</div><table><tbody>${ls.map((l) => `<tr class="${S.on.proof && l.proof === false ? 'cut' : ''}"><td>${T(l.name)}${l.proof === false ? ' ' + (S.on.proof ? `<em>${t('no bill', 'बिल नहीं')}</em>` : fx('proof', t('no bill', 'बिल नहीं'), 'stamp')) : ''}</td><td>${num(l.amount * k)}</td></tr>`).join('')}${tidy ? `<tr class="sum"><td>${tot < 0 ? t('Loss', 'हानि') : t('Profit', 'लाभ')}</td><td>${num(tot)}</td></tr>` : ''}${S.on.period ? `<tr class="sum"><td>${t('For one month', 'एक महीने का')}</td><td>${num(tot / n.months)}</td></tr>` : ''}</tbody></table></div>`;
    }
    function draw() {
      const v = c.reports.map((r) => shown(r, S.on)), top = Math.max(...v.map(Math.abs), 1), left = c.repairs.filter((k) => !S.on[k]);
      root.innerHTML = `<div class="rfix"><h3>${T(c.question)}</h3><div class="rfix-bars rfix-p" style="border-top-color:#6D28D9"><h3>${t('What a quick reader sees', 'जल्दी में पढ़ने वाला क्या देखता है')}</h3><svg viewBox="0 0 340 104" role="img" aria-label="${c.reports.map((r, i) => T(r.name) + ' ' + T(money(v[i], S.on.unit ? 1 : r.unit))).join('; ')}">${c.reports.map((r, i) => { const w = Math.max(2, (Math.abs(v[i]) / top) * 330); return `<text x="4" y="${16 + i * 52}" font-size="14" font-weight="700" fill="#1C1B1A">${T(r.name)}: ${T(money(v[i], S.on.unit ? 1 : r.unit))}</text><rect x="4" y="${23 + i * 52}" width="${w.toFixed(1)}" height="20" rx="3" fill="${i ? '#FBF1D3' : '#E3EEF9'}" stroke="${i ? '#C2410C' : '#0369A1'}" stroke-width="2"/>`; }).join('')}</svg></div>
        <p class="rfix-note ${S.tone}" aria-live="polite">${S.note ? T(S.note) : t('Red marks on the papers are faults. Tap one to repair it.', 'काग़ज़ पर लाल निशान गड़बड़ियाँ हैं। सुधारने के लिए टैप करो।')}</p><div class="rfix-two">${c.reports.map(paper).join('')}</div>
        <div class="rfix-row">${c.reports.map((r) => `<button type="button" class="pick" data-key="fix:choose:${r.id}">${t('Choose', 'चुनो')}: ${T(r.name)}</button>`).join('')}</div>${left.length ? '' : `<p class="rfix-note ok">${t('Every repair is done.', 'सारे सुधार हो गए।')}</p>`}</div>`;
    }
    const lead = () => { const [a, b] = c.reports; return shown(a, S.on) >= shown(b, S.on) ? a : b; };
    function act(k) {
      const [, a, v] = k.split(':'), out = [];
      if (a === 'do') { if (S.on[v]) return; const was = lead(); S.on[v] = true; const is = lead(), F = FIX[v]; S.tone = 'ok'; S.note = t2(`${F.q.en}. ${F.s.en}${was !== is ? ` Now ${is.name.en} is ahead.` : ''}`, `${F.q.hi}। ${F.s.hi}${was !== is ? ` अब ${is.name.hi} आगे है।` : ''}`); out.push('fixed:' + v); api.record(api.t(F.b)); if (c.repairs.every((x) => S.on[x])) out.push('fixed:all'); }
      else if (a === 'choose') {
        if (!c.repairs.every((x) => S.on[x])) { S.tone = 'no'; S.note = t2('Too early. These two reports still have a fault, so the bars can mislead you.', 'अभी जल्दी है। इन रिपोर्टों में अब भी गड़बड़ी है, इसलिए पट्टियाँ धोखा दे सकती हैं।'); out.push('chose:early'); }
        else { const ok = best(c) === v; S.tone = ok ? 'ok' : 'no'; S.note = ok ? t2('Yes. With all repairs done, this one earns more in the same time.', 'हाँ। सारे सुधार के बाद, बराबर समय में यही ज़्यादा कमाता है।') : t2('Read the repaired bars again.', 'सुधरी हुई पट्टियाँ फिर से पढ़ो।'); out.push(ok ? 'chose:right' : 'chose:wrong'); if (ok) api.celebrate(); }
      } else return;
      draw(); out.forEach((e) => api.emit(e)); const f = [...root.querySelectorAll('button')].find((x) => x.dataset.key === k && !x.disabled); if (f) f.focus({ preventScroll: true });
    }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead || b.disabled) return; const k = b.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; } act(k); };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  const l = (en, hi, amount, proof) => Object.assign({ name: t2(en, hi), amount }, proof === false ? { proof: false } : {});
  NCA_T.register({ id: 'reportfix', css, validate, keys, mount,
    demo: { question: t2('Which stall earns more?', 'कौन सी दुकान ज़्यादा कमाती है?'), repairs: ['unit', 'latest', 'proof', 'period', 'layout'], reports: [{ id: 'farhan', name: t2('Farhan Juice', 'फ़रहान जूस'), months: 3, unit: 1, lines: [l('Fruit', 'फल', -96000), l('Sales', 'विक्रय', 180000), l('Rent', 'किराया', -18000), l('Helper', 'हेल्पर', -21000)] }, { id: 'lata', name: t2('Lata Juice', 'लता जूस'), months: 12, unit: 1000, lines: [l('Rent', 'किराया', -60), l('Sales', 'विक्रय', 620), l('Fruit', 'फल', -300), l('Helper', 'हेल्पर', -80)], latest: { months: 12, lines: [l('Fruit', 'फल', -420), l('Sales', 'विक्रय', 700), l('Rent', 'किराया', -72), l('Party orders', 'पार्टी के ऑर्डर', 90, false), l('Helper', 'हेल्पर', -100)] } }] },
    meta: { id: 'reportfix', colour: '#0369A1', tier: 'medium', name: t2('Report repair', 'रिपोर्ट सुधारो'),
      about: t2('Repair two reports fault by fault and see the comparison change until a fair decision is possible.', 'दो रिपोर्टों की गड़बड़ी एक-एक करके सुधारो और देखो तुलना कैसे बदलती है, जब तक सही फ़ैसला न हो सके।'),
      subjects: 'accountancy 11 (qualities of information), business studies, economics and statistics 11 (comparing data)',
      config: "{ question: {en,hi}, repairs: ['unit'|'latest'|'proof'|'period'|'layout' ×2–5], reports: [{ id, name, months, unit: 1|1000|100000, lines: [{ name, amount, proof?: false } ×2–6], latest?: { months, lines } } ×2] }",
      targets: ['fix:*', 'fix:do:<repair>', 'fix:do:*', 'fix:choose:<report>', 'fix:choose:*'], events: ['fixed:<repair>', 'fixed:all', 'chose:right', 'chose:wrong', 'chose:early'],
      notes: 'Income is positive and expenses negative, in the unit of the report. Only income may lack proof. validate refuses reports whose faults have no repair button.' } });
})();
