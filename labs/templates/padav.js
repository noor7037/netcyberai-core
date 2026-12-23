// NetCyberAI Labs: पड़ाव. Five stones lie along the road, each a different rock with one thing that happened carved
// on its face. The child taps them in the order the story reached them, and each stone it takes is chalked with its
// number. The choices are rocks in a scene, not cards in a list.
// Config: { beats: [{ id, art, label: {en,hi} }] }   art: village | city | sale | pail | home   3 to 5 beats, in story order
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const ARTS = ['village', 'city', 'sale', 'pail', 'home'];
  // x, y, width, height, tilt: five rocks of different sizes, lying along the road
  const SLOTS = [[4, 48, 174, 118, -3], [190, 44, 142, 130, 2.5], [6, 176, 168, 104, -2], [186, 178, 152, 108, 3], [92, 292, 178, 104, -2.5]];
  const ORDER = [3, 0, 4, 1, 2];   // where each stone lies, so the layout never gives the order away

  function rockPath(cx, cy, w, h, seed, chipped) {
    const n = 11, pts = [];
    let s = seed;
    const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const j = 0.9 + rnd() * 0.14;
      pts.push([cx + Math.cos(a) * (w / 2) * j, cy + Math.sin(a) * (h / 2) * j]);
    }
    let d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    if (chipped) {
      for (let i = 1; i < n; i++) d += ' L' + pts[i][0].toFixed(1) + ' ' + pts[i][1].toFixed(1);
    } else {
      for (let i = 1; i <= n; i++) {
        const p0 = pts[i % n], p1 = pts[(i + 1) % n];
        d += ' Q' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + ' ' + ((p0[0] + p1[0]) / 2).toFixed(1) + ' ' + ((p0[1] + p1[1]) / 2).toFixed(1);
      }
    }
    return d + ' Z';
  }

  NCA_T.register({
    id: 'padav',
    meta: {
      colour: '#B45309',
      tier: 'easy',
      name: { en: 'Stones on the road', hi: 'रास्ते के पत्थर' },
      about: { en: 'Tap the stones in the order the story reached them.', hi: 'पत्थरों को उसी क्रम में छुओ जिस क्रम में कहानी वहाँ पहुँची।' },
      subjects: 'hindi',
      config: '{ beats: [{ id, art, label: {en,hi} }] }  art: village | city | sale | pail | home; 3 to 5 beats, in story order',
      targets: ['reset', 'stone:0', 'stone:1', 'stone:2', 'stone:3', 'stone:4'],
      events: ['step:right', 'step:wrong', 'done', 'reset'],
      notes: 'Tap the stones in story order. A wrong stone shakes; a right one gets its number chalked on it.',
    },
    css: `
.pd-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.pd-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.pd-stone { cursor: pointer; }
.pd-stone text { pointer-events: none; }
.pd-stone.pd-shake { animation: pd-shake .34s ease-in-out 1; }
@keyframes pd-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
@media (prefers-reduced-motion: reduce) { .pd-stone.pd-shake { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const b = c.beats;
      if (!Array.isArray(b) || b.length < 3 || b.length > 5) e.push('beats: 3 to 5');
      (b || []).forEach((x, i) => {
        if (!x.id) e.push('beat ' + (i + 1) + ': needs an id');
        if (ARTS.indexOf(x.art) < 0) e.push('beat ' + (i + 1) + ': art must be one of ' + ARTS.join(', '));
        if (!x.label || !x.label.en || !x.label.hi) e.push('beat ' + (i + 1) + ': label needs en and hi');
      });
      return e;
    },

    keys() {
      const t = ['reset'];
      for (let i = 0; i < 5; i++) t.push('stone:' + i);
      return { targets: t, events: ['step:right', 'step:wrong', 'done', 'reset'] };
    },

    demo: {
      beats: [
        { id: 'b1', art: 'village', label: { en: 'the cow at home', hi: 'गाँव में सुंदरिया' } },
        { id: 'b2', art: 'city', label: { en: 'work in the city', hi: 'शहर में चौकीदारी' } },
        { id: 'b3', art: 'sale', label: { en: 'the master takes her', hi: 'सेठ ने गाय ली' } },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const beats = Array.isArray(c.beats) ? c.beats : [];
      const calm = reducedMotion();
      const T = (o) => esc(api.t(o));
      let at = 0;
      let shake = null;

      // a small cow: body, head, muzzle, horns, four legs
      function cow(x, y, s, tone) {
        const p = (n) => (x + n * s).toFixed(1), q = (n) => (y + n * s).toFixed(1), d = (n) => Math.abs(n * s).toFixed(1);
        return '<g>'
          + '<ellipse cx="' + p(0) + '" cy="' + q(0) + '" rx="' + d(15) + '" ry="' + d(9) + '" fill="' + tone + '" stroke="#8C7A5B" stroke-width="1"/>'
          + '<path d="M' + p(-14) + ' ' + q(-2) + ' q-' + d(6) + ' ' + d(6) + ' -' + d(3) + ' ' + d(13) + '" stroke="#8C7A5B" stroke-width="' + d(1.6) + '" fill="none"/>'
          + '<path d="M' + p(12) + ' ' + q(-5) + ' q' + d(6) + ' -' + d(3) + ' ' + d(9) + ' -' + d(6) + '" stroke="#8C7A5B" stroke-width="' + d(5) + '" fill="none"/>'
          + '<ellipse cx="' + p(22) + '" cy="' + q(-13) + '" rx="' + d(8) + '" ry="' + d(6) + '" fill="' + tone + '" stroke="#8C7A5B" stroke-width="1"/>'
          + '<ellipse cx="' + p(28) + '" cy="' + q(-11) + '" rx="' + d(4) + '" ry="' + d(3.4) + '" fill="#E7D3C4" stroke="#8C7A5B" stroke-width=".8"/>'
          + '<circle cx="' + p(25) + '" cy="' + q(-15) + '" r="1.4" fill="#1C1B1A"/>'
          + '<path d="M' + p(19) + ' ' + q(-18) + ' q-' + d(2) + ' -' + d(4) + ' -' + d(5) + ' -' + d(3) + '" stroke="#6B4A2A" stroke-width="' + d(1.6) + '" fill="none"/>'
          + '<path d="M' + p(24) + ' ' + q(-18) + ' q' + d(1) + ' -' + d(4) + ' ' + d(4) + ' -' + d(4) + '" stroke="#6B4A2A" stroke-width="' + d(1.6) + '" fill="none"/>'
          + '<g stroke="#8C7A5B" stroke-width="' + d(2) + '" stroke-linecap="round">'
          + '<path d="M' + p(-10) + ' ' + q(7) + ' v' + d(10) + '"/><path d="M' + p(-3) + ' ' + q(7) + ' v' + d(10) + '"/>'
          + '<path d="M' + p(5) + ' ' + q(7) + ' v' + d(10) + '"/><path d="M' + p(11) + ' ' + q(7) + ' v' + d(10) + '"/></g>'
          + '</g>';
      }

      // the scene carved on a stone, drawn to fill it: (cx, cy) centre, s scale, 120 x 62 box
      function art(kind, cx, cy, s) {
        const p = (n) => (cx + n * s).toFixed(1), q = (n) => (cy + n * s).toFixed(1), d = (n) => Math.abs(n * s).toFixed(1);
        if (kind === 'village') {
          return '<path d="M' + p(-44) + ' ' + q(20) + ' l24 -20 l24 20 z" fill="#9A3412"/>'
            + '<rect x="' + p(-40) + '" y="' + q(20) + '" width="' + d(40) + '" height="' + d(22) + '" fill="#FDBA74" stroke="#C2410C" stroke-width="1"/>'
            + '<rect x="' + p(-26) + '" y="' + q(28) + '" width="' + d(12) + '" height="' + d(14) + '" fill="#7C2D12"/>'
            + cow(cx + 30 * s, cy + 6 * s, s * 0.62, '#F5F0E6');
        }
        if (kind === 'city') {
          return '<rect x="' + p(-46) + '" y="' + q(-16) + '" width="' + d(52) + '" height="' + d(58) + '" fill="#E7E1D6" stroke="#8C7A5B" stroke-width="1.2"/>'
            + '<path d="M' + p(-38) + ' ' + q(42) + ' v-' + d(28) + ' q' + d(18) + ' -' + d(14) + ' ' + d(36) + ' 0 v' + d(28) + ' z" fill="#3E3222"/>'
            + '<rect x="' + p(-48) + '" y="' + q(-20) + '" width="' + d(64) + '" height="' + d(10) + '" fill="#B45309"/>'
            + '<circle cx="' + p(28) + '" cy="' + q(-14) + '" r="' + d(7) + '" fill="#FCD34D"/>'
            + '<path d="M' + p(20) + ' ' + q(42) + ' q0 -' + d(34) + ' ' + d(8) + ' -' + d(34) + ' q' + d(8) + ' 0 ' + d(8) + ' ' + d(34) + ' z" fill="#0F766E"/>'
            + '<path d="M' + p(36) + ' ' + q(6) + ' l' + d(14) + ' -' + d(22) + '" stroke="#6B4A2A" stroke-width="' + d(2.4) + '"/>';
        }
        if (kind === 'sale') {
          return cow(cx - 6 * s, cy + 8 * s, s * 0.7, '#F5F0E6')
            + '<circle cx="' + p(30) + '" cy="' + q(-24) + '" r="' + d(7) + '" fill="#E8C87A" stroke="#A16207" stroke-width="1"/>'
            + '<circle cx="' + p(44) + '" cy="' + q(-14) + '" r="' + d(7) + '" fill="#D9A441" stroke="#A16207" stroke-width="1"/>'
            + '<circle cx="' + p(34) + '" cy="' + q(-4) + '" r="' + d(6) + '" fill="#E8C87A" stroke="#A16207" stroke-width="1"/>';
        }
        if (kind === 'pail') {
          return '<path d="M' + p(-18) + ' ' + q(-10) + ' h' + d(36) + ' l-' + d(5) + ' ' + d(34) + ' h-' + d(26) + ' z" fill="#CBD5E1" stroke="#64748B" stroke-width="1.4"/>'
            + '<path d="M' + p(-14) + ' ' + q(8) + ' h' + d(28) + ' l-' + d(3) + ' ' + d(14) + ' h-' + d(22) + ' z" fill="#FFFDF9" stroke="#CBD5E1" stroke-width="1"/>'
            + '<ellipse cx="' + p(0) + '" cy="' + q(-10) + '" rx="' + d(18) + '" ry="' + d(4.4) + '" fill="#E2E8F0" stroke="#64748B" stroke-width="1.2"/>'
            + '<path d="M' + p(-16) + ' ' + q(4) + ' q-' + d(12) + ' ' + d(10) + ' -' + d(20) + ' ' + d(6) + '" stroke="#94A3B8" stroke-width="' + d(1.6) + '" fill="none"/>'
            + '<path d="M' + p(26) + ' ' + q(-18) + ' q' + d(4) + ' ' + d(6) + ' 0 ' + d(9) + ' q-' + d(4) + ' -' + d(3) + ' 0 -' + d(9) + ' z" fill="#BFDBFE" stroke="#60A5FA" stroke-width="1"/>';
        }
        return '<rect x="' + p(-56) + '" y="' + q(24) + '" width="' + d(112) + '" height="' + d(12) + '" fill="#E4D2AE"/>'
          + '<path d="M' + p(-56) + ' ' + q(30) + ' h' + d(112) + '" stroke="#C9A96A" stroke-width="1" stroke-dasharray="' + d(8) + ' ' + d(6) + '"/>'
          + cow(cx - 4 * s, cy + 10 * s, s * 0.7, '#F5F0E6')
          + '<circle cx="' + p(42) + '" cy="' + q(-16) + '" r="' + d(11) + '" fill="#FDE68A" stroke="#EAB308" stroke-width="1.2"/>';
      }

      function render() {
        const done = beats.length > 0 && at >= beats.length;
        let stones = '';
        beats.forEach((b, i) => {
          const slot = SLOTS[ORDER[i] % SLOTS.length];
          const w = slot[2], h = slot[3];
          const cx = slot[0] + w / 2, cy = slot[1] + h / 2;
          const n = beats.indexOf(b);
          const placed = n < at;
          const on = shake === n;
          const s = Math.min(w / 150, h / 100);
          stones += '<g class="pd-stone' + (on ? ' pd-shake' : '') + '" data-key="stone:' + n + '" role="button" tabindex="0" aria-label="' + esc(api.t(b.label)) + '">'
            + '<g transform="rotate(' + slot[4] + ' ' + cx + ' ' + cy + ')">'
            + '<path d="' + rockPath(cx, cy + 4, w, h, 7 + i * 13, i % 2 === 1) + '" fill="#B9A98C" opacity=".55"/>'
            + '<path d="' + rockPath(cx, cy, w, h, 7 + i * 13, i % 2 === 1) + '" fill="#E7E1D6" stroke="' + (placed ? '#0F766E' : '#8C7A5B') + '" stroke-width="' + (placed ? 3 : 1.8) + '"/>'
            + art(b.art, cx, cy - 11 * s, s)
            + '<path d="M' + (cx - w / 2 + 18).toFixed(1) + ' ' + (cy + h / 2 - 30).toFixed(1) + ' h' + (w - 36).toFixed(1) + '" stroke="#8C7A5B" stroke-width="1" opacity=".7"/>'
            + '<text x="' + cx.toFixed(1) + '" y="' + (cy + h / 2 - 9).toFixed(1) + '" font-size="11.5" font-weight="800" text-anchor="middle" fill="#3E3222">' + T(b.label) + '</text>'
            + (placed ? '<circle cx="' + (cx - w / 2 + 22).toFixed(1) + '" cy="' + (cy - h / 2 + 22).toFixed(1) + '" r="12" fill="#0F766E"/>'
              + '<text x="' + (cx - w / 2 + 22).toFixed(1) + '" y="' + (cy - h / 2 + 27).toFixed(1) + '" font-size="14" font-weight="800" text-anchor="middle" fill="#FFFDF9">' + (n + 1) + '</text>' : '')
            + '</g></g>';
        });

        root.innerHTML = '<div class="pd-wrap"><svg class="pd-stage" viewBox="0 0 360 430" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">'
          + '<rect width="360" height="430" fill="#FFFDF9"/>'
          + '<rect x="0" y="0" width="360" height="30" fill="#FEF3C7"/>'
          + '<text x="12" y="20" font-size="12" font-weight="700" fill="#854D0E">'
          + T(done ? { en: 'the whole story, in order', hi: 'पूरी कहानी, क्रम से' }
                  : { en: 'tap the stones in the order it happened', hi: 'जो पहले हुआ, वह पत्थर पहले छुओ' })
          + '</text>'
          + '<g class="pd-stone" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से' })) + '">'
          + '<rect x="288" y="4" width="66" height="22" rx="7" fill="#FFFDF9" stroke="#D9CDB4" stroke-width="1.2"/>'
          + '<text x="321" y="19" font-size="12" font-weight="700" text-anchor="middle" fill="#7A4E00">' + T({ en: 'again', hi: 'फिर से' }) + '</text></g>'
          + '<path d="M0 34 q90 16 180 0 q90 -16 180 0 v22 q-90 16 -180 0 q-90 -16 -180 0 z" fill="#EFE3C8"/>'
          + stones
          + '<text x="180" y="410" font-size="12" font-weight="700" text-anchor="middle" fill="#6B6560">'
          + T({ en: at + ' of ' + beats.length + ' placed', hi: beats.length + ' में से ' + at + ' रखे' })
          + '</text>'
          + '</svg></div>';
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reset') { at = 0; shake = null; render(); api.emit('reset'); return; }
        if (key.indexOf('stone:') !== 0) return;
        const n = parseInt(key.slice(6), 10);
        if (n === at) {
          at += 1;
          shake = null;
          render();
          api.emit('step:right');
          api.record(api.t({ en: 'Placed stone ' + at, hi: 'पत्थर ' + at + ' रखा' }));
          if (at >= beats.length) { api.celebrate(); api.emit('done'); }
        } else if (n < at) {
          api.toast(api.t({ en: 'That one is already placed.', hi: 'वह पहले ही रखा जा चुका है।' }));
        } else {
          shake = n;
          render();
          api.toast(api.t({ en: 'Not yet. What happened before this?', hi: 'अभी नहीं। इससे पहले क्या हुआ था?' }));
          api.emit('step:wrong');
        }
      });
      root.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const b = e.target.closest && e.target.closest('[data-key]');
        if (!b) return;
        e.preventDefault();
        b.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });

      render();
      return { destroy() {} };
    },
  });
})();
