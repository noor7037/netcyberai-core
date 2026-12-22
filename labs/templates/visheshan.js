// NetCyberAI Labs: विशेषण बदलो. The picture in front of the child is one noun with one describing word; tap a
// different describing word and the drawing itself changes colour, and the sentence under it changes with the
// drawing. That is what a विशेषण does, so the adjective is chosen by watching the noun change.
// Config: { noun: {en,hi}, shape: 'ball'|'kurta'|'tree'|'cat'|'pot', target: adjective id that matches the
//           picture, options: [{ id, word, colour, sentence: {en,hi}, why: {en,hi} }] (3–4) }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const W = 360, H = 430;

  NCA_T.register({
    id: 'visheshan',
    meta: {
      colour: '#B45309',
      tier: 'easy',
      name: { en: 'Name the colour', hi: 'विशेषण चुनो' },
      about: { en: 'A thing stands in a room; choose the describing word and the thing changes to match it.',
               hi: 'कमरे में एक चीज़ रखी है; विशेषण चुनो और चीज़ उसी रंग-रूप में बदल जाती है।' },
      subjects: 'hindi',
      config: '{ shape: ball|kurta|tree|cat|pot, target: adj id, opts: [{ id, word, colour, why: {en,hi} }] (2-4), line: {en,hi} }',
      targets: ['reset', 'adj:<id>'],
      events: ['picked:<id>', 'matched', 'reset'],
      notes: 'Tap a describing word on the desk; the object in the room takes exactly that colour.',
    },
    css: `
.vs-wrap { display: flex; flex-direction: column; gap: 8px; min-height: 0; overflow: hidden; }
.vs-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.vs-key { cursor: pointer; }
.vs-key text { pointer-events: none; }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const DEV = /[\u0900-\u097F]/;
      if (!c.noun || !c.noun.en || !c.noun.hi) e.push('noun needs en and hi');
      if (['ball', 'kurta', 'tree', 'cat', 'pot'].indexOf(c.shape) < 0) e.push('shape must be ball, kurta, tree, cat or pot');
      if (!Array.isArray(c.options) || c.options.length < 3 || c.options.length > 4) e.push('options: 3 or 4 describing words');
      const ids = (c.options || []).map((o) => o.id);
      if (ids.indexOf(c.target) < 0) e.push('target must be one of the option ids');
      (c.options || []).forEach((o, i) => {
        const at = 'option ' + (i + 1);
        if (!o.id) e.push(at + ': id');
        if (!o.word || !DEV.test(String(o.word))) e.push(at + ': word must be a Hindi describing word');
        if (!/^#[0-9A-Fa-f]{6}$/.test(String(o.colour || ''))) e.push(at + ': colour must be a hex colour');
        if (!o.sentence || !o.sentence.en || !o.sentence.hi) e.push(at + ': sentence needs en and hi');
        if (!o.why || !o.why.en || !o.why.hi) e.push(at + ': why needs en and hi');
      });
      return e;
    },

    keys(config) {
      const c = config || {};
      return { targets: ['reset', ...(c.options || []).map((o) => 'adj:' + o.id)], events: ['picked:*', 'matched', 'reset'] };
    },

    demo: {
      noun: { en: 'ball', hi: 'गेंद' },
      shape: 'ball',
      target: 'laal',
      options: [
        { id: 'laal', word: 'लाल', colour: '#D64B3C', sentence: { en: 'This is a red ball.', hi: 'यह लाल गेंद है।' }, why: { en: 'The picture is red, so लाल fits.', hi: 'तस्वीर लाल है, इसलिए लाल सही है।' } },
        { id: 'neela', word: 'नीला', colour: '#2E6FD6', sentence: { en: 'This is a blue ball.', hi: 'यह नीली गेंद है।' }, why: { en: 'The ball is not blue.', hi: 'गेंद नीली नहीं है।' } },
        { id: 'bada', word: 'बड़ा', colour: '#9CA3AF', sentence: { en: 'This is a big ball.', hi: 'यह बड़ी गेंद है।' }, why: { en: 'Size is not what the picture shows.', hi: 'तस्वीर आकार नहीं दिखा रही।' } },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const opts = Array.isArray(c.options) ? c.options : [];
      let chosen = null;
      const calm = reducedMotion();
      function chip(key, x, y, w, h, label, mat, ink, fs) {
        const r = Math.round(h / 3.2);
        const face = mat === 'brass' ? 'url(#vs-brass)' : 'url(#vs-card)';
        const edge = mat === 'brass' ? '#7A5810' : '#6B4A22';
        const grain = mat === 'brass'
          ? `<rect x="${x + 5}" y="${y + 3}" width="${w - 10}" height="${Math.max(4, h * 0.22)}" rx="${r / 2}" fill="#FFF3C9" opacity=".45"/>`
          : `<path d="M${x + 6} ${y + 5} q${w * 0.3} -2 ${w * 0.55} 0" stroke="#7A5227" stroke-width="1.2" fill="none" opacity=".35"/>`;
        return `<g class="vs-key" data-key="${esc(key)}" role="button" tabindex="0"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${face}" stroke="${edge}" stroke-width="2.2"/>${grain}<text x="${x + w / 2}" y="${y + h / 2 + (fs || 14) / 3}" font-size="${fs || 14}" font-weight="800" text-anchor="middle" fill="${ink}">${label}</text></g>`;
      }
      const colourOf = (id) => { const o = opts.find((x) => x.id === id); return o ? o.colour : '#D8CFC0'; };

      function draw(shape, fill) {
        if (shape === 'kurta') {
          return `<path d="M120 110 l40 -16 l40 16 l-12 34 l-8 -6 v78 h-40 v-78 l-8 6 z" fill="${fill}" stroke="#8A7355" stroke-width="2"/>`;
        }
        if (shape === 'tree') {
          return `<rect x="172" y="150" width="16" height="60" rx="5" fill="#8A5A2B"/><circle cx="180" cy="130" r="46" fill="${fill}" opacity=".9"/>`;
        }
        if (shape === 'cat') {
          return `<ellipse cx="180" cy="180" rx="46" ry="30" fill="${fill}"/><circle cx="180" cy="136" r="26" fill="${fill}"/><path d="M160 118 l-6 -18 l18 8 z M200 118 l6 -18 l-18 8 z" fill="${fill}"/>`;
        }
        if (shape === 'pot') {
          return `<path d="M140 130 h80 l-8 70 h-64 z" fill="${fill}" stroke="#8A7355" stroke-width="2"/><rect x="134" y="120" width="92" height="12" rx="4" fill="#8A7355"/>`;
        }
        return `<circle cx="180" cy="164" r="52" fill="${fill}" stroke="#8A7355" stroke-width="2"/>`;
      }

      function render(animate) {
        const shown = chosen || c.target;
        const line = (opts.find((o) => o.id === shown) || {}).sentence || { en: '', hi: '' };
        const right = chosen === c.target;
        const base = (opts.find((o) => o.id === shown) || {}).colour || '#D64B3C';
        const mix = (hex, f) => {
          const h = String(hex).replace('#', '');
          const n = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
          const m = n.map((v) => Math.round(v + (255 - v) * f));
          return '#' + m.map((v) => v.toString(16).padStart(2, '0')).join('');
        };
        const dark = mix(base, -0.0) && base;
        const shade = (hex, f) => {
          const h = String(hex).replace('#', '');
          const n = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
          const m = n.map((v) => Math.round(v * (1 - f)));
          return '#' + m.map((v) => v.toString(16).padStart(2, '0')).join('');
        };
        const sh = c.shape || 'ball';
        const obj = () => {
          if (sh === 'kurta') return `<ellipse cx="180" cy="392" rx="86" ry="14" fill="#3B2A14" opacity=".2"/>
            <path d="M180 172 v-14" stroke="#6B6560" stroke-width="4" stroke-linecap="round"/>
            <path d="M126 186 q54 -12 108 0" stroke="#8A5A2B" stroke-width="7" fill="none" stroke-linecap="round"/>
            <path d="M180 180 l-58 24 l14 44 l18 -8 v150 q26 10 52 0 v-150 l18 8 l14 -44 z" fill="url(#vs-obj)" stroke="${shade(base, .35)}" stroke-width="2"/>
            <path d="M180 182 q-14 18 0 26 q14 -8 0 -26" fill="${mix(base, .5)}" stroke="${shade(base, .35)}" stroke-width="1.6"/>
            <path d="M180 208 v182" stroke="${shade(base, .3)}" stroke-width="2"/>
            <g fill="${mix(base, .75)}"><circle cx="180" cy="236" r="4"/><circle cx="180" cy="272" r="4"/><circle cx="180" cy="308" r="4"/></g>
            <g opacity=".22" fill="#FFFFFF"><path d="M150 214 l-16 8 l12 40 l10 -6 z"/></g>`;
          if (sh === 'tree') return `<ellipse cx="180" cy="400" rx="70" ry="14" fill="#3B2A14" opacity=".2"/>
            <path d="M126 336 q4 -18 20 -18 h68 q16 0 20 18 l-8 60 q-2 8 -12 8 h-68 q-10 0 -12 -8 z" fill="#B4653A" stroke="#7C3F22" stroke-width="2"/>
            <ellipse cx="180" cy="336" rx="42" ry="9" fill="#8C4A28" stroke="#7C3F22" stroke-width="1.6"/>
            <path d="M180 336 v-46" stroke="#7A5227" stroke-width="9" stroke-linecap="round"/>
            <g fill="url(#vs-obj)" stroke="${shade(base, .35)}" stroke-width="1.8">
              <circle cx="180" cy="262" r="42"/><circle cx="142" cy="286" r="30"/><circle cx="218" cy="286" r="30"/><circle cx="180" cy="228" r="30"/>
            </g>
            <g opacity=".25" fill="#0F4E24"><circle cx="164" cy="286" r="20"/><circle cx="200" cy="300" r="14"/></g>`;
          if (sh === 'cat') return `<ellipse cx="180" cy="398" rx="62" ry="12" fill="#3B2A14" opacity=".2"/>
            <path d="M232 372 q34 -18 26 -50 q-2 -10 -12 -6 q-10 4 -6 18 q4 20 -18 26" fill="url(#vs-obj)" stroke="${shade(base, .35)}" stroke-width="2"/>
            <path d="M180 250 q-44 0 -48 60 q-2 46 12 78 q36 14 72 0 q14 -32 12 -78 q-4 -60 -48 -60 z" fill="url(#vs-obj)" stroke="${shade(base, .35)}" stroke-width="2"/>
            <circle cx="180" cy="230" r="42" fill="url(#vs-obj)" stroke="${shade(base, .35)}" stroke-width="2"/>
            <path d="M148 204 l-8 -30 l30 14 z" fill="url(#vs-obj)" stroke="${shade(base, .35)}" stroke-width="2"/>
            <path d="M212 204 l8 -30 l-30 14 z" fill="url(#vs-obj)" stroke="${shade(base, .35)}" stroke-width="2"/>
            <g fill="#2C3E66"><ellipse cx="164" cy="226" rx="7" ry="9"/><ellipse cx="196" cy="226" rx="7" ry="9"/></g>
            <g fill="#FFFDF9" opacity=".85"><circle cx="166" cy="223" r="2.4"/><circle cx="198" cy="223" r="2.4"/></g>
            <path d="M180 242 l-6 8 h12 z" fill="#C4707A"/>
            <g stroke="#F1E6D2" stroke-width="2" stroke-linecap="round" opacity=".9">
              <path d="M172 250 q-22 4 -34 -2"/><path d="M172 256 q-22 8 -34 6"/>
              <path d="M188 250 q22 4 34 -2"/><path d="M188 256 q22 8 34 6"/>
            </g>`;
          if (sh === 'pot') return `<ellipse cx="180" cy="398" rx="66" ry="13" fill="#3B2A14" opacity=".2"/>
            <path d="M140 264 q-30 60 -18 100 q6 22 30 24 h56 q24 -2 30 -24 q12 -40 -18 -100 z" fill="url(#vs-obj)" stroke="${shade(base, .35)}" stroke-width="2"/>
            <path d="M132 256 h96 l-6 22 h-84 z" fill="${mix(base, .18)}" stroke="${shade(base, .35)}" stroke-width="2"/>
            <ellipse cx="180" cy="256" rx="48" ry="10" fill="${mix(base, .05)}" stroke="${shade(base, .35)}" stroke-width="1.6"/>
            <ellipse cx="180" cy="256" rx="38" ry="7" fill="#4B2E14" opacity=".65"/>
            <path d="M150 288 q-8 40 2 74" stroke="#FFFFFF" stroke-width="8" opacity=".18" fill="none" stroke-linecap="round"/>`;
          return `<ellipse cx="180" cy="374" rx="74" ry="16" fill="#3B2A14" opacity=".22"/>
            <circle cx="180" cy="300" r="72" fill="url(#vs-obj)" stroke="${shade(base, .4)}" stroke-width="2"/>
            <path d="M116 272 q64 -34 128 6" stroke="#FFFFFF" stroke-width="3" opacity=".35" fill="none"/>
            <path d="M180 228 q-26 72 0 144" stroke="${shade(base, .35)}" stroke-width="2.4" opacity=".5" fill="none"/>
            <ellipse cx="154" cy="266" rx="19" ry="13" fill="#FFFFFF" opacity=".4" transform="rotate(-28 154 266)"/>`;
        };
        root.innerHTML = `
          <div class="vs-wrap">
            <svg class="vs-stage" viewBox="0 0 360 430" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(api.t({ en: 'The object standing in a room, in the colour the describing word names', hi: 'कमरे में रखी चीज़, उसी रंग में जो विशेषण बताता है' }))}">
              <defs>
                <linearGradient id="vs-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6EDD9"/><stop offset="1" stop-color="#E2D2B4"/></linearGradient>
                <linearGradient id="vs-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C09462"/><stop offset="1" stop-color="#7E5A31"/></linearGradient>
                <radialGradient id="vs-obj" cx=".34" cy=".28" r=".85"><stop offset="0" stop-color="${mix(base, .55)}"/><stop offset=".6" stop-color="${base}"/><stop offset="1" stop-color="${shade(base, .35)}"/></radialGradient>
                <linearGradient id="vs-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFE3F7"/><stop offset="1" stop-color="#F3F7E6"/></linearGradient>
                <linearGradient id="vs-card" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E4C48E"/><stop offset=".5" stop-color="#CFA76A"/><stop offset="1" stop-color="#B78B4E"/></linearGradient>
                <linearGradient id="vs-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBE7A8"/><stop offset=".45" stop-color="#D8AC3E"/><stop offset="1" stop-color="#A87C1C"/></linearGradient>
              </defs>
              <rect width="${W}" height="${H}" fill="url(#vs-wall)"/>
              <g>
                <rect x="236" y="56" width="104" height="132" rx="6" fill="url(#vs-sky)" stroke="#9C7B4A" stroke-width="6"/>
                <path d="M288 56 v132 M236 122 h104" stroke="#9C7B4A" stroke-width="5"/>
                <g fill="#FFFFFF" opacity=".8"><ellipse cx="266" cy="88" rx="18" ry="8"/><ellipse cx="310" cy="150" rx="14" ry="6"/></g>
              </g>
              <g>
                <rect x="14" y="150" width="86" height="10" rx="3" fill="#8A6A45"/>
                <path d="M24 160 v-34 h66 v34" fill="none" stroke="#8A6A45" stroke-width="4"/>
                <path d="M40 126 q0 -14 12 -14 q12 0 12 14 z" fill="#B4653A" stroke="#7C3F22" stroke-width="1.6"/>
                <rect x="70" y="104" width="18" height="22" rx="3" fill="#C99A5B" stroke="#7C3F22" stroke-width="1.4"/>
                <ellipse cx="79" cy="104" rx="9" ry="3" fill="#8A6234"/>
              </g>
              <g>
                <rect x="26" y="62" width="76" height="60" rx="4" fill="none" stroke="#8A6A45" stroke-width="5"/>
                <rect x="30" y="66" width="68" height="52" fill="#DCE9D8"/>
                <path d="M30 106 q18 -14 34 -4 q16 10 34 -6 v22 H30 z" fill="#8FB07A"/>
                <circle cx="76" cy="82" r="8" fill="#FFE7A8"/>
              </g>
              <rect x="0" y="300" width="360" height="130" fill="url(#vs-floor)"/>
              <g stroke="#5B3A1B" stroke-width="1.6" opacity=".25" fill="none"><path d="M0 336 H360"/><path d="M0 378 H360"/><path d="M84 300 V336"/><path d="M250 336 V378"/></g>
              <ellipse cx="176" cy="300" rx="128" ry="30" fill="#B4653A" opacity=".35"/>
              <ellipse cx="176" cy="300" rx="112" ry="24" fill="#C97A4A" opacity=".45"/>
              <g stroke="#8C4A28" stroke-width="1.4" opacity=".4" fill="none"><ellipse cx="176" cy="300" rx="88" ry="17"/><ellipse cx="176" cy="300" rx="56" ry="11"/></g>
              <g transform="translate(180 300) scale(0.8) translate(-180 -336)">${obj()}</g>
              <rect x="10" y="6" width="${34 + Math.round(api.t({ en: 'showing ' + (opts.find((o) => o.id === shown) || {}).word, hi: 'दिख रहा है: ' + (opts.find((o) => o.id === shown) || {}).word }).length * 6.4)}" height="22" rx="8" fill="#FFFDF9" stroke="#D9CDB4" stroke-width="1.4"/>
              <text x="19" y="21" font-size="12" font-weight="700" fill="#0369A1">${esc(api.t({ en: 'showing ' + (opts.find((o) => o.id === shown) || {}).word, hi: 'दिख रहा है: ' + (opts.find((o) => o.id === shown) || {}).word }))}</text>
              ${chip('reset', 288, 6, 62, 24, '↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })), 'wood', '#F7E9D2', 11)}
              <g>
                <ellipse cx="180" cy="340" rx="86" ry="7" fill="#5B3A1B" opacity=".22"/>
                <path d="M150 334 l-12 8 M210 334 l12 8" stroke="#6B4A22" stroke-width="4" stroke-linecap="round"/>
                <rect x="86" y="300" width="188" height="36" rx="5" fill="url(#vs-card)" stroke="#6B4A22" stroke-width="2.2"/>
                <path d="M92 306 q70 -2 130 0" stroke="#7A5227" stroke-width="1.2" fill="none" opacity=".4"/>
                <text x="180" y="323" font-size="12.5" font-weight="800" text-anchor="middle" fill="#33230F">${esc(api.t(chosen ? (opts.find((o) => o.id === chosen) || {}).why : line))}</text>
              </g>
              ${(() => {
                const n = Math.max(1, opts.length);
                const w = Math.floor((328 - (n - 1) * 8) / n);
                return opts.map((o, k) => chip('adj:' + o.id, 16 + k * (w + 8), 344, w, 42, esc(o.word), chosen === o.id ? 'brass' : 'wood', '#33230F', 15)).join('');
              })()}
            </svg>
          </div>`;
        if (animate && !calm) {
          const el = root.querySelector('#vs-thing');
          if (el && el.animate) el.animate([{ transform: 'scale(.94)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'cubic-bezier(.2,1.4,.4,1)', transformOrigin: '180px 160px' });
        }
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reset') { chosen = null; render(false); api.emit('reset'); return; }
        if (key.startsWith('adj:')) {
          chosen = key.slice(4);
          render(true);
          api.emit('picked:' + chosen);
          if (chosen === c.target) { api.celebrate(); api.emit('matched'); }
        }
      });

      render(false);
      return { destroy() {} };
    },
  });
})();
