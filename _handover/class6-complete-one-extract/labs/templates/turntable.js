// NetCyberAI Labs: the turning mat. A child stands on a chalk mat in a courtyard and turns by a quarter, a half or a
// full turn; the body swings round on the spot and the chalk directions stay where they are. Turns are met as a
// movement of a real body, not as an abstract arrow.
// Config: { start: 'north'|'east'|'south'|'west' }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const DIRS = ['north', 'east', 'south', 'west'];
  NCA_T.register({
    meta: {
      colour: '#7C3AED',
      tier: 'mid',
      name: { en: 'Turn on the mat', hi: 'चटाई पर घूमो' },
      about: { en: 'Stand on the chalk mat facing a direction, then turn by a quarter, a half or a full turn. The body swings round on the spot and the chalk marks stay where they are, so a turn is met as a movement of your own body.', hi: 'चॉक की चटाई पर किसी दिशा की ओर मुँह करके खड़े हो, फिर चौथाई, आधा या पूरा घुमाव लो। शरीर वहीं घूम जाता है और चॉक के निशान अपनी जगह रहते हैं, इसलिए घुमाव अपने शरीर की हलचल से समझ आता है।' },
      subjects: 'maths 3-6 (turns, directions, quarters)',
      config: "{ start: 'north' }",
      targets: ['quarter', 'half', 'full', 'reset'],
      events: ['turned:quarter', 'turned:half', 'turned:full', 'facing:north', 'facing:east', 'facing:south', 'facing:west', 'reset'],
      notes: 'The facing readout and the compass rose are both computed from the turn count, so the words and the picture cannot drift apart.',
    },
    id: 'turntable',
    css: `
.tt-wrap { display: flex; flex-direction: column; gap: 8px; height: 100%; min-height: 0; }
.tt-stage { width: 100%; flex: 1 1 0; height: 0; min-height: 0; display: block; border-radius: 18px; background: linear-gradient(180deg,#FFFDF9 0%,#F4EEE3 62%,#E9DFCE 100%); box-shadow: inset 0 1px 0 #fff, 0 2px 12px rgba(6,18,51,.08); }
.tt-btn { min-height: 46px; flex: 1 1 auto; padding: 0 14px; border-radius: 12px; border: 0; font: 800 15px/1 var(--font-display, system-ui); color: #fff; background: linear-gradient(160deg,#E8702A,#C2410C); box-shadow: 0 3px 0 #8f2f09; cursor: pointer; }
.tt-btn.tt-b { background: linear-gradient(160deg,#6D28D9,#5B21B6); box-shadow: 0 3px 0 #3f1585; }
.tt-btn:disabled { opacity: .45; box-shadow: none; }
.tt-read { font: 800 16px/1.35 var(--font-display, system-ui); color: var(--ink,#1C1B1A); }
`,
    validate(c) {
      const e = [], k = c || {};
      if (k.start != null && DIRS.indexOf(k.start) < 0) e.push('start must be north, east, south or west');
      return e;
    },
    keys() {
      return { targets: ['turn:quarter', 'turn:half', 'turn:full', 'reset'],
               events: ['turned:quarter', 'turned:half', 'turned:full', 'full-circle', 'reset'] };
    },
    demo: { start: 'north' },
    mount(root, config, api) {
      const k = config || {};
      let facing = Math.max(0, DIRS.indexOf(k.start || 'north'));
      let total = 0;
      const NAME = { north: { en: 'north', hi: 'उत्तर' }, east: { en: 'east', hi: 'पूर्व' }, south: { en: 'south', hi: 'दक्षिण' }, west: { en: 'west', hi: 'पश्चिम' } };
      // A child seen from above: head, shoulders, two feet, hair and a shirt collar, so it reads as a person, not an arrow.
      function child(cx, cy) {
        return `<g>
          <ellipse cx="${cx}" cy="${cy + 30}" rx="30" ry="9" fill="#000000" opacity=".12"/>
          <path d="M${cx - 26} ${cy + 16} q26 12 52 0 l-4 14 q-22 8 -44 0 z" fill="#1D4ED8"/>
          <rect x="${cx - 22}" y="${cy + 26}" width="12" height="8" rx="3" fill="#3B2A1A"/>
          <rect x="${cx + 10}" y="${cy + 26}" width="12" height="8" rx="3" fill="#3B2A1A"/>
          <circle cx="${cx}" cy="${cy}" r="24" fill="#8B5A2B"/>
          <circle cx="${cx}" cy="${cy - 2}" r="19" fill="#F3D2B3"/>
          <path d="M${cx - 19} ${cy - 10} q19 -16 38 0 q-6 -14 -19 -14 q-13 0 -19 14 z" fill="#2B2119"/>
          <circle cx="${cx - 7}" cy="${cy - 2}" r="2.6" fill="#2B2119"/><circle cx="${cx + 7}" cy="${cy - 2}" r="2.6" fill="#2B2119"/>
          <path d="M${cx - 5} ${cy + 8} q5 4 10 0" stroke="#B4694A" stroke-width="1.6" fill="none" stroke-linecap="round"/>
          <path d="M${cx - 9} ${cy + 12} l9 -14 l9 14" fill="none" stroke="#E8702A" stroke-width="3" stroke-linejoin="round"/>
        </g>`;
      }
      // One window: a portrait scene the size of the stage, with the turn choices drawn on the mat as chalk plaques.
      function plaques() {
        const items = [['turn:quarter', { en: 'Quarter', hi: 'चौथाई' }], ['turn:half', { en: 'Half', hi: 'आधा' }], ['turn:full', { en: 'Full', hi: 'पूरा' }], ['reset', { en: 'Reset', hi: 'फिर से' }]];
        const w = 84, h = 48, gap = 6, x0 = 9, y = 374;
        return items.map(([key, label], i) => {
          const x = x0 + i * (w + gap);
          const hot = key === 'reset' ? '#4A4642' : '#C2410C';
          return `<g class="tt-plaque" data-key="${key}" role="button" tabindex="0" aria-label="${esc(api.t(label))}">
            <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="#FFFDF9" stroke="${hot}" stroke-width="2.2"/>
            <rect x="${x + 3}" y="${y + 3}" width="${w - 6}" height="${h - 6}" rx="9" fill="none" stroke="${hot}" stroke-width="1" opacity=".35"/>
            <text x="${x + w / 2}" y="${y + 31}" font-size="17" font-weight="800" text-anchor="middle" fill="${hot}">${esc(api.t(label))}</text>
          </g>`;
        }).join('');
      }

      function render(prev) {
        const W = 370, H = 430, cx = 185, cy = 196, R = 158, RL = 112;
        const marks = DIRS.map((d, i) => {
          const a = (i * 90 - 90) * Math.PI / 180;
          const x = cx + Math.cos(a) * RL, y = cy + Math.sin(a) * RL;
          return `<text x="${x}" y="${y + 7}" font-size="19" text-anchor="middle" fill="${i === facing ? '#C2410C' : '#9A938A'}" font-weight="${i === facing ? 800 : 500}">${esc(api.t(NAME[d]))}</text>`;
        }).join('');
        root.innerHTML = `<div class="tt-wrap">
          <svg class="tt-stage" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(api.t({ en: 'A child turning on a chalk mat', hi: 'चॉक मैट पर घूमता बच्चा' }))}">
            <defs>
              <radialGradient id="tt-mat" cx=".5" cy=".45" r=".62"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#EFE6D6"/></radialGradient>
              <linearGradient id="tt-shirt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3B82F6"/><stop offset="1" stop-color="#1D4ED8"/></linearGradient>
            </defs>
            <text x="${cx}" y="26" font-size="15" font-weight="700" text-anchor="middle" fill="#4A4642">${esc(api.t({ en: 'Facing ' + NAME[DIRS[facing]].en + ' after ' + total + (total === 1 ? ' quarter turn' : ' quarter turns'), hi: total + ' चौथाई घूमकर ' + NAME[DIRS[facing]].hi + ' की तरफ़' }))}</text>
            <circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#tt-mat)" stroke="#D9CDB8" stroke-width="3"/>
            <circle cx="${cx}" cy="${cy}" r="${R - 22}" fill="none" stroke="#E3D8C4" stroke-width="1.8" stroke-dasharray="8 8"/>
            <line x1="${cx - R}" y1="${cy}" x2="${cx + R}" y2="${cy}" stroke="#E3D8C4" stroke-width="1.8"/>
            <line x1="${cx}" y1="${cy - R}" x2="${cx}" y2="${cy + R}" stroke="#E3D8C4" stroke-width="1.8"/>
            ${marks}
            <g id="tt-body" transform="rotate(${prev * 90} ${cx} ${cy})"><g transform="translate(${cx} ${cy}) scale(1.7) translate(${-cx} ${-cy})">${child(cx, cy)}</g></g>
            <path d="M${cx - 16} ${cy + R - 20} q16 -12 32 0" fill="none" stroke="#C2410C" stroke-width="3" stroke-linecap="round"/>
            <text x="${cx}" y="${cy + R - 3}" font-size="13" text-anchor="middle" fill="#8A8580">${esc(api.t({ en: 'you stand here', hi: 'तुम यहाँ खड़े हो' }))}</text>
            ${plaques()}
          </svg>
        </div>`;
        const body = root.querySelector('#tt-body');
        if (body && !reducedMotion()) {
          body.style.transformOrigin = `${cx}px ${cy}px`;
          body.animate([{ transform: `rotate(${prev * 90}deg)` }, { transform: `rotate(${facing * 90}deg)` }], { duration: 680, easing: 'cubic-bezier(.34,1.2,.4,1)' });
        }
      }
      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.getAttribute('data-key');
        if (!api.allowed(key)) { api.nudge(key); return; }
        const before = facing;
        if (key === 'reset') { facing = Math.max(0, DIRS.indexOf(k.start || 'north')); total = 0; render(before); api.emit('reset'); return; }
        if (key === 'turn:quarter') { facing = (facing + 1) % 4; total++; api.emit('turned:quarter'); }
        if (key === 'turn:half') { facing = (facing + 2) % 4; total += 2; api.emit('turned:half'); }
        if (key === 'turn:full') { total += 4; api.emit('turned:full'); api.emit('full-circle'); }
        api.record(api.t({ en: 'Turned to face ' + NAME[DIRS[facing]].en, hi: NAME[DIRS[facing]].hi + ' की तरफ़ घूमा' }));
        render(before);
      });
      render(facing);
      return { destroy() {} };
    },
  });
})();
