// NetCyberAI Labs: the water cycle as one landscape you can drive. The sun lifts vapour off the sea, the vapour climbs
// and joins the cloud, the cloud rains on the hills, and the water runs back down the river to the sea. Tap the brass
// arrow to send the drop one stage on; the sun notches set how hot it is, and the cold plate shows the vapour turning
// back into drops in the sky. Every control is drawn in the scene.
// Config: { speed: 1-3, showSun: boolean }
(function () {
  const { esc } = window.NCA_LIB;
  const SKY = '#0369A1', SAFFRON = '#E8702A';
  const W = 370, H = 385;
  const STAGES = ['sea', 'vapour', 'cloud', 'rain', 'river'];
  const STAGE_LABEL = {
    sea: { en: 'the sea', hi: 'समुद्र' },
    vapour: { en: 'vapour climbing', hi: 'चढ़ती वाष्प' },
    cloud: { en: 'in the cloud', hi: 'बादल में' },
    rain: { en: 'falling as rain', hi: 'बारिश बनकर गिरना' },
    river: { en: 'running back', hi: 'वापस बहना' },
  };

  NCA_T.register({
    id: 'rainloop',
    meta: {
      colour: "#0F766E",
      tier: "mid",
      name: { en: "Water cycle loop", hi: "जल चक्र" },
      about: { en: "Send a drop round the water cycle: up as vapour, into the cloud, down as rain and back along the river to the sea.", hi: "बूँद को जल चक्र में भेजो: वाष्प बनकर ऊपर, बादल में, बारिश बनकर नीचे और नदी से समुद्र तक।" },
      subjects: "evs 4-5 (water cycle), geography 6-8",
      config: "{ speed: 1-3, showSun: boolean }",
      targets: ["play", "slider:sun", "toggle:cold", "reset"],
      events: ["moved:sea", "moved:vapour", "moved:cloud", "moved:rain", "moved:river", "cycle-done", "cold-on", "cold-off", "reset"],
      notes: "The drop walks the loop one stage per tap and the card says where it is; the sun notches set how hot it is and the cold plate shows condensation stopping the vapour in the sky. The controls sit on a wooden ledge so the sea still reads as sea.",
    },
    css: `
.rl-hit { cursor: pointer; }
.rl-hit:focus-visible .rl-plate { stroke: #02CFF9; stroke-width: 4; }
.rl-cloud { animation: rl-drift 9s ease-in-out infinite; }
@keyframes rl-drift { 0%, 100% { transform: translateX(0); } 50% { transform: translateX(10px); } }
@media (prefers-reduced-motion: reduce) { .rl-cloud { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.speed != null && ![1, 2, 3].includes(c.speed)) e.push('speed must be 1, 2 or 3');
      if (c.showSun != null && typeof c.showSun !== 'boolean') e.push('showSun must be true or false');
      return e;
    },

    keys() {
      return {
        targets: ['play', 'slider:sun', 'toggle:cold', 'reset'],
        events: ['moved:sea', 'moved:vapour', 'moved:cloud', 'moved:rain', 'moved:river', 'cycle-done', 'cold-on', 'cold-off', 'reset'],
      };
    },

    demo: { speed: 2 },

    mount(root, config, api) {
      const c = config || {};
      let speed = [1, 2, 3].includes(c.speed) ? c.speed : 2;
      let cold = false, at = 0;
      const PTS = [[300, 304], [248, 210], [188, 130], [152, 206], [92, 268]];

      function scene() {
        const dp = PTS[at];
        let s = '<defs>';
        s += '<linearGradient id="rlSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCEBF7"/><stop offset="1" stop-color="#FFFDF9"/></linearGradient>';
        s += '<linearGradient id="rlSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FB6DD"/><stop offset="1" stop-color="#2F6E9B"/></linearGradient>';
        s += '<linearGradient id="rlBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6DFA4"/><stop offset=".45" stop-color="#DFBE6E"/><stop offset="1" stop-color="#B98F3F"/></linearGradient>';
        s += '<linearGradient id="rlWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCA968"/><stop offset="1" stop-color="#B0743A"/></linearGradient>';
        s += '</defs>';
        s += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#rlSky)"/>';
        if (c.showSun !== false) {
          s += '<circle cx="40" cy="44" r="22" fill="#FFD23F" stroke="#E0A800" stroke-width="2"/>';
          for (let i = 0; i < 8; i++) {
            const a = (Math.PI / 4) * i;
            s += '<path d="M' + (40 + 28 * Math.cos(a)).toFixed(1) + ' ' + (44 + 28 * Math.sin(a)).toFixed(1) + ' l' + (9 * Math.cos(a)).toFixed(1) + ' ' + (9 * Math.sin(a)).toFixed(1) + '" stroke="#E0A800" stroke-width="2.6" stroke-linecap="round"/>';
          }
          s += '<text x="40" y="92" text-anchor="middle" font-size="9" font-weight="800" fill="#8a6a1e">' + esc(api.t({ en: 'sun', hi: 'धूप' })) + '</text>';
        }
        // hills and the sea
        s += '<path d="M0 268 L118 158 L196 268 L252 214 L370 268 L370 334 L0 334 Z" fill="#CFC3A8"/>';
        s += '<path d="M0 268 L118 158 L196 268 Z" fill="#B9AC90"/>';
        s += '<path d="M0 284 L370 284 L370 334 L0 334 Z" fill="url(#rlSea)"/>';
        for (let i = 0; i < 4; i++) s += '<path d="M' + (18 + i * 92) + ' ' + (306 + (i % 2) * 12) + ' q14 -8 28 0 q14 8 28 0" fill="none" stroke="#FFFFFF" stroke-width="2.2" opacity=".7"/>';
        // the wooden ledge the controls sit on, so the sea stays sea
        s += '<rect x="0" y="334" width="' + W + '" height="' + (H - 334) + '" fill="#B0743A"/>';
        s += '<path d="M0 334 h' + W + '" stroke="#6E3F16" stroke-width="3"/>';
        for (let i = 0; i < 3; i++) s += '<path d="M0 ' + (346 + i * 14) + ' h' + W + '" stroke="#8A5A2A" stroke-width="1.2" opacity=".4"/>';
        // the cloud
        s += '<g class="rl-cloud"><ellipse cx="188" cy="104" rx="56" ry="26" fill="#B4C4D4"/><ellipse cx="148" cy="112" rx="30" ry="17" fill="#C7D4E0"/><ellipse cx="228" cy="112" rx="32" ry="18" fill="#C7D4E0"/><ellipse cx="188" cy="122" rx="46" ry="18" fill="#C7D4E0"/></g>';
        // rain once the water is in the cloud
        if (at >= 3) for (let i = 0; i < 5; i++) s += '<path d="M' + (150 + i * 16) + ' 136 l-4 26" stroke="' + SKY + '" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>';
        // the cold plate
        if (cold) {
          s += '<rect x="238" y="122" width="46" height="9" rx="4" fill="#DDE8F0" stroke="#5F7C8C" stroke-width="2"/>';
          s += '<path d="M261 108 v-8 M253 114 l-8 -6 M269 114 l8 -6" stroke="#2F6E9B" stroke-width="2.2" stroke-linecap="round"/>';
          s += '<text x="261" y="146" text-anchor="middle" font-size="9" font-weight="800" fill="#2F6E9B">' + esc(api.t({ en: 'cold plate', hi: 'ठंडी प्लेट' })) + '</text>';
        }
        // the river back to the sea
        s += '<path d="M300 304 Q262 208 188 132" fill="none" stroke="#CFE3F5" stroke-width="7" stroke-linecap="round" opacity=".9"/>';
        s += '<path d="M300 304 Q262 208 188 132" fill="none" stroke="' + SKY + '" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="8 8" opacity=".8"/>';
        s += '<path d="M152 200 q-28 34 -60 66" fill="none" stroke="#9CC8EA" stroke-width="11" stroke-linecap="round"/>';
        s += '<path d="M152 200 q-28 34 -60 66" fill="none" stroke="' + SKY + '" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="9 8"/>';
        // the drop
        s += '<circle cx="' + dp[0] + '" cy="' + dp[1] + '" r="8" fill="' + SAFFRON + '" stroke="#FFFFFF" stroke-width="2.4"/>';
        s += '<path d="M' + (dp[0] - 3) + ' ' + (dp[1] - 3) + ' q3 -5 6 0" stroke="#FFFFFF" stroke-width="1.4" fill="none"/>';
        // the wooden card that says where the drop is
        s += '<rect x="14" y="342" width="140" height="26" rx="4" fill="url(#rlWood)" stroke="#6E3F16" stroke-width="2"/>';
        s += '<path d="M16 347 h136" stroke="#F5D2A6" stroke-width="1.2" opacity=".8"/>';
        s += '<text x="84" y="359" text-anchor="middle" font-size="10.5" font-weight="800" fill="#3B2410">' + esc(api.t(STAGE_LABEL[STAGES[at]])) + '</text>';
        // brass arrow: send the drop on
        s += '<g class="rl-hit" data-key="play" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'send the drop on', hi: 'बूँद को आगे भेजो' })) + '">';
        s += '<rect class="rl-plate" x="160" y="340" width="92" height="30" rx="5" fill="url(#rlBrass)" stroke="#8A6B2A" stroke-width="2.2"/>';
        s += '<path d="M162 343 h88" stroke="#FFF6D8" stroke-width="1.5" opacity=".85"/>';
        s += '<path d="M174 355 h26 m-8 -7 l8 7 l-8 7" stroke="#5A4110" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
        s += '<text x="226" y="359" text-anchor="middle" font-size="9.5" font-weight="800" fill="#3E2C10">' + esc(api.t({ en: 'on', hi: 'आगे' })) + '</text>';
        s += '</g>';
        // sun notches
        for (let i = 1; i <= 3; i++) {
          const gx = 260 + (i - 1) * 24, onNow = speed === i;
          s += '<g class="rl-hit" data-key="slider:sun" data-val="' + i + '" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'sun ' + i, hi: 'धूप ' + i })) + '">';
          s += '<rect class="rl-plate" x="' + gx + '" y="340" width="20" height="30" rx="3" fill="url(#rlBrass)" stroke="' + (onNow ? '#5A4110' : '#8A6B2A') + '" stroke-width="' + (onNow ? 2.6 : 1.6) + '"/>';
          s += '<text x="' + (gx + 10) + '" y="359" text-anchor="middle" font-size="9" font-weight="800" fill="#3E2C10">' + i + '</text>';
          s += '</g>';
        }
        // cold plate toggle and start again
        s += '<g class="rl-hit" data-key="toggle:cold" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'cold plate', hi: 'ठंडी प्लेट' })) + '">';
        s += '<rect class="rl-plate" x="196" y="14" width="80" height="26" rx="4" fill="url(#rlBrass)" stroke="' + (cold ? '#5A4110' : '#8A6B2A') + '" stroke-width="' + (cold ? 2.8 : 1.8) + '"/>';
        s += '<text x="236" y="31" text-anchor="middle" font-size="9.5" font-weight="800" fill="#3E2C10">' + esc(api.t(cold ? { en: 'cold on', hi: 'ठंड चालू' } : { en: 'cold off', hi: 'ठंड बंद' })) + '</text>';
        s += '</g>';
        s += '<g class="rl-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="rl-plate" x="290" y="14" width="66" height="26" rx="4" fill="url(#rlWood)" stroke="#7A4A1E" stroke-width="2"/>';
        s += '<path d="M292 19 h62 M292 25 h62 M292 31 h62" stroke="#8A5A2A" stroke-width="1" opacity=".45"/>';
        s += '<text x="323" y="32" text-anchor="middle" font-size="10.5" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text>';
        s += '</g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'The water cycle: the sun over the sea, a cloud over the hills, rain, and a river back to the sea', hi: 'जल चक्र: समुद्र पर सूरज, पहाड़ों पर बादल, बारिश, और समुद्र तक लौटती नदी' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div class="rl-wrap" style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      function step() {
        at = (at + 1) % STAGES.length;
        draw();
        api.emit('moved:' + STAGES[at]);
        if (at === 0) { api.emit('cycle-done'); api.celebrate(); }
        api.record(api.t({ en: 'Now the drop is at ' + STAGE_LABEL[STAGES[at]].en + '.', hi: 'अब बूँद ' + STAGE_LABEL[STAGES[at]].hi + ' पर है।' }));
      }
      draw();
      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { at = 0; cold = false; speed = [1, 2, 3].includes(c.speed) ? c.speed : 2; api.emit('reset'); draw(); return; }
        if (k === 'play') { if (!api.allowed('play')) { api.nudge('play'); return; } step(); return; }
        if (k === 'slider:sun') {
          if (!api.allowed('slider:sun')) { api.nudge('slider:sun'); return; }
          speed = Number(g.dataset.val); draw();
          api.record(api.t({ en: 'The sun is at ' + speed + ': a hotter sun moves the water faster.', hi: 'धूप ' + speed + ' पर है: तेज़ धूप पानी को जल्दी हिलाती है।' }));
          return;
        }
        if (k === 'toggle:cold') {
          if (!api.allowed('toggle:cold')) { api.nudge('toggle:cold'); return; }
          cold = !cold; draw();
          api.emit(cold ? 'cold-on' : 'cold-off');
          api.record(api.t(cold ? { en: 'The cold plate catches the vapour and turns it back into drops.', hi: 'ठंडी प्लेट वाष्प को पकड़कर बूँदों में बदल देती है।' }
            : { en: 'The cold plate is off, so the vapour stays vapour.', hi: 'ठंडी प्लेट बंद है, इसलिए वाष्प वाष्प ही रहती है।' }));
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
