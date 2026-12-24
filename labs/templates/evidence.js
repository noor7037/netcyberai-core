// Template: Test a claim. The child uncovers finds at a site and tests claims against them. The rule: a claim is
// supported only when every find it needs is on the table; a claim that needs nothing listed can never be shown by
// these finds, however many are uncovered. Config:
//   { finds: [2-6 of { id, name }], claims: [2-4 of { id, text, needs: [find ids], because }] }
(function () {
  const { esc } = window.NCA_LIB;
  const ID = /^[a-z][a-z0-9-]{0,20}$/;
  const isBi = (x) => x && typeof x.en === 'string' && x.en.trim() && typeof x.hi === 'string' && x.hi.trim();
  function validate(c) {
    if (!c || !Array.isArray(c.finds) || !Array.isArray(c.claims)) return ['config needs finds and claims'];
    const e = [], ids = new Set();
    Object.keys(c).forEach((k) => { if (k !== 'finds' && k !== 'claims') e.push('unknown key: ' + k); });
    if (c.finds.length < 2 || c.finds.length > 6) e.push('finds: 2 to 6');
    c.finds.forEach((f, i) => { if (!f || !ID.test(f.id || '') || ids.has(f.id) || !isBi(f.name)) e.push(`finds[${i}]: needs its own id and a name in en and hi`); else ids.add(f.id); });
    if (c.claims.length < 2 || c.claims.length > 4) e.push('claims: 2 to 4');
    const seen = new Set();
    c.claims.forEach((q, i) => {
      if (!q || !ID.test(q.id || '') || seen.has(q.id) || !isBi(q.text) || !isBi(q.because) || !Array.isArray(q.needs)) return e.push(`claims[${i}]: needs id, text, because and needs`);
      seen.add(q.id);
      q.needs.forEach((n) => { if (!ids.has(n)) e.push(`claims[${i}]: needs "${n}" which is not a find`); });
      return null;
    });
    if (!c.claims.some((q) => q && q.needs && q.needs.length) || !c.claims.some((q) => q && q.needs && !q.needs.length)) e.push('claims: at least one that finds can support and one that they cannot');
    return e;
  }
  function keys(c) {
    const f = ((c && c.finds) || []).map((x) => x.id), q = ((c && c.claims) || []).map((x) => x.id);
    return { targets: ['dig:*', ...f.map((x) => 'dig:' + x), 'test:*', ...q.map((x) => 'test:' + x), 'reset'], events: [...f.map((x) => 'dug:' + x), ...f.map((x) => 'removed:' + x), ...q.flatMap((x) => ['supported:' + x, 'notyet:' + x, 'cannot:' + x]), 'all-tested', 'reset'] };
  }
  const css = `
.evd { display: flex; flex-direction: column; gap: 10px; padding: 10px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.evd > * { flex: 0 0 auto; }
.evd h4 { margin: 0; font-size: 15px; }
.evd-finds { display: flex; flex-wrap: wrap; gap: 8px; padding: 10px; border-radius: 16px; background: #EDE3D3; }
.evd button { min-height: 44px; padding: 8px 12px; border-radius: 14px; border: 2px solid var(--line); background: var(--surface); color: var(--ink); font: inherit; font-weight: 700; cursor: pointer; }
.evd-finds button[aria-pressed="true"] { border-color: #C2410C; background: #FBF1D3; color: #1C1B1A; }
.evd-claims { display: flex; flex-direction: column; gap: 8px; }
.evd-claims button { text-align: left; }
.evd-claims button.yes { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.evd-claims button.no { border-color: #B42318; background: #FBE6E3; color: #1C1B1A; }
.evd-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }`;

  function mount(root, c, api) {
    const T = (x) => esc(api.t(x)), t = (en, hi) => T({ en, hi });
    let found = new Set(), result = {}, note = '';
    const tested = new Set();
    function draw() {
      root.innerHTML = `<div class="evd">
        <h4>${t('1. Uncover finds (tap again to put one back)', '1. चीज़ें खोजो (वापस रखने के लिए दोबारा टैप करो)')}</h4>
        <div class="evd-finds">${c.finds.map((f) => `<button type="button" data-key="dig:${esc(f.id)}" aria-pressed="${found.has(f.id)}">${found.has(f.id) ? T(f.name) : t('Dig here', 'यहाँ खोदो') + ': ' + T(f.name)}</button>`).join('')}</div>
        <h4>${t('2. Test a claim against what is uncovered', '2. जो मिला है उससे दावा परखो')}</h4>
        <div class="evd-claims">${c.claims.map((q) => `<button type="button" data-key="test:${esc(q.id)}" class="${result[q.id] || ''}">${result[q.id] === 'yes' ? '✓ ' : result[q.id] === 'no' ? '✗ ' : ''}${T(q.text)}</button>`).join('')}</div>
        <div><button type="button" data-key="reset">${t('Start again', 'फिर से शुरू करो')}</button></div>
        <p class="evd-note" aria-live="polite">${note || t('A claim stands only on finds that are on the table.', 'दावा सिर्फ़ सामने रखी चीज़ों पर टिकता है।')}</p></div>`;
    }
    function act(k) {
      const [a, v] = k.split(':'), out = [];
      if (a === 'reset') { found = new Set(); result = {}; note = ''; tested.clear(); out.push('reset'); }
      else if (a === 'dig') {
        if (found.has(v)) { found.delete(v); out.push('removed:' + v); } else { found.add(v); out.push('dug:' + v); }
        result = {}; note = t('The finds changed, so test the claims again.', 'मिली चीज़ें बदलीं, इसलिए दावे फिर से परखो।');
      } else {
        const q = c.claims.find((x) => x.id === v);
        if (!q) return;
        const missing = q.needs.filter((n) => !found.has(n)).length;
        tested.add(v);
        if (!q.needs.length) { result[v] = 'no'; note = t('No find here can show this.', 'यहाँ की कोई चीज़ इसे साबित नहीं कर सकती।') + ' ' + T(q.because); out.push('cannot:' + v); }
        else if (missing) { result[v] = 'no'; note = t('Not yet. Finds still needed:', 'अभी नहीं। और चीज़ें चाहिए:') + ' ' + missing; out.push('notyet:' + v); }
        else { result[v] = 'yes'; note = t('Supported.', 'सबूत से टिकता है।') + ' ' + T(q.because); out.push('supported:' + v); }
        api.record(api.t(q.text));
        if (tested.size === c.claims.length) { out.push('all-tested'); api.celebrate(); }
      }
      draw(); out.forEach((e) => api.emit(e));
      const f = [...root.querySelectorAll('button')].find((x) => x.dataset.key === k); if (f) f.focus({ preventScroll: true });
    }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b) return; const k = b.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; } act(k); };
    root.addEventListener('click', click); draw();
    return { destroy() { root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  const t2 = (en, hi) => ({ en, hi });
  NCA_T.register({
    id: 'evidence', css, validate, keys, mount,
    demo: { finds: [{ id: 'tool', name: t2('stone tool', 'पत्थर का औज़ार') }, { id: 'bone', name: t2('animal bone', 'जानवर की हड्डी') }], claims: [{ id: 'used', text: t2('People here used tools near animals.', 'यहाँ लोग जानवरों के पास औज़ार इस्तेमाल करते थे।'), needs: ['tool', 'bone'], because: t2('A tool and a bone lie at the same place.', 'औज़ार और हड्डी एक ही जगह मिले।') }, { id: 'name', text: t2('Their leader was called Anu.', 'उनके मुखिया का नाम अनु था।'), needs: [], because: t2('Names need writing.', 'नाम के लिए लिखाई चाहिए।') }] },
    meta: {
      id: 'evidence', colour: '#C2410C', tier: 'mid', name: t2('Test a claim', 'दावा परखो'),
      about: t2('Uncover finds at a site and test which claims they can support, and which they never can.', 'किसी जगह की चीज़ें खोजो और परखो कि वे किन दावों को टिका सकती हैं और किन्हें कभी नहीं।'),
      subjects: 'fine art, history, social science 6–12 (evidence and claims)',
      config: '{ finds: [2–6 of {id,name}], claims: [2–4 of {id,text,needs:[find ids],because}] }',
      targets: ['dig:<id>', 'test:<id>', 'reset'], events: ['dug:<id>', 'removed:<id>', 'supported:<id>', 'notyet:<id>', 'cannot:<id>', 'all-tested', 'reset'],
      notes: 'A claim with empty needs can never be supported.',
    },
  });
})();
