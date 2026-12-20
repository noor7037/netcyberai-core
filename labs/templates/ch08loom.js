// NetCyberAI Labs: a handloom. Nine warp threads run down the frame between two rollers; two brass bars lift the odd
// threads or the even ones. The child lifts a bar, then sends the shuttle across, and a weft thread is beaten into the
// cloth. Lift the same bar twice and the shuttle refuses, because the cloth would not hold. Four passes make a check.
// Config: { passes: 4 }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const N = 9, X0 = 66, DX = 28, TOP = 96, BOT = 288;
  const ROW_Y = [212, 230, 248, 266];

  NCA_T.register({
    id: 'ch08loom',
    meta: {
      colour: '#0F766E',
      tier: 'mid',
      name: { en: 'The handloom', hi: 'हथकरघा' },
      about: { en: 'Lift the odd threads or the even ones, send the shuttle across, and watch a plain weave grow into a check.',
               hi: 'विषम या सम धागे उठाओ, ढरकी को पार भेजो, और देखो कैसे सादी बुनाई से चेक बनता है।' },
      subjects: 'evs 4-6 (clothes, weaving), art 5-7 (patterns)',
      config: '{ passes: 2|3|4 }',
      targets: ['lift:odd', 'lift:even', 'pass', 'reset'],
      events: ['lifted:odd', 'lifted:even', 'passed:*', 'woven', 'wrong-lift', 'reset'],
      notes: 'Warp runs up the loom and weft runs across; the two are never drawn in the same colour, so a child can point at which is which. The shuttle only passes after a lift, and never after the same lift twice: that rule is the weave.',
    },
    css: `
.lm-hit { cursor: pointer; }
.lm-hit:focus-visible .lm-ring { stroke: #02CFF9; stroke-width: 4; }
@keyframes lmGlide { 0% { transform: translateX(-118px) } 100% { transform: translateX(118px) } }
@keyframes lmGlideBack { 0% { transform: translateX(118px) } 100% { transform: translateX(-118px) } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.passes !== undefined && (!Number.isInteger(c.passes) || c.passes < 2 || c.passes > 4)) e.push('passes must be 2, 3 or 4');
      return e;
    },

    keys() {
      return { targets: ['lift:odd', 'lift:even', 'pass', 'reset'],
        events: ['lifted:odd', 'lifted:even', 'passed:*', 'woven', 'wrong-lift', 'reset'] };
    },

    demo: { passes: 4 },

    mount(root, config, api) {
      const passes = (config && Number.isInteger(config.passes)) ? config.passes : 4;
      let rows = 0, lift = null, lastLift = null, side = 0;

      function warpArt() {
        let s = '';
        for (let i = 0; i < N; i++) {
          const x = X0 + i * DX;
          const up = (lift === 'odd' && i % 2 === 0) || (lift === 'even' && i % 2 === 1);
          s += '<path d="M' + (x + (up ? 2 : 0)) + ' ' + TOP + ' V' + BOT + '" stroke="' + (up ? '#E8702A' : '#CFC0A4') + '" stroke-width="' + (up ? 3.2 : 2.2) + '"/>';
        }
        return s;
      }
      function clothArt() {
        let s = '<rect x="' + (X0 - 12) + '" y="' + (ROW_Y[0] - 8) + '" width="' + ((N - 1) * DX + 24) + '" height="' + (BOT - ROW_Y[0] + 14) + '" fill="#F6F1E3" stroke="#B9A985" stroke-width="1.6"/>';
        for (let r = 0; r < rows; r++) {
          const y = ROW_Y[r];
          s += '<path d="M' + (X0 - 10) + ' ' + y + ' H' + (X0 + (N - 1) * DX + 10) + '" stroke="#0F766E" stroke-width="5" stroke-linecap="round"/>';
          if (rows === passes) {
            for (let i = 0; i < N; i++) {
              const on = (i + r) % 2 === 0;
              s += '<rect x="' + (X0 + i * DX - 7) + '" y="' + (y - 5) + '" width="14" height="10" fill="' + (on ? '#0F766E' : '#FBF1D3') + '" opacity=".92"/>';
            }
          }
        }
        return s;
      }
      function shuttleArt() {
        const x = side === 0 ? 74 : 296;
        const y = ROW_Y[Math.min(rows, 3)] - 20;
        let s = '<g transform="translate(' + x + ',' + y + ')">';
        s += '<path d="M-20 0 q6 -8 20 -8 q14 0 20 8 q-14 6 -20 6 q-6 0 -20 -6 z" fill="#8A5A2A" stroke="#5E3A16" stroke-width="1.8"/>';
        s += '<ellipse cx="0" cy="-1" rx="6" ry="3.4" fill="#F3E2C6" stroke="#5E3A16" stroke-width="1.2"/>';
        s += '<path d="M' + (side === 0 ? -20 : 20) + ' -2 l' + (side === 0 ? -18 : 18) + ' 0" stroke="#0F766E" stroke-width="1.8"/>';
        return s + '</g>';
      }
      function barArt(key, y, label, on) {
        let s = '<g class="lm-hit" data-key="' + key + '" role="button" tabindex="0" aria-label="' + esc(api.t(label)) + '">';
        s += '<rect class="lm-ring" x="8" y="' + (y - 11) + '" width="46" height="22" rx="4" fill="transparent"/>';
        s += '<rect x="12" y="' + (y - 8) + '" width="38" height="16" rx="3" fill="' + (on ? '#DCA968' : '#C9A06A') + '" stroke="#6E3F16" stroke-width="1.8"/>';
        s += '<text x="31" y="' + (y + 4) + '" text-anchor="middle" font-size="9.5" font-weight="800" fill="#3B2410">' + esc(api.t(label)) + '</text>';
        s += '<path d="M50 ' + y + ' H' + (X0 - 4) + '" stroke="#8A6B3A" stroke-width="1.6"/>';
        return s + '</g>';
      }
      function scene() {
        let s = '<defs>' + '<linearGradient id="lmWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBF6EA"/><stop offset="1" stop-color="#F1E9D6"/></linearGradient>' + '</defs>';
        s += '<rect width="' + W + '" height="' + H + '" fill="url(#lmWall)"/>';
        s += '<text x="14" y="24" font-size="11" font-weight="800" fill="#5A4A2E">' + esc(api.t({ en: 'the handloom', hi: 'हथकरघा' })) + '</text>';
        s += '<rect x="52" y="56" width="250" height="252" rx="4" fill="none" stroke="#9A6B3A" stroke-width="5"/>';
        s += '<rect x="52" y="56" width="250" height="252" rx="4" fill="none" stroke="#C99A62" stroke-width="1.4"/>';
        s += '<rect x="58" y="62" width="238" height="14" rx="7" fill="#C9A06A" stroke="#7A4E1E" stroke-width="1.6"/>';
        s += '<text x="300" y="72" font-size="10" font-weight="800" fill="#6B4A1E">' + esc(api.t({ en: 'warp beam', hi: 'ताना बीम' })) + '</text>';
        s += '<rect x="58" y="292" width="238" height="14" rx="7" fill="#C9A06A" stroke="#7A4E1E" stroke-width="1.6"/>';
        s += '<text x="300" y="303" font-size="10" font-weight="800" fill="#6B4A1E">' + esc(api.t({ en: 'cloth beam', hi: 'कपड़ा बीम' })) + '</text>';
        s += clothArt() + warpArt();
        s += barArt('lift:odd', 132, { en: '1 3 5 7 9', hi: '1 3 5 7 9' }, lift === 'odd');
        s += barArt('lift:even', 176, { en: '2 4 6 8', hi: '2 4 6 8' }, lift === 'even');
        s += shuttleArt();
        s += '<g class="lm-hit" data-key="pass" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'send the shuttle across', hi: 'ढरकी पार भेजो' })) + '">';
        s += '<rect class="lm-ring" x="128" y="316" width="114" height="26" rx="6" fill="#0F766E" stroke="#0B4F49" stroke-width="1.8"/>';
        s += '<text x="185" y="333" text-anchor="middle" font-size="11" font-weight="800" fill="#FFFFFF">' + esc(api.t({ en: 'send across', hi: 'पार भेजो' })) + '</text></g>';
        s += '<g class="lm-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="lm-ring" x="288" y="4" width="70" height="22" rx="5" fill="#DCA968" stroke="#6E3F16" stroke-width="1.8"/>';
        s += '<text x="323" y="19" text-anchor="middle" font-size="10" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        s += '<text x="185" y="360" text-anchor="middle" font-size="10.5" font-weight="700" fill="#6B5A3A">' +
          esc(api.t({ en: 'passes woven: ' + rows + ' of ' + passes, hi: 'बुने गए फेरे: ' + rows + ' में से ' + passes })) + '</text>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A wooden handloom: nine warp threads run from the top beam to the cloth beam, two brass bars on the left lift the odd or the even threads, and a shuttle rests on the cloth',
            hi: 'लकड़ी का हथकरघा: नौ ताना धागे ऊपर के बीम से कपड़े के बीम तक जाते हैं, बाईं तरफ़ दो पीतल की पट्टियाँ विषम या सम धागे उठाती हैं, और कपड़े पर ढरकी रखी है' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { rows = 0; lift = null; lastLift = null; side = 0; draw(); api.emit('reset'); return; }
        if (k.indexOf('lift:') === 0) {
          if (!api.allowed(k)) { api.nudge(k); return; }
          lift = k.slice(5); draw();
          api.emit('lifted:' + lift);
          api.record(api.t({ en: 'Lifted the ' + (lift === 'odd' ? 'odd' : 'even') + ' threads.', hi: (lift === 'odd' ? 'विषम' : 'सम') + ' धागे उठाए।' }));
          return;
        }
        if (k === 'pass') {
          if (!api.allowed('pass')) { api.nudge('pass'); return; }
          if (!lift) { api.nudge(api.t({ en: 'Lift a bar first, so the shuttle has a gap to pass through.', hi: 'पहले पट्टी उठाओ, ताकि ढरकी को जगह मिले।' })); return; }
          if (lift === lastLift) {
            api.emit('wrong-lift');
            api.nudge(api.t({ en: 'The same threads cannot lift twice in a row. Lift the other bar.', hi: 'वही धागे लगातार दो बार नहीं उठते। दूसरी पट्टी उठाओ।' }));
            return;
          }
          rows++; lastLift = lift; lift = null; side = 1 - side; draw();
          api.emit('passed:' + rows);
          api.record(api.t({ en: 'One weft thread beaten in.', hi: 'एक बाना धागा बुना।' }));
          if (rows === passes) { api.emit('woven'); api.celebrate(); }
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
