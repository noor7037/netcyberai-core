// NetCyberAI Labs: a torch on a stand and a globe on a table, the way a classroom shows day and night. The half of the
// globe facing the torch is in daylight; the other half is in the dark. A small marker is one town: spin the globe and
// the town crosses from light into dark and back. Switch the torch off and the whole globe goes dark.
// Config: { spins: 4 }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const CX = 210, CY = 196, R = 86;

  NCA_T.register({
    id: 'ch09torchglobe',
    meta: {
      colour: '#E8702A', tier: 'mid',
      name: { en: 'Torch and globe', hi: 'टॉर्च और ग्लोब' },
      about: { en: 'Light one half of a globe and turn it: the town on the marker goes through day and night.',
               hi: 'ग्लोब के एक आधे हिस्से पर रोशनी डालो और उसे घुमाओ: निशान वाला कस्बा दिन और रात से गुज़रता है।' },
      subjects: 'evs 4-6 (day and night), science 6-8 (rotation, light)',
      config: '{ spins: 2|3|4 }',
      targets: ['spin', 'torch', 'reset'],
      events: ['spun:*', 'town:day', 'town:night', 'torch:off', 'torch:on', 'reset'],
      notes: 'The lit half and the dark half are drawn from the light itself, so the boundary is a straight line through the globe. The town marker is carried round by the spin, so what a child sees is the town moving through the light, not a label changing.',
    },
    css: `
.tg-hit { cursor: pointer; }
.tg-hit:focus-visible .tg-ring { stroke: #02CFF9; stroke-width: 3.4; }
@keyframes tgGlow { 0%,100% { opacity: .55 } 50% { opacity: .9 } }
.tg-glow { animation: tgGlow 2.6s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .tg-glow { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.spins !== undefined && (!Number.isInteger(c.spins) || c.spins < 2 || c.spins > 4)) e.push('spins must be 2, 3 or 4');
      return e;
    },

    keys() { return { targets: ['spin', 'torch', 'reset'], events: ['spun:*', 'town:day', 'town:night', 'torch:off', 'torch:on', 'reset'] }; },

    demo: { spins: 4 },

    mount(root, config, api) {
      let angle = 0, torch = true, spins = 0;

      function townAt() {
        const a = (angle * Math.PI) / 180;
        return [CX + Math.sin(a) * (R - 6), CY - Math.cos(a) * (R - 10) * 0.55];
      }
      function lit() { const p = townAt(); return torch && p[0] < CX + 4; }
      function scene() {
        const p = townAt();
        let s = '<defs><radialGradient id="tgLight" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#FFF6C8" stop-opacity=".95"/><stop offset="1" stop-color="#FFF6C8" stop-opacity="0"/></radialGradient></defs>';
        s += '<rect width="' + W + '" height="' + H + '" fill="#1B2440"/>';
        s += '<text x="14" y="24" font-size="11" font-weight="800" fill="#E8EEFB">' + esc(api.t({ en: 'one torch, one globe', hi: 'एक टॉर्च, एक ग्लोब' })) + '</text>';
        // the table
        s += '<rect x="0" y="300" width="' + W + '" height="85" fill="#2A3350"/>';
        s += '<path d="M0 300 h' + W + '" stroke="#3C4868" stroke-width="2"/>';
        // the torch on its stand
        s += '<g class="tg-hit" data-key="torch" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'the torch', hi: 'टॉर्च' })) + '">';
        s += '<rect class="tg-ring" x="18" y="128" width="66" height="120" rx="6" fill="transparent"/>';
        s += '<rect x="40" y="196" width="14" height="60" fill="#4A5578"/>';
        s += '<rect x="30" y="252" width="34" height="8" rx="3" fill="#4A5578"/>';
        s += '<rect x="34" y="150" width="26" height="46" rx="5" fill="' + (torch ? '#FFD23F' : '#6B7280') + '" stroke="#2A3350" stroke-width="2"/>';
        if (torch) {
          s += '<path d="M60 160 L' + (CX - R) + ' 168 L' + (CX - R) + ' 232 L60 214 z" fill="#FFF6C8" opacity=".18" class="tg-glow"/>';
          s += '<circle cx="60" cy="173" r="10" fill="#FFF6C8" opacity=".55"/>';
        }
        s += '<text x="47" y="286" text-anchor="middle" font-size="9" font-weight="700" fill="#C9D3EA">' + esc(api.t({ en: 'torch', hi: 'टॉर्च' })) + '</text>';
        s += '</g>';
        // the globe
        s += '<circle cx="' + CX + '" cy="' + CY + '" r="' + R + '" fill="' + (torch ? '#2E6EA6' : '#1F2B45') + '" stroke="#8FB6D6" stroke-width="2.4"/>';
        // continents
        s += '<path d="M' + (CX - 46) + ' ' + (CY - 34) + ' q26 -16 44 4 q10 12 -6 24 q-24 10 -40 -6 z" fill="#3F8F5B"/>';
        s += '<path d="M' + (CX + 6) + ' ' + (CY + 18) + ' q22 -6 34 10 q-4 18 -24 18 q-16 -8 -10 -28 z" fill="#3F8F5B"/>';
        s += '<path d="M' + (CX - 60) + ' ' + (CY + 40) + ' q18 -6 22 12 q-12 12 -24 2 z" fill="#3F8F5B"/>';
        // the lit half, drawn from the light
        if (torch) s += '<path d="M' + CX + ' ' + (CY - R) + ' a' + R + ' ' + R + ' 0 0 0 0 ' + (2 * R) + ' z" fill="#FFF6C8" opacity=".22"/>';
        // the town marker
        s += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="5.5" fill="' + (lit() ? '#FF7A1A' : '#FFD23F') + '" stroke="#1B2440" stroke-width="1.6"/>';
        s += '<text x="' + (p[0] + (p[0] < CX ? -8 : 8)).toFixed(1) + '" y="' + (p[1] - 8).toFixed(1) + '" text-anchor="' + (p[0] < CX ? 'end' : 'start') + '" font-size="9" font-weight="800" fill="#E8EEFB">' + esc(api.t({ en: 'your town', hi: 'तुम्हारा कस्बा' })) + '</text>';
        // the spin control and the readout
        s += '<g class="tg-hit" data-key="spin" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'turn the globe', hi: 'ग्लोब घुमाओ' })) + '">';
        s += '<rect class="tg-ring" x="14" y="318" width="150" height="46" rx="8" fill="#2E6EA6" stroke="#8FB6D6" stroke-width="1.8"/>';
        s += '<text x="89" y="338" text-anchor="middle" font-size="10.5" font-weight="800" fill="#EAF4FF">' + esc(api.t({ en: 'turn the globe', hi: 'ग्लोब घुमाओ' })) + '</text>';
        s += '<text x="89" y="353" text-anchor="middle" font-size="9.5" fill="#C9D3EA">' + esc(api.t({ en: 'the town: ' + (lit() ? 'day' : 'night'), hi: 'कस्बा: ' + (lit() ? 'दिन' : 'रात') })) + '</text>';
        s += '</g>';
        s += '<g class="tg-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="tg-ring" x="288" y="4" width="70" height="22" rx="5" fill="#DCA968" stroke="#6E3F16" stroke-width="1.8"/>';
        s += '<text x="323" y="19" text-anchor="middle" font-size="10" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        s += '<text x="180" y="336" font-size="9.5" font-weight="700" fill="#C9D3EA">' + esc(api.t({ en: 'the lit half is day,', hi: 'जगमग आधा दिन है,' })) + '</text>';
        s += '<text x="180" y="350" font-size="9.5" fill="#9FB0CE">' + esc(api.t({ en: 'the dark half is night', hi: 'अंधेरा आधा रात' })) + '</text>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A torch on a stand lighting the left half of a globe on a table, with a small marker for one town on the globe',
            hi: 'स्टैंड पर टॉर्च जो मेज़ पर रखे ग्लोब के बाएँ आधे हिस्से को रोशन करती है, ग्लोब पर एक कस्बे का छोटा निशान' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { angle = 0; torch = true; spins = 0; draw(); api.emit('reset'); return; }
        if (k === 'torch') {
          if (!api.allowed('torch')) { api.nudge('torch'); return; }
          torch = !torch; draw();
          api.emit(torch ? 'torch:on' : 'torch:off');
          api.record(api.t(torch ? { en: 'The torch is on again.', hi: 'टॉर्च फिर जल गई।' } : { en: 'With the torch off the whole globe is dark.', hi: 'टॉर्च बंद होते ही पूरा ग्लोब अंधेरा है।' }));
          return;
        }
        if (k === 'spin') {
          if (!api.allowed('spin')) { api.nudge('spin'); return; }
          angle = (angle + 60) % 360; spins++;
          draw();
          api.emit('spun:' + spins);
          api.emit(lit() ? 'town:day' : 'town:night');
          api.record(api.t(lit() ? { en: 'The town is in the light: it is day there.', hi: 'कस्बा रोशनी में है: वहाँ दिन है।' } : { en: 'The town has turned into the dark: it is night there.', hi: 'कस्बा अंधेरे में चला गया: वहाँ रात है।' }));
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
