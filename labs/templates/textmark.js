// Template: Text marker. A short passage (our own words) lies on a drawn page. The child picks a highlighter and marks
// the parts it fits; the rule compares each mark with the part's kind and colours it right or wrong with the reason.
// Config: { title: {en,hi}, pens: [{ id, label: {en,hi} }] (2-4), parts: [{ id, text: {en,hi}, pen: penId|null, why: {en,hi} }] (4-10) }
// Targets pen:<id>, part:<id>. Events pen:<id>, mark:<part>, done:<pen> (every part of that kind marked, none wrong), all-right.
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });
  const COL = [['#FBF1D3', '#C2410C'], ['#E4F3EA', '#0F766E'], ['#EFE9FB', '#6D28D9'], ['#E3EEF9', '#0369A1']];
  const ID = /^[a-z][a-z0-9-]{0,23}$/;
  const isT = (v) => v && typeof v === 'object' && typeof v.en === 'string' && v.en.trim() && typeof v.hi === 'string' && v.hi.trim();
  function validate(c) {
    if (!c || !isT(c.title)) return ['title: { en, hi }'];
    const e = [];
    if (!Array.isArray(c.pens) || c.pens.length < 2 || c.pens.length > 4 || !c.pens.every((p) => ID.test(p.id || '') && isT(p.label))) e.push('pens: 2 to 4 of { id, label }');
    if (!Array.isArray(c.parts) || c.parts.length < 4 || c.parts.length > 10) return e.concat('parts: 4 to 10');
    const pens = new Set((c.pens || []).map((p) => p.id)), seen = new Set();
    c.parts.forEach((p, i) => { if (!ID.test(p.id || '') || seen.has(p.id) || !isT(p.text) || !isT(p.why) || (p.pen !== null && !pens.has(p.pen))) e.push(`parts[${i}]: unique id, text, why, pen`); seen.add(p.id); });
    pens.forEach((p) => { if (!c.parts.some((x) => x.pen === p)) e.push('pen ' + p + ' marks nothing'); });
    return e;
  }
  function keys(c) {
    const pens = (c.pens || []).map((p) => p.id), parts = (c.parts || []).map((p) => p.id);
    return { targets: ['*', 'pen:*', 'part:*', ...pens.map((p) => 'pen:' + p), ...parts.map((p) => 'part:' + p)], events: [...pens.map((p) => 'pen:' + p), ...pens.map((p) => 'done:' + p), ...parts.map((p) => 'mark:' + p), 'all-right'] };
  }
  const css = `
.tm{display:grid;gap:10px;color:var(--ink);font-family:var(--font-body,system-ui,sans-serif);min-width:0;height:100%;max-height:100%;overflow-y:auto;overflow-x:hidden;align-content:start;padding:2px}
.tm>*{flex:0 0 auto}.tm *{box-sizing:border-box}
.tm-pens{display:flex;flex-wrap:wrap;gap:8px}
.tm button{min-height:44px;cursor:pointer;font:600 .98rem/1.45 var(--font-body,inherit);overflow-wrap:anywhere}
.tm-pen{padding:8px 14px 8px 12px;border-radius:12px;border:2px solid var(--line);background:var(--surface);color:var(--ink)}
.tm-pen[aria-pressed="true"]{box-shadow:0 0 0 3px #1C1B1A}
.tm-page{background:#FFFDF9;color:#1C1B1A;border:2px solid #E7E1D6;border-radius:6px 22px 6px 6px;padding:12px 10px 14px 16px;border-left:8px solid #B42318}
.tm-page h4{margin:0 0 8px;font-size:1rem;text-align:center}
.tm-part{display:block;width:100%;text-align:left;background:transparent;border:0;border-bottom:1px solid #E7E1D6;color:#1C1B1A;padding:8px 6px;transition:background .5s}
.tm-part small{display:block;font-weight:700;margin-top:3px}
.tm-note{font-weight:700;text-align:center;margin:0}
.tm svg{display:block;width:100%;max-width:360px;height:auto;margin:0 auto}
.tm svg rect{transition:width .4s}
@media (prefers-reduced-motion:reduce){.tm-part,.tm svg rect{transition:none}}`;
  function mount(root, c, api) {
    const t = (x) => api.t(x);
    const S = { pen: c.pens[0].id, marks: {}, last: null };
    const penAt = (id) => c.pens.findIndex((p) => p.id === id);
    const need = (pen) => c.parts.filter((p) => p.pen === pen);
    const right = (pen) => need(pen).filter((p) => S.marks[p.id] === pen).length;
    const wrong = (pen) => c.parts.filter((p) => S.marks[p.id] === pen && p.pen !== pen).length;
    const el = document.createElement('div');
    el.className = 'tm';
    root.appendChild(el);
    function render(focus) {
      const top = el.scrollTop;
      const bars = c.pens.map((p, i) => { const n = need(p.id).length, y = 4 + i * 24; return `<rect x="4" y="${y}" width="352" height="18" rx="9" fill="${COL[i][0]}"/><rect x="4" y="${y}" width="${(352 * right(p.id)) / n}" height="18" rx="9" fill="${COL[i][1]}" opacity="0.45"/><text x="180" y="${y + 13}" font-size="12" font-weight="800" text-anchor="middle" fill="#1C1B1A">${esc(t(p.label))} ${right(p.id)}/${n}</text>`; }).join('');
      el.innerHTML = `<div class="tm-pens">${c.pens.map((p, i) => `<button type="button" class="tm-pen" data-key="pen:${esc(p.id)}" aria-pressed="${S.pen === p.id}" style="background:${COL[i][0]};color:#1C1B1A;border-color:${COL[i][1]}">✎ ${esc(t(p.label))}</button>`).join('')}</div>`
        + `<div class="tm-page"><h4>${esc(t(c.title))}</h4>${c.parts.map((p) => {
          const m = S.marks[p.id], i = m ? penAt(m) : -1, ok = m && p.pen === m;
          return `<button type="button" class="tm-part" data-key="part:${esc(p.id)}" style="${m ? `background:${COL[i][0]};box-shadow:inset 5px 0 0 ${COL[i][1]}` : ''}">${esc(t(p.text))}${m ? `<small style="color:${ok ? '#0F766E' : '#B42318'}">${ok ? '✓' : '✗'} ${esc(t(c.pens[i].label))}. ${esc(t(p.why))}</small>` : ''}</button>`;
        }).join('')}</div>`
        + `<svg viewBox="0 0 360 ${c.pens.length * 24 + 4}" aria-hidden="true">${bars}</svg>`
        + `<p class="tm-note" aria-live="polite">${esc(c.pens.every((p) => right(p.id) === need(p.id).length && !wrong(p.id)) ? t(T('✓ The whole page is marked correctly.', '✓ पूरा पन्ना सही रँगा गया।')) : t(T('Pick a marker, then tap a line. Tap again to rub it out.', 'एक रंग चुनो, फिर लाइन पर टैप करो। मिटाने को दोबारा टैप करो।')))}</p>`;
      el.scrollTop = top;
      if (focus) { const b = el.querySelector(`[data-key="${focus}"]`); if (b) b.focus({ preventScroll: true }); }
    }
    function onClick(ev) {
      const b = ev.target.closest('[data-key]');
      if (!b) return;
      const key = b.getAttribute('data-key');
      if (!api.allowed(key)) { api.nudge(key); return; }
      const [g, id] = key.split(':');
      if (g === 'pen') { S.pen = id; render(key); api.emit('pen:' + id); return; }
      if (S.marks[id] === S.pen) delete S.marks[id]; else S.marks[id] = S.pen;
      render(key);
      api.emit('mark:' + id);
      c.pens.forEach((p) => { if (right(p.id) === need(p.id).length && !wrong(p.id)) api.emit('done:' + p.id); });
      api.record(`${t(c.pens[penAt(S.pen)].label)}: ${t(c.parts.find((p) => p.id === id).text)}`);
      if (c.pens.every((p) => right(p.id) === need(p.id).length && !wrong(p.id))) { api.emit('all-right'); api.celebrate(); }
    }
    el.addEventListener('click', onClick);
    render();
    return { destroy() { el.remove(); } };
  }
  NCA_T.register({
    id: 'textmark', css, validate, keys, mount,
    demo: { title: T('A morning', 'एक सुबह'), pens: [{ id: 'fact', label: T('Fact', 'तथ्य') }, { id: 'view', label: T('Opinion', 'राय') }],
      parts: [['a', 'The bus came at seven.', 'बस सात बजे आई।', 'fact', 'It can be checked.', 'इसे जाँचा जा सकता है।'], ['b', 'It was a lovely morning.', 'सुबह प्यारी थी।', 'view', 'Another person may disagree.', 'कोई और असहमत हो सकता है।'], ['c', 'Ten children got on.', 'दस बच्चे चढ़े।', 'fact', 'You can count them.', 'गिना जा सकता है।'], ['d', 'The driver is the best.', 'ड्राइवर सबसे अच्छा है।', 'view', 'This is a judgement.', 'यह एक फ़ैसला है।']].map(([id, en, hi, pen, we, wh]) => ({ id, text: T(en, hi), pen, why: T(we, wh) })) },
    meta: {
      id: 'textmark', colour: '#C2410C', tier: 'light', name: T('Text marker', 'हाइलाइटर'),
      about: T('Mark up a short passage with coloured highlighters; each mark is checked and explained.', 'छोटे अंश को रंगीन हाइलाइटर से रँगो; हर निशान जाँचा और समझाया जाता है।'),
      subjects: 'english, hindi, social science 6–12', config: '{ title, pens: [{ id, label }], parts: [{ id, text, pen|null, why }] }',
      targets: ['pen:*', 'part:*', '*'], events: ['done:<pen>', 'mark:<part>', 'all-right'], notes: 'The passage must be our own words.',
    },
  });
})();
