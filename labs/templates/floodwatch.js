// NetCyberAI Labs: a river in the rains, drawn as one tall scene. The rain notches fill the river, the level gauge
// climbs, and once the water passes the bank line it spreads over the plain and reaches the houses. The embankment,
// while it is up, holds the water in the channel. The child reads the gauge and raises the warning flag before the
// water crosses the bank. Every control is a drawn object inside the scene.
// Config: { rain: 1-3, embankment: boolean }
(function () {
  const { esc } = window.NCA_LIB;
  const SKY = '#0369A1', PLUM = '#6D28D9', BLUSH = '#B42318', TEAL = '#0F766E';
  const W = 370, H = 385;
  const BANK = 236, BED = 300;                 // the channel: bank line at the top, bed at the bottom
  const PLAIN_TOP = BANK + 6;

  NCA_T.register({
    id: 'floodwatch',
    meta: {
      colour: "#B42318",
      tier: "mid",
      name: { en: "Flood watch", hi: "बाढ़ पर नज़र" },
      about: { en: "Set the rain, read the level gauge and raise the flag before the water crosses the bank line; an embankment holds it back.", hi: "बारिश सेट करो, स्तर का पैमाना पढ़ो और पानी किनारे की रेखा पार करने से पहले झंडा उठाओ; बाँध उसे रोकता है।" },
      subjects: "evs 5 (floods, rivers), geography 6-8",
      config: "{ rain: 1-3, embankment: boolean }",
      targets: ["slider:rain", "toggle:bank", "flag", "reset"],
      events: ["rain-up", "rain-down", "bank-up", "bank-down", "warned", "flooded", "safe", "reset"],
      notes: "The water spreads over the plain only when it is above the bank line and no embankment is up, so the flag and the embankment are two different answers to the same danger.",
    },
    css: `
.fw-hit { cursor: pointer; }
.fw-hit:focus-visible .fw-plate { stroke: #02CFF9; stroke-width: 4; }
.fw-water { transition: height .45s ease, y .45s ease, opacity .3s; }
.fw-rain { animation: fw-fall 1.1s linear infinite; }
@keyframes fw-fall { 0% { transform: translateY(-6px); opacity: 0; } 30% { opacity: 1; } 100% { transform: translateY(16px); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .fw-water { transition: none; } .fw-rain { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.rain != null && ![1, 2, 3].includes(c.rain)) e.push('rain must be 1, 2 or 3');
      if (c.embankment != null && typeof c.embankment !== 'boolean') e.push('embankment must be true or false');
      return e;
    },

    keys() {
      return { targets: ['slider:rain', 'toggle:bank', 'flag', 'reset'],
        events: ['rain-up', 'rain-down', 'bank-up', 'bank-down', 'warned', 'flooded', 'safe', 'reset'] };
    },

    demo: { rain: 2, embankment: false },

    mount(root, config, api) {
      const c = config || {};
      let rain = [1, 2, 3].includes(c.rain) ? c.rain : 2;
      let bank = !!c.embankment, flag = false, warned = false;
      const level = () => Math.min(1, 0.18 + rain * 0.26);         // 0..1 of the channel depth
      const waterTop = () => BED - Math.round((BED - BANK + 44) * level());
      const over = () => Math.max(0, waterTop() < BANK - 4 ? (BANK - 4 - waterTop()) : 0);   // how far above the bank
      const flooded = () => over() > 0 && !bank;

      function brass(x, y, w, h, r) {
        return '<rect class="fw-plate" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (r || 3) + '" fill="url(#fwBrass)" stroke="#8A6B2A" stroke-width="2"/>' +
          '<path d="M' + (x + 2) + ' ' + (y + 2.5) + ' H' + (x + w - 2) + '" stroke="#FFF6D8" stroke-width="1.3" opacity=".85"/>';
      }
      function wood(x, y, w, h) {
        return '<rect class="fw-plate" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4" fill="url(#fwWood)" stroke="#7A4A1E" stroke-width="2"/>' +
          '<path d="M' + (x + 2) + ' ' + (y + 5) + ' h' + (w - 4) + ' M' + (x + 2) + ' ' + (y + 11) + ' h' + (w - 4) + '" stroke="#8A5A2A" stroke-width="1" opacity=".45"/>';
      }

      function scene() {
        const wt = waterTop(), ov = over(), fl = flooded();
        let s = '<defs>';
        s += '<linearGradient id="fwSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCE9F6"/><stop offset="1" stop-color="#FFFDF9"/></linearGradient>';
        s += '<linearGradient id="fwWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FB6DD"/><stop offset="1" stop-color="#2F6E9B"/></linearGradient>';
        s += '<linearGradient id="fwBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6DFA4"/><stop offset=".45" stop-color="#DFBE6E"/><stop offset="1" stop-color="#B98F3F"/></linearGradient>';
        s += '<linearGradient id="fwWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCA968"/><stop offset="1" stop-color="#B0743A"/></linearGradient>';
        s += '</defs>';
        s += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#fwSky)"/>';
        // rain clouds, one more for each step of rain
        for (let i = 0; i < rain; i++) {
          const cx = 60 + i * 60, cy = 34 + (i % 2) * 10;
          s += '<g class="fw-rain"><ellipse cx="' + cx + '" cy="' + cy + '" rx="30" ry="15" fill="#9FB3C8"/><ellipse cx="' + (cx - 18) + '" cy="' + (cy + 4) + '" rx="18" ry="11" fill="#B4C4D4"/><ellipse cx="' + (cx + 18) + '" cy="' + (cy + 4) + '" rx="20" ry="12" fill="#B4C4D4"/>';
          for (let r = 0; r < 4; r++) s += '<path d="M' + (cx - 18 + r * 12) + ' ' + (cy + 16) + ' l-3 12" stroke="' + SKY + '" stroke-width="2.4" stroke-linecap="round" opacity=".75"/>';
          s += '</g>';
        }
        // the hills the river comes from
        s += '<path d="M0 150 L62 84 L124 150 L182 104 L232 150 Z" fill="#D8CDB4"/>';
        s += '<path d="M0 150 L370 150 L370 176 L0 176 Z" fill="#EDE5D2"/>';
        // the plain with its two houses, drawn before the water so the water can cover their feet
        s += '<path d="M0 ' + PLAIN_TOP + ' L370 ' + PLAIN_TOP + ' L370 ' + H + ' L0 ' + H + ' Z" fill="#E7DFC9"/>';
        // the channel and the bank line
        s += '<path d="M0 ' + BANK + ' L370 ' + BANK + ' L370 ' + BED + ' L0 ' + BED + ' Z" fill="#D9C9A8"/>';
        s += '<text x="332" y="' + (BANK - 8) + '" text-anchor="end" font-size="10.5" font-weight="800" fill="#6f6a5e">' + esc(api.t({ en: 'bank line', hi: 'किनारे की रेखा' })) + '</text>';
        // the river water
        s += '<rect class="fw-water" x="0" y="' + wt + '" width="' + W + '" height="' + (BED - wt) + '" fill="url(#fwWater)"/>';
        s += '<path d="M0 ' + wt + ' Q92 ' + (wt - 5) + ' 185 ' + wt + ' T370 ' + wt + '" fill="none" stroke="#CFE8FA" stroke-width="2.6" opacity=".9"/>';
        // flood water over the plain when it is over the bank and no embankment holds it
        if (ov > 0) {
          const fh = Math.min(H - 16, BANK + 8 + ov * 2.4);
          s += '<rect class="fw-water" x="0" y="' + BANK + '" width="' + W + '" height="' + (fh - BANK) + '" fill="#7FB6DD" opacity="' + (bank ? '0' : '.62') + '"/>';
        }
        [[46, 276], [126, 306]].forEach((hs) => {
          const hx = hs[0], hy = hs[1];
          s += '<rect x="' + hx + '" y="' + hy + '" width="46" height="34" rx="3" fill="#F4EEE2" stroke="#8A7A5C" stroke-width="2"/>';
          s += '<path d="M' + (hx - 5) + ' ' + hy + ' l28 -18 l28 18 z" fill="' + PLUM + '" stroke="#4b1f8a" stroke-width="1.6"/>';
          s += '<rect x="' + (hx + 8) + '" y="' + (hy + 10) + '" width="10" height="10" fill="' + SKY + '" opacity=".45"/>';
          s += '<rect x="' + (hx + 26) + '" y="' + (hy + 18) + '" width="12" height="16" rx="1" fill="#8a6a4a"/>';
        });
        // the embankment, drawn as a wall of stakes and boards along the bank
        if (bank) {
          s += '<rect x="0" y="' + (BANK - 12) + '" width="' + W + '" height="16" rx="2" fill="#B98F3F" stroke="#7A5A18" stroke-width="2"/>';
          for (let i = 0; i < 12; i++) s += '<path d="M' + (14 + i * 31) + ' ' + (BANK - 12) + ' v16" stroke="#8A6B2A" stroke-width="1.6" opacity=".6"/>';
        }
        s += '<path d="M0 ' + BANK + ' L370 ' + BANK + '" stroke="#6f6a5e" stroke-width="2.6" stroke-dasharray="9 7" opacity=".85"/>';
        // the level gauge, a wooden-framed tube on the right
        s += wood(330, BANK - 6, 26, BED - BANK + 30);
        s += '<rect x="333" y="' + (BED + 22 - Math.round((BED - BANK + 22) * level())) + '" width="20" height="' + Math.round((BED - BANK + 22) * level()) + '" rx="3" fill="url(#fwWater)"/>';
        s += '<path d="M330 ' + (BANK - 2) + ' h26" stroke="' + BLUSH + '" stroke-width="2.6"/>';
        s += '<text x="343" y="' + (BANK - 10) + '" text-anchor="middle" font-size="9.5" font-weight="800" fill="' + BLUSH + '">!</text>';
        // the rain notches
        s += '<text x="252" y="86" text-anchor="middle" font-size="10.5" font-weight="700" fill="#4a463d">' + esc(api.t({ en: 'rain', hi: 'बारिश' })) + '</text>';
        for (let i = 1; i <= 3; i++) {
          const gx = 232 + (i - 1) * 26, onNow = rain === i;
          s += '<g class="fw-hit" data-key="slider:rain" data-val="' + i + '" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'rain ' + i, hi: 'बारिश ' + i })) + '">';
          s += brass(gx, 92, 22, 26, 3);
          s += '<text x="' + (gx + 11) + '" y="110" text-anchor="middle" font-size="10" font-weight="800" fill="' + (onNow ? '#5A4110' : '#3E2C10') + '">' + i + '</text>';
          s += '</g>';
        }
        // the embankment lever
        s += '<g class="fw-hit" data-key="toggle:bank" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'raise or lower the embankment', hi: 'बाँध उठाओ या गिराओ' })) + '">';
        s += brass(96, 92, 96, 26, 4);
        s += '<path d="M104 105 h18 M113 96 v18" stroke="' + (bank ? '#5A4110' : '#8A6B2A') + '" stroke-width="2.8"/>';
        s += '<text x="152" y="110" text-anchor="middle" font-size="10.5" font-weight="800" fill="#3E2C10">' + esc(api.t(bank ? { en: 'bank up', hi: 'बाँध लगा' } : { en: 'no bank', hi: 'बाँध नहीं' })) + '</text>';
        s += '</g>';
        // the warning flag, on its pole by the houses
        s += '<g class="fw-hit" data-key="flag" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'raise the warning flag', hi: 'चेतावनी का झंडा उठाओ' })) + '">';
        s += '<rect x="248" y="296" width="5" height="66" fill="#8a6a4a"/>';
        s += flag ? '<path d="M253 300 l34 12 l-34 12 z" fill="' + BLUSH + '" stroke="#7d1a12" stroke-width="1.4"/>'
          : '<path d="M253 344 l30 10 l-30 10 z" fill="#B9AC90" stroke="#8A7A5C" stroke-width="1.4"/>';
        s += '<text x="252" y="376" text-anchor="middle" font-size="9.5" font-weight="800" fill="#4a463d">' + esc(api.t(flag ? { en: 'flag up', hi: 'झंडा ऊपर' } : { en: 'flag down', hi: 'झंडा नीचे' })) + '</text>';
        s += '</g>';
        // the drawn start-again plaque
        s += '<g class="fw-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += wood(288, 10, 64, 26);
        s += '<text x="320" y="28" text-anchor="middle" font-size="11.5" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text>';
        s += '</g>';
        if (fl) s += '<text x="185" y="' + (PLAIN_TOP + 26) + '" text-anchor="middle" font-size="12" font-weight="800" fill="#7d1a12">' + esc(api.t({ en: 'the water is over the bank', hi: 'पानी किनारे से ऊपर आ गया' })) + '</text>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A river in the rain with a level gauge, houses on the plain and an embankment', hi: 'बारिश में नदी, स्तर का पैमाना, मैदान के घर और बाँध' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div class="fw-wrap" style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      function check() {
        if (flooded() && !warned) { warned = true; api.emit('flooded'); api.nudge({ en: 'The water is over the bank line. Raise the flag to warn the houses, or put the embankment up.', hi: 'पानी किनारे की रेखा से ऊपर है। घरों को चेताने के लिए झंडा उठाओ, या बाँध लगाओ।' }); }
        if (!flooded() && warned) { warned = false; api.emit('safe'); }
      }
      draw();
      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { rain = [1, 2, 3].includes(c.rain) ? c.rain : 2; bank = !!c.embankment; flag = false; warned = false; draw(); api.emit('reset'); return; }
        if (k === 'slider:rain') {
          if (!api.allowed('slider:rain')) { api.nudge('slider:rain'); return; }
          const v = Number(g.dataset.val);
          api.emit(v > rain ? 'rain-up' : 'rain-down'); rain = v; draw(); check(); return;
        }
        if (k === 'toggle:bank') {
          if (!api.allowed('toggle:bank')) { api.nudge('toggle:bank'); return; }
          bank = !bank; api.emit(bank ? 'bank-up' : 'bank-down');
          api.record(api.t(bank ? { en: 'Embankment up: the water stays in the channel.', hi: 'बाँध लगा: पानी धारा में रहता है।' } : { en: 'Embankment down: the water can spread over the plain.', hi: 'बाँध हटा: पानी मैदान पर फैल सकता है।' }));
          draw(); check(); return;
        }
        if (k === 'flag') {
          if (!api.allowed('flag')) { api.nudge('flag'); return; }
          flag = !flag; if (flag) { api.emit('warned'); api.record(api.t({ en: 'Flag up: the houses are warned.', hi: 'झंडा ऊपर: घरों को चेतावनी मिल गई।' })); }
          draw(); return;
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
