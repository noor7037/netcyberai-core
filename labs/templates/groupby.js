// Template: Group by a character. The child picks one character and the organisms split into those that have it and
// those that do not. The bench then counts how many different kinds of animal or plant fell into the "has it" group,
// so the child can test whether a character makes a group of close relatives. Features come from the table below.
// Config: { organisms: [4-9 ids of ORG], characters: [2-6 ids of CHAR] }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const KIND = { mammal: t2('mammal', 'स्तनधारी'), bird: t2('bird', 'पक्षी'), fish: t2('fish', 'मछली'), amphibian: t2('amphibian', 'उभयचर'), insect: t2('insect', 'कीट'), plant: t2('flowering plant', 'फूल वाला पौधा') };
  const CHAR = {
    hair: t2('Body hair', 'शरीर पर बाल'), ears: t2('External ears', 'बाहरी कान'), milk: t2('Feeds young on milk', 'बच्चों को दूध पिलाता है'), fly: t2('Can fly', 'उड़ सकता है'), backbone: t2('Has a backbone', 'रीढ़ की हड्डी'), food: t2('Makes its own food', 'अपना खाना ख़ुद बनाता है'), feathers: t2('Feathers', 'पर (feathers)'),
  };
  const org = (e, n, kind, ...f) => ({ e, n, kind, f });
  const ORG = {
    lion: org('🦁', t2('Lion', 'शेर'), 'mammal', 'hair', 'ears', 'milk', 'backbone'),
    human: org('🧍', t2('Human', 'मनुष्य'), 'mammal', 'hair', 'ears', 'milk', 'backbone'),
    bat: org('🦇', t2('Bat', 'चमगादड़'), 'mammal', 'hair', 'ears', 'milk', 'backbone', 'fly'),
    pigeon: org('🕊️', t2('Pigeon', 'कबूतर'), 'bird', 'backbone', 'fly', 'feathers'),
    sparrow: org('🐦', t2('Sparrow', 'गौरैया'), 'bird', 'backbone', 'fly', 'feathers'),
    fish: org('🐟', t2('Rohu fish', 'रोहू मछली'), 'fish', 'backbone'),
    frog: org('🐸', t2('Frog', 'मेंढक'), 'amphibian', 'backbone'),
    housefly: org('🪰', t2('Housefly', 'घरेलू मक्खी'), 'insect', 'fly'),
    mango: org('🌳', t2('Mango tree', 'आम का पेड़'), 'plant', 'food'),
  };
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = Object.keys(c).filter((k) => !['organisms', 'characters'].includes(k)).map((k) => 'unknown key: ' + k);
    if (!Array.isArray(c.organisms) || c.organisms.length < 4 || c.organisms.length > 9) e.push('organisms: 4 to 9 ids');
    else c.organisms.forEach((x) => { if (!has(ORG, x)) e.push(`organisms: "${x}" is not in the library (${Object.keys(ORG).join(', ')})`); });
    if (!Array.isArray(c.characters) || c.characters.length < 2 || c.characters.length > 6) e.push('characters: 2 to 6 ids');
    else c.characters.forEach((x) => { if (!has(CHAR, x)) e.push(`characters: "${x}" is not in the library (${Object.keys(CHAR).join(', ')})`); });
    return e;
  }
  const kindsWith = (c, ch) => [...new Set(c.organisms.filter((o) => ORG[o].f.includes(ch)).map((o) => ORG[o].kind))];
  const keys = (c) => ({ targets: c.characters.map((x) => 'char:' + x), events: [...c.characters.map((x) => 'grouped:' + x), 'one-kind', 'mixed', 'tried:all'] });
  const css = `
.grb > * { flex: 0 0 auto; }
.grb { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.grb-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.grb button { min-height: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 14px; font: inherit; font-weight: 700; cursor: pointer; }
.grb button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.grb-box { border: 2px solid #E7E1D6; background: #FFFDF9; color: #1C1B1A; border-radius: 18px; padding: 10px; }
.grb-box.in { border-color: #0F766E; background: #E4F3EA; }
.grb-box h3 { margin: 0 0 8px; font-size: 16px; text-align: center; }
.grb-o { display: inline-flex; flex-direction: column; align-items: center; min-width: 84px; padding: 6px; border-radius: 12px; background: #FFFDF9; border: 1.5px solid #E7E1D6; font-weight: 700; font-size: 14px; }
.grb-o em { font-style: normal; font-size: 26px; } .grb-o small { font-weight: 600; color: #0F766E; }
.grb-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; text-align: center; }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), T = (x) => esc(api.t(x));
    const S = { ch: '', tried: [] };
    let dead = false;
    const chip = (id) => `<span class="grb-o"><em aria-hidden="true">${ORG[id].e}</em>${T(ORG[id].n)}<small>${T(KIND[ORG[id].kind])}</small></span>`;
    function draw() {
      const yes = c.organisms.filter((o) => ORG[o].f.includes(S.ch)), no = c.organisms.filter((o) => !ORG[o].f.includes(S.ch)), kinds = S.ch ? kindsWith(c, S.ch) : [];
      root.innerHTML = `<div class="grb">
        <div class="grb-row" role="group" aria-label="${t('Character', 'लक्षण')}">${c.characters.map((x) => `<button type="button" data-key="char:${x}" aria-pressed="${x === S.ch}">${T(CHAR[x])}</button>`).join('')}</div>
        ${S.ch ? `<div class="grb-box in"><h3>${t('Has it', 'यह लक्षण है')}: ${yes.length}</h3><div class="grb-row">${yes.map(chip).join('')}</div></div><div class="grb-box"><h3>${t('Does not have it', 'यह लक्षण नहीं')}: ${no.length}</h3><div class="grb-row">${no.map(chip).join('')}</div></div>` : `<div class="grb-box"><div class="grb-row">${c.organisms.map(chip).join('')}</div></div>`}
        <p class="grb-note" aria-live="polite">${!S.ch ? t('Pick a character and watch the organisms split.', 'एक लक्षण चुनो और जीवों को बँटते देखो।') : kinds.length === 1 ? t('All in this group are of one kind: ', 'इस समूह में सब एक ही तरह के हैं: ') + T(KIND[kinds[0]]) + t('. This character points to close relatives.', '। यह लक्षण क़रीबी रिश्तेदारों की ओर इशारा करता है।') : t('This group mixes kinds: ', 'इस समूह में कई तरह के जीव मिल गए: ') + kinds.map((k) => T(KIND[k])).join(', ') + '.'}</p></div>`;
    }
    const click = (ev) => {
      const b = ev.target.closest('button[data-key]'); if (!b || dead) return;
      const key = b.dataset.key; if (!api.allowed(key)) { api.nudge(key); return; }
      S.ch = key.split(':')[1]; if (!S.tried.includes(S.ch)) S.tried.push(S.ch);
      draw();
      const n = kindsWith(c, S.ch).length;
      api.emit('grouped:' + S.ch); api.emit(n === 1 ? 'one-kind' : 'mixed'); if (S.tried.length === c.characters.length) api.emit('tried:all');
      api.record(api.t(CHAR[S.ch]) + ': ' + n);
      const f = root.querySelector(`[data-key="${key}"]`); if (f) f.focus({ preventScroll: true });
    };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'groupby', css, validate, keys, mount, demo: { organisms: ['lion', 'bat', 'pigeon', 'fish', 'housefly', 'mango'], characters: ['hair', 'fly', 'backbone'] },
    meta: { id: 'groupby', colour: '#0F766E', tier: 'medium', name: t2('Group by a character', 'लक्षण से समूह'), about: t2('Pick a character, watch organisms split, and test whether it gathers close relatives.', 'एक लक्षण चुनो, जीवों को बँटते देखो, और परखो कि क्या वह क़रीबी रिश्तेदारों को जोड़ता है।'), subjects: 'biology 11 (classification, animal kingdom), science 6–9', config: '{ organisms: [id ×4–9], characters: [id ×2–6] } organisms: ' + Object.keys(ORG).join(', ') + '; characters: ' + Object.keys(CHAR).join(', '), targets: ['char:<id>'], events: ['grouped:<id>', 'one-kind', 'mixed', 'tried:all'], notes: 'Group membership and kinds come from the fixed feature table.' },
  });
})();
