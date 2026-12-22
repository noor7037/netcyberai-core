// NetCyberAI Labs: सुबह के संकेत. The poem wakes the world one sign at a time; the child taps the signs in the poem's
// own order and the sky itself comes up with each one, so the order is felt as the morning arriving, not as a list.
// Config: { signs: [{ id, name: {en,hi}, mark: {en,hi} }] (5-6, in the poem's order) }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;

  // where each sign lives in the courtyard, and how it is drawn
  const SPOT = { lotus: [188, 294], bee: [158, 266], birds: [84, 78], breeze: [175, 107], sun: [296, 192], redness: [160, 150] };

  NCA_T.register({
    id: 'prabhat',
    meta: {
      colour: '#B45309',
      tier: 'medium',
      name: { en: 'Signs of the morning', hi: 'सुबह के संकेत' },
      about: { en: 'Tap the things the poem wakes, in the poem\'s own order, and watch the sky come up with each one.',
               hi: 'कविता जिन चीज़ों को जगाती है, उन्हें कविता के क्रम में छुओ और हर बार आसमान को उजला होते देखो।' },
      subjects: 'hindi',
      config: '{ signs: [{ id, name: {en,hi}, mark: {en,hi} }] (5-6, in the poem\'s order) }',
      targets: ['reset', 'sign:<id>'],
      events: ['placed:<id>', 'wrong-order', 'done', 'reset'],
      notes: 'Tap the signs in the order the poem gives them; a wrong tap shakes and the sky does not change.',
    },
    css: `
.pb-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.pb-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.pb-key { cursor: pointer; }
.pb-key text { pointer-events: none; }
.pb-hint { animation: pb-pulse 1.7s ease-in-out infinite; }
@keyframes pb-pulse { 0% { opacity: .22; } 50% { opacity: .72; } 100% { opacity: .22; } }
@media (prefers-reduced-motion: reduce) { .pb-hint { animation: none; opacity: .5; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (!Array.isArray(c.signs) || c.signs.length < 5 || c.signs.length > 6) e.push('signs: 5 or 6, in the poem order');
      (c.signs || []).forEach((s, i) => {
        if (!s.id || !SPOT[s.id]) e.push('sign ' + (i + 1) + ': id must be one of ' + Object.keys(SPOT).join(', '));
        if (!s.name || !s.name.en || !s.name.hi) e.push('sign ' + (i + 1) + ': name needs en and hi');
        if (!s.mark || !s.mark.en || !s.mark.hi) e.push('sign ' + (i + 1) + ': mark needs en and hi');
      });
      if (new Set((c.signs || []).map((s) => s.id)).size !== (c.signs || []).length) e.push('each sign once');
      return e;
    },

    keys(config) {
      const c = config || {};
      return { targets: ['reset', ...(c.signs || []).map((s) => 'sign:' + s.id)],
        events: [...(c.signs || []).map((s) => 'placed:' + s.id), 'wrong-order', 'done', 'reset'] };
    },

    demo: {
      signs: [
        { id: 'lotus', name: { en: 'the lotus opens', hi: 'कमल खिलता है' }, mark: { en: 'first', hi: 'पहले' } },
        { id: 'bee', name: { en: 'the bee swings', hi: 'भौंर झूलता है' }, mark: { en: 'then', hi: 'फिर' } },
        { id: 'birds', name: { en: 'the birds sing', hi: 'चिड़ियाँ चहकती हैं' }, mark: { en: 'then', hi: 'फिर' } },
        { id: 'breeze', name: { en: 'the breeze blows', hi: 'हवा चलती है' }, mark: { en: 'then', hi: 'फिर' } },
        { id: 'redness', name: { en: 'the sky turns red', hi: 'आसमान में लाली छाती है' }, mark: { en: 'then', hi: 'फिर' } },
        { id: 'sun', name: { en: 'the Sun rises', hi: 'सूरज उगता है' }, mark: { en: 'at last', hi: 'आख़िर में' } },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const signs = Array.isArray(c.signs) ? c.signs : [];
      let next = 0;
      let shake = null;
      const calm = reducedMotion();
      const T = (o) => esc(api.t(o));

      function chip(key, x, y, w, h, label, mat, ink, fs) {
        const r = Math.round(h / 3.2);
        const face = mat === 'brass' ? 'url(#pb-brass)' : 'url(#pb-card)';
        const edge = mat === 'brass' ? '#7A5810' : '#6B4A22';
        const grain = mat === 'brass'
          ? `<rect x="${x + 5}" y="${y + 3}" width="${w - 10}" height="${Math.max(4, h * 0.22)}" rx="${r / 2}" fill="#FFF3C9" opacity=".45"/>`
          : `<path d="M${x + 6} ${y + 5} q${w * 0.3} -2 ${w * 0.55} 0" stroke="#7A5227" stroke-width="1.2" fill="none" opacity=".35"/>`;
        return `<g class="pb-key" data-key="${esc(key)}" role="button" tabindex="0"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${face}" stroke="${edge}" stroke-width="2.2"/>${grain}<text x="${x + w / 2}" y="${y + h / 2 + (fs || 14) / 3}" font-size="${fs || 14}" font-weight="800" text-anchor="middle" fill="${ink}">${label}</text></g>`;
      }

      function render(animate) {
        const t = Math.min(1, next / Math.max(1, signs.length));
        const done = next >= signs.length;
        // the sky lightens as the Sun climbs: night, then dawn, then day, in step with the same count
        const mix = (a, b, k) => '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join('');
        const NIGHT_T = [0x2B, 0x23, 0x50], NIGHT_L = [0x6B, 0x4A, 0x6B];
        const DAWN_T = [0x7B, 0x4E, 0x82], DAWN_L = [0xE3, 0x92, 0x6A];
        const DAY_T = [0x5B, 0x87, 0xC4], DAY_L = [0xF7, 0xD9, 0xA0];
        const skyTop = t <= 0.5 ? mix(NIGHT_T, DAWN_T, t * 2) : mix(DAWN_T, DAY_T, (t - 0.5) * 2);
        const skyLow = t <= 0.5 ? mix(NIGHT_L, DAWN_L, t * 2) : mix(DAWN_L, DAY_L, (t - 0.5) * 2);
        const sunY = 200 - 104 * t;
        const marks = signs.map((s, i) => {
          // the Sun moves, so its badge rides with it instead of sitting where it started
          const p = s.id === 'sun' ? [296, sunY] : (SPOT[s.id] || [180, 200]);
          const by = s.id === 'breeze' ? 72 : p[1] - 34;
          if (i >= next) return '';
          return `<g><circle cx="${p[0]}" cy="${by}" r="10" fill="#6D28D9" stroke="#FFFDF9" stroke-width="1.8"/>
            <text x="${p[0]}" y="${by + 4}" font-size="12" font-weight="800" text-anchor="middle" fill="#FFFFFF">${i + 1}</text></g>`;
        }).join('');
        const target = signs[next] && signs[next].id;

        // the sky's own furniture: stars that go out one by one as the morning comes up
        const stars = [[34,26,2.4],[78,16,1.8],[126,30,2],[170,14,2.6],[214,26,1.8],[248,12,2.2],[330,34,2],[300,16,1.7],[196,52,1.8],[58,62,1.6],[262,58,1.7],[336,70,1.9]]
          .map((q) => '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="' + q[2] + '"/>').join('');
        const rays = Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4;
          if (Math.sin(a) > 0.6) return '';
          return '<path d="M' + (296 + Math.cos(a) * 28).toFixed(0) + ' ' + (sunY + Math.sin(a) * 28).toFixed(0)
            + ' L' + (296 + Math.cos(a) * 37).toFixed(0) + ' ' + (sunY + Math.sin(a) * 37).toFixed(0) + '"/>';
        }).join('');
        const horizon = Array.from({ length: 13 }, (_, i) => {
          const bx = i * 30 + (i % 2 ? 6 : 0);
          const hh = 9 + (i % 3) * 6;
          return '<path d="M' + (bx - 17) + ' 209 l17 -' + hh + ' l17 ' + hh + ' z"/>';
        }).join('');
        const birdsSvg = [[62, 84, 1], [96, 70, 0.78]].map((b) => {
          const bx = b[0], by = b[1], k = b[2];
          const e = (v) => (v * k).toFixed(1);
          return '<ellipse cx="' + bx + '" cy="' + by + '" rx="' + e(11) + '" ry="' + e(7) + '" fill="#3C4B35"/>'
            + '<circle cx="' + (bx + 10 * k) + '" cy="' + (by - 6 * k) + '" r="' + e(5.4) + '" fill="#3C4B35"/>'
            + '<path d="M' + (bx + 15 * k) + ' ' + (by - 6 * k) + ' l' + e(7) + ' ' + e(3) + ' l-' + e(7) + ' ' + e(3) + ' z" fill="#D97706"/>'
            + '<path d="M' + (bx - 10 * k) + ' ' + by + ' l-' + e(9) + ' -' + e(6) + ' l0 ' + e(7) + ' l' + e(9) + ' ' + e(5) + ' z" fill="#2C3A28"/>'
            + '<path d="M' + (bx - 3 * k) + ' ' + (by - 3 * k) + ' q' + e(8) + ' -' + e(6) + ' ' + e(14) + ' 0" stroke="#93A784" stroke-width="' + e(2.2) + '" fill="none" stroke-linecap="round"/>'
            + '<circle cx="' + (bx + 11.5 * k) + '" cy="' + (by - 7 * k) + '" r="1.3" fill="#1A1A1A"/>';
        }).join('');
        const swirls = '<path d="M118 100 q26 -9 52 0 q18 6 34 -3"/><path d="M126 114 q22 -8 44 0 q14 5 26 -2"/>';
        const leaf = '<path d="M0 0 q9 -7 16 0 q-8 7 -16 0z" fill="#8FBF6A" stroke="#5B7F3E" stroke-width="1.1" transform="translate(124 84) rotate(-24)"/>';
        const beeSvg = '<path d="M118 240 q14 -10 28 4" stroke="#FFFDF9" stroke-width="1.4" fill="none" stroke-dasharray="3 4" opacity=".75"/>'
          + '<g transform="translate(158 268)">'
          + '<ellipse cx="-6" cy="-11" rx="10" ry="5.4" fill="#FFFFFF" opacity=".85" transform="rotate(-22 -6 -11)"/>'
          + '<ellipse cx="5" cy="-12" rx="9" ry="5" fill="#FFFFFF" opacity=".7" transform="rotate(16 5 -12)"/>'
          + '<ellipse cx="0" cy="0" rx="13" ry="9" fill="#E8B22A" stroke="#7A5810" stroke-width="1.6"/>'
          + '<path d="M-5 -8 q-2 8 0 16" stroke="#3A2A0A" stroke-width="2.6" fill="none"/>'
          + '<path d="M3 -8.5 q-2 8 0 17" stroke="#3A2A0A" stroke-width="2.6" fill="none"/>'
          + '<circle cx="12" cy="-2" r="5.4" fill="#3A2A0A"/>'
          + '<path d="M14 -6 l4 -7 M16 -5 l7 -5" stroke="#3A2A0A" stroke-width="1.4" stroke-linecap="round"/>'
          + '<circle cx="13.6" cy="-3.4" r="1.4" fill="#FFFDF9"/>'
          + '</g>';
        const found = signs[next - 1] || {};
        const cloudFill = 'rgb(' + Math.round(142 + 102 * t) + ',' + Math.round(150 + 14 * t) + ',' + Math.round(164 - 21 * t) + ')';
        const HINT = { lotus: '<circle cx="188" cy="294" r="36"/>', bee: '<circle cx="158" cy="266" r="27"/>',
          birds: '<circle cx="84" cy="78" r="32"/>', breeze: '<circle cx="175" cy="107" r="30"/>',
          sun: '<circle cx="296" cy="' + sunY.toFixed(0) + '" r="34"/>', redness: '<rect x="74" y="126" width="176" height="50" rx="16"/>' };
        const hint = shake && !done && HINT[shake]
          ? '<g class="pb-hint" fill="none" stroke="#FFFDF9" stroke-width="2" stroke-dasharray="6 6" opacity=".5">' + HINT[shake] + '</g>' : '';

        root.innerHTML = `
          <div class="pb-wrap">
            <svg class="pb-stage" viewBox="0 0 360 430" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(api.t({ en: 'A courtyard at dawn: pond, lotus, bee, tree with birds, breeze and the rising Sun', hi: 'भोर का आँगन: तालाब, कमल, भौंर, पेड़ पर चिड़ियाँ, हवा और उगता सूरज' }))}">
              <defs>
                <linearGradient id="pb-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${skyTop}"/><stop offset="1" stop-color="${skyLow}"/></linearGradient>
                <linearGradient id="pb-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4E739B"/><stop offset="1" stop-color="#28425F"/></linearGradient>
                <linearGradient id="pb-earth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A28159"/><stop offset="1" stop-color="#6E5334"/></linearGradient>
                <linearGradient id="pb-card" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E4C48E"/><stop offset=".5" stop-color="#CFA76A"/><stop offset="1" stop-color="#B78B4E"/></linearGradient>
                <linearGradient id="pb-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBE7A8"/><stop offset=".45" stop-color="#D8AC3E"/><stop offset="1" stop-color="#A87C1C"/></linearGradient>
                <radialGradient id="pb-sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF6CC"/><stop offset="1" stop-color="#FFC93C"/></radialGradient>
              </defs>
              <rect width="360" height="430" fill="url(#pb-sky)"/>
              <g class="pb-key" data-key="sign:redness" role="button" tabindex="0">
                <rect x="74" y="126" width="176" height="50" fill="transparent"/>
              </g>
              <g fill="#FFFDF9" opacity="${(0.95 * Math.max(0, 1 - 2.6 * t)).toFixed(2)}">${stars}</g>
              <g>
                <circle cx="296" cy="${sunY.toFixed(0)}" r="22" fill="url(#pb-sun)" stroke="#F2B03C" stroke-width="2"/>
                <g stroke="#FFE7A8" stroke-width="2.8" stroke-linecap="round" opacity=".9">${rays}</g>
              </g>
              <path d="M74 172 q-2 -16 16 -17 q4 -16 22 -12 q8 -14 24 -8 q14 -8 24 2 q16 -4 20 10 q18 2 16 16 q2 9 -8 9 h-106 q-9 0 -8 -10z" fill="${cloudFill}" opacity=".95"/>
              <g fill="#2B4634" opacity=".92">${horizon}</g>
              <g>
                <path d="M16 208 q-3 -52 4 -96 q2 -8 10 -6 q6 2 5 10 q-5 44 -3 92 z" fill="#5A3E24"/>
                <path d="M22 150 q6 -20 2 -34" stroke="#4A3018" stroke-width="1.6" fill="none" opacity=".7"/>
                <g fill="#2F6B45"><circle cx="20" cy="96" r="26"/><circle cx="46" cy="112" r="17"/><circle cx="0" cy="118" r="15"/><circle cx="34" cy="86" r="15"/></g>
                <g fill="#3D8055" opacity=".85"><circle cx="14" cy="88" r="13"/><circle cx="42" cy="104" r="9"/><circle cx="30" cy="76" r="8"/></g>
              </g>
              <g class="pb-key" data-key="sign:birds" role="button" tabindex="0">
                <rect x="58" y="52" width="56" height="56" fill="transparent"/>
                ${birdsSvg}
                <g stroke="#1F2A1C" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".8">
                  <path d="M60 62 q4 -6 8 0"/><path d="M68 56 q4 -6 8 0"/><path d="M96 48 q3 -5 6 0"/>
                </g>
              </g>
              <g class="pb-key" data-key="sign:breeze" role="button" tabindex="0">
                <rect x="147" y="79" width="56" height="56" fill="transparent"/>
                <g stroke="#FFFDF9" stroke-width="3.2" fill="none" stroke-linecap="round" opacity=".85">${swirls}</g>
                ${leaf}
              </g>
              <rect x="0" y="208" width="360" height="112" fill="url(#pb-water)"/>
              <ellipse cx="296" cy="222" rx="30" ry="7" fill="#F7C978" opacity="${(0.78 * t).toFixed(2)}"/>
              <g stroke="#F7C978" stroke-width="1.8" stroke-linecap="round" opacity="${(0.7 * t).toFixed(2)}">
                <path d="M282 234 h28"/><path d="M288 242 h16"/>
              </g>
              <g stroke="#BFD8EC" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".5">
                <path d="M248 228 q12 4 24 0"/><path d="M52 236 q14 4 28 0"/><path d="M60 262 q12 4 24 0"/><path d="M300 264 q10 3 20 0"/>
              </g>
              <g class="pb-key" data-key="sign:lotus" role="button" tabindex="0">
                <rect x="158" y="266" width="60" height="60" fill="transparent"/>
                <ellipse cx="188" cy="298" rx="46" ry="15" fill="#2F6B45"/>
                <ellipse cx="188" cy="295" rx="44" ry="13" fill="#3D8055"/>
                <ellipse cx="234" cy="310" rx="28" ry="10" fill="#2F6B45"/>
                <ellipse cx="234" cy="308" rx="26" ry="9" fill="#3D8055"/>
                <ellipse cx="96" cy="308" rx="26" ry="9" fill="#2F6B45"/>
                <ellipse cx="36" cy="288" rx="24" ry="9" fill="#2F6B45"/>
                <ellipse cx="36" cy="286" rx="22" ry="8" fill="#3D8055"/>
                <path d="M234 306 q-10 -14 0 -21 q10 7 0 21" fill="#F7A8C4"/>
                <path d="M234 306 q-17 -6 -14 -16 q13 1 14 16" fill="#FBC9DA"/>
                <path d="M234 306 q17 -6 14 -16 q-13 1 -14 16" fill="#FBC9DA"/>
                <path d="M44 208 q-3 -22 3 -34" stroke="#4E7A3A" stroke-width="3" fill="none"/>
                <path d="M52 208 q2 -26 -2 -40" stroke="#4E7A3A" stroke-width="3" fill="none"/>
                <ellipse cx="47" cy="172" rx="3.4" ry="9" fill="#6B4A2A"/>
                <ellipse cx="50" cy="166" rx="3" ry="8" fill="#7A5632"/>
                <path d="M188 296 q-18 -24 0 -36 q18 12 0 36" fill="#F7A8C4"/>
                <path d="M188 296 q-30 -10 -26 -26 q22 2 26 26" fill="#FBC9DA"/>
                <path d="M188 296 q30 -10 26 -26 q-22 2 -26 26" fill="#FBC9DA"/>
                <circle cx="188" cy="279" r="4.5" fill="#FFE38A"/>
                <path d="M96 308 q-12 -16 0 -24 q12 8 0 24" fill="#F7A8C4"/>
                <path d="M96 308 q-20 -7 -17 -18 q15 1 17 18" fill="#FBC9DA"/>
                <path d="M96 308 q20 -7 17 -18 q-15 1 -17 18" fill="#FBC9DA"/>
              </g>
              <g class="pb-key" data-key="sign:bee" role="button" tabindex="0">
                <rect x="132" y="242" width="52" height="52" fill="transparent"/>
                ${beeSvg}
              </g>
              <g class="pb-key" data-key="sign:sun" role="button" tabindex="0">
                <circle cx="296" cy="${sunY.toFixed(0)}" r="30" fill="transparent"/>
              </g>
              ${marks}
              ${hint}
              <rect x="0" y="320" width="360" height="110" fill="url(#pb-earth)"/>
              <path d="M0 320 q60 -9 120 0 q60 9 120 0 q60 -9 120 0 v14 H0 z" fill="#8A6C48" opacity=".85"/>
              <g fill="#5F7A3C"><path d="M28 430 q-5 -16 0 -22 q5 6 0 22z"/><path d="M38 430 q-4 -13 0 -18 q4 5 0 18z"/><path d="M120 430 q-5 -18 0 -25 q5 7 0 25z"/><path d="M132 430 q-4 -14 0 -19 q4 5 0 19z"/><path d="M252 430 q-5 -17 0 -24 q5 7 0 24z"/><path d="M264 430 q-4 -13 0 -18 q4 5 0 18z"/><path d="M326 430 q-5 -15 0 -21 q5 6 0 21z"/></g>
              <ellipse cx="72" cy="414" rx="13" ry="6" fill="#8E7A5C"/><ellipse cx="70" cy="412" rx="9" ry="4" fill="#A6937A"/>
              <rect x="10" y="6" width="${34 + Math.round(api.t({ en: 'signs found ' + next + ' of ' + signs.length, hi: 'संकेत ' + next + ' / ' + signs.length }).length * 6.6)}" height="22" rx="8" fill="#FFFDF9" stroke="#D9CDB4" stroke-width="1.4"/>
              <text x="19" y="21" font-size="13" font-weight="700" fill="#7A4E00">${T({ en: 'signs found ' + next + ' of ' + signs.length, hi: 'संकेत ' + next + ' / ' + signs.length })}</text>
              ${chip('reset', 286, 6, 64, 24, '↺ ' + T({ en: 'again', hi: 'फिर से' }), 'wood', '#F7E9D2', 12)}
              <g>
                <rect x="14" y="348" width="332" height="52" rx="7" fill="url(#pb-card)" stroke="#6B4A22" stroke-width="2.2"/>
                <path d="M20 354 q140 -3 320 0" stroke="#7A5227" stroke-width="1.2" fill="none" opacity=".35"/>
                <text x="180" y="${next === 0 || done ? 380 : 370}" font-size="${next === 0 ? 14 : 15}" font-weight="800" text-anchor="middle" fill="#33230F">${T(done ? { en: 'the morning is complete', hi: 'सुबह पूरी हुई' } : (next === 0 ? { en: 'find the first sign', hi: 'पहला संकेत ढूँढ़ो' } : (found.mark || { en: '', hi: '' })))}</text>
                ${next === 0 || done ? '' : `<text x="180" y="390" font-size="12.5" font-weight="700" text-anchor="middle" fill="#4A3418">${T(found.name || { en: '', hi: '' })}</text>`}
                ${done ? `<text x="180" y="390" font-size="12.5" font-weight="700" text-anchor="middle" fill="#4A3418">${T({ en: 'read the poem again', hi: 'कविता फिर से पढ़ो' })}</text>` : ''}
              </g>
            </svg>
          </div>`;
        if (animate && !calm) {
          const el = root.querySelector('.pb-key');
          if (el && el.animate) el.animate([{ opacity: .4 }, { opacity: 1 }], { duration: 260 });
        }
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reset') { next = 0; shake = null; render(false); api.emit('reset'); return; }
        if (!key.startsWith('sign:')) return;
        const id = key.slice(5);
        const want = signs[next] && signs[next].id;
        if (id === want) {
          next++;
          shake = null;
          render(true);
          api.emit('placed:' + id);
          api.record(api.t({ en: 'Found ' + (signs[next - 1].name.en || id), hi: (signs[next - 1].name.hi || id) + ' मिला' }));
          if (next >= signs.length) { api.celebrate(); api.emit('done'); }
        } else {
          shake = id;
          render(false);
          const tapped = signs.find((x) => x.id === id) || {};
          api.toast(api.t({
            en: 'The poem does wake it, but later. What does the poem wake before it?',
            hi: ((tapped.name || {}).hi || '') + ' कविता में है, पर बाद में। उससे पहले क्या जागता है?' }));
          api.emit('wrong-order');
        }
      });

      render(false);
      return { destroy() {} };
    },
  });
})();
