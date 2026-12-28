// Template: Hydrogen lines. Tap the level an electron starts on, then the level it ends on. The jump is drawn and its line
// appears on a spectrum strip. Energies are −2.18 × 10⁻¹⁸ Z²/n² J; wavelengths come from the Rydberg formula.
//   Config: { ion?: 'H'|'He'|'Li', start?: 1-7 }
(function () {
  const { esc } = window.NCA_LIB, t2 = (en, hi) => ({ en, hi });
  const ION = { H: [1, 'H'], He: [2, 'He⁺'], Li: [3, 'Li²⁺'] }, SER = ['', t2('Lyman', 'लाइमैन'), t2('Balmer', 'बामर'), t2('Paschen', 'पाशन'), t2('Brackett', 'ब्रैकेट'), t2('Pfund', 'फुंड'), t2('sixth', 'छठी')], KEY = ['', 'lyman', 'balmer', 'paschen', 'brackett', 'pfund'];
  const Y = [0, 214, 138, 104, 80, 60, 42, 26];
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = Object.keys(c).filter((k) => !['ion', 'start'].includes(k)).map((k) => 'unknown key: ' + k);
    if (c.ion != null && !Object.prototype.hasOwnProperty.call(ION, c.ion)) e.push('ion must be H, He or Li');
    if (c.start != null && !(Number.isInteger(c.start) && c.start >= 1 && c.start <= 7)) e.push('start must be 1 to 7');
    return e;
  }
  const T = ['level:*', ...[1, 2, 3, 4, 5, 6, 7].map((n) => 'level:' + n), 'ion:*', 'clear'], EV = ['up', 'down', 'visible', 'uv', 'ir', 'lines:3', 'cleared', ...KEY.slice(1).map((k) => 'series:' + k), ...['H', 'He', 'Li'].map((k) => 'ion:' + k), ...[2, 3, 4, 5, 6, 7].flatMap((a) => [1, 2, 3, 4, 5, 6].filter((b) => b < a).map((b) => `line:${a}-${b}`))];
  const lam = (a, b, Z) => 1e7 / (109677 * Z * Z * Math.abs(1 / (a * a) - 1 / (b * b)));
  const col = (l) => (l < 380 ? '#4A4458' : l < 450 ? '#6D28D9' : l < 495 ? '#0369A1' : l < 570 ? '#15803D' : l < 590 ? '#D9A400' : l < 620 ? '#E8702A' : l <= 760 ? '#B42318' : '#7F1D1D');
  const css = `
.hlin > * { flex: 0 0 auto; }
.hlin { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.hlin-pad { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 8px; } .hlin svg { width: 100%; max-width: 460px; display: block; margin: 0 auto; }
.hlin-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; } .hlin button { min-height: 44px; min-width: 44px; flex: 1 1 19%; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 6px; font: inherit; font-weight: 700; cursor: pointer; }
.hlin button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; } .hlin-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 64px; }
.hlin svg [data-lv] { cursor: pointer; } .hlin-j { stroke-dasharray: 7 5; animation: hlin-j .6s linear infinite; } @keyframes hlin-j { to { stroke-dashoffset: -12; } } @media (prefers-reduced-motion: reduce) { .hlin-j { animation: none; } }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), S = { ion: c.ion || 'H', n: c.start || 1, from: null, lines: [] }; let dead = false;
    root.innerHTML = `<div class="hlin"><div class="hlin-pad"><svg viewBox="0 0 360 318" role="img" aria-label="${t('Energy levels of the electron and a strip of spectral lines', 'इलेक्ट्रॉन के ऊर्जा स्तर और स्पेक्ट्रम रेखाओं की पट्टी')}"></svg></div><div class="hlin-row" role="group" aria-label="${t('Move the electron to level n', 'इलेक्ट्रॉन को स्तर n पर ले जाओ')}"><b>n =</b>${[1, 2, 3, 4, 5, 6, 7].map((n) => `<button type="button" data-key="level:${n}">${n}</button>`).join('')}</div>
      <p class="hlin-note" aria-live="polite"></p><div class="hlin-row">${Object.keys(ION).map((k) => `<button type="button" data-key="ion:${k}">${ION[k][1]}</button>`).join('')}<button type="button" data-key="clear">${t('Clear lines', 'रेखाएँ मिटाओ')}</button></div></div>`;
    const q = (s) => root.querySelector(s), X = (l) => 24 + 312 * Math.min(1, Math.max(0, Math.log10(l / 8) / Math.log10(30000 / 8)));
    function draw() {
      const Z = ION[S.ion][0], tx = (s, x, y, o = {}) => `<text x="${x}" y="${y}" font-size="13" font-weight="700" text-anchor="${o.a || 'middle'}" fill="${o.f || '#1C1B1A'}">${s}</text>`;
      let s = '';
      for (let n = 1; n <= 7; n++) { const e = 2.18 * Z * Z / (n * n); s += `<g data-lv="${n}"><rect x="8" y="${Y[n] - 9}" width="344" height="18" fill="transparent"/><path d="M52 ${Y[n]}H268" stroke="${n === S.n ? '#0F766E' : '#1C1B1A'}" stroke-width="${n === S.n ? 4 : 2}"/>${tx('n = ' + n, 46, Y[n] + 5, { a: 'end' })}${tx('−' + e.toFixed(3), 274, Y[n] + 5, { a: 'start' })}</g>`; }
      s += tx('× 10⁻¹⁸ J', 312, 236);
      if (S.from) { const a = Y[S.from], b = Y[S.n], l = lam(S.from, S.n, Z), k = col(l), dn = S.from > S.n; s += `<path d="M150 ${a}V${b}" stroke="${k}" stroke-width="4" class="hlin-j"/><path d="M143 ${b + (dn ? -11 : 11)}L150 ${b + (dn ? -2 : 2)}L157 ${b + (dn ? -11 : 11)}" fill="none" stroke="${k}" stroke-width="4"/>`; const my = (a + b) / 2; let p = `M${dn ? 168 : 232} ${my}`; for (let x = 0; x <= 60; x += 2) p += `L${dn ? 168 + x : 172 + x} ${(my + 6 * Math.sin(x / 2.6)).toFixed(1)}`; s += `<path d="${p.replace(/^M\S+ \S+/, `M${dn ? 168 : 172} ${my}`)}" fill="none" stroke="${k}" stroke-width="2.5"/>`; }
      s += `<circle cx="100" cy="${Y[S.n]}" r="8" fill="#E8702A" stroke="#1C1B1A" stroke-width="2"/>`;
      s += `<rect x="24" y="248" width="312" height="34" fill="#1C1B1A"/><rect x="${X(380)}" y="244" width="${X(760) - X(380)}" height="42" fill="none" stroke="#D9A400" stroke-width="2.5"/>`;
      s += S.lines.map((l) => `<path d="M${X(l)} 248V282" stroke="${l < 380 ? '#CFC4E8' : l > 760 ? '#F0A08F' : col(l) === '#6D28D9' ? '#A78BFA' : col(l) === '#0369A1' ? '#38BDF8' : col(l) === '#15803D' ? '#4ADE80' : '#FF6B57'}" stroke-width="3"/>`).join('');
      s += tx(t('ultraviolet', 'पराबैंगनी'), 90, 304) + tx(t('visible', 'दृश्य'), (X(380) + X(760)) / 2, 304) + tx(t('infrared', 'अवरक्त'), 290, 304);
      q('svg').innerHTML = s; root.querySelectorAll('button[data-key]').forEach((b) => { const [a, v] = b.dataset.key.split(':'); if (a === 'level') b.setAttribute('aria-pressed', String(+v === S.n)); if (a === 'ion') b.setAttribute('aria-pressed', String(v === S.ion)); });
      const n = q('.hlin-note'); if (!S.from) { n.innerHTML = `${t('The electron is on', 'इलेक्ट्रॉन यहाँ है')}: n = ${S.n}. ${t('Tap the level it should jump to.', 'जिस स्तर पर कूदना है, उसे दबाओ।')}`; return; }
      const lo = Math.min(S.from, S.n), hi = Math.max(S.from, S.n), l = lam(lo, hi, Z), dE = 2.18 * Z * Z * (1 / (lo * lo) - 1 / (hi * hi));
      n.innerHTML = `${S.from > S.n ? t('Photon given out', 'फोटॉन निकला') : t('Photon taken in', 'फोटॉन सोखा')}: ΔE = ${dE.toFixed(3)} × 10⁻¹⁸ J, λ = ${l < 1000 ? l.toFixed(0) : Math.round(l)} nm. ${esc(api.t(SER[lo]))} ${t('series', 'श्रेणी')}.`;
    }
    function go(n) {
      if (n === S.n) return; const a = S.n, Z = ION[S.ion][0], lo = Math.min(a, n), hi = Math.max(a, n), l = lam(lo, hi, Z); S.from = a; S.n = n; if (a > n && !S.lines.includes(l)) S.lines.push(l); draw();
      if (a < n) { api.emit('up'); return; } api.emit('down'); api.emit(`line:${hi}-${lo}`); if (KEY[lo]) api.emit('series:' + KEY[lo]); api.emit(l < 380 ? 'uv' : l <= 760 ? 'visible' : 'ir'); if (S.lines.length >= 3) api.emit('lines:3'); api.record(`${hi} → ${lo}: ${l.toFixed(0)} nm`);
    }
    const click = (ev) => { if (dead) return; const g = ev.target.closest('[data-lv]'), b = ev.target.closest('button[data-key]'), k = g ? 'level:' + g.dataset.lv : b && b.dataset.key; if (!k) return; if (!api.allowed(k)) { api.nudge(k); return; } if (k === 'clear') { S.lines = []; S.from = null; draw(); api.emit('cleared'); return; } const [a, v] = k.split(':'); if (a === 'level') go(+v); else { S.ion = v; S.lines = []; S.from = null; draw(); api.emit(k); } };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({ id: 'hydrogenlines', css, validate, keys: () => ({ targets: T, events: EV }), mount, demo: { ion: 'H', start: 1 },
    meta: { id: 'hydrogenlines', colour: '#0369A1', tier: 'light', name: t2('Hydrogen lines', 'हाइड्रोजन की रेखाएँ'), about: t2('Make an electron jump between levels and collect its spectral lines.', 'इलेक्ट्रॉन को स्तरों के बीच कुदाओ और उसकी स्पेक्ट्रम रेखाएँ जमा करो।'), subjects: 'chemistry 11, physics 12 (Bohr model, line spectra, Rydberg formula)', config: "{ ion?: 'H'|'He'|'Li', start?: 1-7 }", targets: T, events: EV, notes: 'line:a-b on every fall; uv, visible, ir split at 380 and 760 nm; lines:3 after three different lines. Level gaps are not drawn to scale; energies are.' } });
})();
