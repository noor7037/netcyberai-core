// NetCyberAI Labs: the turn measurer. A real paper protractor lies on a wooden table with two wooden rulers joined by a
// brass screw at its centre: one ruler stays still and the other swings round in eighths of a full turn, so an angle is
// met as an amount of turning: 45 degrees is one eighth, 90 is two eighths and a quarter turn.
// Config: { step: 45, start: 0 }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  NCA_T.register({
    meta: {
      colour: '#B45309',
      tier: 'mid',
      name: { en: 'Measure an angle', hi: 'कोण नापो' },
      about: { en: 'Two wooden rulers are joined by a brass screw: one stays still, the other swings round, and the paper protractor behind them turns the turn into degrees. A quarter turn is 90 degrees, half is 180.', hi: 'दो लकड़ी की पट्टियाँ पीतल के पेंच से जुड़ी हैं: एक टिकी रहती है, दूसरी घूमती है, और पीछे का काग़ज़ का चाँदा उस घुमाव को अंशों में बदल देता है। चौथाई घुमाव 90 अंश है, आधा 180।' },
      subjects: 'maths 4-8 (angles, turning, degrees)',
      config: "{ step: 45, start: 0 }",
      targets: ['add', 'sub', 'reset', 'arm'],
      events: ['measured:45', 'measured:90', 'measured:180', 'quarter-turn', 'half-turn', 'full-turn', 'reset'],
      notes: 'The arm angle, the protractor mark and the degrees readout are all computed from the same turn count, so the picture is the angle and cannot drift from the number.',
    },
    id: 'anglemeasure',
    css: `
.am-wrap { display: flex; flex-direction: column; gap: 8px; height: 100%; min-height: 0; }
.am-stage { width: 100%; flex: 1 1 0; height: 0; min-height: 0; display: block; border-radius: 18px; background: linear-gradient(180deg,#FFFDF9 0%,#F4EEE3 62%,#E9DFCE 100%); box-shadow: inset 0 1px 0 #fff, 0 2px 12px rgba(6,18,51,.08); }
.am-arm { transition: transform .45s cubic-bezier(.4,.05,.2,1); transform-box: view-box; }
.am-row { display: flex; gap: 8px; flex-wrap: wrap; }
.am-btn { min-height: 46px; flex: 1 1 auto; padding: 0 14px; border-radius: 12px; border: 0; font: 800 15px/1 var(--font-display, system-ui); color: #fff; background: linear-gradient(160deg,#0F766E,#115E59); box-shadow: 0 3px 0 #0b4f4a; cursor: pointer; }
.am-btn.am-b { background: linear-gradient(160deg,#B45309,#92400E); box-shadow: 0 3px 0 #6b2f08; }
.am-btn:disabled { opacity: .45; box-shadow: none; }
.am-read { font: 800 17px/1.3 var(--font-display, system-ui); color: var(--ink,#1C1B1A); margin: 0; }
@media (prefers-reduced-motion: reduce) { .am-arm { transition: none; } }
`,
    validate(c) {
      const e = [], k = c || {};
      if (k.step != null && (360 % k.step !== 0 || k.step < 5 || k.step > 180)) e.push('step must divide 360 and be between 5 and 180');
      if (k.start != null && (!Number.isInteger(k.start) || k.start < 0 || k.start >= 360 || k.start % (k.step || 45) !== 0)) e.push('start must be a whole multiple of step, below 360');
      return e;
    },
    keys(c) {
      const k = c || {}, step = k.step || 45;
      const n = 360 / step;
      return { targets: ['add', 'sub', 'reset'],
               events: [...Array.from({ length: n }, (_, i) => 'measured:' + (i + 1) * step), 'half-turn', 'quarter-turn', 'full-turn', 'reset'] };
    },
    demo: { step: 45, start: 0 },
    mount(root, config, api) {
      const k = config || {};
      const step = k.step || 45;
      const parts = 360 / step;
      let deg = k.start || 0;
      const W = 370, H = 430, cx = 185, cy = 196, R = 150;

      // A wooden ruler, drawn lying along +x from the hinge and turned into place.
      function ruler(len, wide) {
        const marks = [];
        for (let i = 1; i < 12; i++) {
          const x = 22 + (len - 34) * i / 12;
          marks.push(`<line x1="${x.toFixed(1)}" y1="${(-wide / 2 + 3).toFixed(1)}" x2="${x.toFixed(1)}" y2="${(-wide / 2 + (i % 3 === 0 ? 9 : 6)).toFixed(1)}" stroke="#7A4B22" stroke-width="1" opacity=".55"/>`);
        }
        return `<rect x="0" y="${-wide / 2}" width="${len}" height="${wide}" rx="4" fill="url(#am-wood)" stroke="#8A5A2B" stroke-width="1"/>
          <rect x="0" y="${-wide / 2}" width="${len}" height="2.5" rx="1.2" fill="#C79A6B" opacity=".8"/>
          ${marks.join('')}`;
      }

      function plaques() {
        const items = [['add', { en: '+ one eighth', hi: '+ एक आठवाँ' }], ['sub', { en: '− one eighth', hi: '− एक आठवाँ' }], ['reset', { en: 'Back to 0°', hi: '0° पर लौटो' }]];
        const w = 114, h = 48, gap = 6, x0 = 8, y = 372;
        return items.map(([key, label], i) => {
          const x = x0 + i * (w + gap);
          const off = (key === 'add' && deg >= 360) || (key === 'sub' && deg <= 0);
          const hot = key === 'add' ? '#0F766E' : key === 'sub' ? '#B45309' : '#4A4642';
          return `<g class="am-plaque" data-key="${key}" role="button" tabindex="0" aria-label="${esc(api.t(label))}"${off ? ' opacity=".45"' : ''}>
            <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="#FFFDF9" stroke="${hot}" stroke-width="2.2"/>
            <text x="${x + w / 2}" y="${y + 30}" font-size="15" font-weight="800" text-anchor="middle" fill="${hot}">${esc(api.t(label))}</text>
          </g>`;
        }).join('');
      }

      function render() {
        const ticks = [], labels = [];
        for (let i = 0; i < parts; i++) {
          const a = (i * step - 90) * Math.PI / 180;
          const r0 = R - (i % 2 === 0 ? 14 : 8);
          ticks.push(`<line x1="${(cx + Math.cos(a) * r0).toFixed(1)}" y1="${(cy + Math.sin(a) * r0).toFixed(1)}" x2="${(cx + Math.cos(a) * R).toFixed(1)}" y2="${(cy + Math.sin(a) * R).toFixed(1)}" stroke="#B9B2A6" stroke-width="${i % 2 === 0 ? 1.8 : 1.1}"/>`);
        }
        for (let d = 0; d <= 360; d += 90) {
          const a = (d - 90) * Math.PI / 180, rr = R - 34;
          labels.push(`<text x="${(cx + Math.cos(a) * rr).toFixed(1)}" y="${(cy + Math.sin(a) * rr + 5).toFixed(1)}" font-size="14" text-anchor="middle" fill="#8C8578">${d}°</text>`);
        }
        // The wedge of paper the moving ruler has swept, drawn as a real folded paper fan between the two arms.
        const ar = (deg - 90) * Math.PI / 180;
        const ex = cx + Math.cos(ar) * (R - 6), ey = cy + Math.sin(ar) * (R - 6);
        const big = deg > 180 ? 1 : 0;
        const wedge = deg === 0 ? '' : `<path d="M${cx} ${cy} L${cx} ${cy - (R - 6)} A${R - 6} ${R - 6} 0 ${big} 1 ${ex.toFixed(1)} ${ey.toFixed(1)} Z" fill="#E8702A" opacity=".16" stroke="#E8702A" stroke-width="1.2" stroke-dasharray="4 3"/>`;
        root.innerHTML = `<div class="am-wrap">
          <svg class="am-stage" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(api.t({ en: 'Two wooden rulers joined by a brass screw, opening on a paper protractor', hi: 'पीतल के पेंच से जुड़ी दो लकड़ी की पट्टियाँ, कागज़ के चाँदे पर खुलती हुई' }))}">
            <defs>
              <linearGradient id="am-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E3B27E"/><stop offset=".5" stop-color="#D19B60"/><stop offset="1" stop-color="#B57C42"/></linearGradient>
              <linearGradient id="am-table" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3E7D3"/><stop offset="1" stop-color="#E4D2B6"/></linearGradient>
              <radialGradient id="am-paper" cx=".5" cy=".42" r=".68"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#FBF7EF"/></radialGradient>
            </defs>
            <rect x="0" y="0" width="${W}" height="${H}" fill="url(#am-table)"/>
            <g opacity=".32" stroke="#C9AE85" stroke-width="1.1">
              <path d="M0 52 H${W}"/><path d="M0 120 H${W}"/><path d="M0 300 H${W}"/><path d="M0 396 H${W}"/>
            </g>
            <circle cx="${cx}" cy="${cy}" r="${R + 26}" fill="url(#am-paper)" stroke="#E7E1D6" stroke-width="1.5"/>
            <circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#CFC7B8" stroke-width="1.5"/>
            ${ticks.join('')}
            ${labels.join('')}
            ${wedge}
            <g class="am-arm" style="transform: translate(${cx}px, ${cy}px) rotate(-90deg)">${ruler(R - 6, 26)}</g>
            <g class="am-arm" data-arm="move" style="transform: translate(${cx}px, ${cy}px) rotate(${deg - 90}deg)">${ruler(R - 6, 26)}</g>
            <circle cx="${cx}" cy="${cy}" r="9" fill="#C9A227" stroke="#8A6D14" stroke-width="1.5"/>
            <circle cx="${cx}" cy="${cy}" r="3.4" fill="#8A6D14"/>
            <text x="${cx}" y="34" font-size="30" font-weight="700" text-anchor="middle" fill="#C2410C">${deg}°</text>
            <text x="${cx + 92}" y="34" font-size="14" text-anchor="start" fill="#8C8578">${esc(api.t({ en: 'degrees', hi: 'डिग्री' }))}</text>
            <rect x="14" y="46" width="${W - 28}" height="22" rx="8" fill="#FFFDF9" opacity=".92"/>
            <text x="${cx}" y="61" font-size="13" text-anchor="middle" fill="#4A4642" role="status">${esc(api.t({ en: deg + ' degrees is ' + (deg / step) + ' of ' + parts + ' equal parts of a full turn', hi: deg + ' डिग्री, पूरे घुमाव के ' + parts + ' बराबर हिस्सों में से ' + (deg / step) }))}</text>
            ${plaques()}
          </svg>
        </div>`;
      }
      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.getAttribute('data-key');
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'add' && deg < 360) { deg += step; api.emit('measured:' + deg); if (deg === 90) api.emit('quarter-turn'); if (deg === 180) api.emit('half-turn'); if (deg === 360) api.emit('full-turn'); }
        else if (key === 'sub' && deg > 0) { deg -= step; api.emit('measured:' + deg); }
        else if (key === 'reset') { deg = 0; api.emit('reset'); }
        api.record(api.t({ en: 'Measured ' + deg + ' degrees', hi: deg + ' डिग्री नापा' }));
        render();
      });
      render();
      return { destroy() {} };
    },
  });
})();
