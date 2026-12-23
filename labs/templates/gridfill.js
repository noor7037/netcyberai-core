// NetCyberAI Labs: the grid quilt. A grid of equal squares; the child taps squares to shade them and the fraction
// readout builds itself from what is shaded. Squares pop in as they are shaded, so the whole and its parts are counted
// by doing, not by reading a rule.
// Config: { cols: 4, rows: 4 }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  NCA_T.register({
    meta: {"colour": "#0F766E", "tier": "easy", "name": {"en": "Tiled floor", "hi": "खपरैल का फर्श"}, "about": {"en": "Shade squares on a real tiled floor to build an equivalent fraction.", "hi": "असली खपरैल के फर्श पर खाने रंगो और तुल्य भिन्न बनाओ।"}, "subjects": "maths 3–6 (equivalent fractions, area)", "config": "{ rows: 2–6, cols: 2–6 }", "targets": ["cell:<i>", "clear"], "events": ["shaded:<n>", "cleared"], "notes": "The number of shaded tiles and the number of tiles stay visible together, so the fraction is read off the floor."},
    id: 'gridfill',
    css: `
.gf-stagewrap { display: flex; flex-direction: column; gap: 8px; height: 100%; min-height: 0; }
.gf-stage { width: 100%; flex: 1 1 0; height: 0; min-height: 0; display: block; border-radius: 16px; background: linear-gradient(180deg,#FFFDF9,#F2F7F4); box-shadow: inset 0 1px 0 #fff, 0 2px 10px rgba(6,18,51,.07); }
.gf-read { display: flex; align-items: baseline; gap: 8px; font: 800 22px/1.2 var(--font-display, system-ui); color: var(--ink,#1C1B1A); }
.gf-read small { font: 600 13px/1.3 var(--font-body, system-ui); color: var(--ink-2,#4A4642); }
.gf-row { display: flex; gap: 8px; flex-wrap: wrap; }
.gf-btn { min-height: 44px; padding: 0 14px; border-radius: 12px; border: 0; font: 800 15px/1 var(--font-display, system-ui); color: #fff; background: linear-gradient(160deg,#0F766E,#115E59); box-shadow: 0 3px 0 #0b4f4a; cursor: pointer; }
.gf-btn:disabled { opacity: .45; box-shadow: none; }
.gf-cell { cursor: pointer; }
`,
    validate(c) {
      const e = [], k = c || {};
      if (!Number.isInteger(k.cols) || k.cols < 2 || k.cols > 8) e.push('cols must be a whole number from 2 to 8');
      if (!Number.isInteger(k.rows) || k.rows < 2 || k.rows > 8) e.push('rows must be a whole number from 2 to 8');
      return e;
    },
    keys(c) {
      const k = c || {}, n = (k.cols || 4) * (k.rows || 4);
      return { targets: [...Array.from({ length: n }, (_, i) => 'cell:' + i), 'clear'],
               events: ['shaded', 'all-shaded', 'cleared'] };
    },
    demo: { cols: 4, rows: 4 },
    mount(root, config, api) {
      const k = config || {};
      const cols = Number.isInteger(k.cols) ? k.cols : 4, rows = Number.isInteger(k.rows) ? k.rows : 4;
      const n = cols * rows;
      const on = new Set();
      function render(anim) {
        // A real tiled floor seen from above: grout between the tiles, a skirting at the bottom, and a paint brush
        // already loaded, so the whole scene is the floor rather than a grid with a button under it.
        const W = 370, H = 468;
        const floorTop = 58, floorBottom = 372;
        const S = Math.min((W - 40) / cols, (floorBottom - floorTop) / rows);
        const gw = cols * S, gh = rows * S;
        const ox = (W - gw) / 2, oy = floorTop + (floorBottom - floorTop - gh) / 2;
        const cells = [];
        for (let i = 0; i < n; i++) {
          const x = ox + (i % cols) * S, y = oy + Math.floor(i / cols) * S;
          const painted = on.has(i);
          cells.push(`<g class="gf-cell" data-key="cell:${i}" data-i="${i}" role="button" tabindex="0">
            <rect x="${x + 2}" y="${y + 2}" width="${S - 4}" height="${S - 4}" rx="3" fill="${painted ? 'url(#gf-paint)' : 'url(#gf-tile)'}" stroke="${painted ? '#0B4F4A' : '#D7D2C6'}" stroke-width="1.4"/>
            ${painted ? `<rect x="${x + 6}" y="${y + 6}" width="${S - 12}" height="${Math.max(3, (S - 12) * 0.18)}" rx="2" fill="#FFFFFF" opacity=".22"/>` : `<rect x="${x + 6}" y="${y + 6}" width="${S - 12}" height="${Math.max(2, (S - 12) * 0.14)}" rx="2" fill="#FFFFFF" opacity=".55"/>`}
          </g>`);
        }
        const shaded = on.size;
        root.innerHTML = `<div class="gf-stagewrap">
          <svg class="gf-stage" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(api.t({ en: 'A tiled floor with some tiles painted', hi: 'कुछ खानों में रंगा हुआ खपरैल का फर्श' }))}">
            <defs>
              <linearGradient id="gf-tile" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBF7EF"/><stop offset="1" stop-color="#EFE9DC"/></linearGradient>
              <linearGradient id="gf-paint" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#149C90"/><stop offset="1" stop-color="#0B5F57"/></linearGradient>
              <linearGradient id="gf-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E3B27E"/><stop offset="1" stop-color="#B57C42"/></linearGradient>
            </defs>
            <rect x="0" y="0" width="${W}" height="${H}" fill="#E8DFCF"/>
            <rect x="14" y="20" width="${W - 28}" height="${H - 40}" rx="10" fill="#CFC4B2"/>
            <rect x="18" y="24" width="${W - 36}" height="${H - 48}" rx="8" fill="url(#gf-tile)"/>
            <rect x="18" y="24" width="${W - 36}" height="26" rx="8" fill="#E4DAC6"/>
            <text x="${W / 2}" y="42" font-size="14" font-weight="700" text-anchor="middle" fill="#4A4642">${esc(api.t({ en: shaded + ' of ' + n + ' tiles painted', hi: n + ' में से ' + shaded + ' खाने रंगे' }))}</text>
            ${cells.join('')}
            <rect x="18" y="${H - 76}" width="${W - 36}" height="10" fill="#C9B99B"/>
            <rect x="18" y="${H - 66}" width="${W - 36}" height="6" fill="#B7A687"/>
            <g class="gf-chip" data-key="clear" role="button" tabindex="0" aria-label="${esc(api.t({ en: 'Clear the floor', hi: 'फर्श साफ़ करो' }))}">
              <rect x="118" y="${H - 54}" width="134" height="40" rx="8" fill="url(#gf-wood)" stroke="#8A5A2B" stroke-width="1.6"/>
              <rect x="118" y="${H - 54}" width="134" height="40" rx="8" fill="none" stroke="#F1DCC0" stroke-width="1" opacity=".6"/>
              <text x="${W / 2}" y="${H - 28}" font-size="14" font-weight="800" text-anchor="middle" fill="#3B2412">${esc(api.t({ en: 'wipe it clean', hi: 'साफ़ करो' }))}</text>
            </g>
          </svg>
        </div>`;
        if (anim != null && !reducedMotion()) {
          const el = root.querySelector(`.gf-cell[data-i="${anim}"]`);
          if (el && el.animate) el.animate([{ transform: 'scale(.5)', opacity: .35 }, { transform: 'scale(1)', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,1.5,.4,1)' });
        }
      }
      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.getAttribute('data-key');
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'clear') { on.clear(); render(); api.emit('cleared'); return; }
        const i = +key.split(':')[1];
        if (on.has(i)) { on.delete(i); } else { on.add(i); api.emit('shaded'); api.record(api.t({ en: 'Shaded ' + on.size + ' of ' + n, hi: n + ' में से ' + on.size + ' रंगे' })); if (on.size === n) api.emit('all-shaded'); }
        render(i);
      });
      render();
      return { destroy() {} };
    },
  });
})();
