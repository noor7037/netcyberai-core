// Template: Geography scene. One drawn scene that changes as the child moves a slider or taps the drawing, by a rule
// printed under it. Config: { scene, rule: {en,hi}, control: {en,hi}, stages?: [{ id, label: {en,hi}, note: {en,hi} }] }
// scene:
//   'expand'   galaxies on a stretching space: distance = starting distance x stretch; tap a galaxy to measure it.
//   'light'    a light pulse from a star: distance = years x 9.461 million million km.
//   'collapse' cloud -> disc with a core -> small bodies -> planets (4 stages).
//   'sink'     heating a young planet: dense matter sinks, light matter rises (3 stages).
//   'history'  the Earth at moments of its history (5 stages).
//   'drift'    continents as plain shapes, not real outlines, from one land mass to today (3 or 4 stages).
//   'india'    India as a marker moving north from the southern hemisphere to Asia (3 or 4 stages).
//   'fit'      two facing coasts closing: matching rock belts line up (3 stages).
//   'spread'   new sea floor forms at a mid-ocean ridge and pushes older rock out on both sides, 2.5 cm a year each side (4 stages).
//   'probe'    a slice of the earth drawn to scale: how far down rock, mine, deepest drill and the centre are (4 stages).
//   'crack'    water freezing in a rock crack, night after night (model: the rock splits on the 8th night).
//   'slope'    loose material on a slope (model: it holds up to 35 degrees; water takes 10 away, roots add 5).
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const isBi = (x) => !!x && typeof x.en === 'string' && typeof x.hi === 'string' && !!x.en.trim() && !!x.hi.trim();
  const STAGED = { collapse: [4, 4], sink: [3, 3], history: [5, 5], drift: [3, 4], india: [3, 4], fit: [3, 3], probe: [4, 4], spread: [4, 4] };
  const SCENES = ['expand', 'light', 'crack', 'slope', ...Object.keys(STAGED)];
  const GAL = [['A', 214, 92], ['B', 122, 134], ['C', 206, 160], ['D', 132, 80]];
  const HOME = [176, 116];
  const css = `
.gs{font-family:var(--font-body,system-ui,sans-serif);color:var(--ink);width:100%;display:flex;flex-direction:column;gap:8px}
.gs>*{flex:0 0 auto}
.gs *{box-sizing:border-box}
.gs p{margin:0;line-height:1.4}
.gs svg{display:block;width:100%;height:auto;border-radius:12px;background:#FFFDF9;border:1.5px solid #E7E1D6}
.gs svg text{font-family:var(--font-body,system-ui);font-weight:700;fill:#1C1B1A;font-size:13px}
.gs-mv{transition:transform .6s,opacity .6s}
.gs-tap{cursor:pointer}
.gs-ctl{font-weight:700;font-size:.9rem;display:flex;flex-direction:column;gap:4px}
.gs input[type=range]{width:100%;min-height:44px;accent-color:#C2410C}
.gs-row{display:flex;gap:8px}
.gs button{flex:1;min-height:46px;border-radius:10px;border:1.5px solid #0369A1;background:#E3EEF9;color:#1C1B1A;font:700 .86rem/1.2 var(--font-display,inherit);cursor:pointer}
.gs button[aria-pressed=true]{background:#0369A1;color:#fff}
.gs-out{background:#E4F3EA;color:#1C1B1A;border-radius:10px;padding:8px 10px;font-weight:700;font-size:.9rem}
.gs-rule{font-size:.82rem;background:#FBF1D3;color:#1C1B1A;border-radius:10px;padding:6px 10px}
@media (prefers-reduced-motion:reduce){.gs-mv{transition:none}}
`;
  function validate(c) {
    const e = [];
    if (!c || !SCENES.includes(c.scene)) return ['scene: one of ' + SCENES.join(', ')];
    Object.keys(c).forEach((k) => { if (!['scene', 'rule', 'control', 'stages'].includes(k)) e.push('unknown key: ' + k); });
    if (!isBi(c.rule)) e.push('rule: {en, hi}');
    if (!isBi(c.control)) e.push('control: {en, hi}');
    const n = STAGED[c.scene];
    if (n) {
      if (!Array.isArray(c.stages) || c.stages.length < n[0] || c.stages.length > n[1]) e.push(`stages: ${n[0]} to ${n[1]} entries`);
      else c.stages.forEach((s, i) => { if (!s || !/^[a-z0-9-]{1,24}$/.test(s.id || '') || !isBi(s.label) || !isBi(s.note)) e.push(`stages[${i}]: id, label, note`); });
    } else if (c.stages) e.push('stages: not used by this scene');
    return e;
  }
  function keys(c) {
    const s = c && c.scene;
    const stages = (c && Array.isArray(c.stages) ? c.stages : []).map((x) => 'stage:' + (x && x.id));
    if (STAGED[s]) return { targets: ['slider:v'], events: stages };
    if (s === 'expand') return { targets: ['slider:v', ...GAL.map((g) => 'galaxy:' + g[0])], events: [...GAL.map((g) => 'measured:' + g[0]), 'stretched:2', 'stretched:3'] };
    if (s === 'light') return { targets: ['slider:v'], events: ['years:1', 'years:4', 'years:8'] };
    if (s === 'crack') return { targets: ['slider:v', 'toggle:water'], events: ['split', 'held', 'water:on', 'water:off'] };
    return { targets: ['slider:v', 'toggle:water', 'toggle:plants'], events: ['slide', 'holds', 'water:on', 'water:off', 'plants:on', 'plants:off'] };
  }
  const C = (x, y, r, f, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${extra}/>`;
  const TX = (x, y, s, a = 'middle') => `<text x="${x}" y="${y}" text-anchor="${a}">${s}</text>`;
  const P = (d, st, w = 2, f = 'none') => `<path d="${d}" fill="${f}" stroke="${st}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  // Seeded scatter so the same picture is drawn every time.
  const spot = (i, r) => { const a = i * 2.39996, d = Math.sqrt((i + 0.5) / 60) * r; return [Math.cos(a) * d, Math.sin(a) * d]; };
  function mount(root, c, api) {
    const T = (x) => esc(api.t(x));
    const W = (en, hi) => T(t2(en, hi));
    const S = { v: c.scene === 'expand' ? 1 : c.scene === 'light' ? 0 : c.scene === 'slope' ? 20 : 0, pick: null, water: false, plants: false };
    const range = c.scene === 'expand' ? [1, 3, 0.5] : c.scene === 'light' ? [0, 8, 1] : c.scene === 'crack' ? [0, 10, 1] : c.scene === 'slope' ? [20, 45, 5] : [0, c.stages.length - 1, 1];
    const limit = () => 35 - (S.water ? 10 : 0) + (S.plants ? 5 : 0);
    const nights = () => (S.water ? S.v : 0);
    const SCENE = {
      expand() {
        const k = S.v;
        let g = `<rect width="360" height="230" fill="#1C1B1A"/>`;
        const at = (x, y) => [HOME[0] + (x - HOME[0]) * k, HOME[1] + (y - HOME[1]) * k];
        const gal = (x, y, col) => `<ellipse cx="${x}" cy="${y}" rx="11" ry="5" fill="${col}" transform="rotate(-25 ${x} ${y})"/>${C(x, y, 3, '#FFFDF9')}`;
        GAL.forEach(([id, x, y]) => {
          const [px, py] = at(x, y);
          if (S.pick === id) g += P(`M${HOME[0]} ${HOME[1]}L${px} ${py}`, '#E8702A', 2);
          g += `<g class="gs-tap" data-key="galaxy:${id}" role="button" tabindex="0" aria-label="${id}">${C(px, py, 22, 'transparent')}${gal(px, py, '#E3EEF9')}<text x="${px}" y="${py - 10}" text-anchor="middle" style="fill:#FFFDF9">${id}</text></g>`;
        });
        g += gal(HOME[0], HOME[1], '#E8702A') + `<text x="${HOME[0]}" y="${HOME[1] + 20}" text-anchor="middle" style="fill:#FFFDF9">${W('us', 'हम')}</text>`;
        const sel = GAL.find((x) => x[0] === S.pick);
        const d0 = sel ? Math.round(Math.hypot(sel[1] - HOME[0], sel[2] - HOME[1]) / 10) : 0;
        return [g, sel ? `${sel[0]}: ${d0} × ${k} = ${Math.round(d0 * k * 10) / 10} ${W('units', 'इकाई')}` : W('Tap a galaxy to measure it from us.', 'किसी गैलेक्सी पर टैप करके हमसे उसकी दूरी नापो।')];
      },
      light() {
        const x = 40 + S.v * 35;
        let g = `<rect width="360" height="230" fill="#1C1B1A"/>` + C(40, 110, 20, '#E8702A') + P('M40 110H320', '#6D28D9', 2);
        for (let i = 1; i <= 8; i++) g += P(`M${40 + i * 35} 102V118`, '#E7E1D6', 1.5) + `<text x="${40 + i * 35}" y="138" text-anchor="middle" style="fill:#FFFDF9">${i}</text>`;
        g += `<g class="gs-mv" style="transform:translate(${x - 40}px,0)">${C(40, 110, 8, '#FBF1D3')}</g>`;
        g += `<text x="180" y="166" text-anchor="middle" style="fill:#FFFDF9">${W('years of travel', 'सफ़र के साल')}</text><text x="40" y="70" text-anchor="middle" style="fill:#FFFDF9">${W('star', 'तारा')}</text>`;
        const km = Math.round(S.v * 9.461 * 100) / 100;
        return [g, `${S.v} × 9.461 = ${km} ${W('million million km', 'दस खरब (10¹²) km')}`];
      },
      collapse() {
        const i = S.v;
        let g = `<rect width="360" height="230" fill="#1C1B1A"/>`;
        if (i === 0) for (let n = 0; n < 60; n++) { const [x, y] = spot(n, 105); g += C(180 + x, 115 + y, 4, '#E3EEF9', 'opacity=".7"'); }
        if (i === 1) { g += `<ellipse cx="180" cy="115" rx="150" ry="38" fill="#6D28D9" opacity=".45"/><ellipse cx="180" cy="115" rx="100" ry="24" fill="#6D28D9" opacity=".55"/>` + C(180, 115, 30, '#E8702A'); for (let n = 0; n < 36; n++) { const [x, y] = spot(n, 140); g += C(180 + x, 115 + y * 0.25, 2.5, '#FBF1D3'); } }
        if (i === 2) { g += C(180, 115, 30, '#E8702A'); for (let n = 0; n < 40; n++) { const a = n * 2.39996, r = 52 + (n % 4) * 28; g += C(180 + Math.cos(a) * r, 115 + Math.sin(a) * r * 0.42, 3 + (n % 3), '#FBF1D3'); } }
        if (i === 3) { g += C(180, 115, 30, '#E8702A'); [[52, 6, '#FBE6E3'], [80, 10, '#E3EEF9'], [118, 18, '#FBF1D3'], [150, 14, '#E4F3EA']].forEach(([r, s, col], n) => { g += `<ellipse cx="180" cy="115" rx="${r}" ry="${r * 0.62}" fill="none" stroke="#E7E1D6" opacity=".4"/>` + C(180 + Math.cos(n * 1.9 + 0.5) * r, 115 + Math.sin(n * 1.9 + 0.5) * r * 0.62, s, col); }); }
        return [g, null];
      },
      sink() {
        let g = C(180, 115, 104, S.v === 0 ? '#E7E1D6' : S.v === 1 ? '#FBE6E3' : '#FBF1D3', 'stroke="#C2410C" stroke-width="3"');
        if (S.v === 2) g += C(180, 115, 70, '#E8702A', 'opacity=".55"') + C(180, 115, 38, '#B42318', 'opacity=".75"');
        for (let n = 0; n < 48; n++) {
          const heavy = n % 3 === 0, a = n * 2.39996;
          let [x, y] = spot(n, 96);
          if (S.v > 0) { const r = heavy ? (S.v === 2 ? 4 + (n % 9) * 3.6 : 20 + (n % 6) * 9) : (S.v === 2 ? 74 + (n % 5) * 6 : 50 + (n % 8) * 7); x = Math.cos(a) * r; y = Math.sin(a) * r; }
          g += `<g class="gs-mv" style="transform:translate(${x}px,${y}px)">${heavy ? C(180, 115, 6, '#1C1B1A') : C(180, 115, 4, '#FFFDF9', 'stroke="#0369A1" stroke-width="1.5"')}</g>`;
        }
        g += C(20, 214, 6, '#1C1B1A') + TX(32, 219, W('dense', 'भारी'), 'start') + C(300, 214, 4, '#FFFDF9', 'stroke="#0369A1" stroke-width="1.5"') + TX(312, 219, W('light', 'हल्का'), 'start');
        return [g, null];
      },
      history() {
        const i = S.v;
        const body = ['#B42318', '#C2410C', '#0369A1', '#0369A1', '#0369A1'][i];
        let g = `<rect width="360" height="230" fill="#FFFDF9"/>`;
        if (i > 0) g += C(180, 115, 108, i < 4 ? '#E7E1D6' : '#E3EEF9', 'opacity=".9"');
        g += C(180, 115, 86, body);
        if (i === 0) [[150, 90], [205, 130], [170, 155], [215, 80]].forEach(([x, y]) => { g += C(x, y, 14, '#E8702A'); });
        if (i === 1) { g += P('M130 150L152 128L166 140L190 112M200 160l14-30 24 8', '#FBF1D3', 4); [[140, 40], [180, 30], [222, 42]].forEach(([x, y]) => { g += P(`M${x} ${y}l-5 12M${x + 14} ${y + 4}l-5 12`, '#0369A1', 3); }); }
        if (i >= 2) g += P('M128 92q20 -22 44 -8t8 30q-28 14 -44 4z', '#0F766E', 2, '#E4F3EA') + P('M200 140q24 -12 40 4t-14 30q-26 2 -26 -34z', '#0F766E', 2, '#E4F3EA');
        if (i >= 2) [[140, 150], [162, 172], [220, 104]].forEach(([x, y]) => { g += P(`M${x} ${y}q6 -6 12 0t12 0`, '#E4F3EA', 3); });
        if (i >= 3) [[120, 130], [150, 186], [248, 118], [196, 66]].forEach(([x, y]) => { g += C(x, y, 5, 'none', 'stroke="#FFFDF9" stroke-width="2"'); });
        if (i === 4) g += TX(56, 40, 'O₂') + TX(304, 40, 'O₂') + TX(56, 200, 'O₂') + TX(304, 200, 'O₂');
        return [g, null];
      },
      drift() {
        const n = c.stages.length, i = S.v, k = i / (n - 1);
        const shapes = [['na', t2('N. America', 'उ. अमेरिका'), [146, 64], [66, 62], 'M-30 -22L26 -26L30 -4L6 24L-10 20Z'], ['eu', t2('Eurasia', 'यूरेशिया'), [208, 62], [240, 56], 'M-34 -24L36 -20L40 8L4 18L-32 4Z'], ['sa', t2('S. America', 'द. अमेरिका'), [150, 126], [88, 150], 'M-20 -28L22 -16L4 36L-10 30Z'], ['af', t2('Africa', 'अफ़्रीका'), [196, 120], [194, 130], 'M-24 -30L24 -26L20 4L0 34L-14 4Z'], ['in', t2('India', 'भारत'), [224, 160], [258, 108], 'M-16 -14L16 -14L0 18Z'], ['au', t2('Australia', 'ऑस्ट्रेलिया'), [240, 192], [308, 160], 'M-24 -12L20 -16L26 10L-14 16Z'], ['an', t2('Antarctica', 'अंटार्कटिका'), [184, 186], [180, 210], 'M-36 -10L36 -10L30 10L-30 10Z']];
        let g = `<rect width="360" height="230" fill="#E3EEF9"/>`;
        shapes.forEach(([id, name, a, b, d]) => {
          const x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k;
          g += `<g class="gs-mv" style="transform:translate(${x}px,${y}px)">${P(d, '#C2410C', 1.5, id === 'in' ? '#E8702A' : '#FBF1D3')}</g>`;
        });
        shapes.forEach(([id, name, a, b]) => { const x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k; if (i === n - 1) g += TX(x, y + 4, T(name)); else if (id === 'in') g += TX(x, y + 2, T(name)); });
        g += TX(8, 222, W('plain shapes, not real outlines', 'सादी आकृतियाँ, असली सीमा नहीं'), 'start');
        return [g, null];
      },
      india() {
        const n = c.stages.length, k = S.v / (n - 1);
        const y = 190 - 138 * k;
        let g = `<rect width="360" height="230" fill="#E3EEF9"/>` + P('M20 30L340 30L330 52Q180 66 30 52Z', '#0F766E', 2, '#E4F3EA') + TX(180, 24, W('Asia', 'एशिया'));
        g += P('M10 120H350', '#B42318', 1.5) + TX(14, 114, W('Equator', 'भूमध्य रेखा'), 'start') + TX(346, 160, '30° S', 'end') + TX(346, 92, '20° N', 'end') + P('M300 156h6M300 88h6', '#1C1B1A', 1);
        g += P(`M180 190V${y + 30}`, '#6D28D9', 2);
        g += `<g class="gs-mv" style="transform:translate(180px,${y}px)">${P('M-30 -4L30 -4L0 36Z', '#C2410C', 2, '#E8702A')}</g>` + TX(232, y + 16, W('India', 'भारत'), 'start');
        if (k === 1) g += P('M136 52l14 -16 14 16 16 -20 16 20 14 -16 14 16', '#1C1B1A', 2.5, '#FFFDF9');
        return [g, null];
      },
      fit() {
        const gap = [0, 56, 120][2 - S.v];
        const belts = [[62, '#B42318'], [112, '#6D28D9'], [164, '#0F766E']];
        let g = `<rect width="360" height="230" fill="#E3EEF9"/>`;
        const side = (left) => {
          const edge = 'L186 20L204 62L188 100L208 140L178 182L190 214';
          let s = left ? P(`M70 20${edge}L70 214Z`, '#C2410C', 2, '#FBF1D3') : P(`M290 20${edge}L290 214Z`, '#C2410C', 2, '#FBF1D3');
          belts.forEach(([y, col]) => { const x = y < 62 ? 186 + (y - 20) * 0.43 : y < 140 ? (y === 112 ? 194 : 204) : 193; s += P(left ? `M${x - 44} ${y}H${x - 6}` : `M${x + 6} ${y}H${x + 44}`, col, 9); });
          return s + TX(left ? 108 : 262, 40, left ? W('South America', 'द. अमेरिका') : W('Africa', 'अफ़्रीका'));
        };
        g += `<g class="gs-mv" style="transform:translate(${-gap / 2}px,0)">${side(true)}</g><g class="gs-mv" style="transform:translate(${gap / 2}px,0)">${side(false)}</g>`;
        g += TX(180, 228, W('a sketch, not real coastlines', 'स्केच है, असली तट नहीं'));
        return [g, null];
      },
      spread() {
        const n = S.v, cx = 180, w = 34;
        let g = `<rect width="360" height="230" fill="#E3EEF9"/>` + P('M0 190H360V230H0Z', '#C2410C', 1, '#FBE6E3');
        const band = (j) => (j % 2 ? '#FBF1D3' : '#EFE9FB');
        for (let j = 0; j <= n; j++) {
          const age = n - j, off = age * w, tone = band(j);
          g += `<g class="gs-mv">${P(`M${cx - off - w} 120H${cx - off}V190H${cx - off - w}Z`, '#C2410C', 1.5, tone)}${P(`M${cx + off} 120H${cx + off + w}V190H${cx + off}Z`, '#C2410C', 1.5, tone)}</g>`;
          if (age) g += TX(cx - off - w / 2, 160, String(age * 2)) + TX(cx + off + w / 2, 160, String(age * 2));
        }
        g += TX(cx - w / 2, 160, '0') + TX(cx + w / 2, 160, '0');
        g += P(`M${cx} 196V126`, '#B42318', 5) + P(`M${cx - 18} 112L${cx} 96L${cx + 18} 112`, '#E8702A', 3) + TX(cx, 86, W('ridge', 'कटक'));
        g += TX(180, 216, W('numbers: age in million years', 'संख्या: उम्र, मिलियन साल'));
        return [g, `${W('years passed', 'बीते साल')}: ${n * 2} ${W('million', 'मिलियन')}. ${W('ocean widened by', 'महासागर चौड़ा हुआ')} ${n * 100} ${W('km', 'किमी')}`];
      },
      probe() {
        const km = [0, 4, 12, 6378][S.v];
        const R0 = 190, cy = 222, cx = 180, d = (km / 6378) * R0;
        let g = `<rect width="360" height="230" fill="#E3EEF9"/>` + P(`M${cx - R0} ${cy}A${R0} ${R0} 0 0 1 ${cx + R0} ${cy}Z`, '#C2410C', 3, '#FBF1D3');
        g += P(`M${cx - 104} ${cy}A104 104 0 0 1 ${cx + 104} ${cy}`, '#6D28D9', 1.5) + TX(cx, cy - 10, W('centre', 'केंद्र')) + C(cx, cy - 1, 4, '#B42318');
        g += `<g class="gs-mv">${P(`M${cx} ${cy - R0 - 14}V${cy - R0 + Math.max(d, 1.5)}`, '#B42318', 4)}</g>` + TX(cx + 10, cy - R0 - 8, W('drill', 'ड्रिल'), 'start');
        return [g, `${W('depth reached', 'पहुँची गहराई')}: ${km} ${W('km', 'किमी')} ${W('of', '/')} 6378 ${W('km', 'किमी')}`];
      },
      crack() {
        const n = nights(), split = n >= 8, w = 8 + Math.min(n, 8) * 2.5;
        const ice = S.water && S.v > 0;
        let g = `<rect width="360" height="230" fill="#E3EEF9"/>` + P('M0 214H360', '#C2410C', 3);
        const gap = split ? 26 : 0;
        g += `<g class="gs-mv" style="transform:translate(${-gap}px,0)">${P(`M70 214L84 92L130 56L${180 - w / 2} 50L180 ${split ? 214 : 150}L172 214Z`, '#1C1B1A', 2, '#E7E1D6')}</g>`;
        g += `<g class="gs-mv" style="transform:translate(${gap}px,0)">${P(`M188 214L180 ${split ? 214 : 150}L${180 + w / 2} 50L236 60L282 100L292 214Z`, '#1C1B1A', 2, '#E7E1D6')}</g>`;
        if (S.water && !split) g += P(`M${180 - w / 2 + 1} 53L${180 + w / 2 - 1} 53L180 147Z`, '#0369A1', 1, ice ? '#FFFDF9' : '#0369A1');
        g += TX(12, 24, `${W('nights below 0 °C', '0 °C से नीचे की रातें')}: ${S.v}`, 'start');
        return [g, split ? W('The rock has split.', 'चट्टान टूट गई।') : !S.water ? W('Dry crack: nothing inside it can push.', 'सूखी दरार: अंदर धकेलने वाला कुछ नहीं।') : n ? `${W('Ice takes about 9% more room than water; the crack widens.', 'बर्फ़ पानी से क़रीब 9% ज़्यादा जगह लेती है; दरार चौड़ी होती है।')}` : W('Water sits in the crack.', 'दरार में पानी भरा है।')];
      },
      slope() {
        const a = S.v, slide = a > limit(), rad = (a * Math.PI) / 180;
        const x0 = 40, y0 = 200, len = 250, x1 = x0 + len * Math.cos(rad), y1 = y0 - len * Math.sin(rad);
        let g = `<rect width="360" height="230" fill="#E3EEF9"/>` + P(`M${x0} ${y0}L${x1} ${y1}L${x1} ${y0}Z`, '#C2410C', 2, '#FBF1D3') + P('M0 200H360', '#C2410C', 3);
        for (let n = 0; n < 9; n++) {
          const d = slide ? 16 + (n % 3) * 18 : 90 + n * 16, up = slide ? 7 + Math.floor(n / 3) * 11 : 8;
          g += `<g class="gs-mv" style="transform:translate(${x0 + d * Math.cos(rad) - up * Math.sin(rad)}px,${y0 - d * Math.sin(rad) - up * Math.cos(rad)}px)">${C(0, 0, 8, '#6D28D9')}</g>`;
        }
        if (S.plants) for (let n = 0; n < 5; n++) { const d = 60 + n * 40, x = x0 + d * Math.cos(rad), y = y0 - d * Math.sin(rad); g += P(`M${x} ${y}v-24M${x} ${y - 20}l-9 -9M${x} ${y - 20}l9 -9M${x} ${y}l-6 14M${x} ${y}l6 12`, '#0F766E', 3); }
        if (S.water) g += P('M40 24l-6 16M80 16l-6 16M120 28l-6 16M160 18l-6 16', '#0369A1', 3);
        g += TX(348, 222, `${a}°`, 'end');
        return [g, `${W('slope', 'ढलान')} ${a}° ${slide ? '>' : '≤'} ${W('limit', 'सीमा')} ${limit()}°: ${slide ? W('it slides', 'खिसक गया') : W('it holds', 'टिका है')}`];
      },
    };
    const valueText = () => (c.stages ? api.t(c.stages[S.v].label) : c.scene === 'expand' ? '× ' + S.v : c.scene === 'slope' ? S.v + '°' : String(S.v));
    root.innerHTML = `<div class="gs"><div class="gs-pic"></div><label class="gs-ctl"><span></span><input type="range" data-key="slider:v" min="${range[0]}" max="${range[1]}" step="${range[2]}" value="${S.v}"></label><div class="gs-row"></div><p class="gs-out" aria-live="polite"></p><p class="gs-rule">${T(c.rule)}</p></div>`;
    const q = (s) => root.querySelector(s);
    const range$ = q('input');
    function draw() {
      const focus = document.activeElement && root.contains(document.activeElement) ? document.activeElement.getAttribute('data-key') : null;
      const [pic, out] = SCENE[c.scene]();
      q('.gs-pic').innerHTML = `<svg viewBox="0 0 360 230" role="img" aria-label="${T(c.control)}: ${esc(valueText())}">${pic}</svg>`;
      q('.gs-ctl span').textContent = `${api.t(c.control)}: ${valueText()}`;
      const tg = c.scene === 'crack' ? [['water', t2('Water in the crack', 'दरार में पानी')]] : c.scene === 'slope' ? [['water', t2('Heavy rain', 'भारी वर्षा')], ['plants', t2('Plant roots', 'पौधों की जड़ें')]] : [];
      q('.gs-row').innerHTML = tg.map(([k, l]) => `<button type="button" data-key="toggle:${k}" aria-pressed="${S[k]}">${T(l)}</button>`).join('');
      q('.gs-out').innerHTML = c.stages ? (out ? out + '. ' : '') + T(c.stages[S.v].note) : out;
      if (focus && focus !== 'slider:v') { const el = q(`[data-key="${focus}"]`); if (el) el.focus(); }
    }
    function report() {
      if (c.stages) api.emit('stage:' + c.stages[S.v].id);
      else if (c.scene === 'expand') { if (S.v === 2 || S.v === 3) api.emit('stretched:' + S.v); if (S.pick) api.emit('measured:' + S.pick); }
      else if (c.scene === 'light') api.emit('years:' + S.v);
      else if (c.scene === 'crack') api.emit(nights() >= 8 ? 'split' : 'held');
      else api.emit(S.v > limit() ? 'slide' : 'holds');
      api.record(`${c.scene}: ${valueText()}${S.water ? ' water' : ''}${S.plants ? ' plants' : ''}`);
    }
    function input() {
      if (!api.allowed('slider:v')) { range$.value = S.v; api.nudge('slider:v'); return; }
      S.v = +range$.value; draw(); report();
    }
    function act(ev) {
      if (ev.type === 'keydown' && ev.key !== 'Enter' && ev.key !== ' ') return;
      const b = ev.target.closest('[data-key]');
      if (!b || b === range$) return;
      ev.preventDefault();
      const key = b.getAttribute('data-key');
      if (!api.allowed(key)) { api.nudge(key); return; }
      const [kind, id] = key.split(':');
      if (kind === 'galaxy') { S.pick = id; draw(); report(); return; }
      S[id] = !S[id]; draw(); api.emit(`${id}:${S[id] ? 'on' : 'off'}`); report();
    }
    range$.addEventListener('input', input);
    root.addEventListener('click', act);
    root.addEventListener('keydown', act);
    draw();
    return { destroy() { range$.removeEventListener('input', input); root.removeEventListener('click', act); root.removeEventListener('keydown', act); } };
  }
  const demo = { scene: 'slope', rule: t2('A model: loose material holds up to 35°; rain takes 10° off the limit, roots add 5°.', 'एक आसान मॉडल: ढीला पदार्थ 35° तक टिकता है; वर्षा सीमा से 10° घटाती है, जड़ें 5° जोड़ती हैं।'), control: t2('Slope', 'ढलान') };
  NCA_T.register({
    id: 'geoscene', css, validate, keys, mount, demo,
    meta: {
      id: 'geoscene', colour: '#C2410C', tier: 'light', name: t2('Geography scene', 'भूगोल का दृश्य'),
      about: t2('Move a slider or tap a drawing and watch the Earth scene change by a stated rule.', 'स्लाइडर खिसकाओ या चित्र पर टैप करो और लिखे नियम से दृश्य को बदलते देखो।'),
      subjects: 'geography 11, science 8–10 (universe, Earth history, drift, weathering, mass movement)',
      config: "{ scene:'expand'|'light'|'collapse'|'sink'|'history'|'drift'|'india'|'fit'|'probe'|'spread'|'crack'|'slope', rule, control, stages? }",
      targets: ['slider:v', 'toggle:water', 'toggle:plants', 'galaxy:<A-D>'], events: ['stage:<id>', 'measured:<id>', 'stretched:<n>', 'years:<n>', 'split', 'held', 'slide', 'holds'],
      notes: 'Drawings are schematic. crack and slope are simple models with the numbers stated in the file header and in the lab rule.',
    },
  });
})();
