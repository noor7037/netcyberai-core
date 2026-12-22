// NetCyberAI Labs: the rubber band guitar. One band stretched over a box. Tap the peg to tighten it, tap the band to
// pluck it. A slack band shakes slowly and sounds low; a tight band shakes fast and sounds high. The wave strip under
// the box draws the same number of shakes the band makes.
// Config: { tensions: 3 }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const X0 = 62, X1 = 306, Y = 168;
  const CYC = [2, 4, 7];
  const PITCH = [
    { en: 'low', hi: 'नीची' }, { en: 'middle', hi: 'बीच की' }, { en: 'high', hi: 'ऊँची' },
  ];
  const BAND = '#B45309'; // one colour only: a real band does not change colour when it is tightened

  NCA_T.register({
    id: 'bandguitar',
    meta: {
      colour: '#B45309',
      tier: 'mid',
      name: { en: 'The rubber band guitar', hi: 'रबड़ बैंड का गिटार' },
      about: { en: 'A rubber band over a box makes a sound when you pluck it. Tighten the peg and pluck again: the band shakes faster and the sound comes out higher. The wave strip shows the same shakes, drawn out flat.',
               hi: 'डिब्बे पर तनी रबड़ छेड़ने पर आवाज़ करती है। खूँटी कसकर फिर छेड़ो: रबड़ तेज़ काँपती है और आवाज़ ऊँची निकलती है। नीचे की लहर पट्टी वही कंपन सपाट करके दिखाती है।' },
      subjects: 'evs 4-6 (sound, vibration), science 6-8 (frequency and pitch)',
      config: '{ tensions: 3 }',
      targets: ['peg', 'pluck', 'reset'],
      events: ['tightened', 'plucked:low', 'plucked:middle', 'plucked:high', 'reset'],
      notes: 'The wave strip, the pitch word and the card sentence all come from the same tension number as the band itself, so a slack band can never be drawn shaking fast or labelled high. The band keeps one colour at every tension, so the picture cannot teach a colour change that rubber does not have; only the number of shakes carries the pitch.',
    },
    css: `
.bg-hit { cursor: pointer; }
.bg-hit:focus-visible .bg-ring { stroke: #02CFF9; stroke-width: 3.2; }
@keyframes bgShake { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-5px) } }
.bg-shake { animation: bgShake .18s linear infinite; }
.bg-shake.mid { animation-duration: .11s; }
.bg-shake.high { animation-duration: .07s; }
@media (prefers-reduced-motion: reduce) { .bg-shake { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.tensions !== undefined && (typeof c.tensions !== 'number' || c.tensions < 2 || c.tensions > 3)) e.push('tensions must be 2 or 3');
      return e;
    },

    keys() {
      return { targets: ['peg', 'pluck', 'reset'], events: ['tightened', 'plucked:low', 'plucked:middle', 'plucked:high', 'reset'] };
    },

    demo: { tensions: 3 },

    mount(root, config, api) {
      let tension = 0, shaking = false;

      function wave(n, y, amp, w, col) {
        let d = 'M' + X0 + ' ' + y;
        const span = (X1 - X0) / n;
        for (let i = 0; i < n; i += 1) {
          d += ' q' + (span / 4) + ' ' + (-amp) + ' ' + (span / 2) + ' 0 q' + (span / 4) + ' ' + amp + ' ' + (span / 2) + ' 0';
        }
        return '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round"/>';
      }

      function scene() {
        const n = CYC[tension];
        let s = '<rect width="' + W + '" height="' + H + '" fill="#FBF7EF"/>';
        s += '<text x="14" y="24" font-size="10.5" font-weight="800" fill="#5B3A1E">' + esc(api.t({ en: 'a box, a band and a peg', hi: 'एक डिब्बा, एक रबड़ और एक खूँटी' })) + '</text>';
        s += '<rect x="40" y="120" width="290" height="130" rx="10" fill="#D8B98A" stroke="#8A6B3A" stroke-width="2.4"/>';
        s += '<circle cx="185" cy="212" r="26" fill="#7A5A36" stroke="#5B3A1E" stroke-width="2"/>';
        s += '<text x="185" y="216" text-anchor="middle" font-size="9.4" font-weight="700" fill="#EFE6D2">' + esc(api.t({ en: 'sound hole', hi: 'आवाज़ का छेद' })) + '</text>';
        s += '<g class="' + (shaking ? 'bg-shake ' + (tension === 1 ? 'mid' : (tension === 2 ? 'high' : '')) : '') + '">';
        s += wave(shaking ? n : 1, Y, shaking ? 7 : 0, 3.4, BAND);
        s += '</g>';
        s += '<g class="bg-hit" data-key="peg" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'the peg', hi: 'खूँटी' })) + '">';
        s += '<circle class="bg-ring" cx="322" cy="168" r="16" fill="#F7F3E8" stroke="#8A6B3A" stroke-width="1.6"/>';
        s += '<circle cx="322" cy="168" r="10" fill="#A9885A" stroke="#5B3A1E" stroke-width="2" transform="rotate(' + (tension * 40) + ' 322 168)"/>';
        s += '<path d="M322 160 v16 M316 168 h12" stroke="#5B3A1E" stroke-width="2" transform="rotate(' + (tension * 40) + ' 322 168)"/></g>';
        s += '<text x="322" y="196" text-anchor="middle" font-size="9" font-weight="700" fill="#5B3A1E">' + esc(api.t({ en: 'peg', hi: 'खूँटी' })) + '</text>';
        s += '<rect x="24" y="262" width="322" height="46" rx="8" fill="#FFFFFF" stroke="#9CC7BF" stroke-width="1.5"/>';
        s += wave(n, 285, 11, 2.6, BAND);
        s += '<text x="30" y="272" font-size="8.6" font-weight="700" fill="#5C6672">' + esc(api.t({ en: 'the shakes, drawn flat', hi: 'कंपन, सपाट खींचकर' })) + '</text>';
        s += '<text x="30" y="304" font-size="9.4" font-weight="800" fill="' + BAND + '">' + esc(api.t({ en: 'the band is ' + ['slack', 'firm', 'tight'][tension] + ', so the sound is ' + PITCH[tension].en,
          hi: 'रबड़ ' + ['ढीली', 'कसी', 'तनी'][tension] + ' है, इसलिए आवाज़ ' + PITCH[tension].hi + ' है' })) + '</text>';
        s += '<g class="bg-hit" data-key="pluck" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'pluck the band', hi: 'रबड़ को छेड़ो' })) + '">';
        s += '<rect class="bg-ring" x="24" y="318" width="150" height="34" rx="8" fill="#FEF3C7" stroke="#B45309" stroke-width="2"/>';
        s += '<text x="99" y="340" text-anchor="middle" font-size="11" font-weight="800" fill="#7C3A06">' + esc(api.t({ en: 'pluck the band', hi: 'रबड़ छेड़ो' })) + '</text></g>';
        s += '<g class="bg-hit" data-key="peg" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'turn the peg', hi: 'खूँटी घुमाओ' })) + '">';
        s += '<rect class="bg-ring" x="186" y="318" width="118" height="34" rx="8" fill="#ECFDF5" stroke="#0F766E" stroke-width="2"/>';
        s += '<text x="245" y="340" text-anchor="middle" font-size="11" font-weight="800" fill="#0B4F49">' + esc(api.t({ en: 'turn the peg', hi: 'खूँटी घुमाओ' })) + '</text></g>';
        s += '<g data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect x="314" y="318" width="40" height="34" rx="8" fill="#D7EDE8" stroke="#0F766E" stroke-width="1.6"/>';
        s += '<text x="334" y="340" text-anchor="middle" font-size="11" font-weight="800" fill="#0B4F49">↺</text></g>';
        s += '<rect x="10" y="360" width="350" height="20" rx="6" fill="#FFFFFF" stroke="#9CC7BF" stroke-width="1.4"/>';
        s += '<text x="20" y="374" font-size="8.8" font-weight="700" fill="#0B4F49">' + esc(api.t({ en: 'Tighten the peg, then pluck again and listen for the change.', hi: 'खूँटी कसो, फिर छेड़ो और आवाज़ का बदलना सुनो।' })) + '</text>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A wooden box with a red rubber band stretched over it, a peg at the right end, and a strip below showing the same shakes drawn flat',
            hi: 'लकड़ी का डिब्बा जिस पर लाल रबड़ तनी है, दाईं ओर खूँटी, और नीचे वही कंपन सपाट खींचकर दिखाती पट्टी' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { tension = 0; shaking = false; draw(); api.emit('reset'); return; }
        if (k === 'peg') {
          tension = (tension + 1) % 3; shaking = false; draw();
          api.emit('tightened');
          api.record(api.t({ en: 'The peg turns and the band is ' + ['slack', 'firm', 'tight'][tension] + '.', hi: 'खूँटी घूमती है और रबड़ ' + ['ढीली', 'कसी', 'तनी'][tension] + ' हो जाती है।' }));
          return;
        }
        if (k === 'pluck') {
          shaking = true; draw();
          api.emit('plucked:' + PITCH[tension].en);
          api.record(api.t({ en: 'The band shakes ' + CYC[tension] + ' times across the box, so the sound is ' + PITCH[tension].en + '.', hi: 'रबड़ डिब्बे पर ' + CYC[tension] + ' बार काँपती है, इसलिए आवाज़ ' + PITCH[tension].hi + ' है।' }));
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
