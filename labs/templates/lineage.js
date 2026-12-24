// Template: Classification ladder. 'meet': the child picks two organisms and sees the two ladders from species to kingdom
// side by side; the lowest category they share is worked out from the table below. 'climb': the child climbs the ladder of
// one organism and sees which of the other organisms fall in the same taxon. Config:
//   { mode: 'meet', organisms: [2-8 ids] }   { mode: 'climb', focus: id, organisms: [3-8 ids, including focus] }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const RANKS = [['species', t2('Species', 'जाति')], ['genus', t2('Genus', 'वंश')], ['family', t2('Family', 'कुल')], ['order', t2('Order', 'गण')], ['class', t2('Class', 'वर्ग')], ['phylum', t2('Phylum / Division', 'संघ / प्रभाग')], ['kingdom', t2('Kingdom', 'जगत')]];
  const cat = (sp, g, f, o, c, p, k) => [sp, g, f, o, c, p, k];
  const mam = (sp, g, f, o) => cat(sp, g, f, o, 'Mammalia', 'Chordata', 'Animalia');
  const dic = (sp, g, f, o) => cat(sp, g, f, o, 'Dicotyledonae', 'Angiospermae', 'Plantae');
  const ORG = {
    human: { n: t2('Human', 'मनुष्य'), r: mam('Homo sapiens', 'Homo', 'Hominidae', 'Primata') },
    gorilla: { n: t2('Gorilla', 'गोरिल्ला'), r: mam('Gorilla gorilla', 'Gorilla', 'Hominidae', 'Primata') },
    lion: { n: t2('Lion', 'शेर'), r: mam('Panthera leo', 'Panthera', 'Felidae', 'Carnivora') },
    tiger: { n: t2('Tiger', 'बाघ'), r: mam('Panthera tigris', 'Panthera', 'Felidae', 'Carnivora') },
    leopard: { n: t2('Leopard', 'तेंदुआ'), r: mam('Panthera pardus', 'Panthera', 'Felidae', 'Carnivora') },
    cat: { n: t2('Cat', 'बिल्ली'), r: mam('Felis catus', 'Felis', 'Felidae', 'Carnivora') },
    dog: { n: t2('Dog', 'कुत्ता'), r: mam('Canis familiaris', 'Canis', 'Canidae', 'Carnivora') },
    housefly: { n: t2('Housefly', 'घरेलू मक्खी'), r: cat('Musca domestica', 'Musca', 'Muscidae', 'Diptera', 'Insecta', 'Arthropoda', 'Animalia') },
    potato: { n: t2('Potato', 'आलू'), r: dic('Solanum tuberosum', 'Solanum', 'Solanaceae', 'Polemoniales') },
    brinjal: { n: t2('Brinjal', 'बैंगन'), r: dic('Solanum melongena', 'Solanum', 'Solanaceae', 'Polemoniales') },
    datura: { n: t2('Datura', 'धतूरा'), r: dic('Datura stramonium', 'Datura', 'Solanaceae', 'Polemoniales') },
    sweetpotato: { n: t2('Sweet potato', 'शकरकंद'), r: dic('Ipomoea batatas', 'Ipomoea', 'Convolvulaceae', 'Polemoniales') },
    mango: { n: t2('Mango', 'आम'), r: dic('Mangifera indica', 'Mangifera', 'Anacardiaceae', 'Sapindales') },
    wheat: { n: t2('Wheat', 'गेहूँ'), r: cat('Triticum aestivum', 'Triticum', 'Poaceae', 'Poales', 'Monocotyledonae', 'Angiospermae', 'Plantae') },
  };
  const has = (id) => Object.prototype.hasOwnProperty.call(ORG, id);
  const meet = (a, b) => ORG[a].r.findIndex((x, i) => i < 7 && x === ORG[b].r[i]);
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    if (!['meet', 'climb'].includes(c.mode)) return ['mode must be meet or climb'];
    const ok = c.mode === 'meet' ? ['mode', 'organisms'] : ['mode', 'focus', 'organisms'], e = Object.keys(c).filter((k) => !ok.includes(k)).map((k) => 'unknown key: ' + k), a = c.organisms;
    if (!Array.isArray(a) || a.length < 2 || a.length > 8) e.push('organisms: 2 to 8 ids');
    else a.forEach((x) => { if (!has(x)) e.push(`organisms: "${x}" is not in the library (${Object.keys(ORG).join(', ')})`); });
    if (c.mode === 'climb' && !(Array.isArray(a) && a.includes(c.focus) && has(c.focus))) e.push('focus must be one of the organisms');
    return e;
  }
  function keys(c) {
    if (c.mode === 'climb') return { targets: [...RANKS.map((r) => 'rank:' + r[0]), 'rank:*'], events: [...RANKS.map((r) => 'rung:' + r[0]), 'climbed'] };
    return { targets: [...c.organisms.map((o) => 'org:' + o), 'org:*', 'clear'], events: [...c.organisms.map((o) => 'picked:' + o), ...RANKS.map((r) => 'met:' + r[0]), 'cleared'] };
  }
  const css = `
.lin { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.lin-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.lin button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 12px; font: inherit; font-weight: 700; cursor: pointer; }
.lin button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.lin-grid { display: flex; flex-direction: column; gap: 4px; }
.lin-line { display: grid; grid-template-columns: 84px 1fr 1fr; gap: 4px; align-items: stretch; font-size: 14px; }
.lin-line > * { border-radius: 10px; padding: 6px 4px; text-align: center; background: #FFFDF9; border: 1.5px solid #E7E1D6; color: #1C1B1A; overflow-wrap: anywhere; }
.lin-line > b { background: #F4EFE7; font-size: 13px; }
.lin-line .same { background: #E4F3EA; border-color: #0F766E; } .lin-line .diff { background: #FBE6E3; border-color: #B42318; }
.lin-line .first { outline: 3px solid #E8702A; }
.lin-ladder { display: flex; flex-direction: column-reverse; align-items: center; gap: 4px; }
.lin-ladder button { display: block; }
.lin-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; text-align: center; }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), T = (x) => esc(api.t(x));
    const S = { pick: [], rank: 0 };
    let dead = false;
    const btn = (key, html, on) => `<button type="button" data-key="${key}" aria-pressed="${!!on}">${html}</button>`;
    function meetView() {
      const [a, b] = S.pick, m = b ? meet(a, b) : -1;
      const cell = (id, i) => (id ? `<span class="${b ? (ORG[a].r[i] === ORG[b].r[i] ? 'same' : 'diff') + (i === m ? ' first' : '') : ''}">${esc(ORG[id].r[i])}</span>` : '<span>…</span>');
      const note = !b ? t('Pick two organisms to compare their ladders.', 'दो जीव चुनो और उनकी सीढ़ियाँ मिलाओ।')
        : m < 0 ? t('They share no category up to kingdom: one is a plant and one an animal.', 'जगत तक कोई श्रेणी साझा नहीं: एक पौधा है और एक जंतु।')
          : t('Lowest category they share:', 'सबसे नीची साझा श्रेणी:') + ' ' + T(RANKS[m][1]) + ' (' + esc(ORG[a].r[m]) + ')';
      return `<div class="lin-row" role="group" aria-label="${t('Organisms', 'जीव')}">${c.organisms.map((o) => btn('org:' + o, T(ORG[o].n), S.pick.includes(o))).join('')}<button type="button" data-key="clear">${t('Clear', 'साफ़ करो')}</button></div>
        <div class="lin-grid"><div class="lin-line"><b>${t('Category', 'श्रेणी')}</b><span><strong>${a ? T(ORG[a].n) : '1'}</strong></span><span><strong>${b ? T(ORG[b].n) : '2'}</strong></span></div>
        ${[6, 5, 4, 3, 2, 1, 0].map((i) => `<div class="lin-line"><b>${T(RANKS[i][1])}</b>${cell(a, i)}${cell(b, i)}</div>`).join('')}</div>
        <p class="lin-note" aria-live="polite">${note}</p>`;
    }
    function climbView() {
      const f = ORG[c.focus], i = S.rank, group = c.organisms.filter((o) => ORG[o].r[i] === f.r[i]);
      return `<p class="lin-note">${t('Start:', 'शुरू:')} ${T(f.n)} (${esc(f.r[0])})</p>
        <div class="lin-ladder" role="group" aria-label="${t('Ladder', 'सीढ़ी')}">${RANKS.map((r, j) => `<button type="button" data-key="rank:${r[0]}" aria-pressed="${j === i}" style="width:${52 + j * 8}%">${T(r[1])}: ${esc(f.r[j])}</button>`).join('')}</div>
        <div class="lin-row" aria-live="polite">${c.organisms.map((o) => `<span style="padding:6px 10px;border-radius:12px;font-weight:700;color:#1C1B1A;border:2px solid ${group.includes(o) ? '#0F766E' : '#E7E1D6'};background:${group.includes(o) ? '#E4F3EA' : '#FFFDF9'};opacity:${group.includes(o) ? 1 : 0.55}">${group.includes(o) ? '✓ ' : ''}${T(ORG[o].n)}</span>`).join('')}</div>
        <p class="lin-note">${t('Organisms from this set inside the taxon:', 'इस सेट के जीव इस वर्गक में:')} ${group.length} / ${c.organisms.length}</p>`;
    }
    const draw = () => { root.innerHTML = `<div class="lin">${c.mode === 'meet' ? meetView() : climbView()}</div>`; };
    function act(k) {
      const [a, v] = k.split(':'), out = [];
      if (a === 'org') {
        if (S.pick.includes(v)) return;
        if (S.pick.length === 2) S.pick = [];
        S.pick.push(v); out.push('picked:' + v);
        if (S.pick.length === 2) { const m = meet(S.pick[0], S.pick[1]); if (m >= 0) { out.push('met:' + RANKS[m][0]); api.record(api.t(ORG[S.pick[0]].n) + ' + ' + api.t(ORG[S.pick[1]].n) + ': ' + api.t(RANKS[m][1])); } }
      } else if (a === 'rank') { S.rank = RANKS.findIndex((r) => r[0] === v); out.push('rung:' + v); if (v === 'kingdom') out.push('climbed'); }
      else if (a === 'clear') { S.pick = []; out.push('cleared'); }
      else return;
      draw(); out.forEach((e) => api.emit(e));
      const f = root.querySelector(`[data-key="${k}"]`); if (f) f.focus({ preventScroll: true });
    }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead) return; if (!api.allowed(b.dataset.key)) { api.nudge(b.dataset.key); return; } act(b.dataset.key); };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'lineage', css, validate, keys, mount, demo: { mode: 'meet', organisms: ['lion', 'tiger', 'cat', 'dog', 'human', 'housefly'] },
    meta: { id: 'lineage', colour: '#C2410C', tier: 'medium', name: t2('Classification ladder', 'वर्गीकरण सीढ़ी'), about: t2('Compare two organisms rank by rank, or climb one ladder and watch the group grow.', 'दो जीवों की श्रेणियाँ मिलाओ, या एक सीढ़ी चढ़कर समूह को बढ़ते देखो।'), subjects: 'biology 11 (taxonomic categories), science 9', config: "{ mode: 'meet', organisms: [id ×2–8] } | { mode: 'climb', focus: id, organisms: [id ×2–8] } ids: " + Object.keys(ORG).join(', '), targets: ['org:<id>', 'clear', 'rank:<rank>'], events: ['picked:<id>', 'met:<rank>', 'cleared', 'rung:<rank>', 'climbed'], notes: 'Lineages follow the NCERT Class 11 table; the shared rank is computed.' },
  });
})();
