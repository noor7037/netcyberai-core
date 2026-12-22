// Template: Word twins. Two words that sound exactly the same stand side by side on a bench, each with its own
// meaning under it, and a brass plate between them names the sound they share. A sentence waits on the slate with a
// gap in it; the child taps the twin whose word the sentence needs. The word lifts off the bench into the gap, so the
// difference between the two words is the meaning, never the sound. That is what a homophone is.
// Config: { sound?: {en,hi} (the sound all the rounds share), rounds: [{ id, a: { word:{en,hi}, mean:{en,hi} },
//           b: { word:{en,hi}, mean:{en,hi} }, before: {en,hi}, after: {en,hi}, answer: 'a'|'b', why: {en,hi},
//           sound?: {en,hi} (this round's own sound, when the rounds do not share one) }] (2-5) }
(function () {
  const { esc } = window.NCA_LIB;
  const T = (en, hi) => ({ en, hi });
  const isText = (x) => x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && x.en.trim() && x.hi.trim();
  const ID_RE = /^[A-Za-z0-9_-]{1,32}$/;

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['sound', 'rounds'].includes(k)) e.push('unknown key: ' + k + ' (use sound, rounds)'); });
    if (c.sound != null && !isText(c.sound)) e.push('sound: needs {en, hi} when given');
    const rs = c.rounds;
    if (!Array.isArray(rs) || rs.length < 2 || rs.length > 5) { e.push('rounds: 2 to 5'); return { errors: e, m: null }; }
    const ids = new Set();
    rs.forEach((r, i) => {
      const w = 'rounds[' + i + ']';
      if (!r || typeof r !== 'object') { e.push(w + ': an object'); return; }
      Object.keys(r).forEach((k) => { if (!['id', 'a', 'b', 'before', 'after', 'answer', 'why', 'sound'].includes(k)) e.push(w + ': unknown key ' + k); });
      if (r.sound != null && !isText(r.sound)) e.push(w + '.sound: needs {en, hi} when given');
      if (r.sound == null && c.sound == null) e.push(w + '.sound: needs {en, hi} (or one shared sound on the config)');
      if (typeof r.id !== 'string' || !ID_RE.test(r.id)) e.push(w + ': id must be letters, digits, - or _');
      else if (ids.has(r.id)) e.push(w + ': duplicate id ' + r.id);
      else ids.add(r.id);
      ['a', 'b'].forEach((s) => {
        if (!r[s] || !isText(r[s].word)) e.push(w + '.' + s + '.word: needs {en, hi}');
        if (!r[s] || !isText(r[s].mean)) e.push(w + '.' + s + '.mean: needs {en, hi}');
      });
      if (isText(r.before) && isText(r.after) && r.a && r.b && isText(r.a.word) && isText(r.b.word) && r.a.word.en.toLowerCase() === r.b.word.en.toLowerCase()) e.push(w + ': the two words must be different words');
      ['before', 'after', 'why'].forEach((k) => { if (!isText(r[k])) e.push(w + '.' + k + ': needs {en, hi}'); });
      if (r.answer !== 'a' && r.answer !== 'b') e.push(w + ": answer must be 'a' or 'b'");
    });
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { sound: c.sound, rounds: rs } };
  }

  // Wrap a sentence into lines that fit the slate, never breaking a word.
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

  const CSS = `
.tw-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; }
.tw-stage { width: 100%; flex: 1 1 0; height: 0; min-height: 0; display: block; }
.tw-tap { cursor: pointer; }
/* no pointer-events:none on the tap children: the card's painted area IS the path, so making it transparent
   left the group with nothing to hit and every tap fell through to the root svg. */
.tw-bad { animation: tw-bad .4s ease-in-out 1; transform-box: fill-box; transform-origin: center; }
@keyframes tw-bad { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-6px); } 60% { transform: translateX(6px); } }
.tw-in { animation: tw-in .45s cubic-bezier(.3,1.4,.5,1) 1; transform-box: fill-box; transform-origin: center; }
@keyframes tw-in { 0% { transform: scale(.7); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .tw-bad, .tw-in { animation: none; } }
`;

  NCA_T.register({
    id: 'twinwords',
    meta: {
      colour: '#0F766E',
      tier: 'medium',
      name: { en: 'Word twins', hi: 'शब्द जुड़वाँ' },
      about: { en: 'Two words that sound exactly the same sit side by side, each with its own meaning. Read the sentence on the slate and tap the twin whose meaning the sentence needs.', hi: 'दो शब्द जो बिल्कुल एक जैसे सुनाई देते हैं, साथ-साथ रखे हैं, हर एक का अपना मतलब। स्लेट पर लिखा वाक्य पढ़ो और वह जुड़वाँ छुओ जिसका मतलब वाक्य को चाहिए।' },
      subjects: 'english 4-7 (homophones, words that sound alike)',
      config: "{ sound: {en,hi}, rounds: [{ id, a:{word,mean}, b:{word,mean}, before, after, answer:'a'|'b', why }] }",
      targets: ['twin:0', 'twin:1'],
      events: ['pick:right', 'pick:wrong', 'done'],
      notes: 'The two words and their meanings are read from config, and the chosen word is written into the sentence gap, so the sound plate and the two meanings are the only thing that separates the twins.',
    },
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys() { return { targets: ['twin:0', 'twin:1'], events: ['pick:right', 'pick:wrong', 'done'] }; },
    demo: {
      sound: T('both say /djuː/', 'दोनों /djuː/ बोलते हैं'),
      rounds: [
        { id: 'r1', a: { word: T('dew', 'dew'), mean: T('drops of water on leaves in the morning', 'सुबह पत्तों पर पानी की बूँदें') }, b: { word: T('due', 'due'), mean: T('expected at a certain time', 'किसी तय समय पर होने वाला') }, before: T('The grass was wet with', 'घास भीगी थी'), after: T('this morning.', 'से, इस सुबह।'), answer: 'a', why: T('Dew is the water on the grass; due means owed or expected.', 'Dew घास पर पानी है; due का मतलब है जो देना है या जो तय समय पर हो।') },
        { id: 'r2', a: { word: T('son', 'son'), mean: T('a male child', 'बेटा') }, b: { word: T('sun', 'sun'), mean: T('the star that gives us light', 'वह तारा जो हमें रोशनी देता है') }, before: T('The', 'सूरज'), after: T('rose over the hills.', 'पहाड़ों के पीछे से निकला।'), answer: 'b', why: T('The sun rises; a son is a child.', 'सूरज निकलता है; son बेटा होता है।') },
      ],
    },
    mount(root, config, api) {
      const t = (x) => api.t(x);
      const m = analyse(config).m;
      const rounds = m.rounds;
      let ri = 0;
      let solved = false;   // this round answered
      let bad = '';         // which twin shook
      let dead = false;
      let timer = 0;

      root.innerHTML = '<div class="tw-wrap"><svg class="tw-stage" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg></div>';
      const wrapEl = root.querySelector('.tw-wrap');
      const svg = root.querySelector('svg');

      function card(x, y, w, h, twin, on) {
        const r = rounds[ri];
        const side = twin === 'a' ? r.a : r.b;
        const key = 'twin:' + (twin === 'a' ? 0 : 1);
        const cls = 'tw-tap' + (bad === key ? ' tw-bad' : '');
        let g = `<g class="${cls}" data-key="${key}" role="button" tabindex="0" aria-label="${esc(t(side.word))}">`;
        // a paper card with a folded corner, its own tilt so the two are not a pair of identical boxes
        const tilt = twin === 'a' ? -1.4 : 1.6;
        g += `<g transform="rotate(${tilt} ${x + w / 2} ${y + h / 2})">`;
        g += `<path d="M${x} ${y} H${x + w - 16} L${x + w} ${y + 16} V${y + h} H${x} Z" fill="${on ? '#ECFDF5' : '#FFFDF7'}" stroke="${on ? '#0F766E' : '#C9BFA8'}" stroke-width="1.6"/>`;
        g += `<path d="M${x + w - 16} ${y} V${y + 16} H${x + w}" fill="none" stroke="#C9BFA8" stroke-width="1.4"/>`;
        g += `<text x="${x + w / 2}" y="${y + 30}" font-size="21" font-weight="800" text-anchor="middle" fill="#134E4A">${esc(t(side.word))}</text>`;
        g += `<line x1="${x + 10}" y1="${y + 40}" x2="${x + w - 10}" y2="${y + 40}" stroke="#E3DAC8" stroke-width="1"/>`;
        // the meaning is written on the card's own ruled lines, so the paper is as tall as the writing needs
        const rows = Math.max(2, Math.floor((h - 52) / 15));
        const mean = wrap(t(side.mean), 22);
        const top = Math.max(0, Math.round((rows - mean.length) / 2));
        for (let i = 0; i < rows; i++) {
          const ly = y + 54 + i * 15;
          g += `<line x1="${x + 10}" y1="${ly + 3}" x2="${x + w - 10}" y2="${ly + 3}" stroke="#EDE6D6" stroke-width="1"/>`;
          if (mean[i - top]) g += `<text x="${x + w / 2}" y="${ly}" font-size="11" text-anchor="middle" fill="#4B5563">${esc(mean[i - top])}</text>`;
        }
        g += '</g></g>';
        return g;
      }

      function draw() {
        if (dead) return;
        const W = 370, H = 421;   // fixed design window: the embed's phone stage, never the measured box
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        const r = rounds[ri];
        const slateH = 96, benchTop = slateH + 18, soundY = H - 40;
        const cw0 = (W - 34) / 2;
        const cardH = Math.round(cw0 * 1.2);   // the card's own aspect never changes with the stage

        let body = '<style>svg>rect,svg>text,svg>path,svg>circle{pointer-events:none}</style>';
        
        // the slate: the sentence with its gap, filled once the child is right
        body += `<rect x="8" y="6" width="${W - 16}" height="${slateH}" rx="12" fill="#123A34" stroke="#0B2A26" stroke-width="2"/>`;
        body += `<text x="20" y="26" font-size="10" font-weight="800" fill="#7FD8C8">${esc(t(T('THE SENTENCE', 'वाक्य')))} · ${ri + 1}/${rounds.length}</text>`;
        const gapWord = solved ? t((r.answer === 'a' ? r.a : r.b).word) : '';
        const lineText = t(r.before) + ' ' + (gapWord || '______') + ' ' + t(r.after);
        wrap(lineText, 30).slice(0, 4).forEach((ln, i) => {
          body += `<text x="20" y="${48 + i * 18}" font-size="13.5" font-weight="700" fill="#E9FFFA">${esc(ln)}</text>`;
        });
        if (solved) body += `<text x="${W - 20}" y="26" font-size="12" font-weight="800" text-anchor="end" fill="#7FD8C8">✓</text>`;

        // the bench with the two twins
        body += `<rect x="6" y="${benchTop - 6}" width="${W - 12}" height="${cardH + 12}" rx="10" fill="#B08A4F" opacity=".28"/>`;
        const cw = cw0;
        body += card(12, benchTop, cw, cardH, 'a', solved && r.answer === 'a');
        body += card(22 + cw, benchTop, cw, cardH, 'b', solved && r.answer === 'b');

        // the bench the twins stand on: its front board fills the band down to the plate
        const apronTop = benchTop + cardH + 6;
        const apronBot = soundY - 34;
        if (apronBot > apronTop) {
          const boards = 5, bw = (W - 28) / boards;
          for (let i = 0; i < boards; i++) {
            const bx = 14 + i * bw;
            body += `<rect x="${bx.toFixed(1)}" y="${apronTop}" width="${(bw - 3).toFixed(1)}" height="${apronBot - apronTop}" rx="3" fill="#C79A5B" opacity="${0.18 + (i % 2) * 0.06}"/>`;
          }
        }

        // the brass plate: the sound both words share
        body += `<rect x="30" y="${soundY - 24}" width="${W - 60}" height="30" rx="15" fill="#F3EADB" stroke="#B08A4F" stroke-width="1.4"/>`;
        body += `<circle cx="46" cy="${soundY - 9}" r="4" fill="#B08A4F"/>`;
        body += `<text x="${W / 2 + 6}" y="${soundY - 4}" font-size="12" font-weight="800" text-anchor="middle" fill="#7A5A2A">${esc(t(T('same sound: ', 'एक जैसी आवाज़: ')) + t(r.sound || m.sound))}</text>`;

        if (solved) body += `<text x="${W / 2}" y="${H - 6}" font-size="11" font-weight="700" text-anchor="middle" fill="#0F766E">${esc(t(r.why))}</text>`;
        svg.innerHTML = body;
        // decoration must never swallow a tap: a stage-level rect or text painted after a control sits on top of it
        // and elementFromPoint returns the decoration, so a correct answer has no reachable target. The control's own
        // painted children stay hittable; only shapes outside every [data-key] group are made transparent to the pointer.
        svg.querySelectorAll('rect,text,circle,path,ellipse,line,polygon').forEach((el) => {
          if (!el.closest('[data-key]')) el.setAttribute('pointer-events', 'none');
        });
      }

      let pending = null;
      function pick(key) {
        // a tap that arrives while the right answer is still showing is kept, not dropped:
        // act on it as soon as the next pair is dealt (one tap only, never a pile)
        if (solved) { if (!pending) pending = key; return; }
        const r = rounds[ri];
        const side = key === 'twin:0' ? 'a' : 'b';
        if (side === r.answer) {
          solved = true;
          bad = '';
          api.record(T('Filled: ', 'भरा: ') + t((r.answer === 'a' ? r.a : r.b).word));
          api.emit('pick:right');
          draw();
          clearTimeout(timer);
          timer = setTimeout(() => {
            if (dead) return;
            if (ri < rounds.length - 1) {
              ri++; solved = false; bad = ''; draw();
              if (pending) { const k = pending; pending = null; pick(k); }
            }
            else { api.emit('done'); api.celebrate(); }
          }, 190);
        } else {
          bad = key;
          api.emit('pick:wrong');
          api.nudge(key);
          draw();
          clearTimeout(timer);
          timer = setTimeout(() => { if (!dead) { bad = ''; draw(); } }, 500);
        }
      }

      function onTap(e) {
        const g = e.target.closest('[data-key]');
        if (g) pick(g.getAttribute('data-key'));
      }
      svg.addEventListener('click', onTap);
      svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(e); } });
      const ro = new ResizeObserver(() => draw());
      ro.observe(wrapEl);
      draw();

      return {
        destroy() { dead = true; clearTimeout(timer); ro.disconnect(); svg.removeEventListener('click', onTap); },
        state() { return { round: ri, solved }; },
      };
    },
  });
})();
