// Template: Sketch map. A simple hand-drawn map of one region with lettered pins. A clue is asked, the child picks the
// pin that answers it, and the pin's name appears on the map with a line saying why. The geography (coasts, rivers,
// places, zones) lives here in longitude and latitude, so a lab can only choose among true positions. No political
// boundaries are drawn at all. Positions are approximate and the map says so. Config:
//   { map: 'west-asia', pins: [spot id] (3–6, far enough apart to read),
//     rounds: [{ ask: {en,hi}, answer: spot id, why: {en,hi} }] (2–8) }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const isBi = (x) => x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && x.en.trim() && x.hi.trim();

  const MAPS = {
    'west-asia': {
      box: { w: 30.5, e: 52, s: 28, n: 39.5 },
      land: [
        { kind: 'sea', name: t2('Mediterranean Sea', 'भूमध्य सागर'), at: [33.9, 33], pts: [[30.5, 36.2], [32, 36.1], [34.5, 36.7], [36.1, 36.6], [35.9, 35], [35.5, 33.6], [34.9, 32.2], [34.2, 31.3], [32.3, 31.2], [30.5, 31.3]] },
        { kind: 'island', pts: [[32.3, 35.1], [33, 34.6], [34, 35], [34.6, 35.7], [33.6, 35.4], [32.9, 35.4]] },
        { kind: 'sea', name: t2('Gulf', 'खाड़ी'), at: [50.2, 28.6], pts: [[47.9, 30.2], [48.7, 30.3], [50, 29.4], [51, 28.7], [52, 28.1], [52, 28], [48.6, 28], [48.4, 28.9], [47.8, 29.6]] },
      ],
      rivers: {
        euphrates: [[38.6, 39.1], [38.8, 37.6], [38, 36.9], [38.3, 36], [39, 35.9], [40.1, 35.35], [40.9, 34.55], [42, 34.4], [43.3, 33.4], [44.4, 32.55], [45.3, 31.45], [46.4, 30.95], [47.6, 30.9], [48.3, 30.25]],
        tigris: [[39.6, 38.4], [41.2, 37.4], [42.6, 37], [43.15, 36.35], [43.6, 35.2], [44, 34.3], [44.4, 33.35], [45.8, 32.5], [46.9, 31.8], [47.6, 30.9]],
      },
      // modern area names as plain words, for bearings; no borders
      words: [[t2('TURKEY', 'तुर्की'), 34.5, 38.6], [t2('SYRIA', 'सीरिया'), 38.4, 34.6], [t2('IRAN', 'ईरान'), 49.6, 34.6]],
      spots: {
        ne: { kind: 'zone', at: [45.4, 36.2], rx: 1.9, ry: 1.3, fill: '#E4F3EA', name: t2('North-east: plains and mountains', 'उत्तर-पूर्व: मैदान और पहाड़') },
        steppe: { kind: 'zone', at: [41, 35.8], rx: 2, ry: 0.9, fill: '#FBF1D3', name: t2('Northern steppe: herding', 'उत्तरी स्टेपी: पशुपालन') },
        south: { kind: 'zone', at: [45.5, 31.6], rx: 2.2, ry: 1.3, fill: '#FBE6E3', name: t2('Southern desert: first cities', 'दक्षिणी रेगिस्तान: पहले शहर') },
        euphrates: { kind: 'river', at: [38.2, 36.3], name: t2('Euphrates', 'फ़रात') },
        tigris: { kind: 'river', at: [43.75, 34.9], name: t2('Tigris', 'दजला') },
        uruk: { kind: 'city', at: [45.64, 31.32], name: t2('Uruk', 'उरुक') },
        ur: { kind: 'city', at: [46.1, 30.95], name: t2('Ur', 'उर') },
        abusalabikh: { kind: 'city', at: [45.05, 32.25], name: t2('Abu Salabikh', 'अबू सलाबीख') },
        babylon: { kind: 'city', at: [44.42, 32.54], name: t2('Babylon', 'बेबीलोन') },
        mari: { kind: 'city', at: [40.89, 34.55], name: t2('Mari', 'मारी') },
        nineveh: { kind: 'city', at: [43.16, 36.36], name: t2('Nineveh', 'निनेवे') },
        susa: { kind: 'city', at: [48.26, 32.19], name: t2('Susa', 'सूसा') },
        cyprus: { kind: 'island', at: [33.3, 35.05], name: t2('Cyprus (Alashiya)', 'साइप्रस (अलाशिया)') },
      },
    },
  };
  const W = 360, H = 250;
  const xy = (m, p) => [((p[0] - m.box.w) / (m.box.e - m.box.w)) * W, ((m.box.n - p[1]) / (m.box.n - m.box.s)) * H];
  const MIN_GAP = 24; // closest two pins may sit, in map units

  function validate(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    Object.keys(c).forEach((k) => { if (!['map', 'pins', 'rounds'].includes(k)) e.push('unknown key: ' + k); });
    const m = MAPS[c.map];
    if (!m) return e.concat('map must be one of: ' + Object.keys(MAPS).join(', '));
    const pins = Array.isArray(c.pins) ? c.pins : [];
    if (pins.length < 3 || pins.length > 6) e.push('pins: 3 to 6 spot ids');
    if (new Set(pins).size !== pins.length) e.push('pins: no repeats');
    pins.forEach((p) => { if (!m.spots[p]) e.push('unknown spot: ' + p); });
    pins.forEach((p, i) => pins.slice(i + 1).forEach((q) => {
      if (!m.spots[p] || !m.spots[q]) return;
      const a = xy(m, m.spots[p].at), b = xy(m, m.spots[q].at);
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < MIN_GAP) e.push(`pins ${p} and ${q} are too close to tell apart`);
    }));
    const r = Array.isArray(c.rounds) ? c.rounds : [];
    if (r.length < 2 || r.length > 8) e.push('rounds: 2 to 8');
    r.forEach((x, i) => {
      if (!x || !isBi(x.ask) || !isBi(x.why)) e.push(`round ${i + 1}: ask and why need en and hi`);
      if (!x || !pins.includes(x.answer)) e.push(`round ${i + 1}: answer must be one of the pins`);
    });
    return e;
  }

  function keys(c) {
    return { targets: ((c && c.pins) || []).map((p) => 'spot:' + p).concat('reset'), events: ((c && c.pins) || []).map((p) => 'found:' + p).concat('missed', 'done') };
  }

  const css = `
.sketchmap > * { flex: 0 0 auto; }
.sketchmap { display: flex; flex-direction: column; gap: 12px; padding: 12px; }
.sketchmap svg { flex: 0 0 auto; aspect-ratio: 360 / 250; max-height: none; width: 100%; height: auto; max-width: 620px; align-self: center; border: 1.5px solid #E7E1D6; border-radius: 12px; background: #FFFDF9; }
.sketchmap-ask { font-weight: 700; font-size: 17px; margin: 0; }
.sketchmap-row { display: flex; flex-wrap: wrap; gap: 8px; }
.sketchmap button { min-height: 48px; min-width: 56px; border-radius: 999px; border: 2px solid #0F766E; background: #FFFDF9; color: #1C1B1A; font-weight: 800; font-size: 16px; padding: 0 16px; cursor: pointer; }
.sketchmap button[data-found="1"] { background: #E4F3EA; }
.sketchmap-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: #E3EEF9; color: #1C1B1A; font-weight: 600; }
.sketchmap-note.no { background: #FBE6E3; }
.sketchmap-small { margin: 0; font-size: 13px; color: var(--ink-2, #1C1B1A); }
`;

  function mount(root, c, api) {
    const m = MAPS[c.map];
    const t = (en, hi) => api.t({ en, hi });
    const S = { i: 0, found: [], msg: null, ok: true };
    const letter = (p) => String.fromCharCode(65 + c.pins.indexOf(p));
    const path = (pts, close) => pts.map((p, i) => (i ? 'L' : 'M') + xy(m, p).map((v) => v.toFixed(1)).join(' ')).join(' ') + (close ? ' Z' : '');
    const word = (x, y, s, o = '') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" fill="#1C1B1A" font-size="13" paint-order="stroke" stroke="#FFFDF9" stroke-width="3" ${o}>${esc(s)}</text>`;
    function svg() {
      const zones = Object.values(m.spots).filter((s) => s.kind === 'zone').map((s) => { const [x, y] = xy(m, s.at); return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(s.rx / (m.box.e - m.box.w) * W).toFixed(1)}" ry="${(s.ry / (m.box.n - m.box.s) * H).toFixed(1)}" fill="${s.fill}" stroke="#E7E1D6"/>`; }).join('');
      const land = m.land.map((l) => `<path d="${path(l.pts, true)}" fill="${l.kind === 'sea' ? '#E3EEF9' : '#FFFDF9'}" stroke="#0369A1" stroke-width="1"/>`).join('');
      const rivers = Object.values(m.rivers).map((r) => `<path d="${path(r)}" fill="none" stroke="#0369A1" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`).join('');
      const words = m.words.map(([n, lon, lat]) => { const [x, y] = xy(m, [lon, lat]); return word(x, y, api.t(n), 'font-weight="700"'); }).join('')
        + ['euphrates', 'tigris'].filter((r) => !c.pins.includes(r) || S.found.includes(r)).map((r) => { const [x, y] = xy(m, m.spots[r].at), dx = r === 'tigris' ? 24 : -26; return word(x + dx, y + (c.pins.includes(r) ? -14 : 0), api.t(m.spots[r].name), 'font-style="italic"'); }).join('')
        + m.land.filter((l) => l.name).map((l) => { const [x, y] = xy(m, l.at); return word(x, y, api.t(l.name), 'font-style="italic"'); }).join('');
      const pins = c.pins.map((p) => { const [x, y] = xy(m, m.spots[p].at), got = S.found.includes(p); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="10" fill="${got ? '#0F766E' : '#E8702A'}" stroke="#FFFDF9" stroke-width="2"/><text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="800" fill="${got ? '#FFFDF9' : '#1C1B1A'}">${letter(p)}</text>`; }).join('');
      return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t('Sketch map with lettered pins', 'अक्षर वाली पिन के साथ रेखा-नक्शा'))}">${zones}${land}${rivers}${words}${pins}</svg>`;
    }
    function draw() {
      const done = S.i >= c.rounds.length, r = c.rounds[S.i];
      const names = S.found.map((p) => `${letter(p)} = ${api.t(m.spots[p].name)}`).join(' · ');
      root.innerHTML = `<div class="sketchmap"><p class="sketchmap-ask">${done ? esc(t('All found. Read the names under the map.', 'सब मिल गए। नक्शे के नीचे नाम पढ़ो।')) : `${S.i + 1}/${c.rounds.length}. ${esc(api.t(r.ask))}`}</p>${svg()}
        <p class="sketchmap-small">${esc(t('Sketch map. Places are approximate. No borders are drawn.', 'रेखा-नक्शा। जगहें अंदाज़े से हैं। कोई सीमा नहीं खींची गई।'))}</p>
        <div class="sketchmap-row" role="group" aria-label="${esc(t('Pins', 'पिन'))}">${c.pins.map((p) => `<button type="button" data-key="spot:${p}" data-found="${S.found.includes(p) ? 1 : 0}">${letter(p)}</button>`).join('')}<button type="button" data-key="reset">${esc(t('Start again', 'फिर से शुरू करो'))}</button></div>
        ${names ? `<p class="sketchmap-small"><b>${esc(names)}</b></p>` : ''}
        <p class="sketchmap-note ${S.ok ? '' : 'no'}" aria-live="polite">${esc(S.msg ? api.t(S.msg) : t('Read the clue, look at the map, then tap a letter.', 'सुराग पढ़ो, नक्शा देखो, फिर एक अक्षर दबाओ।'))}</p></div>`;
    }
    function onClick(ev) {
      const b = ev.target.closest('[data-key]');
      if (!b || !root.contains(b)) return;
      const k = b.getAttribute('data-key');
      if (!api.allowed(k)) { api.nudge(k); return; }
      if (k === 'reset') { S.i = 0; S.found = []; S.msg = null; S.ok = true; draw(); return; }
      const p = k.slice(5), r = c.rounds[S.i];
      if (!r) return;
      if (p !== r.answer) { S.ok = false; S.msg = t('Not this pin. Look at the map and the clue again.', 'यह पिन नहीं। नक्शा और सुराग फिर से देखो।'); draw(); api.emit('missed'); return; }
      S.ok = true; S.msg = r.why; if (!S.found.includes(p)) S.found.push(p); S.i += 1;
      api.record(`found ${p} on the sketch map`);
      draw(); api.emit('found:' + p);
      if (S.i >= c.rounds.length) { api.emit('done'); api.celebrate(); }
    }
    root.addEventListener('click', onClick);
    draw();
    return { destroy() { root.removeEventListener('click', onClick); root.innerHTML = ''; } };
  }

  const demo = { map: 'west-asia', pins: ['steppe', 'south', 'ne'], rounds: [
    { ask: t2('Where did the first cities grow?', 'पहले शहर कहाँ बसे?'), answer: 'south', why: t2('In the southern desert, watered by the two rivers.', 'दक्षिणी रेगिस्तान में, जहाँ दो नदियों का पानी था।') },
    { ask: t2('Where did herding pay more than farming?', 'कहाँ खेती से ज़्यादा पशुपालन फ़ायदेमंद था?'), answer: 'steppe', why: t2('On the steppe in the north.', 'उत्तर की स्टेपी पर।') }] };

  NCA_T.register({
    id: 'sketchmap', css, validate, keys, mount, demo,
    meta: {
      id: 'sketchmap', colour: '#0F766E', tier: 'medium', name: t2('Sketch map', 'रेखा-नक्शा'),
      about: t2('Answer clues by picking lettered pins on a simple borderless sketch map.', 'बिना सीमा वाले सरल रेखा-नक्शे पर अक्षर वाली पिन चुनकर सुराग हल करो।'),
      subjects: 'history 6–12, geography 6–12',
      config: "{ map: 'west-asia', pins: [spot id ×3–6], rounds: [{ ask: {en,hi}, answer: pin id, why: {en,hi} }] (2–8) }. Spot ids: " + Object.keys(MAPS['west-asia'].spots).join(', '),
      targets: ['spot:<id>', 'reset'], events: ['found:<id>', 'missed', 'done'],
      notes: 'Approximate positions; no political boundaries are drawn.',
    },
  });
})();
