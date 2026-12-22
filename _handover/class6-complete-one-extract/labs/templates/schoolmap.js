// NetCyberAI Labs: the school seen from above, on a map, with a compass rose. Seven places are drawn as themselves -
// the long classroom block with its row of windows, the small library with an open book on its roof, the round water
// tank on four legs, the playground with its swing and slide, the garden beds, the flag, and the gate in the south wall.
// A child walks the paths between them. Guided steps name a place by where it lies from another place, so the child
// has to read the compass and the plan, not guess from the picture. The walker moves and the route draws itself.
// Config: { walks: [{ id, from, place }] }
(function () {
  const { esc, tween } = window.NCA_LIB;
  const W = 370, H = 385;
  const SPINE = 200, CROSS = 100;
  const PLACE = {
    classroom: { x: 100, y: 72, name: { en: 'classroom block', hi: 'कक्षा की इमारत' } },
    library: { x: 292, y: 72, name: { en: 'library', hi: 'पुस्तकालय' } },
    tank: { x: 300, y: 192, name: { en: 'water tank', hi: 'पानी की टंकी' } },
    playground: { x: 96, y: 266, name: { en: 'playground', hi: 'खेल का मैदान' } },
    garden: { x: 288, y: 272, name: { en: 'garden', hi: 'बगीचा' } },
    flag: { x: 150, y: 160, name: { en: 'flag', hi: 'झंडा' } },
    gate: { x: 200, y: 344, name: { en: 'gate', hi: 'गेट' } },
  };

  NCA_T.register({
    id: 'schoolmap',
    meta: {
      colour: '#0F766E',
      tier: 'mid',
      name: { en: 'Map of the school', hi: 'स्कूल का नक्शा' },
      about: { en: 'Read a school map with a compass and walk the paths to the place the direction names.',
               hi: 'दिशा-सूचक के साथ स्कूल का नक्शा पढ़ो और जिस जगह का रास्ता बताया गया है वहाँ चलो।' },
      subjects: 'evs 4-5 (maps, our school), geography 6 (plans and directions)',
      config: "{ walks: [{ id, from, place }] }",
      targets: ['place:<id>', 'reset'],
      events: ['walked:<id>', 'reset'],
      notes: 'The compass rose is drawn every time, so a direction word can always be checked against it. The map is the answer, so the drawing must stay true: north is up, the gate is in the south wall, and the paths join the places the way the walker moves.',
    },
    css: `
.sm-hit { cursor: pointer; }
.sm-hit:focus-visible .sm-ring { stroke: #02CFF9; stroke-width: 4; }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const w = c.walks;
      if (!Array.isArray(w) || w.length < 1 || w.length > 5) e.push('walks must list 1 to 5 walks');
      else {
        const ids = new Set();
        w.forEach((x, i) => {
          if (!x || typeof x.id !== 'string' || !/^[a-z0-9-]+$/.test(x.id)) e.push('walk ' + (i + 1) + ' needs a short id');
          else if (ids.has(x.id)) e.push('walk id ' + x.id + ' is used twice'); else ids.add(x.id);
          if (!x || !PLACE[x.place]) e.push('walk ' + (i + 1) + ' needs a place that is on the map');
          if (!x || !PLACE[x.from]) e.push('walk ' + (i + 1) + ' needs a from that is on the map');
          if (x && x.place === x.from) e.push('walk ' + (i + 1) + ' starts and ends in the same place');
        });
      }
      return e;
    },

    keys(config) {
      const w = (config || {}).walks || [];
      return {
        targets: [...w.map((x) => 'place:' + x.place), 'reset'],
        events: [...w.map((x) => 'walked:' + x.place), 'reset'],
      };
    },

    demo: {
      walks: [
        { id: 'to-library', from: 'gate', place: 'library' },
        { id: 'to-tank', from: 'flag', place: 'tank' },
        { id: 'to-play', from: 'flag', place: 'playground' }],
    },

    mount(root, config, api) {
      const c = config || {};
      const walks = (c.walks || []).slice(0, 5);
      let at = 'gate';
      let route = [];
      let stopTween = null;
      let cur = null;   // where the walker actually is, so an interrupted walk resumes from there

      const pt = (id) => PLACE[id] || PLACE.gate;
      function routeFrom(p0, to) {
        const b = pt(to);
        const pts = [[p0[0], p0[1]]];
        const push = (x, y) => { const l = pts[pts.length - 1]; if (Math.abs(l[0] - x) > 0.5 || Math.abs(l[1] - y) > 0.5) pts.push([x, y]); };
        push(SPINE, p0[1]); push(SPINE, CROSS); push(b.x, CROSS); push(b.x, b.y);
        return pts;
      }
      const here = () => cur || [pt(at).x, pt(at).y];
      function total(pts) { let n = 0; for (let i = 1; i < pts.length; i++) n += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return n; }
      function at_(pts, f) {
        let left = total(pts) * f;
        for (let i = 1; i < pts.length; i++) {
          const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
          if (left <= seg || i === pts.length - 1) {
            const k = seg ? Math.min(1, left / seg) : 1;
            return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k, Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0])];
          }
          left -= seg;
        }
        return [pts[0][0], pts[0][1], 0];
      }
      function upTo(pts, f) {
        const end = at_(pts, f), out = [pts[0].join(',')];
        let left = total(pts) * f;
        for (let i = 1; i < pts.length; i++) {
          const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
          if (left >= seg) { out.push(pts[i].join(',')); left -= seg; } else { out.push(end[0].toFixed(1) + ',' + end[1].toFixed(1)); break; }
        }
        return out.join(' ');
      }

      // ---- the drawings ----
      function classroom() {
        let g = '<g transform="translate(' + PLACE.classroom.x + ',' + PLACE.classroom.y + ')">';
        g += '<rect x="-62" y="-26" width="124" height="52" rx="2" fill="#EFD3AE" stroke="#9A6B3A" stroke-width="2.4"/>';
        g += '<path d="M-62 -26 L0 -44 L62 -26" fill="#C98A52" stroke="#9A6B3A" stroke-width="2"/>';
        for (let i = 0; i < 4; i++) g += '<rect x="' + (-50 + i * 26) + '" y="-18" width="14" height="12" fill="#BFE0F5" stroke="#8A6B4A" stroke-width="1.3"/>';
        g += '<rect x="-9" y="4" width="18" height="22" fill="#8A5A2A" stroke="#5E3A16" stroke-width="1.6"/>';
        g += '</g>';
        return g;
      }
      function library() {
        let g = '<g transform="translate(' + PLACE.library.x + ',' + PLACE.library.y + ')">';
        g += '<rect x="-42" y="-24" width="84" height="48" rx="2" fill="#DCC9EC" stroke="#6D28D9" stroke-width="2.4"/>';
        g += '<path d="M-42 -24 L0 -40 L42 -24" fill="#B79BD8" stroke="#6D28D9" stroke-width="2"/>';
        g += '<path d="M-20 -4 q10 -8 20 -3 q10 -5 20 3 q-10 6 -20 2 q-10 4 -20 -2 z" fill="#FFFFFF" stroke="#5B3A86" stroke-width="1.5"/>';
        g += '<path d="M0 -7 v9" stroke="#5B3A86" stroke-width="1.6"/>';
        g += '<path d="M-14 -3 h10 M4 -3 h10" stroke="#B79BD8" stroke-width="1.2"/>';
        g += '<rect x="-9" y="10" width="18" height="14" rx="6" fill="#6D28D9" opacity=".55"/>';
        g += '</g>';
        return g;
      }
      function tank() {
        let g = '<g transform="translate(' + PLACE.tank.x + ',' + PLACE.tank.y + ')">';
        g += '<circle r="18" fill="#9CC3D9" stroke="#2C6E8F" stroke-width="2.4"/>';
        g += '<circle r="13" fill="none" stroke="#2C6E8F" stroke-width="1.4"/>';
        g += '<circle r="4" fill="#EAF6FB" stroke="#2C6E8F" stroke-width="1.4"/>';
        g += '<path d="M-4 0 h8 M0 -4 v8" stroke="#2C6E8F" stroke-width="1.1"/>';
        g += '<path d="M6 6 l9 9 M9 3 l9 9 M3 9 l9 9" stroke="#2C6E8F" stroke-width="1.1"/>';
        g += '<circle cx="-19" cy="13" r="2.6" fill="#6B7C86"/><circle cx="19" cy="13" r="2.6" fill="#6B7C86"/>';
        g += '</g>';
        return g;
      }
      function playground() {
        let g = '<g transform="translate(' + PLACE.playground.x + ',' + PLACE.playground.y + ')">';
        g += '<ellipse rx="62" ry="40" fill="#F3E3B4" stroke="#C9A34A" stroke-width="2.2"/>';
        g += '<path d="M-30 -18 v26 M-6 -18 v26 M-30 -18 h24" stroke="#8A6B4A" stroke-width="2.2" fill="none"/>';
        g += '<path d="M-18 -18 v16" stroke="#8A6B4A" stroke-width="1.4"/><rect x="-23" y="-3" width="10" height="4" rx="1" fill="#B4553F"/>';
        g += '<path d="M14 -6 l16 20 h-16 z" fill="#7FB05E" stroke="#4F7A2E" stroke-width="1.6"/>';
        g += '</g>';
        return g;
      }
      function garden() {
        let g = '<g transform="translate(' + PLACE.garden.x + ',' + PLACE.garden.y + ')">';
        g += '<rect x="-46" y="-38" width="92" height="76" rx="4" fill="#DDEAC4" stroke="#6E8A4A" stroke-width="1.8"/>';
        [[-28, -22, 11], [-4, -26, 9], [22, -20, 12], [-20, 8, 10], [10, 12, 13], [32, 6, 9]].forEach((t) => {
          g += '<circle cx="' + t[0] + '" cy="' + t[1] + '" r="' + t[2] + '" fill="#5C9A46" stroke="#3B6B2C" stroke-width="1.4"/>';
        });
        g += '<path d="M-40 28 h80" stroke="#8A6B4A" stroke-width="1.6" stroke-dasharray="4 4"/>';
        g += '</g>';
        return g;
      }
      function flag() {
        let g = '<g transform="translate(' + PLACE.flag.x + ',' + PLACE.flag.y + ')">';
        g += '<circle r="12" fill="#EDE7D6" stroke="#B7A98A" stroke-width="1.6"/>';
        g += '<circle r="2.6" fill="#6B6152"/>';
        g += '<path d="M0 -2 v-26" stroke="#6B6152" stroke-width="2.2"/>';
        g += '<rect x="1" y="-26" width="20" height="6" fill="#E8702A"/>';
        g += '<rect x="1" y="-20" width="20" height="5" fill="#FFFFFF" stroke="#D8D2C4" stroke-width=".8"/>';
        g += '<rect x="1" y="-15" width="20" height="5" fill="#2E7D32"/>';
        g += '</g>';
        return g;
      }
      function gate() {
        let g = '<g transform="translate(' + PLACE.gate.x + ',' + PLACE.gate.y + ')">';
        g += '<rect x="-30" y="-7" width="12" height="14" fill="#C98A52" stroke="#9A6B3A" stroke-width="1.6"/>';
        g += '<rect x="18" y="-7" width="12" height="14" fill="#C98A52" stroke="#9A6B3A" stroke-width="1.6"/>';
        g += '<path d="M-18 -2 h36" stroke="#6B6152" stroke-width="2.2" stroke-dasharray="5 4"/>';
        g += '</g>';
        return g;
      }
      function compass() {
        let g = '<g transform="translate(330,22)">';
        g += '<circle r="15" fill="#FFFFFF" stroke="#5C6672" stroke-width="1.6"/>';
        g += '<path d="M0 -11 L4.5 4 L0 1 L-4.5 4 Z" fill="#C4231B"/>';
        g += '<text x="0" y="-17" text-anchor="middle" font-size="9" font-weight="800" fill="#5C6672">' + esc(api.t({ en: 'N', hi: 'उ' })) + '</text>';
        g += '</g>';
        return g;
      }

      function scene() {
        let s = '<defs><linearGradient id="smPaper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBFDF6"/><stop offset="1" stop-color="#EFF5E4"/></linearGradient></defs>';
        s += '<rect width="' + W + '" height="' + H + '" fill="url(#smPaper)"/>';
        s += '<g opacity=".35">';
        for (let x = 20; x < W; x += 20) s += '<path d="M' + x + ' 0 V' + H + '" stroke="#CFE0BE" stroke-width=".7"/>';
        for (let y = 20; y < H; y += 20) s += '<path d="M0 ' + y + ' H' + W + '" stroke="#CFE0BE" stroke-width=".7"/>';
        s += '</g>';
        s += '<text x="14" y="26" font-size="11" font-weight="800" fill="#4B5A3C">' + esc(api.t({ en: 'school map', hi: 'स्कूल का नक्शा' })) + '</text>';
        // the compound wall and the ground inside it
        s += '<rect x="14" y="44" width="342" height="300" rx="8" fill="#F1F7E6" stroke="#7E8F63" stroke-width="3"/>';
        s += '<rect x="20" y="50" width="330" height="288" rx="6" fill="none" stroke="#C4D3AE" stroke-width="1.2"/>';
        // the paths: one spine from the gate up, one cross path under the two buildings
        s += '<path d="M' + SPINE + ' 338 V' + CROSS + ' M60 ' + CROSS + ' H330" stroke="#E4D6B4" stroke-width="13" stroke-linecap="round" fill="none"/>';
        s += '<path d="M' + SPINE + ' 338 V' + CROSS + ' M60 ' + CROSS + ' H330" stroke="#D3C29B" stroke-width="1.2" stroke-dasharray="6 6" fill="none"/>';
        // the walker's route, drawn as the child walks
        s += '<polyline id="sm-route" points="" fill="none" stroke="#1D4ED8" stroke-width="3.2" stroke-dasharray="7 5" stroke-linecap="round" opacity=".9"/>';
        s += classroom() + library() + tank() + playground() + garden() + flag() + gate();
        // names on the map, one per place
        Object.keys(PLACE).forEach((k) => {
          const p = PLACE[k];
          const dy = k === 'classroom' || k === 'library' ? 38 : k === 'tank' ? 30 : k === 'playground' ? 54 : k === 'garden' ? 52 : k === 'flag' ? 28 : 22;
          s += '<text x="' + p.x + '" y="' + (p.y + dy) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#4B5A3C">' + esc(api.t(p.name)) + '</text>';
        });
        // one tap target per place, over its drawing
        Object.keys(PLACE).forEach((k) => {
          const p = PLACE[k];
          const r = k === 'playground' ? 64 : k === 'classroom' ? 66 : 44;
          s += '<g class="sm-hit" data-key="place:' + k + '" role="button" tabindex="0" aria-label="' + esc(api.t(p.name)) + '">';
          s += '<ellipse class="sm-ring" cx="' + p.x + '" cy="' + p.y + '" rx="' + r + '" ry="' + (k === 'playground' ? 42 : 30) + '" fill="transparent"/>';
          s += '</g>';
        });
        // the walker: a dot with a chevron pointing the way it is going
        const here = pt(at);
        s += '<g id="sm-walker" transform="translate(' + here.x + ',' + here.y + ')">';
        s += '<circle r="8" fill="#1D4ED8" opacity=".22"/>';
        s += '<circle r="5" fill="#1D4ED8" stroke="#FFFFFF" stroke-width="1.6"/>';
        s += '<path d="M0 -11 l4 5 h-8 z" fill="#1D4ED8"/>';
        s += '</g>';
        s += compass();
        s += '<g class="sm-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="sm-ring" x="288" y="352" width="70" height="24" rx="4" fill="#DCA968" stroke="#6E3F16" stroke-width="2"/>';
        s += '<text x="323" y="369" text-anchor="middle" font-size="11" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text>';
        s += '</g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A plan of a school seen from above: classroom block and library at the top, water tank to the east, playground to the west, garden to the south-east, a flag near the middle and the gate in the south wall',
            hi: 'ऊपर से देखा स्कूल का नक्शा: ऊपर कक्षा की इमारत और पुस्तकालय, पूरब में पानी की टंकी, पश्चिम में खेल का मैदान, दक्षिण-पूरब में बगीचा, बीच में झंडा और दक्षिण की दीवार में गेट' })) + '">' + s + '</svg>';
      }

      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      function walkTo(id, done) {
        const gEl = root.querySelector('#sm-walker'), rEl = root.querySelector('#sm-route');
        if (stopTween) { stopTween(); stopTween = null; }
        const pts = routeFrom(here(), id);
        route = pts;
        const ms = 380 + total(pts) * 2.6;
        stopTween = tween(ms, (t) => {
          const p = at_(pts, t);
          cur = [p[0], p[1]];
          if (gEl) gEl.setAttribute('transform', 'translate(' + p[0].toFixed(1) + ',' + p[1].toFixed(1) + ')');
          if (rEl) rEl.setAttribute('points', upTo(pts, t));
        }, done);
      }

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { if (stopTween) { stopTween(); stopTween = null; } at = 'gate'; cur = [pt('gate').x, pt('gate').y]; route = []; draw(); api.emit('reset'); return; }
        if (k.indexOf('place:') !== 0) return;
        const id = k.slice(6);
        if (!api.allowed('place:' + id)) { api.nudge('place:' + id); return; }
        // the place is reached the moment it is tapped, so a second tap in quick succession
        // keeps the first one instead of cancelling it mid-walk
        at = id;
        api.emit('walked:' + id);
        api.record(api.t({ en: 'Walked to ' + PLACE[id].name.en + '.', hi: PLACE[id].name.hi + ' तक चले।' }));
        walkTo(id, () => { cur = [pt(id).x, pt(id).y]; draw(); });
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
