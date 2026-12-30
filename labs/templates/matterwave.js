// Template: Matter waves. broglie: pick a thing and its speed, and see its wavelength on a ruler of real sizes.
// blur: squeeze where a particle is and watch its speed spread, by Δx · Δv = h ÷ 4πm.
//   Config: { mode: 'broglie'|'blur', thing?: 'electron'|'proton'|'dust'|'ball' }
(function () {
  const { esc } = window.NCA_LIB, t2 = (en, hi) => ({ en, hi }), h = 6.626e-34;
  const TH = { electron: [9.109e-31, t2('Electron', 'इलेक्ट्रॉन'), 1e6], proton: [1.673e-27, t2('Proton', 'प्रोटॉन'), 1e4], dust: [1e-6, t2('1 mg grain', '1 mg का दाना'), 1], ball: [0.1, t2('100 g ball', '100 g की गेंद'), 10] };
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = Object.keys(c).filter((k) => !['mode', 'thing'].includes(k)).map((k) => 'unknown key: ' + k);
    if (!['broglie', 'blur'].includes(c.mode)) e.push('mode must be broglie or blur');
    if (c.thing != null && !Object.prototype.hasOwnProperty.call(TH, c.thing)) e.push('thing must be one of ' + Object.keys(TH).join(', '));
    return e;
  }
  const keys = (c) => (c.mode === 'broglie' ? { targets: ['thing:*', 'slider:speed'], events: ['moved', 'atomsize', 'toosmall', 'faster', 'slower', ...Object.keys(TH).map((k) => 'thing:' + k)] } : { targets: ['thing:*', 'slider:place'], events: ['moved', 'squeezed', 'spread', 'steady', ...Object.keys(TH).map((k) => 'thing:' + k)] });
  const SUP = { '-': '⁻' }; '0123456789'.split('').forEach((d, i) => { SUP[d] = '⁰¹²³⁴⁵⁶⁷⁸⁹'[i]; });
  const sci = (v) => { let e = Math.floor(Math.log10(v)), m = v / 10 ** e; if (m >= 9.995) { m = 1; e++; } return e >= -1 && e <= 3 ? String(+v.toPrecision(3)) : `${m.toFixed(2)} × 10${String(e).replace(/./g, (x) => SUP[x])}`; };
  const css = `
.matw > * { flex: 0 0 auto; }
.matw { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.matw-pad { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 8px; } .matw svg { width: 100%; max-width: 460px; display: block; margin: 0 auto; }
.matw-row { display: flex; flex-wrap: wrap; gap: 8px; } .matw button { min-height: 44px; flex: 1 1 40%; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 10px; font: inherit; font-weight: 700; cursor: pointer; }
.matw button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; } .matw label { display: grid; font-weight: 700; } .matw input { width: 100%; min-height: 44px; accent-color: #E8702A; }
.matw-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 64px; } .matw-big { margin: 0; text-align: center; font-size: 20px; font-weight: 800; }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), wave = c.mode === 'broglie', S = { th: c.thing || 'electron', v: 0, x: -9 }; S.v = Math.log10(TH[S.th][2]); let dead = false;
    root.innerHTML = `<div class="matw"><div class="matw-row">${Object.keys(TH).map((k) => `<button type="button" data-key="thing:${k}">${esc(api.t(TH[k][1]))}</button>`).join('')}</div><div class="matw-pad"><svg viewBox="0 0 360 ${wave ? 236 : 210}" role="img" aria-label="${wave ? t('The wave of the moving thing and a ruler of sizes', 'चलती चीज़ की तरंग और आकारों का पैमाना') : t('A patch for the position and arrows for the possible speeds', 'जगह के लिए धब्बा और संभव वेगों के तीर')}"></svg></div><p class="matw-big" aria-live="polite"></p><label><span class="ls"></span><input type="range" ${wave ? 'min="0" max="7" step="0.1" data-key="slider:speed"' : 'min="-12" max="-6" step="0.1" data-key="slider:place"'}></label><p class="matw-note"></p></div>`;
    const q = (s) => root.querySelector(s), tx = (s, x, y, o = {}) => `<text x="${x}" y="${y}" font-size="13" font-weight="700" text-anchor="${o.a || 'middle'}" fill="${o.f || '#1C1B1A'}">${s}</text>`;
    const lam = () => h / (TH[S.th][0] * 10 ** S.v), dv = () => h / (4 * Math.PI * TH[S.th][0] * 10 ** S.x);
    function draw() {
      let s = '';
      root.querySelectorAll('button[data-key]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.key === 'thing:' + S.th)));
      if (wave) {
        const l = lam(), e = Math.log10(l), seen = e > -13, X = (p) => 22 + (p + 37) * 9.6, small = S.th === 'electron' || S.th === 'proton', px = Math.max(9, Math.min(150, 26 * 2 ** ((e + 10) * 0.75)));
        s += `<rect x="6" y="6" width="348" height="104" rx="12" fill="#E3EEF9"/>`; if (seen) { let p = 'M14 58'; for (let x = 0; x <= 332; x += 2) p += `L${14 + x} ${(58 - 34 * Math.sin(x / px * 6.283) * Math.exp(-(((x - 166) / 120) ** 2))).toFixed(1)}`; s += `<path d="${p}" fill="none" stroke="#6D28D9" stroke-width="3"/>`; } else s += `<path d="M14 58H346" stroke="#6D28D9" stroke-width="3"/>` + tx(t('waves far too short to draw', 'तरंग इतनी छोटी कि बन नहीं सकती'), 180, 100);
        s += `<circle cx="180" cy="58" r="${small ? 8 : S.th === 'dust' ? 11 : 20}" fill="#E8702A" stroke="#1C1B1A" stroke-width="2"/>`;
        s += `<path d="M22 172H342" stroke="#1C1B1A" stroke-width="3"/>` + [[-35, '10⁻³⁵'], [-25, '10⁻²⁵'], [-15, '10⁻¹⁵'], [-10, '10⁻¹⁰'], [-4, '10⁻⁴']].map(([p, n], i) => `<path d="M${X(p)} 164v16" stroke="#1C1B1A" stroke-width="2"/>${tx(n, X(p) + (i === 2 ? -8 : i === 3 ? 6 : 0), 197)}`).join('') + tx(t('nucleus', 'नाभिक'), X(-15) - 10, 216, { f: '#B42318' }) + tx(t('atom', 'परमाणु'), X(-10) + 8, 216, { f: '#0F766E' }) + tx(t('hair', 'बाल'), X(-4), 216) + `<path d="M${X(e)} 162l-10 -20h20z" fill="#6D28D9" stroke="#1C1B1A" stroke-width="1.5"/>` + tx('λ', X(e), 136, { f: '#6D28D9' }) + tx(t('size in m', 'आकार m में'), 60, 231);
        q('.matw-big').textContent = `λ = ${sci(l)} m`; q('.ls').textContent = `${api.t(t2('Speed', 'वेग'))}: ${sci(10 ** S.v)} m s⁻¹`; q('input').value = S.v;
        q('.matw-note').innerHTML = seen ? t('A wave of this size can be tested: crystals spread it out, as they do X-rays.', 'इस आकार की तरंग जाँची जा सकती है: क्रिस्टल इसे X-किरणों की तरह फैला देते हैं।') : t('This wavelength is smaller than a nucleus by a huge factor. No experiment can show it.', 'यह तरंगदैर्घ्य नाभिक से भी बेहद छोटी है। कोई प्रयोग इसे नहीं दिखा सकता।');
      } else {
        const d = dv(), w = 14 + (S.x + 12) * 24, a = Math.max(0, Math.min(150, (Math.log10(d) + 1) * 18));
        s += `<rect x="6" y="6" width="348" height="92" rx="12" fill="#E3EEF9"/>` + tx(t('Where is it?', 'वह कहाँ है?'), 14, 24, { a: 'start' }); for (let i = 0; i < 60; i++) { const u = Math.sin(i * 12.9898) * 43758.5453, r = u - Math.floor(u), g = Math.sin(i * 78.233) * 12543.123, r2 = g - Math.floor(g); s += `<circle cx="${(180 + (r - 0.5) * w * 2).toFixed(1)}" cy="${(34 + r2 * 54).toFixed(1)}" r="3" fill="#6D28D9" opacity=".75"/>`; }
        s += `<rect x="6" y="106" width="348" height="98" rx="12" fill="#FBF1D3"/>` + tx(t('How fast is it?', 'उसका वेग कितना है?'), 14, 124, { a: 'start' }); if (a < 3) s += `<path d="M130 160H226M216 153l10 7l-10 7" fill="none" stroke="#C2410C" stroke-width="4"/>`; else for (let i = -3; i <= 3; i++) s += `<path d="M180 ${163 + i * 9}H${(180 + a * i / 3).toFixed(1)}" stroke="#C2410C" stroke-width="3.5"/><circle cx="${(180 + a * i / 3).toFixed(1)}" cy="${163 + i * 9}" r="4.5" fill="#C2410C"/>`;
        q('svg').innerHTML = s; q('.matw-big').textContent = `Δv = ${sci(d)} m s⁻¹`; q('.ls').textContent = `Δx: ${sci(10 ** S.x)} m`; q('input').value = S.x;
        q('.matw-note').innerHTML = d > 1 ? t('Pin the place more tightly and the spread of speeds grows. Both cannot be sharp together.', 'जगह को जितना पक्का करोगे, वेग का फैलाव उतना बढ़ेगा। दोनों एक साथ पक्के नहीं हो सकते।') : t('The spread in speed is far too small to matter. This thing has a clear path.', 'वेग का फैलाव इतना छोटा है कि फ़र्क़ नहीं पड़ता। इस चीज़ का रास्ता साफ़ है।');
      }
      q('svg').innerHTML = s;
    }
    function fire(old) { api.emit('moved'); if (wave) { const e = Math.log10(lam()); if (e >= -10.6 && e <= -9.4) api.emit('atomsize'); if (e < -16) api.emit('toosmall'); if (old != null) api.emit(S.v > old ? 'faster' : 'slower'); api.record(`${TH[S.th][1].en}: ${lam().toExponential(2)} m`); } else { if (S.x <= -10.95) api.emit('squeezed'); if (S.x >= -7) api.emit('spread'); if (dv() < 1e-10) api.emit('steady'); api.record(`${TH[S.th][1].en}: ${dv().toExponential(2)} m/s`); } }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead) return; const k = b.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; } S.th = k.slice(6); if (wave) S.v = Math.log10(TH[S.th][2]); draw(); api.emit(k); fire(); };
    const input = (ev) => { const k = ev.target.dataset.key; if (dead || !k) return; const f = wave ? 'v' : 'x', old = S[f]; if (!api.allowed(k)) { ev.target.value = old; api.nudge(k); return; } S[f] = +ev.target.value; draw(); fire(old); };
    root.addEventListener('click', click); root.addEventListener('input', input); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.removeEventListener('input', input); root.innerHTML = ''; } };
  }
  NCA_T.register({ id: 'matterwave', css, validate, keys, mount, demo: { mode: 'broglie', thing: 'electron' },
    meta: { id: 'matterwave', colour: '#6D28D9', tier: 'light', name: t2('Matter waves', 'द्रव्य तरंगें'), about: t2('See the wavelength of moving things, or squeeze an electron and watch its speed blur.', 'चलती चीज़ों की तरंगदैर्घ्य देखो, या इलेक्ट्रॉन को दबाकर उसके वेग को धुंधला होते देखो।'), subjects: 'chemistry 11, physics 12 (de Broglie relation, uncertainty principle)', config: "{ mode: 'broglie'|'blur', thing?: 'electron'|'proton'|'dust'|'ball' }", targets: ['thing:*', 'slider:speed', 'slider:place'], events: ['moved', 'atomsize', 'toosmall', 'faster', 'slower', 'squeezed', 'spread', 'steady', 'thing:electron', 'thing:proton', 'thing:dust', 'thing:ball'], notes: 'broglie: atomsize near 10⁻¹⁰ m, toosmall below 10⁻¹⁶ m. blur: squeezed at 10⁻¹¹ m or less, spread at 10⁻⁷ m or more, steady when Δv is under 10⁻¹⁰ m/s.' } });
})();
