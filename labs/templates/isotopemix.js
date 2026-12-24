// Template: Isotope mix. Change the share of two isotopes in a jar of 100 atoms and watch the average atomic mass slide
// between their masses. Masses and natural shares are real; the average is the weighted mean, nothing else.
//   Config: { element: 'Cl'|'C'|'B'|'Cu'|'Li'|'Ga', start?: per cent of the lighter isotope (0-100) }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  // lighter and heavier isotope: mass number, mass in u; per cent of the lighter one in nature
  const EL = {
    Cl: { n: t2('Chlorine', 'क्लोरीन'), i: [[35, 34.9689], [37, 36.9659]], p: 75.77 }, C: { n: t2('Carbon', 'कार्बन'), i: [[12, 12], [13, 13.00335]], p: 98.892 },
    B: { n: t2('Boron', 'बोरॉन'), i: [[10, 10.0129], [11, 11.0093]], p: 19.9 }, Cu: { n: t2('Copper', 'कॉपर'), i: [[63, 62.9296], [65, 64.9278]], p: 69.15 },
    Li: { n: t2('Lithium', 'लिथियम'), i: [[6, 6.0151], [7, 7.016]], p: 7.59 }, Ga: { n: t2('Gallium', 'गैलियम'), i: [[69, 68.9256], [71, 70.9247]], p: 60.11 },
  };
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', sup = (n) => String(n).replace(/\d/g, (d) => SUP[d]);
  const mean = (E, p) => (E.i[0][1] * p + E.i[1][1] * (100 - p)) / 100;
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = Object.keys(c).filter((k) => !['element', 'start'].includes(k)).map((k) => 'unknown key: ' + k);
    if (!Object.prototype.hasOwnProperty.call(EL, c.element)) e.push('element must be one of ' + Object.keys(EL).join(', '));
    if (c.start != null && !(Number.isInteger(c.start) && c.start >= 0 && c.start <= 100)) e.push('start must be a whole number from 0 to 100');
    return e;
  }
  const keys = () => ({ targets: ['slider:share', 'share:*', 'share:0', 'share:50', 'share:100', 'natural'], events: ['moved', 'share:0', 'share:50', 'share:100', 'matched', 'natural'] });
  const css = `
.isom > * { flex: 0 0 auto; }
.isom { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.isom-pad { background: #FFFDF9; color: #1C1B1A; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 12px; } .isom svg { width: 100%; max-width: 440px; display: block; margin: 0 auto; }
.isom-row { display: flex; flex-wrap: wrap; gap: 8px; } .isom button { min-height: 44px; min-width: 44px; flex: 1; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 12px; font: inherit; font-weight: 700; cursor: pointer; }
.isom button[data-key="natural"] { flex-basis: 100%; } .isom label { font-weight: 700; display: grid; gap: 4px; } .isom input { width: 100%; min-height: 44px; accent-color: #E8702A; }
.isom-res { margin: 0; text-align: center; font-size: 18px; font-weight: 700; } .isom-res b { font-size: 26px; }
.isom-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; } .isom-note.ok { background: #E4F3EA; color: #1C1B1A; }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), E = EL[c.element], [lo, hi] = E.i, real = mean(E, E.p);
    const S = { p: c.start == null ? 50 : c.start, nat: false, hit: false }; let dead = false;
    root.innerHTML = `<div class="isom"><div class="isom-pad"><svg viewBox="0 0 360 250" role="img" aria-label="${t('A jar of 100 atoms and a mass scale', '100 परमाणुओं का जार और द्रव्यमान का स्केल')}"></svg></div><p class="isom-res" aria-live="polite"></p>
      <label><span class="lb"></span><input type="range" min="0" max="100" step="1" data-key="slider:share"></label>
      <div class="isom-row">${[0, 50, 100].map((p) => `<button type="button" data-key="share:${p}">${p}% ${sup(lo[0])}${esc(c.element)}</button>`).join('')}<button type="button" data-key="natural">${t('Natural mix', 'प्रकृति वाला मिश्रण')}</button></div><p class="isom-note" aria-live="polite"></p></div>`;
    const q = (s) => root.querySelector(s), sl = q('input');
    function draw() {
      const m = mean(E, S.p), x = 40 + 280 * (m - lo[1]) / (hi[1] - lo[1]), xr = 40 + 280 * (real - lo[1]) / (hi[1] - lo[1]);
      let s = '<rect x="96" y="8" width="168" height="160" rx="16" fill="#E3EEF9" stroke="#0369A1" stroke-width="2"/>';
      for (let i = 0; i < 100; i++) { const k = (i * 37) % 100, light = k < Math.round(S.p); s += `<circle cx="${111 + (i % 10) * 15.3}" cy="${19 + Math.floor(i / 10) * 15.3}" r="${light ? 5.4 : 7}" fill="${light ? '#FBF1D3' : '#6D28D9'}" stroke="${light ? '#C2410C' : '#1C1B1A'}" stroke-width="1.2"/>`; }
      s += `<path d="M40 212H320" stroke="#1C1B1A" stroke-width="3" stroke-linecap="round"/><circle cx="40" cy="212" r="6" fill="#FBF1D3" stroke="#C2410C" stroke-width="2"/><circle cx="320" cy="212" r="8" fill="#6D28D9"/><path d="M${xr} 218v14" stroke="#0F766E" stroke-width="4"/><path d="M${x} 205l-9 -18h18z" fill="#E8702A" stroke="#1C1B1A" stroke-width="1.2"/>`;
      s += [[40, `${sup(lo[0])}${c.element}`, lo[1]], [320, `${sup(hi[0])}${c.element}`, hi[1]]].map(([a, n, v], i) => `<text x="${a}" y="${188 - (i ? 0 : 0)}" font-size="15" font-weight="800" text-anchor="middle" fill="#1C1B1A">${n}</text><text x="${a}" y="238" font-size="13" font-weight="700" text-anchor="middle" fill="#1C1B1A">${v} u</text>`).join('');
      q('svg').innerHTML = s;
      q('.isom-res').innerHTML = `${t('Average atomic mass', 'औसत परमाणु द्रव्यमान')}: <b>${m.toFixed(3)} u</b>`;
      q('.lb').textContent = `${sup(lo[0])}${c.element} ${+S.p.toFixed(2)}%  ·  ${sup(hi[0])}${c.element} ${+(100 - S.p).toFixed(2)}%`; sl.value = Math.round(S.p); sl.setAttribute('aria-label', api.t(t2('Share of the lighter isotope', 'हल्के समस्थानिक का हिस्सा')));
      const near = close(), n = q('.isom-note'); n.className = 'isom-note' + (near ? ' ok' : '');
      n.innerHTML = near ? `${t('This matches the value in the periodic table', 'यह आवर्त सारणी वाला मान है')}: ${real.toFixed(2)} u. ${t('Yet no single atom has this mass.', 'फिर भी किसी एक परमाणु का द्रव्यमान इतना नहीं है।')}` : S.p > 50 ? t('Most atoms are light, so the average sits nearer the light end.', 'ज़्यादातर परमाणु हल्के हैं, इसलिए औसत हल्के सिरे के पास है।') : S.p < 50 ? t('Most atoms are heavy, so the average sits nearer the heavy end.', 'ज़्यादातर परमाणु भारी हैं, इसलिए औसत भारी सिरे के पास है।') : t('Half and half: the average is exactly in the middle.', 'आधे-आधे: औसत ठीक बीच में है।');
    }
    const close = () => Math.abs(S.p - E.p) <= 0.75;
    function to(p, ev) { S.p = p; draw(); api.emit('moved'); ev.forEach((e) => api.emit(e)); if (close() && !S.hit) { S.hit = true; api.emit('matched'); api.record(`${c.element}: ${mean(E, p).toFixed(2)} u`); } else if (!close()) S.hit = false; }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead) return; const k = b.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; } if (k === 'natural') to(E.p, ['natural']); else to(+k.slice(6), [k]); };
    const input = () => { if (dead) return; if (!api.allowed('slider:share')) { sl.value = Math.round(S.p); api.nudge('slider:share'); return; } to(+sl.value, []); };
    root.addEventListener('click', click); sl.addEventListener('input', input); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'isotopemix', css, validate, keys, mount, demo: { element: 'Cl', start: 50 },
    meta: {
      id: 'isotopemix', colour: '#6D28D9', tier: 'light', name: t2('Isotope mix', 'समस्थानिकों का मिश्रण'),
      about: t2('Change the share of two isotopes and see the average atomic mass move.', 'दो समस्थानिकों का हिस्सा बदलो और औसत परमाणु द्रव्यमान को खिसकते देखो।'),
      subjects: 'chemistry 9–12 (isotopes, average atomic mass), maths 9–11 (weighted mean)',
      config: "{ element: 'Cl'|'C'|'B'|'Cu'|'Li'|'Ga', start?: per cent of the lighter isotope }",
      targets: ['slider:share', 'share:0', 'share:50', 'share:100', 'natural'], events: ['moved', 'share:0', 'share:50', 'share:100', 'matched', 'natural'],
      notes: 'matched fires when the share is within 0.75 of the natural per cent. Real isotope masses.',
    },
  });
})();
