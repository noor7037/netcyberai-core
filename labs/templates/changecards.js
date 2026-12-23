// NetCyberAI Labs: a bench of real little scenes, each showing water changing. Tap a scene and look closely, then name
// the change from the wooden chips along the bottom. A scene already named shows a tick on its frame. The scenes are
// drawn from their kind, so the same bench fits any set of changes.
// Config: { scenes: [{ id, title:{en,hi}, change: 'melting'|'evaporation'|'condensation'|'freezing' }] (2-4) }
(function () {
  const { esc } = window.NCA_LIB;
  const SKY = '#0369A1', PLUM = '#6D28D9', SAFFRON = '#E8702A', TEAL = '#0F766E', INK = '#1C1B1A';
  const W = 370, H = 385;
  const KINDS = ['melting', 'evaporation', 'condensation', 'freezing'];
  const KIND_LABEL = {
    melting: { en: 'melting', hi: 'पिघलना' },
    evaporation: { en: 'evaporation', hi: 'वाष्प बनना' },
    condensation: { en: 'condensation', hi: 'संघनन' },
    freezing: { en: 'freezing', hi: 'जमना' },
  };

  NCA_T.register({
    id: 'changecards',
    meta: {
      colour: "#6D28D9",
      tier: "mid",
      name: { en: "Change bench", hi: "बदलाव की मेज़" },
      about: { en: "Look at four small scenes of water changing, then name each change from the wooden chips.", hi: "पानी बदलते चार छोटे दृश्य देखो, फिर लकड़ी के टुकड़ों से हर बदलाव का नाम बताओ।" },
      subjects: "evs 4-5 (changes around us), science 6-7 (physical changes)",
      config: "{ scenes: [{ id, title: {en,hi}, change: 'melting'|'evaporation'|'condensation'|'freezing' }] (2-4) }",
      targets: ["scene:<id>", "chip:melting", "chip:evaporation", "chip:condensation", "chip:freezing", "reset"],
      events: ["opened:<id>", "answered:right", "answered:wrong", "all-done", "reset"],
      notes: "Each scene is drawn from its kind, so the same bench fits any set of changes. A solved scene keeps its tick, and the chips stay separate so each one reads as a thing to tap.",
    },
    css: `
.cc-hit { cursor: pointer; }
.cc-hit:focus-visible .cc-frame { stroke: #02CFF9; stroke-width: 4; }
@keyframes cc-drip { 0% { transform: translateY(0); opacity: 0; } 30% { opacity: 1; } 100% { transform: translateY(14px); opacity: 0; } }
@keyframes cc-wisp { 0% { opacity: 0; transform: translateY(4px); } 40% { opacity: .9; } 100% { opacity: 0; transform: translateY(-16px); } }
.cc-drip { animation: cc-drip 2.4s linear infinite; }
.cc-wisp { animation: cc-wisp 2.8s linear infinite; }
@media (prefers-reduced-motion: reduce) { .cc-drip, .cc-wisp { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const sc = c.scenes;
      if (!Array.isArray(sc) || sc.length < 2 || sc.length > 4) e.push('scenes must list 2 to 4 scenes');
      else {
        const ids = new Set();
        sc.forEach((s, i) => {
          if (!s || typeof s.id !== 'string' || !/^[a-z0-9-]+$/.test(s.id)) e.push('scene ' + (i + 1) + ' needs a short id');
          else if (ids.has(s.id)) e.push('scene id ' + s.id + ' is used twice'); else ids.add(s.id);
          if (!s || !s.title || !s.title.en || !s.title.hi) e.push('scene ' + (i + 1) + ' needs a title in both languages');
          if (!s || !KINDS.includes(s.change)) e.push('scene ' + (i + 1) + ' change must be melting, evaporation, condensation or freezing');
        });
      }
      return e;
    },

    keys(config) {
      const sc = (config || {}).scenes || [];
      return {
        targets: [...sc.map((s) => 'scene:' + s.id), ...KINDS.map((k) => 'chip:' + k), 'reset'],
        events: [...sc.map((s) => 'opened:' + s.id), 'answered:right', 'answered:wrong', 'all-done', 'reset'],
      };
    },

    demo: {
      scenes: [
        { id: 'hand', title: { en: 'ice in a warm hand', hi: 'गरम हाथ में बर्फ़' }, change: 'melting' },
        { id: 'cloth', title: { en: 'wet cloth in the sun', hi: 'धूप में गीला कपड़ा' }, change: 'evaporation' },
        { id: 'glass', title: { en: 'drops on a cold glass', hi: 'ठंडे गिलास पर बूँदें' }, change: 'condensation' },
        { id: 'icebox', title: { en: 'water in the freezer', hi: 'फ़्रीज़र में पानी' }, change: 'freezing' }],
    },

    mount(root, config, api) {
      const c = config || {};
      const scenes = (c.scenes || []).slice(0, 4);
      const solved = {};
      let picked = null;

      function art(kind, cx, cy) {
        // each scene drawn as itself, small
        if (kind === 'melting') {
          return '<path d="M' + (cx - 30) + ' ' + (cy + 22) + ' q30 -22 60 0 q-6 12 -30 12 q-24 0 -30 -12" fill="#F2C9A0" stroke="#C99A6A" stroke-width="1.8"/>' +
            '<rect x="' + (cx - 12) + '" y="' + (cy - 16) + '" width="24" height="22" rx="4" fill="#DCEEF9" stroke="#7FB6DD" stroke-width="1.8"/>' +
            '<g class="cc-drip"><path d="M' + (cx - 4) + ' ' + (cy + 8) + ' q3 5 0 7 q-3 -2 0 -7" fill="' + SKY + '"/><path d="M' + (cx + 8) + ' ' + (cy + 8) + ' q3 5 0 7 q-3 -2 0 -7" fill="' + SKY + '"/></g>';
        }
        if (kind === 'evaporation') {
          return '<circle cx="' + (cx - 30) + '" cy="' + (cy - 16) + '" r="12" fill="#FFD23F" stroke="#E0A800" stroke-width="1.8"/>' +
            '<path d="M' + (cx - 14) + ' ' + (cy - 18) + ' h30 l-4 34 h-22 z" fill="#CFE3F5" stroke="#7FB6DD" stroke-width="1.8"/>' +
            '<path d="M' + (cx + 22) + ' ' + (cy - 22) + ' v36" stroke="#8a6a4a" stroke-width="2.4"/><path d="M' + (cx + 22) + ' ' + (cy - 22) + ' h-30" stroke="#8a6a4a" stroke-width="2.4"/>' +
            '<g class="cc-wisp"><path d="M' + (cx - 6) + ' ' + (cy - 4) + ' q5 -8 0 -14 M' + (cx + 4) + ' ' + (cy - 2) + ' q-5 -8 0 -14" stroke="#BFD9E8" stroke-width="2.6" fill="none" stroke-linecap="round"/></g>';
        }
        if (kind === 'condensation') {
          return '<rect x="' + (cx - 16) + '" y="' + (cy - 24) + '" width="32" height="48" rx="5" fill="#FFFFFF" fill-opacity=".75" stroke="#5F7C8C" stroke-width="2"/>' +
            '<rect x="' + (cx - 13) + '" y="' + (cy - 6) + '" width="26" height="27" rx="3" fill="#BFE0F5" opacity=".9"/>' +
            '<circle cx="' + (cx - 7) + '" cy="' + (cy - 14) + '" r="2.4" fill="' + SKY + '"/><circle cx="' + (cx + 5) + '" cy="' + (cy - 18) + '" r="2" fill="' + SKY + '"/><circle cx="' + (cx + 9) + '" cy="' + (cy - 8) + '" r="1.8" fill="' + SKY + '"/>' +
            '<circle cx="' + (cx + 22) + '" cy="' + (cy + 10) + '" r="2" fill="' + SKY + '" opacity=".8"/>';
        }
        return '<rect x="' + (cx - 26) + '" y="' + (cy - 26) + '" width="52" height="52" rx="4" fill="#EAF2F8" stroke="#5F7C8C" stroke-width="2"/>' +
          '<rect x="' + (cx - 20) + '" y="' + (cy - 20) + '" width="40" height="40" rx="3" fill="#DCEAF4" stroke="#B9C9D4" stroke-width="1.4"/>' +
          '<rect x="' + (cx - 12) + '" y="' + (cy - 4) + '" width="24" height="18" rx="3" fill="#CFE8F6" stroke="#7FB6DD" stroke-width="1.6"/>' +
          '<path d="M' + (cx - 6) + ' ' + (cy + 6) + ' l6 -8 l6 8 z" fill="#FFFFFF" opacity=".8"/>';
      }

      function scene() {
        let s = '<defs>';
        s += '<linearGradient id="ccBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4F1E8"/><stop offset="1" stop-color="#E4D6BC"/></linearGradient>';
        s += '<linearGradient id="ccWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCA968"/><stop offset="1" stop-color="#B0743A"/></linearGradient>';
        s += '<linearGradient id="ccBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6DFA4"/><stop offset=".45" stop-color="#DFBE6E"/><stop offset="1" stop-color="#B98F3F"/></linearGradient>';
        s += '</defs>';
        s += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#ccBg)"/>';
        s += '<rect x="0" y="316" width="' + W + '" height="' + (H - 316) + '" fill="#E4D6BC"/>';
        s += '<path d="M0 316 h' + W + '" stroke="#B9A98A" stroke-width="2.4"/>';
        // the scenes, two by two, each in a wooden frame with its title on the frame
        scenes.forEach((sc, i) => {
          const col = i % 2, row = Math.floor(i / 2);
          const x = 12 + col * 178, y = 10 + row * 156, w = 168, h = 146;
          const isPicked = picked === sc.id, isSolved = solved[sc.id];
          s += '<g class="cc-hit' + (isPicked ? ' cc-pick' : '') + '" data-key="scene:' + esc(sc.id) + '" role="button" tabindex="0" aria-label="' + esc(api.t(sc.title)) + '">';
          s += '<rect class="cc-frame" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" fill="#FFFDF9" stroke="' + (isPicked ? '#8A6B2A' : isSolved ? TEAL : '#B9A98A') + '" stroke-width="' + (isPicked ? 4 : 2) + '"/>';
          s += art(sc.change, x + w / 2, y + 56);
          s += '<rect x="' + (x + 6) + '" y="' + (y + h - 34) + '" width="' + (w - 12) + '" height="28" rx="4" fill="url(#ccWood)" stroke="#7A4A1E" stroke-width="1.8"/>';
          s += '<path d="M' + (x + 8) + ' ' + (y + h - 29) + ' h' + (w - 16) + '" stroke="#8A5A2A" stroke-width="1" opacity=".45"/>';
          s += '<text x="' + (x + w / 2) + '" y="' + (y + h - 15) + '" text-anchor="middle" font-size="11" font-weight="800" fill="#3B2410">' + esc(api.t(sc.title)) + '</text>';
          if (isSolved) s += '<path d="M' + (x + w - 26) + ' ' + (y + 18) + ' l7 8 l12 -16" stroke="' + TEAL + '" stroke-width="4" fill="none" stroke-linecap="round"/>';
          s += '</g>';
        });
        // the four wooden chips to name the change
        KINDS.forEach((k, i) => {
          // each word is its own wooden chip: its own edge, its own grain, and a gap from its neighbours
          const cw = 80, x = 6 + i * 86, y = 322, hh = 26;
          const used = scenes.some((sc) => solved[sc.id] && sc.change === k);
          s += '<g class="cc-hit" data-key="chip:' + k + '" role="button" tabindex="0" aria-label="' + esc(api.t(KIND_LABEL[k])) + '">';
          s += '<rect x="' + x + '" y="' + (y + 2) + '" width="' + cw + '" height="' + hh + '" rx="4" fill="#8A5A2A" opacity=".45"/>';
          s += '<rect class="cc-frame" x="' + x + '" y="' + y + '" width="' + cw + '" height="' + hh + '" rx="4" fill="url(#ccWood)" stroke="' + (used ? '#8A6B2A' : '#6E3F16') + '" stroke-width="' + (used ? 2.8 : 2) + '"/>';
          s += '<path d="M' + (x + 3) + ' ' + (y + 3) + ' H' + (x + cw - 3) + '" stroke="#F5D2A6" stroke-width="1.4" opacity=".85"/>';
          s += '<path d="M' + (x + 3) + ' ' + (y + 11) + ' q' + (cw / 2) + ' 2 ' + (cw - 6) + ' 0 M' + (x + 3) + ' ' + (y + 18) + ' q' + (cw / 2) + ' -2 ' + (cw - 6) + ' 0" stroke="#8A5A2A" stroke-width="1" fill="none" opacity=".35"/>';
          s += '<text x="' + (x + cw / 2) + '" y="' + (y + 17) + '" text-anchor="middle" font-size="9.5" font-weight="800" fill="#3B2410">' + esc(api.t(KIND_LABEL[k])) + '</text>';
          if (used) s += '<path d="M' + (x + cw - 14) + ' ' + (y + 6) + ' l4 4 l6 -7" stroke="#1d5c14" stroke-width="2" fill="none" stroke-linecap="round"/>';
          s += '</g>';
        });
        // the drawn start-again plaque
        s += '<g class="cc-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="cc-frame" x="292" y="356" width="70" height="24" rx="4" fill="url(#ccWood)" stroke="#6E3F16" stroke-width="2"/>';
        s += '<path d="M294 360 h66" stroke="#F5D2A6" stroke-width="1.2" opacity=".8"/>';
        s += '<text x="327" y="372" text-anchor="middle" font-size="10.5" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text>';
        s += '</g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'Four little scenes of water changing, and wooden chips naming each change', hi: 'पानी बदलने के चार छोटे दृश्य, और हर बदलाव के नाम के लकड़ी के टुकड़े' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div class="cc-wrap" style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();
      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { picked = null; Object.keys(solved).forEach((x) => delete solved[x]); api.emit('reset'); draw(); return; }
        if (k.indexOf('scene:') === 0) {
          const id = k.slice(6);
          if (!api.allowed('scene:' + id)) { api.nudge('scene:' + id); return; }
          picked = id; draw(); api.emit('opened:' + id);
          const sc = scenes.find((x) => x.id === id);
          if (sc) api.record(api.t({ en: 'Look at this one: ' + sc.title.en + '.', hi: 'इसे देखो: ' + sc.title.hi + '।' }));
          return;
        }
        if (k.indexOf('chip:') !== 0) return;
        const kind = k.slice(5);
        if (!api.allowed('chip:' + kind)) { api.nudge('chip:' + kind); return; }
        const sc = scenes.find((x) => x.id === picked);
        if (!sc) { api.nudge({ en: 'Tap a scene first, then name its change.', hi: 'पहले कोई दृश्य छुओ, फिर उसका बदलाव बताओ।' }); return; }
        if (sc.change === kind) {
          solved[sc.id] = true; picked = null; draw();
          api.emit('answered:right');
          api.record(api.t({ en: 'Yes: ' + sc.title.en + ' is ' + KIND_LABEL[kind].en + '.', hi: 'हाँ: ' + sc.title.hi + ' में ' + KIND_LABEL[kind].hi + ' हो रहा है।' }));
          if (Object.keys(solved).length === scenes.length) { api.emit('all-done'); api.celebrate(); }
        } else {
          api.emit('answered:wrong');
          api.nudge(api.t({ en: 'Look again: is the water turning to liquid, to vapour, to drops, or to solid ice?', hi: 'फिर देखो: पानी द्रव बन रहा है, वाष्प, बूँदें, या ठोस बर्फ़?' }));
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
