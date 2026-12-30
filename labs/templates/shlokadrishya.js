// Template: Shloka scene. A niti verse becomes a drawn scene. The child taps things in the picture and the rule that the
// verse states works out what happens.
//   vaas    : put respect, work, relatives and learning into a village. With none of the four, the verse says do not settle.
//   bandhu  : go through a feast and six hard days with two companions, then decide who is बान्धव.
//   sangati : stand a plain glass, or a learner, beside good or ordinary company and watch what it takes on.
//   tyaga   : wealth is sure to end. Keep it or give it, let the years pass, and see what is left.
//   dosha   : a climber carries six faults. Each one dropped takes the climber higher.
// Config: { scene: 'vaas' | 'bandhu' | 'sangati' | 'tyaga' | 'dosha' }
(function () {
  const { esc } = window.NCA_LIB;
  const T = (en, hi) => ({ en, hi });
  const INK = '#1C1B1A', SKIN = '#C98B5F', HAIR = '#2B1B12', GOLD = '#D99A1B', WOOD = '#8A5A2B', LEAF = '#2F7D4F', GREY = '#9C978F';
  const circ = (x, y, r, f, x2 = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${x2}/>`;
  const rect = (x, y, w, h, f, rx = 6, x2 = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}"${x2}/>`;
  const text = (x, y, s, size = 14, f = INK, w = 700) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="${w}" text-anchor="middle" fill="${f}">${esc(s)}</text>`;
  const line = (d, c, w = 4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  const man = (x, y, robe, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${line('M-5 -16V-1M5 -16V-1', SKIN, 5)}<path d="M-10 -57Q0 -62 10 -57L14 -14Q0 -10 -14 -14Z" fill="${robe}"/>${line('M-10 -52L-15 -30M10 -52L15 -30', SKIN, 5)}${circ(0, -70, 11, SKIN)}<path d="M-11 -72Q-13 -85 0 -83Q13 -85 11 -72Q4 -79 -11 -72Z" fill="${HAIR}"/>${circ(-3, -70, 1.4, INK)}${circ(4, -70, 1.4, INK)}${line('M-3 -65q3 2.5 6 0', INK, 1.4)}</g>`;
  const tap = (key, label, inner) => `<g class="sdr-tap" data-key="${key}" role="button" tabindex="0" aria-label="${esc(label)}">${inner}</g>`;

  const VAAS = [['samman', 'सम्मान', T('respect', 'सम्मान'), 92, 92], ['vritti', 'वृत्ति', T('work to live by', 'रोज़ी'), 268, 92], ['bandhu', 'बान्धव', T('relatives', 'रिश्तेदार'), 92, 208], ['vidya', 'विद्या', T('learning', 'पढ़ाई'), 268, 208]];
  const OCC = [['utsav', 'उत्सव', T('a feast', 'दावत'), false], ['atur', 'आतुर', T('illness', 'बीमारी'), true], ['vyasana', 'व्यसन', T('trouble', 'विपत्ति'), true], ['durbhiksha', 'दुर्भिक्ष', T('famine', 'अकाल'), true], ['shatru', 'शत्रुसंकट', T('danger from an enemy', 'शत्रु का संकट'), true], ['rajdvar', 'राजद्वार', T('at the court', 'कचहरी में'), true], ['shmashan', 'श्मशान', T('at the cremation ground', 'श्मशान में'), true]];
  // who is beside you on each day: the first companion keeps to the easy days
  const WITH = { a: ['utsav', 'atur', 'rajdvar'], b: ['utsav', 'atur', 'vyasana', 'durbhiksha', 'shatru', 'rajdvar', 'shmashan'] };
  const DOSHA = [['nidra', 'निद्रा'], ['tandra', 'तन्द्रा'], ['bhaya', 'भय'], ['krodha', 'क्रोध'], ['alasya', 'आलस्य'], ['dirgha', 'दीर्घसूत्रता']];
  const SCENES = ['vaas', 'bandhu', 'sangati', 'tyaga', 'dosha'];

  function validate(c) {
    if (!c || typeof c !== 'object') return ['config must be { scene }'];
    const e = Object.keys(c).filter((k) => k !== 'scene').map((k) => 'unknown key: ' + k);
    if (!SCENES.includes(c.scene)) e.push('scene: one of ' + SCENES.join(', '));
    return e;
  }
  function keys(c) {
    const t = []; const ev = [];
    const s = c && c.scene;
    if (s === 'vaas') { VAAS.forEach((v) => t.push('spot:' + v[0])); t.push('spot:*'); for (let i = 0; i <= 4; i++) ev.push('count:' + i); }
    if (s === 'bandhu') { OCC.forEach((o) => { t.push('occ:' + o[0]); ev.push('seen:' + o[0]); }); t.push('occ:*', 'pick:a', 'pick:b', 'pick:*'); ev.push('all', 'right', 'miss'); }
    if (s === 'sangati') { t.push('obj:glass', 'obj:learner', 'obj:*', 'near:good', 'near:other', 'near:*'); ['glass', 'learner'].forEach((o) => ev.push('shine:' + o, 'plain:' + o, 'picked:' + o)); }
    if (s === 'tyaga') { t.push('act:keep', 'act:give', 'act:*', 'time:next'); ev.push('chose:keep', 'chose:give', 'year:1', 'year:2', 'year:3', 'end:keep', 'end:give'); }
    if (s === 'dosha') { DOSHA.forEach((d) => t.push('drop:' + d[0])); t.push('drop:*'); for (let i = 1; i <= 6; i++) ev.push('dropped:' + i); ev.push('top'); }
    return { targets: t, events: ev };
  }

  const css = `
.sdr { display: flex; flex-direction: column; gap: 10px; padding: 10px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.sdr > * { flex: 0 0 auto; }
.sdr svg { display: block; width: 100%; max-width: 520px; margin: 0 auto; border-radius: 16px; }
.sdr-tap { cursor: pointer; }
.sdr-tap:focus-visible { outline: 3px solid #0369A1; }
.sdr-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.sdr-in { animation: sdr-in .5s ease-out; }
.sdr-move { transition: transform .6s ease-in-out; }
@keyframes sdr-in { from { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .sdr-in { animation: none; } .sdr-move { transition: none; } }`;

  NCA_T.register({
    id: 'shlokadrishya',
    meta: {
      colour: '#0F766E',
      tier: 'mid',
      name: { en: 'Verse scene', hi: 'श्लोक-दृश्य' },
      about: { en: 'Tap things inside a drawn scene. The rule the verse states works out what happens next.', hi: 'बने हुए दृश्य में चीज़ें दबाओ। श्लोक का नियम तय करता है कि आगे क्या होगा।' },
      subjects: 'sanskrit 8-12 (niti verses: where to live, a true friend, good company, giving, faults to give up)',
      config: "{ scene: 'vaas' | 'bandhu' | 'sangati' | 'tyaga' | 'dosha' }",
      targets: ['spot:<id>', 'occ:<id>', 'pick:<a|b>', 'obj:<id>', 'near:<id>', 'act:<id>', 'time:next', 'drop:<id>'],
      events: ['count:<n>', 'seen:<id>', 'right', 'shine:<id>', 'end:<id>', 'dropped:<n>', 'top'],
      notes: 'Each scene holds its own rule; a lab only chooses the scene.',
    },
    css,
    validate,
    keys,
    demo: { scene: 'vaas' },
    mount(root, config, api) {
      const t = (x) => api.t(x);
      const sc = config.scene;
      const st = { have: new Set(), occ: 'utsav', seen: new Set(), pick: null, obj: 'glass', near: null, act: null, year: 0, gone: new Set() };
      const svg = (h, body) => `<svg viewBox="0 0 360 ${h}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
      const DRAW = {
        vaas() {
          const n = st.have.size;
          let b = rect(0, 0, 360, 300, '#EAF4EA', 0) + rect(0, 136, 360, 28, '#D9C39A', 0) + rect(166, 0, 28, 300, '#D9C39A', 0);
          VAAS.forEach(([id, dev, name, x, y]) => {
            const on = st.have.has(id);
            let art = rect(x - 70, y - 70, 140, 116, on ? '#FFFDF9' : '#EFEBE3', 12, ` stroke="${on ? '#0F766E' : GREY}" stroke-width="2"${on ? '' : ' stroke-dasharray="6 5"'}`);
            if (!on) art += text(x, y - 6, '+', 34, GREY);
            else if (id === 'samman') art += `<g class="sdr-in">${man(x - 26, y + 14, '#6D28D9', 0.75)}${man(x + 26, y + 14, '#0369A1', 0.75)}${circ(x + 26, y - 30, 9, 'none', ` stroke="${GOLD}" stroke-width="5"`)}</g>`;
            else if (id === 'vritti') art += `<g class="sdr-in">${rect(x - 48, y - 12, 96, 26, WOOD)}<path d="M${x - 54} ${y - 34}h108l-10 -18h-88Z" fill="#B42318"/>${line(`M${x - 44} ${y - 34}V${y - 12}M${x + 44} ${y - 34}V${y - 12}`, WOOD, 4)}${[-28, -6, 16, 34].map((d) => circ(x + d, y - 19, 8, GOLD)).join('')}</g>`;
            else if (id === 'bandhu') art += `<g class="sdr-in"><path d="M${x - 40} ${y - 22}L${x} ${y - 54}L${x + 40} ${y - 22}Z" fill="#C2410C"/>${rect(x - 34, y - 22, 68, 40, '#F3E3BC', 2)}${man(x - 14, y + 18, '#C2410C', 0.5)}${man(x + 14, y + 18, '#0F766E', 0.5)}</g>`;
            else art += `<g class="sdr-in">${circ(x - 24, y - 30, 22, LEAF)}${rect(x - 28, y - 14, 8, 30, WOOD, 2)}${man(x + 6, y + 16, '#D99A1B', 0.7)}${rect(x + 24, y - 12, 28, 18, '#F3E3BC', 2, ` stroke="${WOOD}" stroke-width="2"`)}</g>`;
            art += text(x, y + 38, dev, 14);
            b += tap('spot:' + id, `${dev}: ${t(name)}`, art);
          });
          // the family settles in once the village offers anything at all
          b += `<g class="sdr-move" transform="translate(${n ? 180 : 180} ${n ? 176 : 292})">${man(-9, 0, '#B42318', 0.55)}${man(9, 0, '#0369A1', 0.45)}</g>`;
          return { svg: svg(300, b), note: n === 0 ? T('None of the four is here. न वासं तत्र कारयेत्: the family waits outside and does not settle.', 'चारों में से कुछ भी नहीं। न वासं तत्र कारयेत्: परिवार बाहर ही रुकता है, बसता नहीं।') : T(`${n} of 4 found. The verse forbids a place only when all four are missing; more of them make a better home.`, `4 में से ${n} मौजूद। श्लोक वहाँ बसने को मना करता है जहाँ चारों न हों; जितने ज़्यादा, उतना अच्छा घर।`) };
        },
        bandhu() {
          const o = OCC.find((x) => x[0] === st.occ);
          let b = rect(0, 0, 360, 250, o[3] ? '#DCE4F5' : '#FDF0D5', 0) + rect(0, 186, 360, 64, '#D9C39A', 0) + text(180, 30, o[1], 22);
          if (st.occ === 'utsav') b += [50, 110, 170, 230, 290].map((x, i) => `<path d="M${x} 46l12 22l12 -22Z" fill="${['#B42318', '#0F766E', '#6D28D9', '#C2410C', '#0369A1'][i]}"/>`).join('');
          b += man(180, 196, '#D99A1B', 1.1) + text(180, 218, t(T('you', 'तुम')), 14);
          [['a', 92, '#6D28D9'], ['b', 268, '#0F766E']].forEach(([id, x, c]) => {
            const here = WITH[id].includes(st.occ);
            b += `<g class="sdr-move" transform="translate(${here ? x : id === 'a' ? 30 : 330} 196)"${here ? '' : ' opacity="0.35"'}>${man(0, 0, c)}</g>`;
            b += tap('pick:' + id, t(T('Choose companion ', 'साथी चुनो ')) + (id === 'a' ? 'क' : 'ख'), rect(x - 52, 204, 104, 40, st.pick === id ? '#E4F3EA' : '#FFFDF9', 10, ` stroke="${c}" stroke-width="3"`) + text(x, 230, `${id === 'a' ? 'क' : 'ख'} = बान्धव?`, 15));
          });
          let h = svg(250, b);
          h += '<div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center">' + OCC.map(([id, dev]) => `<button type="button" data-key="occ:${id}" aria-pressed="${id === st.occ}" style="min-height:44px;border-radius:12px;border:2px solid ${st.seen.has(id) ? '#0F766E' : '#C9C2B5'};background:${id === st.occ ? '#E4F3EA' : 'var(--surface)'};color:${id === st.occ ? INK : 'var(--ink)'};font:inherit;font-weight:800;padding:6px 10px">${dev}</button>`).join('') + '</div>';
          const note = st.pick === 'b' ? T('ख stood by you on all six hard days. स बान्धवः.', 'ख छहों कठिन मौक़ों पर साथ रहा। स बान्धवः।') : st.pick === 'a' ? T('Check again: क is missing on some hard days. A feast proves nothing.', 'फिर देखो: क कुछ कठिन मौक़ों पर नहीं है। दावत से कुछ साबित नहीं होता।') : T(`Today: ${o[2].en}. Who is with you? Try the other days, then choose.`, `आज: ${o[2].hi}। साथ कौन है? बाक़ी मौक़े भी देखो, फिर चुनो।`);
          return { svg: h, note };
        },
        sangati() {
          const shine = st.near === 'good';
          let b = rect(0, 0, 360, 220, '#FFFDF9', 0) + rect(0, 160, 360, 60, '#E7DCC6', 0);
          const x = st.near === 'good' ? 112 : st.near === 'other' ? 248 : 180;
          if (st.obj === 'glass') {
            b += `<g>${circ(56, 138, 30, GOLD)}${circ(48, 128, 8, '#F6D77A')}</g>` + text(56, 196, 'काञ्चनम्', 14) + `<path d="M286 168l10 -40l26 -10l20 22l-6 28Z" fill="${GREY}"/>` + text(310, 196, t(T('stone', 'पत्थर')), 14);
            b += `<g class="sdr-move" transform="translate(${x} 138)">${shine ? circ(0, 0, 40, '#2FA36B', ' opacity="0.25" class="sdr-in"') : ''}<path d="M-18 -24h36l8 24l-26 30l-26 -30Z" fill="${shine ? '#1F8A5B' : '#D9E2EA'}" stroke="#5F6B7A" stroke-width="2"/></g>` + text(x, 196, 'काचः', 14);
          } else {
            b += man(56, 162, '#6D28D9') + rect(70, 112, 24, 18, '#F3E3BC', 2, ` stroke="${WOOD}" stroke-width="2"`) + text(56, 196, 'सत्', 14) + man(310, 162, GREY) + text(310, 196, t(T('idle talker', 'गप्पी')), 14);
            b += `<g class="sdr-move" transform="translate(${x} 162)">${man(0, 0, '#0369A1')}${shine ? `<g class="sdr-in">${circ(0, -96, 9, GOLD)}${line('M0 -112v-6M-16 -96h-6M16 -96h6M-12 -108l-5 -5M12 -108l5 -5', GOLD, 3)}</g>` : ''}</g>` + text(x, 196, 'मूर्खः', 14);
          }
          b += tap('near:good', t(T('Move next to the good company', 'अच्छी संगति के पास ले जाओ')), rect(8, 8, 164, 44, '#E4F3EA', 12, ' stroke="#0F766E" stroke-width="2"') + text(90, 36, '← ' + t(T('move here', 'यहाँ ले जाओ')), 15));
          b += tap('near:other', t(T('Move next to the other side', 'दूसरी तरफ़ ले जाओ')), rect(188, 8, 164, 44, '#FBF1D3', 12, ' stroke="#C2410C" stroke-width="2"') + text(270, 36, t(T('move here', 'यहाँ ले जाओ')) + ' →', 15));
          let h = svg(220, b) + '<div style="display:flex;gap:8px;justify-content:center">' + [['glass', 'काचः'], ['learner', 'मूर्खः']].map(([id, dev]) => `<button type="button" data-key="obj:${id}" aria-pressed="${id === st.obj}" style="min-height:44px;border-radius:12px;border:2px solid ${id === st.obj ? '#0F766E' : '#C9C2B5'};background:var(--surface);color:var(--ink);font:inherit;font-weight:800;padding:6px 16px">${dev}</button>`).join('') + '</div>';
          const note = st.near === 'good' ? (st.obj === 'glass' ? T('Beside gold the glass takes an emerald shine: काञ्चनसंसर्गात् मारकतीं द्युतिम्.', 'सोने के पास काँच में पन्ने जैसी चमक: काञ्चनसंसर्गात् मारकतीं द्युतिम्।') : T('Beside a good person the learner grows skilled: सत्सन्निधानेन प्रवीणताम्.', 'सज्जन के पास रहकर सीखने वाला निपुण होता है: सत्सन्निधानेन प्रवीणताम्।')) : st.near === 'other' ? T('No shine here. The verse credits the change to good company.', 'यहाँ कोई चमक नहीं। श्लोक बदलाव का कारण अच्छी संगति बताता है।') : T('It stands alone for now. Move it beside one side.', 'अभी अकेला है। किसी एक तरफ़ ले जाओ।');
          return { svg: h, note };
        },
        tyaga() {
          const left = Math.max(0, 9 - st.year * 3);
          let b = rect(0, 0, 360, 250, '#EAF4EA', 0) + rect(0, 190, 360, 60, '#D9C39A', 0) + man(60, 196, '#C2410C');
          for (let i = 0; i < left; i++) b += circ(110 + (i % 3) * 22 + (Math.floor(i / 3) * 11), 182 - Math.floor(i / 3) * 20, 11, GOLD, ' stroke="#8A5A2B" stroke-width="1.5"');
          if (st.act === 'give') {
            const k = st.year;
            if (k >= 1) b += `<g class="sdr-in">${rect(204, 164, 36, 26, '#9C978F', 3)}${line('M208 164v-20h28v20', WOOD, 3)}</g>`;
            if (k >= 2) b += `<g class="sdr-in">${rect(276, 150, 10, 40, WOOD, 2)}${circ(281, 136, 26, LEAF)}</g>`;
            if (k >= 3) b += `<g class="sdr-in">${man(322, 194, '#0369A1', 0.7)}${rect(304, 148, 16, 12, '#F3E3BC', 1, ` stroke="${WOOD}"`)}</g>`;
          }
          b += text(180, 30, t(T(`year ${st.year} of 3`, `साल ${st.year} / 3`)), 15);
          [['keep', 'स्वार्थ: ', T('keep', 'रखो'), 52], ['give', 'परार्थ: ', T('give', 'दो'), 180]].forEach(([id, dev, w, x]) => { b += tap('act:' + id, t(w), rect(x - 46, 200, 108, 44, st.act === id ? '#E4F3EA' : '#FFFDF9', 12, ' stroke="#0F766E" stroke-width="2"') + text(x + 8, 228, dev + t(w), 14)); });
          b += tap('time:next', t(T('Let a year pass', 'एक साल बीतने दो')), rect(260, 200, 92, 44, '#FBF1D3', 12, ' stroke="#C2410C" stroke-width="2"') + text(306, 228, t(T('year →', 'साल →')), 14));
          const note = st.year >= 3 ? (st.act === 'give' ? T('The coins are gone, but the well, the tree and the pupil remain. वरं त्यागः.', 'सिक्के नहीं रहे, पर कुआँ, पेड़ और पढ़ने वाला बच्चा बाक़ी हैं। वरं त्यागः।') : T('The coins are gone and nothing stands in their place. विनाशे नियते सति: the end was certain.', 'सिक्के भी गए और बदले में कुछ नहीं बचा। विनाशे नियते सति: अंत तो तय था।')) : st.act ? T('Now let the years pass.', 'अब साल बीतने दो।') : T('This wealth will surely end one day. Choose what to do with it.', 'यह धन एक दिन ज़रूर ख़त्म होगा। चुनो कि इसका क्या करोगे।');
          return { svg: svg(250, b), note };
        },
        dosha() {
          const n = st.gone.size;
          const px = 40 + n * 46, py = 206 - n * 24;
          let b = rect(0, 0, 360, 330, '#DCE4F5', 0) + `<path d="M0 214L330 42L360 52V330H0Z" fill="#7FA876"/>` + line('M330 42V12', WOOD, 4) + `<path d="M330 12h-44l10 10l-10 10h44Z" fill="#B42318"/>` + text(290, 56, 'भूतिः', 15);
          b += `<g class="sdr-move" transform="translate(${px} ${py})">${man(0, 0, '#C2410C', 0.85)}${Array.from({ length: 6 - n }, (_, i) => circ(-18 - (i % 2) * 9, -46 + Math.floor(i / 2) * 9, 7, '#5F6B7A', ' stroke="#FFFDF9"')).join('')}</g>`;
          DOSHA.forEach(([id, dev], i) => {
            const x = 8 + (i % 3) * 118, y = 232 + Math.floor(i / 3) * 50;
            const off = st.gone.has(id);
            b += tap('drop:' + id, t(T('Give up ', 'छोड़ो: ')) + dev, rect(x, y, 108, 44, off ? '#E4F3EA' : '#FFFDF9', 12, ` stroke="${off ? '#0F766E' : '#5F6B7A'}" stroke-width="2"`) + text(x + 54, y + 28, (off ? '✓ ' : '') + dev, 14));
          });
          return { svg: svg(330, b), note: n === 6 ? T('All six are gone and the climber reaches भूति, well-being.', 'छहों दोष छूट गए और चढ़ने वाला भूति यानी कल्याण तक पहुँचा।') : T(`${6 - n} faults still weigh the climber down. Tap one to give it up.`, `${6 - n} दोष अब भी पीछे खींच रहे हैं। एक को दबाकर छोड़ो।`) };
        },
      };
      function draw() {
        const d = DRAW[sc]();
        root.innerHTML = `<div class="sdr">${d.svg}<p class="sdr-note" aria-live="polite">${esc(t(d.note))}</p></div>`;
      }
      function act(key) {
        if (!api.allowed(key)) { api.nudge(key); return; }
        const [g, v] = key.split(':');
        const done = (ev, rec) => { draw(); ev.forEach((e) => api.emit(e)); if (rec) api.record(rec); };
        if (g === 'spot') { if (st.have.has(v)) st.have.delete(v); else st.have.add(v); done(['count:' + st.have.size]); return; }
        if (g === 'occ') { st.occ = v; st.seen.add(v); const all = OCC.every((o) => !o[3] || st.seen.has(o[0])); done(all ? ['seen:' + v, 'all'] : ['seen:' + v]); return; }
        if (g === 'pick') { st.pick = v; done([v === 'b' ? 'right' : 'miss'], v === 'b' ? T('Found the बान्धव', 'बान्धव पहचाना') : null); if (v === 'b') api.celebrate(); return; }
        if (g === 'obj') { st.obj = v; st.near = null; done(['picked:' + v]); return; }
        if (g === 'near') { st.near = v; done([(v === 'good' ? 'shine:' : 'plain:') + st.obj]); return; }
        if (g === 'act') { st.act = v; st.year = 0; done(['chose:' + v]); return; }
        if (g === 'time') { if (!st.act || st.year >= 3) { api.nudge(key); return; } st.year++; done(st.year === 3 ? ['year:3', 'end:' + st.act] : ['year:' + st.year]); return; }
        if (g === 'drop') { if (st.gone.has(v)) return; st.gone.add(v); done(st.gone.size === 6 ? ['dropped:6', 'top'] : ['dropped:' + st.gone.size]); if (st.gone.size === 6) api.celebrate(); }
      }
      const click = (e) => { const el = e.target.closest('[data-key]'); if (el && root.contains(el)) act(el.getAttribute('data-key')); };
      const press = (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('g[data-key]')) { e.preventDefault(); act(e.target.getAttribute('data-key')); } };
      root.addEventListener('click', click);
      root.addEventListener('keydown', press);
      draw();
      return { destroy() { root.removeEventListener('click', click); root.removeEventListener('keydown', press); } };
    },
  });
})();
