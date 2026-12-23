// NetCyberAI Labs: two real jars on a bench, one for freshwater and one for salty water, and a tray of places water
// comes from, each drawn as itself: a rain cloud over a pot, the sea with a boat, a still lake with reeds, a well with
// its bucket, ice cubes, ocean waves. Tap a place, then tap the jar it belongs in. A right one drops into the jar; a
// wrong one shakes back and says why. Every control is drawn inside the scene.
// Config: { sources: [{ id, label, salty }] (4-8) }
(function () {
  const { esc } = window.NCA_LIB;
  const SKY = '#0369A1', PLUM = '#6D28D9', TEAL = '#0F766E', LEAF = '#22C55E', INK = '#1C1B1A';
  const W = 370, H = 385;
  const JAR_Y = 214, JAR_H = 128, JAR_W = 128;

  NCA_T.register({
    id: 'waterjars',
    meta: {
      colour: "#0F766E",
      tier: "easy",
      name: { en: "Two jars", hi: "दो जार" },
      about: { en: "Pick a place water comes from and drop it into the freshwater jar or the salty jar; the jar fills as you go.", hi: "पानी के स्रोत को चुनो और मीठे या खारे जार में डालो; जार भरता जाता है।" },
      subjects: "evs 3-5 (water, sources, salt), science 6 (water)",
      config: "{ sources: [{ id, label: {en,hi}, salty: boolean }] (4-8, at least one of each) }",
      targets: ["card:<id>", "jar:fresh", "jar:salty", "reset"],
      events: ["placed:<id>", "correct:<id>", "wrong:<id>", "sorted", "reset"],
      notes: "The salty flag is the only truth the template holds, so a lab cannot mark the sea as freshwater. Each place is drawn as itself in a wooden frame, and a placed one drops into its jar.",
    },
    css: `
.wj-hit { cursor: pointer; }
.wj-hit:focus-visible .wj-frame { stroke: #02CFF9; stroke-width: 4; }
.wj-pick .wj-frame { stroke: #FF7A1A; stroke-width: 4; }
@keyframes wj-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
.wj-bad { animation: wj-shake .4s; }
@media (prefers-reduced-motion: reduce) { .wj-bad { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const src = c.sources;
      if (!Array.isArray(src) || src.length < 4 || src.length > 8) e.push('sources must list 4 to 8 sources');
      else {
        const ids = new Set();
        src.forEach((s, i) => {
          if (!s || typeof s.id !== 'string' || !/^[a-z0-9-]+$/.test(s.id)) e.push('source ' + (i + 1) + ' needs a short id');
          else if (ids.has(s.id)) e.push('source id ' + s.id + ' is used twice'); else ids.add(s.id);
          if (!s || !s.label || !s.label.en || !s.label.hi) e.push('source ' + (i + 1) + ' needs a label in both languages');
          if (!s || typeof s.salty !== 'boolean') e.push('source ' + (i + 1) + ' needs salty true or false');
        });
      }
      return e;
    },

    keys(config) {
      const src = (config || {}).sources || [];
      return {
        targets: [...src.map((s) => 'card:' + s.id), 'jar:fresh', 'jar:salty', 'reset'],
        events: [...src.map((s) => 'placed:' + s.id), ...src.map((s) => 'correct:' + s.id), ...src.map((s) => 'wrong:' + s.id), 'sorted', 'reset'],
      };
    },

    demo: {
      sources: [
        { id: 'rain', label: { en: 'rain', hi: 'बारिश' }, salty: false },
        { id: 'sea', label: { en: 'sea', hi: 'समुद्र' }, salty: true },
        { id: 'lake', label: { en: 'lake', hi: 'झील' }, salty: false },
        { id: 'well', label: { en: 'well', hi: 'कुआँ' }, salty: false },
        { id: 'ice', label: { en: 'ice', hi: 'बर्फ़' }, salty: false },
        { id: 'ocean', label: { en: 'ocean', hi: 'महासागर' }, salty: true },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const src = (c.sources || []).slice(0, 8);
      let picked = null, placed = {}, bad = null;

      function mini(s, cx, cy) {
        // each source drawn as itself, small, in its own frame
        if (s.id === 'rain') return '<ellipse cx="' + cx + '" cy="' + (cy - 8) + '" rx="17" ry="9" fill="#9FB3C8"/><path d="M' + (cx - 10) + ' ' + (cy + 2) + ' l-2 8 M' + cx + ' ' + (cy + 2) + ' l-2 8 M' + (cx + 10) + ' ' + (cy + 2) + ' l-2 8" stroke="' + SKY + '" stroke-width="2" stroke-linecap="round"/>';
        if (s.id === 'sea') return '<path d="M' + (cx - 24) + ' ' + (cy + 6) + ' q12 -10 24 0 q12 10 24 0" fill="none" stroke="' + SKY + '" stroke-width="3"/><path d="M' + (cx - 12) + ' ' + (cy - 4) + ' h24 l-6 8 h-12 z" fill="#F4EEE2" stroke="#8a6a4a" stroke-width="1.6"/><path d="M' + cx + ' ' + (cy - 4) + ' v-12 l10 6 z" fill="#FFFFFF" stroke="#8a6a4a" stroke-width="1.4"/>';
        if (s.id === 'ocean') return '<path d="M' + (cx - 26) + ' ' + (cy - 6) + ' h52" stroke="#9FB6C6" stroke-width="1.4" opacity=".7"/><path d="M' + (cx - 26) + ' ' + (cy + 4) + ' q13 -14 26 0 q13 14 26 0" fill="none" stroke="' + SKY + '" stroke-width="3.4"/><path d="M' + (cx - 26) + ' ' + (cy + 12) + ' q13 -10 26 0 q13 10 26 0" fill="none" stroke="#2F6E9B" stroke-width="2.4" opacity=".8"/>';
        if (s.id === 'lake') return '<path d="M' + (cx - 26) + ' ' + (cy + 4) + ' q26 -8 52 0 q-26 8 -52 0" fill="#BFE0F5" stroke="' + SKY + '" stroke-width="2"/><path d="M' + (cx - 18) + ' ' + (cy + 2) + ' v-14 M' + (cx - 12) + ' ' + (cy + 2) + ' v-10" stroke="' + LEAF + '" stroke-width="2.4" stroke-linecap="round"/>';
        if (s.id === 'well') return '<path d="M' + (cx - 18) + ' ' + (cy + 8) + ' v-18 h36 v18 z" fill="#B9AC90" stroke="#8a7a5c" stroke-width="2"/><path d="M' + (cx - 22) + ' ' + (cy - 10) + ' l22 -12 l22 12" fill="none" stroke="#8a6a4a" stroke-width="2.6"/><rect x="' + (cx - 5) + '" y="' + (cy - 8) + '" width="10" height="9" fill="#8a6a4a"/>';
        if (s.id === 'ice') return '<rect x="' + (cx - 16) + '" y="' + (cy - 10) + '" width="16" height="16" rx="3" fill="#DCEEF9" stroke="#9FB6C6" stroke-width="1.6"/><rect x="' + (cx - 2) + '" y="' + (cy - 2) + '" width="16" height="16" rx="3" fill="#EAF6FD" stroke="#9FB6C6" stroke-width="1.6"/>';
        if (s.id === 'river') return '<path d="M' + (cx - 26) + ' ' + (cy - 4) + ' q14 8 26 2 q14 -6 26 2" fill="none" stroke="' + SKY + '" stroke-width="4" stroke-linecap="round"/>';
        return '<circle cx="' + cx + '" cy="' + cy + '" r="13" fill="#BFE0F5" stroke="' + SKY + '" stroke-width="2"/>';
      }

      function jar(x, salty, items) {
        let s = '<g class="wj-hit" data-key="jar:' + (salty ? 'salty' : 'fresh') + '" role="button" tabindex="0" aria-label="' + esc(api.t(salty ? { en: 'the salty jar', hi: 'खारे पानी का जार' } : { en: 'the freshwater jar', hi: 'मीठे पानी का जार' })) + '">';
        // a real glass jar: rim, body, water, a shine, a label card
        s += '<rect class="wj-frame" x="' + x + '" y="' + JAR_Y + '" width="' + JAR_W + '" height="' + JAR_H + '" rx="14" fill="#FFFFFF" fill-opacity=".55" stroke="#9FB6C6" stroke-width="3"/>';
        s += '<rect x="' + (x + 4) + '" y="' + (JAR_Y + 22) + '" width="' + (JAR_W - 8) + '" height="' + (JAR_H - 30) + '" rx="10" fill="' + (salty ? '#7FB6DD' : '#BFE0F5') + '" opacity=".9"/>';
        s += '<rect x="' + (x - 5) + '" y="' + (JAR_Y - 7) + '" width="' + (JAR_W + 10) + '" height="11" rx="5" fill="#DDE8F0" stroke="#9FB6C6" stroke-width="2"/>';
        s += '<path d="M' + (x + 14) + ' ' + (JAR_Y + 34) + ' v' + (JAR_H - 54) + '" stroke="#FFFFFF" stroke-width="5" opacity=".45" stroke-linecap="round"/>';
        // what has been put in: little marks of each source
        items.forEach((it, i) => {
          s += '<g transform="translate(' + (x + 24 + (i % 3) * 36) + ',' + (JAR_Y + 52 + Math.floor(i / 3) * 26) + ') scale(.55)">' + mini(it, 0, 0) + '</g>';
        });
        if (salty) for (let i = 0; i < 6; i++) s += '<rect x="' + (x + 14 + (i * 19) % (JAR_W - 28)) + '" y="' + (JAR_Y + JAR_H - 16) + '" width="3" height="3" fill="#FFFFFF" opacity=".8"/>';
        // the wooden label on the jar
        s += '<rect x="' + (x + 14) + '" y="' + (JAR_Y + JAR_H - 30) + '" width="' + (JAR_W - 28) + '" height="22" rx="3" fill="url(#wjWood)" stroke="#7A4A1E" stroke-width="1.8"/>';
        s += '<path d="M' + (x + 16) + ' ' + (JAR_Y + JAR_H - 25) + ' h' + (JAR_W - 32) + '" stroke="#8A5A2A" stroke-width="1" opacity=".45"/>';
        s += '<text x="' + (x + JAR_W / 2) + '" y="' + (JAR_Y + JAR_H - 14) + '" text-anchor="middle" font-size="10.5" font-weight="800" fill="#3B2410">' +
          esc(api.t(salty ? { en: 'salty', hi: 'खारा' } : { en: 'fresh', hi: 'मीठा' })) + '</text>';
        s += '</g>';
        return s;
      }

      function scene() {
        let s = '<defs>';
        s += '<linearGradient id="wjBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4F1E8"/><stop offset="1" stop-color="#E4D6BC"/></linearGradient>';
        s += '<linearGradient id="wjWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCA968"/><stop offset="1" stop-color="#B0743A"/></linearGradient>';
        s += '</defs>';
        s += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#wjBg)"/>';
        s += '<path d="M0 ' + (JAR_Y + JAR_H + 14) + ' h' + W + '" stroke="#B9A98A" stroke-width="3"/>';
        // the tray of sources: two rows of real little scenes in wooden frames
        src.forEach((it, i) => {
          const col = i % 3, row = Math.floor(i / 3);
          const x = 16 + col * 118, y = 34 + row * 82;
          const isPicked = picked === it.id;
          const done = placed[it.id];
          s += '<g class="wj-hit' + (isPicked ? ' wj-pick' : '') + (bad === it.id ? ' wj-bad' : '') + '" data-key="card:' + esc(it.id) + '" role="button" tabindex="0" aria-label="' + esc(api.t(it.label)) + '">';
          s += '<rect class="wj-frame" x="' + x + '" y="' + y + '" width="106" height="70" rx="5" fill="' + (done ? '#E4F3EA' : '#FFFDF9') + '" stroke="' + (isPicked ? '#FF7A1A' : done ? TEAL : '#CFC6B4') + '" stroke-width="' + (isPicked ? 3.4 : 2) + '" opacity="' + (done ? '.55' : '1') + '"/>';
          s += mini(it, x + 53, y + 30);
          s += '<text x="' + (x + 53) + '" y="' + (y + 62) + '" text-anchor="middle" font-size="10.5" font-weight="800" fill="#3B2410">' + esc(api.t(it.label)) + '</text>';
          s += '</g>';
        });
        // the two jars
        s += jar(28, false, src.filter((x) => placed[x.id] && !x.salty));
        s += jar(212, true, src.filter((x) => placed[x.id] && x.salty));
        // the drawn start-again plaque
        s += '<g class="wj-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="wj-frame" x="292" y="6" width="66" height="24" rx="4" fill="url(#wjWood)" stroke="#7A4A1E" stroke-width="2"/>';
        s += '<path d="M294 11 h62 M294 17 h62" stroke="#8A5A2A" stroke-width="1" opacity=".45"/>';
        s += '<text x="325" y="23" text-anchor="middle" font-size="11" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text>';
        s += '</g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'Two jars, one for freshwater and one for salty water, and places water comes from', hi: 'दो जार, एक मीठे पानी का और एक खारे का, और पानी के स्रोत' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div class="wj-wrap" style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      function place(salty) {
        if (!picked) { api.nudge({ en: 'Tap a place first, then the jar it belongs in.', hi: 'पहले कोई जगह छुओ, फिर वह जार जिसमें वह जाती है।' }); return; }
        const it = src.find((x) => x.id === picked);
        if (!it) return;
        if (it.salty === salty) {
          placed[it.id] = true; picked = null; bad = null; draw();
          api.emit('placed:' + it.id); api.emit('correct:' + it.id);
          api.record(api.t(it.salty ? { en: it.label.en + ' is salty water.', hi: it.label.hi + ' खारा पानी है।' } : { en: it.label.en + ' is freshwater.', hi: it.label.hi + ' मीठा पानी है।' }));
          if (Object.keys(placed).length === src.length) { api.emit('sorted'); api.celebrate(); }
        } else {
          bad = it.id; draw(); api.emit('wrong:' + it.id);
          api.nudge(api.t(it.salty ? { en: 'That one is salty. It goes in the salty jar.', hi: 'वह खारा है। वह खारे जार में जाता है।' } : { en: 'That one is freshwater. It goes in the freshwater jar.', hi: 'वह मीठा पानी है। वह मीठे जार में जाता है।' }));
          setTimeout(() => { bad = null; draw(); }, 500);
        }
      }
      draw();
      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { picked = null; placed = {}; bad = null; api.emit('reset'); draw(); return; }
        if (k.indexOf('jar:') === 0) {
          const salty = k === 'jar:salty';
          if (!api.allowed(k)) { api.nudge(k); return; }
          place(salty); return;
        }
        if (k.indexOf('card:') !== 0) return;
        const id = k.slice(5);
        if (!api.allowed('card:' + id)) { api.nudge('card:' + id); return; }
        if (placed[id]) return;
        picked = picked === id ? null : id; draw();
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
