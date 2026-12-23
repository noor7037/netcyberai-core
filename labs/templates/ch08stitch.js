// NetCyberAI Labs: a cloth stretched in an embroidery hoop, a threaded needle, a row of four needle points along a
// chalk line, a plain patch of cloth below, and a leaf on the table. Sew the running stitch point by point (up, down,
// up, down, in order), then take the leaf and press it on the patch to leave a leaf print.
// Config: { stitches: 4 }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const X = [104, 134, 164, 194], LINE_Y = 168;

  NCA_T.register({
    id: 'ch08stitch',
    meta: {
      colour: '#B42318',
      tier: 'easy',
      name: { en: 'Needle and leaf', hi: 'सुई और पत्ती' },
      about: { en: 'Sew a running stitch along a chalk line, then press a leaf on the cloth to print it.',
               hi: 'चॉक की लाइन पर रनिंग स्टिच सीओ, फिर कपड़े पर पत्ती दबाकर उसका प्रिंट बनाओ।' },
      subjects: 'evs 4-6 (clothes, crafts), art 4-6 (printing, stitching)',
      config: '{ stitches: 4 }',
      targets: ['stitch:1', 'stitch:2', 'stitch:3', 'stitch:4', 'leaf', 'patch', 'reset'],
      events: ['stitched:1', 'stitched:2', 'stitched:3', 'stitched:4', 'leaf-taken', 'printed', 'wrong-order', 'reset'],
      notes: 'A running stitch goes in and out along the line, so the four points must be sewn in order; a tap out of order is refused. The leaf print appears on the patch as a leaf shape, not as a smudge.',
    },
    css: `
.st-hit { cursor: pointer; }
.st-hit:focus-visible .st-ring { stroke: #02CFF9; stroke-width: 3.4; }
@keyframes stSway { 0%,100% { transform: rotate(-3deg) } 50% { transform: rotate(3deg) } }
.st-sway { animation: stSway 2.6s ease-in-out infinite; transform-origin: 0 0; }
@media (prefers-reduced-motion: reduce) { .st-sway { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.stitches !== undefined && c.stitches !== 4) e.push('stitches must be 4: there are four points on the line');
      return e;
    },

    keys() {
      return { targets: ['stitch:1', 'stitch:2', 'stitch:3', 'stitch:4', 'leaf', 'patch', 'reset'],
        events: ['stitched:1', 'stitched:2', 'stitched:3', 'stitched:4', 'leaf-taken', 'printed', 'wrong-order', 'reset'] };
    },

    demo: { stitches: 4 },

    mount(root, config, api) {
      let sewn = 0, leafTaken = false, printed = false;

      function leafArt(x, y, scale, rot, fill) {
        return '<g transform="translate(' + x + ',' + y + ') rotate(' + rot + ') scale(' + scale + ')">' +
          '<path d="M0 0 q16 -14 34 -4 q-4 18 -34 4 z" fill="' + fill + '" stroke="#2F5C1E" stroke-width="1.6"/>' +
          '<path d="M2 1 q14 -6 30 -4" fill="none" stroke="#2F5C1E" stroke-width="1.2"/>' +
          '<path d="M8 -2 l3 4 M14 -4 l3 4 M20 -5 l3 4" stroke="#2F5C1E" stroke-width="1"/>' +
          '</g>';
      }
      function scene() {
        let s = '<defs>' + '<linearGradient id="stTable" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBF3E6"/><stop offset="1" stop-color="#EFE2CB"/></linearGradient>' + '</defs>';
        s += '<rect width="' + W + '" height="' + H + '" fill="url(#stTable)"/>';
        s += '<text x="14" y="24" font-size="11" font-weight="800" fill="#7A2A1E">' + esc(api.t({ en: 'needle, thread and a leaf', hi: 'सुई, धागा और पत्ती' })) + '</text>';
        // the hoop
        s += '<circle cx="150" cy="170" r="104" fill="#F6EFE0" stroke="#C9A06A" stroke-width="7"/>';
        s += '<circle cx="150" cy="170" r="104" fill="none" stroke="#8A6B3A" stroke-width="1.6"/>';
        s += '<circle cx="150" cy="170" r="96" fill="#FFFDF9" stroke="#E0D6C2" stroke-width="1.4"/>';
        s += '<path d="M96 ' + LINE_Y + ' H204" stroke="#C9B48C" stroke-width="1.2" stroke-dasharray="4 4"/>';
        // the plain patch for the print
        s += '<g class="st-hit" data-key="patch" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'the plain patch of cloth', hi: 'कपड़े का खाली टुकड़ा' })) + '">';
        s += '<rect class="st-ring" x="100" y="212" width="100" height="58" rx="4" fill="#F4F0E4" stroke="#D8CDB4" stroke-width="1.6" stroke-dasharray="5 4"/>';
        if (printed) s += leafArt(118, 250, 1.5, -8, '#7FA05A');
        s += '</g>';
        // the stitches already sewn
        for (let i = 0; i < sewn; i++) {
          s += '<path d="M' + (X[i] - 9) + ' ' + (LINE_Y - 5) + ' L' + (X[i] + 9) + ' ' + (LINE_Y + 5) + '" stroke="#B42318" stroke-width="3.4" stroke-linecap="round"/>';
        }
        // the four needle points, each tappable
        for (let i = 0; i < 4; i++) {
          const on = i === sewn;
          s += '<g class="st-hit" data-key="stitch:' + (i + 1) + '" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'needle point ' + (i + 1), hi: 'सुई की जगह ' + (i + 1) })) + '">';
          s += '<circle class="st-ring" cx="' + X[i] + '" cy="' + LINE_Y + '" r="13" fill="transparent"/>';
          if (i >= sewn) s += '<circle cx="' + X[i] + '" cy="' + LINE_Y + '" r="' + (on ? 4.6 : 3.2) + '" fill="' + (on ? '#B42318' : '#C9B48C') + '"/>';
          s += '</g>';
        }
        // the needle and its thread
        const nx = sewn > 0 ? X[sewn - 1] + 12 : 236;
        const ny = sewn > 0 ? LINE_Y - 30 : 118;
        s += '<g transform="translate(' + nx + ',' + ny + ')"><g class="' + (leafTaken || printed ? '' : 'st-sway') + '">';
        s += '<g transform="rotate(-32)">';
        s += '<path d="M0 0 L0 -54" stroke="#8A97A4" stroke-width="3.6" stroke-linecap="round"/>';
        s += '<circle cx="0" cy="-4" r="2.2" fill="#5C6672"/>';
        s += '<path d="M0 -8 q26 16 6 40 q-16 18 4 36" fill="none" stroke="#B42318" stroke-width="1.8"/>';
        s += '</g></g></g>';
        // the leaf on the table
        if (!leafTaken) {
          s += '<g class="st-hit" data-key="leaf" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'the leaf', hi: 'पत्ती' })) + '">';
          s += '<circle class="st-ring" cx="292" cy="300" r="26" fill="transparent"/>';
          s += leafArt(274, 300, 1.1, -14, '#7FA05A');
          s += '</g>';
        } else {
          s += '<text x="292" y="306" text-anchor="middle" font-size="10" font-weight="800" fill="#7A2A1E">' + esc(api.t({ en: 'leaf in hand', hi: 'पत्ती हाथ में' })) + '</text>';
        }
        s += '<g class="st-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="st-ring" x="288" y="4" width="70" height="22" rx="5" fill="#DCA968" stroke="#6E3F16" stroke-width="1.8"/>';
        s += '<text x="323" y="19" text-anchor="middle" font-size="10" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        s += '<rect x="14" y="336" width="342" height="40" rx="6" fill="#FFFDF9" stroke="#C9A06A" stroke-width="1.6"/>';
        s += '<text x="24" y="352" font-size="10" font-weight="800" fill="#7A2A1E">' + esc(api.t({ en: 'stitches: ' + sewn + ' of 4', hi: 'टाँके: 4 में से ' + sewn })) + '</text>';
        s += '<text x="24" y="368" font-size="9.5" fill="#5A4A2E">' + esc(api.t({ en: 'Sew the points in order, then press the leaf.', hi: 'जगहों को क्रम से सीओ, फिर पत्ती दबाओ।' })) + '</text>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A cloth in an embroidery hoop with a chalk line and four needle points, a threaded needle, a plain patch below and a green leaf on the table',
            hi: 'कढ़ाई के घेरे में कपड़ा, चॉक की लाइन और सुई की चार जगहें, धागे वाली सुई, नीचे खाली टुकड़ा और मेज़ पर हरी पत्ती' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { sewn = 0; leafTaken = false; printed = false; draw(); api.emit('reset'); return; }
        if (k.indexOf('stitch:') === 0) {
          const n = Number(k.slice(7));
          if (!api.allowed(k)) { api.nudge(k); return; }
          if (n !== sewn + 1) {
            api.emit('wrong-order');
            api.nudge(api.t({ en: 'A running stitch goes in and out along the line. Sew the next point in order.', hi: 'रनिंग स्टिच लाइन पर आगे-पीछे चलती है। अगली जगह क्रम से सीओ।' }));
            return;
          }
          sewn = n; draw();
          api.emit('stitched:' + n);
          api.record(api.t({ en: 'Stitch ' + n + ' sewn.', hi: 'टाँका ' + n + ' सिल गया।' }));
          return;
        }
        if (k === 'leaf') {
          if (!api.allowed('leaf')) { api.nudge('leaf'); return; }
          leafTaken = true; draw();
          api.emit('leaf-taken');
          api.record(api.t({ en: 'The leaf is in your hand.', hi: 'पत्ती हाथ में है।' }));
          return;
        }
        if (k === 'patch') {
          if (!api.allowed('patch')) { api.nudge('patch'); return; }
          if (!leafTaken) { api.nudge(api.t({ en: 'Take the leaf first.', hi: 'पहले पत्ती उठाओ।' })); return; }
          if (printed) { api.record(api.t({ en: 'The print is already on the patch.', hi: 'प्रिंट टुकड़े पर है।' })); return; }
          printed = true; draw();
          api.emit('printed');
          api.record(api.t({ en: 'Pressed flat, the leaf leaves its shape on the cloth.', hi: 'दबाने से पत्ती की आकृति कपड़े पर छप जाती है।' }));
          api.celebrate();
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
