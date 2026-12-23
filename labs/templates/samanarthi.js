// NetCyberAI Labs: समानार्थी का आम का पेड़. A real mango tree with the root word on a wooden sign at its trunk;
// every word hangs on a mango. The child picks the mangoes that carry a word with the same meaning: those drop
// into a woven basket, the others fall to the ground and their reason is read out. The interaction is one word
// with many words for it, which is what a समानार्थी शब्द is.
// Config: { root: 'किरन', meaning: {en,hi}, options: [{ id, w, same: bool, why: {en,hi} }] (4–6), note?: {en,hi} }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const W = 360, H = 430;

  // where each mango hangs on the canopy, where it lands in the basket, where a wrong one lies on the ground
  const HANG = [[92, 150], [136, 124], [180, 112], [224, 124], [268, 150], [150, 168]];
  const BASKET = [[44, 356], [66, 362], [88, 356], [56, 374], [78, 374], [100, 368]];
  const GROUND = [[300, 344], [326, 356], [340, 332], [276, 360], [344, 352], [286, 374]];

  NCA_T.register({
    id: 'samanarthi',
    meta: {
      colour: '#0F766E',
      tier: 'easy',
      name: { en: 'The synonym tree', hi: 'समानार्थी का पेड़' },
      about: { en: 'A mango tree with a word on every mango: pick the ones that mean the same as the word on the trunk sign.',
               hi: 'आम का पेड़, हर आम पर एक शब्द: वही आम चुनो जिनका अर्थ तने की तख़्ती वाले शब्द जैसा है।' },
      subjects: 'hindi',
      config: '{ root, meaning: {en,hi}, options: [{ id, w, same: bool, why: {en,hi} }] (4-6), note?: {en,hi} }',
      targets: ['check', 'reset', 'word:<id>'],
      events: ['picked:<id>', 'correct:<id>', 'wrong:<id>', 'done', 'reset'],
      notes: 'Tap a mango to pick it: same-meaning mangoes drop into the basket, the others fall on the ground with their reason.',
    },
    css: `
.sm-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.sm-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.sm-key { cursor: pointer; }
.sm-key text { pointer-events: none; }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (!c.root || typeof c.root !== 'string' || !/[\u0900-\u097F]/.test(c.root)) e.push('root must be the Hindi word');
      if (!c.meaning || !c.meaning.en || !c.meaning.hi) e.push('meaning needs en and hi');
      if (!Array.isArray(c.options) || c.options.length < 4 || c.options.length > 6) e.push('options: 4 to 6 words');
      const same = (c.options || []).filter((o) => o.same).length;
      if (same < 1) e.push('at least one option must be a word with the same meaning');
      if ((c.options || []).length && same === (c.options || []).length) e.push('at least one option must not mean the same');
      (c.options || []).forEach((o, i) => {
        if (!o.id) e.push('option ' + (i + 1) + ': id');
        if (!o.w || !/[\u0900-\u097F]/.test(String(o.w))) e.push('option ' + (i + 1) + ': w must be a Hindi word');
        if (!o.why || !o.why.en || !o.why.hi) e.push('option ' + (i + 1) + ': why needs en and hi');
      });
      return e;
    },

    keys(config) {
      const c = config || {};
      return {
        targets: ['check', 'reset', ...(c.options || []).map((o) => 'word:' + o.id)],
        events: ['picked:*', 'correct:*', 'wrong:*', 'done', 'reset'],
      };
    },

    demo: {
      root: 'किरन',
      meaning: { en: 'a ray of light', hi: 'रोशनी की एक लकीर' },
      options: [
        { id: 'a', w: 'किरण', same: true, why: { en: 'It is the same word said the other way.', hi: 'यह वही शब्द है, दूसरे रूप में।' } },
        { id: 'b', w: 'रश्मि', same: true, why: { en: 'It also means a ray of light.', hi: 'इसका मतलब भी रोशनी की लकीर है।' } },
        { id: 'c', w: 'अंधकार', same: false, why: { en: 'That is the opposite: darkness.', hi: 'यह उल्टा है: अंधेरा।' } },
        { id: 'd', w: 'कमरा', same: false, why: { en: 'A room is a place, not light.', hi: 'कमरा जगह है, रोशनी नहीं।' } },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const opts = Array.isArray(c.options) ? c.options : [];
      const picked = {};
      let checked = false;
      const calm = reducedMotion();
      const T = (o) => esc(api.t(o));

      function mango(x, y, cls) {
        return `<g class="${cls}">
          <path d="M${x} ${y - 19} C${x + 12} ${y - 16} ${x + 16} ${y + 2} ${x} ${y + 18} C${x - 16} ${y + 2} ${x - 12} ${y - 16} ${x} ${y - 19} Z" fill="url(#sm-mango)" stroke="#B26A0B" stroke-width="1.3"/>
          <ellipse cx="${x - 4}" cy="${y - 7}" rx="3.4" ry="7" fill="#FFF4C6" opacity=".5"/>
          <path d="M${x} ${y - 19} q3 -8 -4 -12" stroke="#4A3116" stroke-width="2" fill="none" stroke-linecap="round"/>
        </g>`;
      }
      function tag(x, y, word) {
        const w = 14 + Math.round(String(word).length * 7.6);
        return `<g>
          <path d="M${x} ${y + 18} v8" stroke="#6B4B22" stroke-width="1.5"/>
          <rect x="${x - w / 2}" y="${y + 26}" width="${w}" height="22" rx="5" fill="url(#sm-wood)" stroke="#7A5227" stroke-width="1.6"/>
          <text x="${x}" y="${y + 41}" font-size="12" font-weight="700" text-anchor="middle" fill="#3B2A14">${esc(word)}</text>
        </g>`;
      }
      // A control is a real object in the orchard: a brass plate with a bevel, or a wooden card with grain.
      function chip(key, x, y, w, h, label, mat, ink, fs) {
        const r = Math.round(h / 3.2);
        const face = mat === 'brass' ? 'url(#sm-brass)' : 'url(#sm-wood)';
        const edge = mat === 'brass' ? '#7A5810' : '#6B4A22';
        const grain = mat === 'brass'
          ? `<rect x="${x + 5}" y="${y + 3}" width="${w - 10}" height="${Math.max(4, h * 0.22)}" rx="${r / 2}" fill="#FFF3C9" opacity=".45"/>
             <path d="M${x + 10} ${y + h - 7} H${x + w - 10}" stroke="#8A6416" stroke-width="1.6" opacity=".5"/>`
          : `<path d="M${x + 8} ${y + h * 0.34} q${w * 0.28} -3 ${w * 0.5} 0 q${w * 0.2} 2 ${w * 0.36} -1" stroke="#7A5227" stroke-width="1.4" fill="none" opacity=".45"/>
             <path d="M${x + 10} ${y + h * 0.66} q${w * 0.3} 3 ${w * 0.58} -1" stroke="#7A5227" stroke-width="1.2" fill="none" opacity=".35"/>`;
        return `<g class="sm-key" data-key="${esc(key)}" role="button" tabindex="0">
          <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${face}" stroke="${edge}" stroke-width="2.2"/>
          ${grain}
          <text x="${x + w / 2}" y="${y + h / 2 + (fs || 14) / 3}" font-size="${fs || 14}" font-weight="800" text-anchor="middle" fill="${ink}">${label}</text>
        </g>`;
      }

      function render(lastId, lastRight) {
        const chosen = opts.filter((o) => picked[o.id]);
        const right = chosen.filter((o) => o.same).length;
        const leaves = [[180, 116, 72], [120, 98, 48], [240, 98, 48], [86, 142, 42], [274, 142, 42], [150, 164, 44], [212, 164, 44], [180, 76, 46]];
        let basketI = 0, groundI = 0;
        const fruit = opts.map((o, i) => {
          const on = picked[o.id];
          if (on && o.same) { const p = BASKET[basketI++ % BASKET.length]; return `<g>${mango(p[0], p[1], '')}</g>`; }
          if (on) { const p = GROUND[groundI++ % GROUND.length]; return `<g>${mango(p[0], p[1] - 6, '')}<circle cx="${p[0] + 4}" cy="${p[1] - 2}" r="3.6" fill="#8C4A12" opacity=".6"/></g>`; }
          const p = HANG[i % HANG.length];
          return `<g class="sm-key" data-key="word:${esc(o.id)}" role="button" tabindex="0">${mango(p[0], p[1], '')}${tag(p[0], p[1], o.w)}</g>`;
        }).join('');

        root.innerHTML = `
          <div class="sm-wrap">
            <svg class="sm-stage" viewBox="0 0 360 430" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(api.t({ en: 'A mango tree with words on the mangoes', hi: 'आम के पेड़ पर शब्द लिखे आम' }))}">
              <defs>
                <linearGradient id="sm-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFE3F7"/><stop offset="1" stop-color="#F7F1DC"/></linearGradient>
                <linearGradient id="sm-earth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B08A57"/><stop offset="1" stop-color="#6E4A26"/></linearGradient>
                <linearGradient id="sm-bark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5E3A1B"/><stop offset=".45" stop-color="#94622F"/><stop offset="1" stop-color="#4B2E14"/></linearGradient>
                <radialGradient id="sm-leaf" cx=".34" cy=".28" r=".85"><stop offset="0" stop-color="#67BE63"/><stop offset=".6" stop-color="#2F8A44"/><stop offset="1" stop-color="#186B32"/></radialGradient>
                <radialGradient id="sm-mango" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#FFD84F"/><stop offset=".6" stop-color="#F2A227"/><stop offset="1" stop-color="#C2760F"/></radialGradient>
                <linearGradient id="sm-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E0C08A"/><stop offset="1" stop-color="#A8814B"/></linearGradient>
                <linearGradient id="sm-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBE7A8"/><stop offset=".45" stop-color="#D8AC3E"/><stop offset="1" stop-color="#A87C1C"/></linearGradient>
              </defs>
              <rect width="360" height="430" fill="url(#sm-sky)"/>
              <g opacity=".9"><circle cx="312" cy="92" r="20" fill="#FFE08A"/><circle cx="312" cy="92" r="20" fill="none" stroke="#FFC93C" stroke-width="2"/>
                <g stroke="#FFD34D" stroke-width="2.4" stroke-linecap="round" opacity=".8"><path d="M312 62 v-7"/><path d="M312 122 v7"/><path d="M282 92 h-7"/><path d="M342 92 h7"/></g></g>
              <path d="M0 300 Q90 288 180 296 Q270 304 360 292 L360 430 L0 430 Z" fill="url(#sm-earth)"/>
              <ellipse cx="180" cy="300" rx="86" ry="12" fill="#5C3D1C" opacity=".33"/>
              <path d="M160 300 L170 196 L190 196 L200 300 Z" fill="url(#sm-bark)"/>
              <g stroke="#4B2E14" stroke-width="1.5" opacity=".5" fill="none"><path d="M168 282 q9 -30 4 -64"/><path d="M194 276 q-7 -26 -2 -56"/></g>
              <path d="M172 232 L126 186 M188 226 L236 180" stroke="url(#sm-bark)" stroke-width="9" stroke-linecap="round" fill="none"/>
              ${leaves.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#sm-leaf)" opacity=".97"/>`).join('')}
              <g opacity=".3" fill="#0F4E24">${leaves.slice(0, 4).map(([x, y, r]) => `<ellipse cx="${x + 9}" cy="${y + r * 0.55}" rx="${r * 0.6}" ry="${r * 0.3}"/>`).join('')}</g>
              ${fruit}
              <g>
                <rect x="92" y="246" width="176" height="50" rx="8" fill="url(#sm-wood)" stroke="#7A5227" stroke-width="2.2"/>
                <circle cx="106" cy="258" r="3" fill="#6B4B22"/><circle cx="254" cy="258" r="3" fill="#6B4B22"/>
                <text x="180" y="272" font-size="22" font-weight="800" text-anchor="middle" fill="#33230F">${esc(c.root || '')}</text>
                <text x="180" y="288" font-size="11" text-anchor="middle" fill="#4A3520">${esc(api.t(c.meaning || { en: '', hi: '' }))}</text>
              </g>
              <path d="M22 330 L120 330 L112 396 L30 396 Z" fill="#C99A5B" stroke="#7A5227" stroke-width="2.4"/>
              <g stroke="#8A5F2E" stroke-width="1.5" opacity=".7" fill="none"><path d="M24 348 H118"/><path d="M28 366 H114"/><path d="M48 332 L52 394"/><path d="M72 332 L72 394"/><path d="M96 332 L92 394"/></g>
              <text x="71" y="320" font-size="12" font-weight="700" text-anchor="middle" fill="#3B2A14">${T({ en: 'same meaning', hi: 'एक ही अर्थ' })}</text>
              ${chip('check', 136, 336, 130, 42, T({ en: 'Check', hi: 'जाँचो' }), 'brass', '#3B2A14', 15)}
              ${chip('reset', 276, 336, 72, 42, '↺', 'wood', '#F7E9D2', 16)}
              <text x="180" y="404" font-size="12" text-anchor="middle" fill="#F7E9D2">${T(checked
                ? (right === chosen.length && chosen.length > 0
                  ? { en: 'every word you picked means the same: that is a synonym', hi: 'तुमने जो चुना, सबका अर्थ एक ही है: यही समानार्थी शब्द है' }
                  : { en: 'some mangoes fell to the ground; read their reason', hi: 'कुछ आम ज़मीन पर गिरे हैं; उनका कारण पढ़ो' })
                : { en: 'tap every mango whose word means the same as the sign', hi: 'हर वह आम छुओ जिसका शब्द तख़्ती के अर्थ जैसा है' })}</text>
              <rect x="10" y="6" width="${34 + Math.round(api.t({ en: 'picked ' + chosen.length + ' of ' + opts.length, hi: 'चुने ' + chosen.length + ' / ' + opts.length }).length * 6.4)}" height="22" rx="8" fill="#FFFDF9" stroke="#D9CDB4" stroke-width="1.4"/>
              <text x="19" y="21" font-size="12" font-weight="700" fill="#0369A1">${T({ en: 'picked ' + chosen.length + ' of ' + opts.length, hi: 'चुने ' + chosen.length + ' / ' + opts.length })}</text>
            </svg>
          </div>`;
        if (lastId && !calm) {
          const el = root.querySelectorAll('.sm-key');
          void el;
        }
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reset') { for (const k of Object.keys(picked)) delete picked[k]; checked = false; render(); api.emit('reset'); return; }
        if (key === 'check') {
          checked = true;
          const chosen = opts.filter((o) => picked[o.id]);
          const ok = chosen.length > 0 && chosen.every((o) => o.same);
          render();
          if (ok) { api.celebrate(); api.emit('done'); } else { api.toast(api.t({ en: 'Look at the mangoes on the ground.', hi: 'ज़मीन पर पड़े आमों को देखो।' })); }
          return;
        }
        if (key.startsWith('word:')) {
          const id = key.slice(5);
          const o = opts.find((x) => x.id === id);
          if (!o) return;
          picked[id] = !picked[id];
          if (picked[id]) api.toast(api.t(o.why));
          render(id, !!o.same);
          api.emit('picked:' + id);
          api.emit((o.same ? 'correct:' : 'wrong:') + id);
          api.record(api.t({ en: 'Picked ' + o.w, hi: o.w + ' चुना' }));
        }
      });

      render();
      return { destroy() {} };
    },
  });
})();
