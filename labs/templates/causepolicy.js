// Template: Survey, then act. Records of a problem are collected in batches and tallied by cause. The child then tries
// one policy at a time. Rule: a policy removes only the cases that come from its own cause.
// Config: { what: {en,hi} (the cases counted), batch: n, causes: [2–4 { id, name: {en,hi}, policy: {en,hi}, count }] }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const isBi = (v) => !!v && typeof v.en === 'string' && typeof v.hi === 'string' && !!v.en.trim() && !!v.hi.trim();
  const COL = ['#C2410C', '#0F766E', '#6D28D9', '#0369A1'];
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = [];
    Object.keys(c).forEach((k) => { if (!['what', 'batch', 'causes'].includes(k)) e.push('unknown key: ' + k); });
    if (!isBi(c.what)) e.push('what: {en, hi}');
    if (!Array.isArray(c.causes) || c.causes.length < 2 || c.causes.length > 4) return e.concat('causes: 2 to 4');
    const ids = new Set();
    c.causes.forEach((x, i) => {
      if (!x || typeof x.id !== 'string' || !/^[a-z0-9-]+$/.test(x.id) || ids.has(x.id) || !isBi(x.name) || !isBi(x.policy) || !Number.isInteger(x.count) || x.count < 1) e.push('causes[' + i + ']: unique id, name, policy, count of 1 or more');
      else ids.add(x.id);
    });
    const total = c.causes.reduce((a, x) => a + (x && x.count || 0), 0);
    if (!Number.isInteger(c.batch) || c.batch < 1 || total / c.batch > 6 || total > 120) e.push('batch: enough to collect at most 120 records in at most 6 taps');
    const sorted = c.causes.map((x) => x && x.count).sort((a, b) => b - a);
    if (sorted[0] === sorted[1]) e.push('one cause must be clearly the largest');
    return e;
  }
  const keys = (c) => ({ targets: ['survey', ...(c.causes || []).map((x) => 'policy:' + x.id), 'reset'], events: ['surveyed', 'collected', ...(c.causes || []).map((x) => 'tried:' + x.id), 'best'] });
  const css = `
.causx { display: flex; flex-direction: column; gap: 8px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.causx > * { flex: 0 0 auto; }
.causx button { min-height: 46px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 6px 12px; font: inherit; font-weight: 700; cursor: pointer; text-align: left; }
.causx button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.causx-h { margin: 0; font-weight: 800; }
.causx-row { display: grid; grid-template-columns: 1fr auto; gap: 2px 8px; font-weight: 700; font-size: 15px; }
.causx-bar { grid-column: 1 / -1; height: 14px; background: #FFFDF9; border: 1px solid #E7E1D6; border-radius: 8px; overflow: hidden; }
.causx-bar i { display: block; height: 100%; transition: width .5s; }
.causx-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 48px; }
@media (prefers-reduced-motion: reduce) { .causx * { transition: none !important; } }`;
  function mount(root, c, api) {
    const t = (en, hi) => api.t({ en, hi }), T = (v) => api.t(v);
    const total = c.causes.reduce((a, x) => a + x.count, 0);
    // records are spread evenly through the pile, so each batch is a fair peek
    const pile = c.causes.flatMap((x, i) => Array.from({ length: x.count }, (_, k) => [(k + 0.5) / x.count, i])).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((p) => p[1]);
    const fresh = () => ({ seen: 0, pick: null, note: null });
    let S = fresh(), dead = false;
    function draw() {
      const tally = c.causes.map((_, i) => pile.slice(0, S.seen).filter((x) => x === i).length), max = Math.max(...c.causes.map((x) => x.count));
      const done = S.seen === total, left = S.pick == null ? null : total - c.causes[S.pick].count;
      root.innerHTML = `<div class="causx"><p class="causx-h">${esc(T(c.what))}: ${total} · ${esc(t('records read', 'रिकॉर्ड पढ़े'))}: ${S.seen}</p>
        <button type="button" data-key="survey">${esc(done ? t('All records read', 'सारे रिकॉर्ड पढ़ लिए') : t(`Read ${c.batch} more records`, `${c.batch} और रिकॉर्ड पढ़ो`))}</button>
        ${c.causes.map((x, i) => `<div class="causx-row"><span>${esc(T(x.name))}</span><span>${tally[i]}</span><div class="causx-bar"><i style="width:${(tally[i] / max) * 100}%;background:${COL[i]}"></i></div></div>`).join('')}
        <p class="causx-h">${esc(t('Try a policy', 'कोई नीति आज़माओ'))}</p>
        ${c.causes.map((x, i) => `<button type="button" data-key="policy:${x.id}" aria-pressed="${S.pick === i}">${esc(T(x.policy))}</button>`).join('')}
        ${left == null ? '' : `<div class="causx-row"><span>${esc(t('Before', 'पहले'))}</span><span>${total}</span><div class="causx-bar"><i style="width:100%;background:#1C1B1A"></i></div><span>${esc(t('After this policy', 'इस नीति के बाद'))}</span><span>${left}</span><div class="causx-bar"><i style="width:${(left / total) * 100}%;background:#0F766E"></i></div></div>`}
        <p class="causx-note" aria-live="polite">${esc(S.note ? T(S.note) : t('Rule: a policy removes only the cases from its own cause.', 'नियम: नीति सिर्फ़ अपनी वजह वाले मामले हटाती है।'))}</p>
        <button type="button" data-key="reset">${esc(t('Start again', 'फिर से शुरू करो'))}</button></div>`;
    }
    function act(k) {
      const [a, id] = k.split(':'), ev = [];
      if (a === 'reset') S = fresh();
      else if (a === 'survey') {
        if (S.seen === total) return;
        S.seen = Math.min(total, S.seen + c.batch); ev.push('surveyed'); if (S.seen === total) ev.push('collected');
        S.note = S.seen === total ? t2('All records are in. Which cause is the largest?', 'सारे रिकॉर्ड आ गए। सबसे बड़ी वजह कौन सी है?') : t2('Read on. A part of the records may not show the whole picture.', 'और पढ़ो। थोड़े रिकॉर्ड पूरी तस्वीर नहीं दिखाते।');
      } else if (a === 'policy') {
        const i = c.causes.findIndex((x) => x.id === id); if (i < 0) return;
        if (S.seen < total) { S.note = t2('Read all the records first, or you are only guessing.', 'पहले सारे रिकॉर्ड पढ़ो, नहीं तो यह सिर्फ़ अंदाज़ा है।'); }
        else {
          S.pick = i; const x = c.causes[i], best = x.count === Math.max(...c.causes.map((y) => y.count));
          S.note = t2(`This removes ${x.count} of ${total}, leaving ${total - x.count}.${best ? ' No other single policy removes more.' : ' Another cause is larger.'}`, `यह ${total} में से ${x.count} हटाती है, ${total - x.count} बचते हैं।${best ? ' कोई और अकेली नीति इससे ज़्यादा नहीं हटाती।' : ' कोई दूसरी वजह इससे बड़ी है।'}`);
          ev.push('tried:' + id); if (best) { ev.push('best'); api.record('chose the policy for the largest cause'); }
        }
      } else return;
      draw(); ev.forEach((e) => api.emit(e));
      const el = root.querySelector(`[data-key="${k}"]`); if (el) el.focus({ preventScroll: true });
    }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead) return; const k = b.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; } act(k); };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  const demo = { what: t2('Absences', 'ग़ैरहाज़िरी'), batch: 10, causes: [
    { id: 'harvest', name: t2('Helping with harvest', 'कटाई में हाथ'), policy: t2('Holidays at harvest time', 'कटाई के समय छुट्टी'), count: 18 },
    { id: 'bus', name: t2('Late bus', 'देर से बस'), policy: t2('An earlier bus', 'पहले चलने वाली बस'), count: 12 },
    { id: 'ill', name: t2('Illness', 'बीमारी'), policy: t2('A health check camp', 'सेहत जाँच शिविर'), count: 6 },
    { id: 'other', name: t2('Family functions', 'घर के कार्यक्रम'), policy: t2('Letters to parents', 'अभिभावकों को चिट्ठी'), count: 4 }] };
  NCA_T.register({
    id: 'causepolicy', css, validate, keys, mount, demo,
    meta: {
      id: 'causepolicy', colour: '#0F766E', tier: 'easy', name: t2('Survey, then act', 'पहले सर्वे, फिर क़दम'),
      about: t2('Collect records of a problem, find the largest cause and test which policy removes the most cases.', 'समस्या के रिकॉर्ड जमा करो, सबसे बड़ी वजह खोजो और परखो कि कौन सी नीति सबसे ज़्यादा मामले घटाती है।'),
      subjects: 'economics 11 (statistics and policy), political science, business studies, geography',
      config: '{ what: {en,hi}, batch, causes: [2–4 { id, name, policy, count }] }',
      targets: ['survey', 'policy:<id>', 'reset'], events: ['surveyed', 'collected', 'tried:<id>', 'best'],
      notes: 'Sample records. A policy removes only the cases from its own cause.',
    },
  });
})();
