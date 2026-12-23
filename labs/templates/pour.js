// NetCyberAI Labs: two jugs. Two jugs of the same size are marked into different numbers of equal parts; the child
// fills the same count of parts in each and watches which jug holds more, so "same top number, different bottom number"
// is seen as a water level.
// Config: { a: 5, b: 6, fill: 4 }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  NCA_T.register({
    meta: {"colour": "#0369A1", "tier": "mid", "name": {"en": "Two jugs", "hi": "दो जग"}, "about": {"en": "Pour between two real jugs with scales on the side and compare what each holds as a fraction of its own jug.", "hi": "नाप वाले दो असली जगों के बीच पानी डालो और देखो कि हर जग अपने में से कितना भरा है।"}, "subjects": "maths 4–6 (fractions of a whole, comparison)", "config": "{ left: 2–12, right: 2–12, step?: number }", "targets": ["pour:left", "pour:right", "reset"], "events": ["poured:left", "poured:right", "full", "reset"], "notes": "The two jugs hold different amounts, so the same water is a different fraction of each: that is the comparison the lab is built for."},
    id: 'pour',
    css: `
.po-wrap { display: flex; flex-direction: column; gap: 8px; height: 100%; min-height: 0; }
.po-stage { width: 100%; flex: 1 1 0; height: 0; min-height: 0; display: block; border-radius: 16px; background: linear-gradient(180deg,#FFFDF9,#EEF6FB); box-shadow: inset 0 1px 0 #fff, 0 2px 10px rgba(6,18,51,.07); }
.po-row { display: flex; gap: 8px; flex-wrap: wrap; }
.po-btn { min-height: 44px; padding: 0 14px; border-radius: 12px; border: 0; font: 800 15px/1 var(--font-display, system-ui); color: #fff; background: linear-gradient(160deg,#0369A1,#075985); box-shadow: 0 3px 0 #063f52; cursor: pointer; }
.po-btn.po-b { background: linear-gradient(160deg,#B45309,#92400E); box-shadow: 0 3px 0 #6b2f08; }
.po-btn:disabled { opacity: .45; box-shadow: none; }
.po-say { min-height: 30px; font: 700 14px/1.4 var(--font-body, system-ui); color: var(--ink-2,#4A4642); }
`,
    validate(c) {
      const e = [], k = c || {};
      const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
      if (!int(k.a, 2, 12)) e.push('a must be a whole number from 2 to 12');
      if (!int(k.b, 2, 12)) e.push('b must be a whole number from 2 to 12');
      if (k.a === k.b) e.push('a and b must be different');
      if (!int(k.fill, 1, Math.min(k.a || 0, k.b || 0))) e.push('fill must be a whole number from 1 to the smaller of a and b');
      return e;
    },
    keys(c) {
      const k = c || {};
      return { targets: ['fill:a', 'fill:b', 'reset'], events: ['filled:a', 'filled:b', 'full:a', 'full:b', 'reset'] };
    },
    demo: { a: 5, b: 6, fill: 4 },
    mount(root, config, api) {
      const k = config || {};
      const a = Number.isInteger(k.a) ? k.a : 5, b = Number.isInteger(k.b) ? k.b : 6, fill = Number.isInteger(k.fill) ? k.fill : 4;
      let na = 0, nb = 0;
      function jug(x, parts, filled, tone, dark, label) {
        // A real glass jug standing on the shelf: body, shoulder, spout, handle, water with a meniscus, and a scale
        // marked into the jug's own equal parts. Water is drawn to the level its parts reach, so a part is a height.
        const top = 92, bot = 330, h = (bot - top) / parts;
        const marks = [], water = [];
        for (let i = 0; i < parts; i++) {
          const y = bot - (i + 1) * h;
          marks.push(`<line x1="${x + 8}" y1="${y}" x2="${x + 44}" y2="${y}" stroke="#8FA9B8" stroke-width="1.6" opacity=".85"/>`);
        }
        if (filled > 0) {
          const wy = bot - filled * h;
          water.push(`<rect x="${x + 5}" y="${wy}" width="${116}" height="${bot - wy - 4}" rx="8" fill="${tone}" opacity=".9"/>`);
          water.push(`<ellipse cx="${x + 63}" cy="${wy}" rx="56" ry="6" fill="${tone}" opacity=".55"/>`);
          water.push(`<ellipse cx="${x + 63}" cy="${wy}" rx="56" ry="6" fill="none" stroke="#FFFFFF" stroke-width="1.6" opacity=".75"/>`);
        }
        return `<g>
          <rect x="${x}" y="${top}" width="126" height="${bot - top}" rx="16" fill="#F7FBFD" stroke="#B9CDD9" stroke-width="2.2"/>
          <rect x="${x + 5}" y="${top + 4}" width="116" height="${bot - top - 10}" rx="13" fill="none" stroke="#FFFFFF" stroke-width="1.4" opacity=".9"/>
          ${water.join('')}${marks.join('')}
          <path d="M${x + 4} ${top} L${x + 40} ${top} L${x - 12} ${top - 18} Z" fill="#F7FBFD" stroke="#B9CDD9" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M${x + 126} ${top + 26} q30 6 30 40 q0 34 -30 40" fill="none" stroke="#B9CDD9" stroke-width="9" stroke-linecap="round"/>
          <path d="M${x + 126} ${top + 26} q30 6 30 40 q0 34 -30 40" fill="none" stroke="#F7FBFD" stroke-width="4" stroke-linecap="round"/>
          <text x="${x + 63}" y="${bot - 12}" font-size="15" font-weight="800" text-anchor="middle" fill="${dark}" stroke="#FFFFFF" stroke-width="3" paint-order="stroke">${esc(label)}</text>
        </g>`;
      }
      function render(animSide) {
        const W = 370, H = 493;
        const la = esc(api.t({ en: na + ' of ' + a, hi: a + ' में से ' + na }));
        const lb = esc(api.t({ en: nb + ' of ' + b, hi: b + ' में से ' + nb }));
        root.innerHTML = `<div class="po-wrap">
          <svg class="po-stage" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(api.t({ en: 'Two jugs with water', hi: 'पानी वाले दो जग' }))}">
            <defs>
              <linearGradient id="po-shelf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E3B27E"/><stop offset="1" stop-color="#B57C42"/></linearGradient>
              <linearGradient id="po-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EBC48F"/><stop offset="1" stop-color="#C08A4E"/></linearGradient>
              <linearGradient id="po-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2F8FB"/><stop offset="1" stop-color="#DCE9F1"/></linearGradient>
            </defs>
            <rect x="0" y="0" width="${W}" height="${H}" fill="url(#po-bg)"/>
            <text x="${W / 2}" y="36" font-size="16" font-weight="800" text-anchor="middle" fill="#0F3E52">${esc(api.t({ en: 'Jug A: ' + a + ' parts   ·   Jug B: ' + b + ' parts', hi: 'जग A: ' + a + ' हिस्से  ·  जग B: ' + b + ' हिस्से' }))}</text>
            <text x="${W / 2}" y="60" font-size="13" font-weight="600" text-anchor="middle" fill="#41677A">${esc(api.t({ en: 'A holds ' + na + ' of ' + a + ', B holds ' + nb + ' of ' + b + '.', hi: 'A में ' + a + ' में से ' + na + ', B में ' + b + ' में से ' + nb + '।' }))}</text>
            <rect x="30" y="330" width="${W - 60}" height="14" rx="3" fill="url(#po-shelf)"/>
            <rect x="30" y="344" width="${W - 60}" height="6" rx="2" fill="#8A5A2B" opacity=".55"/>
            ${jug(40, a, na, '#2CA8DC', '#0F5E7E', la)}
            ${jug(204, b, nb, '#EFA43C', '#8A5410', lb)}
            <g class="po-chip" data-key="fill:a" role="button" tabindex="0">
              <rect x="30" y="376" width="150" height="44" rx="9" fill="url(#po-wood)" stroke="#8A5A2B" stroke-width="1.8"/>
              <rect x="30" y="376" width="150" height="44" rx="9" fill="none" stroke="#F6E3C6" stroke-width="1.1" opacity=".65"/>
              <text x="105" y="403" font-size="14" font-weight="800" text-anchor="middle" fill="#3B2412">${esc(api.t({ en: 'pour into A', hi: 'A में डालो' }))}</text>
            </g>
            <g class="po-chip" data-key="fill:b" role="button" tabindex="0">
              <rect x="190" y="376" width="150" height="44" rx="9" fill="url(#po-wood)" stroke="#8A5A2B" stroke-width="1.8"/>
              <rect x="190" y="376" width="150" height="44" rx="9" fill="none" stroke="#F6E3C6" stroke-width="1.1" opacity=".65"/>
              <text x="265" y="403" font-size="14" font-weight="800" text-anchor="middle" fill="#3B2412">${esc(api.t({ en: 'pour into B', hi: 'B में डालो' }))}</text>
            </g>
            <g class="po-chip" data-key="reset" role="button" tabindex="0">
              <rect x="130" y="446" width="110" height="34" rx="8" fill="url(#po-wood)" stroke="#8A5A2B" stroke-width="1.6"/>
              <text x="185" y="468" font-size="13" font-weight="800" text-anchor="middle" fill="#3B2412">${esc(api.t({ en: 'empty both', hi: 'दोनों ख़ाली' }))}</text>
            </g>
          </svg>
        </div>`;
        if (animSide && !reducedMotion()) {
          const g = root.querySelectorAll('.po-stage > g')[animSide === 'a' ? 0 : 1];
          if (g && g.animate) g.animate([{ transform: 'translateY(8px)' }, { transform: 'translateY(0)' }], { duration: 260, easing: 'ease-out' });
        }
      }
      root.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-key]');
        if (!btn) return;
        const key = btn.getAttribute('data-key');
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'fill:a' && na < a) { na++; render('a'); api.emit('filled:a'); if (na === a) api.emit('full:a'); api.record(api.t({ en: 'A filled ' + na + ' parts', hi: 'A में ' + na + ' हिस्से भरे' })); }
        else if (key === 'fill:b' && nb < b) { nb++; render('b'); api.emit('filled:b'); if (nb === b) api.emit('full:b'); api.record(api.t({ en: 'B filled ' + nb + ' parts', hi: 'B में ' + nb + ' हिस्से भरे' })); }
        else if (key === 'reset') { na = 0; nb = 0; render(); api.emit('reset'); }
      });
      render();
      return { destroy() {} };
    },
  });
})();
