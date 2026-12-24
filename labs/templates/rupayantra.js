// Template: Rupa-yantra, a Sanskrit form workbench. The child turns one control at a time and the grammar rule works out
// what the word becomes.
//   krt    : a root, with or without its prefix, and a suffix. With a prefix "having done" takes lyap, without it ktva.
//   tin    : a verb, a doer and a mood (lat or vidhiling). The ending follows the doer and the root's pada.
//   sup    : an a-stem noun, a case and a number.
//   samasa : a compound and three ways of opening it; only one fits the line it comes from.
// Config: { mode: 'krt', roots: [ids] } | { mode: 'tin', verbs: [ids] } | { mode: 'sup', stems: [ids] } |
//         { mode: 'samasa', words: [ids] }
(function () {
  const { esc } = window.NCA_LIB;
  const T = (en, hi) => ({ en, hi });

  // forms: without prefix (ktva, kta, tavya) and with it (lyap, kta, tavya)
  const KRT = {
    ghra: { r: 'घ्रा', p: 'आ', m: T('smell', 'सूँघना'), off: ['घ्रात्वा', 'घ्रातम्', 'घ्रातव्यम्'], on: ['आघ्राय', 'आघ्रातम्', 'आघ्रातव्यम्'] },
    ruh: { r: 'रुह् + णिच्', p: 'आ', m: T('make someone climb, seat', 'चढ़ाना, बिठाना'), off: ['रोपयित्वा', 'रोपितम्', 'रोपयितव्यम्'], on: ['आरोप्य', 'आरोपितम्', 'आरोपयितव्यम्'] },
    jna: { r: 'ज्ञा', p: 'अभि + वि', m: T('know', 'जानना'), off: ['ज्ञात्वा', 'ज्ञातम्', 'ज्ञातव्यम्'], on: ['अभिविज्ञाय', 'अभिविज्ञातम्', 'अभिविज्ञातव्यम्'] },
    grah: { r: 'ग्रह्', p: 'परि', m: T('hold', 'पकड़ना'), off: ['गृहीत्वा', 'गृहीतम्', 'ग्रहीतव्यम्'], on: ['परिगृह्य', 'परिगृहीतम्', 'परिग्रहीतव्यम्'] },
    ci: { r: 'चि', p: 'वि + निस्', m: T('gather; with वि + निस्, decide', 'चुनना; वि + निस् के साथ, तय करना'), off: ['चित्वा', 'चितम्', 'चेतव्यम्'], on: ['विनिश्चित्य', 'विनिश्चितम्', 'विनिश्चेतव्यम्'] },
    pat: { r: 'पत्', p: 'नि', m: T('fall', 'गिरना'), off: ['पतित्वा', 'पतितम्', 'पतितव्यम्'], on: ['निपत्य', 'निपतितम्', 'निपतितव्यम्'] },
    da: { r: 'दा', p: 'प्र', m: T('give', 'देना'), off: ['दत्त्वा', 'दत्तम्', 'दातव्यम्'], on: ['प्रदाय', 'प्रदत्तम्', 'प्रदातव्यम्'] },
    smr: { r: 'स्मृ', p: 'वि', m: T('remember; with वि, forget', 'याद करना; वि के साथ, भूलना'), off: ['स्मृत्वा', 'स्मृतम्', 'स्मर्तव्यम्'], on: ['विस्मृत्य', 'विस्मृतम्', 'विस्मर्तव्यम्'] },
  };
  const SUF = ['ger', 'kta', 'tavya'];
  const SUFNAME = { ger: T('having done: क्त्वा / ल्यप्', 'करके: क्त्वा / ल्यप्'), kta: T('done: क्त', 'हो चुका: क्त'), tavya: T('should be done: तव्यत्', 'करना चाहिए: तव्यत्') };

  // present stems that end in the inherent a; pada: p parasmaipada, a atmanepada
  const TIN = {
    chint: { s: 'चिन्तय', r: 'चिन्त्', pada: 'p', m: T('think', 'सोचना') },
    ish: { s: 'इच्छ', r: 'इष्', pada: 'p', m: T('wish', 'चाहना') },
    dhav: { s: 'परिधाव', r: 'परि + धाव्', pada: 'p', m: T('run about', 'इधर-उधर दौड़ना') },
    budh: { s: 'अवबुध्य', r: 'अव + बुध्', pada: 'a', m: T('wake, understand', 'जागना, समझना') },
    rabh: { s: 'आरभ', r: 'आ + रभ्', pada: 'a', m: T('begin', 'शुरू करना') },
    mantr: { s: 'मन्त्रय', r: 'मन्त्र्', pada: 'a', m: T('take counsel', 'सलाह करना') },
    lamb: { s: 'विलम्ब', r: 'वि + लम्ब्', pada: 'a', m: T('delay', 'देर करना') },
  };
  const DOER = { sah: 'सः', te: 'ते', tvam: 'त्वम्', yuyam: 'यूयम्', aham: 'अहम्', vayam: 'वयम्' };
  const DN = { sah: T('he: third person, singular', 'वह: प्रथम पुरुष, एकवचन'), te: T('they: third person, plural', 'वे: प्रथम पुरुष, बहुवचन'), tvam: T('you: second person, singular', 'तुम: मध्यम पुरुष, एकवचन'), yuyam: T('you all: second person, plural', 'तुम सब: मध्यम पुरुष, बहुवचन'), aham: T('I: first person, singular', 'मैं: उत्तम पुरुष, एकवचन'), vayam: T('we: first person, plural', 'हम: उत्तम पुरुष, बहुवचन') };
  const MOOD = { lat: T('लट्: does', 'लट्: करता है'), vidhi: T('विधिलिङ्: should', 'विधिलिङ्: करना चाहिए') };
  function tin(v, d, mood) {
    const s = v.s; const long = s + 'ा';
    const table = mood === 'lat'
      ? (v.pada === 'p' ? { sah: s + 'ति', te: s + 'न्ति', tvam: s + 'सि', yuyam: s + 'थ', aham: long + 'मि', vayam: long + 'मः' }
        : { sah: s + 'ते', te: s + 'न्ते', tvam: s + 'से', yuyam: s + 'ध्वे', aham: s + 'े', vayam: long + 'महे' })
      : (v.pada === 'p' ? { sah: s + 'ेत्', te: s + 'ेयुः', tvam: s + 'ेः', yuyam: s + 'ेत', aham: s + 'ेयम्', vayam: s + 'ेम' }
        : { sah: s + 'ेत', te: s + 'ेरन्', tvam: s + 'ेथाः', yuyam: s + 'ेध्वम्', aham: s + 'ेय', vayam: s + 'ेमहि' });
    return table[d];
  }

  const SUP = {
    mukhya: { s: 'मुख्य', m: T('leading one', 'मुख्य') },
    madhyama: { s: 'मध्यम', m: T('middle one', 'बीच वाला') },
    jaghanya: { s: 'जघन्य', m: T('lowest one', 'सबसे छोटे दर्जे वाला') },
    bhritya: { s: 'भृत्य', m: T('servant', 'सेवक') },
    pandita: { s: 'पण्डित', m: T('learned one', 'पढ़ा-लिखा') },
  };
  const CASE = {
    1: ['प्रथमा', T('the doer: who', 'कर्ता: कौन'), ['ः', 'ौ', 'ाः']],
    2: ['द्वितीया', T('the object: whom or what', 'कर्म: किसको'), ['म्', 'ौ', 'ान्']],
    3: ['तृतीया', T('by or with', 'करण: किससे, किसके साथ'), ['ेन', 'ाभ्याम्', 'ैः']],
    4: ['चतुर्थी', T('to or for', 'सम्प्रदान: किसके लिए'), ['ाय', 'ाभ्याम्', 'ेभ्यः']],
    5: ['पञ्चमी', T('from', 'अपादान: किससे (अलग)'), ['ात्', 'ाभ्याम्', 'ेभ्यः']],
    6: ['षष्ठी', T('of', 'संबंध: किसका'), ['स्य', 'योः', 'ानाम्']],
    7: ['सप्तमी', T('in, on or among', 'अधिकरण: किसमें, किन पर'), ['े', 'योः', 'ेषु']],
  };
  const NUM = { 1: T('एकवचन: one', 'एकवचन: एक'), 2: T('द्विवचन: two', 'द्विवचन: दो'), 3: T('बहुवचन: many', 'बहुवचन: बहुत') };

  // the first reading of each compound is the right one
  const SAM = {
    jitendriya: { w: 'जितेन्द्रियाः', parts: 'जित + इन्द्रिय', line: T('Said of ministers.', 'मंत्रियों के लिए कहा गया।'), read: [
      ['बहुव्रीहि', 'जितानि इन्द्रियाणि यैः ते', T('people who have mastered their senses', 'वे लोग जिन्होंने इंद्रियाँ जीत ली हैं')],
      ['कर्मधारय', 'जितानि च तानि इन्द्रियाणि', T('conquered senses, but the line needs people', 'जीती हुई इंद्रियाँ, पर पंक्ति को लोग चाहिए')],
      ['षष्ठी तत्पुरुष', 'जितानाम् इन्द्रियाणि', T('senses belonging to the conquered', 'हारे हुओं की इंद्रियाँ')]] },
    atmasama: { w: 'आत्मसमाः', parts: 'आत्मन् + सम', line: T('Said of ministers.', 'मंत्रियों के लिए कहा गया।'), read: [
      ['तृतीया तत्पुरुष', 'आत्मना समाः', T('equal to oneself', 'अपने बराबर')],
      ['द्वन्द्व', 'आत्मा च समः च', T('a self and an equal, two separate things', 'आत्मा और बराबर, दो अलग चीज़ें')],
      ['बहुव्रीहि', 'समः आत्मा येषां ते', T('people of a balanced mind', 'संतुलित मन वाले लोग')]] },
    chiravasana: { w: 'चीरवसनम्', parts: 'चीर + वसन', line: T('Said of Bharata.', 'भरत के लिए कहा गया।'), read: [
      ['बहुव्रीहि', 'चीरं वसनं यस्य सः, तम्', T('the man whose dress is bark cloth', 'वह जिसका वस्त्र छाल का है')],
      ['कर्मधारय', 'चीरं च तत् वसनम्', T('a bark garment, but Rama sees a man', 'छाल का कपड़ा, पर राम एक इंसान को देखते हैं')],
      ['द्वन्द्व', 'चीरं च वसनं च', T('bark and a garment', 'छाल और कपड़ा')]] },
    shastrakovida: { w: 'शास्त्रकोविदैः', parts: 'शास्त्र + कोविद', line: T('Said of amatyas.', 'अमात्यों के लिए कहा गया।'), read: [
      ['षष्ठी तत्पुरुष', 'शास्त्रस्य कोविदैः', T('by experts of the shastra', 'शास्त्र के जानकारों से')],
      ['द्वन्द्व', 'शास्त्रैः च कोविदैः च', T('by shastras and by experts', 'शास्त्रों से और जानकारों से')],
      ['कर्मधारय', 'शास्त्राणि च ते कोविदाः', T('experts who are themselves shastras', 'ऐसे जानकार जो ख़ुद शास्त्र हों')]] },
    bhaktavetana: { w: 'भक्तवेतनयोः', parts: 'भक्त + वेतन', line: T('Their due time was crossed.', 'इनका तय समय निकल गया।'), read: [
      ['द्वन्द्व', 'भक्तस्य च वेतनस्य च', T('of both ration and salary', 'राशन और वेतन, दोनों का')],
      ['षष्ठी तत्पुरुष', 'भक्तस्य वेतनयोः', T('of two salaries of the ration', 'राशन के दो वेतनों का')],
      ['बहुव्रीहि', 'भक्तं वेतनं ययोः तयोः', T('of two people whose salary is ration', 'उन दो का जिनका वेतन राशन है')]] },
  };

  const LIB = { krt: ['roots', KRT], tin: ['verbs', TIN], sup: ['stems', SUP], samasa: ['words', SAM] };
  function validate(c) {
    if (!c || typeof c !== 'object' || !LIB[c.mode]) return ['mode must be krt, tin, sup or samasa'];
    const [k, lib] = LIB[c.mode]; const e = [];
    Object.keys(c).forEach((x) => { if (x !== 'mode' && x !== k) e.push('unknown key: ' + x); });
    if (!Array.isArray(c[k]) || !c[k].length || c[k].length > 8) e.push(k + ': 1 to 8 ids');
    else c[k].forEach((id) => { if (!Object.prototype.hasOwnProperty.call(lib, id)) e.push(`${k}: "${id}" is not in the library (${Object.keys(lib).join(', ')})`); });
    return e;
  }
  function keys(c) {
    if (!c || !LIB[c.mode] || !Array.isArray(c[LIB[c.mode][0]])) return { targets: [], events: [] };
    const ids = c[LIB[c.mode][0]]; const t = ids.map((x) => 'word:' + x).concat('word:*'); const ev = [];
    const add = (g, list) => list.forEach((x) => t.push(g + ':' + x));
    if (c.mode === 'krt') { add('pre', ['on', 'off', '*']); add('suf', SUF.concat('*')); ids.forEach((i) => ['on', 'off'].forEach((p) => SUF.forEach((s) => ev.push(`made:${i}-${p}-${s}`)))); }
    if (c.mode === 'tin') { add('doer', Object.keys(DOER).concat('*')); add('mood', ['lat', 'vidhi', '*']); ids.forEach((i) => Object.keys(DOER).forEach((d) => ['lat', 'vidhi'].forEach((m) => ev.push(`made:${i}-${d}-${m}`)))); }
    if (c.mode === 'sup') { add('case', Object.keys(CASE).concat('*')); add('num', ['1', '2', '3', '*']); ids.forEach((i) => Object.keys(CASE).forEach((k) => ['1', '2', '3'].forEach((n) => ev.push(`made:${i}-${k}-${n}`)))); }
    if (c.mode === 'samasa') { add('read', ['0', '1', '2', '*']); ids.forEach((i) => ev.push('right:' + i, 'picked:' + i, 'opened:' + i)); ev.push('miss', 'done'); }
    return { targets: t, events: ev };
  }

  const css = `
.rpy { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.rpy > * { flex: 0 0 auto; }
.rpy-h { margin: 0; font-size: 14px; font-weight: 800; }
.rpy-row { display: flex; flex-wrap: wrap; gap: 8px; }
.rpy button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 6px 12px; font: inherit; font-weight: 800; cursor: pointer; }
.rpy button[aria-pressed="true"] { background: #E4F3EA; border-color: #0F766E; color: #1C1B1A; }
.rpy-out { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 14px 10px; color: #1C1B1A; text-align: center; }
.rpy-built { font-size: 16px; font-weight: 700; }
.rpy-form { font-size: 30px; font-weight: 800; margin: 6px 0; overflow-wrap: anywhere; animation: rpy-in .3s ease-out; }
.rpy-rule { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
@keyframes rpy-in { from { transform: scale(.7); opacity: .2; } }
@media (prefers-reduced-motion: reduce) { .rpy-form { animation: none; } }`;

  NCA_T.register({
    id: 'rupayantra',
    meta: {
      colour: '#6D28D9',
      tier: 'mid',
      name: { en: 'Sanskrit form workbench', hi: 'रूप-यन्त्र' },
      about: { en: 'Change one thing: the prefix, the suffix, the doer, the case or the way a compound is opened. The grammar rule works out the result.', hi: 'एक चीज़ बदलो: उपसर्ग, प्रत्यय, कर्ता, विभक्ति या समास खोलने का तरीक़ा। नतीजा व्याकरण के नियम से निकलता है।' },
      subjects: 'sanskrit 8-12 (krit suffixes, verb forms, a-stem cases, samasa)',
      config: "{ mode: 'krt', roots: ['ghra'] } | { mode: 'tin', verbs: ['budh'] } | { mode: 'sup', stems: ['madhyama'] } | { mode: 'samasa', words: ['jitendriya'] }",
      targets: ['word:<id>', 'pre:on', 'suf:<id>', 'doer:<id>', 'mood:<id>', 'case:<n>', 'num:<n>', 'read:<n>'],
      events: ['made:<…>', 'opened:<id>', 'right:<id>', 'miss', 'done'],
      notes: 'Every form is computed or held in the template; a lab only chooses which words appear.',
    },
    css,
    validate,
    keys,
    tin: (id, d, m) => tin(TIN[id], d, m),
    demo: { mode: 'krt', roots: ['ghra', 'jna', 'da'] },
    mount(root, config, api) {
      const t = (x) => api.t(x);
      const [k, lib] = LIB[config.mode];
      const ids = config[k];
      const st = { word: ids[0], pre: 'off', suf: 'ger', doer: 'sah', mood: 'lat', case: '1', num: '1', read: null };
      const solved = new Set();
      const btn = (key, label, on) => `<button type="button" data-key="${esc(key)}" aria-pressed="${!!on}">${esc(label)}</button>`;
      const row = (title, html) => `<p class="rpy-h">${esc(t(title))}</p><div class="rpy-row">${html}</div>`;
      // the order of a compound's three readings on screen is fixed per word, so the right one is not always first
      const order = (id) => { const s = Object.keys(SAM).indexOf(id) % 3; return [0, 1, 2].map((i) => (i + s + 1) % 3); };
      function draw() {
        const w = lib[st.word];
        let h = '<div class="rpy">';
        h += row(T('Word', 'शब्द'), ids.map((i) => btn('word:' + i, config.mode === 'krt' || config.mode === 'tin' ? lib[i].r : config.mode === 'sup' ? lib[i].s : lib[i].w, i === st.word)).join(''));
        let out = ''; let rule;
        if (config.mode === 'krt') {
          h += row(T('Prefix', 'उपसर्ग'), btn('pre:off', t(T('no prefix', 'बिना उपसर्ग')), st.pre === 'off') + btn('pre:on', w.p, st.pre === 'on'));
          h += row(T('Suffix', 'प्रत्यय'), SUF.map((s) => btn('suf:' + s, t(SUFNAME[s]), s === st.suf)).join(''));
          const sname = st.suf === 'ger' ? (st.pre === 'on' ? 'ल्यप्' : 'क्त्वा') : st.suf === 'kta' ? 'क्त' : 'तव्यत्';
          out = `<div class="rpy-built">${esc((st.pre === 'on' ? w.p + ' + ' : '') + '√' + w.r + ' + ' + sname)}</div><div class="rpy-form">${esc(w[st.pre][SUF.indexOf(st.suf)])}</div><div>${esc(t(w.m))}</div>`;
          rule = st.suf === 'ger' ? (st.pre === 'on' ? T('There is a prefix, so “having done” takes ल्यप् (ends in -य or -त्य).', 'उपसर्ग है, इसलिए “करके” के लिए ल्यप् (अंत में -य या -त्य)।') : T('There is no prefix, so “having done” takes क्त्वा (ends in -त्वा).', 'उपसर्ग नहीं है, इसलिए “करके” के लिए क्त्वा (अंत में -त्वा)।'))
            : st.suf === 'kta' ? T('क्त says the act has happened. A prefix does not change this suffix.', 'क्त बताता है कि काम हो चुका। उपसर्ग से यह प्रत्यय नहीं बदलता।') : T('तव्यत् says the act should be done. A prefix does not change this suffix.', 'तव्यत् बताता है कि काम करना चाहिए। उपसर्ग से यह प्रत्यय नहीं बदलता।');
        } else if (config.mode === 'tin') {
          h += row(T('Doer', 'कर्ता'), Object.keys(DOER).map((d) => btn('doer:' + d, DOER[d], d === st.doer)).join(''));
          h += row(T('Mood', 'लकार'), Object.keys(MOOD).map((m) => btn('mood:' + m, t(MOOD[m]), m === st.mood)).join(''));
          out = `<div class="rpy-built">${esc(DOER[st.doer] + ' · √' + w.r)}</div><div class="rpy-form">${esc(tin(w, st.doer, st.mood))}</div><div>${esc(t(w.m))}</div>`;
          rule = T(`${w.r} is ${w.pada === 'p' ? 'परस्मैपद' : 'आत्मनेपद'}. The ending follows the doer, ${t(DN[st.doer])}.`, `${w.r} ${w.pada === 'p' ? 'परस्मैपद' : 'आत्मनेपद'} धातु है। अंत कर्ता से तय होता है, ${t(DN[st.doer])}।`);
        } else if (config.mode === 'sup') {
          h += row(T('Case', 'विभक्ति'), Object.keys(CASE).map((c) => btn('case:' + c, CASE[c][0], c === st.case)).join(''));
          h += row(T('Number', 'वचन'), ['1', '2', '3'].map((n) => btn('num:' + n, t(NUM[n]), n === st.num)).join(''));
          const c = CASE[st.case];
          out = `<div class="rpy-built">${esc(w.s + ' · ' + c[0])}</div><div class="rpy-form">${esc(w.s + c[2][st.num - 1])}</div><div>${esc(t(w.m))}</div>`;
          rule = T(`${c[0]} marks ${c[1].en}.`, `${c[0]}: ${c[1].hi}।`);
        } else {
          const o = order(st.word);
          h += row(T('Open it as', 'इस तरह खोलो'), o.map((ri, i) => btn('read:' + i, w.read[ri][0], st.read === i)).join(''));
          const r = st.read == null ? null : w.read[o[st.read]];
          out = `<div class="rpy-built">${esc(w.parts)}</div><div class="rpy-form">${esc(r ? r[1] : w.w)}</div><div>${esc(r ? t(r[2]) : t(w.line))}</div>`;
          rule = !r ? T('Choose a way to open the compound. Then check the meaning against the line.', 'समास खोलने का एक तरीक़ा चुनो। फिर अर्थ को पंक्ति से मिलाकर देखो।')
            : o[st.read] === 0 ? T(`This fits. ${w.line.en}`, `यह ठीक बैठता है। ${w.line.hi}`) : T(`This reading does not fit. ${w.line.en} Try another.`, `यह अर्थ नहीं बैठता। ${w.line.hi} दूसरा तरीक़ा देखो।`);
        }
        root.innerHTML = h + `<div class="rpy-out">${out}</div><p class="rpy-rule" aria-live="polite">${esc(t(rule))}</p></div>`;
      }
      function click(e) {
        const el = e.target.closest('[data-key]');
        if (!el || !root.contains(el)) return;
        const key = el.getAttribute('data-key');
        if (!api.allowed(key)) { api.nudge(key); return; }
        const [g, v] = key.split(':');
        if (g === 'read') {
          st.read = +v; draw(); api.emit('picked:' + st.word);
          if (order(st.word)[st.read] === 0) {
            solved.add(st.word); api.emit('right:' + st.word);
            api.record(T('Opened ' + lib[st.word].w, lib[st.word].w + ' का विग्रह किया'));
            if (solved.size === ids.length) { api.emit('done'); api.celebrate(); }
          } else api.emit('miss');
          return;
        }
        st[g] = v; if (g === 'word') st.read = null;
        draw();
        if (config.mode === 'samasa' && g === 'word') api.emit('opened:' + st.word);
        if (config.mode === 'krt') api.emit(`made:${st.word}-${st.pre}-${st.suf}`);
        if (config.mode === 'tin') api.emit(`made:${st.word}-${st.doer}-${st.mood}`);
        if (config.mode === 'sup') api.emit(`made:${st.word}-${st.case}-${st.num}`);
      }
      root.addEventListener('click', click);
      draw();
      return { destroy() { root.removeEventListener('click', click); } };
    },
  });
})();
