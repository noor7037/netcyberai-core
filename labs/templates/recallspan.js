// Template: Digit recall. Digits show for a few seconds, then the child types them back. Some rounds print the digits
// in groups, so the child can compare their own result with and without grouping. Digits are new every time. Config:
//   { rounds: [{ id, len: 4-12, group: 0 (none) | 2 | 3 | 4 }] (1-6), ms?: time shown per digit 500-1500 }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  function validate(c) {
    const e = [];
    if (!c || !Array.isArray(c.rounds) || !c.rounds.length || c.rounds.length > 6) return ['rounds: 1 to 6'];
    c.rounds.forEach((r, i) => { if (!/^[a-z0-9]+$/.test(r.id || '') || !Number.isInteger(r.len) || r.len < 4 || r.len > 12 || ![0, 2, 3, 4].includes(r.group)) e.push(`rounds[${i}]: id, len 4-12, group 0, 2, 3 or 4`); });
    if (new Set(c.rounds.map((r) => r.id)).size !== c.rounds.length) e.push('round ids must differ');
    if (c.ms != null && !(c.ms >= 500 && c.ms <= 1500)) e.push('ms: 500 to 1500');
    return e;
  }
  const keys = (c) => ({ targets: ['rs:*', 'rs:show', 'rs:done', 'rs:next'], events: ['shown', 'hidden', ...(c.rounds || []).map((r) => 'recalled:' + r.id), 'recalled:all'] });
  const css = `
.rs { display: flex; flex-direction: column; gap: 8px; padding: 8px; color: var(--ink); font-family: var(--font-body, sans-serif); text-align: center; }
.rs > * { flex: 0 0 auto; }
.rs button { min-height: 44px; min-width: 44px; border-radius: 12px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); font: inherit; font-weight: 800; cursor: pointer; }
.rs .rs-go { background: #0F766E; border-color: #0F766E; color: #fff; padding: 6px 16px; align-self: center; }
.rs-box { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 16px; min-height: 58px; display: grid; place-items: center; font-size: 26px; font-weight: 800; letter-spacing: 3px; color: #1C1B1A; padding: 4px; overflow-wrap: anywhere; }
.rs-pad { display: grid; grid-template-columns: repeat(6, 1fr); gap: 5px; }
.rs-t { width: 100%; border-collapse: collapse; font-size: 14px; } .rs-t td, .rs-t th { border-bottom: 1px solid var(--line); padding: 3px; }
.rs-note { margin: 0; font-size: 14px; font-weight: 600; }`;
  function mount(root, c, api) {
    const T = (x) => esc(api.t(x)), t = (en, hi) => T({ en, hi });
    const S = { i: 0, phase: 'wait', num: '', typed: '', res: [] };
    let timer = null;
    const grouped = (s, g) => (g ? s.match(new RegExp(`.{1,${g}}`, 'g')).join('  ') : s);
    const btn = (k, h, cls) => `<button type="button" data-key="${k}"${cls ? ` class="${cls}"` : ''}>${h}</button>`;
    function draw() {
      const r = c.rounds[S.i];
      let h = `<p class="rs-note">${t('Round', 'राउंड')} ${S.i + 1} / ${c.rounds.length} · ${r.len} ${t('digits', 'अंक')} · ${r.group ? t('in groups', 'समूहों में') : t('one long row', 'एक लंबी लाइन')}</p>`;
      if (S.phase === 'wait') h += `<div class="rs-box">• • •</div>${btn('rs:show', t('Show the digits', 'अंक दिखाओ'), 'rs-go')}`;
      else if (S.phase === 'show') h += `<div class="rs-box" style="white-space:pre-wrap">${grouped(S.num, r.group)}</div><p class="rs-note">${t('Read them. They will hide soon.', 'पढ़ लो। थोड़ी देर में छिप जाएँगे।')}</p>`;
      else if (S.phase === 'type') h += `<div class="rs-box" aria-live="polite">${S.typed || '?'}</div><div class="rs-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => btn('rs:d' + d, d)).join('')}${btn('rs:del', '⌫')}${btn('rs:done', '✓', 'rs-go')}</div>`;
      else h += `<div class="rs-box" style="font-size:18px">${t('Shown', 'दिखाया')}: ${S.num}<br>${t('You typed', 'तुमने लिखा')}: ${S.typed || '–'}</div>${S.i < c.rounds.length - 1 ? btn('rs:next', t('Next round', 'अगला राउंड'), 'rs-go') : ''}`;
      if (S.res.length) h += `<table class="rs-t"><tr><th>${t('Digits', 'अंक')}</th><th>${t('Grouped?', 'समूह?')}</th><th>${t('In the right place', 'सही जगह पर')}</th></tr>${S.res.map((x) => `<tr><td>${x.len}</td><td>${x.group ? t('Yes', 'हाँ') : t('No', 'नहीं')}</td><td>${x.ok} / ${x.len}</td></tr>`).join('')}</table>`;
      if (S.res.length === c.rounds.length) h += `<p class="rs-note">${t('This is one try on one day. Noise, sleep and hurry change it, so it says nothing fixed about you.', 'यह एक दिन की एक कोशिश है। शोर, नींद और जल्दी से यह बदलता है, इसलिए यह तुम्हारे बारे में कुछ पक्का नहीं कहता।')}</p>`;
      root.innerHTML = `<div class="rs">${h}</div>`;
    }
    const click = (ev) => {
      const b = ev.target.closest('button[data-key]'); if (!b) return;
      const k = b.dataset.key;
      if (!api.allowed(k)) { api.nudge(k); return; }
      const out = [], r = c.rounds[S.i];
      if (k === 'rs:show') {
        S.num = Array.from({ length: r.len }, () => Math.floor(Math.random() * 10)).join(''); S.typed = ''; S.phase = 'show'; out.push('shown');
        timer = setTimeout(() => { S.phase = 'type'; draw(); api.emit('hidden'); }, r.len * (c.ms || 800));
      } else if (k === 'rs:del') S.typed = S.typed.slice(0, -1);
      else if (k === 'rs:done') {
        const ok = [...S.num].filter((d, i) => S.typed[i] === d).length;
        S.res.push({ len: r.len, group: r.group, ok }); S.phase = 'result'; api.record(`${r.len} digits, group ${r.group}: ${ok}/${r.len}`);
        out.push('recalled:' + r.id); if (S.res.length === c.rounds.length) out.push('recalled:all');
      } else if (k === 'rs:next') { S.i++; S.phase = 'wait'; }
      else if (S.typed.length < r.len) S.typed += k.slice(4);
      draw(); out.forEach((e) => api.emit(e));
    };
    root.addEventListener('click', click); draw();
    return { destroy() { clearTimeout(timer); root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'recallspan', css, validate, keys, mount, demo: { rounds: [{ id: 'plain', len: 8, group: 0 }, { id: 'chunk', len: 8, group: 2 }] },
    meta: {
      id: 'recallspan', colour: '#0F766E', tier: 'medium', name: t2('Digit recall', 'अंक याद करो'),
      about: t2('Remember a row of digits, then try the same length in groups.', 'अंकों की लाइन याद करो, फिर उतने ही अंक समूहों में आज़माओ।'),
      subjects: 'psychology 11–12 (short-term memory, chunking, study habits)', config: '{ rounds: [{ id, len: 4-12, group: 0|2|3|4 }] (1-6), ms? }',
      targets: ['rs:*'], events: ['shown', 'hidden', 'recalled:<id>', 'recalled:all'],
      notes: 'New random digits each time. Reports only digits in the right place; no norms and no judgement of the child.',
    },
  });
})();
