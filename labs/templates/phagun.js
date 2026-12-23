// NetCyberAI Labs: होली क्या लाई. The poem names things that arrive in three places. The child carries each thing
// to the place it arrives: the fields, the grove, or the courtyard and lane. The things are drawn objects lying on
// the ground, each with its name on a slip, so the eye can tell them apart before a word is read.
// Config: { things: [{ id, label: {en,hi}, place, art }] }  place: field | grove | lane
//         art: wheat | gehun | mustard | mango | koel | bee | tesu | manjira | anklet | dholak | fire
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const PLACES = ['field', 'grove', 'lane'];
  const ARTS = ['wheat', 'gehun', 'mustard', 'mango', 'koel', 'bee', 'tesu', 'manjira', 'anklet', 'dholak', 'fire'];

  NCA_T.register({
    id: 'phagun',
    meta: {
      colour: '#CA8A04',
      tier: 'medium',
      name: { en: 'What Holi brought', hi: 'होली क्या लाई' },
      about: { en: 'Carry each thing the poem names to the place it arrives: the fields, the grove, or the lane.',
               hi: 'कविता में नाम आई हर चीज़ को उसकी जगह पहुँचाओ: खेत, बाग़, या गली।' },
      subjects: 'hindi',
      config: '{ things: [{ id, label: {en,hi}, place, art }] }  place: field | grove | lane; art: wheat | gehun | mustard | mango | koel | bee | tesu | manjira | anklet | dholak | fire',
      targets: ['reset', 'thing:<id>', 'place:field', 'place:grove', 'place:lane'],
      events: ['carried:right', 'carried:wrong', 'done', 'reset'],
      notes: 'Tap a thing, then the place it arrives in. A right place leaves it there; a wrong one bounces back.',
    },
    css: `
.pg-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.pg-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.pg-thing, .pg-place { cursor: pointer; }
.pg-thing text, .pg-place text { pointer-events: none; }
.pg-thing.pg-lift { animation: pg-lift 1.2s ease-in-out infinite; }
@keyframes pg-lift { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
.pg-thing.pg-shake { animation: pg-shake .34s ease-in-out 1; }
@keyframes pg-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
.pg-settle { animation: pg-settle .4s ease-out 1; }
@keyframes pg-settle { 0% { opacity: 0; transform: translateY(-8px); } 100% { opacity: 1; transform: translateY(0); } }
@media (prefers-reduced-motion: reduce) { .pg-thing.pg-lift, .pg-thing.pg-shake, .pg-settle { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (!Array.isArray(c.things) || c.things.length < 6 || c.things.length > 10) e.push('things: 6 to 10');
      (c.things || []).forEach((t, i) => {
        if (!t.id) e.push('thing ' + (i + 1) + ': needs an id');
        if (PLACES.indexOf(t.place) < 0) e.push('thing ' + (i + 1) + ': place must be field, grove or lane');
        if (ARTS.indexOf(t.art) < 0) e.push('thing ' + (i + 1) + ': art must be one of ' + ARTS.join(', '));
        if (!t.label || !t.label.en || !t.label.hi) e.push('thing ' + (i + 1) + ': label needs en and hi');
      });
      const ids = (c.things || []).map((t) => t.id);
      if (new Set(ids).size !== ids.length) e.push('each thing once');
      PLACES.forEach((p) => {
        if (!(c.things || []).some((t) => t.place === p)) e.push('at least one thing arrives in the ' + p);
      });
      return e;
    },

    keys(config) {
      const c = config || {};
      return {
        targets: ['reset', 'place:field', 'place:grove', 'place:lane', ...(c.things || []).map((t) => 'thing:' + t.id)],
        events: ['carried:right', 'carried:wrong', 'done', 'reset'],
      };
    },

    demo: {
      things: [
        { id: 'sona', label: { en: 'gold in the fields', hi: 'खेतों में सोना' }, place: 'field', art: 'wheat' },
        { id: 'sarson', label: { en: 'mustard in flower', hi: 'सरसों फूली' }, place: 'field', art: 'mustard' },
        { id: 'amrai', label: { en: 'the mango grove', hi: 'अमराई' }, place: 'grove', art: 'mango' },
        { id: 'koyal', label: { en: 'the koel calling', hi: 'कोयल कुहकी' }, place: 'grove', art: 'koel' },
        { id: 'bhaura', label: { en: 'bees humming', hi: 'गूँजे भौंरे' }, place: 'grove', art: 'bee' },
        { id: 'tesu', label: { en: 'the tesu flowering', hi: 'टेसू फूला' }, place: 'grove', art: 'tesu' },
        { id: 'manjira', label: { en: 'manjiras ringing', hi: 'मंजीरे खनके' }, place: 'lane', art: 'manjira' },
        { id: 'nupur', label: { en: 'anklets sounding', hi: 'नूपुर रनके' }, place: 'lane', art: 'anklet' },
        { id: 'dholak', label: { en: 'the dholak beating', hi: 'ढोलक ठनकी' }, place: 'lane', art: 'dholak' },
        { id: 'holika', label: { en: 'the holika fire', hi: 'होलिका जली' }, place: 'lane', art: 'fire' },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const things = Array.isArray(c.things) ? c.things : [];
      const calm = reducedMotion();
      const T = (o) => esc(api.t(o));
      const placed = {};
      let held = null;
      let shake = null;
      let fresh = null;

      // one drawn object per thing, in its own little box around (cx, cy)
      function thing(kind, cx, cy, s, rot) {
        const p = (n) => (cx + n * s).toFixed(1);
        const q = (n) => (cy + n * s).toFixed(1);
        const d = (n) => (n * s).toFixed(1);
        let g = '';
        if (kind === 'wheat') {
          // सोना: ripe grain hanging heavy on a bent stalk, with a little fallen grain below
          g = '<path d="M' + p(-2) + ' ' + q(15) + ' q0 -' + d(12) + ' ' + d(4) + ' -' + d(23) + '" stroke="#A16207" stroke-width="' + d(2.4) + '" fill="none" stroke-linecap="round"/>'
            + '<g fill="#EAB308" stroke="#A16207" stroke-width="1">'
            + '<ellipse cx="' + p(3) + '" cy="' + q(-17) + '" rx="' + d(4) + '" ry="' + d(5.6) + '" transform="rotate(26 ' + p(3) + ' ' + q(-17) + ')"/>'
            + '<ellipse cx="' + p(7) + '" cy="' + q(-10) + '" rx="' + d(4.6) + '" ry="' + d(6.2) + '" transform="rotate(40 ' + p(7) + ' ' + q(-10) + ')"/>'
            + '<ellipse cx="' + p(12) + '" cy="' + q(-3) + '" rx="' + d(4.2) + '" ry="' + d(5.6) + '" transform="rotate(54 ' + p(12) + ' ' + q(-3) + ')"/></g>'
            + '<g fill="#CA8A04"><circle cx="' + p(-9) + '" cy="' + q(13) + '" r="' + d(1.9) + '"/><circle cx="' + p(-4) + '" cy="' + q(15) + '" r="' + d(1.9) + '"/>'
            + '<circle cx="' + p(2) + '" cy="' + q(14) + '" r="' + d(1.9) + '"/></g>';
        } else if (kind === 'gehun') {
          // गेहूँ: one upright ear of wheat with its long awns
          g = '<path d="M' + p(0) + ' ' + q(15) + ' v-' + d(30) + '" stroke="#A16207" stroke-width="' + d(2.2) + '"/>'
            + '<g fill="#EAB308" stroke="#A16207" stroke-width=".9">'
            + '<ellipse cx="' + p(-3.4) + '" cy="' + q(-9) + '" rx="' + d(3) + '" ry="' + d(4.2) + '" transform="rotate(-18 ' + p(-3.4) + ' ' + q(-9) + ')"/>'
            + '<ellipse cx="' + p(3.4) + '" cy="' + q(-9) + '" rx="' + d(3) + '" ry="' + d(4.2) + '" transform="rotate(18 ' + p(3.4) + ' ' + q(-9) + ')"/>'
            + '<ellipse cx="' + p(-3.2) + '" cy="' + q(-15) + '" rx="' + d(2.9) + '" ry="' + d(4) + '" transform="rotate(-18 ' + p(-3.2) + ' ' + q(-15) + ')"/>'
            + '<ellipse cx="' + p(3.2) + '" cy="' + q(-15) + '" rx="' + d(2.9) + '" ry="' + d(4) + '" transform="rotate(18 ' + p(3.2) + ' ' + q(-15) + ')"/>'
            + '<ellipse cx="' + p(0) + '" cy="' + q(-20) + '" rx="' + d(3) + '" ry="' + d(4.4) + '"/></g>'
            + '<g stroke="#CA8A04" stroke-width="' + d(1.1) + '" stroke-linecap="round">'
            + '<path d="M' + p(-3) + ' ' + q(-16) + ' l-' + d(6) + ' -' + d(5) + '"/><path d="M' + p(3) + ' ' + q(-16) + ' l' + d(6) + ' -' + d(5) + '"/>'
            + '<path d="M' + p(-2) + ' ' + q(-21) + ' l-' + d(4) + ' -' + d(6) + '"/><path d="M' + p(2) + ' ' + q(-21) + ' l' + d(4) + ' -' + d(6) + '"/>'
            + '<path d="M' + p(0) + ' ' + q(-24) + ' v-' + d(6) + '"/></g>';
        } else if (kind === 'mustard') {
          // सरसों: a branching green stem carrying a spray of many small yellow flowers
          g = '<path d="M' + p(0) + ' ' + q(15) + ' v-' + d(24) + '" stroke="#4D7C0F" stroke-width="' + d(2) + '"/>'
            + '<path d="M' + p(0) + ' ' + q(1) + ' q-' + d(7) + ' -' + d(4) + ' -' + d(10) + ' -' + d(10) + '" stroke="#4D7C0F" stroke-width="' + d(1.5) + '" fill="none"/>'
            + '<path d="M' + p(0) + ' ' + q(-5) + ' q' + d(7) + ' -' + d(4) + ' ' + d(10) + ' -' + d(10) + '" stroke="#4D7C0F" stroke-width="' + d(1.5) + '" fill="none"/>'
            + '<g fill="#FACC15" stroke="#CA8A04" stroke-width=".7">'
            + '<circle cx="' + p(-10) + '" cy="' + q(-11) + '" r="' + d(2.4) + '"/><circle cx="' + p(-6) + '" cy="' + q(-15) + '" r="' + d(2.4) + '"/>'
            + '<circle cx="' + p(-1) + '" cy="' + q(-18) + '" r="' + d(2.4) + '"/><circle cx="' + p(5) + '" cy="' + q(-16) + '" r="' + d(2.4) + '"/>'
            + '<circle cx="' + p(10) + '" cy="' + q(-12) + '" r="' + d(2.4) + '"/><circle cx="' + p(-3) + '" cy="' + q(-11) + '" r="' + d(2.2) + '"/>'
            + '<circle cx="' + p(3) + '" cy="' + q(-11) + '" r="' + d(2.2) + '"/><circle cx="' + p(0) + '" cy="' + q(-23) + '" r="' + d(2.4) + '"/></g>';
        } else if (kind === 'mango') {
          // a mango tree: a trunk, a full canopy, and two mangoes hanging in it
          g = '<path d="M' + p(0) + ' ' + q(15) + ' v-' + d(15) + '" stroke="#6B4A2A" stroke-width="' + d(3) + '" stroke-linecap="round"/>'
            + '<path d="M' + p(-4) + ' ' + q(4) + ' q-' + d(6) + ' -' + d(3) + ' -' + d(8) + ' -' + d(7) + '" stroke="#6B4A2A" stroke-width="' + d(1.6) + '" fill="none"/>'
            + '<path d="M' + p(4) + ' ' + q(2) + ' q' + d(6) + ' -' + d(3) + ' ' + d(8) + ' -' + d(7) + '" stroke="#6B4A2A" stroke-width="' + d(1.6) + '" fill="none"/>'
            + '<g fill="#4D7C0F" stroke="#365314" stroke-width=".9">'
            + '<circle cx="' + p(0) + '" cy="' + q(-11) + '" r="' + d(8) + '"/>'
            + '<circle cx="' + p(-8) + '" cy="' + q(-6) + '" r="' + d(6) + '"/>'
            + '<circle cx="' + p(8) + '" cy="' + q(-6) + '" r="' + d(6) + '"/></g>'
            + '<g fill="#F59E0B" stroke="#B45309" stroke-width=".9">'
            + '<ellipse cx="' + p(-6) + '" cy="' + q(-1) + '" rx="' + d(3.2) + '" ry="' + d(4.2) + '"/>'
            + '<ellipse cx="' + p(6) + '" cy="' + q(1) + '" rx="' + d(3.2) + '" ry="' + d(4.2) + '"/></g>';
        } else if (kind === 'koel') {
          g = '<ellipse cx="' + p(0) + '" cy="' + q(0) + '" rx="' + d(11) + '" ry="' + d(8) + '" fill="#1F2937"/>'
            + '<circle cx="' + p(9) + '" cy="' + q(-6) + '" r="' + d(5.4) + '" fill="#111827"/>'
            + '<path d="M' + p(14) + ' ' + q(-6) + ' l' + d(6) + ' ' + d(2) + ' l-' + d(6) + ' ' + d(2) + ' z" fill="#F59E0B"/>'
            + '<path d="M' + p(-11) + ' ' + q(2) + ' l-' + d(10) + ' ' + d(6) + ' l' + d(10) + ' ' + d(2) + ' z" fill="#111827"/>'
            + '<circle cx="' + p(11) + '" cy="' + q(-7) + '" r="1.2" fill="#FDE68A"/>';
        } else if (kind === 'bee') {
          g = '<g transform="rotate(-14 ' + p(0) + ' ' + q(0) + ')">'
            + '<ellipse cx="' + p(0) + '" cy="' + q(0) + '" rx="' + d(10) + '" ry="' + d(6.4) + '" fill="#E8B22A" stroke="#7A5810" stroke-width="1.1"/>'
            + '<path d="M' + p(-3) + ' ' + q(-6) + ' v' + d(12) + ' M' + p(3) + ' ' + q(-6) + ' v' + d(12) + '" stroke="#3A2A0A" stroke-width="' + d(2.4) + '"/>'
            + '<circle cx="' + p(11) + '" cy="' + q(-1) + '" r="' + d(4) + '" fill="#3A2A0A"/></g>'
            + '<ellipse cx="' + p(-4) + '" cy="' + q(-8) + '" rx="' + d(7) + '" ry="' + d(3.4) + '" fill="#FFFFFF" opacity=".95" stroke="#CFC4AC" stroke-width=".9"/>';
        } else if (kind === 'tesu') {
          g = '<path d="M' + p(0) + ' ' + q(14) + ' v-' + d(16) + '" stroke="#7C2D12" stroke-width="' + d(2) + '"/>'
            + '<g fill="#DC2626" stroke="#7C2D12" stroke-width=".9">'
            + '<path d="M' + p(0) + ' ' + q(-4) + ' q-' + d(10) + ' -' + d(6) + ' -' + d(6) + ' -' + d(12) + ' q' + d(6) + ' 0 ' + d(6) + ' ' + d(12) + ' z"/>'
            + '<path d="M' + p(0) + ' ' + q(-4) + ' q' + d(10) + ' -' + d(6) + ' ' + d(6) + ' -' + d(12) + ' q-' + d(6) + ' 0 -' + d(6) + ' ' + d(12) + ' z"/>'
            + '<circle cx="' + p(0) + '" cy="' + q(-8) + '" r="' + d(4) + '" fill="#F97316"/></g>';
        } else if (kind === 'manjira') {
          g = '<circle cx="' + p(-5) + '" cy="' + q(-2) + '" r="' + d(8) + '" fill="#D9A441" stroke="#7A5810" stroke-width="1.1"/>'
            + '<circle cx="' + p(6) + '" cy="' + q(2) + '" r="' + d(8) + '" fill="#E8C87A" stroke="#7A5810" stroke-width="1.1"/>'
            + '<path d="M' + p(-5) + ' ' + q(-10) + ' q' + d(8) + ' -' + d(6) + ' ' + d(14) + ' -' + d(2) + '" stroke="#8C5A26" stroke-width="1.4" fill="none"/>';
        } else if (kind === 'anklet') {
          g = '<ellipse cx="' + p(0) + '" cy="' + q(2) + '" rx="' + d(12) + '" ry="' + d(7) + '" fill="none" stroke="#C9A227" stroke-width="' + d(2.4) + '"/>'
            + '<circle cx="' + p(-9) + '" cy="' + q(6) + '" r="' + d(2.4) + '" fill="#E8C87A"/><circle cx="' + p(0) + '" cy="' + q(9) + '" r="' + d(2.4) + '" fill="#E8C87A"/>'
            + '<circle cx="' + p(9) + '" cy="' + q(6) + '" r="' + d(2.4) + '" fill="#E8C87A"/>';
        } else if (kind === 'dholak') {
          g = '<path d="M' + p(-9) + ' ' + q(-6) + ' q' + d(9) + ' ' + d(3) + ' ' + d(18) + ' 0 v' + d(14) + ' q-' + d(9) + ' ' + d(3) + ' -' + d(18) + ' 0 z" fill="#B45309" stroke="#6B3A0A" stroke-width="1.2"/>'
            + '<ellipse cx="' + p(0) + '" cy="' + q(-6) + '" rx="' + d(9) + '" ry="' + d(3.4) + '" fill="#F3E3C3" stroke="#6B3A0A" stroke-width="1.1"/>'
            + '<path d="M' + p(-8) + ' ' + q(0) + ' l' + d(16) + ' ' + d(2) + ' M' + p(-8) + ' ' + q(4) + ' l' + d(16) + ' ' + d(2) + '" stroke="#7A3E06" stroke-width="1.2"/>';
        } else {
          // होलिका जली: the pile of sticks, and the fire that burned on it
          g = '<path d="M' + p(-11) + ' ' + q(13) + ' l' + d(22) + ' -' + d(3) + '" stroke="#7A4A1E" stroke-width="' + d(3.4) + '" stroke-linecap="round"/>'
            + '<path d="M' + p(-11) + ' ' + q(8) + ' l' + d(22) + ' ' + d(3) + '" stroke="#8C5A26" stroke-width="' + d(3.4) + '" stroke-linecap="round"/>'
            + '<circle cx="' + p(0) + '" cy="' + q(-1) + '" r="' + d(12) + '" fill="#FDBA74" opacity=".5"/>'
            + '<path d="M' + p(0) + ' ' + q(10) + ' q-' + d(9) + ' -' + d(11) + ' 0 -' + d(23) + ' q' + d(9) + ' ' + d(12) + ' 0 ' + d(23) + ' z" fill="#EA580C"/>'
            + '<path d="M' + p(0) + ' ' + q(9) + ' q-' + d(4.4) + ' -' + d(7) + ' 0 -' + d(14) + ' q' + d(4.4) + ' ' + d(7) + ' 0 ' + d(14) + ' z" fill="#FBBF24"/>'
            + '<path d="M' + p(-1) + ' ' + q(8) + ' q-' + d(1.7) + ' -' + d(3) + ' ' + d(1) + ' -' + d(6) + ' q' + d(1.7) + ' ' + d(3) + ' -' + d(1) + ' ' + d(6) + ' z" fill="#FFF7ED"/>';
        }
        return '<g transform="rotate(' + rot + ' ' + cx + ' ' + cy + ')">' + g + '</g>';
      }

      function zone(kind, x, w) {
        const title = kind === 'field' ? { en: 'the fields', hi: 'खेत' }
          : kind === 'grove' ? { en: 'the grove', hi: 'बाग़-जंगल' } : { en: 'courtyard and lane', hi: 'आँगन-गली' };
        const ink = kind === 'field' ? '#854D0E' : kind === 'grove' ? '#166534' : '#7C2D12';
        const bg = kind === 'field' ? '#FEF3C7' : kind === 'grove' ? '#DCFCE7' : '#FFEDD5';
        const edge = kind === 'field' ? '#CA8A04' : kind === 'grove' ? '#4D7C0F' : '#EA580C';
        const mine = things.filter((t) => placed[t.id] === kind);
        const marks = mine.slice(0, 6).map((t, i) => '<circle cx="' + (x + 18 + (i % 3) * 30) + '" cy="' + (196 + Math.floor(i / 3) * 16) + '" r="6" fill="' + ink + '"/>').join('');
        return '<g class="pg-place" data-key="place:' + kind + '" role="button" tabindex="0" aria-label="' + esc(api.t(title)) + '">'
          + '<rect x="' + x + '" y="34" width="' + w + '" height="196" rx="12" fill="' + bg + '" stroke="' + edge + '" stroke-width="1.8"/>'
          + '<text x="' + (x + w / 2) + '" y="52" font-size="12.5" font-weight="800" text-anchor="middle" fill="' + ink + '">' + T(title) + '</text>'
          + (kind === 'field'
            ? '<rect x="' + (x + 8) + '" y="58" width="' + (w - 16) + '" height="54" fill="#DCEFF7"/>'
              + '<circle cx="' + (x + w - 26) + '" cy="76" r="9" fill="#FDE68A" stroke="#EAB308" stroke-width="1.6"/>'
              + '<path d="M' + (x + 8) + ' 112 h' + (w - 16) + '" stroke="#A3B18A" stroke-width="1.8"/>'
              + '<rect x="' + (x + 8) + '" y="112" width="' + (w - 16) + '" height="76" fill="#E7D3A1"/>'
              + '<g stroke="#C9A96A" stroke-width="1" fill="none">' + [0, 1, 2].map((i) => '<path d="M' + (x + 12) + ' ' + (130 + i * 16) + ' q' + ((w - 24) / 2) + ' 6 ' + (w - 24) + ' 0"/>').join('') + '</g>'
              + '<g stroke="#A16207" stroke-width="1.7" stroke-linecap="round">' + [0, 1, 2, 3].map((i) => { const sx = x + 18 + i * ((w - 36) / 3); return '<path d="M' + sx + ' 186 v-26"/>'; }).join('') + '</g>'
              + '<g fill="#EAB308" stroke="#A16207" stroke-width=".8">' + [0, 1, 2, 3].map((i) => { const sx = x + 18 + i * ((w - 36) / 3); return '<ellipse cx="' + sx + '" cy="156" rx="2.6" ry="4.4"/><ellipse cx="' + (sx - 2.6) + '" cy="162" rx="2.2" ry="3.6"/><ellipse cx="' + (sx + 2.6) + '" cy="162" rx="2.2" ry="3.6"/>'; }).join('') + '</g>'
            : kind === 'grove'
              ? '<circle cx="' + (x + w / 2) + '" cy="126" r="30" fill="#4D7C0F"/><rect x="' + (x + w / 2 - 4) + '" y="150" width="8" height="34" fill="#6B4A2A"/>'
                + '<circle cx="' + (x + 34) + '" cy="158" r="16" fill="#65A30D"/>'
              : '<rect x="' + (x + 20) + '" y="112" width="' + (w - 40) + '" height="52" fill="#FDBA74" stroke="#C2410C" stroke-width="1.2"/>'
                + '<path d="M' + (x + 14) + ' 112 l' + (w / 2 - 14) + ' -26 l' + (w / 2 - 14) + ' 26 z" fill="#9A3412"/>'
                + '<rect x="' + (x + w / 2 - 9) + '" y="136" width="18" height="28" fill="#7C2D12"/>')
          + '<rect x="' + (x + 8) + '" y="188" width="' + (w - 16) + '" height="34" rx="7" fill="#FFFDF9" opacity=".9" stroke="' + edge + '" stroke-width="1"/>'
          + marks
          + '<text x="' + (x + w / 2) + '" y="210" font-size="11" text-anchor="middle" fill="' + ink + '">' + T({ en: mine.length + ' here', hi: mine.length + ' यहाँ' }) + '</text>'
          + '</g>';
      }

      function render() {
        const done = things.length > 0 && Object.keys(placed).length === things.length;
        const left = things.filter((t) => !placed[t.id]);
        const rowY = [268, 348];
        const items = left.map((t, i) => {
          const cx = 36 + (i % 5) * 72;
          const cy = rowY[Math.floor(i / 5)] || rowY[1];
          const on = held === t.id;
          const rot = [-6, 4, -3, 6, -5, 3, -4, 5, -2, 4][i % 10];
          const label = api.t(t.label);
          const cls = 'pg-thing' + (on ? ' pg-lift' : '') + (shake === t.id ? ' pg-shake' : '');
          return '<g class="' + cls + '" data-key="thing:' + esc(t.id) + '" role="button" tabindex="0" aria-label="' + esc(label) + '">'
            + '<ellipse cx="' + cx + '" cy="' + (cy + 16) + '" rx="17" ry="4" fill="#D9C9A6" opacity=".7"/>'
            + thing(t.art, cx, cy, 1, rot)
            + '<g transform="rotate(' + (rot / 3) + ' ' + cx + ' ' + (cy + 26) + ')">'
            + '<rect x="' + (cx - 36) + '" y="' + (cy + 19) + '" width="72" height="20" rx="2" fill="' + (on ? '#FFF3D0' : '#FFFDF9') + '" stroke="' + (on ? '#CA8A04' : '#C9B48C') + '" stroke-width="' + (on ? 2 : 1) + '"/>'
            + '<text x="' + cx + '" y="' + (cy + 34) + '" font-size="11" font-weight="700" text-anchor="middle" fill="#33230F">' + esc(label) + '</text>'
            + '</g></g>';
        }).join('');

        root.innerHTML = '<div class="pg-wrap"><svg class="pg-stage" viewBox="0 0 360 430" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">'
          + '<rect width="360" height="430" fill="#FFFDF9"/>'
          + '<rect x="0" y="0" width="360" height="28" fill="#FEF3C7"/>'
          + '<text x="12" y="19" font-size="12" font-weight="700" fill="#854D0E">'
          + T(done ? { en: 'everything reached its place', hi: 'हर चीज़ अपनी जगह पहुँच गई' }
                  : (held ? { en: 'now tap the place it arrives in', hi: 'अब वह जगह छुओ जहाँ वह आती है' }
                          : { en: 'tap a thing, then its place', hi: 'पहले चीज़ छुओ, फिर उसकी जगह' }))
          + '</text>'
          + '<g class="pg-thing" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से' })) + '">'
          + '<rect x="288" y="3" width="66" height="22" rx="7" fill="#FFFDF9" stroke="#D9CDB4" stroke-width="1.2"/>'
          + '<text x="321" y="18" font-size="12" font-weight="700" text-anchor="middle" fill="#7A4E00">' + T({ en: 'again', hi: 'फिर से' }) + '</text></g>'
          + zone('field', 6, 112) + zone('grove', 124, 112) + zone('lane', 242, 112)
          + '<rect x="0" y="240" width="360" height="190" fill="#EFE3C8"/>'
          + '<path d="M0 246 q90 6 180 0 q90 -6 180 0 v4 H0 z" fill="#E0D0AC"/>'
          + items
          + '</svg></div>';
        if (!calm && fresh) {
          const el = root.querySelector('[data-key="thing:' + fresh + '"]');
          if (el) el.classList.add('pg-settle');
          fresh = null;
        }
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reset') { Object.keys(placed).forEach((k) => delete placed[k]); held = null; shake = null; render(); api.emit('reset'); return; }
        if (key.indexOf('thing:') === 0) { held = key.slice(6); shake = null; render(); return; }
        if (key.indexOf('place:') === 0) {
          if (!held) { api.toast(api.t({ en: 'Tap a thing first, then the place.', hi: 'पहले कोई चीज़ छुओ, फिर जगह।' })); return; }
          const kind = key.slice(6);
          const t = things.find((x) => x.id === held) || {};
          if (t.place === kind) {
            placed[held] = kind;
            fresh = held;
            held = null;
            shake = null;
            render();
            api.emit('carried:right');
            api.record(api.t({ en: 'Carried: ' + (t.label.en || t.id), hi: (t.label.hi || t.id) + ' पहुँचाया' }));
            if (Object.keys(placed).length === things.length) { api.celebrate(); api.emit('done'); }
          } else {
            shake = held;
            render();
            api.toast(api.t({
              en: 'The poem puts this one somewhere else. Read the line again.',
              hi: 'कविता इसे कहीं और रखती है। पंक्ति फिर पढ़ो।',
            }));
            api.emit('carried:wrong');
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
