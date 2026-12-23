// NetCyberAI Labs: the sun-powered water warmer. A tray of water stands in the sun or in the shade of a tree. The sun
// warms the water; a dark tray soaks up more of that warmth than a light one. The thermometer and the card both state
// the water's own temperature, so the words can never disagree with the drawn mercury.
// Config: { darkTray: true }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const SUN_X = 108, SHADE_X = 262;
  const GROUND = 250;
  const COLD = 20, HOT = 40;

  NCA_T.register({
    id: 'sunwarmer',
    meta: {
      colour: '#6D28D9',
      tier: 'mid',
      name: { en: 'A tray of water in the sun', hi: 'धूप में पानी की ट्रे' },
      about: { en: 'Put the tray of water in the sun, then move it into the shade of the tree. The sun warms the water. Tap the tray to change it from dark to light: the dark tray soaks up more of the sun and the water gets warmer still.',
               hi: 'पानी की ट्रे धूप में रखो, फिर पेड़ की छाँव में ले जाओ। सूरज पानी को गरम करता है। ट्रे को छूकर गहरी से हल्की करो: गहरी ट्रे सूरज की ज़्यादा गरमी सोखती है और पानी और गरम हो जाता है।' },
      subjects: 'evs 4-6 (sun, warmth, materials), science 6-8 (absorption of light)',
      config: '{ darkTray: true }',
      targets: ['sun', 'shade', 'tray', 'reset'],
      events: ['sun', 'shade', 'tray:dark', 'tray:light', 'reset'],
      notes: 'The temperature is one number, and the mercury height, the card sentence and the record line are all built from it, so a tray can never be drawn at one height and described at another. In the shade both trays read the same, so a child cannot learn a colour rule that is not there.',
    },
    css: `
.sw-hit { cursor: pointer; }
.sw-hit:focus-visible .sw-ring { stroke: #02CFF9; stroke-width: 3.2; }
@keyframes swSlide { from { transform: translateX(var(--dx)); } to { transform: translateX(0); } }
.sw-slide { animation: swSlide .7s cubic-bezier(.3,.8,.3,1) both; }
@media (prefers-reduced-motion: reduce) { .sw-slide { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.darkTray !== undefined && typeof c.darkTray !== 'boolean') e.push('darkTray must be true or false');
      return e;
    },

    keys() {
      return { targets: ['sun', 'shade', 'tray', 'reset'], events: ['sun', 'shade', 'tray:dark', 'tray:light', 'reset'] };
    },

    demo: { darkTray: true },

    mount(root, config, api) {
      let inSun = false, dark = (config && config.darkTray === false) ? false : true;
      let movedFrom = null;

      function temp() {
        if (!inSun) return 27;
        return dark ? 38 : 32;
      }

      function scene() {
        const t = temp();
        const x = inSun ? SUN_X : SHADE_X;
        const trayX = x - 38;
        let s = '<rect width="' + W + '" height="' + H + '" fill="#F7FAF6"/>';
        s += '<text x="14" y="24" font-size="10.5" font-weight="800" fill="#5B21B6">' + esc(api.t({ en: 'a tray of water, the sun and a tree', hi: 'पानी की ट्रे, सूरज और एक पेड़' })) + '</text>';

        // the sun
        s += '<circle cx="' + SUN_X + '" cy="76" r="24" fill="#FBBF24" stroke="#B45309" stroke-width="2"/>';
        for (let i = 0; i < 8; i += 1) {
          const a = (i * Math.PI) / 4;
          const x1 = SUN_X + Math.cos(a) * 30, y1 = 76 + Math.sin(a) * 30;
          const x2 = SUN_X + Math.cos(a) * 38, y2 = 76 + Math.sin(a) * 38;
          s += '<path d="M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' L' + x2.toFixed(1) + ' ' + y2.toFixed(1) + '" stroke="#F59E0B" stroke-width="2.6" stroke-linecap="round"/>';
        }
        s += '<text x="' + SUN_X + '" y="80" text-anchor="middle" font-size="9" font-weight="700" fill="#7C2D12">' + esc(api.t({ en: 'sun', hi: 'सूरज' })) + '</text>';

        // the tree on the right
        s += '<rect x="252" y="112" width="11" height="86" rx="4" fill="#8B5E3C" stroke="#5B3A1E" stroke-width="1.6"/>';
        s += '<circle cx="258" cy="96" r="34" fill="#4D7C0F" stroke="#365314" stroke-width="2"/>';
        s += '<circle cx="230" cy="112" r="22" fill="#65A30D" stroke="#365314" stroke-width="2"/>';
        s += '<circle cx="288" cy="112" r="22" fill="#65A30D" stroke="#365314" stroke-width="2"/>';
        s += '<text x="258" y="100" text-anchor="middle" font-size="9" font-weight="700" fill="#F7FEE7">' + esc(api.t({ en: 'tree', hi: 'पेड़' })) + '</text>';

        // the ground
        s += '<rect x="0" y="' + GROUND + '" width="' + W + '" height="' + (H - GROUND) + '" fill="#E7E5E4"/>';
        s += '<path d="M0 ' + GROUND + ' H' + W + '" stroke="#A8A29E" stroke-width="2"/>';

        // the shade the tree throws, only over the shaded spot
        if (!inSun) s += '<ellipse cx="' + SHADE_X + '" cy="' + (GROUND + 4) + '" rx="66" ry="14" fill="#78716C" opacity="0.35"/>';

        // the sunbeam, from the sun down to the tray
        if (inSun) {
          s += '<path d="M' + (SUN_X - 20) + ' 100 L' + (SUN_X + 20) + ' 100 L' + (SUN_X + 44) + ' ' + GROUND + ' L' + (SUN_X - 44) + ' ' + GROUND + ' Z" fill="#FDE68A" opacity="0.6"/>';
        }

        // the thermometer, standing on the ground at the right edge
        const frac = Math.max(0, Math.min(1, (t - COLD) / (HOT - COLD)));
        const top = 196, bottom = 226;
        const colTop = bottom - (bottom - top) * frac;
        s += '<g>';
        s += '<rect x="332" y="' + top + '" width="12" height="' + (bottom - top) + '" rx="6" fill="#FFFFFF" stroke="#5B21B6" stroke-width="1.8"/>';
        s += '<rect x="335" y="' + colTop.toFixed(1) + '" width="6" height="' + (bottom - colTop).toFixed(1) + '" fill="#DC2626"/>';
        s += '<circle cx="338" cy="' + (bottom + 8) + '" r="9" fill="#DC2626" stroke="#5B21B6" stroke-width="1.8"/>';
        s += '<text x="338" y="' + (top - 6) + '" text-anchor="middle" font-size="8" font-weight="700" fill="#5B21B6">' + esc(api.t({ en: 'thermometer', hi: 'तापमापी' })) + '</text>';
        s += '</g>';

        // the tray of water
        const dx = movedFrom === null ? 0 : (movedFrom - x);
        s += '<g class="sw-hit sw-tray' + (movedFrom === null ? '' : ' sw-slide') + '" data-key="tray" role="button" tabindex="0" style="--dx:' + dx + 'px" aria-label="' + esc(api.t({ en: 'the tray of water', hi: 'पानी की ट्रे' })) + '">';
        s += '<rect class="sw-ring" x="' + trayX + '" y="216" width="76" height="34" rx="7" fill="' + (dark ? '#3F3F46' : '#D6D3D1') + '" stroke="' + (dark ? '#18181B' : '#78716C') + '" stroke-width="2"/>';
        s += '<rect x="' + (trayX + 7) + '" y="222" width="62" height="22" rx="4" fill="#7DD3FC" stroke="#0EA5E9" stroke-width="1.6"/>';
        s += '<path d="M' + (trayX + 14) + ' 234 q7 -5 14 0 q7 5 14 0 q7 -5 14 0" stroke="#0369A1" stroke-width="1.6" fill="none" opacity="0.8"/>';
        s += '<text x="' + (trayX + 38) + '" y="' + (GROUND + 22) + '" text-anchor="middle" font-size="9" font-weight="700" fill="#57534E">' + esc(api.t({ en: 'water', hi: 'पानी' })) + '</text>';
        s += '</g>';

        // the card that states the reading in words
        const pos = inSun ? api.t({ en: 'in the sun', hi: 'धूप में' }) : api.t({ en: 'in the shade', hi: 'छाँव में' });
        const which = dark ? api.t({ en: 'the dark tray', hi: 'गहरी ट्रे' }) : api.t({ en: 'the light tray', hi: 'हल्की ट्रे' });
        s += '<rect x="12" y="286" width="240" height="40" rx="8" fill="#FFFFFF" stroke="#6D28D9" stroke-width="1.8"/>';
        s += '<text x="22" y="303" font-size="9.6" font-weight="700" fill="#4C1D95">' + esc(pos + ', ' + which) + '</text>';
        s += '<text x="22" y="318" font-size="10" font-weight="800" fill="#111827">' + esc(api.t({ en: 'the water reads ' + t + ' °C', hi: 'पानी ' + t + ' °C है' })) + '</text>';

        // the buttons
        s += '<g class="sw-hit" data-key="sun" role="button" tabindex="0"><rect x="12" y="336" width="106" height="30" rx="15" fill="#FEF3C7" stroke="#B45309" stroke-width="2"/><text x="65" y="355" text-anchor="middle" font-size="10.5" font-weight="800" fill="#7C2D12">' + esc(api.t({ en: 'in the sun', hi: 'धूप में रखो' })) + '</text></g>';
        s += '<g class="sw-hit" data-key="shade" role="button" tabindex="0"><rect x="126" y="336" width="116" height="30" rx="15" fill="#DCFCE7" stroke="#3F6212" stroke-width="2"/><text x="184" y="355" text-anchor="middle" font-size="10.5" font-weight="800" fill="#365314">' + esc(api.t({ en: 'in the shade', hi: 'छाँव में रखो' })) + '</text></g>';
        s += '<g class="sw-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से' })) + '"><rect x="250" y="336" width="30" height="30" rx="15" fill="#EDE9FE" stroke="#6D28D9" stroke-width="2"/><path d="M265 343 a8 8 0 1 1 -6.4 3.2" stroke="#6D28D9" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>';

        s += '<text x="14" y="378" font-size="8.8" font-weight="700" fill="#4C1D95">' + esc(api.t({ en: 'Tap the tray to change it from dark to light.', hi: 'ट्रे को छूकर गहरी से हल्की करो।' })) + '</text>';

        return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' +
          esc(api.t({ en: 'A tray of water that can stand in the sun or in the shade of a tree, with a thermometer beside it',
            hi: 'पानी की ट्रे जो धूप में या पेड़ की छाँव में रखी जा सकती है, साथ में तापमापी' })) + '">' + s + '</svg>';
      }

      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { inSun = false; dark = true; movedFrom = null; draw(); api.emit('reset'); return; }
        if (k === 'sun' || k === 'shade') {
          const want = (k === 'sun');
          if (want === inSun) { draw(); return; }
          movedFrom = inSun ? SUN_X : SHADE_X;
          inSun = want;
          draw();
          movedFrom = null;
          api.emit(k);
          api.record(api.t({ en: (inSun ? 'The tray stands in the sun. ' : 'The tray stands in the shade. ') + 'The water reads ' + temp() + ' °C.',
            hi: (inSun ? 'ट्रे धूप में रखी है। ' : 'ट्रे छाँव में रखी है। ') + 'पानी ' + temp() + ' °C है।' }));
          return;
        }
        if (k === 'tray') {
          dark = !dark;
          draw();
          api.emit(dark ? 'tray:dark' : 'tray:light');
          api.record(api.t({ en: 'The tray is now ' + (dark ? 'dark' : 'light') + '. The water reads ' + temp() + ' °C.',
            hi: 'अब ट्रे ' + (dark ? 'गहरी' : 'हल्की') + ' है। पानी ' + temp() + ' °C है।' }));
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
