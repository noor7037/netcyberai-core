// NetCyberAI Labs: पेड़ उगाओ. A tree grows one stage at a time as the child waters it, and each stage shows a
// new thing the tree gives. The interaction is growth: the gift appears only after the stage it belongs to,
// so "what a tree gives" is seen arriving, not listed.
// Config: { stages: [{ gift: {en,hi}, note: {en,hi} }] (3–4), title?: {en,hi} }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const W = 360, H = 430;

  NCA_T.register({
    id: 'ped',
    meta: {
      colour: '#166534',
      tier: 'easy',
      name: { en: 'Grow a tree', hi: 'पेड़ उगाओ' },
      about: { en: 'Water a seed and watch a tree arrive gift by gift: leaves, then shade, then fruit and birds.',
               hi: 'बीज को पानी दो और पेड़ को तोहफ़े-दर-तोहफ़े आते देखो: पत्तियाँ, फिर छाया, फिर फल और पक्षी।' },
      subjects: 'hindi, science',
      config: '{ title: {en,hi}, stages: [{ gift: {en,hi}, note: {en,hi} }] (2-4) }',
      targets: ['water', 'reset'],
      events: ['stage:<n>', 'done', 'reset'],
      notes: 'Each watering is one stage of growth; the gift the tree gives is written on the paper strip and the tree itself grows.',
    },
    css: `
.pd-wrap { display: flex; flex-direction: column; gap: 8px; max-height: 100dvh; overflow: hidden; }
.pd-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.pd-gifts { display: grid; gap: 6px; }
.pd-gift { padding: 8px 12px; border-radius: 12px; background: #E4F3EA; color: #0F766E; font: 700 14px/1.35 var(--font-body, system-ui); }
.pd-btns { display: flex; gap: 10px; }
.pd-btn { flex: 1 1 auto; min-height: 50px; padding: 0 18px; border-radius: 13px; border: 0; font: 800 16px/1 var(--font-display, system-ui); color: #fff; background: linear-gradient(160deg, #22C55E, #0F766E); box-shadow: 0 3px 0 #0b5a54; cursor: pointer; }
.pd-btn.pd-reset { flex: 0 0 auto; background: linear-gradient(160deg, #64748B, #475569); box-shadow: 0 3px 0 #334155; }
.pd-note { min-height: 34px; padding: 8px 12px; border-radius: 12px; font: 700 14px/1.4 var(--font-body, system-ui); background: #FBF1D3; color: #7A4E00; }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (!Array.isArray(c.stages) || c.stages.length < 3 || c.stages.length > 4) e.push('stages: 3 or 4');
      (c.stages || []).forEach((s, i) => {
        if (!s.gift || !s.gift.en || !s.gift.hi) e.push('stage ' + (i + 1) + ': gift needs en and hi');
        if (!s.note || !s.note.en || !s.note.hi) e.push('stage ' + (i + 1) + ': note needs en and hi');
      });
      return e;
    },

    keys(config) {
      const c = config || {};
      const n = (c.stages || []).length;
      return { targets: ['water', 'reset'], events: [...Array.from({ length: n }, (_, i) => 'grown:' + (i + 1)), 'done', 'reset'] };
    },

    demo: {
      title: { en: 'Grow a tree', hi: 'पेड़ उगाओ' },
      stages: [
        { gift: { en: 'a sapling with two leaves', hi: 'दो पत्तों वाला पौधा' }, note: { en: 'It starts small.', hi: 'यह छोटा शुरू होता है।' } },
        { gift: { en: 'shade for us', hi: 'हमारे लिए छाया' }, note: { en: 'Its leaves make shade.', hi: 'इसकी पत्तियाँ छाया बनाती हैं।' } },
        { gift: { en: 'fruit and birds', hi: 'फल और पक्षी' }, note: { en: 'Fruit feeds, branches hold nests.', hi: 'फल खिलाते हैं, डालियाँ घोंसले थामती हैं।' } },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const stages = Array.isArray(c.stages) ? c.stages : [];
      let grown = 0;
      const calm = reducedMotion();
      function chip(key, x, y, w, h, label, mat, ink, fs) {
        const r = Math.round(h / 3.2);
        const face = mat === 'brass' ? 'url(#pd-brass)' : 'url(#pd-card)';
        const edge = mat === 'brass' ? '#7A5810' : '#6B4A22';
        const grain = mat === 'brass'
          ? `<rect x="${x + 5}" y="${y + 3}" width="${w - 10}" height="${Math.max(4, h * 0.22)}" rx="${r / 2}" fill="#FFF3C9" opacity=".45"/><path d="M${x + 10} ${y + h - 7} H${x + w - 10}" stroke="#8A6416" stroke-width="1.6" opacity=".5"/>`
          : `<path d="M${x + 6} ${y + 5} q${w * 0.3} -2 ${w * 0.55} 0 q${w * 0.2} 2 ${w * 0.34} -1" stroke="#7A5227" stroke-width="1.2" fill="none" opacity=".4"/>
             <path d="M${x + 8} ${y + h - 5} q${w * 0.28} 2 ${w * 0.5} 0" stroke="#7A5227" stroke-width="1.2" fill="none" opacity=".35"/>`;
        return `<g class="pd-key" data-key="${esc(key)}" role="button" tabindex="0"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${face}" stroke="${edge}" stroke-width="2.2"/>${grain}<text x="${x + w / 2}" y="${y + h / 2 + (fs || 14) / 3}" font-size="${fs || 14}" font-weight="800" text-anchor="middle" fill="${ink}">${label}</text></g>`;
      }

      function render(animate) {
        const t = grown; // 0..stages.length
        const trunkH = 26 + t * 26;
        const crown = t === 0 ? 0 : 12 + t * 11;
        root.innerHTML = `
          <div class="pd-wrap">
            <svg class="pd-stage" viewBox="0 0 360 430" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(api.t({ en: 'A tree growing in a garden, stage by stage', hi: 'बगीचे में चरण-दर-चरण उगता पेड़' }))}">
              <defs>
                <linearGradient id="pd-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CBE8FA"/><stop offset="1" stop-color="#F3F7E6"/></linearGradient>
                <linearGradient id="pd-soil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8B6034"/><stop offset=".4" stop-color="#6E4A26"/><stop offset="1" stop-color="#4E3218"/></linearGradient>
                <linearGradient id="pd-bark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5E3A1B"/><stop offset=".45" stop-color="#96693A"/><stop offset="1" stop-color="#4B2E14"/></linearGradient>
                <radialGradient id="pd-leaf" cx=".34" cy=".28" r=".85"><stop offset="0" stop-color="#7ED07A"/><stop offset=".6" stop-color="#3E9B4C"/><stop offset="1" stop-color="#1E6B34"/></radialGradient>
                <radialGradient id="pd-mango" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#FFD84F"/><stop offset=".6" stop-color="#F2A227"/><stop offset="1" stop-color="#C2760F"/></radialGradient>
                <linearGradient id="pd-can" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9FD3E8"/><stop offset="1" stop-color="#4C8FAE"/></linearGradient>
                <linearGradient id="pd-seed" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C79A5E"/><stop offset="1" stop-color="#8A6234"/></linearGradient>
                <linearGradient id="pd-card" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E4C48E"/><stop offset=".5" stop-color="#CFA76A"/><stop offset="1" stop-color="#B78B4E"/></linearGradient>
                <linearGradient id="pd-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBE7A8"/><stop offset=".45" stop-color="#D8AC3E"/><stop offset="1" stop-color="#A87C1C"/></linearGradient>
              </defs>
              <rect width="${W}" height="${H}" fill="url(#pd-sky)"/>
              <g opacity=".9"><circle cx="304" cy="70" r="22" fill="#FFE08A"/><circle cx="304" cy="70" r="22" fill="none" stroke="#FFC93C" stroke-width="2"/></g>
              <g fill="#FFFFFF" opacity=".75"><ellipse cx="70" cy="86" rx="34" ry="14"/><ellipse cx="96" cy="80" rx="24" ry="12"/><ellipse cx="244" cy="118" rx="28" ry="12"/></g>
              <rect x="0" y="300" width="360" height="130" fill="url(#pd-soil)"/>
              <path d="M0 300 q60 -10 120 0 t120 0 t120 0 v6 H0 z" fill="#7A5330"/>
              <g stroke="#4F7A33" stroke-width="2.6" stroke-linecap="round" fill="none" opacity=".9">
                <path d="M22 316 q5 -14 0 -22"/><path d="M36 320 q7 -12 2 -20"/><path d="M330 314 q5 -14 0 -22"/><path d="M344 318 q7 -12 2 -20"/>
              </g>
              <g fill="#3C2A16" opacity=".5"><ellipse cx="58" cy="402" rx="10" ry="5"/><ellipse cx="300" cy="418" rx="12" ry="5"/><ellipse cx="196" cy="424" rx="14" ry="6"/></g>
              ${t >= 2 ? `<ellipse cx="240" cy="304" rx="86" ry="16" fill="#2E6B4F" opacity=".22"/>` : ''}
              ${t === 0 ? `<ellipse cx="180" cy="302" rx="26" ry="9" fill="#5B3A1B" opacity=".55"/>
                <ellipse cx="180" cy="296" rx="11" ry="15" fill="url(#pd-seed)" stroke="#6B4B22" stroke-width="1.4" transform="rotate(-16 180 296)"/>
                <path d="M180 284 q-8 -10 -2 -16" stroke="#3E9B4C" stroke-width="2.6" fill="none" stroke-linecap="round"/>` : ''}
              <g id="pd-tree">
                <path d="M${180 - 7 - trunkH * 0.02} 300 L${180 - 5} ${300 - trunkH} L${180 + 5} ${300 - trunkH} L${180 + 7 + trunkH * 0.02} 300 Z" fill="url(#pd-bark)"/>
                <g stroke="#4B2E14" stroke-width="1.4" opacity=".45" fill="none"><path d="M176 392 q6 -${Math.max(8, trunkH * 0.4)} 2 -${Math.max(12, trunkH * 0.7)}"/></g>
                ${t >= 2 ? `<path d="M180 ${300 - trunkH * 0.62} L${180 - crown * 0.62} ${300 - trunkH * 0.92} M180 ${300 - trunkH * 0.55} L${180 + crown * 0.6} ${300 - trunkH * 0.86}" stroke="url(#pd-bark)" stroke-width="${Math.max(6, crown * 0.12)}" stroke-linecap="round" fill="none"/>` : ''}
                ${crown > 0 ? [[0, -0.55, 1], [-0.62, -0.15, 0.66], [0.62, -0.2, 0.62], [-0.3, -0.95, 0.5], [0.34, -0.98, 0.48], [0, -0.1, 0.6]].map(([dx, dy, rs]) =>
                  `<circle cx="${180 + crown * dx}" cy="${300 - trunkH + crown * dy}" r="${crown * rs}" fill="url(#pd-leaf)"/>`).join('') : ''}
                ${t >= 3 ? [[-0.45, -0.35], [0.4, -0.6], [0.05, -0.2], [-0.15, -0.72]].map(([dx, dy]) =>
                  `<g><path d="M${180 + crown * dx} ${300 - trunkH + crown * dy - 9} q3 -8 -4 -12" stroke="#4A3116" stroke-width="2" fill="none" stroke-linecap="round"/>
                  <path d="M${180 + crown * dx} ${300 - trunkH + crown * dy - 9} C${180 + crown * dx + 12} ${300 - trunkH + crown * dy - 6} ${180 + crown * dx + 16} ${300 - trunkH + crown * dy + 10} ${180 + crown * dx} ${300 - trunkH + crown * dy + 26} C${180 + crown * dx - 16} ${300 - trunkH + crown * dy + 10} ${180 + crown * dx - 12} ${300 - trunkH + crown * dy - 6} ${180 + crown * dx} ${300 - trunkH + crown * dy - 9} Z" fill="url(#pd-mango)" stroke="#B26A0B" stroke-width="1.3"/></g>`).join('') : ''}
                ${t >= 3 ? `<g><path d="M${180 + crown * 0.5} ${300 - trunkH * 0.72} q16 -8 30 0 q-14 12 -30 0" fill="#8A6234" stroke="#5B3A1B" stroke-width="1.6"/>
                  <ellipse cx="${180 + crown * 0.5 + 10}" cy="${300 - trunkH * 0.72 + 3}" rx="4" ry="3" fill="#FFFDF9"/><ellipse cx="${180 + crown * 0.5 + 20}" cy="${300 - trunkH * 0.72 + 3}" rx="4" ry="3" fill="#FFFDF9"/></g>
                  <g><path d="M${180 + crown * 1.05} ${300 - trunkH - crown * 0.7} q14 -10 24 -2 q-10 10 -24 2" fill="#2C3E66"/><circle cx="${180 + crown * 1.05 + 22}" cy="${300 - trunkH - crown * 0.72}" r="3" fill="#2C3E66"/></g>` : ''}
              </g>
              <g>
                <path d="M20 296 q-2 -26 22 -26 h20 q16 0 16 16 v10 q0 8 -8 8 H30 q-10 0 -10 -8 z" fill="url(#pd-can)" stroke="#2F6E8C" stroke-width="2"/>
                <path d="M78 282 l26 -12 q4 6 -2 10 l-24 8" fill="url(#pd-can)" stroke="#2F6E8C" stroke-width="2"/>
                <path d="M34 270 q10 -16 26 -12" stroke="#2F6E8C" stroke-width="5" fill="none" stroke-linecap="round"/>
                <g stroke="#5FB4D6" stroke-width="2.4" stroke-linecap="round" opacity=".9"><path d="M106 276 l-6 12"/><path d="M114 280 l-6 12"/><path d="M100 282 l-6 12"/></g>
              </g>
              <g><rect x="12" y="8" width="${28 + Math.round(api.t({ en: 'stage ' + t + ' of ' + stages.length, hi: 'चरण ' + t + ' / ' + stages.length }).length * 7.4)}" height="26" rx="8" fill="#FFFDF9" stroke="#D9CDB4" stroke-width="1.6"/>
                <text x="24" y="26" font-size="13" font-weight="700" fill="#0369A1">${esc(api.t({ en: 'stage ' + t + ' of ' + stages.length, hi: 'चरण ' + t + ' / ' + stages.length }))}</text></g>
              <g transform="rotate(-2 268 320)">
                <path d="M264 344 v-14" stroke="#6B4A22" stroke-width="5"/>
                <rect x="196" y="300" width="144" height="32" rx="5" fill="url(#pd-card)" stroke="#6B4A22" stroke-width="2.2"/>
                <path d="M202 306 q40 -2 74 0" stroke="#7A5227" stroke-width="1.2" fill="none" opacity=".35"/>
                <circle cx="206" cy="316" r="2.4" fill="#5B3A1B"/>
                <text x="268" y="321" font-size="12" font-weight="700" text-anchor="middle" fill="#33230F">${esc(api.t(t > 0 ? stages[t - 1].gift : { en: 'a seed in the soil', hi: 'मिट्टी में एक बीज' }))}</text>
              </g>
              ${chip('water', 16, 376, 200, 42, esc(api.t({ en: 'Water it', hi: 'पानी दो' })), 'brass', '#3B2A14', 15)}
              ${chip('reset', 228, 376, 116, 42, '↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })), 'wood', '#F7E9D2', 14)}
            </svg>
          </div>`;
        if (animate && !calm) {
          const tree = root.querySelector('#pd-tree');
          if (tree && tree.animate) tree.animate([{ transform: 'scale(.92)', transformOrigin: '180px 236px' }, { transform: 'scale(1)' }], { duration: 460, easing: 'cubic-bezier(.2,1.4,.4,1)' });
        }
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reset') { grown = 0; render(false); api.emit('reset'); return; }
        if (grown >= stages.length) { api.toast(api.t({ en: 'The tree is full grown.', hi: 'पेड़ पूरा बड़ा हो गया।' })); return; }
        grown++;
        render(true);
        api.emit('grown:' + grown);
        api.record(api.t({ en: 'Stage ' + grown + ': ' + stages[grown - 1].gift.en, hi: 'चरण ' + grown + ': ' + stages[grown - 1].gift.hi }));
        if (grown === stages.length) { api.celebrate(); api.emit('done'); }
      });

      render(false);
      return { destroy() {} };
    },
  });
})();
