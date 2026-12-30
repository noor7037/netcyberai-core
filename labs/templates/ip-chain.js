// Template: Change one block. Each block stores a fingerprint of the one before. Changing an old record breaks the
// link after it, and the other copies in the network reject the changed copy. Config: { records: [ {en,hi} × 3 ] }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  function validate(c) { return c && Array.isArray(c.records) && c.records.length === 3 && c.records.every((r) => r && r.en && r.hi) ? [] : ['records: 3 of {en,hi}']; }
  function keys() { return { targets: ['block:0', 'block:1', 'block:2', 'block:*', 'compare', 'again'], events: ['changed:0', 'changed:1', 'changed:2', 'rejected', 'accepted'] }; }
  const css = `
.ipchain > * { flex: 0 0 auto; }
.ipchain { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.ipchain svg { width: 100%; max-width: 420px; align-self: center; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; }
.ipchain svg [data-key] { cursor: pointer; }
.ipchain svg [data-key]:focus-visible { outline: 3px solid #0F766E; }
.ipchain button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 6px 12px; font: inherit; font-weight: 700; cursor: pointer; }
.ipchain button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.ipchain-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.ipchain-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
@media (prefers-reduced-motion: reduce) { .ipchain * { animation: none !important; transition: none !important; } }
`;

  function mount(root, c, api) {
    const t = (x) => esc(api.t(x));
    let dead = false, note = null;
    const say = (x) => { note = x; };
    const btn = (key, label, on) => `<button type="button" data-key="${key}"${on === undefined ? '' : ` aria-pressed="${on}"`}>${label}</button>`;
    const hot = (key, label) => `data-key="${key}" role="button" tabindex="0" aria-label="${t(label)}"`;
    const txt = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.s || 14}" font-weight="${o.w || 700}" text-anchor="${o.a || 'middle'}" fill="${o.f || '#1C1B1A'}">${typeof s === 'string' ? esc(s) : t(s)}</text>`;
    const view = (h, label, body, buttons, first) => `<div class="ipchain"><svg viewBox="0 0 340 ${h}" role="group" aria-label="${t(label)}">${body}</svg>${buttons}<p class="ipchain-note" aria-live="polite">${t(note || first)}</p></div>`;
    let bad = -1, checked = false;
    const hash = (s) => { let h = 7; for (const ch of s) h = (h * 31 + ch.codePointAt(0)) % 9000; return 1000 + h; };
    const chain = (edit) => { let prev = 1000; return c.records.map((r, i) => { const data = i === edit ? r.en + ' (changed)' : r.en, mine = hash(data + prev), b = { prev, mine }; prev = mine; return b; }); };
    function render() {
      const good = chain(-1), now = chain(bad);
      const body = c.records.map((r, i) => { const y = 12 + i * 92, broken = i > 0 && bad >= 0 && i > bad && good[i].prev !== now[i - 1].mine;
        return (i ? `<path d="M170 ${y - 18}V${y}" stroke="${broken ? '#B42318' : '#0F766E'}" stroke-width="4"${broken ? ' stroke-dasharray="4 4"' : ''}/>` + (broken ? txt(188, y - 4, '✗', { s: 18, f: '#B42318' }) : '') : '') +
          `<g ${hot('block:' + i, t2(`Change the record in block ${i + 1}`, `ब्लॉक ${i + 1} का रिकॉर्ड बदलो`))}><rect x="20" y="${y}" width="300" height="72" rx="10" fill="${bad === i ? '#FBE6E3' : '#EFE9FB'}" stroke="${bad === i ? '#B42318' : '#6D28D9'}" stroke-width="2.5"/>` +
          txt(170, y + 22, r, { s: 13 }) + (bad === i ? txt(170, y + 40, t2('(record changed)', '(रिकॉर्ड बदला गया)'), { s: 12, f: '#B42318' }) : '') +
          txt(34, y + 62, t2(`previous ${good[i].prev}`, `पिछला ${good[i].prev}`), { s: 12, a: 'start', w: 600 }) + txt(306, y + 62, t2(`own ${now[i].mine}`, `अपना ${now[i].mine}`), { s: 12, a: 'end', w: 600 }) + '</g>'; }).join('') +
        [0, 1, 2].map((k) => `<rect x="${60 + k * 80}" y="292" width="60" height="34" rx="6" fill="${checked && k === 0 && bad >= 0 ? '#FBE6E3' : '#E4F3EA'}" stroke="#4a4340" stroke-width="2"/>` + txt(90 + k * 80, 314, checked ? (k === 0 && bad >= 0 ? '✗' : '✓') : '?', { s: 16 })).join('') +
        txt(170, 346, t2('copies held by three computers', 'तीन कंप्यूटरों के पास कॉपी'), { s: 12 });
      return view(356, t2('A chain of three blocks', 'तीन ब्लॉक की चेन'), body,
        `<div class="ipchain-row">${btn('compare', t(t2('Compare the copies', 'कॉपियाँ मिलाओ')))}${btn('again', t(t2('Start again', 'फिर से')))}</div>`,
        t2('Tap a block to secretly change its record.', 'किसी ब्लॉक पर टैप करके उसका रिकॉर्ड चुपके से बदलो।'));
    }
    function act(k) {
      if (k === 'again') { bad = -1; checked = false; say(null); return []; }
      if (k === 'compare') { checked = true; say(bad >= 0 ? t2('Two copies agree and yours is different, so the network rejects the change.', 'दो कॉपियाँ एक जैसी हैं और तुम्हारी अलग, इसलिए नेटवर्क बदलाव ठुकरा देता है।') : t2('All copies match. The record is accepted.', 'सारी कॉपियाँ मिलती हैं। रिकॉर्ड मान्य है।')); return [bad >= 0 ? 'rejected' : 'accepted']; }
      bad = +k.slice(6); checked = false; say(t2('The block has a new fingerprint. See which link no longer matches, then compare the copies.', 'ब्लॉक का अपना निशान बदल गया। देखो कौन सी कड़ी अब नहीं मिलती, फिर कॉपियाँ मिलाओ।')); api.record('changed block ' + (bad + 1)); return ['changed:' + bad];
    }
    const draw = () => { root.innerHTML = render(); };
    const go = (ev) => {
      if (ev.type === 'keydown' && !(ev.key === 'Enter' || ev.key === ' ')) return;
      const b = ev.target.closest('[data-key]'); if (!b || dead || (ev.type === 'keydown' && b.tagName === 'BUTTON')) return;
      if (ev.type === 'keydown') ev.preventDefault();
      const k = b.getAttribute('data-key');
      if (!api.allowed(k)) { api.nudge(k); return; }
      const out = act(k) || []; draw(); out.forEach((e) => api.emit(e));
      const f = [...root.querySelectorAll('[data-key]')].find((x) => x.getAttribute('data-key') === k); if (f && f.focus) f.focus({ preventScroll: true });
    };
    root.addEventListener('click', go); root.addEventListener('keydown', go); draw();
    return { destroy() { dead = true; root.removeEventListener('click', go); root.removeEventListener('keydown', go); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'ip-chain', css, validate, keys, mount,
    demo: { records: [{ en: 'Asha pays Ravi ₹50', hi: 'आशा ने रवि को ₹50 दिए' }, { en: 'Ravi pays Meena ₹20', hi: 'रवि ने मीना को ₹20 दिए' }, { en: 'Meena pays Asha ₹10', hi: 'मीना ने आशा को ₹10 दिए' }] },
    meta: { id: 'ip-chain', colour: '#6D28D9', tier: 'medium', name: t2('Change one block', 'एक ब्लॉक बदलो'), about: t2('Change an old record and see the chain break and the other copies reject it.', 'पुराना रिकॉर्ड बदलो, चेन को टूटते और बाक़ी कॉपियों को ठुकराते देखो।'), subjects: 'informatics practices 11, computer science 11 (emerging trends)',
      config: '{ records: [{en,hi}] × 3 }', targets: ['block:<n>', 'compare', 'again'], events: ['changed:<n>', 'rejected', 'accepted'], notes: 'A toy fingerprint stands in for a real hash.' },
  });
})();
