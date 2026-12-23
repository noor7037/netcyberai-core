// Template: Part map. A real plant stands on the left with its parts drawn where they belong, and a column of
// labelled chips on the right, each tied to its part by a leader line. The strip asks what one part gives us; the
// child taps the chip for the part that answers it, and that chip fills in and writes its line on the plate. So the
// answer is always a place on the plant, and the chips cannot drift from the drawing because both come from config.
// Config: { art: 'tree'|'plant', subject: {en,hi}, parts: [{ id, label:{en,hi}, slot }] (3-8),
//           rounds: [{ id, ask:{en,hi}, part: <part id>, why:{en,hi} }] (2-5) }
(function () {
  const { esc } = window.NCA_LIB;
  const T = (en, hi) => ({ en, hi });
  const isText = (x) => x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && x.en.trim() && x.hi.trim();
  const ID_RE = /^[A-Za-z0-9_-]{1,32}$/;
  const ARTS = ['tree', 'plant'];
  // Where each named part of the drawing sits, so a leader line can point at it.
  const SLOTS = {
    tree: { root: [86, 214], trunk: [86, 182], bark: [86, 148], branch: [52, 104], twig: [140, 86],
            leaf: [118, 84], flower: [148, 76], fruit: [56, 100] },
    plant: { root: [86, 212], stem: [86, 168], leaf: [112, 150], flower: [122, 118], fruit: [100, 108], seed: [146, 196] },
  };

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['art', 'subject', 'parts', 'rounds'].includes(k)) e.push('unknown key: ' + k + ' (use art, subject, parts, rounds)'); });
    if (!ARTS.includes(c.art)) e.push("art: 'tree' or 'plant'");
    if (!isText(c.subject)) e.push('subject: needs {en, hi}');
    const slots = SLOTS[c.art] || {};
    const parts = c.parts;
    if (!Array.isArray(parts) || parts.length < 3 || parts.length > 8) { e.push('parts: 3 to 8'); return { errors: e, m: null }; }
    const ids = new Set(), usedSlots = new Set();
    parts.forEach((p, i) => {
      const w = 'parts[' + i + ']';
      if (!p || typeof p !== 'object') { e.push(w + ': an object'); return; }
      Object.keys(p).forEach((k) => { if (!['id', 'label', 'slot'].includes(k)) e.push(w + ': unknown key ' + k); });
      if (typeof p.id !== 'string' || !ID_RE.test(p.id)) e.push(w + ': id must be letters, digits, - or _');
      else if (ids.has(p.id)) e.push(w + ': duplicate id ' + p.id);
      else ids.add(p.id);
      if (!isText(p.label)) e.push(w + '.label: needs {en, hi}');
      if (!slots[p.slot]) e.push(w + '.slot: ' + p.slot + ' is not a part of the ' + c.art + ' drawing (' + Object.keys(slots).join(', ') + ')');
      else if (usedSlots.has(p.slot)) e.push(w + '.slot: ' + p.slot + ' is used twice');
      else usedSlots.add(p.slot);
    });
    const rs = c.rounds;
    if (!Array.isArray(rs) || rs.length < 2 || rs.length > 5) { e.push('rounds: 2 to 5'); return { errors: e, m: null }; }
    const rids = new Set();
    rs.forEach((r, i) => {
      const w = 'rounds[' + i + ']';
      if (!r || typeof r !== 'object') { e.push(w + ': an object'); return; }
      Object.keys(r).forEach((k) => { if (!['id', 'ask', 'part', 'why'].includes(k)) e.push(w + ': unknown key ' + k); });
      if (typeof r.id !== 'string' || !ID_RE.test(r.id)) e.push(w + ': id must be letters, digits, - or _');
      else if (rids.has(r.id)) e.push(w + ': duplicate id ' + r.id);
      else rids.add(r.id);
      if (!isText(r.ask)) e.push(w + '.ask: needs {en, hi}');
      if (!isText(r.why)) e.push(w + '.why: needs {en, hi}');
      if (!ids.has(r.part)) e.push(w + '.part: ' + r.part + ' is not one of the parts');
    });
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { art: c.art, subject: c.subject, parts: parts, rounds: rs, slots: slots } };
  }

  function wrap(text, max) {
    const out = [];
    String(text).split(/\s+/).filter(Boolean).forEach((w) => {
      if (!out.length) { out.push(w); return; }
      const last = out[out.length - 1];
      if ((last + ' ' + w).length <= max) out[out.length - 1] = last + ' ' + w;
      else out.push(w);
    });
    return out;
  }

  // A shuffle that never leaves the set as one cyclic shift, and never leaves an item in its own place.
  function scramble(n, seed) {
    let s = seed || 1;
    const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
    for (let tries = 0; tries < 60; tries++) {
      const a = [...Array(n).keys()];
      for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
      let shift = null, ok = true;
      for (let i = 0; i < n; i++) {
        if (a[i] === i) { ok = false; break; }
        const d = (a[i] - i + n) % n;
        if (shift === null) shift = d; else if (d !== shift) { ok = false; break; }
      }
      if (ok) return a;
    }
    return [...Array(n).keys()].reverse();
  }

  const CSS = `
.pm-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; }
.pm-stage { width: 100%; flex: 1 1 0; height: 0; min-height: 0; display: block; }
.pm-tap { cursor: pointer; }
.pm-bad { animation: pm-bad .4s ease-in-out 1; transform-box: fill-box; transform-origin: center; }
@keyframes pm-bad { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-5px); } 60% { transform: translateX(5px); } }
@media (prefers-reduced-motion: reduce) { .pm-bad { animation: none; } }
`;

  function artTree(on) {
    let o = '';
    o += `<line x1="4" y1="200" x2="170" y2="200" stroke="#8A6A38" stroke-width="2"/>`;
    o += `<rect x="4" y="200" width="166" height="26" fill="#EADFCB"/>`;
    // roots
    o += `<path d="M86 200 L74 224 M86 200 L98 226 M86 200 L86 216" stroke="${on.root ? '#166534' : '#8A6A38'}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    // trunk
    o += `<rect x="78" y="108" width="17" height="94" rx="3" fill="${on.trunk ? '#B45309' : '#9A7346'}"/>`;
    // bark strip
    o += `<rect x="80" y="140" width="13" height="22" rx="2" fill="${on.bark ? '#78350F' : '#C4A47C'}"/>`;
    // branches
    o += `<path d="M86 126 L56 104 M86 118 L118 92" stroke="${on.branch ? '#B45309' : '#9A7346'}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    // twig
    o += `<path d="M118 92 L138 84" stroke="${on.twig ? '#166534' : '#9A7346'}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    // leaf cluster
    o += `<ellipse cx="112" cy="80" rx="15" ry="9" fill="${on.leaf ? '#16A34A' : '#4B7F52'}" transform="rotate(-18 112 80)"/>`;
    o += `<ellipse cx="126" cy="88" rx="13" ry="8" fill="${on.leaf ? '#22C55E' : '#4B7F52'}" transform="rotate(12 126 88)"/>`;
    // flowers
    o += `<circle cx="146" cy="74" r="4.5" fill="${on.flower ? '#F5F3FF' : '#C9C2D8'}" stroke="#7C3AED" stroke-width="1"/>`;
    o += `<circle cx="154" cy="82" r="3.5" fill="${on.flower ? '#F5F3FF' : '#C9C2D8'}" stroke="#7C3AED" stroke-width="1"/>`;
    // fruit
    o += `<circle cx="54" cy="98" r="6" fill="${on.fruit ? '#F59E0B' : '#C9BFA8'}"/>`;
    o += `<circle cx="64" cy="106" r="5" fill="${on.fruit ? '#F59E0B' : '#C9BFA8'}"/>`;
    return o;
  }

  function artPlant(on) {
    let o = '';
    o += `<line x1="4" y1="196" x2="170" y2="196" stroke="#8A6A38" stroke-width="2"/>`;
    o += `<rect x="4" y="196" width="166" height="30" fill="#EADFCB"/>`;
    o += `<path d="M86 196 L72 220 M86 196 L100 222 M86 196 L86 212" stroke="${on.root ? '#166534' : '#8A6A38'}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    o += `<line x1="86" y1="196" x2="86" y2="120" stroke="${on.stem ? '#15803D' : '#7A8B6A'}" stroke-width="6" stroke-linecap="round"/>`;
    o += `<ellipse cx="112" cy="152" rx="17" ry="8" fill="${on.leaf ? '#16A34A' : '#4B7F52'}" transform="rotate(-20 112 152)"/>`;
    o += `<ellipse cx="62" cy="140" rx="15" ry="7" fill="${on.leaf ? '#22C55E' : '#4B7F52'}" transform="rotate(18 62 140)"/>`;
    o += `<circle cx="122" cy="116" r="7" fill="${on.flower ? '#FDE68A' : '#C9C2D8'}" stroke="#B45309" stroke-width="1"/>`;
    o += `<circle cx="100" cy="106" r="8" fill="${on.fruit ? '#DC2626' : '#C9BFA8'}"/>`;
    o += `<circle cx="146" cy="192" r="3.5" fill="${on.seed ? '#78350F' : '#C9BFA8'}"/>`;
    o += `<circle cx="154" cy="188" r="3" fill="${on.seed ? '#78350F' : '#C9BFA8'}"/>`;
    return o;
  }

  NCA_T.register({
    id: 'partmap',
    meta: {
      colour: '#15803D',
      tier: 'medium',
      name: { en: 'Part map', hi: 'भाग का नक्शा' },
      about: { en: 'A plant is drawn with its parts where they really grow. Read what the strip asks, then tap the part that answers it: the chip fills in and says what that part gives us.', hi: 'पौधा अपने भागों के साथ बनाया है, हर भाग वहीं जहाँ वह सचमुच होता है। पट्टी पर लिखा सवाल पढ़ो, और जो भाग उसका जवाब देता है उसे छुओ: वह चिट भर जाती है और बताती है कि वह भाग हमें क्या देता है।' },
      subjects: 'science, english (parts of a plant and what each part gives)',
      config: "{ art:'tree'|'plant', subject, parts:[{id,label,slot}], rounds:[{id,ask,part,why}] }",
      targets: ['part:<id>'],
      events: ['found:<roundId>', 'wrong', 'all-found'],
      notes: 'Every chip is tied to a slot on the drawing by a leader line, and a found chip fills in, so the picture and the answer cannot drift apart.',
    },
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys(c) {
      const parts = ((c && Array.isArray(c.parts)) ? c.parts : []).filter((p) => p && typeof p.id === 'string').map((p) => p.id);
      const rounds = ((c && Array.isArray(c.rounds)) ? c.rounds : []).filter((r) => r && typeof r.id === 'string').map((r) => r.id);
      return { targets: parts.map((id) => 'part:' + id), events: rounds.map((id) => 'found:' + id).concat(['wrong', 'all-found']) };
    },
    demo: {
      art: 'tree',
      subject: T('the neem tree', 'नीम का पेड़'),
      parts: [
        { id: 'twig', label: T('twigs', 'टहनियाँ'), slot: 'twig' },
        { id: 'leaf', label: T('leaves', 'पत्तियाँ'), slot: 'leaf' },
        { id: 'flower', label: T('flowers', 'फूल'), slot: 'flower' },
        { id: 'fruit', label: T('fruit and seed', 'फल और बीज'), slot: 'fruit' },
        { id: 'bark', label: T('bark', 'छाल'), slot: 'bark' },
        { id: 'root', label: T('roots', 'जड़ें'), slot: 'root' },
      ],
      rounds: [
        { id: 'r1', ask: T('Which part is used to clean teeth?', 'दाँत साफ़ करने में कौन-सा भाग काम आता है?'), part: 'twig', why: T('People have used neem twigs as brushes for their teeth.', 'लोग नीम की टहनियों को दाँत का ब्रश बनाकर इस्तेमाल करते आए हैं।') },
        { id: 'r2', ask: T('Which part is put on the bed in measles?', 'खसरे में कौन-सा भाग बिस्तर पर बिछाया जाता है?'), part: 'leaf', why: T('Neem leaves destroy germs and soothe the itching of measles.', 'नीम की पत्तियाँ कीटाणु नष्ट करती हैं और खसरे की खुजली शांत करती हैं।') },
        { id: 'r3', ask: T('Which part gave Amber\u2019s grandmother the cough medicine?', 'अंबर की दादी ने खाँसी की दवा किस भाग से बनाई?'), part: 'bark', why: T('Her medicine for a cough was made from neem bark.', 'खाँसी की दवा नीम की छाल से बनी थी।') },
      ],
    },
    mount(root, config, api) {
      const t = (x) => api.t(x);
      const LANG = api.lang ? api.lang() : 'en';
      const DEV_D = '०१२३४५६७८९';
      const dnum = (n, lg) => String(n).split('').map((d) => (lg === 'hi' ? DEV_D[+d] : d)).join('');
      const m = analyse(config).m;
      const order = m.rounds;   // config order, so a do step can name the round it drives
      let ri = 0;
      const found = {};      // part id -> true
      let bad = '';
      let plate = null;      // the why line of the last right tap
      let dead = false;
      let timer = 0;

      root.innerHTML = '<div class="pm-wrap"><svg class="pm-stage" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg></div>';
      const wrapEl = root.querySelector('.pm-wrap');
      const svg = root.querySelector('svg');
      const on = {};
      m.parts.forEach((p) => { on[p.slot] = true; });

      function draw() {
        if (dead) return;
        const W = 370, H = 251;   // the phone embed stage at the floor: build to 370x251 and a larger box still works
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        const stripH = 40, plateH = 34;
        const artBot = H - plateH - 8;
        const r = order[ri];

        let body = '';
        // the strip: what the strip asks, and how far in we are
        body += `<rect x="6" y="4" width="${W - 12}" height="${stripH - 8}" rx="8" fill="#DCFCE7" stroke="#15803D" stroke-width="1.2"/>`;
        body += `<text x="14" y="19" font-size="15" font-weight="800" fill="#166534">${esc(t(T('THE QUESTION', 'सवाल')))} · ${dnum(ri + 1, LANG)}/${dnum(order.length, LANG)}</text>`;
        wrap(t(r.ask), 44).slice(0, 1).forEach((ln, i) => {
          body += `<text x="14" y="${34 + i * 15}" font-size="15" font-weight="700" fill="#14532D">${esc(ln)}</text>`;
        });

        // the plant, drawn to fit the room between the strip and the plate
        const g = `<g transform="translate(2 ${stripH + 2}) scale(${Math.min(1, (artBot - stripH - 4) / 230).toFixed(3)})">` +
          (m.art === 'tree' ? artTree(on) : artPlant(on)) + '</g>';
        body += g;

        // the chips, one per part, each tied to its slot by a leader line
        const n = m.parts.length;
        const chipTop = stripH + 6, chipBot = artBot - 4;
        const rowH = (chipBot - chipTop) / n;
        m.parts.forEach((p, i) => {
          const y = chipTop + i * rowH;
          const ch = Math.min(36, rowH - 6);
          const a = m.slots[p.slot];
          const sy = stripH + 2 + a[1] * Math.min(1, (artBot - stripH - 4) / 230);
          const sx = 2 + a[0] * Math.min(1, (artBot - stripH - 4) / 230);
          const cx = 186, cw = W - cx - 8;
          const got = !!found[p.id];
          body += `<line x1="${(sx + 2).toFixed(1)}" y1="${sy.toFixed(1)}" x2="${cx}" y2="${(y + ch / 2).toFixed(1)}" stroke="${got ? '#15803D' : '#B8C4B8'}" stroke-width="1.2" stroke-dasharray="${got ? '' : '3 3'}"/>`;
          body += `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="3" fill="${got ? '#15803D' : '#94A3B8'}"/>`;
          const cls = 'pm-tap' + (bad === p.id ? ' pm-bad' : '');
          body += `<g class="${cls}" data-key="part:${p.id}" role="button" tabindex="0" aria-label="${esc(t(p.label))}">`;
          body += `<rect x="${cx}" y="${y}" width="${cw}" height="${ch}" rx="6" fill="${got ? '#BBF7D0' : '#FFFDF7'}" stroke="${got ? '#15803D' : '#C9BFA8'}" stroke-width="1.4"/>`;
          body += `<text x="${cx + 8}" y="${y + ch / 2 + 4.5}" font-size="15" font-weight="800" fill="${got ? '#14532D' : '#1C1B1A'}">${esc(t(p.label))}</text>`;
          if (got) body += `<text x="${cx + cw - 8}" y="${y + ch / 2 + 5}" font-size="13" font-weight="800" text-anchor="end" fill="#15803D">✓</text>`;
          body += '</g>';
        });

        // the plate: what the part just found gives us
        body += `<rect x="6" y="${H - plateH}" width="${W - 12}" height="${plateH - 4}" rx="8" fill="#FFFBEB" stroke="#D9A63B" stroke-width="1.2"/>`;
        if (plate) {
          wrap(plate, 52).slice(0, 3).forEach((ln, i) => {
            body += `<text x="${W / 2}" y="${H - plateH + 15 + i * 13}" font-size="15" font-weight="700" text-anchor="middle" fill="#7A4A0B">${esc(ln)}</text>`;
          });
        } else {
          body += `<text x="${W / 2}" y="${H - plateH + 24}" font-size="15" font-weight="700" text-anchor="middle" fill="#7A4A0B">${esc(t(T('tap the part that answers the question', 'जो भाग सवाल का जवाब देता है उसे छुओ')))}</text>`;
        }
        svg.innerHTML = body;
      }

      function tap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const key = g.getAttribute('data-key');
        if (!api.allowed(key)) { api.nudge(key); return; }
        const id = key.slice('part:'.length);
        const r = order[ri];
        if (!r) return;
        if (id === r.part) {
          found[id] = true;
          bad = '';
          plate = t((m.parts.find((p) => p.id === id) || {}).label) + ': ' + t(r.why);
          api.record(T('Found: ', 'मिला: ') + t((m.parts.find((p) => p.id === id) || {}).label));
          api.emit('found:' + r.id);
          if (ri < order.length - 1) ri++;
          else { draw(); api.emit('all-found'); api.celebrate(); return; }
          draw();
        } else {
          bad = id;
          api.emit('wrong');
          api.nudge(key);
          draw();
          clearTimeout(timer);
          timer = setTimeout(() => { if (!dead) { bad = ''; draw(); } }, 500);
        }
      }
      svg.addEventListener('click', tap);
      svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } });
      draw();
      return {
        destroy() { dead = true; clearTimeout(timer); svg.removeEventListener('click', tap); },
        state() { return { round: ri, found: Object.keys(found) }; },
      };
    },
  });
})();
