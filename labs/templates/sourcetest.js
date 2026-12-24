// Template: Test a claim on the evidence. The child picks a claim, then puts sources on the desk and takes them off.
// The verdict follows one stated rule: a source that does not speak about the claim adds nothing; a story, poem or
// saying shows what people believed but cannot on its own show that a thing happened; a written record or a find can
// support that it happened. Which sources speak about which claim comes from the lab. Config:
//   { claims: [{ id, text: {en,hi}, kind: 'happened'|'believed' }] (2–4),
//     sources: [{ id, text: {en,hi}, type: 'record'|'find'|'story', about: [claim ids] }] (2–6) }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const ID = /^[a-z][a-z0-9]{0,15}$/;
  const isBi = (x) => x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && x.en.trim() && x.hi.trim();
  const TYPES = { record: t2('written record', 'लिखा हिसाब'), find: t2('find from digging', 'खुदाई की खोज'), story: t2('story, poem or saying', 'कहानी, कविता या कहावत') };
  const VERDICT = {
    support: t2('Supported: there is evidence that this was so. It still may not prove every detail.', 'साथ मिलता है: इसके ऐसा होने का सबूत है। हर बारीकी फिर भी साबित नहीं होती।'),
    belief: t2('Belief only: a story shows what people thought, not that it happened.', 'सिर्फ़ मान्यता: कहानी बताती है लोग क्या सोचते थे, यह नहीं कि ऐसा हुआ।'),
    none: t2('Not supported: nothing on the desk speaks about this claim.', 'कोई साथ नहीं: मेज़ पर रखी कोई चीज़ इस दावे पर कुछ नहीं कहती।'),
  };
  function judge(claim, sources) {
    const hits = sources.filter((s) => s.about.includes(claim.id));
    if (!hits.length) return 'none';
    if (claim.kind === 'believed') return 'support';
    return hits.some((s) => s.type !== 'story') ? 'support' : 'belief';
  }

  function validate(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    Object.keys(c).forEach((k) => { if (!['claims', 'sources'].includes(k)) e.push('unknown key: ' + k); });
    const cl = Array.isArray(c.claims) ? c.claims : [], so = Array.isArray(c.sources) ? c.sources : [];
    if (cl.length < 2 || cl.length > 4) e.push('claims: 2 to 4');
    if (so.length < 2 || so.length > 6) e.push('sources: 2 to 6');
    const ids = new Set(cl.map((x) => x && x.id));
    cl.forEach((x, i) => { if (!x || !ID.test(String(x.id || '')) || !isBi(x.text) || !['happened', 'believed'].includes(x.kind)) e.push(`claim ${i + 1}: id, text (en, hi) and kind are needed`); });
    so.forEach((x, i) => { if (!x || !ID.test(String(x.id || '')) || !isBi(x.text) || !TYPES[x.type] || !Array.isArray(x.about) || x.about.some((a) => !ids.has(a))) e.push(`source ${i + 1}: id, text (en, hi), type and about are needed`); });
    if (new Set(so.map((x) => x && x.id)).size !== so.length || ids.size !== cl.length) e.push('ids must differ');
    return e;
  }

  function keys(c) {
    const cl = (c && c.claims) || [], so = (c && c.sources) || [];
    return { targets: cl.map((x) => 'claim:' + x.id).concat(so.map((x) => 'source:' + x.id), 'reset'), events: cl.map((x) => 'picked:' + x.id).concat(cl.flatMap((x) => Object.keys(VERDICT).map((v) => `verdict:${x.id}:${v}`))) };
  }

  const css = `
.sourcetest > * { flex: 0 0 auto; }
.sourcetest { display: flex; flex-direction: column; gap: 10px; padding: 12px; }
.sourcetest p { margin: 0; }
.sourcetest svg { width: 100%; max-width: 440px; height: auto; align-self: center; }
.sourcetest-claims { display: flex; flex-direction: column; gap: 6px; }
.sourcetest button { min-height: 44px; text-align: left; border-radius: 12px; border: 2px solid #E7E1D6; background: #FFFDF9; color: #1C1B1A; padding: 6px 10px; cursor: pointer; font-size: 14px; font-weight: 700; }
.sourcetest button[aria-pressed="true"] { border-color: #6D28D9; background: #EFE9FB; }
.sourcetest-key { margin: 0; padding: 0; list-style: none; font-size: 13px; display: flex; flex-direction: column; gap: 4px; }
.sourcetest-note { padding: 10px 12px; border-radius: 12px; font-weight: 700; color: #1C1B1A; background: #FBE6E3; }
.sourcetest-note.support { background: #E4F3EA; }
.sourcetest-note.belief { background: #FBF1D3; }
.sourcetest-small { font-size: 13px; }
`;

  // each kind of source is drawn as the thing it is
  const ART = {
    record: '<path d="M-22 -26h44a4 4 0 0 1 4 4v44a4 4 0 0 1-4 4h-44a4 4 0 0 1-4-4v-44a4 4 0 0 1 4-4z" fill="#FBF1D3" stroke="#C2410C" stroke-width="2.5"/><path d="M-26 -10h52M-26 8h52M6 -26v52" stroke="#C2410C" stroke-width="1.5"/><g fill="#C2410C"><circle cx="-16" cy="-18" r="3"/><circle cx="-6" cy="-18" r="3"/><circle cx="-16" cy="-1" r="3"/><path d="M12 -20l9 3l-9 3zM12 -3l9 3l-9 3zM12 14l9 3l-9 3z"/></g>',
    find: '<path d="M-12 -24h24l-4 8c16 8 18 30 4 42h-24c-14-12-12-34 4-42z" fill="#E4F3EA" stroke="#0F766E" stroke-width="2.5"/><path d="M-20 2l10-6l8 8l10-8l12 6" fill="none" stroke="#0F766E" stroke-width="2"/>',
    story: '<path d="M-20 -26h36q8 0 8 8v36q0 8 8 8h-40q-8 0-8-8v-36q0-8-4-8z" fill="#EFE9FB" stroke="#6D28D9" stroke-width="2.5"/><path d="M-10 -14h22M-10 -4h18M-10 6h22M-10 16h16" stroke="#6D28D9" stroke-width="2"/>',
  };

  function mount(root, c, api) {
    const t = (en, hi) => api.t({ en, hi });
    let claim = c.claims[0], desk = new Set();
    const verdict = () => judge(claim, c.sources.filter((s) => desk.has(s.id)));
    const letter = (x) => String.fromCharCode(65 + c.sources.indexOf(x));
    function svg(v) {
      // the beam tips further towards the claim the stronger the support
      const tilt = { none: 0, belief: 6, support: 13 }[v], dy = Math.sin(tilt * Math.PI / 180) * 110;
      const pan = (x, y, col) => `<path d="M${x} ${y}l-46 52M${x} ${y}l46 52" stroke="${col}" stroke-width="2" fill="none"/><path d="M${x - 52} ${y + 52}h104q-8 20-52 20t-52-20z" fill="#E7E1D6" stroke="${col}" stroke-width="2"/>`;
      const onDesk = c.sources.filter((s) => desk.has(s.id));
      const weights = onDesk.map((s, i) => `<g transform="translate(${250 - 34 + (i % 3) * 34} ${94 + dy - Math.floor(i / 3) * 30}) scale(.62)">${ART[s.type]}</g>`).join('');
      const shelf = c.sources.map((s, i) => {
        const n = c.sources.length, x = 360 / n * (i + 0.5), on = desk.has(s.id);
        return `<g data-key="source:${s.id}" role="button" tabindex="0" aria-pressed="${on}" aria-label="${esc(letter(s) + '. ' + api.t(s.text))}" style="cursor:pointer"><rect x="${x - 34}" y="196" width="68" height="86" rx="10" fill="${on ? '#EFE9FB' : '#FFFDF9'}" stroke="${on ? '#6D28D9' : '#E7E1D6'}" stroke-width="2.5"/><g transform="translate(${x} 232)" opacity="${on ? 0.35 : 1}">${ART[s.type]}</g><text x="${x}" y="276" text-anchor="middle" font-size="14" font-weight="800" fill="#1C1B1A">${letter(s)}</text></g>`;
      }).join('');
      return `<svg viewBox="0 0 360 290"><path d="M180 34v130M140 170h80" stroke="#1C1B1A" stroke-width="5" fill="none" stroke-linecap="round"/>
        <path d="M70 ${40 - dy}L290 ${40 + dy}" stroke="#1C1B1A" stroke-width="5" stroke-linecap="round"/><circle cx="180" cy="40" r="7" fill="#E8702A"/>
        ${pan(70, 40 - dy, '#1C1B1A')}${pan(290, 40 + dy, '#1C1B1A')}
        <g transform="translate(70 ${82 - dy})"><path d="M-26 -16h52v26h-52z" fill="#FBF1D3" stroke="#C2410C" stroke-width="2"/><text y="3" text-anchor="middle" font-size="12" font-weight="800" fill="#1C1B1A">${esc(t('claim', 'दावा'))}</text></g>
        <g transform="translate(40 0)">${weights}</g>${shelf}</svg>`;
    }
    function draw(focus) {
      const v = verdict();
      root.innerHTML = `<div class="sourcetest">
        <div class="sourcetest-claims">${c.claims.map((x) => `<button type="button" data-key="claim:${x.id}" aria-pressed="${x === claim}">${esc(api.t(x.text))}</button>`).join('')}</div>
        ${svg(v)}
        <p class="sourcetest-note ${v}" aria-live="polite">${esc(api.t(VERDICT[v]))}</p>
        <ul class="sourcetest-key">${c.sources.map((x) => `<li><b>${letter(x)}</b> ${esc(api.t(x.text))} <i>(${esc(api.t(TYPES[x.type]))})</i>${desk.has(x.id) ? `: ${esc(x.about.includes(claim.id) ? t('speaks about this claim', 'इस दावे पर कुछ कहता है') : t('says nothing about this claim', 'इस दावे पर कुछ नहीं कहता'))}` : ''}</li>`).join('')}</ul>
        <button type="button" data-key="reset">${esc(t('Start again', 'फिर से शुरू करो'))}</button>
        <p class="sourcetest-small">${esc(t('Rule: a story alone shows a belief. A record or a find can support that something happened.', 'नियम: अकेली कहानी सिर्फ़ मान्यता दिखाती है। हिसाब या खोज किसी बात के होने का साथ दे सकते हैं।'))}</p></div>`;
      if (focus) { const el = root.querySelector(`[data-key="${focus}"]`); if (el && el.focus) el.focus(); }
    }
    function onClick(ev) {
      const b = ev.target.closest('[data-key]');
      if (!b || !root.contains(b)) return;
      const k = b.getAttribute('data-key');
      if (!api.allowed(k)) { api.nudge(k); return; }
      if (k === 'reset') { claim = c.claims[0]; desk = new Set(); draw(k); return; }
      const [kind, id] = k.split(':');
      if (kind === 'claim') { claim = c.claims.find((x) => x.id === id); desk = new Set(); draw(k); api.emit('picked:' + id); return; }
      if (desk.has(id)) desk.delete(id); else desk.add(id);
      draw(k);
      api.record(`tested the claim ${claim.id} with evidence: ${verdict()}`);
      api.emit(`verdict:${claim.id}:${verdict()}`);
    }
    const onKey = (ev) => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.closest('g[data-key]')) { ev.preventDefault(); onClick(ev); } };
    root.addEventListener('click', onClick);
    root.addEventListener('keydown', onKey);
    draw();
    return { destroy() { root.removeEventListener('click', onClick); root.removeEventListener('keydown', onKey); root.innerHTML = ''; } };
  }

  const demo = {
    claims: [{ id: 'kept', text: t2('The temple kept accounts', 'मंदिर हिसाब रखता था'), kind: 'happened' }, { id: 'first', text: t2('A king wrote the first tablet', 'पहली पट्टिका राजा ने लिखी'), kind: 'happened' }],
    sources: [{ id: 'lists', text: t2('Lists of goods from temples', 'मंदिरों की सामान-सूचियाँ'), type: 'record', about: ['kept'] }, { id: 'epic', text: t2('A poem about King Enmerkar', 'राजा एनमरकर की कविता'), type: 'story', about: ['first'] }],
  };

  NCA_T.register({
    id: 'sourcetest', css, validate, keys, mount, demo,
    meta: {
      id: 'sourcetest', colour: '#6D28D9', tier: 'medium', name: t2('Test a claim', 'दावा परखो'),
      about: t2('Put evidence on the desk and see whether it supports a claim, shows only a belief, or says nothing.', 'सबूत मेज़ पर रखो और देखो वह दावे का साथ देता है, सिर्फ़ मान्यता दिखाता है, या कुछ नहीं कहता।'),
      subjects: 'history 6–12, political science, sociology',
      config: "{ claims: [{ id, text, kind: 'happened'|'believed' }] (2–4), sources: [{ id, text, type: 'record'|'find'|'story', about: [claim ids] }] (2–6) }",
      targets: ['claim:<id>', 'source:<id>', 'reset'], events: ['picked:<id>', 'verdict:<claim>:<support|belief|none>'],
      notes: 'A story alone shows a belief, not an event.',
    },
  });
})();
