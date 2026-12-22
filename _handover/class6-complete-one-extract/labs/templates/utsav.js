// NetCyberAI Labs: दो आँगन. Sangken and Holi are two courtyards; the child carries each custom to the courtyard it
// belongs to, or to the shared veranda when both festivals have it. Sorting is the whole idea, so nothing is
// revealed until a card is actually placed.
// Config: { cards: [{ id, label: {en,hi}, fits }] }  fits: sank | holi | both
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const FITS = ['sank', 'holi', 'both'];
  const ARTS = ['bucket', 'bowl', 'dish', 'wood', 'diya', 'plate'];

  NCA_T.register({
    id: 'utsav',
    meta: {
      colour: '#B91C1C',
      tier: 'medium',
      name: { en: 'Two courtyards', hi: 'दो आँगन' },
      about: { en: 'Carry each custom to the courtyard it belongs to, or to the veranda both share.',
               hi: 'हर रीति को उसके आँगन में पहुँचाओ, या उस बरामदे में जो दोनों का है।' },
      subjects: 'hindi',
      config: '{ cards: [{ id, label: {en,hi}, fits }] }  fits: sank | holi | both',
      targets: ['reset', 'card:<id>', 'bin:sank', 'bin:holi', 'bin:both'],
      events: ['place:right', 'place:wrong', 'done', 'reset'],
      notes: 'Tap a card, then the courtyard. A right place settles the card there; a wrong one bounces back.',
    },
    css: `
.ut-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.ut-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.ut-card, .ut-bin { cursor: pointer; }
.ut-card text, .ut-bin text { pointer-events: none; }
.ut-card.ut-lift { animation: ut-lift 1.2s ease-in-out infinite; }
@keyframes ut-lift { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
.ut-card.ut-shake { animation: ut-shake .34s ease-in-out 1; }
@keyframes ut-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
.ut-drop { animation: ut-drop .45s ease-out 1; }
@keyframes ut-drop { 0% { opacity: 0; transform: translateY(-14px); } 100% { opacity: 1; transform: translateY(0); } }
@media (prefers-reduced-motion: reduce) { .ut-card.ut-lift, .ut-card.ut-shake, .ut-drop { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (!Array.isArray(c.cards) || c.cards.length < 4 || c.cards.length > 8) e.push('cards: 4 to 8');
      (c.cards || []).forEach((k, i) => {
        if (!k.id) e.push('card ' + (i + 1) + ': needs an id');
        if (FITS.indexOf(k.fits) < 0) e.push('card ' + (i + 1) + ': fits must be sank, holi or both');
        if (!k.label || !k.label.en || !k.label.hi) e.push('card ' + (i + 1) + ': label needs en and hi');
        if (k.art && ARTS.indexOf(k.art) < 0) e.push('card ' + (i + 1) + ': art must be one of ' + ARTS.join(', '));
      });
      const ids = (c.cards || []).map((k) => k.id);
      if (new Set(ids).size !== ids.length) e.push('each card once');
      if (!(c.cards || []).some((k) => k.fits === 'both')) e.push('at least one card fits both');
      return e;
    },

    keys(config) {
      const c = config || {};
      return {
        targets: ['reset', 'bin:sank', 'bin:holi', 'bin:both', ...(c.cards || []).map((k) => 'card:' + k.id)],
        events: ['place:right', 'place:wrong', 'done', 'reset'],
      };
    },

    demo: {
      cards: [
        { id: 'balti', label: { en: 'buckets of water', hi: 'पानी की बालटियाँ' }, fits: 'sank', art: 'bucket' },
        { id: 'rang', label: { en: 'colour and gulal', hi: 'रंग और गुलाल' }, fits: 'holi', art: 'bowl' },
        { id: 'atta', label: { en: 'rice flour on faces', hi: 'चेहरों पर चावल का आटा' }, fits: 'sank', art: 'dish' },
        { id: 'holika', label: { en: 'the holika fire', hi: 'होलिका जलाना' }, fits: 'holi', art: 'wood' },
        { id: 'naya', label: { en: 'a new year begins', hi: 'नया साल शुरू होना' }, fits: 'both', art: 'diya' },
        { id: 'pakwan', label: { en: 'pakwan at home', hi: 'घर में पकवान बनाना' }, fits: 'both', art: 'plate' },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const cards = Array.isArray(c.cards) ? c.cards : [];
      const calm = reducedMotion();
      const T = (o) => esc(api.t(o));
      const placed = {};
      let held = null;
      let shake = null;
      let fresh = null;

      function courtyard(kind, x, y, w, h) {
        const sank = kind === 'sank';
        const s = [];
        s.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="12" fill="' + (sank ? '#E8F3EC' : '#FDF0E4') + '" stroke="' + (sank ? '#8FB49B' : '#D8A17A') + '" stroke-width="1.8"/>');
        s.push('<path d="M' + (x + 6) + ' ' + (y + h - 62) + ' h' + (w - 12) + '" stroke="' + (sank ? '#B7D3BE' : '#EFCDB4') + '" stroke-width="1.3"/>');
        if (sank) {
          s.push('<rect x="' + (x + 46) + '" y="' + (y + 44) + '" width="76" height="44" fill="#F2EBD3" stroke="#8A6A42" stroke-width="1.4"/>');
          s.push('<path d="M' + (x + 40) + ' ' + (y + 44) + ' l44 -26 l44 26 z" fill="#B7C68B" stroke="#6B7A3E" stroke-width="1.3"/>');
          s.push('<path d="M' + (x + 54) + ' ' + (y + 88) + ' v-18 M' + (x + 84) + ' ' + (y + 88) + ' v-18 M' + (x + 114) + ' ' + (y + 88) + ' v-18" stroke="#9C7A3E" stroke-width="2"/>');
          s.push('<circle cx="' + (x + 70) + '" cy="' + (y + 62) + '" r="3" fill="#D9534F"/><circle cx="' + (x + 98) + '" cy="' + (y + 62) + '" r="3" fill="#E9B949"/>');
          s.push('<path d="M' + (x + 30) + ' ' + (y + 126) + ' q0 -18 15 -18 q15 0 15 18 z" fill="url(#ut-brass)" stroke="#7A5810" stroke-width="1.3"/>');
          s.push('<ellipse cx="' + (x + 45) + '" cy="' + (y + 108) + '" rx="15" ry="4.2" fill="#6FA8C7"/>');
          s.push('<path d="M' + (x + 84) + ' ' + (y + 126) + ' q0 -14 13 -14 q13 0 13 14 z" fill="url(#ut-brass)" stroke="#7A5810" stroke-width="1.3"/>');
          s.push('<ellipse cx="' + (x + 97) + '" cy="' + (y + 112) + '" rx="13" ry="3.6" fill="#6FA8C7"/>');
        } else {
          s.push('<path d="M' + (x + 62) + ' ' + (y + 90) + ' l16 -40 l16 40 z" fill="#E4711F"/>');
          s.push('<path d="M' + (x + 70) + ' ' + (y + 90) + ' l8 -24 l8 24 z" fill="#F7B32B"/>');
          s.push('<path d="M' + (x + 42) + ' ' + (y + 90) + ' h64" stroke="#7A4A1E" stroke-width="5" stroke-linecap="round"/>');
          s.push('<path d="M' + (x + 30) + ' ' + (y + 126) + ' q0 -18 15 -18 q15 0 15 18 z" fill="#C2185B" stroke="#7B1239" stroke-width="1.3"/>');
          s.push('<ellipse cx="' + (x + 45) + '" cy="' + (y + 108) + '" rx="15" ry="4.2" fill="#F06292"/>');
          s.push('<path d="M' + (x + 84) + ' ' + (y + 126) + ' q0 -14 13 -14 q13 0 13 14 z" fill="#2E7D32" stroke="#1B5E20" stroke-width="1.3"/>');
          s.push('<ellipse cx="' + (x + 97) + '" cy="' + (y + 112) + '" rx="13" ry="3.6" fill="#66BB6A"/>');
        }
        s.push('<text x="' + (x + w / 2) + '" y="' + (y + 22) + '" font-size="13" font-weight="800" text-anchor="middle" fill="' + (sank ? '#0B5B54' : '#8C1D1D') + '">'
          + (sank ? 'सांकेन का आँगन' : 'होली का आँगन') + '</text>');
        return s.join('');
      }

      function dots(kind, cx, cy, ink) {
        const mine = cards.filter((k) => placed[k.id] === kind);
        return mine.slice(0, 8).map((k, i) => '<circle cx="' + (cx + (i % 4) * 20) + '" cy="' + (cy + Math.floor(i / 4) * 16) + '" r="6" fill="' + ink + '"/>').join('');
      }

      // the six customs as things lying on a mat, each with its name on a slip of paper at its own angle
      function thing(kind, cx, cy, s, rot) {
        const p = (n) => (cx + n * s).toFixed(1);
        const q = (n) => (cy + n * s).toFixed(1);
        const d = (n) => (n * s).toFixed(1);
        let g = '';
        if (kind === 'bucket') {
          g = '<path d="M' + p(-13) + ' ' + q(-4) + ' h' + d(26) + ' l-' + d(4) + ' ' + d(18) + ' h-' + d(18) + ' z" fill="#B98A4B" stroke="#6B4A22" stroke-width="1.4"/>'
            + '<ellipse cx="' + p(0) + '" cy="' + q(-3) + '" rx="' + d(13) + '" ry="' + d(3.6) + '" fill="#6FA8C7"/>'
            + '<path d="M' + p(-13) + ' ' + q(-6) + ' q' + d(13) + ' -' + d(14) + ' ' + d(26) + ' 0" stroke="#8A6A42" stroke-width="1.6" fill="none"/>';
        } else if (kind === 'bowl') {
          g = '<path d="M' + p(-14) + ' ' + q(0) + ' q' + d(14) + ' ' + d(16) + ' ' + d(28) + ' 0 z" fill="#C2185B" stroke="#7B1239" stroke-width="1.4"/>'
            + '<path d="M' + p(-10) + ' ' + q(-2) + ' q' + d(10) + ' -' + d(9) + ' ' + d(20) + ' 0 z" fill="#F06292"/>'
            + '<circle cx="' + p(-4) + '" cy="' + q(-5) + '" r="' + d(2.6) + '" fill="#FBBF24"/>';
        } else if (kind === 'dish') {
          g = '<ellipse cx="' + p(0) + '" cy="' + q(6) + '" rx="' + d(16) + '" ry="' + d(6) + '" fill="#EADFC0" stroke="#8A6A42" stroke-width="1.4"/>'
            + '<path d="M' + p(-11) + ' ' + q(4) + ' q' + d(11) + ' -' + d(12) + ' ' + d(22) + ' 0 z" fill="#FFFDF9" stroke="#C9B48C" stroke-width="1.2"/>';
        } else if (kind === 'wood') {
          g = '<path d="M' + p(-15) + ' ' + q(10) + ' l' + d(30) + ' -' + d(9) + '" stroke="#7A4A1E" stroke-width="' + d(5) + '" stroke-linecap="round"/>'
            + '<path d="M' + p(-15) + ' ' + q(2) + ' l' + d(30) + ' ' + d(8) + '" stroke="#8C5A26" stroke-width="' + d(5) + '" stroke-linecap="round"/>'
            + '<path d="M' + p(0) + ' ' + q(-6) + ' q' + d(5) + ' -' + d(8) + ' 0 -' + d(13) + ' q' + d(5) + ' ' + d(5) + ' 0 ' + d(13) + ' z" fill="#E4711F"/>';
        } else if (kind === 'diya') {
          g = '<path d="M' + p(-13) + ' ' + q(4) + ' q' + d(13) + ' ' + d(10) + ' ' + d(26) + ' 0 z" fill="#B45309" stroke="#7A3E06" stroke-width="1.4"/>'
            + '<ellipse cx="' + p(0) + '" cy="' + q(4) + '" rx="' + d(9) + '" ry="' + d(2.6) + '" fill="#F7E1B0"/>'
            + '<path d="M' + p(0) + ' ' + q(2) + ' q' + d(4) + ' -' + d(7) + ' 0 -' + d(11) + ' q' + d(4) + ' ' + d(4) + ' 0 ' + d(11) + ' z" fill="#FBBF24" stroke="#B45309" stroke-width="1"/>';
        } else {
          g = '<ellipse cx="' + p(0) + '" cy="' + q(6) + '" rx="' + d(17) + '" ry="' + d(7) + '" fill="#E9CFA3" stroke="#8A6A42" stroke-width="1.4"/>'
            + '<circle cx="' + p(-6) + '" cy="' + q(3) + '" r="' + d(3.4) + '" fill="#D97706"/><circle cx="' + p(2) + '" cy="' + q(1) + '" r="' + d(3.4) + '" fill="#B45309"/>'
            + '<circle cx="' + p(8) + '" cy="' + q(4) + '" r="' + d(3.4) + '" fill="#D97706"/>';
        }
        return '<g transform="rotate(' + rot + ' ' + cx + ' ' + cy + ')">' + g + '</g>';
      }

      function render() {
        const done = cards.length > 0 && Object.keys(placed).length === cards.length;
        const cardSvg = cards.map((k, i) => {
          if (placed[k.id]) return '';
          const col = i % 3;
          const row = Math.floor(i / 3);
          const cx = 62 + col * 118 + (row ? -6 : 4);
          const cy = 26 + row * 62;
          const on = held === k.id;
          const rot = [-5, 4, -3, 6, -4, 3][i % 6];
          const label = api.t(k.label);
          const w = Math.min(104, Math.max(62, label.length * 6.2));
          const cls = 'ut-card' + (on ? ' ut-lift' : '') + (shake === k.id ? ' ut-shake' : '');
          return '<g class="' + cls + '" data-key="card:' + esc(k.id) + '" role="button" tabindex="0" aria-label="' + esc(label) + '">'
            + '<ellipse cx="' + cx + '" cy="' + (cy + 22) + '" rx="22" ry="5" fill="#D9C9A6" opacity=".8"/>'
            + thing(k.art || 'bucket', cx, cy, 1.15, rot)
            + '<g transform="rotate(' + (rot / 2) + ' ' + cx + ' ' + (cy + 34) + ')">'
            + '<rect x="' + (cx - w / 2) + '" y="' + (cy + 24) + '" width="' + w + '" height="20" rx="3" fill="' + (on ? '#FFF3D0' : '#FFFDF9') + '" stroke="' + (on ? '#0F766E' : '#C9B48C') + '" stroke-width="' + (on ? 2 : 1.1) + '"/>'
            + '<text x="' + cx + '" y="' + (cy + 38) + '" font-size="11.5" font-weight="700" text-anchor="middle" fill="#33230F">' + esc(label) + '</text>'
            + '</g></g>';
        }).join('');

        root.innerHTML = '<div class="ut-wrap"><svg class="ut-stage" viewBox="0 0 360 430" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">'
          + '<defs>'
          + '<linearGradient id="ut-board" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9CFA3"/><stop offset="1" stop-color="#D3B07A"/></linearGradient>'
          + '<linearGradient id="ut-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E8C87A"/><stop offset="1" stop-color="#A97C24"/></linearGradient>'
          + '</defs>'
          + '<rect width="360" height="430" fill="#FFFDF9"/>'
          + '<rect x="0" y="0" width="360" height="176" fill="#EFE3C8"/>'
          + '<path d="M0 170 q90 6 180 0 q90 -6 180 0 v6 H0 z" fill="#E4D6B8"/>'
          + cardSvg
          + '<text x="140" y="152" font-size="12" font-weight="700" text-anchor="middle" fill="#6D28D9">'
          + T(done ? { en: 'every custom is home', hi: 'हर रीति अपनी जगह पहुँच गई' }
              : (held ? { en: 'now tap its courtyard', hi: 'अब उसका आँगन छुओ' }
                      : { en: 'tap a card, then its courtyard', hi: 'पहले कार्ड छुओ, फिर उसका आँगन' }))
          + '</text>'
          + '<g class="ut-bin" data-key="bin:sank" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'the Sangken courtyard', hi: 'सांकेन का आँगन' })) + '">'
          + courtyard('sank', 6, 182, 168, 180)
          + '<rect x="16" y="308" width="148" height="46" rx="8" fill="#FFFDF9" stroke="#C9B48C" stroke-width="1.1"/>'
          + dots('sank', 30, 324, '#0F766E')
          + '<text x="90" y="350" font-size="12" text-anchor="middle" fill="#4A3418">' + T({ en: 'kept here', hi: 'यहाँ रखा' }) + '</text>'
          + '</g>'
          + '<g class="ut-bin" data-key="bin:holi" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'the Holi courtyard', hi: 'होली का आँगन' })) + '">'
          + courtyard('holi', 186, 182, 168, 180)
          + '<rect x="196" y="308" width="148" height="46" rx="8" fill="#FFFDF9" stroke="#C9B48C" stroke-width="1.1"/>'
          + dots('holi', 210, 324, '#B91C1C')
          + '<text x="270" y="350" font-size="12" text-anchor="middle" fill="#4A3418">' + T({ en: 'kept here', hi: 'यहाँ रखा' }) + '</text>'
          + '</g>'
          + '<g class="ut-bin" data-key="bin:both" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'both festivals', hi: 'दोनों त्योहार' })) + '">'
          + '<rect x="6" y="368" width="348" height="56" rx="12" fill="url(#ut-board)" stroke="#6B4A22" stroke-width="2.4"/>'
          + '<text x="18" y="390" font-size="13" font-weight="800" fill="#33230F">' + T({ en: 'both festivals', hi: 'दोनों त्योहार' }) + '</text>'
          + '<rect x="140" y="374" width="120" height="42" rx="8" fill="#FFFDF9" stroke="#C9B48C" stroke-width="1.1"/>'
          + dots('both', 152, 390, '#6D28D9')
          + '<text x="300" y="400" font-size="12" text-anchor="middle" fill="#4A3418">' + T({ en: 'kept here', hi: 'यहाँ रखा' }) + '</text>'
          + '</g>'
          + '<g class="ut-card" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से' })) + '">'
          + '<rect x="288" y="140" width="66" height="22" rx="7" fill="#FFFDF9" stroke="#D9CDB4" stroke-width="1.3"/>'
          + '<text x="321" y="155" font-size="12" font-weight="700" text-anchor="middle" fill="#7A4E00">' + T({ en: 'again', hi: 'फिर से' }) + '</text>'
          + '</g>'
          + '</svg></div>';

        if (!calm && fresh) {
          const el = root.querySelector('[data-key="card:' + fresh + '"]');
          if (el) el.classList.add('ut-drop');
          fresh = null;
        }
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reset') { Object.keys(placed).forEach((k) => delete placed[k]); held = null; shake = null; render(); api.emit('reset'); return; }
        if (key.indexOf('card:') === 0) { held = key.slice(5); shake = null; render(); return; }
        if (key.indexOf('bin:') === 0) {
          if (!held) { api.toast(api.t({ en: 'Tap a custom first, then the courtyard.', hi: 'पहले कोई रीति छुओ, फिर आँगन।' })); return; }
          const kind = key.slice(4);
          const card = cards.find((k) => k.id === held) || {};
          if (card.fits === kind) {
            placed[held] = kind;
            fresh = held;
            held = null;
            shake = null;
            render();
            api.emit('place:right');
            api.record(api.t({ en: 'Placed: ' + (card.label.en || card.id), hi: (card.label.hi || card.id) + ' रखा' }));
            if (Object.keys(placed).length === cards.length) { api.celebrate(); api.emit('done'); }
          } else {
            shake = held;
            render();
            api.toast(api.t({
              en: card.fits === 'both'
                ? 'Both festivals have this one. Try the veranda below.'
                : (kind === 'both' ? 'Only one festival has this one.' : 'This one belongs to the other courtyard.'),
              hi: card.fits === 'both'
                ? 'यह दोनों त्योहारों में है। नीचे वाला बरामदा आज़माओ।'
                : (kind === 'both' ? 'यह सिर्फ़ एक त्योहार में है।' : 'यह दूसरे आँगन की चीज़ है।'),
            }));
            api.emit('place:wrong');
          }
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
