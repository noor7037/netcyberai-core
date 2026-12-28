// Template: Kingdom test bench. A specimen's cell is drawn under the lens with its insides hidden. The child runs tests
// (nucleus, wall, cells, food); each result draws the part with a label line. Then the child declares a kingdom and the
// bench checks it with the five-kingdom rules. Config: { specimens: [1-5 ids of SPEC] }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const KING = { monera: t2('Monera', 'मोनेरा'), protista: t2('Protista', 'प्रोटिस्टा'), fungi: t2('Fungi', 'कवक'), plantae: t2('Plantae', 'पादप'), animalia: t2('Animalia', 'जंतु') };
  const WALL = { poly: t2('Wall: no cellulose (polysaccharide + amino acid)', 'भित्ति: सेल्यूलोज़ नहीं (polysaccharide + amino acid)'), silica: t2('Wall: two shells with silica', 'भित्ति: सिलिका वाले दो कवच'), pellicle: t2('No wall: a protein pellicle', 'भित्ति नहीं: प्रोटीन की pellicle'), chitin: t2('Wall: chitin', 'भित्ति: काइटिन'), cellulose: t2('Wall: cellulose', 'भित्ति: सेल्यूलोज़'), none: t2('No cell wall', 'कोशिका भित्ति नहीं') };
  const FOOD = { makes: t2('Makes food in light', 'रोशनी में अपना खाना बनाता है'), both: t2('Makes food in light, eats in the dark', 'रोशनी में बनाता, अँधेरे में खाता है'), absorbs: t2('Absorbs dissolved food', 'घुला हुआ खाना सोखता है'), eats: t2('Takes food in (ingests)', 'खाना निगलता है'), mixed: t2('Varies: many absorb, some make their own', 'अलग-अलग: कई सोखते, कुछ ख़ुद बनाते') };
  const sp = (n, k, nucleus, wall, many, food, green) => ({ n, k, nucleus, wall, many, food, green });
  const SPEC = {
    bacterium: sp(t2('Rod bacterium', 'छड़ बैक्टीरिया'), 'monera', false, 'poly', false, 'mixed', false),
    nostoc: sp(t2('Nostoc', 'नॉस्टॉक'), 'monera', false, 'poly', false, 'makes', true),
    amoeba: sp(t2('Amoeba', 'अमीबा'), 'protista', true, 'none', false, 'eats', false),
    euglena: sp(t2('Euglena', 'यूग्लीना'), 'protista', true, 'pellicle', false, 'both', true),
    diatom: sp(t2('Diatom', 'डायटम'), 'protista', true, 'silica', false, 'makes', true),
    yeast: sp(t2('Yeast', 'यीस्ट'), 'fungi', true, 'chitin', false, 'absorbs', false),
    mushroom: sp(t2('Mushroom', 'मशरूम'), 'fungi', true, 'chitin', true, 'absorbs', false),
    moss: sp(t2('Moss leaf', 'मॉस की पत्ती'), 'plantae', true, 'cellulose', true, 'makes', true),
    cheek: sp(t2('Human cheek', 'मनुष्य का गाल'), 'animalia', true, 'none', true, 'eats', false),
  };
  const TESTS = ['nucleus', 'wall', 'body', 'food'];
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = Object.keys(c).filter((k) => k !== 'specimens').map((k) => 'unknown key: ' + k), a = c.specimens;
    if (!Array.isArray(a) || !a.length || a.length > 5) e.push('specimens: 1 to 5 ids');
    else a.forEach((x) => { if (!has(SPEC, x)) e.push(`specimens: "${x}" is not in the library (${Object.keys(SPEC).join(', ')})`); });
    return e;
  }
  const keys = (c) => ({ targets: [...c.specimens.map((x) => 'spec:' + x), ...TESTS.map((x) => 'test:' + x), ...Object.keys(KING).map((x) => 'declare:' + x)], events: [...c.specimens.map((x) => 'picked:' + x), ...TESTS.map((x) => 'tested:' + x), ...c.specimens.map((x) => 'right:' + x), 'right', 'wrong', 'early'] });
  const css = `
.clt > * { flex: 0 0 auto; }
.clt { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.clt-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.clt button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 12px; font: inherit; font-weight: 700; cursor: pointer; }
.clt button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.clt svg { width: 100%; max-width: 420px; align-self: center; height: auto; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; }
.clt svg text { font: 700 13px var(--font-body, sans-serif); fill: #1C1B1A; }
.clt-new { animation: clt-in .6s ease-out; } @keyframes clt-in { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .clt-new { animation: none; } }
.clt-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; text-align: center; }
.clt-note.ok { background: #E4F3EA; color: #1C1B1A; } .clt-note.no { background: #FBE6E3; color: #1C1B1A; }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), T = (x) => esc(api.t(x));
    const S = { id: c.specimens[0], seen: {}, last: '', out: '', said: '' };
    let dead = false;
    const btn = (key, html, on) => `<button type="button" data-key="${key}" aria-pressed="${!!on}">${html}</button>`;
    const lead = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#1C1B1A" stroke-width="1.2" fill="none"/><circle cx="${x1}" cy="${y1}" r="2.5" fill="#1C1B1A"/>`;
    const lbl = (x, y, s, a) => `<text x="${x}" y="${y}" text-anchor="${a || 'middle'}">${s}</text>`;
    // one cell, cut through, at the middle of the lens
    function cell(k) {
      const seen = S.seen, cls = (n) => (S.last === n ? ' class="clt-new"' : '');
      const amoeba = 'M96 120C120 80 150 104 176 92C214 72 262 96 250 130C286 146 268 188 232 180C214 214 168 196 148 204C108 214 82 188 100 164C74 148 78 126 96 120Z';
      const rod = S.id === 'bacterium' || S.id === 'nostoc';
      const shape = S.id === 'amoeba' ? amoeba : S.id === 'euglena' ? 'M92 146C120 96 224 100 276 146C224 190 120 194 92 146Z' : rod ? 'M128 108H232C268 108 268 184 232 184H128C92 184 92 108 128 108Z' : S.id === 'diatom' ? 'M100 112C140 92 220 92 260 112V180C220 200 140 200 100 180Z' : 'M180 82C222 82 254 108 254 146C254 184 222 210 180 210C138 210 106 184 106 146C106 108 138 82 180 82Z';
      let out = `<path d="${shape}" fill="${seen.food && k.green ? '#E4F3EA' : '#FBF1D3'}" stroke="#1C1B1A" stroke-width="2"/>`;
      if (seen.wall && k.wall !== 'none') out += `<g${cls('wall')}><path d="${shape}" fill="none" stroke="${k.wall === 'pellicle' ? '#6D28D9' : '#C2410C'}" stroke-width="7" ${k.wall === 'pellicle' ? 'stroke-dasharray="4 4"' : ''}/>${k.wall === 'silica' ? '<path d="M94 134H266M94 158H266" stroke="#C2410C" stroke-width="3" fill="none"/>' : ''}</g>`;
      if (seen.food && k.green) out += `<g${cls('food')}>${[[140, 130], [214, 128], [200, 172]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="13" ry="8" fill="#0F766E"/>`).join('')}</g>` + lead(214, 128, 292, 82) + lbl(300, 74, t('green pigment', 'हरा वर्णक'));
      if (seen.nucleus) out += k.nucleus
        ? `<g${cls('nucleus')}><circle cx="170" cy="150" r="24" fill="#EFE9FB" stroke="#6D28D9" stroke-width="3"/><circle cx="175" cy="146" r="7" fill="#6D28D9"/></g>` + lead(154, 150, 62, 232) + lbl(70, 248, t('nucleus', 'केंद्रक'))
        : `<g${cls('nucleus')}><path d="M150 140c14-22 30 14 40-4s30 0 14 14 8 20-16 18-8 14-26 2-26-12-12-30z" fill="none" stroke="#6D28D9" stroke-width="2.5"/></g>` + lead(158, 160, 62, 232) + lbl(84, 248, t('DNA, no membrane', 'DNA, झिल्ली नहीं'));
      if (seen.wall) out += lead(k.wall === 'none' ? 250 : 232, k.wall === 'none' ? 132 : 108, 268, 40) + lbl(268, 32, k.wall === 'none' ? t('membrane only', 'सिर्फ़ झिल्ली') : k.wall === 'pellicle' ? 'pellicle' : t('cell wall', 'कोशिका भित्ति'));
      if (seen.food && (k.food === 'eats' || k.food === 'absorbs')) out += `<g${cls('food')}>${[0, 1, 2].map((i) => `<circle cx="${316 - i * 16}" cy="${150 + i * 9}" r="4" fill="#E8702A"/>`).join('')}<path d="M308 176L268 168M268 168l12-5M268 168l9 10" stroke="#E8702A" stroke-width="2.5" fill="none"/></g>` + lbl(314, 200, k.food === 'eats' ? t('food in', 'खाना अंदर') : t('soaks in', 'सोखना'));
      if (seen.body) out += k.many
        ? `<g${cls('body')}>${[[46, 60], [76, 48], [74, 80], [44, 92]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="16" fill="#E3EEF9" stroke="#0369A1" stroke-width="2"/>`).join('')}</g>` + lbl(62, 128, t('many cells', 'कई कोशिकाएँ'))
        : `<g${cls('body')}><circle cx="58" cy="66" r="18" fill="#E3EEF9" stroke="#0369A1" stroke-width="2"/></g>` + lbl(62, 110, S.id === 'nostoc' ? t('cells in a chain', 'कोशिकाओं की लड़ी') : t('one cell', 'एक कोशिका'));
      return out;
    }
    function draw() {
      const k = SPEC[S.id], facts = [];
      if (S.seen.nucleus) facts.push(k.nucleus ? t('True nucleus: eukaryote', 'असली केंद्रक: यूकैरियोट') : t('No nuclear membrane: prokaryote', 'केंद्रक झिल्ली नहीं: प्रोकैरियोट'));
      if (S.seen.wall) facts.push(T(WALL[k.wall]));
      if (S.seen.body) facts.push(k.many ? t('Body: many cells', 'शरीर: कई कोशिकाएँ') : t('Body: cellular', 'शरीर: कोशिकीय'));
      if (S.seen.food) facts.push(T(FOOD[k.food]));
      const MSG = { early: t('Run at least the nucleus, wall and cells tests before you decide.', 'तय करने से पहले कम से कम केंद्रक, भित्ति और कोशिका वाली जाँच करो।'), right: t('The rules agree: ', 'नियम सहमत हैं: ') + T(KING[k.k]), wrong: t('The rules do not give that kingdom. Read your results again.', 'नियमों से यह जगत नहीं निकलता। अपने नतीजे फिर पढ़ो।') };
      root.innerHTML = `<div class="clt">
        <div class="clt-row" role="group" aria-label="${t('Specimen', 'नमूना')}">${c.specimens.map((x) => btn('spec:' + x, T(SPEC[x].n), x === S.id)).join('')}</div>
        <svg viewBox="0 0 360 262" role="img" aria-label="${T(k.n)}">${cell(k)}</svg>
        <div class="clt-row">${btn('test:nucleus', t('Nucleus?', 'केंद्रक?'), S.seen.nucleus)}${btn('test:wall', t('Wall?', 'भित्ति?'), S.seen.wall)}${btn('test:body', t('Cells?', 'कोशिकाएँ?'), S.seen.body)}${btn('test:food', t('Food?', 'पोषण?'), S.seen.food)}</div>
        <p class="clt-note">${facts.length ? facts.join(' · ') : t('Run a test to see inside.', 'अंदर देखने के लिए जाँच चलाओ।')}</p>
        <div class="clt-row" role="group" aria-label="${t('Declare the kingdom', 'जगत बताओ')}">${Object.keys(KING).map((x) => btn('declare:' + x, T(KING[x]), S.said === x)).join('')}</div>
        <p class="clt-note ${S.out === 'right' ? 'ok' : S.out ? 'no' : ''}" aria-live="polite">${S.out ? MSG[S.out] : t('Then declare its kingdom.', 'फिर उसका जगत बताओ।')}</p></div>`;
    }
    function act(key) {
      const [a, v] = key.split(':'), out = [];
      if (a === 'spec') { Object.assign(S, { id: v, seen: {}, last: '', out: '', said: '' }); out.push('picked:' + v); }
      else if (a === 'test') { S.seen[v] = true; S.last = v; S.out = ''; out.push('tested:' + v); }
      else {
        S.said = v; S.last = '';
        S.out = !(S.seen.nucleus && S.seen.wall && S.seen.body) ? 'early' : v === SPEC[S.id].k ? 'right' : 'wrong';
        out.push(S.out);
        if (S.out === 'right') { out.push('right:' + S.id); api.record(api.t(SPEC[S.id].n) + ': ' + api.t(KING[v])); }
      }
      draw(); out.forEach((e) => api.emit(e));
      const f = root.querySelector(`[data-key="${key}"]`); if (f) f.focus({ preventScroll: true });
    }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead) return; const k = b.getAttribute('data-key'); if (!api.allowed(k)) { api.nudge(k); return; } act(k); };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'celltest', css, validate, keys, mount, demo: { specimens: ['bacterium', 'amoeba', 'yeast'] },
    meta: { id: 'celltest', colour: '#6D28D9', tier: 'medium', name: t2('Kingdom test bench', 'जगत जाँच बेंच'), about: t2('Test a cell for its nucleus, wall, body and food, then decide its kingdom.', 'कोशिका का केंद्रक, भित्ति, शरीर और पोषण जाँचो, फिर उसका जगत तय करो।'), subjects: 'biology 11 (biological classification), science 9', config: '{ specimens: [id ×1–5] } ids: ' + Object.keys(SPEC).join(', '), targets: ['spec:<id>', 'test:nucleus', 'test:wall', 'test:body', 'test:food', 'declare:<kingdom>'], events: ['picked:<id>', 'tested:<t>', 'right', 'right:<id>', 'wrong', 'early'], notes: 'Cell drawings are schematic cross-sections.' },
  });
})();
