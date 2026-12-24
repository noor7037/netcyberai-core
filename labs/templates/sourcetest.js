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
.sourcetest { display: flex; flex-direction: column; gap: 10px; padding: 12px; }
.sourcetest p { margin: 0; }
.sourcetest-h { font-weight: 800; font-size: 15px; }
.sourcetest-list { display: flex; flex-direction: column; gap: 8px; }
.sourcetest button { min-height: 52px; text-align: left; border-radius: 12px; border: 2px solid #E7E1D6; background: #FFFDF9; color: #1C1B1A; padding: 8px 12px; cursor: pointer; font-size: 15px; font-weight: 700; }
.sourcetest button small { display: block; font-weight: 500; font-size: 13px; margin-top: 2px; }
.sourcetest button[aria-pressed="true"] { border-color: #6D28D9; background: #EFE9FB; }
.sourcetest button[data-key="reset"] { text-align: center; min-height: 44px; }
.sourcetest-note { padding: 10px 12px; border-radius: 12px; font-weight: 700; color: #1C1B1A; background: #FBE6E3; }
.sourcetest-note.support { background: #E4F3EA; }
.sourcetest-note.belief { background: #FBF1D3; }
.sourcetest-small { font-size: 13px; }
`;

  function mount(root, c, api) {
    const t = (en, hi) => api.t({ en, hi });
    let claim = c.claims[0], desk = new Set();
    const btn = (key, on, html) => `<button type="button" data-key="${key}" aria-pressed="${on}">${html}</button>`;
    const verdict = () => judge(claim, c.sources.filter((s) => desk.has(s.id)));
    function draw(focus) {
      const v = verdict();
      root.innerHTML = `<div class="sourcetest"><p class="sourcetest-h">${esc(t('1. Choose a claim', '1. एक दावा चुनो'))}</p>
        <div class="sourcetest-list">${c.claims.map((x) => btn('claim:' + x.id, x === claim, esc(api.t(x.text)))).join('')}</div>
        <p class="sourcetest-h">${esc(t('2. Put evidence on the desk', '2. मेज़ पर सबूत रखो'))}</p>
        <div class="sourcetest-list">${c.sources.map((x) => btn('source:' + x.id, desk.has(x.id), `${esc(api.t(x.text))}<small>${esc(api.t(TYPES[x.type]))}${desk.has(x.id) ? ` · ${esc(x.about.includes(claim.id) ? t('speaks about this claim', 'इस दावे पर कुछ कहता है') : t('says nothing about this claim', 'इस दावे पर कुछ नहीं कहता'))}` : ''}</small>`)).join('')}</div>
        <p class="sourcetest-note ${v}" aria-live="polite">${esc(api.t(VERDICT[v]))}</p>
        <div class="sourcetest-list">${btn('reset', false, esc(t('Start again', 'फिर से शुरू करो')))}</div>
        <p class="sourcetest-small">${esc(t('Rule: a story alone shows a belief. A record or a find can support that something happened.', 'नियम: अकेली कहानी सिर्फ़ मान्यता दिखाती है। हिसाब या खोज किसी बात के होने का साथ दे सकते हैं।'))}</p></div>`;
      if (focus) { const el = root.querySelector(`[data-key="${focus}"]`); if (el) el.focus(); }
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
    root.addEventListener('click', onClick);
    draw();
    return { destroy() { root.removeEventListener('click', onClick); root.innerHTML = ''; } };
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
