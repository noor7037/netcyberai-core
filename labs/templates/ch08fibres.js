// NetCyberAI Labs: six fibre samples on a bench and two containers - a cane basket for fibres that come from a plant or
// an animal, and a steel drum for fibres made in a factory. Each sample is a different thing to look at: a cotton tuft,
// jute strands, a fleece curl, a silk cocoon, a coil of nylon rope, a bright polyester ribbon, a wood chip with rayon
// thread. Lift a sample, then put it in the right container.
// Config: { samples: [ids] }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const FROM = {
    cotton: 'natural', jute: 'natural', wool: 'natural', silk: 'natural',
    nylon: 'made', polyester: 'made', rayon: 'made',
  };
  const NAME = {
    cotton: { en: 'cotton', hi: 'रुई' },
    jute: { en: 'jute', hi: 'जूट' },
    wool: { en: 'wool', hi: 'ऊन' },
    silk: { en: 'silk', hi: 'रेशम' },
    nylon: { en: 'nylon rope', hi: 'नाइलॉन रस्सी' },
    polyester: { en: 'polyester', hi: 'पॉलिएस्टर' },
    rayon: { en: 'rayon', hi: 'रेयॉन' },
  };
  const WHY = {
    cotton: { en: 'Cotton grows on a plant.', hi: 'रुई पौधे पर उगती है।' },
    jute: { en: 'Jute comes from the stem of a plant.', hi: 'जूट पौधे के तने से आता है।' },
    wool: { en: 'Wool is the fleece of a sheep.', hi: 'ऊन भेड़ के बाल से आती है।' },
    silk: { en: 'Silk is spun by a silkworm.', hi: 'रेशम रेशम के कीड़े से बनता है।' },
    nylon: { en: 'Nylon is made in a factory from chemicals.', hi: 'नाइलॉन कारख़ाने में रसायन से बनता है।' },
    polyester: { en: 'Polyester is made in a factory from oil.', hi: 'पॉलिएस्टर कारख़ाने में तेल से बनता है।' },
    rayon: { en: 'Rayon is made in a factory, though it starts as wood pulp.', hi: 'रेयॉन कारख़ाने में बनता है, चाहे वह लकड़ी के गूदे से शुरू हो।' },
  };
  const ALL = ['cotton', 'nylon', 'jute', 'wool', 'silk', 'rayon', 'polyester'];
  const AT = { cotton: [56, 116], nylon: [184, 116], rayon: [306, 116], wool: [56, 206], jute: [184, 206], silk: [306, 206] };

  NCA_T.register({
    id: 'ch08fibres',
    meta: {
      colour: '#0369A1',
      tier: 'mid',
      name: { en: 'Plant, animal or factory', hi: 'पौधा, जानवर या कारख़ाना' },
      about: { en: 'Six fibres, two containers. Work out where each fibre comes from and put it in the right one.',
               hi: 'छह रेशे, दो पात्र। सोचो हर रेशा कहाँ से आता है और उसे सही पात्र में डालो।' },
      subjects: 'evs 4-6 (clothes, materials), science 6-7 (synthetic fibres)',
      config: '{ samples: [ids] }',
      targets: ['sample:*', 'tray:natural', 'tray:made', 'reset'],
      events: ['lifted:*', 'sorted:natural', 'sorted:made', 'wrong:*', 'all-sorted', 'reset'],
      notes: 'Every sample is a different object at a different angle, so the six are told apart before a word is read. The origin of each fibre lives in the template, so a config cannot call silk synthetic.',
    },
    css: `
.fb-hit { cursor: pointer; }
.fb-hit:focus-visible .fb-ring { stroke: #02CFF9; stroke-width: 3.4; }
@keyframes fbGlint { 0%,100% { opacity: .35 } 50% { opacity: 1 } }
.fb-glint { animation: fbGlint 2.4s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .fb-glint { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.samples !== undefined) {
        if (!Array.isArray(c.samples) || c.samples.length < 4 || c.samples.length > 6) e.push('samples must list 4 to 6 fibres');
        else {
          const seen = {};
          c.samples.forEach((k) => { if (!FROM[k]) e.push('unknown fibre "' + k + '"'); if (seen[k]) e.push('"' + k + '" is listed twice'); seen[k] = 1; });
        }
      }
      return e;
    },

    keys(config) {
      const list = (config && Array.isArray(config.samples) && config.samples.length >= 4) ? config.samples : Object.keys(AT);
      return { targets: list.map((k) => 'sample:' + k).concat(['tray:natural', 'tray:made', 'reset']),
        events: list.map((k) => 'lifted:' + k).concat(list.map((k) => 'wrong:' + k), ['sorted:natural', 'sorted:made', 'all-sorted', 'reset']) };
    },

    demo: { samples: ['cotton', 'nylon', 'jute', 'wool', 'silk', 'rayon'] },

    mount(root, config, api) {
      const list = (config && Array.isArray(config.samples) && config.samples.length >= 4) ? config.samples.slice() : Object.keys(AT);
      let picked = null;
      const put = { natural: [], made: [] };

      function art(id) {
        let s = '';
        if (id === 'cotton') {
          s += '<circle cx="-6" cy="-2" r="10" fill="#FFFDF6" stroke="#D8CBB0" stroke-width="1.5"/>';
          s += '<circle cx="6" cy="0" r="9" fill="#FFFDF6" stroke="#D8CBB0" stroke-width="1.4"/>';
          s += '<circle cx="-1" cy="-10" r="7" fill="#FFFDF6" stroke="#D8CBB0" stroke-width="1.3"/>';
          s += '<path d="M-16 8 q-3 9 3 12 q5 2 6 -2 M16 8 q3 9 -3 12 q-5 2 -6 -2" fill="none" stroke="#8A6B3A" stroke-width="2"/>';
          s += '<path d="M0 20 v7 M0 27 l-6 -7 M0 27 l7 -7" fill="none" stroke="#6B7F3A" stroke-width="1.6"/>';
        } else if (id === 'jute') {
          for (let i = 0; i < 5; i++) s += '<path d="M-20 ' + (-8 + i * 5) + ' q10 ' + (i % 2 ? -6 : 6) + ' 40 0" fill="none" stroke="#B98A52" stroke-width="2.2"/>';
          s += '<path d="M-22 14 h44" stroke="#8A6B3A" stroke-width="1.4"/>';
        } else if (id === 'wool') {
          s += '<ellipse cx="0" cy="2" rx="17" ry="10" fill="none" stroke="#C9A96A" stroke-width="2.8"/>';
          s += '<ellipse cx="0" cy="2" rx="11" ry="6" fill="none" stroke="#DCC79A" stroke-width="2"/>';
          s += '<path d="M0 -8 v20" stroke="#8A6B3A" stroke-width="2.4"/>';
          s += '<path d="M-8 -6 q8 4 16 0 M-8 10 q8 -4 16 0" fill="none" stroke="#DCC79A" stroke-width="1.6"/>';
        } else if (id === 'silk') {
          s += '<ellipse cx="0" cy="0" rx="15" ry="11" fill="#F7EEDC" stroke="#BBA680" stroke-width="1.6"/>';
          s += '<path d="M-14 -3 q14 -10 28 0 M-14 3 q14 10 28 0" fill="none" stroke="#E2D2B0" stroke-width="1.2"/>';
          s += '<path d="M14 2 q16 6 24 0" fill="none" stroke="#F5C542" stroke-width="1.8" class="fb-glint"/>';
        } else if (id === 'nylon') {
          s += '<path d="M-18 6 q0 -18 18 -18 q18 0 18 18 q0 16 -18 16 q-18 0 -18 -16 z" fill="none" stroke="#1D4ED8" stroke-width="4"/>';
          s += '<path d="M-12 4 q0 -10 12 -10 q12 0 12 10" fill="none" stroke="#3B82F6" stroke-width="2.6"/>';
        } else if (id === 'polyester') {
          s += '<rect x="-16" y="-12" width="32" height="10" rx="2" fill="#FF7A1A" stroke="#B45309" stroke-width="1.4" class="fb-glint"/>';
          s += '<path d="M-16 -2 q16 8 32 0 v10 q-16 8 -32 0 z" fill="#FF9A4D" stroke="#B45309" stroke-width="1.4"/>';
          s += '<path d="M16 3 q12 2 16 -4" fill="none" stroke="#FF7A1A" stroke-width="1.6"/>';
        } else {
          s += '<path d="M-18 8 l10 -14 h16 l10 14 z" fill="#C9A06A" stroke="#7A4E1E" stroke-width="1.6"/>';
          s += '<path d="M-6 -4 q6 4 12 0" fill="none" stroke="#8A6B3A" stroke-width="1.2"/>';
          s += '<path d="M2 8 q14 8 24 0" fill="none" stroke="#F3E2C6" stroke-width="1.8" class="fb-glint"/>';
        }
        return s;
      }
      function scene() {
        let s = '<defs>' + '<linearGradient id="fbWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F1F7FB"/><stop offset="1" stop-color="#E3EEF9"/></linearGradient>' + '</defs>';
        s += '<rect width="' + W + '" height="' + H + '" fill="url(#fbWall)"/>';
        s += '<text x="14" y="24" font-size="11" font-weight="800" fill="#0B3E62">' + esc(api.t({ en: 'where does the fibre come from?', hi: 'रेशा कहाँ से आता है?' })) + '</text>';
        list.forEach((id) => {
          if (put.natural.indexOf(id) >= 0 || put.made.indexOf(id) >= 0) return;
          const p = AT[id] || [184, 160];
          const up = picked === id ? -8 : 0;
          s += '<g class="fb-hit" data-key="sample:' + id + '" role="button" tabindex="0" aria-label="' + esc(api.t(NAME[id])) + '">';
          s += '<rect class="fb-ring" x="' + (p[0] - 40) + '" y="' + (p[1] - 34 + up) + '" width="80" height="66" rx="6" fill="transparent"/>';
          s += '<g transform="translate(' + p[0] + ',' + (p[1] + up) + ') scale(1.15)">' + art(id) + '</g>';
          s += '<text x="' + p[0] + '" y="' + (p[1] + 46 + up) + '" text-anchor="middle" font-size="9.5" font-weight="800" fill="#0B3E62">' + esc(api.t(NAME[id])) + '</text>';
          if (picked === id) s += '<rect x="' + (p[0] - 40) + '" y="' + (p[1] - 34 + up) + '" width="80" height="66" rx="6" fill="none" stroke="#0369A1" stroke-width="2.4"/>';
          s += '</g>';
        });
        // the cane basket for plant and animal fibres
        s += '<g class="fb-hit" data-key="tray:natural" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'the cane basket: from a plant or an animal', hi: 'बेंत की टोकरी: पौधे या जानवर से' })) + '">';
        s += '<rect class="fb-ring" x="14" y="264" width="164" height="92" rx="8" fill="transparent"/>';
        s += '<path d="M20 292 q0 52 70 52 q70 0 70 -52 z" fill="#E3C98F" stroke="#8A6B3A" stroke-width="2.4"/>';
        s += '<path d="M20 292 h140" stroke="#8A6B3A" stroke-width="3"/>';
        for (let i = 0; i < 5; i++) s += '<path d="M' + (28 + i * 30) + ' 296 q4 46 30 46" fill="none" stroke="#C9A06A" stroke-width="1.2"/>';
        for (let i = 0; i < 3; i++) s += '<path d="M22 ' + (306 + i * 12) + ' q70 10 136 0" fill="none" stroke="#C9A06A" stroke-width="1.2"/>';
        s += '<text x="96" y="350" text-anchor="middle" font-size="9.5" font-weight="800" fill="#3B2410">' + esc(api.t({ en: 'plant or animal', hi: 'पौधा या जानवर' })) + '</text>';
        put.natural.forEach((id, i) => { s += '<g transform="translate(' + (46 + i * 34) + ',300) scale(.7)">' + art(id) + '</g>'; });
        s += '</g>';
        // the steel drum for factory fibres
        s += '<g class="fb-hit" data-key="tray:made" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'the steel drum: made in a factory', hi: 'स्टील का ड्रम: कारख़ाने में बना' })) + '">';
        s += '<rect class="fb-ring" x="192" y="264" width="164" height="92" rx="8" fill="transparent"/>';
        s += '<rect x="206" y="278" width="136" height="64" rx="6" fill="#C8D2DC" stroke="#5C6672" stroke-width="2.4"/>';
        s += '<ellipse cx="274" cy="278" rx="68" ry="9" fill="#DDE5EC" stroke="#5C6672" stroke-width="2"/>';
        for (let i = 0; i < 6; i++) s += '<circle cx="' + (218 + i * 22) + '" cy="332" r="2.6" fill="#8A97A4"/>';
        s += '<text x="274" y="350" text-anchor="middle" font-size="9.5" font-weight="800" fill="#243542">' + esc(api.t({ en: 'made in a factory', hi: 'कारख़ाने में बना' })) + '</text>';
        put.made.forEach((id, i) => { s += '<g transform="translate(' + (224 + i * 34) + ',292) scale(.7)">' + art(id) + '</g>'; });
        s += '</g>';
        s += '<g class="fb-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="fb-ring" x="288" y="4" width="70" height="22" rx="5" fill="#DCA968" stroke="#6E3F16" stroke-width="1.8"/>';
        s += '<text x="323" y="19" text-anchor="middle" font-size="10" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        s += '<text x="185" y="376" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0B3E62">' +
          esc(api.t({ en: 'lift a fibre, then tap a container', hi: 'रेशा उठाओ, फिर पात्र दबाओ' })) + '</text>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'Six fibre samples on a bench above a cane basket and a steel drum', hi: 'मेज़ पर छह रेशे, नीचे बेंत की टोकरी और स्टील का ड्रम' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { picked = null; put.natural = []; put.made = []; draw(); api.emit('reset'); return; }
        if (k.indexOf('sample:') === 0) {
          const id = k.slice(7);
          if (!api.allowed(k)) { api.nudge(k); return; }
          picked = id; draw();
          api.emit('lifted:' + id);
          api.record(api.t({ en: 'Lifted the ' + NAME[id].en + '.', hi: NAME[id].hi + ' उठाया।' }));
          return;
        }
        if (k === 'tray:natural' || k === 'tray:made') {
          const tray = k.slice(5);
          if (!picked) { api.nudge(api.t({ en: 'Lift a fibre first.', hi: 'पहले रेशा उठाओ।' })); return; }
          const id = picked;
          if (FROM[id] !== tray) {
            api.emit('wrong:' + id);
            api.nudge(api.t(WHY[id]));
            return;
          }
          put[tray].push(id); picked = null; draw();
          api.emit('sorted:' + tray);
          api.record(api.t(WHY[id]));
          if (put.natural.length + put.made.length === list.length) { api.emit('all-sorted'); api.celebrate(); }
        }
      });
      root.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const tg = e.target.closest('[data-key]');
        if (!tg) return;
        e.preventDefault();
        tg.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });
      return { destroy() {} };
    },
  });
})();
