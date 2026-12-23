// NetCyberAI Labs: one tree through India's six seasons. Around the tree stand six different signs - a blossom sprig,
// a hot sun disc, a rain cloud, a clear sky disc, a dewy leaf and a snowflake - and tapping a sign turns the tree into
// that season. The tree, the ground and the sky change together, so a child reads the season from the scene.
// Config: { seasons: [ids] }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const S = {
    vasant: { name: { en: 'spring', hi: 'वसंत' }, at: [52, 84], sky: ['#DDF1FB', '#F6FBF2'], ground: '#CFE3B4', leaf: '#8FBF6E', blossom: true },
    grishma: { name: { en: 'summer', hi: 'ग्रीष्म' }, at: [186, 74], sky: ['#FCE9C0', '#FFF7E0'], ground: '#E4D3A8', leaf: '#6E9E52', sun: true },
    varsha: { name: { en: 'monsoon', hi: 'वर्षा' }, at: [318, 84], sky: ['#C6D8E6', '#E4EFF6'], ground: '#8FAE7A', leaf: '#4F8A3E', rain: true },
    sharad: { name: { en: 'autumn', hi: 'शरद' }, at: [52, 290], sky: ['#DCEFF9', '#F7FCFE'], ground: '#D8E0B8', leaf: '#7FA05A', clear: true },
    hemant: { name: { en: 'pre-winter', hi: 'हेमंत' }, at: [186, 290], sky: ['#E6EEF6', '#FBFCFE'], ground: '#D6D9C4', leaf: '#B99B4E', dew: true },
    shishir: { name: { en: 'winter', hi: 'शिशिर' }, at: [318, 290], sky: ['#E8F1F8', '#FFFFFF'], ground: '#E8ECEF', leaf: null, snow: true },
  };
  const ALL = Object.keys(S);

  NCA_T.register({
    id: 'ch09seasons',
    meta: {
      colour: '#0F766E', tier: 'mid',
      name: { en: 'One tree, six seasons', hi: 'एक पेड़, छह मौसम' },
      about: { en: 'Tap a season sign and the tree, the ground and the sky turn into that season of the Indian year.',
               hi: 'मौसम का कोई निशान दबाओ और पेड़, ज़मीन और आसमान भारतीय साल का वह मौसम बन जाते हैं।' },
      subjects: 'evs 4-6 (seasons, plants), science 6-7 (weather)',
      config: '{ seasons: [ids] }',
      targets: ['season:*', 'reset'],
      events: ['shown:*', 'all-seen', 'reset'],
      notes: 'Each season is a different sign - blossom, sun disc, rain cloud, clear sky, dewy leaf, snowflake - so the six are told apart before reading. The order of the Indian year is held in the template.',
    },
    css: `
.sn-hit { cursor: pointer; }
.sn-hit:focus-visible .sn-ring { stroke: #02CFF9; stroke-width: 3.4; }
@keyframes snFall { 0% { transform: translateY(-6px); opacity: 0 } 40% { opacity: 1 } 100% { transform: translateY(26px); opacity: 0 } }
.sn-drop { animation: snFall 1.6s linear infinite; }
@media (prefers-reduced-motion: reduce) { .sn-drop { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.seasons !== undefined) {
        if (!Array.isArray(c.seasons) || c.seasons.length < 2 || c.seasons.length > 6) e.push('seasons must list 2 to 6 seasons');
        else { const seen = {}; c.seasons.forEach((k) => { if (!S[k]) e.push('unknown season "' + k + '"'); if (seen[k]) e.push('"' + k + '" is listed twice'); seen[k] = 1; }); }
      }
      return e;
    },

    keys(config) {
      const list = (config && Array.isArray(config.seasons) && config.seasons.length) ? config.seasons : ALL;
      return { targets: list.map((k) => 'season:' + k).concat(['reset']), events: list.map((k) => 'shown:' + k).concat(['all-seen', 'reset']) };
    },

    demo: { seasons: ALL },

    mount(root, config, api) {
      const list = (config && Array.isArray(config.seasons) && config.seasons.length) ? config.seasons.slice() : ALL.slice();
      const seen = {};
      let now = 'vasant';

      function sign(id, on) {
        let s = '';
        if (id === 'vasant') {
          s += '<path d="M-14 6 q14 -18 28 0" fill="none" stroke="#6B7F3A" stroke-width="2"/>';
          for (let i = 0; i < 4; i++) s += '<circle cx="' + (-10 + i * 7) + '" cy="' + (2 - (i % 2) * 5) + '" r="4" fill="#F7C6D9" stroke="#D97FA0" stroke-width="1"/>';
        } else if (id === 'grishma') {
          s += '<circle r="11" fill="#FFD23F" stroke="#E0A800" stroke-width="2"/>';
          for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; s += '<path d="M' + (Math.cos(a) * 14).toFixed(1) + ' ' + (Math.sin(a) * 14).toFixed(1) + ' L' + (Math.cos(a) * 19).toFixed(1) + ' ' + (Math.sin(a) * 19).toFixed(1) + '" stroke="#E0A800" stroke-width="2"/>'; }
        } else if (id === 'varsha') {
          s += '<path d="M-18 0 q0 -12 12 -12 q4 -10 14 -4 q12 -2 10 10 q10 4 2 10 h-36 q-8 -4 -2 -4 z" fill="#C9D6E2" stroke="#5C7A93" stroke-width="1.6"/>';
          for (let i = 0; i < 3; i++) s += '<path class="sn-drop" style="animation-delay:' + (i * 0.3) + 's" d="M' + (-10 + i * 10) + ' 6 v8" stroke="#0369A1" stroke-width="2" stroke-linecap="round"/>';
        } else if (id === 'sharad') {
          s += '<circle r="13" fill="#DFF3FB" stroke="#8FB6D6" stroke-width="1.8"/>';
          s += '<path d="M-6 -2 q6 -6 12 0" fill="none" stroke="#FFFFFF" stroke-width="3"/>';
        } else if (id === 'hemant') {
          s += '<path d="M0 12 q-12 0 -10 -10 q2 -10 12 -8 q10 -2 12 8 q2 10 -10 10 z" fill="#CFE3B4" stroke="#4F7A2E" stroke-width="1.4"/>';
          s += '<circle cx="4" cy="-2" r="3.4" fill="#8FD3F4" stroke="#2C6E8F" stroke-width="1"/>';
        } else {
          s += '<path d="M0 -14 v28 M-12 -7 l24 14 M12 -7 l-24 14" stroke="#8FB6D6" stroke-width="2.6" stroke-linecap="round"/>';
        }
        if (on) s += '<circle r="22" fill="none" stroke="#0F766E" stroke-width="2.2"/>';
        return s;
      }
      function tree() {
        const st = S[now];
        let s = '';
        s += '<rect x="-7" y="-6" width="14" height="56" rx="3" fill="#8A5A2A" stroke="#5E3A16" stroke-width="1.6"/>';
        s += '<path d="M0 14 l-18 -14 M0 22 l18 -12" stroke="#8A5A2A" stroke-width="4" stroke-linecap="round"/>';
        if (st.leaf) {
          s += '<circle cx="0" cy="-26" r="34" fill="' + st.leaf + '" stroke="#3B6B2C" stroke-width="2"/>';
          s += '<circle cx="-24" cy="-6" r="18" fill="' + st.leaf + '" stroke="#3B6B2C" stroke-width="1.6"/>';
          s += '<circle cx="24" cy="-6" r="18" fill="' + st.leaf + '" stroke="#3B6B2C" stroke-width="1.6"/>';
        } else {
          s += '<path d="M0 -24 l-20 -16 M0 -30 l20 -18 M0 -40 l-12 -18 M0 -40 l14 -16" stroke="#8A5A2A" stroke-width="4" stroke-linecap="round"/>';
        }
        if (st.blossom) for (let i = 0; i < 6; i++) s += '<circle cx="' + (-22 + i * 9) + '" cy="' + (-40 + (i % 3) * 12) + '" r="4" fill="#F7C6D9" stroke="#D97FA0" stroke-width="1"/>';
        return s;
      }
      function scene() {
        const st = S[now];
        let s = '<defs><linearGradient id="snSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + st.sky[0] + '"/><stop offset="1" stop-color="' + st.sky[1] + '"/></linearGradient></defs>';
        s += '<rect width="' + W + '" height="' + H + '" fill="url(#snSky)"/>';
        s += '<rect x="0" y="266" width="' + W + '" height="' + (H - 266) + '" fill="' + st.ground + '"/>';
        s += '<path d="M0 266 h' + W + '" stroke="#9DBA7C" stroke-width="2"/>';
        s += '<text x="14" y="24" font-size="11" font-weight="800" fill="#1E3A2F">' + esc(api.t({ en: 'the tree, season by season', hi: 'पेड़, एक-एक मौसम' })) + '</text>';
        s += '<g transform="translate(185,262)">' + tree() + '</g>';
        if (st.rain) for (let i = 0; i < 7; i++) s += '<path class="sn-drop" style="animation-delay:' + (i * 0.22) + 's" d="M' + (110 + i * 22) + ' 60 v16" stroke="#0369A1" stroke-width="2.4" stroke-linecap="round"/>';
        if (st.sun) s += '<circle cx="70" cy="64" r="20" fill="#FFD23F" stroke="#E0A800" stroke-width="2"/>';
        if (st.snow) for (let i = 0; i < 8; i++) s += '<circle cx="' + (60 + i * 34) + '" cy="' + (70 + (i % 3) * 30) + '" r="2.4" fill="#FFFFFF"/>';
        list.forEach((id) => {
          const p = S[id].at;
          s += '<g class="sn-hit" data-key="season:' + id + '" role="button" tabindex="0" aria-label="' + esc(api.t(S[id].name)) + '">';
          s += '<rect class="sn-ring" x="' + (p[0] - 26) + '" y="' + (p[1] - 26) + '" width="52" height="46" rx="6" fill="' + (now === id ? '#FFFDF9' : 'transparent') + '" stroke="' + (now === id ? '#0F766E' : '#CFDDE6') + '" stroke-width="1.4"/>';
          s += '<g transform="translate(' + p[0] + ',' + p[1] + ')">' + sign(id, false) + '</g>';
          s += '<text x="' + p[0] + '" y="' + (p[1] + 34) + '" text-anchor="middle" font-size="9" font-weight="700" fill="#1E3A2F">' + esc(api.t(S[id].name)) + '</text>';
          s += '</g>';
        });
        s += '<g class="sn-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="sn-ring" x="288" y="4" width="70" height="22" rx="5" fill="#DCA968" stroke="#6E3F16" stroke-width="1.8"/>';
        s += '<text x="323" y="19" text-anchor="middle" font-size="10" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        s += '<rect x="14" y="330" width="342" height="44" rx="6" fill="#FFFDF9" stroke="#9CC7A6" stroke-width="1.6"/>';
        s += '<text x="24" y="348" font-size="10.5" font-weight="800" fill="#14532D">' + esc(api.t({ en: 'now: ' + S[now].name.en, hi: 'अभी: ' + S[now].name.hi })) + '</text>';
        s += '<text x="24" y="364" font-size="9.5" fill="#2F5C56">' + esc(api.t({ en: 'seasons seen: ' + Object.keys(seen).length + ' of ' + list.length, hi: 'देखे मौसम: ' + list.length + ' में से ' + Object.keys(seen).length })) + '</text>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'One tree on a patch of ground with six season signs around it: a blossom sprig, a sun disc, a rain cloud, a clear sky disc, a dewy leaf and a snowflake',
            hi: 'ज़मीन के टुकड़े पर एक पेड़, उसके चारों तरफ़ मौसम के छह निशान: फूल की टहनी, सूरज, बादल, साफ़ आसमान, ओस वाली पत्ती और बर्फ़ का टुकड़ा' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { now = 'vasant'; Object.keys(seen).forEach((x) => delete seen[x]); draw(); api.emit('reset'); return; }
        if (k.indexOf('season:') !== 0) return;
        const id = k.slice(7);
        if (!api.allowed(k)) { api.nudge(k); return; }
        now = id; seen[id] = true; draw();
        api.emit('shown:' + id);
        api.record(api.t({ en: 'The tree is in ' + S[id].name.en + '.', hi: 'पेड़ ' + S[id].name.hi + ' में है।' }));
        if (Object.keys(seen).length === list.length) { api.emit('all-seen'); api.celebrate(); }
      });
      root.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const tg = e.target.closest('[data-key]');
        if (!tg) return;
        e.preventDefault();
        tg.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });
      return { destroy() {} };
    },
  });
})();
