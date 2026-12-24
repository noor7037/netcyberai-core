// Template: Fermenter growth curve. A drawn fermenter and a graph of microbe numbers. The child taps the lid and the
// heater on the drawing and drags two sliders (food, time). The numbers follow one stated rule: in warmth every live
// microbe doubles each hour (in cold, every two hours) as long as food is left, each new microbe uses one unit of
// food, and very high heat kills them. With the lid open, unwanted microbes get in and share the food. Config:
//   { rule: {en,hi}, microbe: {en,hi}, food: {en,hi}, foods: [4 rising amounts], start: index into foods }
(function () {
  const { esc } = window.NCA_LIB;
  const DEV = /[\u0900-\u097F]/;
  const isBi = (x) => !!x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && !!x.en.trim() && DEV.test(x.hi);
  const HOURS = 8;
  // Numbers at every hour from 0 to 8: your microbes, the unwanted ones and the food left.
  function run(food, temp, open) {
    let you = temp === 'hot' ? 0 : 1, bad = temp === 'hot' || !open ? 0 : 1, left = food;
    const out = [{ you, bad, left }];
    for (let h = 1; h <= HOURS; h++) {
      if (temp === 'warm' || (temp === 'cold' && h % 2 === 0)) {
        const want = you + bad, got = Math.min(want, left);
        if (want) { const mine = Math.round(got * you / want); you += mine; bad += got - mine; left -= got; }
      }
      out.push({ you, bad, left });
    }
    return out;
  }

  function validate(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object { rule, microbe, food, foods, start }'];
    Object.keys(c).forEach((k) => { if (!['rule', 'microbe', 'food', 'foods', 'start'].includes(k)) e.push('unknown key: ' + k); });
    ['rule', 'microbe', 'food'].forEach((k) => { if (!isBi(c[k])) e.push(k + ': {en, hi} needed'); });
    const f = c.foods;
    if (!Array.isArray(f) || f.length !== 4 || f.some((v, i) => !Number.isInteger(v) || v < 1 || v > 127 || (i && v <= f[i - 1]))) e.push('foods: 4 rising whole numbers from 1 to 127');
    if (!(Number.isInteger(c.start) && c.start >= 0 && c.start < 4)) e.push('start: 0 to 3');
    return e;
  }

  function keys(c) {
    const events = ['reset', 'level', 'none'];
    ((c && c.foods) || []).forEach((v) => events.push('food:' + v));
    ['cold', 'warm', 'hot'].forEach((x) => events.push('temp:' + x));
    ['open', 'closed'].forEach((x) => events.push('lid:' + x));
    for (let h = 0; h <= HOURS; h++) events.push('hour:' + h);
    for (let n = 0; n <= 128; n++) events.push('count:' + n);
    return { targets: ['lid', 'heater', 'food', 'hour', 'reset'], events };
  }

  const css = `
.gv-wrap { display: flex; flex-direction: column; gap: 10px; padding: 10px; color: var(--ink, #1C1B1A); }
.gv-wrap > * { flex: 0 0 auto; }
.gv-rule { margin: 0; padding: 10px 12px; border-radius: 12px; background: #E3EEF9; color: #1C1B1A; font-weight: 600; line-height: 1.5; }
.gv-svg { width: 100%; max-width: 560px; height: auto; margin: 0 auto; display: block; background: #FFFDF9; border-radius: 16px; touch-action: manipulation; }
.gv-svg text { fill: #1C1B1A; font-weight: 700; text-anchor: middle; }
.gv-hit { cursor: pointer; }
.gv-hit:focus-visible .gv-box, .gv-hit:hover .gv-box { stroke: #E8702A; stroke-width: 3; }
.gv-sl { display: block; font-weight: 800; }
.gv-sl input { width: 100%; min-height: 44px; accent-color: #C2410C; }
.gv-out { margin: 0; padding: 12px; border-radius: 12px; background: var(--sunk, #F4EFE7); font-weight: 700; line-height: 1.55; }
.gv-wrap button { min-height: 44px; align-self: flex-start; border-radius: 14px; border: 2px solid var(--line, #E7E1D6); background: var(--surface, #FFFDF9); color: var(--ink, #1C1B1A); padding: 6px 14px; font: inherit; font-weight: 700; cursor: pointer; }
.gv-bub { animation: gv-bub 2.4s linear infinite; }
@keyframes gv-bub { to { transform: translateY(-22px); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .gv-bub { animation: none; } }
`;

  function mount(root, config, api) {
    const t = (en, hi) => api.t({ en, hi });
    const fresh = () => ({ fi: config.start, temp: 'warm', open: false, hour: 0 });
    let st = fresh(), dead = false;
    const data = () => run(config.foods[st.fi], st.temp, st.open);
    const hit = (key, label, inner) => `<g class="gv-hit" role="button" tabindex="0" data-key="${key}" aria-label="${esc(label)}">${inner}</g>`;
    const tempWord = () => ({ cold: t('cold', 'ठंडा'), warm: t('warm', 'गुनगुना'), hot: t('very hot', 'बहुत गरम') })[st.temp];

    function scene() {
      const d = data(), now = d[st.hour], max = Math.max(...config.foods) + 1;
      // tank
      const lid = hit('lid', t('Tank lid', 'टंकी का ढक्कन'), `<rect class="gv-box" x="70" y="4" width="220" height="44" rx="10" fill="#F4EFE7" stroke="#E7E1D6"/>
${st.open ? '<path d="M104 40l26 -30" stroke="#4B5563" stroke-width="10" stroke-linecap="round"/>' : '<path d="M104 40h152" stroke="#4B5563" stroke-width="10" stroke-linecap="round"/>'}
<text x="180" y="27" font-size="13">${esc(st.open ? t('lid open', 'ढक्कन खुला') : t('lid closed', 'ढक्कन बंद'))}</text>`);
      let tank = `<path d="M104 50v112q0 18 18 18h116q18 0 18 -18V50" fill="#E3EEF9" stroke="#0369A1" stroke-width="3"/>`;
      const level = 56 * now.left / max;
      tank += `<rect x="108" y="${176 - level}" width="144" height="${level}" fill="#FBF1D3"/>`;
      const dot = (i, col, fill, off) => { const k = i + off, x = 114 + Math.round((k * 0.618034 % 1) * 122), y = 60 + Math.round((k * 0.414214 % 1) * 108); return `<rect x="${x}" y="${y}" width="11" height="6" rx="3" fill="${fill}" stroke="${col}" stroke-width="1.5"/>`; };
      for (let i = 0; i < Math.min(now.you, 64); i++) tank += dot(i, '#0F766E', '#E4F3EA', 0);
      for (let i = 0; i < Math.min(now.bad, 64); i++) tank += dot(i, '#B42318', '#FBE6E3', 61);
      if (now.left && now.you && st.hour) tank += [130, 180, 226].map((x, i) => `<circle class="gv-bub" cx="${x}" cy="${150 - i * 14}" r="4" fill="#FFFDF9" stroke="#0369A1"/>`).join('');
      const flame = st.temp === 'cold' ? '<path d="M180 188v26M169 194l22 14M191 194l-22 14" stroke="#0369A1" stroke-width="3"/>'
        : `<path d="M180 ${st.temp === 'hot' ? 184 : 196}q${st.temp === 'hot' ? 22 : 12} 18 0 ${st.temp === 'hot' ? 30 : 18}q-${st.temp === 'hot' ? 22 : 12} -12 0 -${st.temp === 'hot' ? 30 : 18}z" fill="#E8702A" stroke="#C2410C" stroke-width="2"/>`;
      const heater = hit('heater', t('Temperature', 'तापमान'), `<rect class="gv-box" x="104" y="182" width="152" height="52" rx="10" fill="#FFF6EC" stroke="#E7E1D6"/>${flame}<text x="228" y="213" font-size="13">${esc(tempWord())}</text>`);
      const side = `<text x="50" y="96" font-size="12">${esc(api.t(config.microbe))}</text><text x="50" y="120" font-size="20" style="fill:#0F766E">${now.you}</text>`
        + (st.open ? `<text x="50" y="146" font-size="12">${esc(t('unwanted', 'अनचाहे'))}</text><text x="50" y="170" font-size="20" style="fill:#B42318">${now.bad}</text>` : '')
        + `<text x="310" y="96" font-size="12">${esc(api.t(config.food))}</text><text x="310" y="120" font-size="20" style="fill:#C2410C">${now.left}</text>`;
      // graph
      const X = (h) => 46 + h * 37, Y = (n) => 390 - n * 132 / max;
      let g = `<path d="M46 250V390H346" fill="none" stroke="#1C1B1A" stroke-width="2"/><text x="190" y="424" font-size="12">${esc(t('time in hours', 'समय (घंटे)'))}</text><text x="92" y="250" font-size="12">${esc(t('number', 'गिनती'))}</text>`;
      for (let h = 0; h <= HOURS; h++) g += `<text x="${X(h)}" y="406" font-size="11">${h}</text>`;
      [0, Math.round(max / 2), max].forEach((n) => { g += `<text x="28" y="${Y(n) + 4}" font-size="11">${n}</text>`; });
      const line = (k, col) => `<path d="M${d.slice(0, st.hour + 1).map((p, h) => X(h) + ' ' + Y(p[k])).join('L')}" fill="none" stroke="${col}" stroke-width="3"/>` + d.slice(0, st.hour + 1).map((p, h) => `<circle cx="${X(h)}" cy="${Y(p[k])}" r="4" fill="${col}"/>`).join('');
      if (st.open) g += line('bad', '#B42318');
      g += line('you', '#0F766E');
      return `${lid}${tank}${side}${heater}${g}`;
    }

    function message() {
      const d = data(), now = d[st.hour];
      if (st.temp === 'hot') return t('Very high heat has killed the microbes: nothing grows.', 'बहुत तेज़ गरमी ने सूक्ष्मजीव मार दिए: कुछ नहीं बढ़ता।');
      if (!st.hour) return t('Drag the time slider and watch the tank and the graph.', 'समय वाला स्लाइडर खिसकाओ और टंकी व ग्राफ़ देखो।');
      if (!now.left) return t('The food is used up, so the numbers stop rising.', 'खाना ख़त्म हो गया, इसलिए गिनती बढ़नी रुक गई।');
      if (st.temp === 'cold') return t('In the cold they double only every two hours.', 'ठंड में ये हर दो घंटे में ही दुगने होते हैं।');
      return t('Food is left, so each microbe doubles every hour.', 'खाना बाक़ी है, इसलिए हर सूक्ष्मजीव हर घंटे दुगना होता है।');
    }

    // The sliders are built once, so a drag is never cut off by redrawing.
    function render() {
      root.innerHTML = `<div class="gv-wrap"><p class="gv-rule">${esc(api.t(config.rule))}</p>
<svg class="gv-svg" viewBox="0 0 360 432" role="group" aria-label="${esc(t('Fermenter and growth graph', 'फ़र्मेंटर और बढ़ने का ग्राफ़'))}"></svg>
<label class="gv-sl"><span data-l="hour"></span><input type="range" min="0" max="${HOURS}" step="1" value="${st.hour}" data-key="hour"></label>
<label class="gv-sl"><span data-l="food"></span><input type="range" min="0" max="3" step="1" value="${st.fi}" data-key="food"></label>
<p class="gv-out" aria-live="polite"></p><button type="button" data-key="reset">${esc(t('Start again', 'फिर से शुरू करो'))}</button></div>`;
      paint();
    }
    function paint() {
      const svg = root.querySelector('.gv-svg');
      const active = svg.contains(document.activeElement) ? document.activeElement.getAttribute('data-key') : null;
      svg.innerHTML = scene();
      root.querySelector('[data-l="hour"]').textContent = t('Time: ', 'समय: ') + st.hour + t(' h', ' घंटे');
      root.querySelector('[data-l="food"]').textContent = t('Food put in: ', 'डाला गया खाना: ') + config.foods[st.fi];
      root.querySelector('.gv-out').textContent = message();
      if (active) { const el = svg.querySelector('[data-key="' + active + '"]'); if (el) el.focus({ preventScroll: true }); }
    }
    function report(first) {
      const d = data(), now = d[st.hour];
      api.record(api.t(config.microbe) + ' ' + now.you + ' @ ' + st.hour + ' h');
      api.emit(first);
      api.emit('count:' + now.you);
      if (st.hour && !now.left) api.emit('level');
      if (!now.you) api.emit('none');
    }
    function act(k) {
      if (dead) return;
      if (!api.allowed(k)) { api.nudge(k); return; }
      if (k === 'reset') { st = fresh(); render(); api.emit('reset'); return; }
      if (k === 'lid') { st.open = !st.open; paint(); report('lid:' + (st.open ? 'open' : 'closed')); }
      else if (k === 'heater') { st.temp = { warm: 'cold', cold: 'hot', hot: 'warm' }[st.temp]; paint(); report('temp:' + st.temp); }
    }
    const onClick = (ev) => { const b = ev.target.closest('[data-key]'); if (b && b.tagName !== 'INPUT') act(b.getAttribute('data-key')); };
    const onKey = (ev) => { const g = ev.target.closest('g[data-key]'); if (g && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); act(g.getAttribute('data-key')); } };
    const onInput = (ev) => {
      const k = ev.target.getAttribute('data-key');
      if (dead || (k !== 'hour' && k !== 'food')) return;
      if (!api.allowed(k)) { ev.target.value = k === 'hour' ? st.hour : st.fi; api.nudge(k); return; }
      if (k === 'hour') st.hour = +ev.target.value; else st.fi = +ev.target.value;
      paint();
      report(k === 'hour' ? 'hour:' + st.hour : 'food:' + config.foods[st.fi]);
    };
    root.addEventListener('click', onClick);
    root.addEventListener('keydown', onKey);
    root.addEventListener('input', onInput);
    render();
    return { destroy() { dead = true; root.removeEventListener('click', onClick); root.removeEventListener('keydown', onKey); root.removeEventListener('input', onInput); root.innerHTML = ''; } };
  }

  const b = (en, hi) => ({ en, hi });
  NCA_T.register({
    id: 'growthcurve',
    meta: { colour: '#0F766E', tier: 'mid', name: b('Fermenter growth curve', 'फ़र्मेंटर में बढ़ने का ग्राफ़'), about: b('Set food, warmth and the lid, drag the time and watch the growth curve draw itself.', 'खाना, गरमी और ढक्कन तय करो, समय खिसकाओ और बढ़ने का ग्राफ़ बनते देखो।'), subjects: 'biotechnology 11-12, biology 11-12, science 8 (microbes, fermentation)', config: '{ rule, microbe, food, foods: [4], start }', targets: ['lid', 'heater', 'food', 'hour', 'reset'], events: ['hour:<h>', 'food:<n>', 'temp:<t>', 'lid:<state>', 'count:<n>', 'level', 'none'], notes: 'A model, stated on screen: doubling while food lasts.' },
    css, validate, keys, mount,
    demo: {
      rule: b('While food is left and it is warm, every microbe doubles each hour. Each new one uses 1 unit of food.', 'जब तक खाना बाक़ी है और गुनगुना है, हर सूक्ष्मजीव हर घंटे दुगना होता है। हर नया सूक्ष्मजीव खाने की 1 इकाई लेता है।'),
      microbe: b('yeast', 'यीस्ट'), food: b('food left', 'बचा खाना'), foods: [7, 15, 31, 63], start: 1,
    },
  });
})();
