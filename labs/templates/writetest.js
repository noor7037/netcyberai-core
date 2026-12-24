// Template: Write and test. The child writes on a drawn page (a poster, a log book, a notice card): tap ready lines or
// type their own, then run the tests. Each test is a stated rule: the text holds one of some words, or its length fits.
// Config: { page: 'poster'|'log'|'card', head: {en,hi}, lines: [{ id, text: {en,hi} }] (3-8),
//   tests: [{ id, label: {en,hi}, any: [words, both languages] }] (2-5), min?: words, max: words }
// Targets line:<id>, text, test, clear. Events line:<id>, typed, has:<test>, tested, passed, failed.
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });
  const PAGES = ['poster', 'log', 'card'];
  const ID = /^[a-z][a-z0-9-]{0,23}$/;
  const isT = (v) => v && typeof v === 'object' && typeof v.en === 'string' && v.en.trim() && typeof v.hi === 'string' && v.hi.trim();
  const words = (s) => String(s).split(/\s+/).filter((x) => /[\p{L}\p{N}]/u.test(x)).length;
  const has = (text, list) => { const s = ' ' + text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ') + ' '; return list.some((x) => s.includes(' ' + x.toLowerCase() + ' ')); };
  function validate(c) {
    if (!c || !PAGES.includes(c.page) || !isT(c.head)) return ['page (poster, log, card) and head { en, hi }'];
    const e = [];
    if (!Array.isArray(c.lines) || c.lines.length < 3 || c.lines.length > 8 || !c.lines.every((l) => ID.test(l.id || '') && isT(l.text))) e.push('lines: 3 to 8 of { id, text }');
    if (!Array.isArray(c.tests) || c.tests.length < 2 || c.tests.length > 5 || !c.tests.every((x) => ID.test(x.id || '') && isT(x.label) && Array.isArray(x.any) && x.any.length)) e.push('tests: 2 to 5 of { id, label, any }');
    if (!(c.max > 0) || (c.min || 0) >= c.max) e.push('min and max words');
    if (!e.length) ['en', 'hi'].forEach((lang) => { const all = c.lines.map((l) => l.text[lang]).join(' '); c.tests.forEach((x) => { if (!has(all, x.any)) e.push(`test ${x.id} cannot pass with the ${lang} lines`); }); });
    return e;
  }
  function keys(c) {
    const lines = (c.lines || []).map((l) => 'line:' + l.id);
    return { targets: ['*', 'line:*', ...lines, 'text', 'test', 'clear'], events: [...lines, 'typed', 'tested', 'passed', 'failed', ...(c.tests || []).map((x) => 'has:' + x.id)] };
  }
  const css = `
.wt{display:grid;gap:10px;color:var(--ink);font-family:var(--font-body,system-ui,sans-serif);min-width:0;height:100%;max-height:100%;overflow-y:auto;overflow-x:hidden;align-content:start;padding:2px}
.wt>*{flex:0 0 auto}.wt *{box-sizing:border-box}
.wt button{min-height:44px;max-width:100%;cursor:pointer;font:600 .95rem/1.35 var(--font-body,inherit);padding:7px 12px;border-radius:12px;border:2px solid var(--line);background:var(--surface);color:var(--ink);text-align:left;overflow-wrap:anywhere}
.wt button[aria-pressed="true"]{border-color:#C2410C;background:#FBF1D3;color:#1C1B1A}
.wt-row{display:flex;flex-wrap:wrap;gap:8px}
.wt textarea{width:100%;min-height:64px;padding:8px 10px;border-radius:12px;border:2px solid var(--line);background:var(--surface);color:var(--ink);font:500 1rem/1.4 var(--font-body,inherit)}
.wt-page{color:#1C1B1A;padding:14px 12px;min-height:150px;line-height:1.5;overflow-wrap:anywhere}
.wt-poster{background:#FBF1D3;border:6px solid #E8702A;border-radius:6px;text-align:center;font-weight:700;font-size:1.05rem}
.wt-log{background:#FFFDF9;border:2px solid #0369A1;border-left:10px solid #0369A1;border-radius:4px;background-image:none}
.wt-log p{border-bottom:1px solid #E3EEF9}
.wt-card{background:#EFE9FB;border:2px solid #6D28D9;border-radius:18px}
.wt-page h4{margin:0 0 8px;text-align:center;font-size:1.1rem}.wt-page p{margin:4px 0;animation:wt-in .5s ease-out}
.wt-tests{display:grid;gap:6px}.wt-t{border-radius:10px;padding:6px 10px;border:2px solid #E7E1D6;background:#FFFDF9;color:#1C1B1A;font-weight:700}
.wt-t.ok{background:#E4F3EA;border-color:#0F766E}.wt-t.no{background:#FBE6E3;border-color:#B42318}
.wt svg{display:block;width:100%;max-width:360px;height:auto;margin:0 auto}
@keyframes wt-in{from{opacity:0;transform:translateX(-12px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.wt-page p{animation:none}}`;
  function mount(root, c, api) {
    const t = (x) => api.t(x);
    const S = { picked: [], own: '', tested: false };
    const body = () => [...S.picked.map((id) => t(c.lines.find((l) => l.id === id).text)), S.own.trim()].filter(Boolean);
    const el = document.createElement('div');
    el.className = 'wt';
    el.innerHTML = `<div class="wt-page wt-${c.page}" aria-live="polite"></div><svg class="wt-meter" viewBox="0 0 360 30" aria-hidden="true"></svg><div class="wt-row wt-lines"></div>`
      + `<textarea data-key="text" rows="2" aria-label="${esc(t(T('Your own line', 'अपनी लाइन')))}" placeholder="${esc(t(T('Or write your own line here', 'या अपनी लाइन यहाँ लिखो')))}"></textarea>`
      + `<div class="wt-row"><button type="button" data-key="test">${esc(t(T('Test it', 'जाँचो')))}</button><button type="button" data-key="clear">${esc(t(T('Clear page', 'पन्ना साफ़ करो')))}</button></div><div class="wt-tests" aria-live="polite"></div>`;
    root.appendChild(el);
    const area = el.querySelector('textarea');
    const result = () => {
      const all = body().join(' '), n = words(all);
      const list = c.tests.map((x) => ({ id: x.id, label: t(x.label), ok: has(all, x.any) }));
      list.push({ id: 'length', label: `${t(T('Length', 'लंबाई'))}: ${c.min || 1}–${c.max} ${t(T('words', 'शब्द'))}`, ok: n >= (c.min || 1) && n <= c.max });
      return { n, list, ok: list.every((x) => x.ok) };
    };
    function paint() {
      const r = result(), lines = body();
      el.querySelector('.wt-page').innerHTML = `<h4>${esc(t(c.head))}</h4>${lines.map((l) => `<p>${esc(l)}</p>`).join('')}`;
      const full = c.max * 1.4, x = (v) => 4 + (352 * Math.min(v, full)) / full;
      el.querySelector('.wt-meter').innerHTML = `<rect x="4" y="12" width="352" height="12" rx="6" fill="#E7E1D6"/><rect x="${x(c.min || 1)}" y="12" width="${x(c.max) - x(c.min || 1)}" height="12" fill="#E4F3EA"/><rect x="4" y="15" width="${Math.max(0, x(r.n) - 4)}" height="6" rx="3" fill="${r.n > c.max ? '#B42318' : '#0F766E'}"/><text x="${Math.max(36, Math.min(324, x(r.n)))}" y="9" font-size="11" font-weight="800" text-anchor="middle" fill="currentColor">${r.n}</text>`;
      el.querySelector('.wt-lines').innerHTML = c.lines.map((l) => `<button type="button" data-key="line:${esc(l.id)}" aria-pressed="${S.picked.includes(l.id)}">${esc(t(l.text))}</button>`).join('');
      el.querySelector('.wt-tests').innerHTML = S.tested ? r.list.map((x2) => `<div class="wt-t ${x2.ok ? 'ok' : 'no'}">${x2.ok ? '✓' : '✗'} ${esc(x2.label)}</div>`).join('') : '';
      return r;
    }
    function onClick(ev) {
      const b = ev.target.closest('button[data-key]');
      if (!b) return;
      const key = b.getAttribute('data-key');
      if (!api.allowed(key)) { api.nudge(key); return; }
      if (key === 'clear') { S.picked = []; S.own = ''; area.value = ''; S.tested = false; paint(); return; }
      if (key === 'test') {
        S.tested = true;
        const r = paint();
        r.list.filter((x) => x.ok).forEach((x) => api.emit('has:' + x.id));
        api.emit('tested'); api.emit(r.ok ? 'passed' : 'failed');
        if (r.ok) api.celebrate();
        api.record(body().join(' '));
        return;
      }
      const id = key.slice(5), i = S.picked.indexOf(id);
      if (i >= 0) S.picked.splice(i, 1); else S.picked.push(id);
      S.tested = false; paint();
      const nb = el.querySelector(`[data-key="${key}"]`); if (nb) nb.focus({ preventScroll: true });
      api.emit(key);
    }
    function onInput() {
      if (!api.allowed('text')) { area.value = S.own; api.nudge('text'); return; }
      S.own = area.value; S.tested = false; paint();
      if (words(S.own) >= 3) api.emit('typed');
    }
    el.addEventListener('click', onClick);
    area.addEventListener('input', onInput);
    paint();
    return { destroy() { el.remove(); } };
  }
  NCA_T.register({
    id: 'writetest', css, validate, keys, mount,
    demo: { page: 'poster', head: T('Save water', 'पानी बचाओ'), min: 6, max: 30,
      lines: [['a', 'Every drop counts in our school.', 'हमारे स्कूल में हर बूँद क़ीमती है।'], ['b', 'Close the tap after you wash.', 'हाथ धोकर नल बंद करो।'], ['c', 'Water is very nice.', 'पानी बहुत अच्छा है।']].map(([id, en, hi]) => ({ id, text: T(en, hi) })),
      tests: [{ id: 'act', label: T('Asks for an action', 'काम करने को कहता है'), any: ['close', 'save', 'बंद', 'बचाओ'] }, { id: 'who', label: T('Names the place', 'जगह बताता है'), any: ['school', 'स्कूल'] }] },
    meta: {
      id: 'writetest', colour: '#6D28D9', tier: 'medium', name: T('Write and test', 'लिखो और जाँचो'),
      about: T('Write a poster, log entry or note on a drawn page and test it against stated rules.', 'बने हुए पन्ने पर पोस्टर, लॉग या नोट लिखो और तय नियमों पर जाँचो।'),
      subjects: 'english, hindi, any writing task 6–12', config: "{ page: 'poster'|'log'|'card', head, lines, tests: [{ id, label, any }], min, max }",
      targets: ['line:*', 'text', 'test', 'clear', '*'], events: ['passed', 'failed', 'has:<test>', 'typed'], notes: 'Tests look for words and length; they do not judge style.',
    },
  });
})();
