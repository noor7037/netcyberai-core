// Template: Paint over paint. A found rock carries layers of paint. The child paints a test rock layer by layer until its
// crossings look the same. The only rule: paint put on later lies on top. Config:
//   { layers: [2-4 of { id, paint: 'black'|'red'|'white'|'green', motif: 'wavy'|'dancers'|'animal'|'dots'|'grid', name: {en,hi} }] }
//   layers are written oldest first.
(function () {
  const { esc } = window.NCA_LIB;
  const PAINT = { black: '#1C1B1A', red: '#B42318', white: '#FFFDF9', green: '#0F766E' };
  const ID = /^[a-z][a-z0-9-]{0,20}$/;
  const range = (n) => Array.from({ length: n }, (_, i) => i);
  const figure = (x) => `<circle cx="${x}" cy="62" r="7"/><path d="M${x} 70V104M${x} 104l-12 28M${x} 104l12 28M${x - 29} 92L${x} 78L${x + 29} 92"/>`;
  const MOTIF = {
    wavy: range(4).map((i) => `<path d="M24 ${70 + i * 26}q14 -16 28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0"/>`).join(''),
    dancers: range(4).map((i) => figure(84 + i * 58)).join(''),
    animal: '<path d="M92 112C96 78 150 66 214 78L250 62L276 70L262 90L240 96L246 150M214 118L208 152M128 118L118 152M106 112L94 146M92 112C96 126 180 130 240 96M92 108L70 132M252 62q-4 -26 -30 -28M266 64q14 -18 34 -16"/>',
    dots: range(24).map((i) => `<circle cx="${66 + (i % 8) * 32}" cy="${74 + Math.floor(i / 8) * 34}" r="5"/>`).join(''),
    grid: `<path d="M90 56H270V156H90Z${range(5).map((i) => `M${120 + i * 30} 56V156`).join('')}M90 90H270M90 122H270"/>`,
  };
  const isBi = (x) => x && typeof x.en === 'string' && x.en.trim() && typeof x.hi === 'string' && x.hi.trim();
  function validate(c) {
    if (!c || !Array.isArray(c.layers) || c.layers.length < 2 || c.layers.length > 4) return ['layers: 2 to 4 layers, oldest first'];
    const e = [], ids = new Set();
    Object.keys(c).forEach((k) => { if (k !== 'layers') e.push('unknown key: ' + k); });
    c.layers.forEach((l, i) => {
      if (!l || !ID.test(l.id || '') || ids.has(l.id)) e.push(`layers[${i}]: needs its own id`); else ids.add(l.id);
      if (!l || !PAINT[l.paint]) e.push(`layers[${i}]: paint is one of ${Object.keys(PAINT).join(', ')}`);
      if (!l || !MOTIF[l.motif]) e.push(`layers[${i}]: motif is one of ${Object.keys(MOTIF).join(', ')}`);
      if (!l || !isBi(l.name)) e.push(`layers[${i}]: name needs en and hi`);
    });
    return e;
  }
  function keys(c) {
    const ids = ((c && c.layers) || []).map((l) => l.id);
    return { targets: ['wipe', 'paint:*', ...ids.map((i) => 'paint:' + i)], events: ['wiped', 'matched', 'differs', ...ids.map((i) => 'painted:' + i)] };
  }
  const css = `
.ovp { display: flex; flex-direction: column; gap: 10px; padding: 10px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.ovp > * { flex: 0 0 auto; }
.ovp svg { display: block; width: 100%; border-radius: 16px; }
.ovp-fig { margin: 0 auto; width: 100%; max-width: 360px; font-weight: 700; text-align: center; }
.ovp-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.ovp button { min-height: 44px; padding: 6px 14px; border-radius: 14px; border: 2px solid var(--line); background: var(--surface); color: var(--ink); font: inherit; font-weight: 700; cursor: pointer; }
.ovp-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.ovp-note.ok { background: #E4F3EA; color: #1C1B1A; } .ovp-note.no { background: #FBE6E3; color: #1C1B1A; }`;

  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi }));
    const n = c.layers.length;
    // a fixed shuffled order for the buttons, so their place does not give the answer away
    const order = n === 2 ? [1, 0] : n === 3 ? [1, 2, 0] : [2, 0, 3, 1];
    let mine = [], note = '', cls = '';
    const btn = (key, html) => `<button type="button" data-key="${esc(key)}">${html}</button>`;
    const panel = (list, label) => {
      const art = list.map((l) => `<g fill="none" stroke="${PAINT[l.paint]}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">${MOTIF[l.motif]}</g>`).join('');
      return `<figure class="ovp-fig"><figcaption>${label}</figcaption><svg viewBox="0 0 360 200" role="img" aria-label="${label}: ${esc(list.map((l) => api.t(l.name)).join(', ') || api.t({ en: 'bare rock', hi: 'खाली चट्टान' }))}"><rect width="360" height="200" fill="#B7A793"/><path d="M0 38q60 -20 120 -6t130 -10t110 8V0H0ZM0 176q80 -14 150 4t210 -8V200H0Z" fill="#A08F7B"/>${art}</svg></figure>`;
    };
    function draw() {
      root.innerHTML = `<div class="ovp">
        ${panel(c.layers, t('The rock you found', 'जो चट्टान मिली'))}
        ${panel(mine, t('Your test rock', 'तुम्हारी टेस्ट चट्टान'))}
        <div class="ovp-row">${order.map((i) => c.layers[i]).map((l) => btn('paint:' + l.id, t('Paint:', 'लगाओ:') + ' ' + esc(api.t(l.name)))).join('')}${btn('wipe', t('Wipe the test rock', 'टेस्ट चट्टान साफ़ करो'))}</div>
        <p class="ovp-note ${cls}" aria-live="polite">${note || t('Which paint went on first? Paint your test rock and compare the crossings.', 'पहले कौन-सा पेंट लगा? टेस्ट चट्टान पर पेंट करो और काटने वाली जगहें मिलाओ।')}</p></div>`;
    }
    function act(k) {
      const out = [];
      if (k === 'wipe') { mine = []; note = ''; cls = ''; out.push('wiped'); }
      else {
        const l = c.layers.find((x) => 'paint:' + x.id === k);
        if (!l || mine.includes(l)) return;
        mine.push(l); out.push('painted:' + l.id); cls = '';
        note = t('The new paint covers whatever it crosses.', 'नया पेंट जहाँ काटता है, वहाँ पुराने को ढक देता है।');
        if (mine.length === n) {
          if (mine.every((x, i) => x === c.layers[i])) {
            cls = 'ok'; out.push('matched'); api.record(mine.map((x) => api.t(x.name)).join(' → ')); api.celebrate();
            note = t('Your rock matches. So your painting order is the order on the found rock: first painted is at the bottom. It does not tell how many years passed in between.', 'तुम्हारी चट्टान मिल गई। यानी तुम्हारा पेंट करने का क्रम ही मिली चट्टान का क्रम है: जो पहले लगा वह नीचे है। इससे यह पता नहीं चलता कि बीच में कितने साल गए।');
          } else { cls = 'no'; out.push('differs'); note = t('The crossings differ. Look at which colour is on top in the found rock, wipe and try again.', 'काटने वाली जगहें अलग हैं। देखो मिली चट्टान में कौन-सा रंग ऊपर है, साफ़ करो और फिर कोशिश करो।'); }
        }
      }
      draw(); out.forEach((e) => api.emit(e));
      const f = [...root.querySelectorAll('button')].find((x) => x.dataset.key === k); if (f) f.focus({ preventScroll: true });
    }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b) return; const k = b.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; } act(k); };
    root.addEventListener('click', click); draw();
    return { destroy() { root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'overpaint', css, validate, keys, mount,
    demo: { layers: [{ id: 'black', paint: 'black', motif: 'wavy', name: { en: 'Black lines', hi: 'काली लाइनें' } }, { id: 'red', paint: 'red', motif: 'animal', name: { en: 'Red animal', hi: 'लाल जानवर' } }, { id: 'white', paint: 'white', motif: 'dancers', name: { en: 'White dancers', hi: 'सफ़ेद डांसर' } }] },
    meta: {
      id: 'overpaint', colour: '#B42318', tier: 'mid', name: { en: 'Paint over paint', hi: 'पेंट के ऊपर पेंट' },
      about: { en: 'Paint a test rock layer by layer until it matches a found rock with superimposed paint.', hi: 'टेस्ट चट्टान पर परत-दर-परत पेंट करो, जब तक वह पेंट की परतों वाली मिली चट्टान जैसी न हो जाए।' },
      subjects: 'fine art 11–12, history 6–12 (rock art, relative age of layers)',
      config: "{ layers: [2–4 of { id, paint: 'black'|'red'|'white'|'green', motif: 'wavy'|'dancers'|'animal'|'dots'|'grid', name: {en,hi} }] } oldest first",
      targets: ['paint:<id>', 'wipe'], events: ['painted:<id>', 'matched', 'differs', 'wiped'],
      notes: 'Later paint covers earlier paint. The order says nothing about the years in between.',
    },
  });
})();
