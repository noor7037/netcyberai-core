// NetCyberAI Labs: a corner of the school corridor on an ordinary day. Three things have gone wrong - water spilled by
// the door, a child eating alone with a shut tiffin, a child sitting on the floor holding a grazed knee - and three
// things that help stand in the scene: a mop against the wall, a tiffin carrier on the table, a first-aid box on the
// shelf. The child taps what will put a thing right, the scene changes, and the sunflower on the windowsill lifts its
// head a little each time. Nothing is marked before it is done.
// Config: { scenes: [{ id, kind: 'spill'|'alone'|'hurt', tool: 'mop'|'tiffin'|'aid' }] }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const RIGHT_TOOL = { spill: 'mop', alone: 'tiffin', hurt: 'aid' };
  const TOOL_NAME = { mop: { en: 'the mop', hi: 'पोछा' }, tiffin: { en: 'the tiffin carrier', hi: 'टिफ़िन' }, aid: { en: 'the first-aid box', hi: 'प्राथमिक चिकित्सा का डिब्बा' } };
  const KIND_NAME = { spill: { en: 'water spilled by the door', hi: 'दरवाज़े के पास गिरा पानी' }, alone: { en: 'a child eating alone', hi: 'अकेले खाना खाता बच्चा' }, hurt: { en: 'a child with a grazed knee', hi: 'घुटने पर चोट लगा बच्चा' } };

  function kid(x, y, colour, pose) {
    let g = '<g transform="translate(' + x + ',' + y + ')">';
    g += '<circle cx="0" cy="-26" r="7.5" fill="#E8C9A0" stroke="#B98F5E" stroke-width="1.4"/>';
    g += '<path d="M0 -32 q8 -2 7 6" fill="#2B2B2B" opacity=".8"/>';
    g += '<path d="M-7 -18 q7 -4 14 0 l3 16 h-20 z" fill="' + colour + '" stroke="#3B4A5A" stroke-width="1.2"/>';
    if (pose === 'sit') {
      g += '<path d="M-9 -2 h18" stroke="#3B4A5A" stroke-width="3.4" stroke-linecap="round"/>';
      g += '<path d="M-6 -2 v10 M6 -2 v10" stroke="#E8C9A0" stroke-width="4" stroke-linecap="round"/>';
      g += '<path d="M-8 -16 q-8 6 -6 12 M8 -16 q8 6 6 12" stroke="#E8C9A0" stroke-width="3" fill="none" stroke-linecap="round"/>';
    } else if (pose === 'hold') {
      g += '<path d="M-5 1 q13 3 22 7" stroke="#3B4A5A" stroke-width="4.6" fill="none" stroke-linecap="round"/>';
      g += '<path d="M1 1 q11 5 16 10" stroke="#3B4A5A" stroke-width="4.2" fill="none" stroke-linecap="round"/>';
      g += '<path d="M-8 -16 q-8 6 -6 13 M8 -16 q7 8 10 12" stroke="#E8C9A0" stroke-width="3" fill="none" stroke-linecap="round"/>';
    } else {
      g += '<path d="M-7 -1 v14 M7 -1 v14" stroke="#E8C9A0" stroke-width="4.4" stroke-linecap="round"/>';
      g += '<path d="M-8 -16 q-9 5 -9 12 M8 -16 q9 5 9 12" stroke="#E8C9A0" stroke-width="3" fill="none" stroke-linecap="round"/>';
    }
    return g + '</g>';
  }

  NCA_T.register({
    id: 'schoolcare',
    meta: {
      colour: '#C2338B',
      tier: 'mid',
      name: { en: 'A kind school day', hi: 'स्कूल का एक अच्छा दिन' },
      about: { en: 'Put three small troubles right with the thing that helps, and watch the sunflower lift its head.',
               hi: 'तीन छोटी परेशानियों को सही चीज़ से ठीक करो और सूरजमुखी को सिर उठाते देखो।' },
      subjects: 'evs 4-6 (safety at school, caring for others), social-emotional learning',
      config: "{ scenes: [{ id, kind: 'spill'|'alone'|'hurt', tool: 'mop'|'tiffin'|'aid' }] }",
      targets: ['tool:mop', 'tool:tiffin', 'tool:aid', 'reset'],
      events: ['helped:<id>', 'reset'],
      notes: 'The pairing is a domain rule checked in code: a mop for spilled water, a tiffin for a child with nothing to eat, first aid for a grazed knee. A config cannot pair a mop with a hurt knee.',
    },
    css: `
.sc-hit { cursor: pointer; }
.sc-hit:focus-visible .sc-ring { stroke: #02CFF9; stroke-width: 4; }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const s = c.scenes;
      if (!Array.isArray(s) || s.length < 2 || s.length > 3) e.push('scenes must list 2 or 3 troubles');
      else {
        const ids = new Set(), kinds = new Set();
        s.forEach((x, i) => {
          if (!x || typeof x.id !== 'string' || !/^[a-z0-9-]+$/.test(x.id)) e.push('scene ' + (i + 1) + ' needs a short id');
          else if (ids.has(x.id)) e.push('scene id ' + x.id + ' is used twice'); else ids.add(x.id);
          if (!x || !RIGHT_TOOL[x.kind]) e.push('scene ' + (i + 1) + ' kind must be spill, alone or hurt');
          else if (kinds.has(x.kind)) e.push('two scenes are both ' + x.kind); else kinds.add(x.kind);
          if (x && RIGHT_TOOL[x.kind] && x.tool !== RIGHT_TOOL[x.kind]) e.push('scene ' + (i + 1) + ': a ' + x.kind + ' is put right with ' + RIGHT_TOOL[x.kind] + ', not ' + x.tool);
        });
      }
      return e;
    },

    keys(config) {
      const s = (config || {}).scenes || [];
      return {
        targets: [...new Set(s.map((x) => 'tool:' + x.tool)), 'reset'],
        events: [...s.map((x) => 'helped:' + x.id), 'reset'],
      };
    },

    demo: {
      scenes: [
        { id: 'spill', kind: 'spill', tool: 'mop' },
        { id: 'alone', kind: 'alone', tool: 'tiffin' },
        { id: 'hurt', kind: 'hurt', tool: 'aid' }],
    },

    mount(root, config, api) {
      const c = config || {};
      const scenes = (c.scenes || []).slice(0, 3);
      const fixed = {};
      const done = (kind) => scenes.some((s) => s.kind === kind && fixed[s.id]);
      const good = () => scenes.filter((s) => fixed[s.id]).length;

      function mopArt() {
        let g = '<g transform="translate(42,208) rotate(11)">';
        g += '<path d="M0 0 v-88" stroke="#A8823F" stroke-width="4.6" stroke-linecap="round"/>';
        g += '<path d="M-13 0 q13 -7 26 0 l-4 16 q-9 6 -18 0 z" fill="#D8CFB4" stroke="#A79C7C" stroke-width="1.6"/>';
        g += '<path d="M-11 4 l-2 11 M-5 5 l-1 12 M1 5 l1 12 M7 5 l2 11 M12 4 l3 10" stroke="#B7AC8C" stroke-width="1.6"/>';
        g += '<path d="M-13 0 h26" stroke="#8A7C58" stroke-width="1.6"/>';
        return g + '</g>';
      }
      function tiffinArt(x, y, sc) {
        const k = sc || 1;
        let g = '<g transform="translate(' + x + ',' + y + ') scale(' + k + ')">';
        g += '<path d="M-16 0 q16 5 32 0 v-9 q-16 5 -32 0 z" fill="#D8E3E8" stroke="#5C7A8A" stroke-width="1.6"/>';
        g += '<path d="M-16 -9 q16 5 32 0 v-9 q-16 5 -32 0 z" fill="#EAF2F5" stroke="#5C7A8A" stroke-width="1.6"/>';
        g += '<ellipse cx="0" cy="-18" rx="16" ry="4.6" fill="#C9D6DD" stroke="#5C7A8A" stroke-width="1.6"/>';
        g += '<path d="M0 -22 v-7" stroke="#5C7A8A" stroke-width="2.4"/>';
        g += '<path d="M-8 -32 q8 -6 16 0" fill="none" stroke="#5C7A8A" stroke-width="2.4"/>';
        g += '<path d="M-16 -18 v7 M16 -18 v7" stroke="#9AA5B1" stroke-width="1.8"/>';
        return g + '</g>';
      }
      function aidArt() {
        let g = '<g transform="translate(332,168)">';
        g += '<rect x="-20" y="-14" width="40" height="26" rx="3" fill="#FFFFFF" stroke="#9AA5B1" stroke-width="1.8"/>';
        g += '<path d="M0 -10 v18 M-9 -1 h18" stroke="#C4231B" stroke-width="5" stroke-linecap="round"/>';
        g += '<path d="M-6 -14 v-5 h12 v5" fill="none" stroke="#9AA5B1" stroke-width="2"/>';
        return g + '</g>';
      }
      function sunflower(x, y) {
        const n = good(), a = -20 + n * 7;
        let g = '<g transform="translate(' + x + ',' + y + ') scale(1.35)">';
        g += '<path d="M-9 0 h18 l-3 14 h-12 z" fill="#C4703A" stroke="#8A4A1E" stroke-width="1.6"/>';
        g += '<path d="M0 -4 v-24" stroke="#4E8C34" stroke-width="3"/>';
        g += '<path d="M0 -16 q-9 -2 -11 -8 q9 -2 11 8" fill="#5C9A46" stroke="#2F5E1C" stroke-width="1.2"/>';
        g += '<g transform="translate(0,-30) rotate(' + a + ')">';
        for (let i = 0; i < 8; i++) {
          const t = (i / 8) * Math.PI * 2;
          g += '<ellipse cx="' + (Math.cos(t) * 9).toFixed(1) + '" cy="' + (Math.sin(t) * 9).toFixed(1) + '" rx="4.6" ry="3" fill="' + (n > 0 ? '#FFC93C' : '#D9C08A') + '" stroke="#C99A1E" stroke-width="1"/>';
        }
        g += '<circle r="6.4" fill="#7A4A1E" stroke="#4A2B0C" stroke-width="1.2"/>';
        g += '<circle cx="-2" cy="-1" r="1.1" fill="#FFE9A8"/><circle cx="2" cy="1.5" r="1.1" fill="#FFE9A8"/>';
        g += '</g></g>';
        return g;
      }

      function scene() {
        let s = '<defs><linearGradient id="scWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EAF2FB"/><stop offset="1" stop-color="#DCE8F6"/></linearGradient></defs>';
        s += '<rect width="' + W + '" height="' + H + '" fill="url(#scWall)"/>';
        s += '<rect x="0" y="210" width="' + W + '" height="' + (H - 210) + '" fill="#E4D6BC"/>';
        s += '<path d="M0 210 h' + W + '" stroke="#B7A487" stroke-width="2"/>';
        for (let x = 0; x < W; x += 60) s += '<path d="M' + x + ' 210 L' + (x - 40) + ' ' + H + '" stroke="#D6C6A8" stroke-width="1.2"/>';
        // window with the sunflower on the sill
        s += '<rect x="196" y="36" width="104" height="86" rx="3" fill="#CFE9F7" stroke="#8A6B4A" stroke-width="3"/>';
        s += '<path d="M248 36 v86 M196 79 h104" stroke="#8A6B4A" stroke-width="2.4"/>';
        s += '<path d="M200 118 q22 -34 46 -30 q24 4 30 30" fill="#BFE0F5" opacity=".7"/>';
        s += '<rect x="188" y="120" width="120" height="9" rx="2" fill="#C9A06A" stroke="#8A6B3A" stroke-width="1.6"/>';
        s += sunflower(248, 117);
        // the shelf with the first-aid box
        s += '<rect x="296" y="182" width="70" height="9" rx="2" fill="#C9A06A" stroke="#8A6B3A" stroke-width="1.6"/>';
        // the puddle and the child who has just walked through it
        if (!done('spill')) {
          s += '<ellipse cx="66" cy="326" rx="36" ry="11" fill="#9FC9DE" stroke="#6B9AB0" stroke-width="1.6" opacity=".9"/>';
          s += '<ellipse cx="58" cy="323" rx="10" ry="3" fill="#CFE9F7" opacity=".8"/>';
          s += '<path d="M96 322 l14 -3 M98 328 l15 1" stroke="#7FA9BE" stroke-width="1.6" stroke-linecap="round"/>';
        } else {
          s += '<path d="M40 326 q26 6 52 0" stroke="#B7A487" stroke-width="2" fill="none"/>';
          s += '<path d="M52 320 l6 4 l10 -12" stroke="#1B5E20" stroke-width="3" fill="none" stroke-linecap="round"/>';
        }
        s += kid(108, 322, '#2563EB', 'walk');
        // the bench, the lonely child, and the friend who joins
        s += '<rect x="150" y="258" width="112" height="11" rx="3" fill="#C9A06A" stroke="#8A6B3A" stroke-width="2"/>';
        s += '<path d="M160 269 v16 M252 269 v16" stroke="#8A6B3A" stroke-width="3"/>';
        s += kid(196, 254, '#E8702A', 'sit');
        if (!done('alone')) {
          s += tiffinArt(220, 257, 0.85);
        } else {
          s += tiffinArt(216, 257, 0.95);
          s += kid(232, 254, '#15803D', 'sit');
          s += '<path d="M206 240 q10 -8 22 -2" stroke="#C2338B" stroke-width="1.6" fill="none"/>';
        }
        // the child on the floor with a grazed knee
        if (!done('hurt')) {
          s += kid(316, 328, '#8B3DFF', 'hold');
          s += '<circle cx="332" cy="336" r="3.6" fill="#C4231B" opacity=".9"/>';
          s += '<path d="M306 344 q16 4 32 0" stroke="#B7A487" stroke-width="1.4" fill="none"/>';
        } else {
          s += kid(316, 328, '#8B3DFF', 'walk');
          s += '<rect x="316" y="312" width="10" height="7" rx="2" fill="#FFFFFF" stroke="#9AA5B1" stroke-width="1.2"/>';
          s += '<path d="M318 315 h6" stroke="#C4231B" stroke-width="1.4"/>';
        }
        // the three things that help, drawn in the scene
        if (scenes.some((x) => x.tool === 'mop')) {
          s += '<g class="sc-hit" data-key="tool:mop" role="button" tabindex="0" aria-label="' + esc(api.t(TOOL_NAME.mop)) + '">';
          s += '<rect class="sc-ring" x="16" y="112" width="52" height="112" fill="transparent"/>' + mopArt() + '</g>';
        }
        if (scenes.some((x) => x.tool === 'tiffin')) {
          s += '<g class="sc-hit" data-key="tool:tiffin" role="button" tabindex="0" aria-label="' + esc(api.t(TOOL_NAME.tiffin)) + '">';
          s += '<rect class="sc-ring" x="84" y="192" width="62" height="52" fill="transparent"/>' + tiffinArt(114, 231, 1.15) + '</g>';
        }
        if (scenes.some((x) => x.tool === 'aid')) {
          s += '<g class="sc-hit" data-key="tool:aid" role="button" tabindex="0" aria-label="' + esc(api.t(TOOL_NAME.aid)) + '">';
          s += '<rect class="sc-ring" x="306" y="146" width="54" height="44" fill="transparent"/>' + aidArt() + '</g>';
        }
        s += '<g class="sc-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="sc-ring" x="286" y="352" width="72" height="24" rx="4" fill="#DCA968" stroke="#6E3F16" stroke-width="2"/>';
        s += '<text x="322" y="369" text-anchor="middle" font-size="11" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A school corridor with a mop, a tiffin carrier and a first-aid box, a puddle by the door, a child alone on the bench and a child on the floor',
            hi: 'स्कूल का बरामदा, पोछा, टिफ़िन और प्राथमिक चिकित्सा का डिब्बा, दरवाज़े के पास पानी, बेंच पर अकेला बच्चा और फ़र्श पर बैठा बच्चा' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { Object.keys(fixed).forEach((x) => delete fixed[x]); draw(); api.emit('reset'); return; }
        if (k.indexOf('tool:') !== 0) return;
        const tool = k.slice(5);
        if (!api.allowed('tool:' + tool)) { api.nudge('tool:' + tool); return; }
        const sc = scenes.find((x) => x.tool === tool);
        if (!sc) return;
        fixed[sc.id] = true; draw();
        api.emit('helped:' + sc.id);
        api.record(api.t({ en: KIND_NAME[sc.kind].en + ': put right with ' + TOOL_NAME[tool].en + '.', hi: KIND_NAME[sc.kind].hi + ': ' + TOOL_NAME[tool].hi + ' से ठीक किया।' }));
        if (scenes.every((x) => fixed[x.id])) api.celebrate();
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
