// Template: Probe and test. A bench with a problem on it, two or three guesses, and a few tests. The child picks a
// guess, picks a test, and the bench shows what that test does: the bubbles rise from the real hole, the bulb lights
// or stays dark, the ice melts into a measured level. Which test settles it and where the hole is both come from
// config, so a picture can never show a result the words do not claim.
// Config: { mode:'single'|'rival', bench:'tyre'|'bulb'|'ice', problem:{en,hi}, guesses:[{id,label}],
//           tests:[{id,label}], answerGuess:'<id>', answerTest:'<id>', hole:0.62, result:{en,hi} }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const SLUG = /^[a-z][a-z0-9-]{1,23}$/;

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['mode', 'bench', 'problem', 'guesses', 'tests', 'answerGuess', 'answerTest', 'hole', 'result'].includes(k)) e.push('unknown key: ' + k); });
    if (!['single', 'rival'].includes(c.mode)) e.push("mode must be 'single' or 'rival'");
    if (!['tyre', 'bulb', 'ice'].includes(c.bench)) e.push("bench must be 'tyre', 'bulb' or 'ice'");
    if (!c.problem || !c.problem.en || !c.problem.hi) e.push('problem needs en and hi');
    if (!c.result || !c.result.en || !c.result.hi) e.push('result needs en and hi');
    const g = Array.isArray(c.guesses) ? c.guesses : [];
    const s = Array.isArray(c.tests) ? c.tests : [];
    if (g.length < 2 || g.length > 3) e.push('guesses: 2 or 3');
    if (s.length < 2 || s.length > 3) e.push('tests: 2 or 3');
    g.forEach((x, i) => {
      if (!x || !SLUG.test(String(x.id || ''))) e.push('guess ' + (i + 1) + ': id must be lowercase letters, digits, hyphens');
      else if (!x.label || !x.label.en || !x.label.hi) e.push('guess ' + (i + 1) + ': label needs en and hi');
    });
    s.forEach((x, i) => {
      if (!x || !SLUG.test(String(x.id || ''))) e.push('test ' + (i + 1) + ': id must be lowercase letters, digits, hyphens');
      else if (!x.label || !x.label.en || !x.label.hi) e.push('test ' + (i + 1) + ': label needs en and hi');
      else if (x.tool !== undefined && !['tub', 'hand', 'bowl', 'magnet'].includes(x.tool)) e.push('test ' + (i + 1) + ': tool must be tub, hand, bowl or magnet');
    });
    if (!g.some((x) => x && x.id === c.answerGuess)) e.push('answerGuess must be one of the guess ids');
    if (!s.some((x) => x && x.id === c.answerTest)) e.push('answerTest must be one of the test ids');
    if (c.bench === 'tyre' && !(typeof c.hole === 'number' && c.hole > 0.15 && c.hole < 0.85)) e.push('tyre bench needs hole: a fraction of the tube between 0.15 and 0.85');
    if (c.bench !== 'tyre' && c.hole !== undefined) e.push('hole is only for the tyre bench');
    return { errors: e, m: e.length ? null : { mode: c.mode, bench: c.bench, problem: c.problem, guesses: g, tests: s, answerGuess: c.answerGuess, answerTest: c.answerTest, hole: c.hole, result: c.result } };
  }

  const CSS = '.pt-wrap{display:flex;flex-direction:column;height:100%;min-height:0}' +
    '.pt-stage{width:100%;flex:1 1 0;height:0;min-height:0;display:block}.pt-hit{cursor:pointer}';

  function lines(str, max) {
    const out = []; let cur = '';
    String(str).split(/\s+/).forEach((w) => {
      if (!cur) { cur = w; return; }
      if ((cur + ' ' + w).length <= max) cur += ' ' + w; else { out.push(cur); cur = w; }
    });
    if (cur) out.push(cur);
    return out;
  }

  NCA_T.register({
    meta: {
      colour: '#FF7A1A',
      tier: 'medium',
      name: { en: 'Probe and test', hi: 'जाँचो और परखो' },
      about: { en: 'A problem is on the bench: a flat tyre, a bulb that will not light, ice in a glass. Pick a guess, pick a test, and see what the test really shows before you decide.', hi: 'मेज़ पर एक समस्या है: पिचका टायर, न जलने वाला बल्ब, गिलास में बर्फ़। अनुमान चुनो, जाँच चुनो, और फ़ैसला करने से पहले देखो कि जाँच सच में क्या दिखाती है।' },
      subjects: 'science 4-8 (fair test, cause and effect)',
      config: "{ mode: 'single', bench: 'tyre', problem: { en: 'The back tyre is flat', hi: 'पिछला टायर पिचका है' }, guesses: [{ id: 'thorn', label: { en: 'A thorn made a hole', hi: 'काँटे ने छेद किया' } }], tests: [{ id: 'water', label: { en: 'Dip the tube in water', hi: 'ट्यूब पानी में डुबाओ' } }], answerGuess: 'thorn', answerTest: 'water', hole: 0.62, result: { en: 'Bubbles rise from one spot', hi: 'एक जगह से बुलबुले उठते हैं' } }",
      targets: ['guess:*', 'test:*'],
      events: ['picked:guess:<id>', 'ran:<test id>', 'settled'],
      notes: 'The hole is at config.hole along the tube and the bubbles rise from exactly that point; a test that is not the settling one shows nothing, so the result is drawn from the config, never typed in. The guesses keep the order they are configured in and are never shuffled: which guess comes first is a teaching choice, the plausible-but-wrong one first, and shuffling would leave the plausibility of the answer to chance.',
    },
    id: 'probetest',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys(c) {
      const m = analyse(c).m;
      return { targets: ['guess:*', 'test:*'], events: (m ? m.guesses.map((g) => 'picked:guess:' + g.id).concat(m.tests.map((s) => 'ran:' + s.id)) : []).concat(['settled']) };
    },
    demo: {
      mode: 'single', bench: 'tyre',
      problem: { en: 'The back tyre is flat. Why?', hi: 'पिछला टायर पिचका है। क्यों?' },
      guesses: [{ id: 'thorn', label: { en: 'A thorn made a hole', hi: 'काँटे ने छेद किया' } }, { id: 'valve', label: { en: 'The valve is loose', hi: 'वाल्व ढीला है' } }],
      tests: [{ id: 'water', label: { en: 'Dip the tube in water', hi: 'ट्यूब पानी में डुबाओ' } }, { id: 'press', label: { en: 'Press the tyre with a hand', hi: 'हाथ से टायर दबाओ' } }],
      answerGuess: 'thorn', answerTest: 'water', hole: 0.62,
      result: { en: 'Bubbles rise from one spot, just under the thorn.', hi: 'एक ही जगह से बुलबुले उठते हैं, ठीक काँटे के नीचे।' },
    },
    mount(root, config, api) {
      const t = (x) => api.t(x);
      const m = analyse(config).m;
      let guess = null, ranTest = null, dead = false;
      root.innerHTML = '<div class="pt-wrap"><svg class="pt-stage" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg></div>';
      const wrap = root.querySelector('.pt-wrap');
      const svg = root.querySelector('svg');
      // The guess has to be part of the answer: the test only settles the lab when the guess it was chosen for is
      // the one the evidence supports. Otherwise a child can pick any guess, run the right test, and be told they
      // were right - the guess would be decoration rather than the step the lab is teaching.
      const settled = () => ranTest === m.answerTest && guess === m.answerGuess;

      // Each guess is a speech bubble with its own tail, and each test is the tool itself, drawn. No row of
      // identical cards: the shape of the thing you touch is the thing the words name.
      function bubble(x, y, w, h, kind, on) {
        const fill = on ? '#FFE9D6' : '#FFFFFF', st = on ? '#FF7A1A' : '#E8D3BB', sw = on ? 2.4 : 1.4;
        if (kind === 1) {
          return '<path d="M' + (x + 10) + ' ' + y + ' H' + (x + w - 10) + ' q10 0 10 10 V' + (y + h - 18) + ' q0 10 -10 10 H' + (x + w * 0.62) + ' l-8 10 l-2 -10 H' + (x + 10) + ' q-10 0 -10 -10 V' + (y + 10) + ' q0 -10 10 -10 Z" fill="' + fill + '" stroke="' + st + '" stroke-width="' + sw + '"/>';
        }
        if (kind === 2) {
          return '<path d="M' + (x + 6) + ' ' + y + ' H' + (x + w - 6) + ' L' + (x + w) + ' ' + (y + h - 12) + ' H' + (x + w * 0.3) + ' l-9 12 l-1 -12 H' + x + ' Z" fill="' + fill + '" stroke="' + st + '" stroke-width="' + sw + '"/>';
        }
        return '<path d="M' + (x + 12) + ' ' + y + ' H' + (x + w - 12) + ' q12 0 12 12 V' + (y + h - 24) + ' q0 12 -12 12 H' + (x + 26) + ' l-10 11 l-1 -11 H' + (x + 12) + ' q-12 0 -12 -12 V' + (y + 12) + ' q0 -12 12 -12 Z" fill="' + fill + '" stroke="' + st + '" stroke-width="' + sw + '"/>';
      }

      function tool(kind, cx, base, h, on) {
        const ink = on ? '#0F766E' : '#7A5A2A';
        const w = Math.min(52, h * 1.15);
        if (kind === 0) {
          const tw = w * 1.1, th = h * 0.72;
          return '<path d="M' + (cx - tw / 2) + ' ' + (base - th) + ' L' + (cx + tw / 2) + ' ' + (base - th) + ' L' + (cx + tw / 2 - 7) + ' ' + base + ' L' + (cx - tw / 2 + 7) + ' ' + base + ' Z" fill="' + (on ? '#E7F5F2' : '#F3EADB') + '" stroke="' + ink + '" stroke-width="1.8"/>';
        }
        if (kind === 1) {
          return '<rect x="' + (cx - w * 0.3) + '" y="' + (base - h * 0.62) + '" width="' + (w * 0.6) + '" height="' + (h * 0.62) + '" rx="6" fill="' + (on ? '#E7F5F2' : '#F3EADB') + '" stroke="' + ink + '" stroke-width="1.8"/>' +
            [0, 1, 2].map((i) => '<rect x="' + (cx - w * 0.3 + i * w * 0.21) + '" y="' + (base - h * 0.92) + '" width="' + (w * 0.16) + '" height="' + (h * 0.34) + '" rx="4" fill="' + (on ? '#E7F5F2' : '#F3EADB') + '" stroke="' + ink + '" stroke-width="1.6"/>').join('');
        }
        if (kind === 2) {
          return '<path d="M' + (cx - w / 2) + ' ' + (base - h * 0.5) + ' a' + (w / 2) + ' ' + (h * 0.5) + ' 0 0 0 ' + w + ' 0 Z" fill="' + (on ? '#E7F5F2' : '#F3EADB') + '" stroke="' + ink + '" stroke-width="1.8"/><ellipse cx="' + cx + '" cy="' + (base - h * 0.5) + '" rx="' + (w / 2) + '" ry="' + (h * 0.12) + '" fill="' + (on ? '#BFE6F5' : '#FBF7F1') + '" stroke="' + ink + '" stroke-width="1.6"/>';
        }
        return '<path d="M' + (cx - w * 0.3) + ' ' + (base - h * 0.9) + ' V' + (base - h * 0.2) + ' a' + (w * 0.3) + ' ' + (h * 0.2) + ' 0 0 0 ' + (w * 0.6) + ' 0 V' + (base - h * 0.9) + '" fill="none" stroke="' + ink + '" stroke-width="3"/>';
      }

      function bench(bx, by, bw, bh) {
        let s = '<rect x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bh + '" rx="10" fill="#FFF7EE" stroke="#F0DCC4"/>';
        const cxB = bx + bw / 2;
        if (m.bench === 'tyre') {
          // The tub fills the bench and the tube inside it is sized from the bench, so the drawing answers the room it
          // is given instead of sitting small in a big panel. Every part is a fraction of the panel, so it cannot distort.
          const tubH = bh * 0.80, tubY = by + bh * 0.09, tw = bw * 0.80, taper = tw * 0.05;
          const surfY = tubY + tubH * 0.22;
          const wS = tw / 2 - taper * (surfY - tubY) / tubH;
          s += '<path d="M' + (cxB - wS).toFixed(1) + ' ' + surfY.toFixed(1) + ' H' + (cxB + wS).toFixed(1) + ' L' + (cxB + tw / 2 - taper).toFixed(1) + ' ' + (tubY + tubH).toFixed(1) + ' H' + (cxB - tw / 2 + taper).toFixed(1) + ' Z" fill="#BFE6F5"/>';
          const tw2 = bw * 0.46, th2 = bh * 0.22;
          const ty = settled() ? tubY + tubH * 0.08 : tubY - th2 * 0.55;
          s += '<ellipse cx="' + cxB.toFixed(1) + '" cy="' + (ty + th2 / 2).toFixed(1) + '" rx="' + (tw2 / 2).toFixed(1) + '" ry="' + (th2 / 2).toFixed(1) + '" fill="#3B3325" stroke="#1C1B1A" stroke-width="1.6"/>';
          s += '<ellipse cx="' + cxB.toFixed(1) + '" cy="' + (ty + th2 / 2).toFixed(1) + '" rx="' + (tw2 / 2 - bh * 0.018).toFixed(1) + '" ry="' + (th2 / 2 - bh * 0.012).toFixed(1) + '" fill="#6B6252"/>';
          const hx = cxB - tw2 / 2 + tw2 * m.hole;
          const hy = ty + th2 / 2 - (th2 / 2 - bh * 0.012) * Math.sin(Math.PI * m.hole);
          s += '<circle cx="' + hx.toFixed(1) + '" cy="' + hy.toFixed(1) + '" r="' + (bh * 0.008 + 2).toFixed(1) + '" fill="#1C1B1A"/>';
          if (settled()) {
            for (let i = 0; i < 5; i++) s += '<circle cx="' + (hx + (i % 2 ? 1 : -1) * bh * 0.007 * (1 + i * 0.35)).toFixed(1) + '" cy="' + (hy - bh * 0.012 - i * bh * 0.013).toFixed(1) + '" r="' + Math.max(1.2, bh * 0.009 - i * bh * 0.0012).toFixed(1) + '" fill="#FFFFFF" stroke="#7FC4DE"/>';
            s += '<text x="' + hx.toFixed(1) + '" y="' + (hy - bh * 0.1).toFixed(1) + '" font-size="' + Math.max(8, Math.min(12, bh * 0.028)).toFixed(1) + '" font-weight="800" text-anchor="middle" fill="#0F766E">' + esc(t({ en: 'bubbles here', hi: 'यहाँ बुलबुले' })) + '</text>';
          }
        } else if (m.bench === 'bulb') {
          const cyb = by + bh * 0.42;
          s += '<rect x="' + (bx + 16) + '" y="' + (by + bh - 30) + '" width="52" height="22" rx="4" fill="#3B3325"/><text x="' + (bx + 42) + '" y="' + (by + bh - 15) + '" font-size="9" font-weight="800" text-anchor="middle" fill="#F5B90A">+ -</text>';
          s += '<path d="M' + (bx + 68) + ' ' + (by + bh - 19) + ' H' + (cxB + 26) + ' V' + (cyb + 16) + '" fill="none" stroke="#7A5A2A" stroke-width="2"/>';
          s += '<path d="M' + (bx + 16) + ' ' + (by + bh - 19) + ' H' + (cxB - 26) + ' V' + (cyb + 16) + '" fill="none" stroke="#7A5A2A" stroke-width="2"/>';
          if (settled()) s += '<circle cx="' + cxB + '" cy="' + cyb + '" r="30" fill="#FFF3B0" opacity="0.8"/>';
          s += '<circle cx="' + cxB + '" cy="' + cyb + '" r="16" fill="' + (settled() ? '#FFE066' : '#E8E2D2') + '" stroke="#8A7F63" stroke-width="2"/>';
          s += '<path d="M' + (cxB - 7) + ' ' + (cyb - 2) + ' q7 -8 14 0" fill="none" stroke="' + (settled() ? '#FF7A1A' : '#8A7F63') + '" stroke-width="2"/>';
          s += '<text x="' + cxB + '" y="' + (by + 12) + '" font-size="9" font-weight="800" text-anchor="middle" fill="#0F766E">' + esc(t(settled() ? { en: 'the bulb lights', hi: 'बल्ब जलता है' } : { en: 'not tested yet', hi: 'अभी जाँचा नहीं' })) + '</text>';
        } else {
          const gh = bh * 0.80, gw = gh * 0.52, gx = cxB - gw / 2, gy = by + bh * 0.06;
          s += '<path d="M' + gx.toFixed(1) + ' ' + gy.toFixed(1) + ' h' + gw.toFixed(1) + ' l' + (-gw * 0.12).toFixed(1) + ' ' + gh.toFixed(1) + ' h' + (-gw * 0.76).toFixed(1) + ' Z" fill="#EAF6FB" stroke="#9CC7D8" stroke-width="1.6"/>';
          const level = gy + gh * (settled() ? 0.52 : 0.74);
          s += '<path d="M' + (gx + gw * 0.06).toFixed(1) + ' ' + level.toFixed(1) + ' h' + (gw * 0.88).toFixed(1) + ' l' + (-gw * 0.1).toFixed(1) + ' ' + (gy + gh - level - 1).toFixed(1) + ' h' + (-gw * 0.68).toFixed(1) + ' Z" fill="#8ECBE8"/>';
          [[0.36, 0.22], [0.64, 0.17]].forEach((q) => {
            const sc = settled() ? 0.55 : 1, sz = gw * 0.3 * sc;
            s += '<rect x="' + (gx + gw * q[0] - sz / 2).toFixed(1) + '" y="' + (level - gw * q[1] - sz / 2).toFixed(1) + '" width="' + sz.toFixed(1) + '" height="' + sz.toFixed(1) + '" rx="' + (sz * 0.18).toFixed(1) + '" fill="#FFFFFF" stroke="#7FC4DE"/>';
          });
          s += '<text x="' + cxB.toFixed(1) + '" y="' + (by + bh - 6).toFixed(1) + '" font-size="' + Math.max(8, Math.min(12, bh * 0.026)).toFixed(1) + '" font-weight="700" text-anchor="middle" fill="#33514D">' + esc(t(settled() ? { en: 'the ice shrank, the water rose', hi: 'बर्फ़ छोटी हुई, पानी बढ़ा' } : { en: 'two ice cubes in a glass', hi: 'गिलास में बर्फ़ के दो टुकड़े' })) + '</text>';
        }
        return s;
      }

      function draw() {
        if (dead) return;
        // The design window is pinned to the box the player gives a lab at phone size, 370x421, and the svg
        // scales it uniformly. Nothing in this drawing reads the stage, so no stage can change its proportions.
        const W = 370, H = 421;
        svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
        // A control's height comes from its own width, so a guess bubble or a test tool keeps the shape it was drawn
        // with whatever the stage does. Only the columns change with the room, never the shape of one control.
        const headH = 34, resH = 40;
        const gw = (W - 24) / Math.max(1, m.guesses.length), tw = (W - 24) / Math.max(1, m.tests.length);
        const gH = Math.min(132, Math.max(42, gw * 0.26));
        const tH = Math.min(150, Math.max(54, tw * 0.30));
        const tTop = H - resH - tH - 4;
        const gTop = tTop - gH - 2;
        const benchTop = headH, benchH = Math.max(70, gTop - 6 - benchTop);
        let b = '<rect width="' + W + '" height="' + H + '" fill="#FFFDFA"/>';
        lines(t(m.problem), 40).slice(0, 2).forEach((ln, i) => {
          b += '<text x="' + (W / 2) + '" y="' + (17 + i * 14) + '" font-size="11.5" font-weight="800" text-anchor="middle" fill="#7A3E00">' + esc(ln) + '</text>';
        });
        b += bench(10, benchTop, W - 20, benchH);

        m.guesses.forEach((g, i) => {
          const bw = (W - 24) / m.guesses.length - 6;
          const x = 12 + i * (bw + 6);
          const on = guess === g.id;
          b += '<g class="pt-hit" data-key="guess:' + esc(g.id) + '" role="button" tabindex="0" aria-label="' + esc(t(g.label)) + '">';
          b += bubble(x, gTop, bw, gH - 4, i, on);
          const ls = lines(t(g.label), Math.round(bw / 5.6)).slice(0, 3);
          ls.forEach((ln, k) => {
            b += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (gTop + (gH - 4) / 2 + 3 + (k - (ls.length - 1) / 2) * 10).toFixed(1) + '" font-size="9" font-weight="700" text-anchor="middle" fill="#5A3A16">' + esc(ln) + '</text>';
          });
          b += '</g>';
        });

        m.tests.forEach((s2, i) => {
          const tw = (W - 24) / m.tests.length - 6;
          const x = 12 + i * (tw + 6);
          const on = ranTest === s2.id;
          b += '<g class="pt-hit" data-key="test:' + esc(s2.id) + '" role="button" tabindex="0" aria-label="' + esc(t(s2.label)) + '">';
          const kind = s2.tool ? ['tub', 'hand', 'bowl', 'magnet'].indexOf(s2.tool) : i;
          b += tool(kind < 0 ? i : kind, x + tw / 2, tTop + tH * 0.42, tH * 0.42, on);
          const ls = lines(t(s2.label), Math.round(tw / 5.2)).slice(0, 2);
          ls.forEach((ln, k) => {
            b += '<text x="' + (x + tw / 2).toFixed(1) + '" y="' + (tTop + tH * 0.6 + k * 10).toFixed(1) + '" font-size="8.5" font-weight="700" text-anchor="middle" fill="' + (on ? '#0F5F45' : '#4A3A1C') + '">' + esc(ln) + '</text>';
          });
          if (on) b += '<rect x="' + (x + 2) + '" y="' + (tTop - 4) + '" width="' + (tw - 4) + '" height="' + (tH - 2) + '" rx="10" fill="none" stroke="#0F766E" stroke-width="2" stroke-dasharray="5 4"/>';
          b += '</g>';
        });

        const ry = H - resH;
        b += '<rect x="8" y="' + ry + '" width="' + (W - 16) + '" height="' + (resH - 6) + '" rx="9" fill="' + (settled() ? '#EAF7F1' : '#FBF7F1') + '" stroke="' + (settled() ? '#9AD3BB' : '#E3DAC8') + '"/>';
        const msg = !ranTest ? { en: 'Pick a guess, then a test', hi: 'पहले अनुमान चुनो, फिर जाँच' } : settled() ? m.result : { en: 'Nothing shows. That test does not settle it.', hi: 'कुछ नहीं दिखा। वह जाँच इसे तय नहीं करती।' };
        lines(t(msg), 48).slice(0, 2).forEach((ln, i) => {
          b += '<text x="' + (W / 2) + '" y="' + (ry + 16 + i * 12) + '" font-size="9.5" font-weight="700" text-anchor="middle" fill="' + (settled() ? '#0F5F45' : '#5A5348') + '">' + esc(ln) + '</text>';
        });
        svg.innerHTML = b;
      }

      function act(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const key = g.getAttribute('data-key');
        if (!api.allowed(key)) return api.nudge(key);
        if (key.startsWith('guess:')) {
          guess = key.slice(6);
          api.record(t({ en: 'Guess: ', hi: 'अनुमान: ' }) + t(m.guesses.find((x) => x.id === guess).label));
          api.emit('picked:guess:' + guess);
        } else {
          ranTest = key.slice(5);
          api.record(t({ en: 'Test: ', hi: 'जाँच: ' }) + t(m.tests.find((x) => x.id === ranTest).label));
          api.emit('ran:' + ranTest);
          if (settled()) api.emit('settled');
        }
        draw();
      }

      svg.addEventListener('click', act);
      svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(e); } });
      const ro = new ResizeObserver(() => draw());
      ro.observe(wrap);
      draw();
      return { destroy() { dead = true; ro.disconnect(); svg.removeEventListener('click', act); }, state() { return { guess: guess, ranTest: ranTest }; } };
    },
  });
})();
