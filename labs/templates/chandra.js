// NetCyberAI Labs: चाँद का चक्कर. The Moon is turned one night at a time and its lit shape changes in front of the
// child, because the shape is what the poem is about. The shadow disc slides across the Moon's face; nothing is a
// picture of a phase, the phase is made.
// Config: { phases: [{ name: {en,hi}, note?: {en,hi} }] (4–8), start?: 0..n-1 }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const W = 360, H = 430;
  const R = 54, CX = 180, CY = 126;

  NCA_T.register({
    id: 'chandra',
    meta: {
      colour: '#0B3A66',
      tier: 'medium',
      name: { en: "The Moon's nights", hi: 'चाँद की रातें' },
      about: { en: 'Turn the Moon night by night and watch its lit shape change: the phase is made, not pictured.',
               hi: 'रात-दर-रात चाँद को घुमाओ और उसका रोशनी वाला हिस्सा बदलते देखो: कला बनती है, दिखाई नहीं जाती।' },
      subjects: 'science, hindi',
      config: '{ phases: [{ name: {en,hi}, note?: {en,hi} }] (4-8), start?: 0..n-1 }',
      targets: ['turn', 'reset'],
      events: ['phase:<n>', 'done', 'reset'],
      notes: 'Each tap is one night later. The lit part is a two-arc path over a dark disc, so a half Moon is exactly half.',
    },
    css: `
.ch-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.ch-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.ch-key { cursor: pointer; }
.ch-key text { pointer-events: none; }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (!Array.isArray(c.phases) || c.phases.length < 4 || c.phases.length > 8) e.push('phases: 4 to 8 nights');
      (c.phases || []).forEach((p, i) => {
        if (!p.name || !p.name.en || !p.name.hi) e.push('phase ' + (i + 1) + ': name needs en and hi');
        if (p.note && (!p.note.en || !p.note.hi)) e.push('phase ' + (i + 1) + ': note needs both languages');
      });
      if (c.start != null && (!Number.isInteger(c.start) || c.start < 0 || c.start >= (c.phases || []).length)) e.push('start must be a phase index');
      return e;
    },

    keys(config) {
      const c = config || {};
      return { targets: ['turn', 'reset'], events: [...(c.phases || []).map((_, i) => 'phase:' + (i + 1)), 'done', 'reset'] };
    },

    demo: {
      phases: [
        { name: { en: 'no Moon', hi: 'चाँद दिखता नहीं' }, note: { en: 'The dark side faces us.', hi: 'अंधेरा हिस्सा हमारी तरफ़ है।' } },
        { name: { en: 'a thin curve', hi: 'पतली रेखा' } },
        { name: { en: 'half Moon', hi: 'आधा चाँद' } },
        { name: { en: 'full Moon', hi: 'पूरा चाँद' }, note: { en: 'The lit side faces us.', hi: 'रोशनी वाला हिस्सा हमारी तरफ़ है।' } },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const phases = Array.isArray(c.phases) ? c.phases : [];
      const n = Math.max(1, phases.length);
      let i = Number.isInteger(c.start) ? c.start : 0;
      const calm = reducedMotion();
      const T = (o) => esc(api.t(o));

      // A control is a real object standing on the stone ledge: a brass plate with a bevel, or a wooden card.
      function chip(key, x, y, w, h, label, mat, ink, fs) {
        const r = Math.round(h / 3.2);
        const face = mat === 'brass' ? 'url(#ch-brass)' : 'url(#ch-card)';
        const edge = mat === 'brass' ? '#7A5810' : '#4A3116';
        const grain = mat === 'brass'
          ? `<rect x="${x + 5}" y="${y + 3}" width="${w - 10}" height="${Math.max(4, h * 0.22)}" rx="${r / 2}" fill="#FFF3C9" opacity=".45"/>
             <path d="M${x + 10} ${y + h - 7} H${x + w - 10}" stroke="#8A6416" stroke-width="1.6" opacity=".5"/>`
          : `<path d="M${x + 8} ${y + h * 0.34} q${w * 0.28} -3 ${w * 0.5} 0 q${w * 0.2} 2 ${w * 0.36} -1" stroke="#8A5F2E" stroke-width="1.4" fill="none" opacity=".5"/>
             <path d="M${x + 10} ${y + h * 0.66} q${w * 0.3} 3 ${w * 0.58} -1" stroke="#8A5F2E" stroke-width="1.2" fill="none" opacity=".4"/>`;
        return `<g class="ch-key" data-key="${esc(key)}" role="button" tabindex="0">
          <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${face}" stroke="${edge}" stroke-width="2.2"/>
          ${grain}
          <text x="${x + w / 2}" y="${y + h / 2 + (fs || 14) / 3}" font-size="${fs || 14}" font-weight="800" text-anchor="middle" fill="${ink}">${label}</text>
        </g>`;
      }

      function render(animate) {
        const p = phases[i] || { name: { en: '', hi: '' } };
        const f = n === 1 ? 1 : (i >= n - 1 ? 1 : (i / (n - 1)) * ((n - 1) / (2 * Math.floor(n / 2))));
        const rx = (R * Math.abs(Math.cos(Math.PI * f))).toFixed(2);
        const lit = f >= 0.999
          ? `M${CX} ${CY - R} A${R} ${R} 0 0 1 ${CX} ${CY + R} A${R} ${R} 0 0 1 ${CX} ${CY - R} Z`
          : (f <= 0.001 ? ''
          : (f <= 0.5
            ? `M${CX} ${CY - R} A${R} ${R} 0 0 1 ${CX} ${CY + R} A${rx} ${R} 0 0 0 ${CX} ${CY - R} Z`
            : `M${CX} ${CY - R} A${R} ${R} 0 0 1 ${CX} ${CY + R} A${rx} ${R} 0 0 1 ${CX} ${CY - R} Z`));
        root.innerHTML = `
          <div class="ch-wrap">
            <svg class="ch-stage" viewBox="0 0 360 430" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(api.t({ en: 'The real Moon in a night sky, its lit part changing night by night', hi: 'रात के आसमान में असली चाँद, रात-दर-रात उसका रोशनी वाला हिस्सा बदलता हुआ' }))}">
              <defs>
                <linearGradient id="ch-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0A1830"/><stop offset=".6" stop-color="#123055"/><stop offset="1" stop-color="#1E4A72"/></linearGradient>
                <radialGradient id="ch-glow" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="#FFF6CC" stop-opacity=".35"/><stop offset="1" stop-color="#FFF6CC" stop-opacity="0"/></radialGradient>
                <radialGradient id="ch-face" cx=".38" cy=".34" r=".8"><stop offset="0" stop-color="#FFFDF0"/><stop offset=".65" stop-color="#F4E9C4"/><stop offset="1" stop-color="#D8C79A"/></radialGradient>
                <linearGradient id="ch-stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A3B52"/><stop offset="1" stop-color="#16233A"/></linearGradient>
                <linearGradient id="ch-card" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D9B57C"/><stop offset=".5" stop-color="#BE9557"/><stop offset="1" stop-color="#9C743C"/></linearGradient>
                <linearGradient id="ch-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBE7A8"/><stop offset=".45" stop-color="#D8AC3E"/><stop offset="1" stop-color="#A87C1C"/></linearGradient>
                <clipPath id="ch-clip"><path d="${lit}"/></clipPath>
              </defs>
              <rect width="360" height="430" fill="url(#ch-sky)"/>
              <g fill="#FFF6CC">
                <circle cx="46" cy="104" r="2" opacity=".8"/><circle cx="96" cy="142" r="1.6" opacity=".6"/>
                <circle cx="310" cy="106" r="2.2" opacity=".8"/><circle cx="270" cy="150" r="1.5" opacity=".55"/>
                <circle cx="140" cy="92" r="1.4" opacity=".5"/><circle cx="330" cy="170" r="1.7" opacity=".5"/>
                <circle cx="70" cy="176" r="1.5" opacity=".45"/><circle cx="300" cy="196" r="1.4" opacity=".4"/>
                <circle cx="24" cy="150" r="1.3" opacity=".4"/><circle cx="240" cy="92" r="1.3" opacity=".45"/>
              </g>
              <circle cx="${CX}" cy="${CY}" r="${R + 24}" fill="url(#ch-glow)"/>
              <circle cx="${CX}" cy="${CY}" r="${R}" fill="#0B1B33"/>
              <path class="ch-shadow" d="${lit}" fill="url(#ch-face)"/>
              <g clip-path="url(#ch-clip)">
                <g fill="#B9A87C" opacity=".33">
                  <circle cx="${CX - 19}" cy="${CY - 15}" r="11"/><circle cx="${CX + 14}" cy="${CY - 22}" r="7"/>
                  <circle cx="${CX + 7}" cy="${CY + 12}" r="14"/><circle cx="${CX - 26}" cy="${CY + 21}" r="8"/>
                  <circle cx="${CX + 29}" cy="${CY + 2}" r="6"/><circle cx="${CX - 3}" cy="${CY - 5}" r="4"/>
                </g>
              </g>
              <circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="#FFF6CC" stroke-width="1.2" opacity=".45"/>
              <rect x="10" y="8" width="${34 + Math.round(api.t({ en: 'night ' + (i + 1) + ' of ' + n, hi: 'रात ' + (i + 1) + ' / ' + n }).length * 6.6)}" height="22" rx="8" fill="#FFF6CC" opacity=".92"/>
              <text x="19" y="24" font-size="12" font-weight="700" fill="#0A1830">${T({ en: 'night ' + (i + 1) + ' of ' + n, hi: 'रात ' + (i + 1) + ' / ' + n })}</text>
              <rect x="12" y="196" width="336" height="94" rx="10" fill="#F7F1DE" stroke="#C9B98F" stroke-width="1.4"/>
              <rect x="12" y="196" width="336" height="5" rx="2.5" fill="#E3D6AE"/>
              <text x="180" y="222" font-size="16" font-weight="800" text-anchor="middle" fill="#1C1B1A">${T(p.name)}</text>
              <text x="180" y="244" font-size="12" text-anchor="middle" fill="#4A4642">${T(p.note || { en: 'the lit part grows, then shrinks', hi: 'रोशनी वाला हिस्सा बढ़ता है, फिर घटता है' })}</text>
              <text x="180" y="266" font-size="12" text-anchor="middle" fill="#6D28D9">${T({ en: 'the Moon does not change; we see less or more of its lit side', hi: 'चाँद बदलता नहीं; रोशनी वाला हिस्सा कम-ज़्यादा दिखता है।' })}</text>
              <path d="M0 352 q46 -16 96 -4 q42 10 78 2 q46 -10 96 4 q42 12 90 0 v76 H0 z" fill="url(#ch-stone)"/>
              ${chip('turn', 16, 298, 200, 42, T({ en: 'Next night', hi: 'अगली रात' }) + ' →', 'brass', '#3B2A14', 15)}
              ${chip('reset', 228, 298, 116, 42, '↺ ' + T({ en: 'again', hi: 'फिर से' }), 'wood', '#F7E9D2', 14)}
              <text x="180" y="404" font-size="12" text-anchor="middle" fill="#9FB6D0">${T({ en: 'each tap is one night later', hi: 'हर दबाव एक रात आगे' })}</text>
              </svg>
          </div>`;
        if (animate && !calm) {
          const el = root.querySelector('.ch-shadow');
          if (el && el.animate) el.animate([{ transform: 'translateX(28px)', opacity: .6 }, { transform: 'translateX(0)', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.3,1,.4,1)' });
        }
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reset') { i = 0; render(false); api.emit('reset'); return; }
        if (i >= n - 1) { api.toast(api.t({ en: 'That is the last night of the round.', hi: 'यह चक्कर की आख़िरी रात है।' })); return; }
        i++;
        render(true);
        api.emit('phase:' + (i + 1));
        api.record(api.t({ en: 'Night ' + (i + 1) + ': ' + phases[i].name.en, hi: 'रात ' + (i + 1) + ': ' + phases[i].name.hi }));
        if (i === n - 1) { api.celebrate(); api.emit('done'); }
      });

      render(false);
      return { destroy() {} };
    },
  });
})();
