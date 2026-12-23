// NetCyberAI Labs: the peninsula drawn as a map, with the ridge of the Western Ghats running down the middle, the
// Arabian Sea on the left and the Bay of Bengal on the right. Each river starts on the ridge and runs to one of the two
// seas: tap a river, then tap the sea it reaches. Which side of the ridge it starts on is what decides its sea, and the
// map shows that instead of telling it. Every control is a drawn plate on the map.
// Config: { rivers: [{ id, label, side: 'west'|'east' }] (2-6) }
(function () {
  const { esc } = window.NCA_LIB;
  const SKY = '#0369A1', TEAL = '#0F766E', PLUM = '#6D28D9', INK = '#1C1B1A';
  const W = 370, H = 385;
  const WEST_SEA = { en: 'Arabian Sea', hi: 'अरब सागर' };
  const EAST_SEA = { en: 'Bay of Bengal', hi: 'बंगाल की खाड़ी' };

  NCA_T.register({
    id: 'twoseas',
    meta: {
      colour: "#0369A1",
      tier: "mid",
      name: { en: "Two seas", hi: "दो समुद्र" },
      about: { en: "Tap a river on the map of India, then tap the sea it reaches; the ridge decides which coast it runs to.", hi: "भारत के नक्शे पर नदी छुओ, फिर वह जिस समुद्र तक पहुँचती है उसे छुओ; पहाड़ियाँ तय करती हैं वह किस किनारे जाती है।" },
      subjects: "evs 4-5 (rivers, maps), geography 6-8",
      config: "{ rivers: [{ id, label, side: 'west'|'east' }] (2-6) }",
      targets: ["river:<id>", "sea:west", "sea:east", "reset"],
      events: ["picked:<id>", "correct:<id>", "wrong:<id>", "all-done", "reset"],
      notes: "The coastline and the hill range are drawn so the map is recognisable, and each river is drawn from the ridge to its own coast, so the side it starts on is what the child can see deciding the sea.",
    },
    css: `
.tws-hit { cursor: pointer; }
.tws-hit:focus-visible .tws-plate { stroke: #02CFF9; stroke-width: 4; }
.tws-river { transition: stroke .25s, stroke-width .25s; }
@media (prefers-reduced-motion: reduce) { .tws-river { transition: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const r = c.rivers;
      if (!Array.isArray(r) || r.length < 2 || r.length > 6) e.push('rivers must list 2 to 6 rivers');
      else {
        const ids = new Set();
        r.forEach((x, i) => {
          if (!x || typeof x.id !== 'string' || !/^[a-z0-9-]+$/.test(x.id)) e.push('river ' + (i + 1) + ' needs a short id');
          else if (ids.has(x.id)) e.push('river id ' + x.id + ' is used twice'); else ids.add(x.id);
          if (!x || !x.label || !x.label.en || !x.label.hi) e.push('river ' + (i + 1) + ' needs a label in both languages');
          if (!x || !['west', 'east'].includes(x.side)) e.push('river ' + (i + 1) + ' side must be west or east');
        });
      }
      return e;
    },

    keys(config) {
      const r = (config || {}).rivers || [];
      return {
        targets: [...r.map((x) => 'river:' + x.id), 'sea:west', 'sea:east', 'reset'],
        events: [...r.map((x) => 'picked:' + x.id), ...r.map((x) => 'correct:' + x.id), ...r.map((x) => 'wrong:' + x.id), 'all-done', 'reset'],
      };
    },

    demo: {
      rivers: [
        { id: 'godavari', label: { en: 'Godavari', hi: 'गोदावरी' }, side: 'east' },
        { id: 'krishna', label: { en: 'Krishna', hi: 'कृष्णा' }, side: 'east' },
        { id: 'narmada', label: { en: 'Narmada', hi: 'नर्मदा' }, side: 'west' },
        { id: 'tapi', label: { en: 'Tapi', hi: 'तापी' }, side: 'west' }],
    },

    mount(root, config, api) {
      const c = config || {};
      const rivers = (c.rivers || []).slice(0, 6);
      const done = {};
      let picked = null;

      // the map's geometry: the ridge runs down the west side, and each river runs from it to its own coast
      const ridgeX = (y) => 112 + (170 - 112) * ((y - 128) / (318 - 128));
      const westEnd = (y) => 92 + (y - 140) * 0.30;
      const eastEnd = (y) => 288 - (y - 140) * 0.40;
      const startY = (i) => 146 + i * (150 / Math.max(1, rivers.length));
      const path = (r, i) => {
        const y = startY(i), x0 = ridgeX(y);
        const x1 = r.side === 'west' ? westEnd(y) : eastEnd(y);
        const mx = (x0 + x1) / 2;
        return 'M' + x0.toFixed(1) + ' ' + y + ' Q' + mx.toFixed(1) + ' ' + (y + 16) + ' ' + x1.toFixed(1) + ' ' + (y + 20);
      };

      function scene() {
        let s = '<defs>';
        s += '<linearGradient id="twsSea" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2F6E9B"/><stop offset="1" stop-color="#7FB6DD"/></linearGradient>';
        s += '<linearGradient id="twsLand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9E2CC"/><stop offset="1" stop-color="#D6C6A2"/></linearGradient>';
        s += '<linearGradient id="twsRidge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#A89675"/><stop offset="1" stop-color="#C9B48A"/></linearGradient>';
        s += '<linearGradient id="twsBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6DFA4"/><stop offset=".45" stop-color="#DFBE6E"/><stop offset="1" stop-color="#B98F3F"/></linearGradient>';
        s += '<linearGradient id="twsWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCA968"/><stop offset="1" stop-color="#B0743A"/></linearGradient>';
        s += '</defs>';
        s += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#twsSea)"/>';
        // the peninsula: a wide north, Gujarat in the north-west, the west coast running down to the point at Kanyakumari,
        // and the east coast coming down from Bengal to meet it there
        s += '<path d="M74 30 L286 30 L296 56 L288 84 L272 104 L268 140 L262 176 L254 214 L242 252 L224 292 L200 330 L182 352 L166 328 L146 292 L126 250 L108 202 L92 158 L78 116 L68 78 Z" fill="url(#twsLand)" stroke="#B9A98A" stroke-width="2.4"/>';
        // Sri Lanka, small, off the southern tip
        s += '<path d="M196 360 q12 -10 22 0 q-2 14 -11 16 q-10 -2 -11 -16 z" fill="#D6C6A2" stroke="#B9A98A" stroke-width="1.6"/>';
        // the two seas on brass plates out on the water
        s += '<g class="tws-hit" data-key="sea:west" role="button" tabindex="0" aria-label="' + esc(api.t(WEST_SEA)) + '">';
        s += '<rect class="tws-plate" x="4" y="150" width="66" height="48" rx="5" fill="url(#twsBrass)" stroke="#8A6B2A" stroke-width="2.4"/>';
        s += '<path d="M6 154 h62" stroke="#FFF6D8" stroke-width="1.4" opacity=".85"/>';
        s += '<path d="M14 174 q11 -9 22 0 q11 9 22 0" fill="none" stroke="#5A4110" stroke-width="2.2"/>';
        s += '<text x="37" y="190" text-anchor="middle" font-size="8.5" font-weight="800" fill="#3E2C10">' + esc(api.t({ en: 'Arabian', hi: 'अरब' })) + '</text>';
        s += '<text x="37" y="199" text-anchor="middle" font-size="8.5" font-weight="800" fill="#3E2C10">' + esc(api.t({ en: 'Sea', hi: 'सागर' })) + '</text>';
        s += '</g>';
        s += '<g class="tws-hit" data-key="sea:east" role="button" tabindex="0" aria-label="' + esc(api.t(EAST_SEA)) + '">';
        s += '<rect class="tws-plate" x="300" y="150" width="66" height="48" rx="5" fill="url(#twsBrass)" stroke="#8A6B2A" stroke-width="2.4"/>';
        s += '<path d="M302 154 h62" stroke="#FFF6D8" stroke-width="1.4" opacity=".85"/>';
        s += '<path d="M310 174 q11 -9 22 0 q11 9 22 0" fill="none" stroke="#5A4110" stroke-width="2.2"/>';
        s += '<text x="333" y="190" text-anchor="middle" font-size="8.5" font-weight="800" fill="#3E2C10">' + esc(api.t({ en: 'Bay of', hi: 'बंगाल की' })) + '</text>';
        s += '<text x="333" y="199" text-anchor="middle" font-size="8.5" font-weight="800" fill="#3E2C10">' + esc(api.t({ en: 'Bengal', hi: 'खाड़ी' })) + '</text>';
        s += '</g>';
        // the Western Ghats: one long hill range with texture, not a column of identical triangles
        s += '<path d="M112 128 Q104 190 126 250 Q146 296 170 322 L184 314 Q158 282 140 236 Q120 184 128 126 Z" fill="url(#twsRidge)" stroke="#8A7A5C" stroke-width="1.8"/>';
        for (let i = 0; i < 12; i++) {
          const y = 140 + i * 15;
          const x = ridgeX(y);
          const h = 8 + ((i * 7) % 6);
          s += '<path d="M' + (x - 11) + ' ' + y + ' q6 -' + h + ' 12 0 q-6 4 -12 0" fill="#B9AC90" stroke="#8A7A5C" stroke-width="1.2"/>';
          if (i % 3 === 0) s += '<path d="M' + (x - 7) + ' ' + (y + 6) + ' l-6 10 M' + (x + 2) + ' ' + (y + 8) + ' l5 9" stroke="#8A7A5C" stroke-width="1.1" opacity=".6"/>';
        }
        s += '<text x="150" y="120" text-anchor="middle" font-size="9" font-weight="800" fill="#5A4110">' + esc(api.t({ en: 'the Western Ghats', hi: 'पश्चिमी घाट' })) + '</text>';
        // the rivers, each from the ridge to its own coast, with its own wooden name plate near the coast
        rivers.forEach((r, i) => {
          const y = startY(i);
          const isPicked = picked === r.id, isDone = done[r.id];
          s += '<path class="tws-river" d="' + path(r, i) + '" fill="none" stroke="' + (isDone ? TEAL : isPicked ? PLUM : SKY) + '" stroke-width="' + (isDone ? 5.5 : isPicked ? 5.5 : 3.6) + '" stroke-linecap="round"/>';
          s += '<g class="tws-hit" data-key="river:' + esc(r.id) + '" role="button" tabindex="0" aria-label="' + esc(api.t(r.label)) + '">';
          const px = r.side === 'west' ? westEnd(y) - 6 : eastEnd(y) - 44;
          const py = y + 22;
          s += '<rect class="tws-plate" x="' + px.toFixed(1) + '" y="' + py + '" width="50" height="19" rx="4" fill="url(#twsWood)" stroke="' + (isPicked ? '#8A6B2A' : '#6E3F16') + '" stroke-width="' + (isPicked ? 2.6 : 1.8) + '"/>';
          s += '<path d="M' + (px + 2).toFixed(1) + ' ' + (py + 4) + ' h46" stroke="#F5D2A6" stroke-width="1.1" opacity=".8"/>';
          s += '<text x="' + (px + 25).toFixed(1) + '" y="' + (py + 13) + '" text-anchor="middle" font-size="8.5" font-weight="800" fill="#3B2410">' + esc(api.t(r.label)) + '</text>';
          if (isDone) s += '<path d="M' + (px + 36).toFixed(1) + ' ' + (py + 6) + ' l3 3 l6 -7" stroke="#1d5c14" stroke-width="2" fill="none" stroke-linecap="round"/>';
          s += '</g>';
        });
        // the start-again plaque
        s += '<g class="tws-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="tws-plate" x="300" y="12" width="66" height="24" rx="4" fill="url(#twsWood)" stroke="#6E3F16" stroke-width="2"/>';
        s += '<path d="M302 17 h62" stroke="#F5D2A6" stroke-width="1.1" opacity=".8"/>';
        s += '<text x="333" y="29" text-anchor="middle" font-size="10.5" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text>';
        s += '</g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A map of India: the Western Ghats down the west, rivers running to the Arabian Sea and the Bay of Bengal', hi: 'भारत का नक्शा: पश्चिम में पश्चिमी घाट, अरब सागर और बंगाल की खाड़ी की ओर बहती नदियाँ' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div class="tws-wrap" style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();
      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { picked = null; Object.keys(done).forEach((x) => delete done[x]); api.emit('reset'); draw(); return; }
        if (k.indexOf('river:') === 0) {
          const id = k.slice(6);
          if (!api.allowed('river:' + id)) { api.nudge('river:' + id); return; }
          picked = id; draw(); api.emit('picked:' + id);
          const r = rivers.find((x) => x.id === id);
          if (r) api.record(api.t({ en: r.label.en + ' starts on the ' + r.side + ' side of the ridge. Which sea does it reach?', hi: r.label.hi + ' पहाड़ी की ' + (r.side === 'west' ? 'पश्चिम' : 'पूरब') + ' तरफ़ से शुरू होती है। वह किस समुद्र तक पहुँचती है?' }));
          return;
        }
        if (k.indexOf('sea:') === 0) {
          const side = k.slice(4);
          if (!api.allowed(k)) { api.nudge(k); return; }
          const r = rivers.find((x) => x.id === picked);
          if (!r) { api.nudge({ en: 'Tap a river first, then the sea it reaches.', hi: 'पहले कोई नदी छुओ, फिर वह जिस समुद्र तक पहुँचती है।' }); return; }
          if (r.side === side) {
            done[r.id] = true; picked = null; draw();
            api.emit('correct:' + r.id);
            api.record(api.t({ en: 'Yes: ' + r.label.en + ' runs to the ' + (side === 'west' ? 'Arabian Sea' : 'Bay of Bengal') + '.', hi: 'हाँ: ' + r.label.hi + ' ' + (side === 'west' ? 'अरब सागर' : 'बंगाल की खाड़ी') + ' तक जाती है।' }));
            if (Object.keys(done).length === rivers.length) { api.emit('all-done'); api.celebrate(); }
          } else {
            api.emit('wrong:' + r.id);
            api.nudge(api.t({ en: 'Look at which side of the ridge it starts on: water runs downhill from there to that coast.', hi: 'देखो वह पहाड़ी की किस तरफ़ से शुरू होती है: पानी वहाँ से ढलान पर उसी किनारे तक जाता है।' }));
          }
        }
      });
      root.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const t = e.target.closest('[data-key]');
        if (!t) return;
        e.preventDefault();
        t.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });
      return { destroy() {} };
    },
  });
})();
