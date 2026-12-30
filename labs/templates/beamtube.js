// Template: Beam tube. A discharge tube with charged plates and a magnet. The beam bends by its charge to mass ratio, so
// cathode rays bend the same with every gas and canal rays do not. The two beams are drawn on their own scales.
//   Config: { beam: 'cathode'|'canal', gas?: 'hydrogen'|'helium'|'neon' }
(function () {
  const { esc } = window.NCA_LIB, t2 = (en, hi) => ({ en, hi });
  const GAS = { hydrogen: { n: t2('Hydrogen', 'हाइड्रोजन'), a: 1, i: 'H⁺' }, helium: { n: t2('Helium', 'हीलियम'), a: 4, i: 'He⁺' }, neon: { n: t2('Neon', 'नियॉन'), a: 20, i: 'Ne⁺' } };
  const BEAM = { cathode: t2('Cathode rays', 'कैथोड किरणें'), canal: t2('Canal rays', 'कैनाल किरणें') };
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = Object.keys(c).filter((k) => !['beam', 'gas'].includes(k)).map((k) => 'unknown key: ' + k);
    if (!Object.prototype.hasOwnProperty.call(BEAM, c.beam)) e.push('beam must be cathode or canal');
    if (c.gas != null && !Object.prototype.hasOwnProperty.call(GAS, c.gas)) e.push('gas must be hydrogen, helium or neon');
    return e;
  }
  const T = ['beam:*', 'gas:*', 'slider:*', 'slider:electric', 'slider:magnetic', 'off'], EV = ['beam:cathode', 'beam:canal', 'gas:hydrogen', 'gas:helium', 'gas:neon', 'bent:electric', 'bent:magnetic', 'balanced', 'straight', 'moved'];
  const css = `
.beamt > * { flex: 0 0 auto; }
.beamt { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.beamt-pad { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 8px; } .beamt svg { width: 100%; max-width: 460px; display: block; margin: 0 auto; }
.beamt-row { display: flex; flex-wrap: wrap; gap: 8px; } .beamt button { min-height: 44px; flex: 1; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 10px; font: inherit; font-weight: 700; cursor: pointer; }
.beamt button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; } .beamt label { display: grid; font-weight: 700; } .beamt input { width: 100%; min-height: 44px; accent-color: #E8702A; }
.beamt-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 64px; }
.beamt-dot { animation: beamt-go .5s linear infinite; } @keyframes beamt-go { to { stroke-dashoffset: -16; } } @media (prefers-reduced-motion: reduce) { .beamt-dot { animation: none; } }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), S = { beam: c.beam, gas: c.gas || 'hydrogen', electric: 0, magnetic: 0 }; let dead = false;
    root.innerHTML = `<div class="beamt"><div class="beamt-row">${Object.keys(BEAM).map((k) => `<button type="button" data-key="beam:${k}">${esc(api.t(BEAM[k]))}</button>`).join('')}</div><div class="beamt-pad"><svg viewBox="0 0 360 210" role="img" aria-label="${t('A discharge tube with plates, a magnet and a screen', 'प्लेटों, चुंबक और स्क्रीन वाली विसर्जन नली')}"></svg></div>
      <label><span class="le"></span><input type="range" min="0" max="10" step="1" value="0" data-key="slider:electric"></label><label><span class="lm"></span><input type="range" min="0" max="10" step="1" value="0" data-key="slider:magnetic"></label>
      <div class="beamt-row">${Object.keys(GAS).map((k) => `<button type="button" data-key="gas:${k}">${esc(api.t(GAS[k].n))}</button>`).join('')}<button type="button" data-key="off">${t('Fields off', 'दोनों क्षेत्र बंद')}</button></div><p class="beamt-note" aria-live="polite"></p></div>`;
    const q = (s) => root.querySelector(s);
    // y shift at the screen: charge sign × (E − B) × charge to mass ratio, on this beam's own scale
    const shift = () => (S.beam === 'cathode' ? -1 : 1 / GAS[S.gas].a) * (S.electric - S.magnetic) * 6.4;
    function draw() {
      const d = shift(), col = S.beam === 'cathode' ? '#0F766E' : '#6D28D9', y = 105, ys = y + d, tx = (s, x, yy, o = {}) => `<text x="${x}" y="${yy}" font-size="${o.s || 13}" font-weight="700" text-anchor="${o.a || 'middle'}" fill="${o.f || '#1C1B1A'}">${s}</text>`;
      let s = `<path d="M14 82Q14 70 26 70H190L300 24Q330 20 330 40V170Q330 190 300 186L190 140H26Q14 140 14 128Z" fill="#E3EEF9" stroke="#1C1B1A" stroke-width="2"/>`;
      s += `<path d="M322 34V176" stroke="#0F766E" stroke-width="6"/><path d="M28 88V122" stroke="#1C1B1A" stroke-width="6"/><path d="M64 80V100M64 110V130" stroke="#1C1B1A" stroke-width="6"/>`;
      s += tx(S.beam === 'cathode' ? '−' : '+', 28, 84, { s: 16 }) + tx(S.beam === 'cathode' ? '+' : '−', 64, 78, { s: 16 });
      const on = S.electric > 0, mg = S.magnetic > 0;
      s += `<rect x="106" y="74" width="74" height="7" fill="${on ? '#E8702A' : '#D8D1C5'}"/><rect x="106" y="129" width="74" height="7" fill="${on ? '#0369A1' : '#D8D1C5'}"/>${on ? tx('+ + +', 143, 66, { f: '#C2410C' }) + tx('− − −', 143, 156, { f: '#0369A1' }) : ''}`;
      s += `<circle cx="143" cy="105" r="21" fill="${mg ? '#EFE9FB' : 'none'}" stroke="#6D28D9" stroke-width="${mg ? 2.5 : 1}" stroke-dasharray="4 3"/>`;
      s += `<path d="M34 ${y}H106Q143 ${y} 180 ${y + d * 0.16}L320 ${ys}" fill="none" stroke="${col}" stroke-width="4" stroke-dasharray="8 8" class="beamt-dot"/><circle cx="321" cy="${ys}" r="8" fill="#FBF1D3" stroke="${col}" stroke-width="3"/>`;
      s += `<path d="M336 105H346" stroke="#1C1B1A" stroke-width="2"/>` + tx(S.beam === 'cathode' ? 'e⁻' : GAS[S.gas].i, 86, 98, { s: 15, f: col }) + tx(t('screen', 'स्क्रीन'), 318, 206) + tx(t('plates and magnet', 'प्लेटें और चुंबक'), 143, 180);
      q('svg').innerHTML = s;
      q('.le').textContent = `${api.t(t2('Electric field', 'विद्युत क्षेत्र'))}: ${S.electric}`; q('.lm').textContent = `${api.t(t2('Magnetic field', 'चुंबकीय क्षेत्र'))}: ${S.magnetic}`;
      q('[data-key="slider:electric"]').value = S.electric; q('[data-key="slider:magnetic"]').value = S.magnetic;
      root.querySelectorAll('button[data-key]').forEach((b) => { const [a, k] = b.dataset.key.split(':'); if (k) b.setAttribute('aria-pressed', String(S[a] === k)); });
      const mm = Math.abs(d).toFixed(1);
      q('.beamt-note').innerHTML = !on && !mg ? t('No field: the beam goes straight to the middle of the screen.', 'कोई क्षेत्र नहीं: किरण सीधी स्क्रीन के बीच में जाती है।') : d === 0 ? t('The two pushes are equal and opposite. The beam is straight again.', 'दोनों धक्के बराबर और उल्टे हैं। किरण फिर सीधी हो गई।') : S.beam === 'cathode' ? `${d < 0 ? t('The beam bends towards the + plate, so it is negative.', 'किरण + प्लेट की ओर मुड़ी, इसलिए वह ऋणात्मक है।') : t('The magnet is now winning, and the beam bends the other way.', 'अब चुंबक जीत रहा है, और किरण दूसरी ओर मुड़ रही है।')} ${t('Shift', 'खिसकाव')}: ${mm}` : `${d > 0 ? t('The beam bends towards the − plate, so it is positive.', 'किरण − प्लेट की ओर मुड़ी, इसलिए वह धनात्मक है।') : t('The magnet is now winning, and the beam bends the other way.', 'अब चुंबक जीत रहा है, और किरण दूसरी ओर मुड़ रही है।')} ${t('Shift', 'खिसकाव')}: ${mm} (${t('drawn with much stronger fields', 'बहुत तेज़ क्षेत्रों के साथ दिखाया है')})`;
    }
    function fire() { if (S.electric && !S.magnetic) api.emit('bent:electric'); if (S.magnetic && !S.electric) api.emit('bent:magnetic'); if (S.electric && S.electric === S.magnetic) { api.emit('balanced'); api.record('E = B'); } if (!S.electric && !S.magnetic) api.emit('straight'); }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead) return; const k = b.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; } if (k === 'off') { S.electric = S.magnetic = 0; draw(); fire(); return; } const [a, v] = k.split(':'); S[a] = v; draw(); api.emit(k); };
    const input = (ev) => { const k = ev.target.dataset.key; if (dead || !k) return; const f = k.slice(7); if (!api.allowed(k)) { ev.target.value = S[f]; api.nudge(k); return; } S[f] = +ev.target.value; draw(); api.emit('moved'); fire(); };
    root.addEventListener('click', click); root.addEventListener('input', input); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.removeEventListener('input', input); root.innerHTML = ''; } };
  }
  NCA_T.register({ id: 'beamtube', css, validate, keys: () => ({ targets: T, events: EV }), mount, demo: { beam: 'cathode' },
    meta: { id: 'beamtube', colour: '#0F766E', tier: 'light', name: t2('Beam tube', 'किरण नली'), about: t2('Bend cathode rays and canal rays with plates and a magnet.', 'प्लेटों और चुंबक से कैथोड और कैनाल किरणों को मोड़ो।'), subjects: 'chemistry 9–11 and physics 11–12 (electron, proton, charge to mass ratio)', config: "{ beam: 'cathode'|'canal', gas?: 'hydrogen'|'helium'|'neon' }", targets: T, events: EV, notes: 'balanced fires when both fields are equal and above zero. Shift follows charge to mass ratio; each beam has its own scale.' } });
})();
