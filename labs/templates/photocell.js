// Template: Photocell. Shine light on a metal. Below the threshold nothing leaves; above it, frequency sets the energy of
// each electron and brightness sets how many leave. Work functions are the NCERT table values; h = 4.136 × 10⁻¹⁵ eV s.
//   Config: { metal: 'K'|'Na'|'Li'|'Mg'|'Ag'|'Cu', freq?: 4-15 (× 10¹⁴ Hz), bright?: 1-5 }
(function () {
  const { esc } = window.NCA_LIB, t2 = (en, hi) => ({ en, hi });
  const W = { K: [2.25, t2('Potassium', 'पोटैशियम')], Na: [2.3, t2('Sodium', 'सोडियम')], Li: [2.42, t2('Lithium', 'लिथियम')], Mg: [3.7, t2('Magnesium', 'मैग्नीशियम')], Ag: [4.3, t2('Silver', 'सिल्वर')], Cu: [4.8, t2('Copper', 'कॉपर')] }, H = 0.4136;
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = Object.keys(c).filter((k) => !['metal', 'freq', 'bright'].includes(k)).map((k) => 'unknown key: ' + k);
    if (!Object.prototype.hasOwnProperty.call(W, c.metal)) e.push('metal must be one of ' + Object.keys(W).join(', '));
    if (c.freq != null && !(c.freq >= 4 && c.freq <= 15)) e.push('freq must be from 4 to 15');
    if (c.bright != null && !(Number.isInteger(c.bright) && c.bright >= 1 && c.bright <= 5)) e.push('bright must be 1 to 5');
    return e;
  }
  const T = ['metal:*', 'slider:*', 'slider:freq', 'slider:bright'], EV = ['moved', 'ejected', 'none', 'bright:5', 'bright:5:none', 'fast', ...Object.keys(W).map((k) => 'metal:' + k)];
  const colour = (f) => (f < 4 ? '#7F1D1D' : f < 4.8 ? '#B42318' : f < 5.1 ? '#E8702A' : f < 5.3 ? '#D9A400' : f < 6.1 ? '#15803D' : f < 6.7 ? '#0369A1' : f <= 7.5 ? '#6D28D9' : '#4A4458');
  const name = (f) => (f < 4.8 ? t2('red', 'लाल') : f < 5.1 ? t2('orange', 'नारंगी') : f < 5.3 ? t2('yellow', 'पीला') : f < 6.1 ? t2('green', 'हरा') : f < 6.7 ? t2('blue', 'नीला') : f <= 7.5 ? t2('violet', 'बैंगनी') : t2('ultraviolet', 'पराबैंगनी'));
  const css = `
.phcl > * { flex: 0 0 auto; }
.phcl { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.phcl-pad { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 8px; } .phcl svg { width: 100%; max-width: 460px; display: block; margin: 0 auto; }
.phcl-row { display: flex; flex-wrap: wrap; gap: 8px; } .phcl button { min-height: 44px; min-width: 44px; flex: 1 1 28%; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 8px; font: inherit; font-weight: 700; cursor: pointer; }
.phcl button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; } .phcl label { display: grid; font-weight: 700; } .phcl input { width: 100%; min-height: 44px; accent-color: #E8702A; }
.phcl-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 64px; } .phcl-note.ok { background: #E4F3EA; color: #1C1B1A; }
.phcl-e { animation: phcl-fly var(--d) linear infinite; } @keyframes phcl-fly { from { transform: translateX(-70px); opacity: 0; } 20% { opacity: 1; } to { transform: translateX(36px); opacity: 1; } } @media (prefers-reduced-motion: reduce) { .phcl-e { animation: none; } }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), S = { metal: c.metal, freq: c.freq || 4.5, bright: c.bright || 2 }; let dead = false;
    root.innerHTML = `<div class="phcl"><div class="phcl-pad"><svg viewBox="0 0 360 290" role="img" aria-label="${t('Light falls on a metal plate; below it a graph of electron energy against frequency', 'धातु की प्लेट पर प्रकाश; नीचे इलेक्ट्रॉन की ऊर्जा और आवृत्ति का ग्राफ़')}"></svg></div>
      <label><span class="lf"></span><input type="range" min="4" max="15" step="0.1" data-key="slider:freq"></label><label><span class="lb"></span><input type="range" min="1" max="5" step="1" data-key="slider:bright"></label>
      <p class="phcl-note" aria-live="polite"></p><div class="phcl-row">${Object.keys(W).map((k) => `<button type="button" data-key="metal:${k}">${esc(api.t(W[k][1]))}</button>`).join('')}</div></div>`;
    const q = (s) => root.querySelector(s), ke = () => H * S.freq - W[S.metal][0];
    function draw() {
      const K = ke(), out = K > 0, col = colour(S.freq), tx = (s, x, y, o = {}) => `<text x="${x}" y="${y}" font-size="13" font-weight="700" text-anchor="${o.a || 'middle'}" fill="${o.f || '#1C1B1A'}">${s}</text>`;
      let s = `<rect x="92" y="14" width="22" height="120" rx="4" fill="#B9B2A7" stroke="#1C1B1A" stroke-width="2"/>` + tx(S.metal, 103, 80);
      const wl = Math.max(7, 90 / S.freq);
      for (let i = 0; i < S.bright; i++) { const y0 = 28 + i * 23; let p = `M8 ${y0}`; for (let x = 8; x < 80; x += 1.5) p += `L${x} ${(y0 + 5 * Math.sin((x - 8) / wl * 6.283)).toFixed(1)}`; s += `<path d="${p}" fill="none" stroke="${col}" stroke-width="3"/><path d="M78 ${y0 - 6}l10 6l-10 6z" fill="${col}"/>`; }
      if (out) for (let i = 0; i < S.bright; i++) { const y0 = 28 + i * 23, L = 14 + 52 * Math.sqrt(K / 4); s += `<g class="phcl-e" style="--d:${(2.4 / Math.sqrt(0.25 + K)).toFixed(2)}s;animation-delay:-${(i * 0.37).toFixed(2)}s"><path d="M${212 - L} ${y0}H200" stroke="#0F766E" stroke-width="2.5"/><circle cx="212" cy="${y0}" r="8" fill="#E4F3EA" stroke="#0F766E" stroke-width="2"/><path d="M208 ${y0}h8" stroke="#1C1B1A" stroke-width="2"/></g>`; }
      s += `<rect x="286" y="14" width="66" height="120" rx="10" fill="#E3EEF9" stroke="#0369A1" stroke-width="2"/>` + tx(t('each', 'हर एक'), 319, 40) + tx(out ? K.toFixed(2) : '0', 319, 66, { f: '#0F766E' }) + tx('eV', 319, 84) + tx(out ? '× ' + S.bright : '× 0', 319, 114);
      const X = (f) => 48 + (f - 4) * 27, Y = (k) => 262 - k * 26, f0 = W[S.metal][0] / H;
      s += `<path d="M48 158V262H350" fill="none" stroke="#1C1B1A" stroke-width="2"/><path d="M48 262H${X(Math.min(f0, 15))}L${X(15)} ${Y(Math.max(0, H * 15 - W[S.metal][0]))}" fill="none" stroke="#6D28D9" stroke-width="3"/><path d="M${X(f0)} 262v-10" stroke="#B42318" stroke-width="3"/><circle cx="${X(S.freq)}" cy="${Y(Math.max(0, K))}" r="8" fill="${col}" stroke="#1C1B1A" stroke-width="2"/>` + tx('ν₀', X(f0), 279, { f: '#B42318' }) + tx(t('energy of one electron', 'एक इलेक्ट्रॉन की ऊर्जा'), 56, 170, { a: 'start' }) + (X(f0) < 270 ? tx(t('frequency', 'आवृत्ति'), 350, 279, { a: 'end' }) : tx(t('frequency', 'आवृत्ति'), 48, 279, { a: 'start' }));
      q('svg').innerHTML = s;
      q('.lf').textContent = `${api.t(t2('Frequency', 'आवृत्ति'))}: ${S.freq.toFixed(1)} × 10¹⁴ Hz (${api.t(name(S.freq))})`; q('.lb').textContent = `${api.t(t2('Brightness', 'चमक'))}: ${S.bright}`;
      q('[data-key="slider:freq"]').value = S.freq; q('[data-key="slider:bright"]').value = S.bright;
      root.querySelectorAll('button[data-key]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.key === 'metal:' + S.metal)));
      const n = q('.phcl-note'); n.className = 'phcl-note' + (out ? ' ok' : '');
      n.innerHTML = out ? `hν = ${(H * S.freq).toFixed(2)} eV, W₀ = ${W[S.metal][0]} eV. ${t('Left for the electron', 'इलेक्ट्रॉन के पास बचा')}: ${K.toFixed(2)} eV.` : `hν = ${(H * S.freq).toFixed(2)} eV, W₀ = ${W[S.metal][0]} eV. ${t('One photon is not enough, so no electron leaves, however bright the light.', 'एक फोटॉन काफ़ी नहीं है, इसलिए प्रकाश कितना भी चमकीला हो, कोई इलेक्ट्रॉन नहीं निकलता।')}`;
    }
    function fire() { const K = ke(); api.emit(K > 0 ? 'ejected' : 'none'); if (K >= 1.5) { api.emit('fast'); } if (S.bright === 5) { api.emit('bright:5'); if (K <= 0) api.emit('bright:5:none'); } if (K > 0) api.record(`${S.metal}: ${S.freq.toFixed(1)} → ${K.toFixed(2)} eV`); }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead) return; const k = b.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; } S.metal = k.slice(6); draw(); api.emit(k); fire(); };
    const input = (ev) => { const k = ev.target.dataset.key; if (dead || !k) return; const f = k.slice(7); if (!api.allowed(k)) { ev.target.value = S[f]; api.nudge(k); return; } S[f] = +ev.target.value; draw(); api.emit('moved'); fire(); };
    root.addEventListener('click', click); root.addEventListener('input', input); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.removeEventListener('input', input); root.innerHTML = ''; } };
  }
  NCA_T.register({ id: 'photocell', css, validate, keys: () => ({ targets: T, events: EV }), mount, demo: { metal: 'Na' },
    meta: { id: 'photocell', colour: '#6D28D9', tier: 'light', name: t2('Photocell', 'फोटोसेल'), about: t2('Change colour and brightness of light on a metal and watch electrons leave.', 'धातु पर पड़ते प्रकाश का रंग और चमक बदलो और इलेक्ट्रॉन निकलते देखो।'), subjects: 'chemistry 11, physics 12 (photoelectric effect, photons, work function)', config: "{ metal: 'K'|'Na'|'Li'|'Mg'|'Ag'|'Cu', freq?: 4-15, bright?: 1-5 }", targets: T, events: EV, notes: 'fast fires at 1.5 eV or more; bright:5:none when the brightest light still ejects nothing. Work functions from the NCERT table.' } });
})();
