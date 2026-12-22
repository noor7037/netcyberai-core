// Template: Scene walk. A picture with a few places to stop, and one plate that says what a scientist asks at the
// stop you touched. Two layouts, both drawn from config.stops: 'wonder' is an open landscape with a different
// silhouette at every stop, 'path' is a route with numbered stops in order. The plate is filled from the same stop
// the marker sits on, so the words and the drawing cannot drift apart.
// Config: { mode: 'wonder'|'path', frame: {en,hi}, stops: [{ id, label:{en,hi}, note:{en,hi} }] }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const SLUG = /^[a-z][a-z0-9-]{1,23}$/;
  // A place may name the art that matches it: mountain, sea, star, pot, tree, clouds, bush, wall. Without a name the
  // stop keeps its position's art, which is what every lab written before this used.
  const ART_INDEX = { mountain: 0, sea: 1, star: 2, pot: 3, tree: 4, clouds: 5, bush: 6, wall: 7 };

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['mode', 'frame', 'stops'].includes(k)) e.push('unknown key: ' + k); });
    if (!['wonder', 'path'].includes(c.mode)) e.push("mode must be 'wonder' or 'path'");
    if (!c.frame || !c.frame.en || !c.frame.hi) e.push('frame needs en and hi');
    const stops = Array.isArray(c.stops) ? c.stops : [];
    if (stops.length < 3 || stops.length > 6) e.push('stops: 3 to 6 places');
    const seen = new Set();
    stops.forEach((s, i) => {
      if (!s || typeof s !== 'object') { e.push('stop ' + (i + 1) + ': must be an object'); return; }
      if (!SLUG.test(String(s.id || ''))) e.push('stop ' + (i + 1) + ': id must be lowercase letters, digits, hyphens');
      if (seen.has(s.id)) e.push('stop ' + (i + 1) + ': duplicate id ' + s.id); else seen.add(s.id);
      if (!s.label || !s.label.en || !s.label.hi) e.push('stop ' + (i + 1) + ': label needs en and hi');
      if (!s.note || !s.note.en || !s.note.hi) e.push('stop ' + (i + 1) + ': note needs en and hi');
      if (s.art != null && ART_INDEX[s.art] == null) e.push('stop ' + (i + 1) + ': art must be one of ' + Object.keys(ART_INDEX).join(', '));
    });
    if (!e.length) {
      // The stage is pinned at 370x421, so the wrap that the drawing will use is known here. Anything that needs a
      // third line would be cut off, so it is an error in the def, not a surprise on a child's screen.
      const W = 370, H = 421, headH = 34, plateH = 62;
      const bandTop = headH + 4, bandBot = H - plateH - 8;
      const bandH = bandBot - bandTop, n = stops.length;
      const narrow = bandH / n > W * 0.3;
      const rows = narrow ? n : ((bandH > W * 0.42 && n >= 4) ? 2 : 1);
      const cols = Math.ceil(n / rows), cellW = (W - 12) / cols;
      ['en', 'hi'].forEach((lg) => {
        const fpx = W - 24;
        const fl = fitLines(c.frame[lg], fpx, 11.5);
        if (fl.length > 2) e.push('frame.' + lg + ': needs ' + fl.length + ' lines at 370 wide and only 2 fit — keep it under about ' + (budget(fpx, 11.5, c.frame[lg]) * 2) + ' characters');
        stops.forEach((s, i) => {
          const lpx = narrow ? (W - 12 - 6 - cellW * 0.54) : (cellW - 12);
          const lsz = narrow ? 11 : 9.5;
          const ll = fitLines(s.label[lg], lpx, lsz);
          if (ll.length > 2) e.push('stop ' + (i + 1) + ' label.' + lg + ': needs ' + ll.length + ' lines and only 2 fit — keep it under about ' + (budget(lpx, lsz, s.label[lg]) * 2) + ' characters');
        });
      });
    }
    return { errors: e, m: e.length ? null : { mode: c.mode, frame: c.frame, stops: stops } };
  }

  const CSS = '.sw-wrap{display:flex;flex-direction:column;height:100%;min-height:0}' +
    '.sw-stage{width:100%;flex:1 1 0;height:0;min-height:0;display:block}.sw-stop{cursor:pointer}';

  function lines(str, max) {
    const out = []; let cur = '';
    String(str).split(/\s+/).forEach((w) => {
      if (!cur) { cur = w; return; }
      if ((cur + ' ' + w).length <= max) cur += ' ' + w; else { out.push(cur); cur = w; }
    });
    if (cur) out.push(cur);
    return out;
  }

  // A character budget for one line of bold text: Latin letters average about 0.60 of the font size, Devanagari
  // clusters about 0.78 because of the matras. The drawing and the config check use the same budget, so a word that
  // would not fit on a line is refused when the def is checked instead of being cut off silently in the drawing.
  const DEV = /[\u0900-\u097F]/;
  function budget(px, size, str) { return Math.max(6, Math.floor(px / (size * (DEV.test(String(str)) ? 0.78 : 0.60)))); }
  function fitLines(str, px, size) { return lines(str, budget(px, size, str)); }

  // A different silhouette at every stop. Two rules hold every one of them: the whole shape is a fraction of a
  // single side s, so no stage can change its own proportions, and every shape stands the same height (0.88 of s),
  // so a row of places never leaves a hole where a short thing was put next to a tall one.
  function shape(kind, cx, gy, s) {
    const top = gy - s * 0.88, w = s * 0.62, b = [];
    if (kind === 0) {                                   // mountain: a peak with its snow cap
      b.push('<path d="M' + (cx - w / 2).toFixed(1) + ' ' + gy.toFixed(1) + ' L' + cx.toFixed(1) + ' ' + top.toFixed(1) + ' L' + (cx + w / 2).toFixed(1) + ' ' + gy.toFixed(1) + ' Z" fill="#7C8FA8"/>');
      b.push('<path d="M' + cx.toFixed(1) + ' ' + top.toFixed(1) + ' L' + (cx - w * 0.11).toFixed(1) + ' ' + (top + s * 0.22).toFixed(1) + ' L' + (cx + w * 0.11).toFixed(1) + ' ' + (top + s * 0.22).toFixed(1) + ' Z" fill="#FFFFFF"/>');
    } else if (kind === 1) {                            // sea: water up to a crest, with foam on the crest
      const sur = gy - s * 0.52;
      b.push('<path d="M' + (cx - w * 0.62).toFixed(1) + ' ' + sur.toFixed(1) + ' q' + (w * 0.31).toFixed(1) + ' ' + (-s * 0.16).toFixed(1) + ' ' + (w * 0.62).toFixed(1) + ' 0 q' + (w * 0.31).toFixed(1) + ' ' + (s * 0.16).toFixed(1) + ' ' + (w * 0.62).toFixed(1) + ' 0 L' + (cx + w * 0.62).toFixed(1) + ' ' + gy.toFixed(1) + ' L' + (cx - w * 0.62).toFixed(1) + ' ' + gy.toFixed(1) + ' Z" fill="#2E9BC4"/>');
      b.push('<path d="M' + (cx - w * 0.44).toFixed(1) + ' ' + (sur - s * 0.16).toFixed(1) + ' q' + (w * 0.16).toFixed(1) + ' ' + (-s * 0.2).toFixed(1) + ' ' + (w * 0.34).toFixed(1) + ' ' + (-s * 0.14).toFixed(1) + ' q' + (w * 0.16).toFixed(1) + ' ' + (s * 0.1).toFixed(1) + ' ' + (w * 0.26).toFixed(1) + ' ' + (s * 0.3).toFixed(1) + ' q' + (-w * 0.3).toFixed(1) + ' ' + (s * 0.06).toFixed(1) + ' ' + (-w * 0.6).toFixed(1) + ' 0 Z" fill="#2E9BC4"/>');
      [[0.1, 0.02, 0.05], [0.22, -0.06, 0.035], [0.3, 0.06, 0.025]].forEach((q) => {
        b.push('<circle cx="' + (cx + w * q[0]).toFixed(1) + '" cy="' + (sur - s * 0.12 + s * q[1]).toFixed(1) + '" r="' + (s * q[2]).toFixed(1) + '" fill="#BFE6F5"/>');
      });
    } else if (kind === 2) {                            // night sky: one star, drawn point by point
      const r = s * 0.44, cy2 = gy - r; let d = '';
      for (let i = 0; i < 10; i++) { const a2 = -Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? r * 0.44 : r; d += (i ? 'L' : 'M') + (cx + rr * Math.cos(a2)).toFixed(1) + ' ' + (cy2 + rr * Math.sin(a2)).toFixed(1) + ' '; }
      b.push('<path d="' + d + 'Z" fill="#F5B90A"/>');
    } else if (kind === 3) {                            // kitchen: a cup, with the steam that shows it is hot
      const h = s * 0.5, bw = s * 0.52, f = s * 0.03;
      b.push('<path d="M' + (cx - bw / 2 - f).toFixed(1) + ' ' + (gy - h + f * 2).toFixed(1) + ' h' + (bw + f * 2).toFixed(1) + ' l' + (-bw * 0.05).toFixed(1) + ' ' + (h * 0.1).toFixed(1) + ' h' + (-bw * 0.9).toFixed(1) + ' Z" fill="#A9563A"/>');
      b.push('<path d="M' + (cx - bw / 2).toFixed(1) + ' ' + (gy - h + h * 0.2).toFixed(1) + ' h' + bw.toFixed(1) + ' l' + (-bw * 0.07).toFixed(1) + ' ' + (h * 0.8).toFixed(1) + ' h' + (-bw * 0.86).toFixed(1) + ' Z" fill="#C86B4A"/>');
      b.push('<ellipse cx="' + cx.toFixed(1) + '" cy="' + (gy - h + f * 2).toFixed(1) + '" rx="' + (bw / 2 + f).toFixed(1) + '" ry="' + f.toFixed(1) + '" fill="#E08B63"/>');
      b.push('<path d="M' + (cx - bw / 2).toFixed(1) + ' ' + (gy - h * 0.55).toFixed(1) + ' q' + (-s * 0.08).toFixed(1) + ' ' + (s * 0.025).toFixed(1) + ' ' + (-s * 0.055).toFixed(1) + ' ' + (s * 0.08).toFixed(1) + '" fill="none" stroke="#A9563A" stroke-width="' + (s * 0.025).toFixed(1) + '"/>');
      [-0.16, 0.02, 0.18].forEach((dx, i) => {
        const y0 = gy - h - s * 0.04 - i * s * 0.02;
        b.push('<path d="M' + (cx + bw * dx).toFixed(1) + ' ' + y0.toFixed(1) + ' q' + (s * 0.05).toFixed(1) + ' ' + (-s * 0.07).toFixed(1) + ' 0 ' + (-s * 0.14).toFixed(1) + ' q' + (-s * 0.05).toFixed(1) + ' ' + (-s * 0.07).toFixed(1) + ' 0 ' + (-s * 0.14).toFixed(1) + '" fill="none" stroke="#C9AFA0" stroke-width="' + (s * 0.022).toFixed(1) + '" stroke-linecap="round"/>');
      });
    } else if (kind === 4) {                            // tree: a crown on a trunk
      const h = s * 0.88;
      b.push('<path d="M' + cx.toFixed(1) + ' ' + gy.toFixed(1) + ' q' + (-w * 0.5).toFixed(1) + ' ' + (-h * 0.5).toFixed(1) + ' 0 ' + (-h).toFixed(1) + ' q' + (w * 0.5).toFixed(1) + ' ' + (h * 0.5).toFixed(1) + ' 0 ' + h.toFixed(1) + ' Z" fill="#22A06B"/>');
      b.push('<path d="M' + cx.toFixed(1) + ' ' + gy.toFixed(1) + ' L' + cx.toFixed(1) + ' ' + (gy - h).toFixed(1) + '" stroke="#0F5F45" stroke-width="' + (s * 0.016).toFixed(1) + '"/>');
    } else if (kind === 6) {                            // bush: a leafy shrub, low and round
      const h = s * 0.6, w2 = s * 0.72;
      b.push('<ellipse cx="' + cx.toFixed(1) + '" cy="' + (gy - h * 0.55).toFixed(1) + '" rx="' + (w2 * 0.34).toFixed(1) + '" ry="' + (h * 0.34).toFixed(1) + '" fill="#2F9E5F"/>');
      b.push('<ellipse cx="' + (cx - w2 * 0.22).toFixed(1) + '" cy="' + (gy - h * 0.42).toFixed(1) + '" rx="' + (w2 * 0.3).toFixed(1) + '" ry="' + (h * 0.3).toFixed(1) + '" fill="#22A06B"/>');
      b.push('<ellipse cx="' + (cx + w2 * 0.24).toFixed(1) + '" cy="' + (gy - h * 0.44).toFixed(1) + '" rx="' + (w2 * 0.28).toFixed(1) + '" ry="' + (h * 0.28).toFixed(1) + '" fill="#1E8A5A"/>');
      b.push('<path d="M' + (cx - w2 * 0.5).toFixed(1) + ' ' + gy.toFixed(1) + ' q' + (w2 * 0.5).toFixed(1) + ' ' + (-s * 0.06).toFixed(1) + ' ' + w2.toFixed(1) + ' 0" fill="none" stroke="#176B47" stroke-width="' + (s * 0.02).toFixed(1) + '"/>');
    } else if (kind === 7) {                            // old wall: bricks with a lizard sitting in the sun
      const h = s * 0.5, w2 = s * 0.8, rows = 3;
      b.push('<rect x="' + (cx - w2 / 2).toFixed(1) + '" y="' + (gy - h).toFixed(1) + '" width="' + w2.toFixed(1) + '" height="' + h.toFixed(1) + '" fill="#C8B9A6"/>');
      for (let r = 0; r < rows; r++) {
        const yy = gy - h + (h / rows) * r;
        b.push('<line x1="' + (cx - w2 / 2).toFixed(1) + '" y1="' + yy.toFixed(1) + '" x2="' + (cx + w2 / 2).toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="#A08F7B" stroke-width="' + (s * 0.012).toFixed(1) + '"/>');
        const off = r % 2 ? w2 * 0.18 : 0;
        b.push('<line x1="' + (cx - w2 * 0.1 + off).toFixed(1) + '" y1="' + yy.toFixed(1) + '" x2="' + (cx - w2 * 0.1 + off).toFixed(1) + '" y2="' + (yy + h / rows).toFixed(1) + '" stroke="#A08F7B" stroke-width="' + (s * 0.012).toFixed(1) + '"/>');
      }
      b.push('<path d="M' + (cx + w2 * 0.12).toFixed(1) + ' ' + (gy - h * 0.72).toFixed(1) + ' q' + (s * 0.07).toFixed(1) + ' ' + (-s * 0.04).toFixed(1) + ' ' + (s * 0.13).toFixed(1) + ' ' + (-s * 0.01).toFixed(1) + ' q' + (s * 0.02).toFixed(1) + ' ' + (s * 0.03).toFixed(1) + ' ' + (-s * 0.02).toFixed(1) + ' ' + (s * 0.05).toFixed(1) + '" fill="none" stroke="#4B6B3A" stroke-width="' + (s * 0.028).toFixed(1) + '" stroke-linecap="round"/>');
    } else {                                            // clouds: a moon over two clouds
      b.push('<circle cx="' + (cx + w * 0.18).toFixed(1) + '" cy="' + (top + s * 0.13).toFixed(1) + '" r="' + (s * 0.13).toFixed(1) + '" fill="#F5E7A0"/>');
      b.push('<g fill="#BFD8F5"><ellipse cx="' + (cx - w * 0.2).toFixed(1) + '" cy="' + (gy - s * 0.3).toFixed(1) + '" rx="' + (w * 0.34).toFixed(1) + '" ry="' + (s * 0.1).toFixed(1) + '"/><ellipse cx="' + (cx + w * 0.06).toFixed(1) + '" cy="' + (gy - s * 0.42).toFixed(1) + '" rx="' + (w * 0.3).toFixed(1) + '" ry="' + (s * 0.12).toFixed(1) + '"/></g>');
    }
    return b.join('');
  }

  NCA_T.register({
    meta: {
      colour: '#0F766E',
      tier: 'easy',
      name: { en: 'Scene walk', hi: 'दृश्य की सैर' },
      about: { en: 'A picture with a few places to stop. Touch a place and read the question a scientist would ask there, or walk a route one stop at a time and see what each stop holds.', hi: 'कुछ जगहों वाला एक चित्र। किसी जगह को छुओ और पढ़ो कि वहाँ वैज्ञानिक कौन-सा सवाल पूछेगा, या किसी रास्ते पर एक-एक पड़ाव चलकर देखो हर पड़ाव पर क्या है।' },
      subjects: 'science 4-8 (wonder, habitats, routes, resources)',
      config: "{ mode: 'wonder', frame: { en: 'Four places to wonder about', hi: 'सोचने के लिए चार जगहें' }, stops: [{ id: 'mountain', label: { en: 'Mountain', hi: 'पहाड़' }, note: { en: 'Why is the top white?', hi: 'चोटी सफ़ेद क्यों है?' } }] }",
      targets: ['stop:*'],
      events: ['at:<stop id>', 'allseen'],
      notes: 'Each stop is drawn from config.stops with its own silhouette, and the reading plate always shows the note of the stop the marker is on. The places are never shuffled and their order is the order they are configured in: a landscape whose mountain moves is not a landscape, and a road whose stops reorder is not the road the book travels.',
    },
    id: 'scenewalk',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys(c) {
      const m = analyse(c).m;
      return { targets: ['stop:*'], events: (m ? m.stops.map((s) => 'at:' + s.id) : []).concat(['allseen']) };
    },
    demo: {
      mode: 'wonder',
      frame: { en: 'Four places to wonder about', hi: 'सोचने के लिए चार जगहें' },
      stops: [
        { id: 'mountain', label: { en: 'Mountain', hi: 'पहाड़' }, note: { en: 'Why is the top white and the bottom green?', hi: 'चोटी सफ़ेद और नीचे हरा क्यों?' } },
        { id: 'sea', label: { en: 'Sea', hi: 'समुद्र' }, note: { en: 'Why is sea water salty?', hi: 'समुद्र का पानी खारा क्यों है?' } },
        { id: 'star', label: { en: 'Stars', hi: 'तारे' }, note: { en: 'Why do the stars move across the sky?', hi: 'तारे आकाश में आगे क्यों बढ़ते हैं?' } },
        { id: 'pot', label: { en: 'Kitchen', hi: 'रसोई' }, note: { en: 'Why does dough rise?', hi: 'आटा फूलता क्यों है?' } },
      ],
    },
    mount(root, config, api) {
      const t = (x) => api.t(x);
      const m = analyse(config).m;
      let seen = new Set();
      let on = null;
      let dead = false;
      root.innerHTML = '<div class="sw-wrap"><svg class="sw-stage" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg></div>';
      const wrap = root.querySelector('.sw-wrap');
      const svg = root.querySelector('svg');

      function draw() {
        if (dead) return;
        // The design window is pinned to the box the player gives a lab at phone size, 370x421, and the svg
        // scales it uniformly. Nothing in this drawing reads the stage, so no stage can change its proportions.
        const W = 370, H = 421;
        svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
        const headH = 34, plateH = 62;
        const bandTop = headH + 4, bandBot = H - plateH - 8;
        const n = m.stops.length;
        let b = '<rect width="' + W + '" height="' + H + '" fill="#FBFDFC"/>';
        fitLines(t(m.frame), W - 24, 11.5).slice(0, 2).forEach((ln, i) => {
          b += '<text x="' + (W / 2) + '" y="' + (17 + i * 14) + '" font-size="11.5" font-weight="800" text-anchor="middle" fill="#0F3D3A">' + esc(ln) + '</text>';
        });

        if (m.mode === 'wonder') {
          // A place keeps its own proportions: the art is one fraction of a single side, so the stage can change its
          // size but never the shape's width-to-height ratio. The layout answers the stage: one place per row with its
          // name beside it on a phone, two rows when the band is tall, one row of places when it is wide.
          const bandH = bandBot - bandTop;
          const narrow = bandH / n > W * 0.3;
          const rows = narrow ? n : ((bandH > W * 0.42 && n >= 4) ? 2 : 1);
          const cols = Math.ceil(n / rows);
          const cellW = (W - 12) / cols;
          const cellH = bandH / rows;
          b += '<rect x="0" y="' + bandTop + '" width="' + W + '" height="' + bandH + '" fill="#EAF6FB"/>';
          if (!narrow) {
            for (let r = 0; r < rows; r++) {
              const gy0 = bandTop + (r + 1) * cellH - 20;
              b += '<rect x="0" y="' + gy0 + '" width="' + W + '" height="' + (bandTop + (r + 1) * cellH - gy0) + '" fill="#CFE8D5"/>';
            }
          }
          m.stops.forEach((s2, i) => {
            const r = Math.floor(i / cols), c = i % cols;
            const cellTop = bandTop + r * cellH;
            const gy = cellTop + cellH - (narrow ? 16 : 20);
            const cx = narrow ? 6 + cellW * 0.28 : 6 + c * cellW + cellW / 2;
            const s = narrow ? Math.min((cellH - 26) / 0.88, cellW * 1.25) : Math.min((cellH - 26) / 0.88, cellW * 1.45);
            if (narrow) b += '<rect x="' + (cx - s * 0.6).toFixed(1) + '" y="' + gy + '" width="' + (s * 1.2).toFixed(1) + '" height="4" rx="2" fill="#CFE8D5"/>';
            const sky = gy - s - cellTop;
            if (sky > 46) {
              const sy = cellTop + sky * 0.55;
              b += '<g fill="#D6E9F5"><ellipse cx="' + (cx - cellW * 0.12).toFixed(1) + '" cy="' + sy.toFixed(1) + '" rx="' + (cellW * 0.1).toFixed(1) + '" ry="' + (cellW * 0.045).toFixed(1) + '"/><ellipse cx="' + (cx + cellW * 0.02).toFixed(1) + '" cy="' + (sy - 5).toFixed(1) + '" rx="' + (cellW * 0.11).toFixed(1) + '" ry="' + (cellW * 0.05).toFixed(1) + '"/><ellipse cx="' + (cx + cellW * 0.15).toFixed(1) + '" cy="' + (sy + 2).toFixed(1) + '" rx="' + (cellW * 0.09).toFixed(1) + '" ry="' + (cellW * 0.04).toFixed(1) + '"/></g>';
            }
            const active = on === s2.id;
            b += '<g class="sw-stop" data-key="stop:' + esc(s2.id) + '" role="button" tabindex="0" aria-label="' + esc(t(s2.label)) + '">';
            if (active) b += '<circle cx="' + cx.toFixed(1) + '" cy="' + (gy - s * 0.44).toFixed(1) + '" r="' + (s * 0.46).toFixed(1) + '" fill="#FFFFFF" stroke="#0F766E" stroke-width="2"/>';
            b += shape(ART_INDEX[s2.art] != null ? ART_INDEX[s2.art] : i, cx, gy, s);
            b += '</g>';
            const ls = fitLines(t(s2.label), narrow ? (W - 12 - 6 - cellW * 0.54) : (cellW - 12), narrow ? 11 : 9.5).slice(0, 2);
            if (narrow) {
              const ly0 = gy - s * 0.42 - (ls.length - 1) * 6;
              ls.forEach((ln, k) => {
                b += '<text x="' + (6 + cellW * 0.54).toFixed(1) + '" y="' + (ly0 + k * 13).toFixed(1) + '" font-size="11" font-weight="800" fill="#2A4A3A">' + esc(ln) + '</text>';
              });
            } else {
              ls.forEach((ln, k) => {
                b += '<text x="' + cx.toFixed(1) + '" y="' + (gy + 12 + k * 10) + '" font-size="9.5" font-weight="800" text-anchor="middle" fill="#2A4A3A">' + esc(ln) + '</text>';
              });
            }
          });
        } else {
          // The route: a gentle diagonal when the stage is wide, a road that snakes down the frame when it is tall.
          const bandH = bandBot - bandTop;
          const port = bandH > (W - 110) * 0.95;
          let pts, dpath;
          if (port) {
            const xL = 88, xR = W - 88, yTop = bandTop + 30, yBot = bandBot - 30;
            pts = m.stops.map((s2, i) => {
              const u = n === 1 ? 0 : i / (n - 1);
              return [i % 2 === 0 ? xL : xR, yTop + (yBot - yTop) * u];
            });
            dpath = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
            for (let i = 1; i < pts.length; i++) {
              const px = pts[i - 1][0], py = pts[i - 1][1], qx = pts[i][0], qy = pts[i][1];
              const my = (py + qy) / 2;
              dpath += ' C' + px.toFixed(1) + ' ' + my.toFixed(1) + ' ' + qx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + qx.toFixed(1) + ' ' + qy.toFixed(1);
            }
          } else {
            const x0 = 56, y0 = bandBot - 26, x1 = W - 56, y1 = bandTop + 30;
            const c1 = [x0 + 150, y0 - 96], c2 = [x1 - 150, y1 + 96];
            const at2 = (u) => {
              const m1 = 1 - u;
              return [
                m1 * m1 * m1 * x0 + 3 * m1 * m1 * u * c1[0] + 3 * m1 * u * u * c2[0] + u * u * u * x1,
                m1 * m1 * m1 * y0 + 3 * m1 * m1 * u * c1[1] + 3 * m1 * u * u * c2[1] + u * u * u * y1,
              ];
            };
            dpath = 'M' + x0 + ' ' + y0 + ' C' + c1[0] + ' ' + c1[1] + ' ' + c2[0] + ' ' + c2[1] + ' ' + x1 + ' ' + y1;
            pts = m.stops.map((s2, i) => at2(n === 1 ? 0 : i / (n - 1)));
          }
          b += '<path d="' + dpath + '" fill="none" stroke="#CFE7E3" stroke-width="9" stroke-linecap="round"/>';
          b += '<path d="' + dpath + '" fill="none" stroke="#14B8A6" stroke-width="2.4" stroke-dasharray="6 5"/>';
          m.stops.forEach((s2, i) => {
            const p = pts[i];
            const a = pts[Math.max(0, i - 1)], c = pts[Math.min(n - 1, i + 1)];
            let nx = -(c[1] - a[1]), ny = c[0] - a[0];
            const len = Math.hypot(nx, ny) || 1;
            nx /= len; ny /= len;
            if (ny > 0) { nx = -nx; ny = -ny; }
            const active = on === s2.id;
            const done = seen.has(s2.id);
            b += '<g class="sw-stop" data-key="stop:' + esc(s2.id) + '" role="button" tabindex="0" aria-label="' + esc(t(s2.label)) + '">';
            b += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (active ? 15 : 12) + '" fill="' + (active ? '#FFFFFF' : done ? '#E7F5F2' : '#F5B90A') + '" stroke="' + (active ? '#0F766E' : '#C99400') + '" stroke-width="' + (active ? 3 : 1.6) + '"/>';
            b += '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 4).toFixed(1) + '" font-size="11" font-weight="800" text-anchor="middle" fill="#3B2E00">' + (i + 1) + '</text></g>';
            let lx, ly, anc = 'middle', wrap = 14;
            if (port) {
              const left = p[0] < W / 2;
              lx = left ? p[0] - 19 : p[0] + 19;
              ly = p[1] + 3;
              anc = left ? 'end' : 'start';
              wrap = 10;
            } else {
              lx = Math.max(44, Math.min(W - 44, p[0] + nx * 26));
              ly = Math.max(bandTop + 10, Math.min(bandBot - 10, p[1] + ny * 26));
            }
            const ls = fitLines(t(s2.label), W - 70, 9.5).slice(0, 2);
            ls.forEach((ln, k) => {
              b += '<text x="' + lx.toFixed(1) + '" y="' + (ly + (k - (ls.length - 1) / 2) * 10 + 3).toFixed(1) + '" font-size="9.5" font-weight="800" text-anchor="' + anc + '" fill="#2A4A3A" stroke="#FBFDFC" stroke-width="2.6" paint-order="stroke">' + esc(ln) + '</text>';
            });
          });
        }

        // The plate: the note of the stop the marker is on, wrapped to the width of the plate.
        const py = H - plateH;
        b += '<rect x="8" y="' + py + '" width="' + (W - 16) + '" height="' + (plateH - 8) + '" rx="10" fill="#FFFFFF" stroke="#CFE7E3"/>';
        const stop = m.stops.find((s) => s.id === on);
        if (stop) {
          b += '<text x="18" y="' + (py + 15) + '" font-size="9" font-weight="800" fill="#0F766E">' + esc(t(stop.label).toUpperCase()) + '</text>';
          fitLines(t(stop.note), W - 36, 10).slice(0, 3).forEach((ln, i) => {
            b += '<text x="18" y="' + (py + 29 + i * 11.5) + '" font-size="10" font-weight="600" fill="#1C1B1A">' + esc(ln) + '</text>';
          });
        } else {
          b += '<text x="' + (W / 2) + '" y="' + (py + 32) + '" font-size="10.5" font-weight="700" text-anchor="middle" fill="#0F766E">' + esc(t({ en: 'Touch a place to see what a scientist asks', hi: 'किसी जगह को छुओ और देखो वैज्ञानिक क्या पूछता है' })) + '</text>';
        }
        svg.innerHTML = b;
      }

      function act(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const key = g.getAttribute('data-key');
        if (!api.allowed(key)) return api.nudge(key);
        on = key.slice(5);
        seen.add(on);
        api.record(t({ en: 'Looked at: ', hi: 'देखा: ' }) + t(m.stops.find((s) => s.id === on).label));
        api.emit('at:' + on);
        if (seen.size === m.stops.length) api.emit('allseen');
        draw();
      }

      svg.addEventListener('click', act);
      svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(e); } });
      const ro = new ResizeObserver(() => draw());
      ro.observe(wrap);
      draw();
      return { destroy() { dead = true; ro.disconnect(); svg.removeEventListener('click', act); }, state() { return { on: on, seen: [...seen] }; } };
    },
  });
})();
