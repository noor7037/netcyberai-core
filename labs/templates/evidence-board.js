// Template: Evidence board. A claim people often repeat, two or three explanations of it, and pieces of evidence that
// arrive one at a time. The child says which explanation each piece supports, or that it cannot decide between them.
// The bars count only pieces filed correctly, and the closing line is worked out from those counts. Config:
//   { claim: {en,hi}, note: {en,hi} (say where the evidence comes from, for example "made-up classroom data"),
//     explanations: [{ id, label: {en,hi} }] (2-3),
//     evidence: [{ id, text: {en,hi}, favours: <explanation id> | 'none', why: {en,hi} }] (3-8) }
// Targets: judge:<explanation id>, judge:none, reset. Events: judged:right, judged:wrong, done, reset.
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,23}$/;
  const PAL = [['#B42318', '#FBE6E3'], ['#0F766E', '#E4F3EA'], ['#6D28D9', '#EFE9FB']];
  const isT = (x) => !!x && typeof x === 'object' && typeof x.en === 'string' && !!x.en.trim() && typeof x.hi === 'string' && !!x.hi.trim();
  const W = {
    claim: { en: 'People say', hi: 'लोग कहते हैं' },
    piece: { en: 'Evidence', hi: 'सबूत' },
    ask: { en: 'What does this piece support?', hi: 'यह सबूत किस बात का साथ देता है?' },
    none: { en: 'Cannot decide', hi: 'तय नहीं होता' },
    no: { en: 'Read it again. What exactly does it show?', hi: 'दोबारा पढ़ो। यह ठीक-ठीक क्या दिखाता है?' },
    again: { en: 'Start again', hi: 'फिर से' },
    lead: { en: 'Most of this evidence supports: ', hi: 'इन सबूतों में से ज़्यादातर इसका साथ देते हैं: ' },
    tie: { en: 'The evidence is divided. More is needed.', hi: 'सबूत बँटे हुए हैं। और सबूत चाहिए।' },
    limit: { en: 'This is support, not proof for every single case.', hi: 'यह समर्थन है, हर एक मामले का पक्का प्रमाण नहीं।' },
  };

  NCA_T.register({
    id: 'evidence-board',
    meta: {
      colour: '#0F766E', tier: 'medium',
      name: { en: 'Evidence board', hi: 'सबूत बोर्ड' },
      about: { en: 'Test a claim: decide which explanation each piece of evidence supports and watch the count build.', hi: 'किसी दावे को परखो: हर सबूत किस व्याख्या का साथ देता है, तय करो और गिनती बनते देखो।' },
      subjects: 'sociology, social science and science 8–12, any claim tested against evidence',
      config: "{ claim, note, explanations: [{ id, label }] (2-3), evidence: [{ id, text, favours: id|'none', why }] (3-8) }",
      targets: ['judge:<id>', 'judge:none', 'reset'],
      events: ['judged:right', 'judged:wrong', 'done', 'reset'],
      notes: 'Bars and the closing line are computed from the pieces filed.',
    },
    css: `
.ev-wrap { display: flex; flex-direction: column; gap: 8px; padding: 8px; color: #1C1B1A; background: #FFFDF9; border-radius: 14px; }
.ev-wrap > * { flex: 0 0 auto; }
.ev-claim { border: 2px solid #E8702A; background: #FBF1D3; border-radius: 12px; padding: 8px 10px; font-weight: 700; }
.ev-note { font-size: .85em; color: #4B5563; }
.ev-bar { border: 2px solid; border-radius: 10px; padding: 6px 8px; }
.ev-cells { display: flex; gap: 4px; margin-top: 4px; }
.ev-cells i { flex: 1; height: 12px; border-radius: 4px; background: #E7E1D6; }
.ev-card { border: 2px solid #0369A1; background: #E3EEF9; border-radius: 12px; padding: 10px; line-height: 1.45; }
.ev-btn { min-height: 46px; border-radius: 12px; border: 2px solid; font: inherit; font-weight: 700; cursor: pointer; padding: 6px 10px; background: #FFFDF9; color: #1C1B1A; }
.ev-say { min-height: 1.4em; line-height: 1.4; }
.ev-on { animation: ev-in .5s ease-out 1; }
@keyframes ev-in { from { opacity: .2; transform: translateX(14px); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) { .ev-on { animation: none; } }
`,
    validate(c) {
      const e = [];
      if (!c || typeof c !== 'object') return ['config must be an object'];
      Object.keys(c).forEach((k) => { if (!['claim', 'note', 'explanations', 'evidence'].includes(k)) e.push('unknown key: ' + k); });
      if (!isT(c.claim)) e.push('claim: needs en and hi');
      if (!isT(c.note)) e.push('note: needs en and hi');
      if (!Array.isArray(c.explanations) || c.explanations.length < 2 || c.explanations.length > 3) return e.concat('explanations: 2 or 3');
      const ids = new Set();
      c.explanations.forEach((x, i) => {
        if (!x || !ID.test(x.id || '') || x.id === 'none' || ids.has(x.id)) e.push('explanation ' + (i + 1) + ': needs a unique id'); else ids.add(x.id);
        if (!x || !isT(x.label)) e.push('explanation ' + (i + 1) + ': label needs en and hi');
      });
      if (!Array.isArray(c.evidence) || c.evidence.length < 3 || c.evidence.length > 8) return e.concat('evidence: 3 to 8');
      const v = new Set();
      c.evidence.forEach((x, i) => {
        if (!x || !ID.test(x.id || '') || v.has(x.id)) e.push('evidence ' + (i + 1) + ': needs a unique id'); else v.add(x.id);
        if (!x || !isT(x.text) || !isT(x.why)) e.push('evidence ' + (i + 1) + ': text and why need en and hi');
        if (!x || (x.favours !== 'none' && !ids.has(x.favours))) e.push('evidence ' + (i + 1) + ': favours must be an explanation id or none');
      });
      return e;
    },
    keys(c) {
      const ids = ((c || {}).explanations || []).map((x) => x.id);
      return { targets: ['reset', 'judge:none', ...ids.map((i) => 'judge:' + i)], events: ['judged:right', 'judged:wrong', 'done', 'reset'] };
    },
    demo: {
      claim: { en: 'Plants grow tall only if they get fertiliser', hi: 'पौधे खाद मिलने पर ही लंबे होते हैं' },
      note: { en: 'Made-up classroom data.', hi: 'क्लास के लिए गढ़े हुए आँकड़े।' },
      explanations: [{ id: 'f', label: { en: 'Only fertiliser matters', hi: 'सिर्फ़ खाद मायने रखती है' } }, { id: 'm', label: { en: 'Many conditions matter', hi: 'कई हालात मायने रखते हैं' } }],
      evidence: [
        { id: 'a', text: { en: 'Fertilised plants in the dark stayed weak.', hi: 'अँधेरे में खाद वाले पौधे कमज़ोर रहे।' }, favours: 'm', why: { en: 'Light was needed too.', hi: 'रोशनी भी चाहिए थी।' } },
        { id: 'b', text: { en: 'A plant was bought on Monday.', hi: 'एक पौधा सोमवार को ख़रीदा गया।' }, favours: 'none', why: { en: 'The day says nothing about growth.', hi: 'दिन से बढ़त का कुछ पता नहीं चलता।' } },
        { id: 'c', text: { en: 'Unfertilised plants in rich soil grew tall.', hi: 'अच्छी मिट्टी में बिना खाद के पौधे लंबे हुए।' }, favours: 'm', why: { en: 'They grew without fertiliser.', hi: 'वे बिना खाद के बढ़े।' } },
      ],
    },
    mount(root, c, api) {
      let at = 0, said = null;
      const T = (o) => esc(api.t(o));
      function count(id) { return c.evidence.slice(0, at).filter((x) => x.favours === id).length; }
      function render() {
        const cur = c.evidence[at];
        const bars = c.explanations.map((x, i) => {
          const n = count(x.id);
          return '<div class="ev-bar" style="border-color:' + PAL[i][0] + ';background:' + PAL[i][1] + '"><b>' + T(x.label) + '</b> · ' + n
            + '<div class="ev-cells">' + c.evidence.map((_, k) => '<i' + (k < n ? ' style="background:' + PAL[i][0] + '"' : '') + '></i>').join('') + '</div></div>';
        }).join('');
        let body;
        if (cur) {
          body = '<div class="ev-card ev-on"><b>' + T(W.piece) + ' ' + (at + 1) + '/' + c.evidence.length + '</b><br>' + T(cur.text) + '</div><div>' + T(W.ask) + '</div>'
            + c.explanations.map((x, i) => '<button type="button" class="ev-btn" style="border-color:' + PAL[i][0] + '" data-key="judge:' + x.id + '">' + T(x.label) + '</button>').join('')
            + '<button type="button" class="ev-btn" style="border-color:#4B5563" data-key="judge:none">' + T(W.none) + '</button>';
        } else {
          const tally = c.explanations.map((x) => [count(x.id), x]).sort((a, b) => b[0] - a[0]);
          body = '<div class="ev-card ev-on">' + (tally[0][0] > tally[1][0] ? T(W.lead) + '<b>' + T(tally[0][1].label) + '</b>. ' : T(W.tie) + ' ') + T(W.limit) + '</div>';
        }
        root.innerHTML = '<div class="ev-wrap"><div class="ev-claim">' + T(W.claim) + ': “' + T(c.claim) + '”</div><div class="ev-note">' + T(c.note) + '</div>' + bars + body
          + '<div class="ev-say" aria-live="polite">' + (said ? T(said) : '') + '</div><button type="button" class="ev-btn" style="border-color:#E7E1D6" data-key="reset">' + T(W.again) + '</button></div>';
      }
      function onClick(ev) {
        const b = ev.target.closest('[data-key]');
        if (!b) return;
        const k = b.dataset.key;
        if (!api.allowed(k)) { api.nudge(k); return; }
        if (k === 'reset') { at = 0; said = null; render(); api.emit('reset'); return; }
        const cur = c.evidence[at];
        if (!cur) return;
        if (k.slice(6) === cur.favours) {
          at++; said = cur.why; render(); api.emit('judged:right');
          api.record(api.t({ en: 'Judged one piece of evidence', hi: 'एक सबूत परखा' }));
          if (at === c.evidence.length) { api.celebrate(); api.emit('done'); }
        } else { said = W.no; render(); api.emit('judged:wrong'); }
      }
      root.addEventListener('click', onClick);
      render();
      return { destroy() { root.removeEventListener('click', onClick); } };
    },
  });
})();
