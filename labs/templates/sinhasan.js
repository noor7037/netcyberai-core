// NetCyberAI Labs: पत्थर से सिंहासन. The story of the stone mound that becomes a throne is told by building it:
// each step of the story the child places correctly adds a stone, and the seat only rises when the order is
// right. Ordering is the interaction because the story itself is a thing being built.
// Config: { steps: [{ text: {en,hi} }] (4–6), title?: {en,hi} }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const W = 360, H = 430;
  // the tablets are dealt in a scrambled order, and never open already in the story order
  function dealTray(n) {
    const a = [];
    for (let i = 0; i < n; i++) a.push(i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    let same = true;
    for (let i = 0; i < n; i++) if (a[i] !== i) { same = false; break; }
    if (same && n > 1) { const t = a[0]; a[0] = a[1]; a[1] = t; }
    return a;
  }


  NCA_T.register({
    id: 'sinhasan',
    meta: {
      colour: '#92400E',
      tier: 'medium',
      name: { en: 'Stones into a throne', hi: 'पत्थर से सिंहासन' },
      about: { en: 'The story is built: place each step in order and a stone goes on the mound, until a throne stands in the courtyard.',
               hi: 'कहानी बनती है: हर कदम सही क्रम में रखो और ढेर पर एक पत्थर चढ़ता है, जब तक आँगन में सिंहासन न बन जाए।' },
      subjects: 'hindi',
      config: '{ steps: [{ text: {en,hi} }] (4-6), title?: {en,hi} }',
      targets: ['reset', 'step:<n>'],
      events: ['placed:<n>', 'wrong-order', 'done', 'reset'],
      notes: 'Tap the stone tablets in the order the story happens; a wrong order shakes the tablet and nothing is built.',
    },
    css: `
.sn-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.sn-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.sn-key { cursor: pointer; }
.sn-key text { pointer-events: none; }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (!Array.isArray(c.steps) || c.steps.length < 4 || c.steps.length > 6) e.push('steps: 4 to 6');
      (c.steps || []).forEach((s, i) => {
        if (!s.text || !s.text.en || !s.text.hi) e.push('step ' + (i + 1) + ': text needs en and hi');
        // The tablet carries a few words, not the whole event: the instruction sits above the courtyard and the full
        // sentence stays for the screen reader and the guide.
        // A label is optional - other lanes' sinhasan labs carry none and fall back to the step text - but where one is
        // written it must fit a tablet, so a future lab cannot quietly put a sentence back on a stone.
        if (s.label && (!s.label.en || !s.label.hi)) e.push('step ' + (i + 1) + ': label needs both en and hi');
        else if (s.label && (String(s.label.hi).length > 16 || String(s.label.en).length > 16)) e.push('step ' + (i + 1) + ': label is too long for a tablet (16 characters)');
      });
      return e;
    },

    keys(config) {
      const c = config || {};
      return {
        targets: ['reset', ...(c.steps || []).map((_, i) => 'step:' + i)],
        events: ['placed:*', 'wrong-order', 'done', 'reset'],
      };
    },

    demo: {
      title: { en: 'From stones to a throne', hi: 'पत्थरों से सिंहासन तक' },
      steps: [
        { text: { en: 'A traveller rests on a mound of stones.', hi: 'एक राहगीर पत्थरों के ढेर पर आराम करता है।' } },
        { text: { en: 'He moves one stone away and finds a seat.', hi: 'वह एक पत्थर हटाता है और नीचे एक आसन दिखता है।' } },
        { text: { en: 'People dig and find a throne under the stones.', hi: 'लोग खोदते हैं और पत्थरों के नीचे सिंहासन मिलता है।' } },
        { text: { en: 'The king sits on it and judges with care.', hi: 'राजा उस पर बैठता है और सोच-समझकर न्याय करता है।' } },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const steps = Array.isArray(c.steps) ? c.steps : [];
      let next = 0;
      let shake = -1;
      let tray = dealTray(steps.length);
      const calm = reducedMotion();
      function wrap2(str) {
        const words = String(str).split(' ');
        let a = '', b = '';
        for (const w of words) { if (!a || (a + ' ' + w).length <= 26) a = a ? a + ' ' + w : w; else b = b ? b + ' ' + w : w; }
        return [a, b];
      }
      function chip(key, x, y, w, h, label, mat, ink, fs) {
        const r = Math.round(h / 3.2);
        const face = mat === 'brass' ? 'url(#sn-gold)' : 'url(#sn-wood)';
        const edge = mat === 'brass' ? '#7A5810' : '#6B4A22';
        return `<g class="sn-key" data-key="${esc(key)}" role="button" tabindex="0"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${face}" stroke="${edge}" stroke-width="2.2"/><text x="${x + w / 2}" y="${y + h / 2 + (fs || 14) / 3}" font-size="${fs || 14}" font-weight="800" text-anchor="middle" fill="${ink}">${label}</text></g>`;
      }

      function render(animate) {
        const built = next;
        const stones = [];
        for (let i = 0; i < built; i++) {
          const y = 250 - (i + 1) * 26;
          const w = 152 - i * 9;
          const x = 180 - w / 2;
          stones.push(`<g class="sn-s">
            <path d="M${x} ${y + 6} q4 -8 14 -8 h${w - 26} q10 0 12 8 v22 q-6 6 -14 6 h${-(w - 30)} q-8 0 -12 -6 z" fill="url(#sn-stone)" stroke="#8A7355" stroke-width="1.8"/>
            <path d="M${x + 8} ${y + 4} q${w / 3} -5 ${w - 18} 0" stroke="#EFE4CE" stroke-width="2" opacity=".7" fill="none"/>
            <g fill="#8A7355" opacity=".35"><circle cx="${x + 24}" cy="${y + 20}" r="2.4"/><circle cx="${x + 54}" cy="${y + 24}" r="1.8"/><circle cx="${x + w - 34}" cy="${y + 18}" r="2.2"/></g>
          </g>`);
        }
        const done = built >= steps.length;
        const seatY = 250 - built * 26;
        root.innerHTML = `
          <div class="sn-wrap">
            <svg class="sn-stage" viewBox="0 0 360 430" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(api.t({ en: 'A courtyard where a throne is being built out of stones', hi: 'आँगन में पत्थरों से बनता सिंहासन' }))}">
              <defs>
                <linearGradient id="sn-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6E3C0"/><stop offset="1" stop-color="#E4C79A"/></linearGradient>
                <linearGradient id="sn-stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E6DAC2"/><stop offset=".5" stop-color="#C6B396"/><stop offset="1" stop-color="#9C8A6E"/></linearGradient>
                <linearGradient id="sn-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE38A"/><stop offset=".5" stop-color="#D9A21C"/><stop offset="1" stop-color="#9C6E0A"/></linearGradient>
                <linearGradient id="sn-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C8A97C"/><stop offset="1" stop-color="#8E7048"/></linearGradient>
                <linearGradient id="sn-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E4C48E"/><stop offset=".5" stop-color="#CFA76A"/><stop offset="1" stop-color="#B78B4E"/></linearGradient>
              </defs>
              <rect width="${W}" height="${H}" fill="url(#sn-sky)"/>
              <rect x="0" y="0" width="${W}" height="30" fill="#F3E7CF"/>
              <path d="M0 30 H${W}" stroke="#C6B396" stroke-width="1.4"/>
              <g stroke="#B08F63" stroke-width="2" opacity=".55" fill="none">
                <path d="M0 70 H360"/><path d="M0 120 H360"/><path d="M0 176 H360"/>
                <path d="M60 70 V120"/><path d="M170 120 V176"/><path d="M280 70 V120"/>
              </g>
              <path d="M28 240 q0 -46 34 -46 q34 0 34 46 z" fill="#A9834F" opacity=".26"/><path d="M264 240 q0 -46 34 -46 q34 0 34 46 z" fill="#A9834F" opacity=".26"/>
              <g transform="translate(120,0)">
                <path d="M180 34 v26" stroke="#6B4622" stroke-width="3"/>
                <path d="M164 34 h32 l-6 22 h-20 z" fill="url(#sn-gold)" stroke="#7A5810" stroke-width="1.8"/>
                <ellipse cx="180" cy="56" rx="10" ry="3" fill="#FFE38A" opacity=".8"/>
                <path d="M164 34 q16 8 32 0" stroke="#7A5810" stroke-width="1.4" fill="none"/>
              </g>
              <g>
                <path d="M60 96 h56 v44 h-56 z" fill="#8A6A45" opacity=".35"/>
                <path d="M62 98 h52 v40 h-52 z" fill="#2A1F12" opacity=".72"/>
                <path d="M62 98 h52 v7 h-52 z" fill="#120C06" opacity=".55"/>
                <path d="M62 98 h7 v40 h-7 z" fill="#120C06" opacity=".45"/>
                <path d="M62 131 h52 v7 h-52 z" fill="#C6B396" opacity=".22"/>
                <path d="M60 140 h56 v4 h-56 z" fill="#8A6A45" opacity=".55"/>
                <path d="M88 106 q10 0 10 12 q0 12 -10 12 q-10 0 -10 -12 q0 -12 10 -12 z" fill="url(#sn-gold)" stroke="#7A5810" stroke-width="1.2"/>
                <path d="M80 122 q8 6 16 0" stroke="#7A5810" stroke-width="1.2" fill="none"/>
              </g>
              <g>
                <rect x="238" y="92" width="46" height="4" rx="2" fill="#6B4622"/>
                <circle cx="240" cy="94" r="3" fill="#8A6A45"/><circle cx="282" cy="94" r="3" fill="#8A6A45"/>
                <path d="M242 96 h38 v40 q-6 6 -12 0 q-6 6 -13 0 q-6 6 -13 0 z" fill="#B4653A" stroke="#7C3F22" stroke-width="1.6"/>
                <path d="M250 100 v34" stroke="#9C4E2A" stroke-width="1.6" opacity=".7" fill="none"/>
                <path d="M264 100 v34" stroke="#9C4E2A" stroke-width="1.6" opacity=".7" fill="none"/>
                <path d="M277 100 v32" stroke="#9C4E2A" stroke-width="1.6" opacity=".55" fill="none"/>
                <path d="M243 120 h36" stroke="#E8B93A" stroke-width="2" opacity=".55" fill="none"/>
              </g>
              <rect x="0" y="250" width="360" height="180" fill="url(#sn-floor)"/>
              <g stroke="#6F5734" stroke-width="1.8" opacity=".5" fill="none"><path d="M0 286 H360"/><path d="M0 322 H360"/><path d="M90 250 V286"/><path d="M240 250 V286"/><path d="M160 286 V322"/></g>
              <ellipse cx="180" cy="252" rx="110" ry="11" fill="#4F3A20" opacity=".25"/>
              ${built === 0 ? `<g>
                <ellipse cx="180" cy="252" rx="74" ry="9" fill="#3F2C16" opacity=".32"/>
                <path d="M118 232 L242 232 L236 250 L124 250 Z" fill="url(#sn-stone)" stroke="#8A7355" stroke-width="2"/>
                <rect x="118" y="220" width="124" height="14" rx="2" fill="#E6DAC2" stroke="#8A7355" stroke-width="2"/>
                <path d="M122 224 h116" stroke="#FBF3DF" stroke-width="2.4" opacity=".8" fill="none"/>
                <g fill="#8A7355" opacity=".38"><circle cx="140" cy="240" r="2.6"/><circle cx="176" cy="244" r="2"/><circle cx="212" cy="239" r="2.4"/><circle cx="226" cy="245" r="1.8"/></g>
                <path d="M124 250 h112" stroke="#6F5734" stroke-width="2.4" opacity=".55"/>
              </g>` : ''}
              ${stones.join('')}
              ${done ? `<g>
                <path d="M112 ${seatY - 8} v-88 q0 -22 68 -22 q68 0 68 22 v88 z" fill="url(#sn-gold)" stroke="#7A5810" stroke-width="2"/>
                <path d="M126 ${seatY - 16} v-74 q0 -16 54 -16 q54 0 54 16 v74 z" fill="#E8B93A" opacity=".55"/>
                <circle cx="180" cy="${seatY - 96}" r="13" fill="#E8B93A" stroke="#7A5810" stroke-width="1.8"/>
                <g stroke="#7A5810" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".9">
                  <path d="M180 ${seatY - 110} v-6"/><path d="M170 ${seatY - 106} l-5 -5"/><path d="M190 ${seatY - 106} l5 -5"/>
                  <path d="M172 ${seatY - 98} h-5"/><path d="M188 ${seatY - 98} h5"/>
                </g>
                <circle cx="176" cy="${seatY - 97}" r="1.8" fill="#5B3A1B"/><circle cx="184" cy="${seatY - 97}" r="1.8" fill="#5B3A1B"/>
                <rect x="88" y="${seatY - 52}" width="18" height="44" rx="6" fill="url(#sn-gold)" stroke="#7A5810" stroke-width="1.6"/>
                <rect x="254" y="${seatY - 52}" width="18" height="44" rx="6" fill="url(#sn-gold)" stroke="#7A5810" stroke-width="1.6"/>
                <rect x="96" y="${seatY - 10}" width="168" height="14" rx="4" fill="url(#sn-gold)" stroke="#7A5810" stroke-width="1.8"/>
                <g>
                  <path d="M158 ${seatY - 12} q22 -40 44 0 z" fill="#7C2D12"/>
                  <path d="M180 ${seatY - 34} q12 0 12 12 q0 12 -12 12 q-12 0 -12 -12 q0 -12 12 -12 z" fill="#D9A06B" stroke="#A9764A" stroke-width="1.2"/>
                  <path d="M168 ${seatY - 40} h24 l-4 -9 h-16 z" fill="#E8B93A" stroke="#7A5810" stroke-width="1.4"/>
                  <circle cx="175" cy="${seatY - 22}" r="1.7" fill="#3B2A14"/><circle cx="185" cy="${seatY - 22}" r="1.7" fill="#3B2A14"/>
                  <path d="M175 ${seatY - 16} q5 4 10 0" stroke="#8A4B2A" stroke-width="1.8" fill="none" stroke-linecap="round"/>
                </g>
              </g>` : ''}
              <text x="10" y="21" font-size="15" font-weight="700" fill="#7A4E00">${esc(api.t({ en: 'stones placed ' + built + ' of ' + steps.length, hi: 'पत्थर ' + built + ' / ' + steps.length }))}</text>
              ${chip('reset', 272, 2, 80, 27, '↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })), 'wood', '#F7E9D2', 16)}
              <text x="180" y="54" font-size="15" font-weight="700" text-anchor="middle" fill="#6B4622">${esc(api.t({ en: 'Tap the tablets in story order', hi: 'पत्थरों को कहानी के क्रम में छुओ' }))}</text>
              ${tray.map((i, pos) => {
                const st = steps[i];
                const col = pos % 2, row = Math.floor(pos / 2);
                const x = 12 + col * 172, y = 286 + row * 46;
                const label = api.t(st.label || st.text);
                const done = i < built, wrong = shake === i;
                return `<g class="sn-key" data-key="step:${i}" role="button" tabindex="0">
                  <path d="M${x} ${y + 4} q3 -5 10 -5 h150 q7 0 9 5 v34 q-2 5 -9 5 H${x + 10} q-7 0 -10 -5 z" fill="url(#sn-stone)" stroke="${done ? '#0F766E' : (wrong ? '#B42318' : '#8A7355')}" stroke-width="2"/>
                  <path d="M${x + 8} ${y + 3} q60 -4 130 0" stroke="#EFE4CE" stroke-width="1.8" opacity=".7" fill="none"/>
                  <text x="${x + 84}" y="${y + 27}" font-size="15" font-weight="700" text-anchor="middle" fill="${done ? '#0B4F4A' : '#33230F'}">${esc(label)}</text>
                </g>`;
              }).join('')}
            </svg>
          </div>`;
        if (animate && !calm) {
          const el = root.querySelector('.sn-s:last-of-type');
          if (el && el.animate) el.animate([{ transform: 'translateY(-18px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 360, easing: 'cubic-bezier(.2,1.3,.4,1)' });
        }
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reset') { next = 0; shake = -1; tray = dealTray(steps.length); render(false); api.emit('reset'); return; }
        if (!key.startsWith('step:')) return;
        const i = +key.slice(5);
        if (i < next) return;
        if (i === next) {
          next++;
          shake = -1;
          render(true);
          api.emit('placed:' + i);
          api.record(api.t({ en: 'Placed step ' + next, hi: 'कदम ' + next + ' लगाया' }));
          if (next === steps.length) { api.celebrate(); api.emit('done'); }
        } else {
          shake = i;
          render(false);
          api.toast(api.t({ en: 'That happens later. What comes first?', hi: 'वह बाद में होता है। पहले क्या आता है?' }));
          api.emit('wrong-order');
        }
      });

      render(false);
      return { destroy() {} };
    },
  });
})();
