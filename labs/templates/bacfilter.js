// Template: The filter experiment (Ivanowsky, Beijerinck). The child chooses a sap, filters it or not, and puts it on a
// healthy tobacco leaf or a food dish. Rules: a bacteria-proof filter holds back bacteria but lets the virus through; the
// virus infects the living leaf but grows nothing on the dish. Config: { dish: true }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = Object.keys(c).filter((k) => k !== 'dish').map((k) => 'unknown key: ' + k);
    if (typeof c.dish !== 'boolean') e.push('dish must be true or false');
    return e;
  }
  const keys = (c) => ({ targets: ['sap:sick', 'sap:healthy', 'filter:none', 'filter:proof', 'onto:leaf', ...(c.dish ? ['onto:dish'] : []), 'clear'], events: ['sap:sick', 'sap:healthy', 'filter:none', 'filter:proof', 'result:mosaic', 'result:healthy', 'result:colonies', 'result:clean', 'cleared'] });
  const css = `
.bfl > * { flex: 0 0 auto; }
.bfl { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.bfl-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.bfl button { min-height: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 12px; font: inherit; font-weight: 700; cursor: pointer; }
.bfl button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.bfl svg { width: 100%; max-width: 420px; align-self: center; height: auto; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; }
.bfl svg text { font: 700 13px var(--font-body, sans-serif); fill: #1C1B1A; }
.bfl-drop { animation: bfl-fall 1s ease-in; } @keyframes bfl-fall { from { transform: translateY(-34px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .bfl-drop { animation: none; } }
.bfl-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; text-align: center; }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi }));
    const S = { sap: '', filter: '', onto: '', log: [] };
    let dead = false;
    const btn = (key, html, on) => `<button type="button" data-key="${key}" aria-pressed="${!!on}">${html}</button>`;
    const lbl = (x, y, s) => `<text x="${x}" y="${y}" text-anchor="middle">${s}</text>`;
    const germs = (x, y, bact, virus) => (bact ? [[0, 0], [18, 8], [-14, 12]].map(([a, b]) => `<rect x="${x + a}" y="${y + b}" width="12" height="6" rx="3" fill="#0369A1"/>`).join('') : '') + (virus ? [[8, -6], [-8, -2], [4, 16], [22, -4], [-20, 2]].map(([a, b]) => `<circle cx="${x + a}" cy="${y + b}" r="2.5" fill="#B42318"/>`).join('') : '');
    const result = () => {
      if (!S.onto) return '';
      const sick = S.sap === 'sick';
      if (S.onto === 'leaf') return sick ? 'mosaic' : 'healthy';
      return S.filter === 'none' ? 'colonies' : 'clean';
    };
    function draw() {
      const r = result(), sick = S.sap === 'sick';
      const MSG = { mosaic: t('The leaf shows the mosaic disease.', 'पत्ती पर मोज़ेक रोग आ गया।'), healthy: t('The leaf stays healthy.', 'पत्ती स्वस्थ रही।'), colonies: t('Bacterial colonies grow on the dish.', 'डिश पर बैक्टीरिया की बस्तियाँ उगीं।'), clean: t('Nothing grows on the dish.', 'डिश पर कुछ नहीं उगा।') };
      let target = `<path d="M180 190C230 150 318 170 340 214C300 262 214 264 180 190Z" fill="#E4F3EA" stroke="#0F766E" stroke-width="3"/><path d="M180 190Q262 208 340 214M232 200l20-22M258 208l24-20M250 210l14 30M282 212l20 24" stroke="#0F766E" stroke-width="1.5" fill="none"/>` + lbl(264, 284, t('tobacco leaf', 'तंबाकू की पत्ती'));
      if (S.onto === 'dish') target = `<ellipse cx="262" cy="214" rx="80" ry="40" fill="#FBF1D3" stroke="#C2410C" stroke-width="3"/>` + lbl(262, 284, t('food dish', 'भोजन वाली डिश'));
      if (r === 'mosaic') target += `<g class="bfl-drop">${[[222, 196], [256, 188], [288, 214], [244, 226], [312, 208], [268, 240]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="12" ry="7" fill="#FBF1D3" stroke="#C2410C"/>`).join('')}</g>`;
      if (r === 'colonies') target += `<g class="bfl-drop">${[[232, 206], [270, 196], [296, 224], [250, 232]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#0369A1"/>`).join('')}</g>`;
      root.innerHTML = `<div class="bfl">
        <div class="bfl-row">${btn('sap:sick', t('Sap of a sick plant', 'बीमार पौधे का रस'), S.sap === 'sick')}${btn('sap:healthy', t('Sap of a healthy plant', 'स्वस्थ पौधे का रस'), S.sap === 'healthy')}</div>
        <div class="bfl-row">${btn('filter:none', t('No filter', 'बिना छाने'), S.filter === 'none')}${btn('filter:proof', t('Bacteria-proof filter', 'बैक्टीरिया रोकने वाला फ़िल्टर'), S.filter === 'proof')}</div>
        <div class="bfl-row">${btn('onto:leaf', t('Put on a leaf', 'पत्ती पर डालो'), S.onto === 'leaf')}${c.dish ? btn('onto:dish', t('Put on a food dish', 'डिश पर डालो'), S.onto === 'dish') : ''}${btn('clear', t('Start again', 'फिर से'))}</div>
        <svg viewBox="0 0 360 296" role="img" aria-label="${r ? MSG[r] : t('Filter set-up', 'फ़िल्टर का इंतज़ाम')}">
          <path d="M30 24H122L106 108H46Z" fill="${S.sap ? '#E4F3EA' : '#FFFDF9'}" stroke="#1C1B1A" stroke-width="2"/>${S.sap ? germs(72, 56, true, sick) : ''}${lbl(76, 16, t('sap', 'रस'))}
          ${S.filter === 'proof' ? '<path d="M44 116H108" stroke="#6D28D9" stroke-width="7" stroke-dasharray="6 3"/>' + lbl(186, 120, t('filter', 'फ़िल्टर')) + '<path d="M112 116H158" stroke="#1C1B1A" stroke-width="1.2"/>' : ''}
          <path d="M70 108V128M82 108V128" stroke="#1C1B1A" stroke-width="2" fill="none"/>
          <path d="M40 150V240Q40 256 56 256H96Q112 256 112 240V150" fill="${S.filter ? '#E4F3EA' : '#FFFDF9'}" stroke="#1C1B1A" stroke-width="2"/>
          ${S.filter && S.sap ? `<g class="bfl-drop">${germs(68, 214, S.filter === 'none', sick)}</g>` : ''}${lbl(76, 284, t('liquid collected', 'जमा रस'))}
          ${S.onto ? '<path d="M118 190C142 160 160 160 178 180M178 180l-13-2M178 180l-2-13" stroke="#E8702A" stroke-width="3" fill="none"/>' : ''}${target}</svg>
        <p class="bfl-note" aria-live="polite">${r ? MSG[r] : !S.sap ? t('Choose a sap.', 'रस चुनो।') : !S.filter ? t('Filter it, or not.', 'छानो, या न छानो।') : t('Now put it somewhere.', 'अब इसे कहीं डालो।')}</p></div>`;
    }
    function act(key) {
      const [a, v] = key.split(':'), out = [];
      if (a === 'sap') { Object.assign(S, { sap: v, filter: '', onto: '' }); out.push(key); }
      else if (a === 'filter') { if (!S.sap) return; S.filter = v; S.onto = ''; out.push(key); }
      else if (a === 'onto') { if (!S.sap || !S.filter) return; S.onto = v; out.push('result:' + result()); api.record(api.t({ en: S.sap + ' sap, ' + S.filter + ' → ' + result(), hi: S.sap + ' रस, ' + S.filter + ' → ' + result() })); }
      else { Object.assign(S, { sap: '', filter: '', onto: '' }); out.push('cleared'); }
      draw(); out.forEach((e) => api.emit(e));
      const f = root.querySelector(`[data-key="${key}"]`); if (f) f.focus({ preventScroll: true });
    }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead) return; const k = b.getAttribute('data-key'); if (!api.allowed(k)) { api.nudge(k); return; } act(k); };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'bacfilter', css, validate, keys, mount, demo: { dish: true },
    meta: { id: 'bacfilter', colour: '#0F766E', tier: 'medium', name: t2('The filter experiment', 'फ़िल्टर वाला प्रयोग'), about: t2('Filter a sick plant\'s sap and test what still causes disease.', 'बीमार पौधे का रस छानो और परखो कि रोग अब भी क्या फैलाता है।'), subjects: 'biology 11 (viruses), science 8–9 (micro-organisms)', config: '{ dish: true|false }', targets: ['sap:sick', 'sap:healthy', 'filter:none', 'filter:proof', 'onto:leaf', 'onto:dish', 'clear'], events: ['sap:<s>', 'filter:<f>', 'result:mosaic|healthy|colonies|clean', 'cleared'], notes: 'A schematic of the classic experiment.' },
  });
})();
