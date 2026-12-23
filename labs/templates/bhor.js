// NetCyberAI Labs: भोर, the dawn bench. A poem that is a conversation is built as a morning: each turn the child
// takes brightens the sky, lifts the sun behind the window, carries the sunbeam further into the room towards the
// sleeping girl, and the speaker's line appears. The stage fills the phone window; the room is drawn as a room
// (window, curtain, bed, pillow, blanket, hair) so the light landing on her hand reads as light on a hand.
// Config: { turns: [{ who: 'kiran'|'girl', say: {en,hi} }] (3–6), title: {en,hi}, scene?: {en,hi} }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const W = 360, H = 430;

  NCA_T.register({
    id: 'bhor',
    meta: {
      colour: '#B45309',
      tier: 'medium',
      name: { en: 'Dawn bench', hi: 'भोर का कमरा' },
      about: { en: 'A poem as a conversation at dawn: each line brightens the sky, lifts the sun and carries the beam closer to the sleeping girl.',
               hi: 'कविता भोर की बातचीत की तरह: हर पंक्ति आसमान उजला करती है, सूरज ऊपर उठाती है और किरण को सोती लड़की तक ले जाती है।' },
      subjects: 'hindi',
      config: '{ turns: [{ who: "kiran"|"girl", say: {en,hi} }] (3-6), title: {en,hi}, scene?: {en,hi} }',
      targets: ['next', 'reset'],
      events: ['turn:<n>', 'done', 'reset'],
      notes: 'Each tap is one spoken line; the sky, the sun and the beam move with it, and the bubble holds the line just said.',
    },
    css: `
.bh-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.bh-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.bh-key { cursor: pointer; }
.bh-key text { pointer-events: none; }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (!Array.isArray(c.turns) || c.turns.length < 3 || c.turns.length > 6) e.push('turns: 3 to 6 lines');
      (c.turns || []).forEach((t, i) => {
        if (t.who !== 'kiran' && t.who !== 'girl') e.push('turn ' + (i + 1) + ': who must be "kiran" or "girl"');
        if (!t.say || !t.say.en || !t.say.hi) e.push('turn ' + (i + 1) + ': say needs en and hi');
      });
      if (!c.title || !c.title.en || !c.title.hi) e.push('title needs en and hi');
      return e;
    },

    keys() {
      return { targets: ['next', 'reset'], events: ['turn:*', 'done', 'reset'] };
    },

    demo: {
      title: { en: 'The sunbeam and the girl', hi: 'किरण और लड़की' },
      turns: [
        { who: 'kiran', say: { en: 'Wake up, the night is over.', hi: 'उठो, रात ख़त्म हो गई।' } },
        { who: 'girl', say: { en: 'Who is calling me so early?', hi: 'इतनी सुबह कौन बुला रहा है?' } },
        { who: 'kiran', say: { en: 'I am the first light on your hand.', hi: 'मैं तुम्हारे हाथ पर पहली रोशनी हूँ।' } },
        { who: 'girl', say: { en: 'Then I will open my eyes.', hi: 'तो मैं आँखें खोल लेती हूँ।' } },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const turns = Array.isArray(c.turns) ? c.turns : [];
      let step = 0;
      const calm = reducedMotion();
      const T = (o) => esc(api.t(o));

      // A control is a real object on the floor: a brass plate with a bevel, or a wooden card with grain.
      function chip(key, x, y, w, h, label, mat, ink, fs) {
        const r = Math.round(h / 3.2);
        const face = mat === 'brass' ? 'url(#bh-brass)' : 'url(#bh-card)';
        const edge = mat === 'brass' ? '#7A5810' : '#6B4A22';
        const grain = mat === 'brass'
          ? `<rect x="${x + 5}" y="${y + 3}" width="${w - 10}" height="${Math.max(4, h * 0.22)}" rx="${r / 2}" fill="#FFF3C9" opacity=".45"/>
             <path d="M${x + 10} ${y + h - 7} H${x + w - 10}" stroke="#8A6416" stroke-width="1.6" opacity=".5"/>`
          : `<path d="M${x + 8} ${y + h * 0.34} q${w * 0.28} -3 ${w * 0.5} 0 q${w * 0.2} 2 ${w * 0.36} -1" stroke="#7A5227" stroke-width="1.4" fill="none" opacity=".45"/>
             <path d="M${x + 10} ${y + h * 0.66} q${w * 0.3} 3 ${w * 0.58} -1" stroke="#7A5227" stroke-width="1.2" fill="none" opacity=".35"/>`;
        return `<g class="bh-key" data-key="${esc(key)}" role="button" tabindex="0">
          <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${face}" stroke="${edge}" stroke-width="2.2"/>
          ${grain}
          <text x="${x + w / 2}" y="${y + h / 2 + (fs || 14) / 3}" font-size="${fs || 14}" font-weight="800" text-anchor="middle" fill="${ink}">${label}</text>
        </g>`;
      }

      function render(animateTurn) {
        const t = Math.min(1, step / Math.max(1, turns.length));
        const skyTop = t < 0.4 ? '#0B1B33' : '#2E5C8A';
        const skyLow = t < 0.4 ? '#1E3A5F' : '#F3B37A';
        const sunY = 196 - 96 * t;
        const said = turns.slice(0, step);
        const last = said[said.length - 1];
        const eyeOpen = step >= turns.length;
        root.innerHTML = `
          <div class="bh-wrap">
            <svg class="bh-stage" viewBox="0 0 360 430" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(api.t({ en: 'A room at dawn, a girl asleep, light coming in', hi: 'भोर का कमरा, सोती लड़की, अंदर आती रोशनी' }))}">
              <defs>
                <clipPath id="bh-win"><rect x="92" y="70" width="116" height="144"/></clipPath>
                <linearGradient id="bh-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${skyTop}"/><stop offset="1" stop-color="${skyLow}"/></linearGradient>
                <linearGradient id="bh-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3E7D3"/><stop offset="1" stop-color="#E2D2B8"/></linearGradient>
                <linearGradient id="bh-beam" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".95"/><stop offset="1" stop-color="#FFD23F" stop-opacity=".08"/></linearGradient>
                <linearGradient id="bh-blanket" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4F86C6"/><stop offset="1" stop-color="#2F5F98"/></linearGradient>
                <linearGradient id="bh-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A28159"/><stop offset="1" stop-color="#7E6140"/></linearGradient>
                <radialGradient id="bh-sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF6CC"/><stop offset="1" stop-color="#FFD23F"/></radialGradient>
                <linearGradient id="bh-card" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E4C48E"/><stop offset=".5" stop-color="#CFA76A"/><stop offset="1" stop-color="#B78B4E"/></linearGradient>
                <linearGradient id="bh-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBE7A8"/><stop offset=".45" stop-color="#D8AC3E"/><stop offset="1" stop-color="#A87C1C"/></linearGradient>
              </defs>
              <rect width="360" height="430" fill="url(#bh-wall)"/>
              <g clip-path="url(#bh-win)">
                <rect x="92" y="70" width="116" height="144" fill="url(#bh-sky)"/>
                <g opacity="${(0.3 + 0.7 * (1 - t)).toFixed(2)}">
                  <circle cx="108" cy="94" r="1.8" fill="#FFF6CC"/><circle cx="188" cy="86" r="1.6" fill="#FFF6CC"/>
                  <circle cx="120" cy="140" r="1.4" fill="#FFF6CC"/><circle cx="198" cy="132" r="1.4" fill="#FFF6CC"/>
                </g>
                <circle cx="150" cy="${sunY.toFixed(0)}" r="22" fill="url(#bh-sun)" opacity="${(0.4 + 0.6 * t).toFixed(2)}"/>
                <g opacity="${(0.4 + 0.6 * t).toFixed(2)}" stroke="#FFD23F" stroke-width="2.4" stroke-linecap="round">
                  <path d="M150 ${(sunY - 30).toFixed(0)} v-9"/>
                  <path d="M180 ${(sunY - 8).toFixed(0)} l8 -6"/>
                  <path d="M120 ${(sunY - 8).toFixed(0)} l-8 -6"/>
                </g>
              </g>
              <rect x="88" y="66" width="124" height="152" rx="3" fill="none" stroke="#8A6A45" stroke-width="8"/>
              <rect x="92" y="70" width="116" height="144" rx="2" fill="none" stroke="#C9A87C" stroke-width="3"/>
              <path d="M150 70 v144 M92 142 h116" stroke="#8A6A45" stroke-width="4.5"/>
              <rect x="80" y="214" width="140" height="9" rx="3" fill="#6E5233"/>
              <path d="M206 70 q24 36 11 82 q-7 30 3 70" fill="none" stroke="#B45A4A" stroke-width="8" stroke-linecap="round" opacity=".85"/>
              <path d="M96 70 q-14 40 -4 78" fill="none" stroke="#B45A4A" stroke-width="6.5" stroke-linecap="round" opacity=".7"/>
              <rect x="0" y="296" width="360" height="134" fill="url(#bh-floor)"/>
              <path d="M0 322 H360 M0 352 H360 M0 384 H360" stroke="#8A6A45" stroke-width="1.8" opacity=".5"/>
              <rect x="196" y="286" width="9" height="34" rx="3" fill="#6E5233"/>
              <rect x="332" y="286" width="9" height="34" rx="3" fill="#6E5233"/>
              <rect x="188" y="254" width="160" height="36" rx="8" fill="#8A6A45"/>
              <rect x="192" y="236" width="152" height="22" rx="9" fill="#FFFDF9"/>
              <rect x="202" y="222" width="58" height="20" rx="9" fill="#F1E6D2" stroke="#D9C8AC"/>
              <ellipse cx="232" cy="232" rx="22" ry="15" fill="#C89A72"/>
              <path d="M212 232 q9 -20 32 -13 q15 6 11 19 q-21 6 -43 -6 z" fill="#2B2118"/>
              <path d="M224 234 q5 ${eyeOpen ? '5 10 0' : '2 10 0'}" fill="none" stroke="#3A2C1E" stroke-width="2" stroke-linecap="round"/>
              <path d="M241 234 q5 ${eyeOpen ? '5 10 0' : '2 10 0'}" fill="none" stroke="#3A2C1E" stroke-width="2" stroke-linecap="round"/>
              <path d="M230 244 q7 5 14 0" fill="none" stroke="#8A5A44" stroke-width="1.8" stroke-linecap="round"/>
              <path d="M262 246 q26 -5 54 4 l13 30 q-38 9 -74 2 z" fill="url(#bh-blanket)"/>
              <path d="M268 254 q21 5 42 2" fill="none" stroke="#3E6FA8" stroke-width="1.8" opacity=".8"/>
              <ellipse cx="298" cy="240" rx="21" ry="8" fill="#C89A72"/>
              <path class="bh-ray" d="M120 ${(sunY + 6).toFixed(0)} L302 240 L318 248 L132 ${(sunY + 18).toFixed(0)} Z" fill="url(#bh-beam)" opacity="${(0.2 + 0.8 * t).toFixed(2)}"/>
              <circle class="bh-spark" cx="298" cy="242" r="8" fill="#FFF6CC" opacity="${(0.15 + 0.5 * t).toFixed(2)}"/>
              <g>
                <rect x="12" y="10" width="336" height="44" rx="13" fill="#FFFDF9" stroke="#E7E1D6" stroke-width="2"/>
                <path d="M${last && last.who === 'girl' ? 300 : 60} 54 l-8 11 l18 -11 z" fill="#FFFDF9" stroke="#E7E1D6" stroke-width="2"/>
                <circle cx="34" cy="32" r="9" fill="${last && last.who === 'kiran' ? '#FFD23F' : '#C89A72'}"/>
                <text x="180" y="38" font-size="13" text-anchor="middle" fill="#1C1B1A">${T(last ? last.say : (c.scene || { en: 'The light arrives first, and then the voice.', hi: 'पहले रोशनी आती है, फिर आवाज़।' }))}</text>
              </g>
              ${chip('next', 16, 366, 200, 42, T(step < turns.length ? { en: 'Next line', hi: 'अगली पंक्ति' } : { en: 'The morning is here', hi: 'सुबह आ गई' }), 'brass', '#3B2A14', 15)}
              ${chip('reset', 228, 366, 116, 42, '↺ ' + T({ en: 'again', hi: 'फिर से' }), 'wood', '#33230F', 14)}
              <text x="180" y="424" font-size="12" text-anchor="middle" fill="#F7E9D2">${T({ en: 'line ' + Math.min(step, turns.length) + ' of ' + turns.length + ', each line brings more light', hi: 'बारी ' + Math.min(step, turns.length) + ' / ' + turns.length + ', हर पंक्ति में रोशनी बढ़ती है' })}</text>
            </svg>
          </div>`;
        if (animateTurn && !calm) {
          const ray = root.querySelector('.bh-ray');
          const spark = root.querySelector('.bh-spark');
          if (ray && ray.animate) ray.animate([{ opacity: .15 }, { opacity: 1 }], { duration: 700, easing: 'ease-out' });
          if (spark && spark.animate) spark.animate([{ r: 4, opacity: 1 }, { r: 14, opacity: 0 }], { duration: 900, easing: 'ease-out' });
        }
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reset') { step = 0; render(false); api.emit('reset'); return; }
        if (step >= turns.length) { api.toast(api.t({ en: 'The morning is complete.', hi: 'सुबह पूरी हो गई।' })); return; }
        const turn = turns[step];
        step++;
        render(true);
        api.record(api.t({ en: 'Line ' + step + ' by ' + (turn.who === 'kiran' ? 'the sunbeam' : 'the girl'), hi: 'पंक्ति ' + step + ': ' + (turn.who === 'kiran' ? 'किरन' : 'लड़की') }));
        api.emit('turn:' + step);
        if (step >= turns.length) { api.celebrate(); api.emit('done'); }
      });

      render(false);
      return { destroy() {} };
    },
  });
})();
