// NetCyberAI Labs: the school's waste sorting bench. Six pieces of waste lie on a wooden tray - a banana peel, a
// newspaper, a plastic bottle, dry leaves, a glass jar and an apple core - and two vessels stand below: a green drum
// with a lid for wet waste, and a slatted blue crate for dry waste that can be sold on. The child lifts a piece of
// waste and puts it in the right vessel; the vessel fills as it takes things. Then the drum is tipped into the brick
// compost pit and the week dial turns: the heap shrinks, darkens and a plant comes up out of it.
// Config: { items: [{ id, kind, bin: 'wet'|'dry' }] }
(function () {
  const { esc, tween } = window.NCA_LIB;
  const W = 370, H = 385;
  const BIN_NAME = { wet: { en: 'the green drum for wet waste', hi: 'गीले कचरे का हरा ड्रम' }, dry: { en: 'the blue crate for dry waste', hi: 'सूखे कचरे की नीली टोकरी' } };
  const ITEM_NAME = {
    peel: { en: 'banana peel', hi: 'केले का छिलका' },
    paper: { en: 'newspaper', hi: 'अख़बार' },
    bottle: { en: 'plastic bottle', hi: 'प्लास्टिक की बोतल' },
    leaves: { en: 'dry leaves', hi: 'सूखे पत्ते' },
    jar: { en: 'glass jar', hi: 'काँच का मर्तबान' },
    core: { en: 'apple core', hi: 'सेब का गूदा' },
  };

  NCA_T.register({
    id: 'wastebench',
    meta: {
      colour: '#2E7D32',
      tier: 'mid',
      name: { en: 'Waste sorting bench', hi: 'कचरा छाँटने की मेज़' },
      about: { en: 'Sort wet and dry waste into the right vessel, then turn the drum into compost for the garden.',
               hi: 'गीला और सूखा कचरा सही बर्तन में डालो, फिर ड्रम का कचरा खाद बनाकर बगीचे में डालो।' },
      subjects: 'evs 4-6 (waste, composting), science 7 (ecosystems)',
      config: "{ items: [{ id, kind, bin: 'wet'|'dry' }] }",
      targets: ['item:<id>', 'bin:wet', 'bin:dry', 'tip', 'weeks', 'reset'],
      events: ['picked:<id>', 'sorted:<id>', 'wrong:<id>', 'all-sorted', 'tipped', 'weeks:4', 'reset'],
      notes: 'Every piece of waste is drawn as itself and every vessel is a different shape in a different colour - a lidded drum, a slatted crate, a brick pit - so the child never has to read a word to tell them apart.',
    },
    css: `
.wb-hit { cursor: pointer; }
.wb-hit:focus-visible .wb-ring { stroke: #02CFF9; stroke-width: 4; }
.wb-picked { filter: drop-shadow(0 6px 6px rgba(0,0,0,.28)); }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const it = c.items;
      if (!Array.isArray(it) || it.length < 3 || it.length > 6) e.push('items must list 3 to 6 pieces of waste');
      else {
        const ids = new Set();
        it.forEach((x, i) => {
          if (!x || typeof x.id !== 'string' || !/^[a-z0-9-]+$/.test(x.id)) e.push('item ' + (i + 1) + ' needs a short id');
          else if (ids.has(x.id)) e.push('item id ' + x.id + ' is used twice'); else ids.add(x.id);
          if (!x || !ITEM_NAME[x.kind]) e.push('item ' + (i + 1) + ' kind must be peel, paper, bottle, leaves, jar or core');
          if (!x || (x.bin !== 'wet' && x.bin !== 'dry')) e.push('item ' + (i + 1) + ' bin must be wet or dry');
        });
        if (!it.some((x) => x && x.bin === 'wet')) e.push('at least one item must be wet waste, or the compost step has nothing to work on');
      }
      return e;
    },

    keys(config) {
      const it = (config || {}).items || [];
      return {
        targets: [...it.map((x) => 'item:' + x.id), 'bin:wet', 'bin:dry', 'tip', 'weeks', 'reset'],
        events: [...it.map((x) => 'picked:' + x.id), ...it.map((x) => 'sorted:' + x.id), ...it.map((x) => 'wrong:' + x.id), 'all-sorted', 'tipped', 'weeks:4', 'reset'],
      };
    },

    demo: {
      items: [
        { id: 'peel', kind: 'peel', bin: 'wet' },
        { id: 'paper', kind: 'paper', bin: 'dry' },
        { id: 'bottle', kind: 'bottle', bin: 'dry' },
        { id: 'leaves', kind: 'leaves', bin: 'wet' }],
    },

    mount(root, config, api) {
      const c = config || {};
      const items = (c.items || []).slice(0, 6);
      const done = {};
      let picked = null, bad = null, tipped = false, weeks = 0, stopTween = null;
      const TRAY = [[44, 78], [100, 74], [156, 78], [212, 74], [268, 78], [324, 74]];

      function art(kind, x, y, sc) {
        const s = sc || 1;
        if (kind === 'peel') return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')"><path d="M-16 2 q4 -12 14 -6 q10 6 4 14 q-8 10 -16 2" fill="#F2D14A" stroke="#B99A1E" stroke-width="1.5"/><path d="M-12 -4 q8 4 12 12" stroke="#E0B92F" stroke-width="1.3" fill="none"/><path d="M2 -6 q4 -6 8 -4" stroke="#7C6A1E" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>';
        if (kind === 'paper') return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')"><path d="M-18 -13 h30 v26 h-30 z" fill="#F4F2EA" stroke="#A9A495" stroke-width="1.5"/><path d="M12 -13 l7 4 v22 l-7 4 z" fill="#DCD8CB" stroke="#A9A495" stroke-width="1.4"/><path d="M-15 -7 h24 M-15 -2 h24 M-15 3 h24 M-15 8 h15" stroke="#7C7A72" stroke-width="1.2"/><path d="M-15 -11 h24" stroke="#7C7A72" stroke-width="1.8"/></g>';
        if (kind === 'bottle') return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')"><path d="M-7 -14 h14 v5 l4 5 v18 h-22 v-18 l4 -5 z" fill="#BFE0F5" stroke="#4A7C96" stroke-width="1.6"/><rect x="-5" y="-18" width="10" height="5" rx="1.4" fill="#2C6E8F"/><rect x="-9" y="0" width="18" height="8" fill="#E8702A" opacity=".75"/></g>';
        if (kind === 'leaves') return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')"><path d="M-18 10 Q-12 -12 4 -14 Q0 6 -18 10 Z" fill="#B5793A" stroke="#7C4E1E" stroke-width="1.4"/><path d="M-16 8 Q-8 -4 2 -11" stroke="#7C4E1E" stroke-width="1"/><path d="M0 -2 Q8 -18 22 -12 Q18 6 0 -2 Z" fill="#C98A52" stroke="#8A5A2A" stroke-width="1.4"/><path d="M2 -1 Q12 -8 20 -11" stroke="#8A5A2A" stroke-width="1"/></g>';
        if (kind === 'jar') return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')"><path d="M-11 -12 h22 v24 a4 4 0 0 1 -4 4 h-14 a4 4 0 0 1 -4 -4 z" fill="#E8F4F8" stroke="#7C9AA8" stroke-width="1.6" opacity=".95"/><rect x="-12" y="-16" width="24" height="6" rx="2" fill="#9AA5B1" stroke="#5C6672" stroke-width="1.2"/><path d="M-7 -8 v18" stroke="#B7CFD8" stroke-width="1.4"/></g>';
        if (kind === 'core') return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')"><path d="M-7 -12 q7 -4 14 0 q-3 7 -3 12 q0 5 3 12 q-7 4 -14 0 q3 -7 3 -12 q0 -5 -3 -12 z" fill="#F5EFDA" stroke="#B7A16A" stroke-width="1.5"/><path d="M0 -13 v-7" stroke="#6B5A2A" stroke-width="2.2" stroke-linecap="round"/><path d="M0 -20 q7 -4 9 2 q-6 3 -9 -2" fill="#5C9A46" stroke="#2F5E1C" stroke-width="1.2"/><circle cx="-3" cy="-2" r="1.5" fill="#6B5A2A"/><circle cx="3" cy="1" r="1.5" fill="#6B5A2A"/></g>';
        return '<circle cx="' + x + '" cy="' + y + '" r="10" fill="#CFC7B4"/>';
      }

      function drum(x, y) {
        const fill = Object.keys(done).filter((k) => { const it = items.find((z) => z.id === k); return it && it.bin === 'wet'; }).length;
        const wet = items.filter((z) => z.bin === 'wet').length || 1;
        const h = Math.round((fill / wet) * 44);
        let g = '<g transform="translate(' + x + ',' + y + ')">';
        g += '<path d="M-26 -44 h52 l-4 62 a6 6 0 0 1 -6 5 h-32 a6 6 0 0 1 -6 -5 z" fill="#2E7D32" stroke="#1B5E20" stroke-width="2.4"/>';
        if (h > 0) g += '<path d="M-24 ' + (14 - h) + ' h48 l-2 ' + (h + 4) + ' a5 5 0 0 1 -5 4 h-34 a5 5 0 0 1 -5 -4 z" fill="#8A6B3A" opacity=".92"/>';
        g += '<path d="M-26 -30 h52 M-25 -14 h50" stroke="#4CAF50" stroke-width="1.6" opacity=".85"/>';
        g += '<rect x="-30" y="-52" width="60" height="10" rx="4" fill="#1B5E20" stroke="#123F14" stroke-width="1.8"/>';
        g += '<rect x="-6" y="-58" width="12" height="6" rx="2" fill="#123F14"/>';
        g += '<text x="0" y="34" text-anchor="middle" font-size="9.5" font-weight="700" fill="#1B5E20">' + esc(api.t({ en: 'wet waste', hi: 'गीला कचरा' })) + '</text>';
        return g + '</g>';
      }
      function crate(x, y) {
        const fill = Object.keys(done).filter((k) => { const it = items.find((z) => z.id === k); return it && it.bin === 'dry'; }).length;
        let g = '<g transform="translate(' + x + ',' + y + ')">';
        g += '<path d="M-30 -34 h60 l-5 50 h-50 z" fill="#2563EB" stroke="#173E8C" stroke-width="2.2"/>';
        g += '<path d="M-28 -22 h56 M-27 -10 h54 M-26 2 h52" stroke="#6F9BF0" stroke-width="1.4" opacity=".9"/>';
        for (let i = 0; i < fill; i++) g += '<rect x="' + (-20 + i * 10) + '" y="-40" width="8" height="10" rx="1.6" fill="' + (i % 2 ? '#EFEDE6' : '#BFE0F5') + '" stroke="#173E8C" stroke-width="1.2"/>';
        g += '<text x="0" y="32" text-anchor="middle" font-size="9.5" font-weight="700" fill="#173E8C">' + esc(api.t({ en: 'dry waste', hi: 'सूखा कचरा' })) + '</text>';
        return g + '</g>';
      }
      function pit(x, y) {
        const wet = items.filter((z) => z.bin === 'wet').length || 1;
        const fill = Object.keys(done).filter((k) => { const it = items.find((z) => z.id === k); return it && it.bin === 'wet'; }).length;
        const load = tipped ? 1 : fill / wet * 0.5;
        const dark = tipped ? ['#6B5A2A', '#4A3B1C', '#2E2410'][Math.min(2, Math.max(0, weeks - 1))] : '#8A6B3A';
        let g = '<g transform="translate(' + x + ',' + y + ')">';
        g += '<path d="M-52 -6 h104 v34 a4 4 0 0 1 -4 4 h-96 a4 4 0 0 1 -4 -4 z" fill="#C9B79A" stroke="#8A7659" stroke-width="2"/>';
        g += '<path d="M-46 2 h92 v20 h-92 z" fill="#5B4A2A" opacity=".85"/>';
        if (load > 0) {
          const hh = 6 + load * 14;
          g += '<path d="M-44 26 q14 -' + hh + ' 44 -' + hh + ' q30 0 44 ' + hh + ' z" fill="' + dark + '" stroke="#3B2C12" stroke-width="1.4"/>';
        }
        if (weeks >= 3) g += '<path d="M6 6 q-2 -14 6 -20" stroke="#3F7A2E" stroke-width="2.2" fill="none"/><circle cx="12" cy="-14" r="5" fill="#5C9A46" stroke="#3B6B2C" stroke-width="1.2"/>';
        for (let i = 0; i < 4; i++) g += '<rect x="' + (-52 + i * 27) + '" y="-6" width="12" height="7" fill="#C98A52" stroke="#9A6B3A" stroke-width="1.2"/>';
        g += '<text x="-52" y="-14" text-anchor="start" font-size="9.5" font-weight="700" fill="#5B4A2A">' + esc(api.t({ en: 'compost pit', hi: 'खाद का गड्ढा' })) + '</text>';
        return g + '</g>';
      }
      function dial(x, y) {
        let g = '<g transform="translate(' + x + ',' + y + ')">';
        g += '<circle r="19" fill="#DCA968" stroke="#6E3F16" stroke-width="2.4"/>';
        g += '<circle r="13" fill="#F0DCB4" stroke="#8A6B3A" stroke-width="1.2"/>';
        const a = -Math.PI / 2 + (weeks / 4) * 1.7 * Math.PI;
        g += '<path d="M0 0 L' + (Math.cos(a) * 12).toFixed(1) + ' ' + (Math.sin(a) * 12).toFixed(1) + '" stroke="#C4231B" stroke-width="2.4" stroke-linecap="round"/>';
        g += '<circle r="2.6" fill="#6E3F16"/>';
        g += '<text x="0" y="34" text-anchor="middle" font-size="9.5" font-weight="700" fill="#6E3F16">' + esc(api.t({ en: 'weeks', hi: 'हफ़्ते' })) + '</text>';
        return g + '</g>';
      }

      function scene() {
        let s = '<defs><linearGradient id="wbSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E7F4FB"/><stop offset="1" stop-color="#F8FCFF"/></linearGradient></defs>';
        s += '<rect width="' + W + '" height="' + H + '" fill="url(#wbSky)"/>';
        s += '<rect x="0" y="176" width="' + W + '" height="' + (H - 176) + '" fill="#CFE3B4"/>';
        s += '<path d="M0 176 h' + W + '" stroke="#9DBA7C" stroke-width="2"/>';
        // the wooden tray of waste
        s += '<rect x="12" y="44" width="346" height="68" rx="6" fill="#C9A06A" stroke="#8A6B3A" stroke-width="2.4"/>';
        s += '<path d="M12 62 h346" stroke="#A8823F" stroke-width="1.2" opacity=".7"/>';
        s += '<text x="18" y="36" font-size="10" font-weight="700" fill="#6E4A1E">' + esc(api.t({ en: 'waste on the tray', hi: 'ट्रे पर कचरा' })) + '</text>';
        items.forEach((it, i) => {
          const p = TRAY[i] || TRAY[TRAY.length - 1];
          if (done[it.id]) return;
          const up = picked === it.id ? -7 : 0;
          s += '<g class="wb-hit' + (picked === it.id ? ' wb-picked' : '') + '" data-key="item:' + esc(it.id) + '" role="button" tabindex="0" aria-label="' + esc(api.t(ITEM_NAME[it.kind] || { en: 'waste', hi: 'कचरा' })) + '">';
          s += '<ellipse class="wb-ring" cx="' + p[0] + '" cy="' + (p[1] + 12) + '" rx="26" ry="18" fill="transparent"/>';
          s += art(it.kind, p[0], p[1] + up, 1.35);
          if (bad === it.id) s += '<path d="M' + (p[0] - 12) + ' ' + (p[1] - 18) + ' l24 24 M' + (p[0] + 12) + ' ' + (p[1] - 18) + ' l-24 24" stroke="#C4231B" stroke-width="2.6"/>';
          s += '</g>';
        });
        s += '<g class="wb-hit" data-key="bin:wet" role="button" tabindex="0" aria-label="' + esc(api.t(BIN_NAME.wet)) + '">';
        s += '<ellipse class="wb-ring" cx="86" cy="264" rx="40" ry="52" fill="transparent"/>' + drum(86, 266) + '</g>';
        s += '<g class="wb-hit" data-key="bin:dry" role="button" tabindex="0" aria-label="' + esc(api.t(BIN_NAME.dry)) + '">';
        s += '<ellipse class="wb-ring" cx="200" cy="266" rx="40" ry="50" fill="transparent"/>' + crate(200, 270) + '</g>';
        s += '<g class="wb-hit" data-key="tip" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'tip the wet drum into the pit', hi: 'गीले कचरे का ड्रम गड्ढे में उलटो' })) + '">';
        s += '<rect class="wb-ring" x="24" y="314" width="56" height="22" rx="4" fill="#DCA968" stroke="#6E3F16" stroke-width="1.8"/>';
        s += '<text x="52" y="329" text-anchor="middle" font-size="9.5" font-weight="800" fill="#3B2410">' + esc(api.t({ en: 'tip', hi: 'उलटो' })) + '</text></g>';
        s += '<g class="wb-hit" data-key="weeks" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'turn the weeks', hi: 'हफ़्ते आगे बढ़ाओ' })) + '">';
        s += '<ellipse class="wb-ring" cx="320" cy="342" rx="26" ry="26" fill="transparent"/>' + dial(320, 342) + '</g>';
        s += pit(150, 340);
        s += '<g class="wb-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="wb-ring" x="288" y="8" width="70" height="24" rx="4" fill="#DCA968" stroke="#6E3F16" stroke-width="2"/>';
        s += '<text x="323" y="25" text-anchor="middle" font-size="11" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A wooden tray of waste above a green drum, a blue crate and a brick compost pit', hi: 'कचरे की लकड़ी की ट्रे, नीचे हरा ड्रम, नीली टोकरी और ईंटों का खाद गड्ढा' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      function fly(from, to, done_) {
        const gEl = root.querySelector('[data-key="item:' + picked + '"]');
        if (!gEl) { done_(); return; }
        if (stopTween) stopTween();
        stopTween = tween(420, (t) => {
          const x = from[0] + (to[0] - from[0]) * t, y = from[1] + (to[1] - from[1]) * t - Math.sin(Math.PI * t) * 34;
          gEl.setAttribute('transform', 'translate(' + (x - from[0]).toFixed(1) + ',' + (y - from[1]).toFixed(1) + ')');
        }, done_);
      }

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { Object.keys(done).forEach((x) => delete done[x]); picked = null; bad = null; tipped = false; weeks = 0; draw(); api.emit('reset'); return; }
        if (k.indexOf('item:') === 0) {
          const id = k.slice(5);
          if (!api.allowed('item:' + id)) { api.nudge('item:' + id); return; }
          picked = id; draw(); api.emit('picked:' + id);
          return;
        }
        if (k.indexOf('bin:') === 0) {
          const b = k.slice(4);
          if (!api.allowed('bin:' + b)) { api.nudge('bin:' + b); return; }
          const it = items.find((x) => x.id === picked);
          if (!it) { api.nudge(api.t({ en: 'Lift a piece of waste off the tray first.', hi: 'पहले ट्रे से कचरा उठाओ।' })); return; }
          if (it.bin !== b) {
            bad = it.id; draw(); api.emit('wrong:' + it.id);
            api.nudge(api.t({ en: 'Not that vessel. Wet waste is what rots: peels, leaves, food. Dry waste is paper, plastic and glass.', hi: 'यह बर्तन नहीं। गीला कचरा वह है जो सड़ता है: छिलके, पत्ते, खाना। सूखा कचरा कागज़, प्लास्टिक और काँच है।' }));
            setTimeout(() => { bad = null; draw(); }, 600);
            return;
          }
          const from = TRAY[items.indexOf(it)] || TRAY[0];
          const to = b === 'wet' ? [86, 250] : [200, 252];
          const id = it.id;
          fly(from, to, () => {
            done[id] = true; picked = null; draw();
            api.emit('sorted:' + id);
            api.record(api.t({ en: ITEM_NAME[it.kind].en + ': ' + (b === 'wet' ? 'wet waste.' : 'dry waste.'), hi: ITEM_NAME[it.kind].hi + ': ' + (b === 'wet' ? 'गीला कचरा।' : 'सूखा कचरा।') }));
            if (items.every((x) => done[x.id])) { api.emit('all-sorted'); api.celebrate(); }
          });
          return;
        }
        if (k === 'tip') {
          if (!api.allowed('tip')) { api.nudge('tip'); return; }
          if (!items.some((x) => x.bin === 'wet' && done[x.id])) { api.nudge(api.t({ en: 'Put some wet waste in the drum first.', hi: 'पहले ड्रम में कुछ गीला कचरा डालो।' })); return; }
          tipped = true; draw(); api.emit('tipped');
          api.record(api.t({ en: 'The wet waste went into the compost pit.', hi: 'गीला कचरा खाद के गड्ढे में गया।' }));
          return;
        }
        if (k === 'weeks') {
          if (!api.allowed('weeks')) { api.nudge('weeks'); return; }
          if (!tipped) { api.nudge(api.t({ en: 'Tip the drum into the pit first.', hi: 'पहले ड्रम को गड्ढे में उलटो।' })); return; }
          weeks = 0; draw();
          const step = () => {
            weeks += 1; draw();
            if (weeks < 4) setTimeout(step, 420);
            else { api.emit('weeks:4'); api.celebrate(); api.record(api.t({ en: 'After four weeks the peels and leaves had turned into dark compost.', hi: 'चार हफ़्तों में छिलके और पत्ते गहरी खाद बन गए।' })); }
          };
          if (window.NCA_LIB.reducedMotion()) { weeks = 4; draw(); api.emit('weeks:4'); }
          else setTimeout(step, 240);
        }
      });
      root.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const t = e.target.closest('[data-key]');
        if (!t) return;
        e.preventDefault();
        t.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });
      return { destroy() { if (stopTween) stopTween(); } };
    },
  });
})();
