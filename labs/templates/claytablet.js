// Template: Clay tablet. The child is the record keeper of a temple store. A delivery arrives; the child presses the
// sign for the goods on a wet tablet, adds one mark for each item, and lays the tablet in the sun. A dry tablet cannot
// take another mark, so every new delivery needs a new tablet. The signs and marks are simple stand-ins drawn for this
// lab, not real cuneiform, and the screen says so. Config:
//   { deliveries: [{ id, good: 'ox'|'fish'|'grain'|'bread', count: 1–9 }] (2–5) }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const ID = /^[a-z][a-z0-9]{0,11}$/;
  const GOODS = {
    ox: { name: t2('ox', 'बैल'), many: t2('oxen', 'बैल'), sign: '<path d="M-18-14 Q-16-2-7-3 L7-3 Q16-2 18-14 M-8-3 L-6 12 L0 18 L6 12 L8-3" />' },
    fish: { name: t2('fish', 'मछली'), many: t2('fish', 'मछलियाँ'), sign: '<path d="M-18 0 Q-4-14 12 0 Q-4 14-18 0 Z M12 0 L20-9 L20 9 Z M-10-2 h1" />' },
    grain: { name: t2('basket of grain', 'अनाज की टोकरी'), many: t2('baskets of grain', 'अनाज की टोकरियाँ'), sign: '<path d="M0 18 L0-16 M0-10 L-9-18 M0-10 L9-18 M0 0 L-9-8 M0 0 L9-8 M0 10 L-9 2 M0 10 L9 2" />' },
    bread: { name: t2('loaf of bread', 'रोटी'), many: t2('loaves of bread', 'रोटियाँ'), sign: '<path d="M-17 10 Q-17-14 0-14 Q17-14 17 10 Z M-6-6 v8 M6-6 v8" />' },
  };

  function validate(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    Object.keys(c).forEach((k) => { if (k !== 'deliveries') e.push('unknown key: ' + k); });
    const d = Array.isArray(c.deliveries) ? c.deliveries : [];
    if (d.length < 2 || d.length > 5) e.push('deliveries: 2 to 5');
    const ids = new Set();
    d.forEach((x, i) => {
      if (!x || !ID.test(String(x.id || '')) || ids.has(x.id)) e.push(`delivery ${i + 1}: a new short lowercase id is needed`);
      else ids.add(x.id);
      if (!x || !GOODS[x.good]) e.push(`delivery ${i + 1}: good must be ${Object.keys(GOODS).join(', ')}`);
      if (!x || !Number.isInteger(x.count) || x.count < 1 || x.count > 9) e.push(`delivery ${i + 1}: count must be 1 to 9`);
    });
    return e;
  }

  function keys(c) {
    const d = (c && c.deliveries) || [];
    return {
      targets: Object.keys(GOODS).map((g) => 'sign:' + g).concat('press', 'smooth', 'sun', d.map((_, i) => 'tablet:' + i), 'reset'),
      events: d.flatMap((x) => ['signed:' + x.id, 'counted:' + x.id, 'dried:' + x.id]).concat('refused', 'done'),
    };
  }

  const css = `
.claytablet > * { flex: 0 0 auto; }
.claytablet { display: flex; flex-direction: column; gap: 12px; padding: 12px; align-items: stretch; }
.claytablet p { margin: 0; }
.claytablet-ask { font-weight: 700; font-size: 17px; }
.claytablet svg.claytablet-big { width: 100%; max-width: 320px; height: auto; align-self: center; }
.claytablet-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.claytablet button { min-height: 48px; min-width: 56px; border-radius: 12px; border: 2px solid #C2410C; background: #FFFDF9; color: #1C1B1A; font-weight: 800; font-size: 15px; padding: 4px 12px; cursor: pointer; }
.claytablet button svg { width: 44px; height: 40px; display: block; margin: 0 auto; }
.claytablet button[aria-pressed="true"] { background: #FBF1D3; }
.claytablet-shelf button { border-color: #1C1B1A; background: #E7E1D6; }
.claytablet-note { padding: 10px 12px; border-radius: 12px; background: #E3EEF9; color: #1C1B1A; font-weight: 600; }
.claytablet-small { font-size: 13px; }
`;

  function mount(root, c, api) {
    const t = (en, hi) => api.t({ en, hi });
    const d = c.deliveries;
    let S;
    const fresh = () => ({ i: 0, sign: null, n: 0, shelf: [], msg: null });
    S = fresh();
    const mark = (k) => `<ellipse cx="${60 + (k % 5) * 50}" cy="${108 + Math.floor(k / 5) * 30}" rx="7" ry="11" fill="#C2410C"/>`;
    const sign = (g, x, y) => `<g transform="translate(${x} ${y})" fill="none" stroke="#1C1B1A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${GOODS[g].sign}</g>`;
    const need = (x) => `${x.count} ${api.t(x.count === 1 ? GOODS[x.good].name : GOODS[x.good].many)}`;
    function draw() {
      const x = d[S.i];
      const tablet = `<svg class="claytablet-big" viewBox="0 0 320 170" role="img" aria-label="${esc(t('Clay tablet', 'मिट्टी की पट्टिका'))}: ${esc(S.sign ? api.t(GOODS[S.sign].name) : '')} ${S.n}"><rect x="14" y="8" width="292" height="154" rx="30" fill="${x ? '#FBF1D3' : '#E7E1D6'}" stroke="#C2410C" stroke-width="3"/>${S.sign ? sign(S.sign, 160, 48) : ''}${Array.from({ length: S.n }, (_, k) => mark(k)).join('')}</svg>`;
      root.innerHTML = `<div class="claytablet"><p class="claytablet-ask">${x ? `${esc(t('A delivery reaches the temple store', 'मंदिर के गोदाम में सामान पहुँचा'))}: ${esc(need(x))}` : esc(t('Every delivery is recorded, each on its own tablet.', 'हर खेप दर्ज हो गई, हर एक अपनी अलग पट्टिका पर।'))}</p>
        ${x ? tablet : ''}
        ${x ? `<div class="claytablet-row" role="group" aria-label="${esc(t('Signs', 'चिह्न'))}">${Object.keys(GOODS).map((g) => `<button type="button" data-key="sign:${g}" aria-pressed="${S.sign === g}"><svg viewBox="-24 -22 48 44" aria-hidden="true">${sign(g, 0, 0)}</svg>${esc(api.t(GOODS[g].name))}</button>`).join('')}</div>
        <div class="claytablet-row"><button type="button" data-key="press">${esc(t('Press one mark', 'एक निशान दबाओ'))}</button><button type="button" data-key="smooth">${esc(t('Smooth the clay', 'मिट्टी चिकनी करो'))}</button><button type="button" data-key="sun">${esc(t('Dry in the sun', 'धूप में सुखाओ'))}</button></div>` : ''}
        ${S.shelf.length ? `<div class="claytablet-row claytablet-shelf" role="group" aria-label="${esc(t('Dry tablets', 'सूखी पट्टिकाएँ'))}">${S.shelf.map((y, i) => `<button type="button" data-key="tablet:${i}"><svg viewBox="-24 -22 48 44" aria-hidden="true">${sign(y.good, 0, 0)}</svg>${y.count} · ${esc(t('dry', 'सूखी'))}</button>`).join('')}</div>` : ''}
        <p class="claytablet-note" aria-live="polite">${esc(S.msg ? api.t(S.msg) : t('Choose the sign for the goods, then press one mark for each item.', 'सामान का चिह्न चुनो, फिर हर चीज़ के लिए एक निशान दबाओ।'))}</p>
        <div class="claytablet-row"><button type="button" data-key="reset">${esc(t('Start again', 'फिर से शुरू करो'))}</button></div>
        <p class="claytablet-small">${esc(t('These signs are simple drawings made for this lab. Real scribes used many special signs for goods and numbers.', 'ये चिह्न इस लैब के लिए बनाए गए सरल चित्र हैं। असली लिपिक सामान और संख्याओं के बहुत से ख़ास चिह्न इस्तेमाल करते थे।'))}</p></div>`;
    }
    function onClick(ev) {
      const b = ev.target.closest('[data-key]');
      if (!b || !root.contains(b)) return;
      const k = b.getAttribute('data-key');
      if (!api.allowed(k)) { api.nudge(k); return; }
      const x = d[S.i];
      let event = null;
      if (k === 'reset') S = fresh();
      else if (k.startsWith('tablet:')) { S.msg = t('This tablet is dry and hard. No new mark can be pressed on it. A new record needs a new tablet.', 'यह पट्टिका सूखकर सख़्त हो गई है। इस पर नया निशान नहीं दब सकता। नए हिसाब के लिए नई पट्टिका चाहिए।'); event = 'refused'; }
      else if (!x) return;
      else if (k.startsWith('sign:')) {
        S.sign = k.slice(5);
        if (S.sign === x.good) { S.msg = t('Right sign. Now one mark for each item.', 'सही चिह्न। अब हर चीज़ के लिए एक निशान।'); event = 'signed:' + x.id; }
        else S.msg = t('That sign names other goods. Read the delivery again.', 'यह चिह्न किसी और सामान का है। खेप फिर से पढ़ो।');
      } else if (k === 'press') {
        if (S.n >= 10) return;
        S.n += 1;
        S.msg = t(`Marks on the tablet: ${S.n}.`, `पट्टिका पर निशान: ${S.n}।`);
        if (S.n === x.count) event = 'counted:' + x.id;
      } else if (k === 'smooth') { S.sign = null; S.n = 0; S.msg = t('The clay is wet, so you can smooth it and start again.', 'मिट्टी गीली है, इसलिए चिकना करके फिर से लिख सकते हो।'); }
      else if (k === 'sun') {
        if (S.sign !== x.good || S.n !== x.count) S.msg = t('Check before it dries: the sign and the number of marks must match the delivery.', 'सूखने से पहले जाँचो: चिह्न और निशानों की गिनती खेप से मिलनी चाहिए।');
        else {
          S.shelf.push({ good: x.good, count: x.count }); S.i += 1; S.sign = null; S.n = 0;
          S.msg = t('The sun hardens the clay. This record can now be kept. Tap it and try to add to it.', 'धूप ने मिट्टी सख़्त कर दी। अब यह हिसाब संभालकर रखा जा सकता है। इसे दबाकर इसमें कुछ जोड़ने की कोशिश करो।');
          api.record(`recorded ${x.count} ${x.good} on a tablet`);
          event = 'dried:' + x.id;
        }
      }
      draw();
      if (event) api.emit(event);
      if (event && event.startsWith('dried:') && S.i >= d.length) { api.emit('done'); api.celebrate(); }
    }
    root.addEventListener('click', onClick);
    draw();
    return { destroy() { root.removeEventListener('click', onClick); root.innerHTML = ''; } };
  }

  const demo = { deliveries: [{ id: 'd1', good: 'ox', count: 3 }, { id: 'd2', good: 'fish', count: 5 }] };

  NCA_T.register({
    id: 'claytablet', css, validate, keys, mount, demo,
    meta: {
      id: 'claytablet', colour: '#C2410C', tier: 'medium', name: t2('Clay tablet', 'मिट्टी की पट्टिका'),
      about: t2('Record deliveries on wet clay, then dry it and see why each record needs its own tablet.', 'गीली मिट्टी पर खेप दर्ज करो, सुखाओ और देखो कि हर हिसाब को अलग पट्टिका क्यों चाहिए।'),
      subjects: 'history 6–12, accountancy (record keeping)',
      config: "{ deliveries: [{ id, good: 'ox'|'fish'|'grain'|'bread', count: 1–9 }] (2–5) }",
      targets: ['sign:<good>', 'press', 'smooth', 'sun', 'tablet:<i>', 'reset'], events: ['signed:<id>', 'counted:<id>', 'dried:<id>', 'refused', 'done'],
      notes: 'Signs are stand-in drawings, not real cuneiform.',
    },
  });
})();
