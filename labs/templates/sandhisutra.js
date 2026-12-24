// Template: Sandhi rule bench. Two Sanskrit words meet; the child names the rule that acts where they touch, and only
// then do they join. The joined form and the rule are computed here from the last sound of the first word and the
// first sound of the second (vowel, visarga and consonant sandhi), never typed in the config.
// Config: { items: [ { a: 'हि', b: 'अर्थकृच्छ्रेषु' } ] }   (1 to 6 pairs)
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });
  const CONS = 'कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसह';
  const VOW = 'अआइईउऊऋएऐओऔ';
  const SIGN = { अ: '', आ: 'ा', इ: 'ि', ई: 'ी', उ: 'ु', ऊ: 'ू', ऋ: 'ृ', ए: 'े', ऐ: 'ै', ओ: 'ो', औ: 'ौ' };
  const FROM = Object.fromEntries(Object.entries(SIGN).filter((x) => x[1]).map(([v, s]) => [s, v]));
  const VOICED = 'गघदधबभयरवनम';

  const RULES = {
    dirgha: { n: T('savarna-dirgha', 'सवर्ण-दीर्घ'), w: T('two like vowels become one long vowel', 'एक जैसे दो स्वर मिलकर एक दीर्घ स्वर') },
    guna: { n: T('guna', 'गुण'), w: T('अ or आ + इ or उ gives ए or ओ', 'अ या आ + इ या उ से ए या ओ') },
    vriddhi: { n: T('vriddhi', 'वृद्धि'), w: T('अ or आ + ए or ओ gives ऐ or औ', 'अ या आ + ए या ओ से ऐ या औ') },
    yan: { n: T('yan', 'यण्'), w: T('इ or उ before a different vowel becomes य् or व्', 'अलग स्वर से पहले इ या उ बनता है य् या व्') },
    purvarupa: { n: T('purvarupa', 'पूर्वरूप'), w: T('ए or ओ + अ: अ merges and we write ऽ', 'ए या ओ + अ: अ मिल जाता है, ऽ लिखते हैं') },
    visargaS: { n: T('visarga to स्', 'विसर्ग → स्'), w: T('ः before त् or थ् becomes स्', 'त् या थ् से पहले ः बनता है स्') },
    visargaSh: { n: T('visarga to श्', 'विसर्ग → श्'), w: T('ः before च् or छ् becomes श्', 'च् या छ् से पहले ः बनता है श्') },
    utva: { n: T('visarga to ओ', 'विसर्ग → ओ'), w: T('अः before अ or a voiced consonant becomes ओ', 'अ या घोष व्यंजन से पहले अः बनता है ओ') },
    rutva: { n: T('visarga to र्', 'विसर्ग → र्'), w: T('ः after इ, उ or ऐ, before a vowel or voiced sound, becomes र्', 'इ, उ, ऐ के बाद, स्वर या घोष से पहले, ः बनता है र्') },
    jashtva: { n: T('jashtva', 'जश्त्व'), w: T('त् before a vowel or a voiced consonant becomes द्', 'स्वर या घोष व्यंजन से पहले त् बनता है द्') },
    scutva: { n: T('shchutva', 'श्चुत्व'), w: T('त् before च् becomes च्', 'च् से पहले त् बनता है च्') },
    anunasika: { n: T('anunasika', 'अनुनासिक'), w: T('त् before न् or म् becomes न्', 'न् या म् से पहले त् बनता है न्') },
    nsha: { n: T('shchutva + chatva', 'श्चुत्व + छत्व'), w: T('न् + श् gives ञ् + छ्', 'न् + श् से ञ् + छ्') },
    parasavarna: { n: T('parasavarna', 'परसवर्ण'), w: T('म् before च् becomes ञ्', 'च् से पहले म् बनता है ञ्') },
  };
  const ORDER = Object.keys(RULES);

  function join(a, b) {
    const f = b[0];
    const bv = VOW.includes(f) ? f : null;
    const tail = b.slice(1);
    const end = a.slice(-1);
    const end2 = a.slice(-2);
    const out = (word, rule) => ({ word, rule });
    // attach a following vowel to a consonant that has just been written
    const withV = (cons) => cons + (bv ? SIGN[bv] + tail : '');
    if (end === 'ः') {
      const s = a.slice(0, -1);
      const last = s.slice(-1);
      const prev = FROM[last] || (VOW.includes(last) ? last : (CONS.includes(last) ? 'अ' : null));
      if (f === 'च' || f === 'छ') return out(s + 'श्' + b, 'visargaSh');
      if (f === 'त' || f === 'थ') return out(s + 'स्' + b, 'visargaS');
      if (prev === 'अ') {
        if (f === 'अ') return out(s + 'ोऽ' + tail, 'utva');
        if (VOICED.includes(f)) return out(s + 'ो ' + b, 'utva');
        return null;
      }
      if (prev && prev !== 'आ') {
        if (bv) return out(s + withV('र'), 'rutva');
        if (VOICED.includes(f)) return out(s + 'र्' + b, 'rutva');
      }
      return null;
    }
    if (end2 === 'त्') {
      const s = a.slice(0, -2);
      if (f === 'च' || f === 'छ') return out(s + 'च्' + b, 'scutva');
      if (f === 'न' || f === 'म') return out(s + 'न्' + b, 'anunasika');
      if (bv) return out(s + withV('द'), 'jashtva');
      if ('गघदधबभ'.includes(f)) return out(s + 'द्' + b, 'jashtva');
      return null;
    }
    if (end2 === 'न्') return f === 'श' ? out(a.slice(0, -2) + 'ञ्छ' + tail, 'nsha') : null;
    if (end2 === 'म्') return f === 'च' || f === 'छ' ? out(a.slice(0, -2) + 'ञ्' + b, 'parasavarna') : null;
    if (!bv) return null;
    let v1; let stem;
    if (FROM[end]) { v1 = FROM[end]; stem = a.slice(0, -1); }
    else if (CONS.includes(end)) { v1 = 'अ'; stem = a; }
    else return null;
    if ((v1 === 'ए' || v1 === 'ओ') && bv === 'अ') return out(a + 'ऽ' + tail, 'purvarupa');
    const base = (x) => (x === 'आ' ? 'अ' : x === 'ई' ? 'इ' : x === 'ऊ' ? 'उ' : x);
    if (['अ', 'इ', 'उ'].includes(base(v1)) && base(v1) === base(bv)) return out(stem + SIGN[{ अ: 'आ', इ: 'ई', उ: 'ऊ' }[base(v1)]] + tail, 'dirgha');
    if (base(v1) === 'अ') {
      if (base(bv) === 'इ') return out(stem + 'े' + tail, 'guna');
      if (base(bv) === 'उ') return out(stem + 'ो' + tail, 'guna');
      if (bv === 'ए' || bv === 'ऐ') return out(stem + 'ै' + tail, 'vriddhi');
      if (bv === 'ओ' || bv === 'औ') return out(stem + 'ौ' + tail, 'vriddhi');
      return null;
    }
    if (base(v1) === 'इ') return out(stem + '्य' + SIGN[bv] + tail, 'yan');
    if (base(v1) === 'उ') return out(stem + '्व' + SIGN[bv] + tail, 'yan');
    return null;
  }

  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = [];
    Object.keys(c).forEach((k) => { if (k !== 'items') e.push('unknown key: ' + k); });
    if (!Array.isArray(c.items) || !c.items.length || c.items.length > 6) { e.push('items: 1 to 6 pairs'); return e; }
    c.items.forEach((it, i) => {
      if (!it || typeof it.a !== 'string' || typeof it.b !== 'string' || !it.a || !it.b) e.push(`item ${i + 1}: needs a and b`);
      else if (!join(it.a, it.b)) e.push(`item ${i + 1}: ${it.a} + ${it.b} is not covered by this template's rules`);
    });
    return e;
  }
  // The right rule and three others, in the fixed order of the rule list.
  function choices(rule, n) {
    const set = new Set([rule]);
    const step = [3, 5, 9, 11, 13, 1][n % 6]; // each shares no factor with the 14 rules, so the walk cannot circle
    for (let k = 1; set.size < 4; k++) set.add(ORDER[(ORDER.indexOf(rule) + k * step) % ORDER.length]);
    return ORDER.filter((r) => set.has(r));
  }
  function keys(c) {
    const items = (c && Array.isArray(c.items) ? c.items : []);
    const rules = [...new Set(items.flatMap((it, i) => { const j = it && join(it.a || '', it.b || ''); return j ? choices(j.rule, i) : []; }))];
    return { targets: [...rules.map((r) => 'rule:' + r), 'rule:*', 'next'], events: [...items.map((_, i) => 'joined:' + (i + 1)), 'moved', 'miss', 'done'] };
  }

  const css = `
.sds { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.sds > * { flex: 0 0 auto; }
.sds-count { font-weight: 800; font-size: 14px; }
.sds-bench { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 14px 10px; color: #1C1B1A; text-align: center; }
.sds-pair { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; align-items: center; }
.sds-w { font-size: 24px; font-weight: 800; padding: 10px 14px; border-radius: 14px; background: #E3EEF9; border: 2px solid #0369A1; }
.sds-w + .sds-plus + .sds-w { background: #FBF1D3; border-color: #C2410C; }
.sds-plus { font-size: 22px; font-weight: 800; }
.sds-made { font-size: 27px; font-weight: 800; margin-top: 12px; padding: 12px; border-radius: 14px; background: #E4F3EA; border: 2px solid #0F766E; animation: sds-in .35s ease-out; overflow-wrap: anywhere; }
.sds-rules { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; }
.sds button { min-height: 48px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 8px 12px; font: inherit; font-weight: 800; cursor: pointer; }
.sds button.ok { background: #E4F3EA; border-color: #0F766E; color: #1C1B1A; }
.sds button.no { background: #FBE6E3; border-color: #B42318; color: #1C1B1A; }
.sds-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
@keyframes sds-in { from { transform: scale(.6); opacity: .2; } }
@media (prefers-reduced-motion: reduce) { .sds-made { animation: none; } }`;

  NCA_T.register({
    id: 'sandhisutra',
    meta: {
      colour: '#0F766E',
      tier: 'mid',
      name: { en: 'Sandhi rule bench', hi: 'सन्धि-नियम बेंच' },
      about: { en: 'Two Sanskrit words meet. Name the rule that acts where they touch, and the joined word appears.', hi: 'दो संस्कृत शब्द मिलते हैं। जोड़ पर कौन-सा नियम लगेगा, बताओ, तब जुड़ा शब्द दिखेगा।' },
      subjects: 'sanskrit 8-12 (vowel, visarga and consonant sandhi)',
      config: "{ items: [ { a: 'हि', b: 'अर्थकृच्छ्रेषु' } ] } (1-6)",
      targets: ['rule:<id>', 'rule:*', 'next'],
      events: ['joined:<n>', 'moved', 'miss', 'done'],
      notes: 'The joined form is computed from the two sounds that meet; a pair no rule covers is refused by validate.',
    },
    css,
    validate,
    keys,
    join,
    demo: { items: [{ a: 'हि', b: 'अर्थकृच्छ्रेषु' }, { a: 'सः', b: 'अनर्थः' }, { a: 'कच्चित्', b: 'निद्रावशम्' }] },
    mount(root, config, api) {
      const items = config.items.map((it) => ({ a: it.a, b: it.b, ...join(it.a, it.b) }));
      const t = (x) => api.t(x);
      let at = 0; let solved = false; let note = null; let wrong = '';
      function draw() {
        const it = items[at];
        const last = at === items.length - 1;
        let h = `<div class="sds"><div class="sds-count">${esc(t(T('Pair', 'जोड़ी')))} ${at + 1} / ${items.length}</div>`;
        h += `<div class="sds-bench"><div class="sds-pair"><span class="sds-w">${esc(it.a)}</span><span class="sds-plus">+</span><span class="sds-w">${esc(it.b)}</span></div>`;
        if (solved) h += `<div class="sds-made">${esc(it.word)}</div>`;
        h += '</div><div class="sds-rules">';
        choices(it.rule, at).forEach((r) => {
          const cls = solved && r === it.rule ? ' class="ok"' : r === wrong ? ' class="no"' : '';
          h += `<button type="button" data-key="rule:${r}"${cls}>${esc(t(RULES[r].n))}</button>`;
        });
        h += '</div>';
        h += `<p class="sds-note" aria-live="polite">${esc(note ? t(note) : t(T('Look at the last sound of the first word and the first sound of the second. Then tap the rule.', 'पहले शब्द की आख़िरी ध्वनि और दूसरे की पहली ध्वनि देखो। फिर नियम दबाओ।')))}</p>`;
        if (solved && !last) h += `<button type="button" data-key="next">${esc(t(T('Next pair', 'अगली जोड़ी')))}</button>`;
        root.innerHTML = h + '</div>';
      }
      function click(e) {
        const el = e.target.closest('[data-key]');
        if (!el || !root.contains(el)) return;
        const key = el.getAttribute('data-key');
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'next') { at++; solved = false; note = null; wrong = ''; draw(); api.emit('moved'); return; }
        if (solved) return;
        const it = items[at];
        const r = key.slice(5);
        if (r !== it.rule) {
          wrong = r;
          note = T(`Not ${RULES[r].n.en}. That rule works when ${RULES[r].w.en}. Look at this joint again.`, `यहाँ ${RULES[r].n.hi} नहीं। वह नियम तब लगता है: ${RULES[r].w.hi}। जोड़ फिर से देखो।`);
          draw(); api.emit('miss'); return;
        }
        solved = true; wrong = '';
        note = T(`Yes, ${RULES[r].n.en}: ${RULES[r].w.en}.`, `हाँ, ${RULES[r].n.hi}: ${RULES[r].w.hi}।`);
        draw();
        api.record(T(`Joined ${it.a} + ${it.b} = ${it.word}`, `जोड़ा ${it.a} + ${it.b} = ${it.word}`));
        api.emit('joined:' + (at + 1));
        if (at === items.length - 1) { api.emit('done'); api.celebrate(); }
      }
      root.addEventListener('click', click);
      draw();
      return { destroy() { root.removeEventListener('click', click); } };
    },
  });
})();
