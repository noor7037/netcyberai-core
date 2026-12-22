// NetCyberAI Labs: three yoga poses and the breath. Tap a pose, then count five slow breaths; the figure holds the pose
// and the counter fills. The point is holding still, so nothing moves while the breath is counted.
// Config: { poses: [ids], breaths: n }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const P = {
    tree: { name: { en: 'tree pose', hi: 'वृक्षासन' }, at: [66, 88] },
    cobra: { name: { en: 'cobra pose', hi: 'भुजंगासन' }, at: [185, 88] },
    lotus: { name: { en: 'lotus pose', hi: 'पद्मासन' }, at: [304, 88] },
  };
  const ALL = ['tree', 'cobra', 'lotus'];

  NCA_T.register({
    id: 'ch10yoga',
    meta: {
      colour: '#0F766E', tier: 'early',
      name: { en: 'Hold a pose and count your breath', hi: 'आसन करो और साँस गिनो' },
      about: { en: 'Choose one of three poses, then count five slow breaths while the figure holds still.',
               hi: 'तीन आसनों में से एक चुनो, फिर पाँच धीमी साँसें गिनो जबकि आकृति टिकी रहे।' },
      subjects: 'evs 4-6 (health, movement)',
      config: '{ poses: [ids], breaths: n }',
      targets: ['pose:*', 'breath', 'reset'],
      events: ['posed:*', 'breathed', 'held', 'reset'],
      notes: 'Each pose is a different body shape in profile, so the three are told apart before they are read. The breath counter is a separate tap, which is what makes holding still the action.',
    },
    css: `
.yg-hit { cursor: pointer; }
.yg-hit:focus-visible .yg-ring { stroke: #02CFF9; stroke-width: 3.4; }
@keyframes ygBreath { 0%,100% { transform: scale(1) } 50% { transform: scale(1.06) } }
.yg-breathe { animation: ygBreath 4s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
@media (prefers-reduced-motion: reduce) { .yg-breathe { animation: none; } }
`,
    validate(config) {
      const e = [];
      const c = config || {};
      if (c.poses !== undefined) {
        if (!Array.isArray(c.poses) || c.poses.length < 2) e.push('poses must list at least two poses');
        else c.poses.forEach((id) => { if (!P[id]) e.push('pose ' + id + ' is not in the set'); });
      }
      if (c.breaths !== undefined && (!Number.isInteger(c.breaths) || c.breaths < 3 || c.breaths > 8)) e.push('breaths must be a whole number from 3 to 8');
      return e;
    },
    keys(config) {
      const list = (config && Array.isArray(config.poses) && config.poses.length) ? config.poses : ALL;
      return { targets: list.map((id) => 'pose:' + id).concat(['breath', 'reset']),
               events: list.map((id) => 'posed:' + id).concat(['breathed', 'held', 'reset']) };
    },
    demo: { poses: ALL.slice(), breaths: 5 },

    mount(root, config, api) {
      const list = (config && Array.isArray(config.poses) && config.poses.length) ? config.poses.slice() : ALL.slice();
      const need = (config && Number.isInteger(config.breaths)) ? config.breaths : 5;
      let pose = null, breaths = 0;

      function figure(id) {
        if (id === 'tree') {
          return '<circle cx="0" cy="-38" r="8" fill="#F3C9A0" stroke="#8A6B3A" stroke-width="1.4"/>'
            + '<path d="M0 -30 V6" stroke="#0F766E" stroke-width="5"/>'
            + '<path d="M0 -24 q-16 -6 -18 -20 M0 -24 q16 -6 18 -20" fill="none" stroke="#0F766E" stroke-width="4"/>'
            + '<path d="M0 6 V40" stroke="#0F766E" stroke-width="5"/>'
            + '<path d="M0 6 q-14 8 -6 18 q8 6 6 -18" fill="none" stroke="#0F766E" stroke-width="4"/>';
        }
        if (id === 'cobra') {
          return '<path d="M-40 34 h80" stroke="#0F766E" stroke-width="5"/>'
            + '<path d="M-24 34 q10 -18 30 -14" fill="none" stroke="#0F766E" stroke-width="5"/>'
            + '<path d="M6 20 q10 -14 4 -26" fill="none" stroke="#0F766E" stroke-width="5"/>'
            + '<circle cx="10" cy="-12" r="8" fill="#F3C9A0" stroke="#8A6B3A" stroke-width="1.4"/>';
        }
        return '<circle cx="0" cy="-30" r="8" fill="#F3C9A0" stroke="#8A6B3A" stroke-width="1.4"/>'
          + '<path d="M0 -22 V10" stroke="#0F766E" stroke-width="5"/>'
          + '<path d="M-18 14 q18 -14 36 0" fill="none" stroke="#0F766E" stroke-width="5"/>'
          + '<path d="M-12 6 q12 10 24 0" fill="none" stroke="#0F766E" stroke-width="4"/>';
      }

      function scene() {
        let s = '<rect width="' + W + '" height="' + H + '" fill="#F2F7F4"/>';
        s += '<text x="14" y="24" font-size="11" font-weight="800" fill="#14532D">' + esc(api.t({ en: 'three poses, one breath', hi: 'तीन आसन, एक साँस' })) + '</text>';
        list.forEach((id) => {
          const p = P[id], on = pose === id;
          s += '<g class="yg-hit" data-key="pose:' + id + '" role="button" tabindex="0" aria-label="' + esc(api.t(p.name)) + '">';
          s += '<rect class="yg-ring" x="' + (p.at[0] - 46) + '" y="' + (p.at[1] - 34) + '" width="92" height="72" rx="8" fill="' + (on ? '#FFFDF9' : 'transparent') + '" stroke="' + (on ? '#0F766E' : '#CFDDE6') + '" stroke-width="1.6"/>';
          s += '<g transform="translate(' + p.at[0] + ',' + (p.at[1] + 24) + ') scale(.55)">' + figure(id) + '</g>';
          s += '<text x="' + p.at[0] + '" y="' + (p.at[1] + 52) + '" text-anchor="middle" font-size="10" font-weight="800" fill="#14532D">' + esc(api.t(p.name)) + '</text>';
          s += '</g>';
        });
        s += '<rect x="14" y="158" width="342" height="140" rx="10" fill="#FFFDF9" stroke="#9CC7A6" stroke-width="1.6"/>';
        if (pose) {
          s += '<g class="' + (breaths < need ? 'yg-breathe' : '') + '" transform="translate(185,262) scale(1.5)">' + figure(pose) + '</g>';
          s += '<text x="26" y="182" font-size="10.5" font-weight="800" fill="#14532D">' + esc(api.t(P[pose].name)) + '</text>';
        } else {
          s += '<text x="185" y="238" text-anchor="middle" font-size="11" fill="#2F5C56">' + esc(api.t({ en: 'Choose a pose above.', hi: 'ऊपर से कोई आसन चुनो।' })) + '</text>';
        }
        s += '<g class="yg-hit" data-key="breath" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'one slow breath', hi: 'एक धीमी साँस' })) + '">';
        s += '<rect class="yg-ring" x="236" y="166" width="110" height="30" rx="6" fill="#DCEFE4" stroke="#0F766E" stroke-width="1.8"/>';
        s += '<text x="291" y="186" text-anchor="middle" font-size="10.5" font-weight="800" fill="#14532D">' + esc(api.t({ en: 'one slow breath', hi: 'एक धीमी साँस' })) + '</text></g>';
        for (let i = 0; i < need; i++) {
          s += '<circle cx="' + (250 + i * 18) + '" cy="212" r="6" fill="' + (i < breaths ? '#0F766E' : '#E7E1D6') + '" stroke="#0F766E" stroke-width="1"/>';
        }
        s += '<rect x="14" y="312" width="342" height="58" rx="6" fill="#FFFDF9" stroke="#9CC7A6" stroke-width="1.6"/>';
        s += '<text x="24" y="332" font-size="10.5" font-weight="800" fill="#14532D">' + esc(api.t({ en: 'breaths: ' + breaths + ' of ' + need, hi: 'साँसें: ' + need + ' में से ' + breaths })) + '</text>';
        s += '<text x="24" y="349" font-size="9.5" fill="#2F5C56">' + esc(api.t({ en: 'Hold the pose still while you count.',
          hi: 'गिनते समय आसन टिकाए रखो।' })) + '</text>';
        s += '<text x="24" y="362" font-size="9.5" fill="#2F5C56">' + esc(api.t({ en: 'Yoga began in India and is taught all over the world now.',
          hi: 'योग भारत में शुरू हुआ और अब दुनिया भर में सिखाया जाता है।' })) + '</text>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'Three small figures in the tree, cobra and lotus poses above a larger figure holding the chosen pose, with five breath dots beside it',
            hi: 'वृक्षासन, भुजंगासन और पद्मासन में तीन छोटी आकृतियाँ, नीचे चुने आसन में बड़ी आकृति, पास में पाँच साँसों के बिंदु' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (!api.allowed(k)) { api.nudge(k); return; }
        if (k === 'reset') { pose = null; breaths = 0; draw(); api.emit('reset'); return; }
        if (k.indexOf('pose:') === 0) { pose = k.slice(5); breaths = 0; draw(); api.record(api.t({ en: 'Chose the ' + P[pose].name.en + '.', hi: P[pose].name.hi + ' चुना।' })); api.emit('posed:' + pose); return; }
        if (k === 'breath') {
          if (!pose) { api.nudge(k); return; }
          breaths = Math.min(need, breaths + 1); draw();
          api.record(api.t({ en: 'Breath ' + breaths + ' of ' + need + '.', hi: need + ' में से ' + breaths + ' साँस।' }));
          api.emit('breathed');
          if (breaths === need) api.emit('held');
        }
      });
      root.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { const g = e.target.closest('[data-key]'); if (g) { e.preventDefault(); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); } } });
      return { destroy() {} };
    },
  });
})();
