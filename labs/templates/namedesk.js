// Template: Name registry desk. The child asks to register a scientific name for an organism: first identify it from its
// description, then choose the naming code, then choose a name, then submit. The desk accepts or refuses by fixed rules:
// identified first; plants under ICBN and animals under ICZN; a name already used for another organism is refused; a
// local name is not a scientific name. Only real names from the library are offered. Config: { cases: [1-4 ids of CASES] }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const USED = { 'Panthera leo': t2('lion', 'शेर'), 'Solanum tuberosum': t2('potato', 'आलू') };
  const CASES = {
    tiger: { n: t2('Tiger', 'बाघ'), kind: 'animal', d: t2('A large striped cat that hunts and eats other animals.', 'धारियों वाली बड़ी बिल्ली, जो दूसरे जंतुओं का शिकार करके खाती है।'), own: 'Panthera tigris', taken: 'Panthera leo', local: t2('Bagh', 'बाघ') },
    brinjal: { n: t2('Brinjal', 'बैंगन'), kind: 'plant', d: t2('A green plant with purple flowers and a glossy fruit used as a vegetable.', 'हरा पौधा, बैंगनी फूल और चमकदार फल जिसकी सब्ज़ी बनती है।'), own: 'Solanum melongena', taken: 'Solanum tuberosum', local: t2('Baingan', 'बैंगन') },
    mango: { n: t2('Mango', 'आम'), kind: 'plant', d: t2('A large evergreen tree with long leaves and a sweet fruit with one big stone.', 'बड़ा सदाबहार पेड़, लंबी पत्तियाँ, मीठा फल जिसमें एक बड़ी गुठली।'), own: 'Mangifera indica', taken: 'Solanum tuberosum', local: t2('Aam', 'आम') },
    housefly: { n: t2('Housefly', 'घरेलू मक्खी'), kind: 'animal', d: t2('A small grey insect with one pair of wings that visits food and waste.', 'एक जोड़ी पंखों वाला छोटा सलेटी कीट, जो खाने और कचरे पर बैठता है।'), own: 'Musca domestica', taken: 'Panthera leo', local: t2('Makkhi', 'मक्खी') },
  };
  const has = (id) => Object.prototype.hasOwnProperty.call(CASES, id);
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = Object.keys(c).filter((k) => k !== 'cases').map((k) => 'unknown key: ' + k), a = c.cases;
    if (!Array.isArray(a) || !a.length || a.length > 4) e.push('cases: 1 to 4 ids');
    else a.forEach((x) => { if (!has(x)) e.push(`cases: "${x}" is not in the library (${Object.keys(CASES).join(', ')})`); });
    return e;
  }
  const keys = (c) => ({ targets: [...c.cases.map((x) => 'case:' + x), 'identify', 'code:icbn', 'code:iczn', 'name:own', 'name:taken', 'name:local', 'submit'], events: [...c.cases.map((x) => 'picked:' + x), 'identified', 'code:icbn', 'code:iczn', 'name:own', 'name:taken', 'name:local', 'accepted', 'refused:unidentified', 'refused:code', 'refused:used', 'refused:local', 'refused:empty'] });
  const css = `
.nmd > * { flex: 0 0 auto; }
.nmd { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.nmd-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.nmd button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 14px; font: inherit; font-weight: 700; cursor: pointer; }
.nmd button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.nmd-card { background: #FFFDF9; color: #1C1B1A; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 12px 14px; }
.nmd-card p { margin: 4px 0; font-weight: 600; } .nmd-card h3 { margin: 0; font-size: 18px; }
.nmd-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; text-align: center; }
.nmd-note.ok { background: #E4F3EA; color: #1C1B1A; } .nmd-note.no { background: #FBE6E3; color: #1C1B1A; }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), T = (x) => esc(api.t(x));
    const S = { id: c.cases[0], seen: false, code: '', name: '', out: '', done: {} };
    let dead = false;
    const btn = (key, html, on) => `<button type="button" data-key="${key}"${on == null ? '' : ` aria-pressed="${!!on}"`}>${html}</button>`;
    const MSG = {
      unidentified: t2('Refused: identify the organism first. A name needs a known owner.', 'मना: पहले जीव की पहचान करो। पता हो कि नाम किसका है।'),
      empty: t2('Refused: choose a code and a name first.', 'मना: पहले कोड और नाम चुनो।'),
      code: t2('Refused: wrong code. Plants follow ICBN and animals follow ICZN.', 'मना: ग़लत कोड। पौधे ICBN से और जंतु ICZN से।'),
      used: t2('Refused: that name already belongs to another organism.', 'मना: यह नाम पहले से किसी दूसरे जीव का है।'),
      local: t2('Refused: that is a local name. It changes from place to place.', 'मना: यह स्थानीय नाम है, जो जगह-जगह बदलता है।'),
      accepted: t2('Accepted. One organism, one scientific name.', 'स्वीकार। एक जीव, एक वैज्ञानिक नाम।'),
    };
    function draw() {
      const k = CASES[S.id], names = [['own', k.own], ['local', api.t(k.local)], ['taken', k.taken]];
      root.innerHTML = `<div class="nmd">
        <div class="nmd-row" role="group" aria-label="${t('Organism', 'जीव')}">${c.cases.map((x) => btn('case:' + x, (S.done[x] ? '✓ ' : '') + T(CASES[x].n), x === S.id)).join('')}</div>
        <div class="nmd-card"><h3>${T(k.n)}</h3><p>${S.seen ? T(k.d) + ' ' + (k.kind === 'plant' ? t('So it is a plant.', 'यानी यह पौधा है।') : t('So it is an animal.', 'यानी यह जंतु है।')) : t('Not identified yet.', 'अभी पहचान नहीं हुई।')}</p><p><small>${t('Already registered:', 'पहले से दर्ज:')} ${Object.keys(USED).map((n) => `<i>${n}</i> (${T(USED[n])})`).join(', ')}</small></p></div>
        <div class="nmd-row">${btn('identify', t('1. Identify', '1. पहचानो'), S.seen)}</div>
        <div class="nmd-row">${btn('code:icbn', 'ICBN', S.code === 'icbn')}${btn('code:iczn', 'ICZN', S.code === 'iczn')}</div>
        <div class="nmd-row">${names.map(([id, n]) => btn('name:' + id, id === 'local' ? esc(n) : `<i>${esc(n)}</i>`, S.name === id)).join('')}</div>
        <div class="nmd-row">${btn('submit', t('Submit to the desk', 'डेस्क पर जमा करो'))}</div>
        <p class="nmd-note ${S.out ? (S.out === 'accepted' ? 'ok' : 'no') : ''}" aria-live="polite">${S.out ? T(MSG[S.out]) : t('Identify, choose a code, choose a name, submit.', 'पहचानो, कोड चुनो, नाम चुनो, जमा करो।')}</p></div>`;
    }
    function act(key) {
      const [a, v] = key.split(':'), out = [];
      if (a === 'case') { Object.assign(S, { id: v, seen: false, code: '', name: '', out: '' }); out.push('picked:' + v); }
      else if (a === 'identify') { S.seen = true; S.out = ''; out.push('identified'); }
      else if (a === 'code') { S.code = v; S.out = ''; out.push(key); }
      else if (a === 'name') { S.name = v; S.out = ''; out.push(key); }
      else if (a === 'submit') {
        const k = CASES[S.id];
        S.out = !S.seen ? 'unidentified' : !S.code || !S.name ? 'empty' : S.code !== (k.kind === 'plant' ? 'icbn' : 'iczn') ? 'code' : S.name === 'taken' ? 'used' : S.name === 'local' ? 'local' : 'accepted';
        if (S.out === 'accepted') { S.done[S.id] = true; out.push('accepted'); api.record(k.own + ' ✓'); } else out.push('refused:' + S.out);
      } else return;
      draw(); out.forEach((e) => api.emit(e));
      const f = root.querySelector(`[data-key="${key}"]`); if (f) f.focus({ preventScroll: true });
    }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead) return; if (!api.allowed(b.dataset.key)) { api.nudge(b.dataset.key); return; } act(b.dataset.key); };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'namedesk', css, validate, keys, mount, demo: { cases: ['tiger', 'brinjal'] },
    meta: { id: 'namedesk', colour: '#0369A1', tier: 'medium', name: t2('Name registry desk', 'नाम पंजीकरण डेस्क'), about: t2('Identify an organism, pick a code and a name, and see whether the naming rules accept it.', 'जीव पहचानो, कोड और नाम चुनो, और देखो कि नाम के नियम उसे मानते हैं या नहीं।'), subjects: 'biology 11, science 9 (identification, nomenclature)', config: '{ cases: [id ×1–4] } ids: ' + Object.keys(CASES).join(', '), targets: ['case:<id>', 'identify', 'code:icbn', 'code:iczn', 'name:own', 'name:taken', 'name:local', 'submit'], events: ['picked:<id>', 'identified', 'code:<c>', 'name:<n>', 'accepted', 'refused:<why>'], notes: 'Real names only; no invented scientific names.' },
  });
})();
