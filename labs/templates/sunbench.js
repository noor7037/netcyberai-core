// NetCyberAI Labs: four surfaces standing on a stone ledge in the sun, each with its own thermometer behind it. Two are
// flat slabs - one painted black, one whitewashed - and two are tins of water, one painted black and one white. The
// child taps a surface, a beam of sun falls on it and its mercury climbs to its own final reading, so the black and the
// white can be compared side by side. Nothing is marked before it is tapped.
// Config: { surfaces: [{ id, kind: 'stone'|'tin', colour: 'black'|'white', temp }] }
(function () {
  const { esc, tween } = window.NCA_LIB;
  const W = 370, H = 385;
  const COLD = 28, FULL = 50;
  const XS = [56, 142, 228, 314];
  const NAME = {
    stone: { en: 'stone slab', hi: 'पत्थर की पटिया' },
    tin: { en: 'tin of water', hi: 'पानी की टिन' },
    black: { en: 'black', hi: 'काला' },
    white: { en: 'white', hi: 'सफ़ेद' },
  };

  NCA_T.register({
    id: 'sunbench',
    meta: {
      colour: '#F5B90A',
      tier: 'mid',
      name: { en: 'Black and white in the sun', hi: 'धूप में काला और सफ़ेद' },
      about: { en: 'Put a black and a white surface in the sun and read their thermometers: the black one climbs much higher.',
               hi: 'काली और सफ़ेद सतह धूप में रखो और थर्मामीटर पढ़ो: काली बहुत ज़्यादा चढ़ती है।' },
      subjects: 'evs 4-5 (sun, heat, keeping cool), science 7 (heat)',
      config: "{ surfaces: [{ id, kind: 'stone'|'tin', colour: 'black'|'white', temp }] }",
      targets: ['surface:<id>', 'reset'],
      events: ['warmed:<id>', 'reset'],
      notes: 'The domain rule is checked in code: a black surface must end hotter than the same white surface, and water in a tin must end cooler than a stone of the same colour, so a config can never show a wrong result.',
    },
    css: `
.sb-hit { cursor: pointer; }
.sb-hit:focus-visible .sb-ring { stroke: #02CFF9; stroke-width: 4; }
@keyframes sb-sun { 0%,100% { opacity: .55; transform: scale(1); } 50% { opacity: .85; transform: scale(1.04); } }
.sb-sun { animation: sb-sun 3.4s ease-in-out infinite; transform-origin: 322px 44px; }
@media (prefers-reduced-motion: reduce) { .sb-sun { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const s = c.surfaces;
      if (!Array.isArray(s) || s.length < 2 || s.length > 4) e.push('surfaces must list 2 to 4 surfaces');
      else {
        const ids = new Set();
        s.forEach((x, i) => {
          if (!x || typeof x.id !== 'string' || !/^[a-z0-9-]+$/.test(x.id)) e.push('surface ' + (i + 1) + ' needs a short id');
          else if (ids.has(x.id)) e.push('surface id ' + x.id + ' is used twice'); else ids.add(x.id);
          if (!x || (x.kind !== 'stone' && x.kind !== 'tin')) e.push('surface ' + (i + 1) + ' kind must be stone or tin');
          if (!x || (x.colour !== 'black' && x.colour !== 'white')) e.push('surface ' + (i + 1) + ' colour must be black or white');
          if (!x || typeof x.temp !== 'number' || x.temp < 30 || x.temp > 48) e.push('surface ' + (i + 1) + ' temp must be between 30 and 48 degrees');
        });
        for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) {
          const a = s[i], b = s[j];
          if (!a || !b || typeof a.temp !== 'number' || typeof b.temp !== 'number') continue;
          if (a.kind === b.kind && a.colour !== b.colour) {
            const black = a.colour === 'black' ? a : b, white = a.colour === 'black' ? b : a;
            if (black.temp <= white.temp) e.push('a black ' + a.kind + ' must end hotter than a white one (physics)');
          }
          if (a.colour === b.colour && a.kind !== b.kind) {
            const stone = a.kind === 'stone' ? a : b, tin = a.kind === 'stone' ? b : a;
            if (stone.temp <= tin.temp) e.push('water in a tin warms less than a stone of the same colour (physics)');
          }
        }
      }
      return e;
    },

    keys(config) {
      const s = (config || {}).surfaces || [];
      return { targets: [...s.map((x) => 'surface:' + x.id), 'reset'], events: [...s.map((x) => 'warmed:' + x.id), 'reset'] };
    },

    demo: {
      surfaces: [
        { id: 'stone-black', kind: 'stone', colour: 'black', temp: 44 },
        { id: 'stone-white', kind: 'stone', colour: 'white', temp: 33 },
        { id: 'tin-black', kind: 'tin', colour: 'black', temp: 40 },
        { id: 'tin-white', kind: 'tin', colour: 'white', temp: 31 }],
    },

    mount(root, config, api) {
      const c = config || {};
      const surfaces = (c.surfaces || []).slice(0, 4);
      const shown = {};      // id -> temperature currently drawn
      const warm = {};       // id -> true when it has reached its final reading
      let stopTween = null;
      surfaces.forEach((s) => { shown[s.id] = COLD; });

      const label = (s) => ({ en: NAME[s.colour].en + ' ' + NAME[s.kind].en, hi: NAME[s.colour].hi + ' ' + NAME[s.kind].hi });

      function stoneArt(x, y, colour) {
        const face = colour === 'black' ? '#2B2B2B' : '#F4F1E6';
        const edge = colour === 'black' ? '#111111' : '#CFC7B0';
        let g = '<g transform="translate(' + x + ',' + y + ')">';
        g += '<path d="M-26 0 h52 v-18 q-26 -4 -52 0 z" fill="' + face + '" stroke="' + edge + '" stroke-width="1.8"/>';
        g += '<path d="M-26 -6 h52" stroke="' + edge + '" stroke-width="1" opacity=".55"/>';
        g += '<path d="M-26 -18 q26 -4 52 0" stroke="' + edge + '" stroke-width="1.4" fill="none" opacity=".8"/>';
        g += '<path d="M-18 -9 l7 2 M4 -10 l6 3" stroke="' + edge + '" stroke-width="1" opacity=".5"/>';
        return g + '</g>';
      }
      function tinArt(x, y, colour) {
        const face = colour === 'black' ? '#2B2B2B' : '#F4F1E6';
        const edge = colour === 'black' ? '#111111' : '#CFC7B0';
        let g = '<g transform="translate(' + x + ',' + y + ')">';
        g += '<path d="M-15 -40 h30 v38 a3 3 0 0 1 -3 3 h-24 a3 3 0 0 1 -3 -3 z" fill="' + face + '" stroke="' + edge + '" stroke-width="1.8"/>';
        g += '<ellipse cx="0" cy="-40" rx="15" ry="4.5" fill="' + (colour === 'black' ? '#3A3A3A' : '#FFFFFF') + '" stroke="' + edge + '" stroke-width="1.6"/>';
        g += '<path d="M-12 -30 q12 4 24 0" stroke="#5AA9D6" stroke-width="2" fill="none" opacity=".9"/>';
        g += '<path d="M-13 -34 h26" stroke="' + edge + '" stroke-width="1" opacity=".6"/>';
        return g + '</g>';
      }
      function thermo(x, t, colour) {
        const h = 70 * ((t - COLD) / (FULL - COLD));
        let g = '<g transform="translate(' + x + ',0)">';
        g += '<rect x="-4" y="150" width="8" height="94" rx="4" fill="#FFFFFF" stroke="#5C6672" stroke-width="1.4"/>';
        g += '<circle cx="0" cy="244" r="6" fill="#C4231B" stroke="#7C1410" stroke-width="1.2"/>';
        g += '<rect x="-2.2" y="' + (238 - Math.max(3, h)).toFixed(1) + '" width="4.4" height="' + Math.max(3, h).toFixed(1) + '" fill="#C4231B"/>';
        for (let i = 0; i <= 3; i++) g += '<path d="M4 ' + (160 + i * 18) + ' h5" stroke="#5C6672" stroke-width="1.2"/>';
        g += '<text x="0" y="144" text-anchor="middle" font-size="11" font-weight="800" fill="' + (colour === 'black' ? '#C4231B' : '#2C6E8F') + '">' + Math.round(t) + '°</text>';
        return g + '</g>';
      }

      function scene() {
        let s = '<defs><linearGradient id="sbSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF3CE"/><stop offset="1" stop-color="#FFFDF2"/></linearGradient></defs>';
        s += '<rect width="' + W + '" height="' + H + '" fill="url(#sbSky)"/>';
        s += '<g class="sb-sun"><circle cx="322" cy="44" r="19" fill="#FFD23F" stroke="#E0A800" stroke-width="2"/>';
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          s += '<path d="M' + (322 + Math.cos(a) * 23).toFixed(1) + ' ' + (44 + Math.sin(a) * 23).toFixed(1) + ' L' + (322 + Math.cos(a) * 31).toFixed(1) + ' ' + (44 + Math.sin(a) * 31).toFixed(1) + '" stroke="#E0A800" stroke-width="2.4" stroke-linecap="round"/>';
        }
        s += '</g>';
        s += '<text x="14" y="24" font-size="10.5" font-weight="800" fill="#8A6B1E">' + esc(api.t({ en: 'same sun, four surfaces', hi: 'एक ही धूप, चार सतहें' })) + '</text>';
        // beams to the surfaces that are warming
        surfaces.forEach((sf, i) => {
          if (!warm[sf.id]) return;
          const x = XS[i];
          s += '<path d="M312 60 L' + x + ' 216 L' + (x + 26) + ' 216 Z" fill="#FFD23F" opacity=".3"/>';
        });
        // the ledge
        s += '<rect x="12" y="250" width="346" height="18" rx="3" fill="#D9CDB4" stroke="#A89573" stroke-width="2"/>';
        s += '<path d="M12 268 h346" stroke="#A89573" stroke-width="2"/>';
        s += '<rect x="12" y="286" width="346" height="12" fill="#C4B699" opacity=".7"/>';
        surfaces.forEach((sf, i) => {
          const x = XS[i];
          s += '<g class="sb-hit" data-key="surface:' + esc(sf.id) + '" role="button" tabindex="0" aria-label="' + esc(api.t(label(sf))) + '">';
          s += '<rect class="sb-ring" x="' + (x - 26) + '" y="196" width="52" height="58" fill="transparent"/>';
          s += thermo(x, shown[sf.id], sf.colour);
          s += sf.kind === 'stone' ? stoneArt(x, 250, sf.colour) : tinArt(x, 250, sf.colour);
          s += '</g>';
          s += '<text x="' + x + '" y="282" text-anchor="middle" font-size="9.5" font-weight="700" fill="#6B5A3A">' + esc(api.t(NAME[sf.colour])) + ' ' + esc(api.t(NAME[sf.kind])) + '</text>';
        });
        s += '<text x="14" y="112" font-size="10" font-weight="700" fill="#6B5A3A">' + esc(api.t({ en: 'in the shade: 28° for all four', hi: 'छाया में: चारों के लिए 28°' })) + '</text>';
        s += '<g class="sb-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="sb-ring" x="286" y="348" width="72" height="24" rx="4" fill="#DCA968" stroke="#6E3F16" stroke-width="2"/>';
        s += '<text x="322" y="365" text-anchor="middle" font-size="11" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'Four surfaces on a stone ledge under the sun: a black stone slab, a white stone slab, a black tin of water and a white tin of water, each with a thermometer',
            hi: 'धूप में पत्थर की कड़ी पर चार सतहें: काली पटिया, सफ़ेद पटिया, पानी की काली टिन और सफ़ेद टिन, हर एक के पीछे थर्मामीटर' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { surfaces.forEach((s) => { shown[s.id] = COLD; delete warm[s.id]; }); draw(); api.emit('reset'); return; }
        if (k.indexOf('surface:') !== 0) return;
        const id = k.slice(8);
        if (!api.allowed('surface:' + id)) { api.nudge('surface:' + id); return; }
        const sf = surfaces.find((x) => x.id === id);
        if (!sf) return;
        if (warm[id]) { api.record(api.t({ en: 'That one has already been in the sun.', hi: 'वह पहले ही धूप में रह चुका है।' })); return; }
        if (stopTween) stopTween();
        stopTween = tween(1500, (t) => {
          shown[id] = COLD + (sf.temp - COLD) * t;
          if (t < 1) draw();
        }, () => {
          shown[id] = sf.temp; warm[id] = true; draw();
          api.emit('warmed:' + id);
          api.record(api.t({ en: label(sf).en + ': ' + sf.temp + ' degrees.', hi: label(sf).hi + ': ' + sf.temp + ' डिग्री।' }));
        });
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
