// NetCyberAI Labs: one river, many users, drawn as one tall scene. The farms, the town and the factory stand above the
// river with their own channel or pipe running down to it; the fish and the birds live in and beside the water. Tap a
// user's valve to switch it on: its pipe fills, the river level falls, and when too much is taken the fish are left on
// the mud. Switch them off and the level comes back. The child sees that a river is shared, not endless.
// Config: { users: [{ id, label, take: 1-3 }] (3-6), capacity: 10-20 }
(function () {
  const { esc } = window.NCA_LIB;
  const INK = '#1C1B1A', TEAL = '#0F766E', SKY = '#0369A1', SAFFRON = '#E8702A', PLUM = '#6D28D9';
  const W = 370, H = 385;
  const RIVER_TOP = 190, RIVER_BOT = 300, WATER_MAX = 110;

  NCA_T.register({
    id: 'rivershares',
    meta: {
      colour: "#0F766E",
      tier: "mid",
      name: { en: "One river, many users", hi: "एक नदी, कई इस्तेमाल" },
      about: { en: "Switch on the farms, the town, the factory, the fish and the birds; each takes its share and the river level falls.", hi: "खेत, शहर, कारखाना, मछलियाँ और पक्षी चालू करो; हर कोई अपना हिस्सा लेता है और नदी का स्तर गिरता है।" },
      subjects: "evs 5 (rivers, sharing water), science 6 (resources)",
      config: "{ users: [{ id, label: {en,hi}, take: 1-3 }] (3-6), capacity: 10-20 }",
      targets: ["user:<id>", "reset"],
      events: ["on:<id>", "off:<id>", "low", "over-used", "reset"],
      notes: "The take of every user is summed against the capacity, so the level on the gauge is the water actually left. Below a quarter of the capacity the fish are drawn on the mud, which is the moment the lab is teaching.",
    },
    css: `
.rs-hit { cursor: pointer; }
.rs-hit:focus-visible .rs-plate { stroke: #02CFF9; stroke-width: 4; }
.rs-water { transition: height .45s ease, y .45s ease; }
.rs-fish { animation: rs-fish 3.4s ease-in-out infinite; }
@keyframes rs-fish { 0%, 100% { transform: translateX(0); } 50% { transform: translateX(16px); } }
@media (prefers-reduced-motion: reduce) { .rs-water { transition: none; } .rs-fish { animation: none !important; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const u = c.users;
      if (!Array.isArray(u) || u.length < 3 || u.length > 6) e.push('users must list 3 to 6 users');
      else {
        const ids = new Set();
        u.forEach((x, i) => {
          if (!x || typeof x.id !== 'string' || !/^[a-z0-9-]+$/.test(x.id)) e.push('user ' + (i + 1) + ' needs a short id');
          else if (ids.has(x.id)) e.push('user id ' + x.id + ' is used twice'); else ids.add(x.id);
          if (!x || !x.label || !x.label.en || !x.label.hi) e.push('user ' + (i + 1) + ' needs a label in both languages');
          if (!x || ![1, 2, 3].includes(x.take)) e.push('user ' + (i + 1) + ' take must be 1, 2 or 3');
        });
      }
      if (!Number.isInteger(c.capacity) || c.capacity < 10 || c.capacity > 20) e.push('capacity must be a whole number from 10 to 20');
      return e;
    },

    keys(config) {
      const u = (config || {}).users || [];
      return { targets: [...u.map((x) => 'user:' + x.id), 'reset'],
        events: [...u.map((x) => 'on:' + x.id), ...u.map((x) => 'off:' + x.id), 'low', 'over-used', 'reset'] };
    },

    demo: { capacity: 12, users: [
      { id: 'farm', label: { en: 'the farms', hi: 'खेत' }, take: 3 },
      { id: 'town', label: { en: 'the town', hi: 'शहर' }, take: 3 },
      { id: 'factory', label: { en: 'the factory', hi: 'कारखाना' }, take: 2 },
      { id: 'fish', label: { en: 'the fish', hi: 'मछलियाँ' }, take: 2 }] },

    mount(root, config, api) {
      const c = config || {};
      const users = (c.users || []).slice(0, 6);
      const cap = Number.isInteger(c.capacity) ? c.capacity : 12;
      let on = {}, warned = false;
      const used = () => users.reduce((n, u) => n + (on[u.id] ? u.take : 0), 0);
      const left = () => Math.max(0, cap - used());
      const frac = () => Math.min(1, left() / cap);
      const slotX = (i, n) => Math.round(46 + i * ((W - 92) / Math.max(1, n - 1)));

      function userArt(u, i, n) {
        const x = slotX(i, n), base = 146;
        const onNow = !!on[u.id];
        let s = '<g class="rs-hit" data-key="user:' + esc(u.id) + '" role="button" tabindex="0" aria-label="' + esc(api.t(u.label)) + '">';
        if (u.id === 'farm') {
          s += '<rect x="' + (x - 34) + '" y="100" width="68" height="40" rx="4" fill="#E7EFD8" stroke="#8fbf6a" stroke-width="2"/>';
          for (let r = 0; r < 3; r++) s += '<path d="M' + (x - 26) + ' ' + (112 + r * 12) + ' h52" stroke="#6fae4b" stroke-width="3" stroke-linecap="round"/>';
        } else if (u.id === 'town') {
          s += '<rect x="' + (x - 32) + '" y="98" width="26" height="44" rx="3" fill="#EFE9FB" stroke="' + PLUM + '" stroke-width="2"/>';
          s += '<rect x="' + (x - 2) + '" y="106" width="30" height="36" rx="3" fill="#EFE9FB" stroke="' + PLUM + '" stroke-width="2"/>';
          s += '<rect x="' + (x - 24) + '" y="108" width="8" height="8" fill="' + PLUM + '" opacity=".35"/><rect x="' + (x + 6) + '" y="118" width="8" height="8" fill="' + PLUM + '" opacity=".35"/>';
        } else if (u.id === 'factory') {
          s += '<rect x="' + (x - 32) + '" y="106" width="58" height="38" rx="3" fill="#DCD6CB" stroke="#5c6672" stroke-width="2"/>';
          s += '<rect x="' + (x + 10) + '" y="84" width="10" height="24" rx="2" fill="#9AA5B1" stroke="#5c6672" stroke-width="1.6"/>';
          s += '<path d="M' + (x + 24) + ' 110 q10 -10 18 -3" stroke="#9AA5B1" stroke-width="4" fill="none" stroke-linecap="round"/>';
        } else if (u.id === 'fish') {
          s += '<path d="M' + (x - 20) + ' 150 q20 -14 40 0 q-20 14 -40 0" fill="' + TEAL + '"/><circle cx="' + (x + 10) + '" cy="119" r="2.4" fill="#fff"/>';
        } else if (u.id === 'birds') {
          s += '<path d="M' + (x - 22) + ' 150 q11 -12 22 0 q-11 7 -22 0" fill="none" stroke="' + PLUM + '" stroke-width="3" stroke-linecap="round"/>';
          s += '<path d="M' + (x + 2) + ' 162 q9 -10 18 0 q-9 6 -18 0" fill="none" stroke="' + PLUM + '" stroke-width="2.6" stroke-linecap="round"/>';
        } else {
          s += '<circle cx="' + x + '" cy="122" r="18" fill="#FBF1D3" stroke="' + SAFFRON + '" stroke-width="2"/>';
        }
        s += '<path d="M' + x + ' ' + base + ' L' + x + ' ' + (RIVER_TOP - 6) + '" stroke="' + (onNow ? SKY : '#B9B3A6') + '" stroke-width="' + (onNow ? 8 : 5) + '" stroke-linecap="round" ' + (onNow ? '' : 'stroke-dasharray="7 6"') + '/>';
        // a brass valve: the handle you turn
        s += '<circle cx="' + x + '" cy="' + (base + 2) + '" r="10" fill="url(#rsBrass)" stroke="#8A6B2A" stroke-width="2"/>';
        s += '<path d="M' + (x - 8) + ' ' + (base - 5) + ' a10 10 0 0 1 16 0" fill="none" stroke="#FFF6D8" stroke-width="1.4" opacity=".85"/>';
        s += '<path d="M' + (x - 5) + ' ' + (base + 2) + ' h10 M' + x + ' ' + (base - 3) + ' v10" stroke="' + (onNow ? '#5A4110' : '#8A6B2A') + '" stroke-width="2.6" stroke-linecap="round"/>';
        // a wooden card, with grain, for each user
        s += '<rect class="rs-plate" x="' + (x - 33) + '" y="162" width="66" height="16" rx="4" fill="url(#rsWood)" stroke="' + (onNow ? '#5E3A16' : '#7A4A1E') + '" stroke-width="' + (onNow ? 2.4 : 1.8) + '"/>';
        s += '<path d="M' + (x - 30) + ' 167 h60 M' + (x - 30) + ' 172 h60" stroke="#8A5A2A" stroke-width=".9" opacity=".4"/>';
        s += '<path d="M' + (x - 31) + ' 164 H' + (x + 31) + '" stroke="#F0C795" stroke-width="1.2" opacity=".75"/>';
        s += '<text x="' + x + '" y="174" text-anchor="middle" font-size="10.5" font-weight="800" fill="#3B2410">' + esc(api.t(u.label)) + '</text>';
        s += '</g>';
        return s;
      }

      function scene() {
        const f = frac(), wh = Math.round(WATER_MAX * f), wy = RIVER_BOT - wh;
        let s = '<defs>';
        s += '<linearGradient id="rsSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E8F4FD"/><stop offset="1" stop-color="#FFFDF9"/></linearGradient>';
        s += '<linearGradient id="rsWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FB6DD"/><stop offset="1" stop-color="#2F6E9B"/></linearGradient>';
        s += '<linearGradient id="rsBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6DFA4"/><stop offset=".45" stop-color="#DFBE6E"/><stop offset="1" stop-color="#B98F3F"/></linearGradient>';
        s += '<linearGradient id="rsWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCA968"/><stop offset="1" stop-color="#B0743A"/></linearGradient>';
        s += '</defs>';
        s += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#rsSky)"/>';
        s += '<path d="M0 76 L54 34 L112 76 L170 42 L232 76 L286 46 L370 76 Z" fill="#D8CDB4"/>';
        s += '<path d="M0 76 L370 76 L370 96 L0 96 Z" fill="#EDE5D2"/>';
        s += '<path d="M0 ' + RIVER_TOP + ' Q185 ' + (RIVER_TOP - 12) + ' 370 ' + RIVER_TOP + ' L370 ' + RIVER_BOT + ' Q185 ' + (RIVER_BOT + 12) + ' 0 ' + RIVER_BOT + ' Z" fill="#E2D6BC"/>';
        s += '<path d="M0 ' + (RIVER_BOT + 2) + ' Q185 ' + (RIVER_BOT + 14) + ' 370 ' + (RIVER_BOT + 2) + ' L370 ' + H + ' L0 ' + H + ' Z" fill="#D9C9A8"/>';
        for (let i = 0; i < 9; i++) {
          const gx = 14 + i * 42, gy = 338 + (i % 3) * 10;
          s += '<path d="M' + gx + ' ' + gy + ' q-4 -12 -9 -15 M' + gx + ' ' + gy + ' q0 -14 2 -18 M' + gx + ' ' + gy + ' q6 -12 11 -14" stroke="#7fae5a" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
        }
        s += '<ellipse cx="150" cy="362" rx="9" ry="5" fill="#C9BCA0"/><ellipse cx="172" cy="366" rx="6" ry="4" fill="#BFB296"/>';
        s += '<rect class="rs-water" x="0" y="' + wy + '" width="' + W + '" height="' + wh + '" fill="url(#rsWater)"/>';
        s += '<path d="M0 ' + wy + ' Q92 ' + (wy - 6) + ' 185 ' + wy + ' T370 ' + wy + '" fill="none" stroke="#CFE8FA" stroke-width="3" opacity=".9"/>';
        for (let i = 0; i <= 4; i++) {
          const ty = RIVER_BOT - (WATER_MAX * i) / 4;
          s += '<path d="M4 ' + ty + ' h14" stroke="#8a8578" stroke-width="1.6" opacity=".7"/>';
          s += '<text x="22" y="' + (ty + 4) + '" font-size="9.5" font-weight="700" fill="#6f6a5e">' + Math.round((cap * i) / 4) + '</text>';
        }
        const fishY = f > 0.22 ? Math.min(RIVER_BOT - 18, wy + 26) : RIVER_BOT + 6;
        s += '<g class="rs-fish">';
        s += '<path d="M96 ' + fishY + ' q22 -13 44 0 q-22 13 -44 0" fill="' + (f > 0.22 ? TEAL : '#9AA5B1') + '"/>';
        s += '<path d="M140 ' + fishY + ' l10 -7 v14 z" fill="' + (f > 0.22 ? TEAL : '#9AA5B1') + '"/>';
        s += '<circle cx="106" cy="' + (fishY - 3) + '" r="2.2" fill="#fff"/>';
        s += '</g>';
        s += '<path d="M180 ' + (fishY + 22) + ' q18 -10 36 0 q-18 10 -36 0" fill="' + (f > 0.22 ? '#0d6b63' : '#9AA5B1') + '" opacity=".85"/>';
        if (f <= 0.22) s += '<text x="150" y="' + (RIVER_BOT + 24) + '" text-anchor="middle" font-size="12" font-weight="800" fill="#7a3b12">' + esc(api.t({ en: 'the fish are on the mud', hi: 'मछलियाँ कीचड़ पर रह गईं' })) + '</text>';
        s += '<path d="M296 318 q10 -11 20 0 q-10 6 -20 0" fill="none" stroke="' + PLUM + '" stroke-width="2.6"/>';
        s += '<path d="M330 332 q9 -10 18 0 q-9 6 -18 0" fill="none" stroke="' + PLUM + '" stroke-width="2.2"/>';
        s += '<rect x="338" y="' + (RIVER_TOP - 4) + '" width="26" height="' + (WATER_MAX + 8) + '" rx="4" fill="#FFFDF9" fill-opacity=".92" stroke="#7A4A1E" stroke-width="2.4"/>';
        s += '<path d="M341 ' + (RIVER_TOP + 2) + ' v' + (WATER_MAX - 4) + '" stroke="#DCA968" stroke-width="1.6" opacity=".7"/>';
        s += '<rect x="341" y="' + (RIVER_BOT - wh) + '" width="20" height="' + wh + '" rx="4" fill="url(#rsWater)"/>';
        s += '<text x="351" y="' + (RIVER_TOP + 14) + '" text-anchor="middle" font-size="10.5" font-weight="800" fill="#4a463d">' + esc(api.t({ en: 'left', hi: 'बचा' })) + '</text>';
        s += '<text x="351" y="' + (RIVER_BOT + 18) + '" text-anchor="middle" font-size="12" font-weight="800" fill="' + (f > 0.22 ? TEAL : '#a33b12') + '">' + left() + '/' + cap + '</text>';
        s += '<g class="rs-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="rs-plate" x="288" y="10" width="72" height="28" rx="5" fill="url(#rsWood)" stroke="#7A4A1E" stroke-width="2"/>';
        s += '<path d="M290 15 h68 M290 22 h68 M290 29 h68" stroke="#8A5A2A" stroke-width="1" opacity=".45"/>';
        s += '<text x="324" y="29" text-anchor="middle" font-size="12" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text>';
        s += '</g>';
        users.forEach((u, i) => { s += userArt(u, i, users.length); });
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A river with farms, a town, a factory, fish and birds using it', hi: 'नदी, और उसे इस्तेमाल करते खेत, शहर, कारखाना, मछलियाँ और पक्षी' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div class="rs-wrap" style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      function toggle(id) {
        const u = users.find((x) => x.id === id);
        if (!u) return;
        if (on[id]) { delete on[id]; api.emit('off:' + id); api.record(api.t({ en: 'Switched off ' + u.label.en + '. The river holds ' + left() + ' of ' + cap + '.', hi: u.label.hi + ' बंद किए। नदी में ' + cap + ' में से ' + left() + ' बचा।' })); }
        else {
          on[id] = true; api.emit('on:' + id);
          api.record(api.t({ en: 'Switched on ' + u.label.en + ', which takes ' + u.take + '. The river holds ' + left() + ' of ' + cap + '.', hi: u.label.hi + ' चालू किए, जो ' + u.take + ' लेते हैं। नदी में ' + cap + ' में से ' + left() + ' बचा।' }));
          if (used() > cap) api.emit('over-used');
        }
        if (frac() <= 0.22 && !warned) { warned = true; api.emit('low'); api.nudge({ en: 'The river is nearly empty. The fish have almost no water left. Switch something off, or share less.', hi: 'नदी लगभग ख़ाली है। मछलियों के पास पानी बहुत कम बचा है। कुछ बंद करो, या कम हिस्सा लो।' }); }
        if (frac() > 0.22) warned = false;
        draw();
      }
      draw();
      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { on = {}; warned = false; api.emit('reset'); draw(); return; }
        if (k.indexOf('user:') !== 0) return;
        const id = k.slice(5);
        if (!api.allowed('user:' + id)) { api.nudge('user:' + id); return; }
        toggle(id);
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
