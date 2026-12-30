// Template: Survey plot. A model garden or pond edge is surveyed in three plot sizes. The child taps organisms in the plot
// to identify each different kind, records the plot, and reads the graph of kinds found against area. The count is always
// worked out from the organisms inside the plot; nothing is typed in. Config: { site: 'garden'|'pond' }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const KIND = {
    grass: ['🌾', t2('Grass', 'घास')], ant: ['🐜', t2('Ant', 'चींटी')], sparrow: ['🐦', t2('Bird', 'चिड़िया')], neem: ['🌳', t2('Tree', 'पेड़')],
    butterfly: ['🦋', t2('Butterfly', 'तितली')], snail: ['🐌', t2('Snail', 'घोंघा')], mushroom: ['🍄', t2('Mushroom (a fungus)', 'मशरूम (कवक)')],
    spider: ['🕷️', t2('Spider', 'मकड़ी')], lizard: ['🦎', t2('Lizard', 'छिपकली')], flower: ['🌼', t2('Flowering herb', 'फूल वाला पौधा')],
    bee: ['🐝', t2('Honeybee', 'मधुमक्खी')], frog: ['🐸', t2('Frog', 'मेंढक')], fish: ['🐟', t2('Fish', 'मछली')], duck: ['🦆', t2('Duck', 'बत्तख')], beetle: ['🐞', t2('Beetle', 'भृंग')],
  };
  // [kind, ring]: ring 1 is inside the small plot, 2 inside the medium plot, 3 only inside the large plot.
  const SITE = {
    garden: { n: t2('A model garden', 'एक मॉडल बग़ीचा'), o: [['grass', 1], ['ant', 1], ['grass', 1], ['ant', 1], ['flower', 1], ['butterfly', 2], ['flower', 2], ['snail', 2], ['ant', 2], ['grass', 2], ['spider', 2], ['neem', 3], ['sparrow', 3], ['mushroom', 3], ['lizard', 3], ['bee', 3], ['grass', 3], ['butterfly', 3], ['beetle', 3]] },
    pond: { n: t2('A model pond edge', 'एक मॉडल तालाब किनारा'), o: [['grass', 1], ['snail', 1], ['grass', 1], ['ant', 1], ['frog', 2], ['snail', 2], ['beetle', 2], ['flower', 2], ['spider', 2], ['grass', 2], ['fish', 3], ['duck', 3], ['neem', 3], ['sparrow', 3], ['butterfly', 3], ['frog', 3], ['bee', 3]] },
  };
  const AREA = [null, 1, 4, 16];
  // fixed places inside the three nested squares (viewBox 320 × 320)
  const AT = {
    1: [[140, 140], [180, 148], [150, 182], [184, 184], [161, 161]],
    2: [[100, 100], [160, 92], [222, 104], [92, 164], [228, 170], [108, 224], [170, 230], [224, 226]],
    3: [[36, 36], [120, 34], [204, 40], [284, 34], [38, 130], [286, 128], [36, 224], [284, 224], [60, 286], [150, 284], [240, 288]],
  };
  function place(site) { const n = { 1: 0, 2: 0, 3: 0 }; return SITE[site].o.map(([k, r], i) => ({ i, k, r, xy: AT[r][n[r]++ % AT[r].length] })); }
  const kindsIn = (site, size) => [...new Set(SITE[site].o.filter((o) => o[1] <= size).map((o) => o[0]))];
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = Object.keys(c).filter((k) => k !== 'site').map((k) => 'unknown key: ' + k);
    if (!Object.prototype.hasOwnProperty.call(SITE, c.site)) e.push('site must be one of ' + Object.keys(SITE).join(', '));
    return e;
  }
  const keys = () => ({ targets: ['size:1', 'size:2', 'size:3', 'organism:*', 'record'], events: ['size:1', 'size:2', 'size:3', 'found', 'allfound:1', 'allfound:2', 'allfound:3', 'recorded:1', 'recorded:2', 'recorded:3', 'graphed'] });
  const css = `
.spc > * { flex: 0 0 auto; }
.spc { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.spc-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.spc button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 14px; font: inherit; font-weight: 700; cursor: pointer; }
.spc button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.spc svg { width: 100%; max-width: 420px; margin: 0 auto; display: block; border-radius: 18px; background: #FFFDF9; border: 1.5px solid #E7E1D6; }
.spc [role="button"] { cursor: pointer; outline-offset: 2px; }
.spc-list { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; font-weight: 700; font-size: 14px; }
.spc-list span { padding: 4px 10px; border-radius: 10px; background: #E4F3EA; color: #1C1B1A; }
.spc-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; text-align: center; }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), T = (x) => esc(api.t(x));
    const org = place(c.site), S = { size: 1, found: [], done: {} };
    let dead = false;
    const full = () => kindsIn(c.site, S.size).every((k) => S.found.includes(k));
    const graph = () => {
      const X = (a) => 44 + a * 16, Y = (n) => 130 - n * 7;
      const pts = [1, 2, 3].filter((s) => S.done[s]).map((s) => [X(AREA[s]), Y(S.done[s]), S.done[s], AREA[s]]);
      return `<svg viewBox="0 0 320 170" role="img" aria-label="${t('Graph of kinds found against area', 'क्षेत्रफल के साथ मिले प्रकारों का ग्राफ़')}"><path d="M44 8V130H312" fill="none" stroke="#1C1B1A" stroke-width="1.5"/>${[0, 5, 10, 15].map((n) => `<text x="38" y="${Y(n) + 4}" font-size="11" text-anchor="end" fill="#1C1B1A">${n}</text>`).join('')}${[1, 4, 16].map((a) => `<text x="${X(a)}" y="144" font-size="11" text-anchor="middle" fill="#1C1B1A">${a}</text>`).join('')}<text x="178" y="163" font-size="12" text-anchor="middle" fill="#1C1B1A">${t('Area of plot (units)', 'प्लॉट का क्षेत्रफल (इकाई)')}</text><text x="50" y="14" font-size="12" fill="#1C1B1A">${t('Kinds found', 'मिले प्रकार')}</text>${pts.length > 1 ? `<path d="M${pts.map((p) => p[0] + ' ' + p[1]).join('L')}" fill="none" stroke="#0F766E" stroke-width="2.5"/>` : ''}${pts.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="#E8702A"/><text x="${p[0] + 8}" y="${p[1] - 6}" font-size="13" font-weight="700" fill="#1C1B1A">${p[2]}</text>`).join('')}</svg>`;
    };
    function draw() {
      const half = [null, 40, 90, 156][S.size];
      root.innerHTML = `<div class="spc">
        <div class="spc-row" role="group" aria-label="${t('Plot size', 'प्लॉट का आकार')}">${[1, 2, 3].map((s) => `<button type="button" data-key="size:${s}" aria-pressed="${S.size === s}">${[null, t('Small: 1', 'छोटा: 1'), t('Medium: 4', 'मझला: 4'), t('Large: 16', 'बड़ा: 16')][s]}</button>`).join('')}</div>
        <svg viewBox="0 0 320 320" role="group" aria-label="${T(SITE[c.site].n)}">${[1, 2, 3].map((s) => { const h = [null, 40, 90, 156][s]; return `<rect x="${160 - h}" y="${160 - h}" width="${2 * h}" height="${2 * h}" rx="10" fill="none" stroke="#E7E1D6" stroke-width="1.5"/>`; }).join('')}
          <rect x="${160 - half}" y="${160 - half}" width="${2 * half}" height="${2 * half}" rx="10" fill="#E4F3EA" opacity=".55" stroke="#0F766E" stroke-width="2.5"/>
          ${org.map((o) => { const inside = o.r <= S.size, hit = inside && S.found.includes(o.k); return `<g ${inside ? `data-key="organism:${o.i}" role="button" tabindex="0" aria-label="${T(KIND[o.k][1])}"` : 'aria-hidden="true" opacity=".25"'}><circle cx="${o.xy[0]}" cy="${o.xy[1]}" r="${S.size === 3 ? 17 : 19}" fill="${hit ? '#FBF1D3' : 'transparent'}" stroke="${hit ? '#E8702A' : 'none'}" stroke-width="2"/><text x="${o.xy[0]}" y="${o.xy[1] + 8}" font-size="22" text-anchor="middle">${KIND[o.k][0]}</text></g>`; }).join('')}</svg>
        <div class="spc-list" aria-live="polite">${S.found.filter((k) => kindsIn(c.site, S.size).includes(k)).map((k) => `<span>${KIND[k][0]} ${T(KIND[k][1])}</span>`).join('')}</div>
        <div class="spc-row"><button type="button" data-key="record">${t('Record this plot', 'यह प्लॉट दर्ज करो')}</button></div>
        <p class="spc-note" aria-live="polite">${full() ? t('Every kind in this plot is identified. Kinds here:', 'इस प्लॉट का हर प्रकार पहचान लिया। यहाँ प्रकार:') + ' ' + kindsIn(c.site, S.size).length : t('Tap the organisms until every different kind in the green plot is named.', 'हरे प्लॉट के जीवों पर तब तक टैप करो जब तक हर अलग प्रकार का नाम न आ जाए।')}</p>
        ${graph()}</div>`;
    }
    function act(k) {
      const [a, v] = k.split(':'), out = [];
      if (a === 'size') { S.size = +v; out.push('size:' + v); if (full()) out.push('allfound:' + v); }
      else if (a === 'organism') {
        const o = org[+v]; if (!o || o.r > S.size) return;
        if (!S.found.includes(o.k)) { S.found.push(o.k); out.push('found'); api.toast(api.t(KIND[o.k][1])); if (full()) out.push('allfound:' + S.size); }
        else api.toast(api.t({ en: 'Same kind again: it adds no new kind.', hi: 'वही प्रकार दोबारा: नया प्रकार नहीं जुड़ता।' }));
      } else if (a === 'record') {
        if (!full()) { api.toast(api.t({ en: 'Name every kind in the plot first.', hi: 'पहले प्लॉट का हर प्रकार पहचानो।' })); return; }
        S.done[S.size] = kindsIn(c.site, S.size).length; out.push('recorded:' + S.size);
        api.record(api.t({ en: 'Plot area', hi: 'प्लॉट क्षेत्रफल' }) + ' ' + AREA[S.size] + ': ' + S.done[S.size]);
        if (S.done[1] && S.done[2] && S.done[3]) { out.push('graphed'); api.celebrate(); }
      } else return;
      draw(); out.forEach((e) => api.emit(e));
    }
    const go = (ev) => {
      if (ev.type === 'keydown' && !(ev.key === 'Enter' || ev.key === ' ')) return;
      const b = ev.target.closest('[data-key]'); if (!b || dead || (ev.type === 'keydown' && b.tagName === 'BUTTON')) return;
      ev.preventDefault();
      if (!api.allowed(b.dataset.key)) { api.nudge(b.dataset.key); return; }
      act(b.dataset.key);
    };
    root.addEventListener('click', go); root.addEventListener('keydown', go); draw();
    return { destroy() { dead = true; root.removeEventListener('click', go); root.removeEventListener('keydown', go); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'speciescount', css, validate, keys, mount, demo: { site: 'garden' },
    meta: { id: 'speciescount', colour: '#0F766E', tier: 'medium', name: t2('Survey plot', 'सर्वे प्लॉट'), about: t2('Survey bigger and bigger plots, identify each kind, and graph kinds found against area.', 'छोटे से बड़े प्लॉट का सर्वे करो, हर प्रकार पहचानो और क्षेत्रफल के साथ ग्राफ़ बनाओ।'), subjects: 'biology 11–12 (biodiversity, ecology sampling), science 6, evs', config: "{ site: 'garden'|'pond' }", targets: ['size:1', 'size:2', 'size:3', 'organism:*', 'record'], events: ['size:<n>', 'found', 'allfound:<n>', 'recorded:<n>', 'graphed'], notes: 'A model site: counts come from the organisms drawn inside the plot.' },
  });
})();
