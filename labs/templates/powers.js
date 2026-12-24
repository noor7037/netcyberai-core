// Template: Powers of ten. A zoom along the scale of length, mass or time. The slider sets how much the whole view is
// worth (10 to some power); lengths are drawn as circles and masses and times as bars, all to one true scale, so a thing
// grows by ten for every step down. Pick any two things and the lab gives how many orders of magnitude lie between them.
// Order of magnitude follows NCERT Class 11: write a × 10^b; a up to 5 gives b, more than 5 gives b + 1. Config:
//   { quantity: 'length'|'mass'|'time', at?: the starting power (default 0) }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  // [id, value in SI, name]. Typical or measured sizes, rounded.
  const LIB = {
    length: { u: 'm', min: -15, max: 27, items: [
      ['proton', 1.7e-15, t2('Proton', 'प्रोटॉन')], ['atom', 1.06e-10, t2('Hydrogen atom', 'हाइड्रोजन परमाणु')], ['virus', 1e-7, t2('Virus', 'वायरस')], ['cell', 7.5e-6, t2('Red blood cell', 'लाल रक्त कोशिका')],
      ['hair', 7e-5, t2('Width of a hair', 'बाल की मोटाई')], ['rice', 7e-3, t2('Grain of rice', 'चावल का दाना')], ['child', 1.6, t2('A student', 'एक स्टूडेंट')], ['minar', 72.5, t2('Qutub Minar', 'क़ुतुब मीनार')],
      ['everest', 8.85e3, t2('Mount Everest', 'माउंट एवरेस्ट')], ['earth', 1.28e7, t2('Earth', 'पृथ्वी')], ['sun', 1.39e9, t2('Sun', 'सूर्य')], ['orbit', 1.5e11, t2('Earth to Sun', 'पृथ्वी से सूर्य')], ['lightyear', 9.46e15, t2('One light year', 'एक प्रकाश वर्ष')], ['galaxy', 1e21, t2('Our galaxy', 'हमारी आकाशगंगा')]] },
    mass: { u: 'kg', min: -31, max: 31, items: [
      ['electron', 9.11e-31, t2('Electron', 'इलेक्ट्रॉन')], ['proton', 1.67e-27, t2('Proton', 'प्रोटॉन')], ['mosquito', 2.5e-6, t2('Mosquito', 'मच्छर')], ['ball', 0.16, t2('Cricket ball', 'क्रिकेट बॉल')], ['student', 50, t2('A student', 'एक स्टूडेंट')],
      ['elephant', 4e3, t2('Elephant', 'हाथी')], ['moon', 7.35e22, t2('Moon', 'चंद्रमा')], ['earth', 5.97e24, t2('Earth', 'पृथ्वी')], ['sun', 1.99e30, t2('Sun', 'सूर्य')]] },
    time: { u: 's', min: -9, max: 18, items: [
      ['light', 3.3e-9, t2('Light crosses 1 m', 'प्रकाश 1 m पार करे')], ['heartbeat', 0.8, t2('One heartbeat', 'दिल की एक धड़कन')], ['period', 2400, t2('A 40-minute class', '40 मिनट की क्लास')], ['day', 8.64e4, t2('One day', 'एक दिन')],
      ['year', 3.16e7, t2('One year', 'एक साल')], ['life', 2.2e9, t2('A 70-year life', '70 साल की उम्र')], ['earth', 1.43e17, t2('Age of the Earth', 'पृथ्वी की उम्र')], ['universe', 4.35e17, t2('Age of the universe', 'ब्रह्मांड की उम्र')]] },
  };
  const PRE = [[-15, 'f', 'femto', 'फ़ेम्टो'], [-12, 'p', 'pico', 'पिको'], [-9, 'n', 'nano', 'नैनो'], [-6, 'μ', 'micro', 'माइक्रो'], [-3, 'm', 'milli', 'मिली'], [0, '', '', ''], [3, 'k', 'kilo', 'किलो'], [6, 'M', 'mega', 'मेगा'], [9, 'G', 'giga', 'गीगा'], [12, 'T', 'tera', 'टेरा'], [15, 'P', 'peta', 'पेटा'], [18, 'E', 'exa', 'एक्सा']];
  const COL = ['#0F766E', '#C2410C', '#6D28D9', '#0369A1', '#B42318'], TINT = ['#E4F3EA', '#FBF1D3', '#EFE9FB', '#E3EEF9', '#FBE6E3'];
  const split = (v) => { let b = Math.floor(Math.log10(v) + 1e-9), a = v / 10 ** b; a = Number(a.toPrecision(3)); if (a >= 10) { a /= 10; b++; } return [a, b]; };
  const order = (v) => { const [a, b] = split(v); return a > 5 ? b + 1 : b; };
  const neg = (n) => String(n).replace('-', '−');
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = []; Object.keys(c).forEach((k) => { if (!['quantity', 'at'].includes(k)) e.push('unknown key: ' + k); });
    const Q = Object.prototype.hasOwnProperty.call(LIB, c.quantity) ? LIB[c.quantity] : null;
    if (!Q) e.push('quantity must be length, mass or time'); else if (c.at != null && !(Number.isInteger(c.at) && c.at >= Q.min && c.at <= Q.max)) e.push(`at must be a whole number from ${Q.min} to ${Q.max}`);
    return e;
  }
  const keys = (c) => { const I = LIB[c.quantity].items.map((x) => x[0]); return { targets: ['slider:power', 'in', 'out', 'object:*', ...I.map((i) => 'object:' + i)], events: ['moved', ...I.map((i) => 'at:' + i), 'compared'] }; };
  const css = `
.pwt { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); } .pwt > * { flex: 0 0 auto; }
.pwt svg { width: 100%; max-width: 560px; margin: 0 auto; display: block; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; }
.pwt-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.pwt button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 12px; font: inherit; font-weight: 700; cursor: pointer; }
.pwt button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.pwt input { flex: 1; min-width: 160px; min-height: 44px; accent-color: #E8702A; }
.pwt-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; }
.pwt-card { border: 1.5px solid var(--line); border-radius: 14px; padding: 10px; background: var(--surface); font-size: 15px; } .pwt-card b { display: block; font-size: 17px; }
.pwt-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; }
.pwt sup { font-size: .7em; line-height: 0; }`;
  function mount(root, c, api) {
    const Q = LIB[c.quantity], t = (en, hi) => esc(api.t({ en, hi })), N = (x) => esc(api.t(x[2]));
    const S = { p: c.at || 0, to: c.at || 0, pick: [] }; let dead = false, raf = 0;
    const sci = (v) => { const [a, b] = split(v); return `${a} × 10<sup>${neg(b)}</sup> ${Q.u}`; };
    const prefix = (v) => { if (Q.u === 'kg') return ''; const [, b] = split(v), P = [...PRE].reverse().find((x) => x[0] <= b); if (!P || P[0] === 0 || b - P[0] > 3) return ''; return `${Number((v / 10 ** P[0]).toPrecision(3))} ${P[1]}${Q.u} (${t(P[2], P[3])})`; };
    root.innerHTML = `<div class="pwt"><svg viewBox="0 0 360 280" role="img" aria-label="${t('Things drawn to one true scale', 'सारी चीज़ें एक ही असली पैमाने पर')}"></svg>
      <div class="pwt-row"><button type="button" data-key="in" aria-label="${t('Zoom in ten times', '10 गुना पास जाओ')}">+</button><input type="range" data-key="slider:power" min="${Q.min}" max="${Q.max}" step="1" aria-label="${t('Power of ten', '10 की घात')}"><button type="button" data-key="out" aria-label="${t('Zoom out ten times', '10 गुना दूर जाओ')}">−</button></div>
      <div class="pwt-cards"></div><p class="pwt-note" aria-live="polite"></p><div class="pwt-row pwt-obj"></div></div>`;
    const svg = root.querySelector('svg'), slider = root.querySelector('input');
    function scene() {
      // The view is 10^p wide and that width is 300 units on the screen.
      const k = 300 / 10 ** S.p; let g = '', bars = 0;
      const near = Q.items.map((x, i) => ({ x, i, s: x[1] * k })).filter((o) => o.s > 3 && o.s < 6000).sort((a, b) => b.s - a.s);
      if (c.quantity === 'length') near.forEach((o) => {
        const r = o.s / 2, cx = 180, cy = 225 - r, col = o.i % 5;
        g += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${TINT[col]}" fill-opacity=".75" stroke="${COL[col]}" stroke-width="2"/>`;
        const y = r > 110 ? 26 : 225 - o.s + 18;
        if (o.s > 40 && o.s < 1500) g += `<text x="180" y="${y}" text-anchor="middle" font-size="14" font-weight="700" fill="#1C1B1A">${N(o.x)}</text>`;
        else if (o.s <= 40 && o.s > 6) g += `<text x="${188 + r}" y="221" font-size="13" font-weight="700" fill="#1C1B1A">${N(o.x)}</text>`;
      });
      else near.slice(0, 5).forEach((o) => { const y = 24 + 40 * bars++; g += `<rect x="30" y="${y}" width="${Math.min(o.s, 330)}" height="16" rx="3" fill="${COL[o.i % 5]}"/>${o.s > 330 ? `<path d="M348 ${y - 2}l10 10-10 10z" fill="${COL[o.i % 5]}"/>` : ''}<text x="30" y="${y - 5}" font-size="13" font-weight="700" fill="#1C1B1A">${N(o.x)}</text>`; });
      if (!g) g = `<text x="180" y="120" text-anchor="middle" font-size="14" fill="#1C1B1A">${t('Nothing from the list is this size', 'लिस्ट की कोई चीज़ इतनी बड़ी नहीं')}</text>`;
      svg.innerHTML = `<defs><clipPath id="pwt-c"><rect width="360" height="226"/></clipPath></defs><g clip-path="url(#pwt-c)">${g}</g><path d="M30 238v10M330 238v10M30 243h300" stroke="#1C1B1A" stroke-width="2"/><text x="180" y="266" text-anchor="middle" font-size="15" font-weight="700" fill="#1C1B1A">${t('This width', 'यह चौड़ाई')} = 10<tspan font-size="11" dy="-6">${neg(Math.round(S.p))}</tspan><tspan dy="6"> ${Q.u}</tspan></text>`;
    }
    function panel() {
      slider.value = S.to;
      root.querySelector('.pwt-obj').innerHTML = Q.items.map((x) => `<button type="button" data-key="object:${x[0]}" aria-pressed="${S.pick.includes(x[0])}">${N(x)}</button>`).join('');
      const P = S.pick.map((id) => Q.items.find((x) => x[0] === id));
      root.querySelector('.pwt-cards').innerHTML = P.map((x) => `<div class="pwt-card"><b>${N(x)}</b>${sci(x[1])}<br>${prefix(x[1]) ? prefix(x[1]) + '<br>' : ''}${t('Order of magnitude:', 'परिमाण की कोटि:')} ${neg(order(x[1]))}</div>`).join('');
      let m = t('Zoom, or tap two things to compare them.', 'ज़ूम करो, या दो चीज़ों पर टैप करके तुलना करो।');
      if (P.length === 2) { const [a, b] = P[0][1] >= P[1][1] ? P : [P[1], P[0]], d = order(a[1]) - order(b[1]); m = `${N(a)}, ${N(b)}: ${t('orders of magnitude apart', 'परिमाण की कोटि का अंतर')} = ${d}`; }
      root.querySelector('.pwt-note').innerHTML = m;
    }
    function go(p) {
      S.to = Math.max(Q.min, Math.min(Q.max, p)); cancelAnimationFrame(raf);
      if (window.NCA_LIB.reducedMotion()) { S.p = S.to; scene(); return; }
      const step = () => { if (dead) return; const d = S.to - S.p; if (Math.abs(d) < 0.01) { S.p = S.to; scene(); return; } S.p += d * 0.14; scene(); raf = requestAnimationFrame(step); };
      step();
    }
    const click = (ev) => {
      const b = ev.target.closest('button[data-key]'); if (!b || dead) return; const k = b.dataset.key;
      if (!api.allowed(k)) { api.nudge(k); return; }
      if (k === 'in' || k === 'out') { go(S.to + (k === 'in' ? -1 : 1)); panel(); api.emit('moved'); return; }
      const id = k.slice(7), x = Q.items.find((o) => o[0] === id);
      S.pick = [...S.pick.filter((y) => y !== id), id].slice(-2);
      go(Math.ceil(Math.log10(x[1] * 1.3))); panel(); api.record(api.t(x[2])); api.emit('at:' + id); if (S.pick.length === 2) api.emit('compared');
      const n = root.querySelector(`[data-key="${k}"]`); if (n) n.focus({ preventScroll: true });
    };
    const input = () => { if (!api.allowed('slider:power')) { slider.value = S.to; api.nudge('slider:power'); return; } go(+slider.value); api.emit('moved'); };
    root.addEventListener('click', click); slider.addEventListener('input', input); scene(); panel();
    return { destroy() { dead = true; cancelAnimationFrame(raf); root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'powers', css, validate, keys, mount, demo: { quantity: 'length', at: 7 },
    meta: {
      id: 'powers', colour: '#0369A1', tier: 'medium', name: t2('Powers of ten', '10 की घातें'),
      about: t2('Zoom from a proton to a galaxy at true scale, and count the orders of magnitude between any two things.', 'प्रोटॉन से आकाशगंगा तक असली पैमाने पर ज़ूम करो, और दो चीज़ों के बीच परिमाण की कोटि गिनो।'),
      subjects: 'physics 9–12, chemistry 9–12, maths 7–9 (exponents, scientific notation), geography 11',
      config: "{ quantity: 'length'|'mass'|'time', at?: starting power }. Things: " + Object.entries(LIB).map(([k, v]) => k + ' ' + v.items.map((x) => x[0]).join('/')).join('; '),
      targets: ['slider:power', 'in', 'out', 'object:<id>'], events: ['moved', 'at:<id>', 'compared'],
      notes: 'Sizes are drawn to one true scale. Order of magnitude uses the NCERT Class 11 rule (a up to 5 gives b, above 5 gives b + 1).',
    },
  });
})();
