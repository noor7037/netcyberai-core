// NetCyberAI Labs: the school yard, seen from the gate. Six things are drawn as themselves - two taps on the wall,
// two windows of a classroom, two bins by the path - and in each pair one is wasting something and one is already
// being looked after. The child taps what is wasting and the place puts itself right: the tap closes, the empty
// room goes dark, the bin lid comes down. Tapping what is already right gets a nudge, so the child has to look
// before touching. Every control is drawn in the scene.
// Config: { spots: [{ id, kind: 'tap'|'window'|'bin', at: 0|1, waste: true|false }] }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;

  // where each kind of thing stands, so the config only says which one is wasting
  const AT = {
    tap: [{ x: 74, y: 150 }, { x: 296, y: 150 }],
    window: [{ x: 96, y: 104 }, { x: 258, y: 104 }],
    bin: [{ x: 118, y: 318 }, { x: 268, y: 318 }],
  };
  const KIND_NAME = {
    tap: { en: 'the tap', hi: 'नल' },
    window: { en: 'the classroom window', hi: 'कमरे की खिड़की' },
    bin: { en: 'the dustbin', hi: 'कूड़ेदान' },
  };

  NCA_T.register({
    id: 'greenschool',
    meta: {
      colour: '#2E7D32',
      tier: 'mid',
      name: { en: 'A green school walk', hi: 'हरा-भरा स्कूल' },
      about: { en: 'Walk the yard and tap what is wasting water, electricity or care. Each one puts itself right when you find it.',
               hi: 'आँगन में घूमो और जो पानी, बिजली या ध्यान बर्बाद कर रहा है उसे छुओ। सही चुनने पर वह ठीक हो जाता है।' },
      subjects: 'evs 4-5 (school, resources, waste), science 6 (resources)',
      config: "{ spots: [{ id, kind: 'tap'|'window'|'bin', at: 0|1, waste: true|false }] }",
      targets: ['spot:<id>', 'reset'],
      events: ['fixed:<id>', 'wrong:<id>', 'all-fixed', 'reset'],
      notes: 'Each pair is the same object in two states, so the child has to look at the drawing rather than the label: a tap that is dripping against a tap that is shut, a lit room against a dark one, an open bin against a shut one. Nothing is marked at rest.',
    },
    css: `
.gs-hit { cursor: pointer; }
.gs-hit:focus-visible .gs-plate { stroke: #02CFF9; stroke-width: 4; }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const sp = c.spots;
      if (!Array.isArray(sp) || sp.length < 4 || sp.length > 6) e.push('spots must list 4 to 6 spots');
      else {
        const ids = new Set(), slots = new Set();
        sp.forEach((x, i) => {
          if (!x || typeof x.id !== 'string' || !/^[a-z0-9-]+$/.test(x.id)) e.push('spot ' + (i + 1) + ' needs a short id');
          else if (ids.has(x.id)) e.push('spot id ' + x.id + ' is used twice'); else ids.add(x.id);
          if (!x || !AT[x.kind]) e.push('spot ' + (i + 1) + ' kind must be tap, window or bin');
          if (x && AT[x.kind] && !(x.at === 0 || x.at === 1)) e.push('spot ' + (i + 1) + ' needs at 0 or 1');
          if (x && AT[x.kind] && typeof x.waste !== 'boolean') e.push('spot ' + (i + 1) + ' needs waste true or false');
          const key = x && x.kind + ':' + x.at;
          if (slots.has(key)) e.push('two spots share ' + key); else slots.add(key);
        });
        if (!sp.some((x) => x && x.waste === true)) e.push('at least one spot must be wasting something');
      }
      return e;
    },

    keys(config) {
      const sp = (config || {}).spots || [];
      return {
        targets: [...sp.map((x) => 'spot:' + x.id), 'reset'],
        events: [...sp.map((x) => 'fixed:' + x.id), ...sp.map((x) => 'wrong:' + x.id), 'all-fixed', 'reset'],
      };
    },

    demo: {
      spots: [
        { id: 'tap-left', kind: 'tap', at: 0, waste: true },
        { id: 'tap-right', kind: 'tap', at: 1, waste: false },
        { id: 'room-left', kind: 'window', at: 0, waste: false },
        { id: 'room-right', kind: 'window', at: 1, waste: true },
        { id: 'bin-left', kind: 'bin', at: 0, waste: false },
        { id: 'bin-right', kind: 'bin', at: 1, waste: true }],
    },

    mount(root, config, api) {
      const c = config || {};
      const spots = (c.spots || []).slice(0, 6);
      const fixed = {};
      let bad = null;

      function tapArt(x, y, waste) {
        const on = waste && !fixed['__tap' + x];
        let g = '<g transform="translate(' + x + ',' + y + ') scale(1.45)">';
        g += '<rect x="-4" y="-16" width="8" height="14" rx="2" fill="#9AA5B1" stroke="#5C6672" stroke-width="1.6"/>';
        g += '<path d="M-4 -4 h16 q6 0 6 6 v4" fill="none" stroke="#9AA5B1" stroke-width="6" stroke-linecap="round"/>';
        g += '<rect x="12" y="4" width="10" height="7" rx="2" fill="#5C6672" stroke="#3A424A" stroke-width="1.4"/>';
        g += '<path d="M22 6 h8" stroke="#3A424A" stroke-width="3" stroke-linecap="round"/>';
        if (on) {
          g += '<circle cx="33" cy="18" r="3.4" fill="#3FA9E0" stroke="#1C6E96" stroke-width="1.2"/>';
          g += '<circle cx="33" cy="28" r="2.6" fill="#3FA9E0" stroke="#1C6E96" stroke-width="1.2"/>';
          g += '<ellipse cx="33" cy="40" rx="14" ry="5" fill="#8FC9E8" stroke="#5E9FC4" stroke-width="1.4"/>';
        } else {
          g += '<path d="M14 -2 h10" stroke="#3A424A" stroke-width="2.6" stroke-linecap="round"/>';
        }
        return g + '</g>';
      }

      function windowArt(x, y, waste) {
        const lit = waste && !fixed['__win' + x];
        let g = '<g transform="translate(' + x + ',' + y + ')">';
        g += '<rect x="-34" y="-20" width="68" height="40" rx="3" fill="' + (lit ? '#FFE9A8' : '#BFD6E4') + '" stroke="#8A6B4A" stroke-width="2.6"/>';
        g += '<path d="M0 -20 v40 M-34 0 h68" stroke="#8A6B4A" stroke-width="2.4"/>';
        if (lit) g += '<path d="M-18 12 q6 -22 18 -22 q12 0 18 22 z" fill="#FFD23F" opacity=".55"/>';
        return g + '</g>';
      }

      function binArt(x, y, waste) {
        const open = waste && !fixed['__bin' + x];
        let g = '<g transform="translate(' + x + ',' + y + ')">';
        g += '<path d="M-20 -10 h40 l-5 34 h-30 z" fill="#2E7D32" stroke="#1B5E20" stroke-width="2.2"/>';
        g += '<path d="M-17 -4 h34 M-16 4 h32" stroke="#4CAF50" stroke-width="1.4" opacity=".8"/>';
        if (open) {
          g += '<path d="M-22 -10 h44" stroke="#1B5E20" stroke-width="3"/>';
          g += '<path d="M-22 -10 q-6 -16 12 -18 l6 4" fill="none" stroke="#1B5E20" stroke-width="3" stroke-linecap="round"/>';
          g += '<path d="M-12 -12 q4 -12 14 -10 q-2 10 -6 10 z" fill="#E8C98F" stroke="#B98F4E" stroke-width="1.2"/>';
          g += '<circle cx="16" cy="-16" r="2" fill="#3B2410"/><circle cx="8" cy="-22" r="1.7" fill="#3B2410"/>';
        } else {
          g += '<rect x="-24" y="-14" width="48" height="8" rx="3" fill="#1B5E20" stroke="#123F14" stroke-width="1.6"/>';
        }
        return g + '</g>';
      }

      function scene() {
        let s = '<defs>';
        s += '<linearGradient id="gsSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCF0FB"/><stop offset="1" stop-color="#F3FAFF"/></linearGradient>';
        s += '<linearGradient id="gsWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6E7CC"/><stop offset="1" stop-color="#E7D2AE"/></linearGradient>';
        s += '<linearGradient id="gsGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A8CE84"/><stop offset="1" stop-color="#7FB05E"/></linearGradient>';
        s += '</defs>';
        s += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#gsSky)"/>';
        // the school building: one long low block with a red roof
        s += '<path d="M14 62 L185 30 L356 62 Z" fill="#B4553F" stroke="#8A3A2A" stroke-width="2.6"/>';
        s += '<rect x="22" y="62" width="326" height="96" fill="url(#gsWall)" stroke="#B79A6C" stroke-width="2.6"/>';
        s += '<rect x="160" y="112" width="50" height="46" rx="3" fill="#8A5A2A" stroke="#5E3A16" stroke-width="2.4"/>';
        s += '<circle cx="200" cy="136" r="2.6" fill="#F5D2A6"/>';
        s += '<rect x="22" y="158" width="326" height="8" fill="#B79A6C"/>';
        // the yard
        s += '<rect x="0" y="166" width="' + W + '" height="' + (H - 166) + '" fill="url(#gsGrass)"/>';
        s += '<path d="M0 166 h' + W + '" stroke="#5E8C43" stroke-width="2.4"/>';
        s += '<path d="M150 385 l30 -150 h20 l24 150 z" fill="#D9C8A4" opacity=".85"/>';
        // the things in the yard
        spots.forEach((sp) => {
          const pos = (AT[sp.kind] || [])[sp.at] || { x: 185, y: 200 };
          const isWaste = sp.waste, done = !!fixed[sp.id];
          s += '<g class="gs-hit" data-key="spot:' + esc(sp.id) + '" role="button" tabindex="0" aria-label="' + esc(api.t(KIND_NAME[sp.kind] || { en: 'a place in the yard', hi: 'आँगन की जगह' })) + '">';
          if (sp.kind === 'tap') s += tapArt(pos.x, pos.y, isWaste && !done);
          else if (sp.kind === 'window') s += windowArt(pos.x, pos.y, isWaste && !done);
          else s += binArt(pos.x, pos.y, isWaste && !done);
          if (isWaste && done) s += '<path d="M' + (pos.x + 12) + ' ' + (pos.y - 28) + ' l4 4 l8 -9" stroke="#1B5E20" stroke-width="3" fill="none" stroke-linecap="round"/>';
          s += '</g>';
        });
        // the start-again plaque, on the gate post
        s += '<g class="gs-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="gs-plate" x="288" y="8" width="70" height="26" rx="4" fill="#DCA968" stroke="#6E3F16" stroke-width="2"/>';
        s += '<text x="323" y="26" text-anchor="middle" font-size="11" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text>';
        s += '</g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A school building with taps on the wall, two classroom windows and two dustbins in the yard', hi: 'स्कूल की इमारत, दीवार पर नल, दो खिड़कियाँ और आँगन में दो कूड़ेदान' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div class="gs-wrap" style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();
      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { bad = null; Object.keys(fixed).forEach((x) => delete fixed[x]); api.emit('reset'); draw(); return; }
        if (k.indexOf('spot:') !== 0) return;
        const id = k.slice(5);
        if (!api.allowed('spot:' + id)) { api.nudge('spot:' + id); return; }
        const sp = spots.find((x) => x.id === id);
        if (!sp) return;
        if (!sp.waste) {
          bad = id; draw(); api.emit('wrong:' + id);
          api.nudge(api.t({ en: 'That one is already being looked after. Look for the place that is losing something.', hi: 'वह पहले से ठीक है। वह जगह ढूँढो जहाँ कुछ बर्बाद हो रहा है।' }));
          setTimeout(() => { bad = null; draw(); }, 500);
          return;
        }
        if (fixed[id]) { api.record(api.t({ en: 'That one is already put right.', hi: 'वह पहले ही ठीक हो चुका है।' })); return; }
        fixed[id] = true; draw(); api.emit('fixed:' + id);
        api.record(api.t({ en: 'Put right: ' + (KIND_NAME[sp.kind] || { en: 'the place', hi: 'जगह' }).en + ' is no longer wasting anything.', hi: 'ठीक हुआ: ' + (KIND_NAME[sp.kind] || { en: 'the place', hi: 'जगह' }).hi + ' अब कुछ बर्बाद नहीं कर रहा।' }));
        const wasteIds = spots.filter((x) => x.waste).map((x) => x.id);
        if (wasteIds.every((x) => fixed[x])) { api.emit('all-fixed'); api.celebrate(); }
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
