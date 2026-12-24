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
.lin > * { flex: 0 0 auto; }
.lin { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.lin-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.lin button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 12px; font: inherit; font-weight: 700; cursor: pointer; }
.lin button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.lin svg { width: 100%; max-width: 420px; align-self: center; height: auto; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; }
.lin svg text { font: 700 13px var(--font-body, sans-serif); fill: #1C1B1A; }
.lin svg .rung { cursor: pointer; }
.lin svg .rung:focus-visible .plank { stroke: #E8702A; stroke-width: 4; }
.lin-climber { transition: transform .9s ease-in-out; }
.lin-bridge { stroke-dasharray: 320; animation: lin-grow .7s ease-out .8s both; }
@keyframes lin-grow { from { stroke-dashoffset: 320; } to { stroke-dashoffset: 0; } }
@media (prefers-reduced-motion: reduce) { .lin-climber { transition: none; } .lin-bridge { animation: none; } }
.lin-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; text-align: center; }`;
  // y of the rung for rank i (0 = species, at the foot of the ladder)
  const Y = (i) => 326 - i * 45;
  const rail = (x) => `<path d="M${x} 24V350" stroke="#C2410C" stroke-width="6" stroke-linecap="round" fill="none"/>`;
  const plank = (x1, x2, y, f, st) => `<rect class="plank" x="${x1}" y="${y - 14}" width="${x2 - x1}" height="30" rx="8" fill="${f}" stroke="${st}" stroke-width="2"/>`;
  const txt = (x, y, s, anchor) => `<text x="${x}" y="${y}" text-anchor="${anchor || 'middle'}">${s}</text>`;
  // A small drawn climber: head, body, arms holding the rung above, legs.
  const climber = (x, i, colour) => `<g class="lin-climber" style="transform: translate(${x}px, ${Y(i)}px)"><circle cx="0" cy="-30" r="8" fill="#FBF1D3" stroke="${colour}" stroke-width="3"/><path d="M0 -22V-4M0 -18L-9 -27M0 -18L9 -27M0 -4L-7 12M0 -4L7 12" stroke="${colour}" stroke-width="4" stroke-linecap="round" fill="none"/></g>`;
  const names = (j) => esc(j);
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), T = (x) => esc(api.t(x));
    const S = { pick: [], rank: 0, at: [0, 0] };
    let dead = false;
    const btn = (key, html, on) => `<button type="button" data-key="${key}" aria-pressed="${!!on}">${html}</button>`;
    function meetView() {
      const [a, b] = S.pick, m = b ? meet(a, b) : -1;
      const note = !b ? t('Pick two organisms. Each climbs its own ladder from species.', 'दो जीव चुनो। हर एक जाति से अपनी सीढ़ी चढ़ता है।')
        : m < 0 ? t('The two ladders never join, even at kingdom: one is a plant and one an animal.', 'दोनों सीढ़ियाँ जगत पर भी नहीं मिलतीं: एक पौधा है और एक जंतु।')
          : t('The ladders join first at:', 'सीढ़ियाँ पहली बार यहाँ मिलती हैं:') + ' ' + T(RANKS[m][1]) + ' (' + names(ORG[a].r[m]) + ')';
      const ladder = (id, x) => [1, 2].map((k) => rail(x + (k === 1 ? -50 : 50))).join('') + txt(x, 374, id ? T(ORG[id].n) : (x < 180 ? '1' : '2'));
      let rungs = '';
      for (let i = 0; i < 7; i++) {
        const shared = b && m >= 0 && i >= m;
        if (shared) rungs += `<g>${i === m ? '<path class="lin-bridge" d="M26 ' + (Y(i) + 1) + 'H334" stroke="#0F766E" stroke-width="34" stroke-linecap="butt" fill="none"/>' : ''}${plank(26, 334, Y(i), '#E4F3EA', '#0F766E')}${txt(180, Y(i) + 6, names(ORG[a].r[i]))}</g>`;
        else rungs += [[a, 70], [b, 290]].map(([id, x]) => plank(x - 48, x + 48, Y(i), id && b ? '#FBE6E3' : '#FFFDF9', id && b ? '#B42318' : '#E7E1D6') + (id ? `<text x="${x}" y="${Y(i) + 6}" text-anchor="middle" style="font-size:${names(ORG[id].r[i]).length > 14 ? 11 : 13}px">${names(ORG[id].r[i])}</text>` : '')).join('');
      }
      // rank names sit between the two ladders, above each pair of rungs
      const ranks = RANKS.map((r, i) => txt(180, Y(i) + 6, i === 5 ? T(r[1]).split(' / ')[0] : T(r[1]))).join('');
      const top = b ? (m < 0 ? 6 : m) : 0;
      return `<div class="lin-row" role="group" aria-label="${t('Organisms', 'जीव')}">${c.organisms.map((o) => btn('org:' + o, T(ORG[o].n), S.pick.includes(o))).join('')}<button type="button" data-key="clear">${t('Clear', 'साफ़ करो')}</button></div>
        <svg viewBox="0 0 360 386" role="img" aria-label="${note}">${ladder(a, 70)}${ladder(b, 290)}${rungs}${b && m >= 0 ? RANKS.map((r, i) => (i < m ? txt(180, Y(i) + 6, T(r[1])) : txt(180, Y(i) - 18, T(r[1])))).join('') : ranks}${a ? climber(11, b ? top : 0, '#0369A1') : ''}${b ? climber(349, top, '#6D28D9') : ''}</svg>
        <p class="lin-note" aria-live="polite">${note}</p>`;
    }
    function climbView() {
      const f = ORG[c.focus], i = S.rank, group = c.organisms.filter((o) => ORG[o].r[i] === f.r[i]), out = c.organisms.filter((o) => !group.includes(o));
      const rungs = RANKS.map((r, j) => `<g class="rung" data-key="rank:${r[0]}" role="button" tabindex="0" aria-pressed="${j === i}" aria-label="${T(r[1])}: ${names(f.r[j])}"><rect x="30" y="${Y(j) - 22}" width="156" height="44" fill="transparent"/>${plank(34, 184, Y(j), j === i ? '#E4F3EA' : '#FBF1D3', j === i ? '#0F766E' : '#C2410C')}${txt(109, Y(j) - 1, T(r[1]))}${txt(109, Y(j) + 13, names(f.r[j]))}</g>`).join('');
      // the taxon at this rung: a ring that holds every organism of the set sharing it, and grows as the child climbs
      const h = 44 + group.length * 30, chips = group.map((o, k) => txt(285, 62 + k * 30, T(ORG[o].n))).join(''), rest = out.map((o, k) => `<g opacity=".55">${txt(285, h + 58 + k * 22, T(ORG[o].n))}</g>`).join('');
      return `<p class="lin-note">${t('Tap a rung to climb', 'चढ़ने के लिए पायदान पर टैप करो')}: ${T(f.n)}</p>
        <svg viewBox="0 0 360 386" role="group" aria-label="${t('Ladder', 'सीढ़ी')}">${rail(32)}${rail(186)}${rungs}${climber(16, i, '#0369A1')}
        <rect x="222" y="34" width="126" height="${h}" rx="24" fill="#E4F3EA" stroke="#0F766E" stroke-width="3"/>${chips}${rest}
        <path d="M188 ${Y(i)}C204 ${Y(i)} 206 52 222 52" fill="none" stroke="#0F766E" stroke-width="2.5" stroke-dasharray="6 5"/></svg>
        <p class="lin-note" aria-live="polite">${t('Inside the ring at this rung:', 'इस पायदान पर घेरे के अंदर:')} ${group.length} / ${c.organisms.length}</p>`;
    }
    // The climbers are drawn at the foot first and then moved, so that the climb is seen.
    const draw = () => {
      root.innerHTML = `<div class="lin">${c.mode === 'meet' ? meetView() : climbView()}</div>`;
      const movers = [...root.querySelectorAll('.lin-climber')], now = movers.map((g) => g.style.transform);
      movers.forEach((g, k) => { if (S.at[k] != null) g.style.transform = g.style.transform.replace(/, [\d.]+px\)/, `, ${Y(S.at[k])}px)`); });
      S.at = now.map((tr) => Math.round((326 - parseFloat(tr.split(',')[1])) / 45));
      if (movers.length) { void root.offsetWidth; movers.forEach((g, k) => { g.style.transform = now[k]; }); }
    };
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
    const click = (ev) => { const b = ev.target.closest('[data-key]'); if (!b || dead) return; const k = b.getAttribute('data-key'); if (!api.allowed(k)) { api.nudge(k); return; } act(k); };
    const press = (ev) => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.closest('g[data-key]')) { ev.preventDefault(); click(ev); } };
    root.addEventListener('click', click); root.addEventListener('keydown', press); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.removeEventListener('keydown', press); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'lineage', css, validate, keys, mount, demo: { mode: 'meet', organisms: ['lion', 'tiger', 'cat', 'dog', 'human', 'housefly'] },
    meta: { id: 'lineage', colour: '#C2410C', tier: 'medium', name: t2('Classification ladder', 'वर्गीकरण सीढ़ी'), about: t2('Compare two organisms rank by rank, or climb one ladder and watch the group grow.', 'दो जीवों की श्रेणियाँ मिलाओ, या एक सीढ़ी चढ़कर समूह को बढ़ते देखो।'), subjects: 'biology 11 (taxonomic categories), science 9', config: "{ mode: 'meet', organisms: [id ×2–8] } | { mode: 'climb', focus: id, organisms: [id ×2–8] } ids: " + Object.keys(ORG).join(', '), targets: ['org:<id>', 'clear', 'rank:<rank>'], events: ['picked:<id>', 'met:<rank>', 'cleared', 'rung:<rank>', 'climbed'], notes: 'Lineages follow the NCERT Class 11 table; the shared rank is computed.' },
  });
})();
