// NetCyberAI Labs: सांकेन की सड़क. The story of Vallari's day is a road with five stops on it; at every stop the
// child chooses which of two moments happens next, and the palanquin walks on only when the story really goes
// that way. The order is decided by the story, not by the look of the road.
// Config: { stops: [{ id, label: {en,hi}, art }] } in story order, 5 stops, art one of
//         invite | procession | monastery | water | return
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;

  // where the five milestones sit on the road, and how the road runs
  const MARK = [[26, 240], [104, 232], [176, 214], [252, 182], [330, 132]];
  const ART = ['invite', 'procession', 'monastery', 'water', 'return'];

  NCA_T.register({
    id: 'sankhe',
    meta: {
      colour: '#0F766E',
      tier: 'medium',
      name: { en: 'The road of the story', hi: 'कहानी की सड़क' },
      about: { en: 'Two moments wait at every stop. Pick the one that happens next and the palanquin walks on.',
               hi: 'हर पड़ाव पर दो पल इंतज़ार करते हैं। जो अगला होता है उसे चुनो, तभी पालकी आगे बढ़ेगी।' },
      subjects: 'hindi',
      config: '{ stops: [{ id, label: {en,hi}, art }] } in story order, 5 stops; art: invite | procession | monastery | water | return',
      targets: ['reset', 'pick:<id>'],
      events: ['reach:<id>', 'wrong-order', 'done', 'reset'],
      notes: 'At each stop two moments are offered; only the true next moment moves the palanquin. A wrong pick shakes and stays.',
    },
    css: `
.sk-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.sk-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.sk-card { cursor: pointer; }
.sk-card text { pointer-events: none; }
.sk-card.sk-shake { animation: sk-shake .32s ease-in-out 1; }
@keyframes sk-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
.sk-walk { transition: transform .5s ease-out; }
.sk-hint { animation: sk-glow 1.8s ease-in-out infinite; }
@keyframes sk-glow { 0% { opacity: .25; } 50% { opacity: .8; } 100% { opacity: .25; } }
@media (prefers-reduced-motion: reduce) {
  .sk-shake, .sk-hint { animation: none; }
  .sk-walk { transition: none; }
  .sk-hint { opacity: .5; }
}
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (!Array.isArray(c.stops) || c.stops.length !== 5) e.push('stops: exactly 5, in story order');
      (c.stops || []).forEach((s, i) => {
        if (!s.id) e.push('stop ' + (i + 1) + ': needs an id');
        if (ART.indexOf(s.art) < 0) e.push('stop ' + (i + 1) + ': art must be one of ' + ART.join(', '));
        if (!s.label || !s.label.en || !s.label.hi) e.push('stop ' + (i + 1) + ': label needs en and hi');
      });
      if (new Set((c.stops || []).map((s) => s.id)).size !== (c.stops || []).length) e.push('each stop once');
      return e;
    },

    keys(config) {
      const c = config || {};
      return {
        targets: ['reset', ...(c.stops || []).map((s) => 'pick:' + s.id)],
        events: [...(c.stops || []).map((s) => 'reach:' + s.id), 'wrong-order', 'done', 'reset'],
      };
    },

    demo: {
      stops: [
        { id: 'invite', label: { en: 'Chautan calls Vallari home', hi: 'चाऊतान वल्लरी को घर बुलाता है' }, art: 'invite' },
        { id: 'procession', label: { en: 'a shobhayatra on the road', hi: 'सड़क पर शोभायात्रा' }, art: 'procession' },
        { id: 'monastery', label: { en: 'statues placed in the new monastery', hi: 'नए मंदिर में मूर्तियाँ रखी जाती हैं' }, art: 'monastery' },
        { id: 'water', label: { en: 'buckets of water on everyone', hi: 'सब पर बालटी भर पानी' }, art: 'water' },
        { id: 'return', label: { en: 'monks carry them back to the vihar', hi: 'भिक्षु मूर्तियाँ विहार लौटाते हैं' }, art: 'return' },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const stops = Array.isArray(c.stops) ? c.stops : [];
      const calm = reducedMotion();
      const T = (o) => esc(api.t(o));
      let step = 0;
      let shakeId = null;
      let palAt = 0;
      let side = Math.random() < 0.5;   // which side the true moment sits on at this stop

      // a small drawn scene for each kind of stop, in its own 44 x 44 box at (x, y)
      function art(kind, x, y, s) {
        // absolute placement at (x, y), everything inside scaled by s
        const px = (n) => (x + n * s).toFixed(1);
        const py = (n) => (y + n * s).toFixed(1);
        const d = (n) => (n * s).toFixed(1);
        const parts = [];
        if (kind === 'invite') {
          parts.push('<path d="M' + px(0) + ' ' + py(26) + ' h' + d(40) + ' v-' + d(14) + ' h-' + d(40) + ' z" fill="#E8D3B0" stroke="#8A6A42" stroke-width="1.2"/>');
          parts.push('<path d="M' + px(-3) + ' ' + py(12) + ' l' + d(23) + ' -' + d(12) + ' l' + d(23) + ' ' + d(12) + ' z" fill="#B45309"/>');
          parts.push('<rect x="' + px(16) + '" y="' + py(16) + '" width="' + d(9) + '" height="' + d(10) + '" fill="#7A4A1E"/>');
          parts.push('<ellipse cx="' + px(33) + '" cy="' + py(22) + '" rx="' + d(6) + '" ry="' + d(2.6) + '" fill="#F2E2C4" stroke="#8A6A42" stroke-width="1"/>');
        } else if (kind === 'procession' || kind === 'return') {
          parts.push('<rect x="' + px(6) + '" y="' + py(14) + '" width="' + d(28) + '" height="' + d(14) + '" rx="' + d(3) + '" fill="#C79A4E" stroke="#7A5810" stroke-width="1.2"/>');
          parts.push('<path d="M' + px(2) + ' ' + py(14) + ' q' + d(18) + ' -' + d(12) + ' ' + d(36) + ' 0 z" fill="#8C3B2E"/>');
          parts.push('<path d="M' + px(4) + ' ' + py(28) + ' h' + d(32) + '" stroke="#5E3B12" stroke-width="1.6"/>');
          parts.push('<circle cx="' + px(12) + '" cy="' + py(6) + '" r="' + d(2.4) + '" fill="#F7E1B0"/>');
          if (kind === 'return') parts.push('<path d="M' + px(40) + ' ' + py(8) + ' l-' + d(8) + ' -' + d(4) + ' v' + d(8) + ' z" fill="#0F766E"/>');
        } else if (kind === 'monastery') {
          parts.push('<rect x="' + px(5) + '" y="' + py(16) + '" width="' + d(34) + '" height="' + d(14) + '" fill="#EADFC0" stroke="#8A6A42" stroke-width="1.2"/>');
          parts.push('<path d="M' + px(0) + ' ' + py(16) + ' l' + d(22) + ' -' + d(14) + ' l' + d(22) + ' ' + d(14) + ' z" fill="#B7C68B" stroke="#6B7A3E" stroke-width="1.1"/>');
          parts.push('<path d="M' + px(10) + ' ' + py(30) + ' v-' + d(9) + ' M' + px(22) + ' ' + py(30) + ' v-' + d(9) + ' M' + px(34) + ' ' + py(30) + ' v-' + d(9) + '" stroke="#9C7A3E" stroke-width="1.6"/>');
          parts.push('<circle cx="' + px(16) + '" cy="' + py(21) + '" r="' + d(2.2) + '" fill="#D9534F"/><circle cx="' + px(28) + '" cy="' + py(21) + '" r="' + d(2.2) + '" fill="#E9B949"/>');
        } else {
          parts.push('<path d="M' + px(8) + ' ' + py(16) + ' h' + d(28) + ' l-' + d(4) + ' ' + d(16) + ' h-' + d(20) + ' z" fill="#B98A4B" stroke="#6B4A22" stroke-width="1.2"/>');
          parts.push('<ellipse cx="' + px(22) + '" cy="' + py(18) + '" rx="' + d(12) + '" ry="' + d(3) + '" fill="#6FA8C7"/>');
          parts.push('<path d="M' + px(14) + ' ' + py(8) + ' q' + d(3) + ' ' + d(6) + ' 0 ' + d(8) + '" stroke="#3E8FB0" stroke-width="1.8" fill="none" stroke-linecap="round"/>');
          parts.push('<path d="M' + px(30) + ' ' + py(6) + ' q' + d(3) + ' ' + d(6) + ' 0 ' + d(8) + '" stroke="#3E8FB0" stroke-width="1.8" fill="none" stroke-linecap="round"/>');
        }
        return parts.join('');
      }

      function palanquin(x, y, t) {
        // a small carried palanquin with a statue inside, bobbing gently as it walks
        return `<g class="sk-walk" transform="translate(${x} ${y})">
          <path d="M-22 6 h44" stroke="#5E3B12" stroke-width="2.4" stroke-linecap="round"/>
          <rect x="-15" y="-16" width="30" height="20" rx="3" fill="#C79A4E" stroke="#7A5810" stroke-width="1.4"/>
          <path d="M-19 -16 q19 -14 38 0 z" fill="#8C3B2E" stroke="#6E2C22" stroke-width="1.2"/>
          <rect x="-6" y="-13" width="12" height="14" rx="2" fill="#F7E1B0" opacity=".9"/>
          <circle cx="0" cy="-6" r="3.4" fill="#D9A441"/>
          <circle cx="-19" cy="4" r="4" fill="#EAD9B6" stroke="#8A6A42" stroke-width="1.2"/>
          <circle cx="19" cy="4" r="4" fill="#EAD9B6" stroke="#8A6A42" stroke-width="1.2"/>
        </g>`;
      }

      // Each moment stands on the ground as a thing you can look at, not as a card: a small scene on the
      // grass with a wooden tag hung on it at an angle. The two are never the same size or the same shape.
      function moment(stop, x, y, w, h, hint) {
        const shake = shakeId === stop.id ? ' sk-shake' : '';
        const words = api.t(stop.label).split(' ');
        const lines = [];
        let line = '';
        words.forEach((wd) => {
          if ((line + ' ' + wd).trim().length > 17 && line) { lines.push(line.trim()); line = wd; } else { line = (line + ' ' + wd).trim(); }
        });
        if (line) lines.push(line);
        const tag = (lines.length > 1 ? lines.slice(0, 2) : lines).map((l, i) => '<text x="' + (x + w / 2) + '" y="' + (y + h + 20 + i * 14) + '" font-size="12" font-weight="800" text-anchor="middle" fill="#33230F">' + esc(l) + '</text>').join('');
        const tagH = lines.length > 1 ? 40 : 26;
        const rot = x < 180 ? -3 : 3;
        return '<g class="sk-card' + shake + '" data-key="pick:' + esc(stop.id) + '" role="button" tabindex="0" aria-label="' + esc(api.t(stop.label)) + '">'
          + '<ellipse cx="' + (x + w / 2) + '" cy="' + (y + h + 2) + '" rx="' + (w * 0.4) + '" ry="6" fill="#1B3A2B" opacity=".4"/>'
          + art(stop.art, x + (w - 40 * 2.3) / 2, y + 2, 2.3)
          + '<g transform="rotate(' + rot + ' ' + (x + w / 2) + ' ' + (y + h + 14) + ')">'
          + '<path d="M' + (x + w / 2 - 10) + ' ' + (y + h + 2) + ' l10 7 M' + (x + w / 2 + 10) + ' ' + (y + h + 2) + ' l-10 7" stroke="#7A5227" stroke-width="1.6" fill="none"/>'
          + '<rect x="' + (x + 6) + '" y="' + (y + h + 8) + '" width="' + (w - 12) + '" height="' + tagH + '" rx="5" fill="#E9CFA3" stroke="#6B4A22" stroke-width="2"/>'
          + tag
          + '</g>'
          + (hint ? '<rect class="sk-hint" x="' + (x - 2) + '" y="' + (y - 4) + '" width="' + (w + 4) + '" height="' + (h + 12) + '" rx="10" fill="none" stroke="#F59E0B" stroke-width="3"/>' : '')
          + '</g>';
      }

      function render() {
        const done = step >= stops.length;
        const at = MARK[Math.min(palAt, MARK.length - 1)];
        const nextStop = done ? null : stops[step];
        // the two moments offered at this stop: the true next one, and one from later in the story
        let a = null;
        let b = null;
        if (nextStop) {
          a = nextStop;
          b = stops[(step + 2) % stops.length] === nextStop ? stops[(step + 3) % stops.length] : stops[(step + 2) % stops.length];
        }
        const leftFirst = side;
        const left = leftFirst ? a : b;
        const right = leftFirst ? b : a;

        const marks = MARK.map((m, i) => {
          const on = i <= palAt;
          return `<g><circle cx="${m[0]}" cy="${m[1]}" r="7" fill="${on ? '#0F766E' : '#D8CDB6'}" stroke="#FFFDF9" stroke-width="1.6"/>
            <text x="${m[0]}" y="${m[1] + 4}" font-size="12" font-weight="800" text-anchor="middle" fill="${on ? '#FFFFFF' : '#8A7A5E'}">${i + 1}</text></g>`;
        }).join('');

        root.innerHTML = `<div class="sk-wrap"><svg class="sk-stage" viewBox="0 0 360 430" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="sk-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFE3F2"/><stop offset=".6" stop-color="#E6F2E4"/><stop offset="1" stop-color="#DCEBC8"/></linearGradient>
            <linearGradient id="sk-hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FA96B"/><stop offset="1" stop-color="#4F7B48"/></linearGradient>
            <linearGradient id="sk-board" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9CFA3"/><stop offset="1" stop-color="#D3B07A"/></linearGradient>
            <linearGradient id="sk-road" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E4D2AE"/><stop offset="1" stop-color="#CDB68C"/></linearGradient>
          </defs>
          <rect width="360" height="430" fill="#FFFDF9"/>
          <rect x="0" y="0" width="360" height="272" fill="url(#sk-sky)"/>
          <path d="M0 200 q60 -40 130 -18 q70 22 120 -6 q60 -32 110 -4 v100 H0 z" fill="url(#sk-hill)" opacity=".9"/>
          <path d="M0 232 q80 -26 150 0 q80 26 150 -12 q30 -8 60 0 v52 H0 z" fill="#3F6B3C" opacity=".55"/>
          <path d="M18 246 Q100 250 176 214 Q252 178 336 130" stroke="url(#sk-road)" stroke-width="20" fill="none" stroke-linecap="round"/>
          <path d="M18 246 Q100 250 176 214 Q252 178 336 130" stroke="#FFFDF9" stroke-width="2.2" fill="none" stroke-dasharray="7 9" opacity=".85"/>
          <g>${art('monastery', 300, 78, 1.15)}</g>
          ${palanquin(at[0], at[1] - 22, palAt)}
          ${marks}
          <g><rect x="286" y="6" width="66" height="22" rx="8" fill="#FFFDF9" stroke="#D9CDB4" stroke-width="1.3"/>
            <text x="319" y="21" font-size="12" font-weight="700" text-anchor="middle" fill="#7A4E00">${T({ en: 'start again', hi: 'फिर से' })}</text></g>
          <g class="sk-card" data-key="reset" role="button" tabindex="0" aria-label="${esc(api.t({ en: 'start again', hi: 'फिर से' }))}">
            <rect x="286" y="6" width="66" height="22" rx="8" fill="transparent"/>
          </g>
          <rect x="0" y="272" width="360" height="158" fill="#2F5D46"/>
          <path d="M0 272 q90 8 180 0 q90 -8 180 0 v6 H0 z" fill="#27503B"/>
          <text x="180" y="286" font-size="12" font-weight="700" text-anchor="middle" fill="#D8ECDF">${T(done ? { en: 'the road is complete', hi: 'सड़क पूरी हुई' } : { en: 'which moment comes next?', hi: 'अगला पल कौन-सा है?' })}</text>
          ${done ? `<g><rect x="10" y="292" width="340" height="124" rx="12" fill="url(#sk-board)" stroke="#6B4A22" stroke-width="2.4"/>
            <text x="180" y="332" font-size="15" font-weight="800" text-anchor="middle" fill="#33230F">${T({ en: 'Vallari saw the whole day', hi: 'वल्लरी ने पूरा दिन देखा' })}</text>
            <text x="180" y="356" font-size="12.5" text-anchor="middle" fill="#4A3418">${T({ en: 'home, the procession, the monastery,', hi: 'घर, शोभायात्रा, मंदिर,' })}</text>
            <text x="180" y="374" font-size="12.5" text-anchor="middle" fill="#4A3418">${T({ en: 'the water, and the return to the vihar.', hi: 'पानी, और विहार लौटना।' })}</text>
            <text x="180" y="398" font-size="12" font-weight="700" text-anchor="middle" fill="#0B5B54">${T({ en: 'and Sangken is the new year', hi: 'और सांकेन नया साल है' })}</text></g>`
            : (left ? moment(left, 16, 296, 148, 74, false) : '') + (right ? moment(right, 196, 302, 132, 66, false) : '')}
        </svg></div>`;

        if (!calm && !done) {
          // the palanquin walks to its new milestone instead of jumping there
          const walk = root.querySelector('.sk-walk');
          if (walk && walk.animate) walk.animate([{ opacity: .55 }, { opacity: 1 }], { duration: 420 });
        }
      }

      function pick(id) {
        const want = stops[step] && stops[step].id;
        if (!want) return;
        if (id === want) {
          step++;
          palAt = Math.min(step, MARK.length - 1);
          side = Math.random() < 0.5;
          shakeId = null;
          render();
          api.emit('reach:' + id);
          api.record(api.t({ en: 'Placed: ' + (stops[step - 1].label.en || id), hi: (stops[step - 1].label.hi || id) + ' रखा' }));
          if (step >= stops.length) { api.celebrate(); api.emit('done'); }
        } else {
          shakeId = id;
          render();
          const other = stops.find((s) => s.id === id) || {};
          api.toast(api.t({
            en: 'That moment comes later in the story. What happens just after what you already have?',
            hi: 'वह पल कहानी में बाद में आता है। अभी तक जो हुआ है, उसके ठीक बाद क्या होता है?',
          }));
          api.emit('wrong-order');
          void other;
        }
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reset') { step = 0; palAt = 0; shakeId = null; side = Math.random() < 0.5; render(); api.emit('reset'); return; }
        if (key.indexOf('pick:') === 0) pick(key.slice(5));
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
