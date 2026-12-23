// NetCyberAI Labs: कारण ढूँढ़ो. Something happened; three drawn things lie along the road, and the child taps the one
// that explains why. The choices are objects in the scene, not cards.
// Config: { rounds: [{ id, ask: {en,hi}, things: [{ id, art, label: {en,hi} }] (3 or 4), answer, why: {en,hi} }] }
//         art: stone | bike | helmet | head | light | hand
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const ARTS = ['stone', 'bike', 'helmet', 'head', 'light', 'hand', 'painter', 'lion', 'boat', 'frog', 'hill'];
  const SLOTS = [[24, 168], [136, 168], [248, 168]];

  NCA_T.register({
    id: 'kaaran',
    meta: {
      colour: '#0F766E',
      tier: 'easy',
      name: { en: 'Find the reason', hi: 'कारण ढूँढ़ो' },
      about: { en: 'Something happened. Tap the thing that explains why.', hi: 'कुछ हुआ। जो चीज़ इसकी वजह बताती है, उसे छुओ।' },
      subjects: 'hindi',
      config: '{ rounds: [{ id, ask: {en,hi}, things: [{ id, art, label: {en,hi} }], answer, why: {en,hi} }] }  art: stone | bike | helmet | head | light | hand',
      targets: ['reset', 'thing:0', 'thing:1', 'thing:2', 'thing:3'],
      events: ['pick:right', 'pick:wrong', 'done', 'reset'],
      notes: 'Tap the thing that explains why it happened. A wrong thing shakes; the right one lights and the reason appears.',
    },
    css: `
.kr-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.kr-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.kr-thing { cursor: pointer; }
.kr-thing text { pointer-events: none; }
.kr-thing.kr-shake { animation: kr-shake .34s ease-in-out 1; }
@keyframes kr-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
@media (prefers-reduced-motion: reduce) { .kr-thing.kr-shake { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const r = c.rounds;
      if (!Array.isArray(r) || r.length < 1 || r.length > 4) e.push('rounds: 1 to 4');
      (r || []).forEach((x, i) => {
        if (!x.id) e.push('round ' + (i + 1) + ': needs an id');
        if (!x.ask || !x.ask.en || !x.ask.hi) e.push('round ' + (i + 1) + ': ask needs en and hi');
        if (!x.why || !x.why.en || !x.why.hi) e.push('round ' + (i + 1) + ': why needs en and hi');
        const t = x.things || [];
        if (t.length < 3 || t.length > 4) e.push('round ' + (i + 1) + ': 3 or 4 things');
        t.forEach((g, k) => {
          if (!g.id) e.push('round ' + (i + 1) + ' thing ' + (k + 1) + ': needs an id');
          if (ARTS.indexOf(g.art) < 0) e.push('round ' + (i + 1) + ' thing ' + (k + 1) + ': art must be one of ' + ARTS.join(', '));
          if (!g.label || !g.label.en || !g.label.hi) e.push('round ' + (i + 1) + ' thing ' + (k + 1) + ': label needs en and hi');
        });
        if (!(x.answer >= 0 && x.answer < t.length)) e.push('round ' + (i + 1) + ': answer must be a thing index');
      });
      return e;
    },

    keys() {
      return { targets: ['reset', 'thing:0', 'thing:1', 'thing:2', 'thing:3'], events: ['pick:right', 'pick:wrong', 'done', 'reset'] };
    },

    demo: {
      rounds: [
        { id: 'r1', ask: { en: 'Why was the ant not hurt?', hi: 'चींटी को चोट क्यों नहीं आई?' },
          things: [{ id: 'a1', art: 'stone', label: { en: 'the stone', hi: 'रोड़ा' } },
                   { id: 'a2', art: 'helmet', label: { en: 'the helmet', hi: 'हेलमेट' } },
                   { id: 'a3', art: 'bike', label: { en: 'the motorbike', hi: 'फटफटिया' } }], answer: 1,
          why: { en: 'She had a helmet on, so her head was safe.', hi: 'उसने हेलमेट पहना था, इसलिए उसका सिर बच गया।' } },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const rounds = Array.isArray(c.rounds) ? c.rounds : [];
      const calm = reducedMotion();
      const T = (o) => esc(api.t(o));
      let at = 0, shake = null, lit = -1;

      function art(kind, cx, cy) {
        if (kind === 'stone') {
          return '<path d="M' + (cx - 26) + ' ' + (cy + 16) + ' q4 -26 26 -26 q22 0 26 26 z" fill="#B9A98C" stroke="#8C7A5B" stroke-width="1.6"/>'
            + '<path d="M' + (cx - 10) + ' ' + (cy - 2) + ' q8 -6 16 0" stroke="#8C7A5B" stroke-width="1.2" fill="none"/>';
        }
        if (kind === 'bike') {
          return '<circle cx="' + (cx - 16) + '" cy="' + (cy + 12) + '" r="10" fill="none" stroke="#1C1B1A" stroke-width="3"/>'
            + '<circle cx="' + (cx + 16) + '" cy="' + (cy + 12) + '" r="10" fill="none" stroke="#1C1B1A" stroke-width="3"/>'
            + '<path d="M' + (cx - 16) + ' ' + (cy + 12) + ' l14 -12 h16 l4 12" stroke="#B45309" stroke-width="3" fill="none"/>'
            + '<rect x="' + (cx - 4) + '" y="' + (cy - 8) + '" width="22" height="7" rx="3" fill="#7C2D12"/>';
        }
        if (kind === 'helmet') {
          return '<path d="M' + (cx - 22) + ' ' + (cy + 12) + ' q0 -34 22 -34 q22 0 22 34 z" fill="#FBBF24" stroke="#B45309" stroke-width="2"/>'
            + '<path d="M' + (cx - 22) + ' ' + (cy + 12) + ' h44" stroke="#B45309" stroke-width="3"/>'
            + '<path d="M' + (cx - 20) + ' ' + (cy + 2) + ' q20 -6 40 0 l0 -10 q-20 -6 -40 0 z" fill="#334155"/>'
            + '<path d="M' + (cx - 14) + ' ' + (cy + 14) + ' q14 8 28 0" stroke="#7C2D12" stroke-width="2.4" fill="none"/>'
            + '<path d="M' + (cx - 10) + ' ' + (cy - 14) + ' q10 -6 20 0" stroke="#FFF7ED" stroke-width="2.2" fill="none"/>';
        }
        if (kind === 'head') {
          return '<circle cx="' + cx + '" cy="' + (cy - 2) + '" r="18" fill="#CBD5E1" stroke="#64748B" stroke-width="1.8"/>'
            + '<circle cx="' + (cx - 6) + '" cy="' + (cy - 6) + '" r="2.4" fill="#1C1B1A"/><circle cx="' + (cx + 6) + '" cy="' + (cy - 6) + '" r="2.4" fill="#1C1B1A"/>'
            + '<path d="M' + (cx - 6) + ' ' + (cy + 6) + ' q6 4 12 0" stroke="#1C1B1A" stroke-width="2" fill="none"/>'
            + '<path d="M' + (cx - 4) + ' ' + (cy - 20) + ' l-6 -10 M' + (cx + 4) + ' ' + (cy - 20) + ' l6 -10" stroke="#64748B" stroke-width="2.4"/>';
        }
        if (kind === 'painter') {
          return '<circle cx="' + cx + '" cy="' + (cy - 12) + '" r="7" fill="#F3C9A2" stroke="#B98A5E" stroke-width="1.2"/>'
            + '<path d="M' + (cx - 9) + ' ' + (cy + 20) + ' q0 -20 9 -20 q9 0 9 20 z" fill="#0F766E"/>'
            + '<path d="M' + (cx + 8) + ' ' + (cy + 6) + ' l12 -7" stroke="#0F766E" stroke-width="2.6" stroke-linecap="round"/>'
            + '<path d="M' + (cx + 19) + ' ' + (cy - 3) + ' l4 -2" stroke="#1C1B1A" stroke-width="3" stroke-linecap="round"/>';
        }
        if (kind === 'lion') {
          return '<circle cx="' + cx + '" cy="' + (cy - 2) + '" r="21" fill="#B4703A"/>'
            + '<circle cx="' + cx + '" cy="' + (cy - 2) + '" r="14" fill="#E8B87A"/>'
            + '<circle cx="' + (cx - 5) + '" cy="' + (cy - 6) + '" r="2.2" fill="#1C1B1A"/><circle cx="' + (cx + 5) + '" cy="' + (cy - 6) + '" r="2.2" fill="#1C1B1A"/>'
            + '<path d="M' + (cx - 5) + ' ' + (cy + 4) + ' q5 5 10 0" stroke="#1C1B1A" stroke-width="1.8" fill="none"/>'
            + '<path d="M' + (cx - 14) + ' ' + (cy - 12) + ' q4 -6 9 -5 M' + (cx + 14) + ' ' + (cy - 12) + ' q-4 -6 -9 -5" stroke="#8A5A1E" stroke-width="2" fill="none"/>';
        }
        if (kind === 'frog') {
          return '<ellipse cx="' + cx + '" cy="' + (cy + 4) + '" rx="22" ry="15" fill="#4D7C0F" stroke="#365314" stroke-width="1.6"/>'
            + '<circle cx="' + (cx - 10) + '" cy="' + (cy - 12) + '" r="7" fill="#4D7C0F" stroke="#365314" stroke-width="1.4"/>'
            + '<circle cx="' + (cx + 10) + '" cy="' + (cy - 12) + '" r="7" fill="#4D7C0F" stroke="#365314" stroke-width="1.4"/>'
            + '<circle cx="' + (cx - 10) + '" cy="' + (cy - 13) + '" r="2.8" fill="#1C1B1A"/><circle cx="' + (cx + 10) + '" cy="' + (cy - 13) + '" r="2.8" fill="#1C1B1A"/>'
            + '<path d="M' + (cx - 12) + ' ' + (cy + 16) + ' q-2 8 -9 9 M' + (cx + 12) + ' ' + (cy + 16) + ' q2 8 9 9" stroke="#365314" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
        }
        if (kind === 'hill') {
          return '<path d="M' + (cx - 30) + ' ' + (cy + 20) + ' q30 -44 60 0 z" fill="#C7DFA6" stroke="#8FAA6A" stroke-width="1.6"/>'
            + '<path d="M' + (cx - 8) + ' ' + (cy - 4) + ' q8 -8 16 0" stroke="#A9C686" stroke-width="1.4" fill="none"/>'
            + '<circle cx="' + (cx + 14) + '" cy="' + (cy - 16) + '" r="6" fill="#FDE68A" stroke="#EAB308" stroke-width="1.2"/>';
        }
        if (kind === 'boat') {
          return '<path d="M' + (cx - 26) + ' ' + (cy + 12) + ' q26 14 52 0 z" fill="#7C2D12"/>'
            + '<path d="M' + cx + ' ' + (cy + 10) + ' v-26 l17 26 z" fill="#FFFDF9" stroke="#8C7A5B" stroke-width="1.4"/>'
            + '<path d="M' + (cx - 34) + ' ' + (cy + 16) + ' q10 5 20 1 M' + (cx + 14) + ' ' + (cy + 17) + ' q10 4 20 -1" stroke="#93C5FD" stroke-width="2" fill="none"/>';
        }
        if (kind === 'light') {
          return '<rect x="' + (cx - 14) + '" y="' + (cy - 26) + '" width="28" height="46" rx="6" fill="#1F2937"/>'
            + '<circle cx="' + cx + '" cy="' + (cy - 14) + '" r="6" fill="#EF4444"/>'
            + '<circle cx="' + cx + '" cy="' + (cy - 1) + '" r="6" fill="#F59E0B" opacity=".45"/>'
            + '<circle cx="' + cx + '" cy="' + (cy + 12) + '" r="6" fill="#22C55E" opacity=".45"/>'
            + '<rect x="' + (cx - 3) + '" y="' + (cy + 20) + '" width="6" height="18" fill="#475569"/>';
        }
        return '<path d="M' + (cx - 14) + ' ' + (cy + 18) + ' q0 -34 14 -34 q14 0 14 34" fill="none" stroke="#FCD34D" stroke-width="9" stroke-linecap="round"/>'
          + '<path d="M' + (cx - 10) + ' ' + (cy - 2) + ' v10 M' + (cx - 2) + ' ' + (cy - 6) + ' v12 M' + (cx + 6) + ' ' + (cy - 4) + ' v11 M' + (cx + 13) + ' ' + (cy) + ' v10" stroke="#FCD34D" stroke-width="5" stroke-linecap="round"/>';
      }

      function render() {
        const done = at >= rounds.length;
        const r = done ? null : rounds[at];
        let things = '';
        if (r) {
          r.things.forEach((g, i) => {
            const slot = SLOTS[i % SLOTS.length];
            const x = slot[0], y = slot[1];
            const on = lit === i;
            things += '<g class="kr-thing' + (shake === i ? ' kr-shake' : '') + '" data-key="thing:' + i + '" role="button" tabindex="0" aria-label="' + esc(api.t(g.label)) + '">'
              + art(g.art, x + 78, y + 40)
              + '<text x="' + (x + 78) + '" y="252" font-size="12" font-weight="700" text-anchor="middle" fill="' + (on ? '#0F766E' : '#33230F') + '">' + T(g.label) + '</text>'
              + '</g>';
          });
        }

        root.innerHTML = '<div class="kr-wrap"><svg class="kr-stage" viewBox="0 0 360 430" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">'
          + '<rect width="360" height="430" fill="#FFFDF9"/>'
          + '<rect x="0" y="0" width="360" height="30" fill="#FEF3C7"/>'
          + '<text x="12" y="20" font-size="12" font-weight="700" fill="#854D0E">'
          + T(done ? { en: 'all the reasons found', hi: 'सारी वजहें मिल गईं' } : { en: 'tap the thing that tells you why', hi: 'जो चीज़ वजह बताती है, उसे छुओ' })
          + '</text>'
          + '<g class="kr-thing" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से' })) + '">'
          + '<rect x="288" y="4" width="66" height="22" rx="7" fill="#FFFDF9" stroke="#D9CDB4" stroke-width="1.2"/>'
          + '<text x="321" y="19" font-size="12" font-weight="700" text-anchor="middle" fill="#7A4E00">' + T({ en: 'again', hi: 'फिर से' }) + '</text></g>'
          + '<rect x="10" y="38" width="340" height="44" rx="7" fill="#FFFDF9" stroke="#C9B48C" stroke-width="1.4"/>'
          + '<text x="180" y="66" font-size="13" font-weight="800" text-anchor="middle" fill="#33230F">'
          + T(done ? { en: 'every why is answered', hi: 'हर क्यों का जवाब मिला' } : r.ask) + '</text>'
          + '<rect x="0" y="100" width="360" height="240" fill="#F6F1E7"/>'
          + '<rect x="0" y="200" width="360" height="84" fill="#CBD5E1"/>'
          + '<path d="M0 272 h360" stroke="#F1F5F9" stroke-width="3" stroke-dasharray="14 12"/>'
          + things
          + '<rect x="10" y="356" width="340" height="52" rx="7" fill="' + (lit >= 0 && !done ? '#E1F3EF' : '#FBF1D3') + '"/>'
          + '<text x="180" y="378" font-size="12" font-weight="700" text-anchor="middle" fill="' + (lit >= 0 && !done ? '#0F766E' : '#7A4E00') + '">'
          + T(lit >= 0 && !done ? { en: 'that is the reason', hi: 'यही वजह है' } : { en: 'one of these explains it', hi: 'इनमें से एक वजह है' }) + '</text>'
          + '<text x="180" y="398" font-size="11.5" text-anchor="middle" fill="#4A3418">'
          + T(lit >= 0 && !done ? r.why : { en: 'read the question first', hi: 'पहले सवाल पढ़ो' }) + '</text>'
          + '</svg></div>';
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reset') { at = 0; lit = -1; shake = null; render(); api.emit('reset'); return; }
        if (key.indexOf('thing:') !== 0) return;
        const i = parseInt(key.slice(6), 10);
        const r = rounds[at];
        if (!r) return;
        if (i === r.answer) {
          lit = i; shake = null; render();
          api.emit('pick:right');
          api.record(api.t({ en: 'Found the reason', hi: 'वजह मिली' }));
          setTimeout(() => {
            at += 1; lit = -1; render();
            if (at >= rounds.length) { api.celebrate(); api.emit('done'); }
          }, calm ? 0 : 1200);
        } else {
          shake = i; render();
          api.toast(api.t({ en: 'That is part of the scene, but it is not the reason.', hi: 'वह दृश्य का हिस्सा है, पर वजह नहीं।' }));
          api.emit('pick:wrong');
        }
      });
      root.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const b = e.target.closest && e.target.closest('[data-key]');
        if (!b) return;
        e.preventDefault();
        b.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });

      render();
      return { destroy() {} };
    },
  });
})();
