// Template: Sorting shelves. A wooden rack with two or three shelves, each carrying its own painted label, and a tray
// at the bottom that holds one slip at a time. The child reads the slip and taps the shelf it belongs on; a right slip
// slides onto that shelf and stacks there, a wrong one drops back and the shelf says what it is for. The shelves fill
// up in front of the child, so the picture is the sorted answer.
// Config: { ask: {en,hi}, shelves: [{ id, label: {en,hi}, note: {en,hi} }] (2-3),
//           cards: [{ id, word: {en,hi}, shelf: <shelf id>, note: {en,hi} }] (3-9) }
(function () {
  const { esc } = window.NCA_LIB;
  const T = (en, hi) => ({ en, hi });
  const isText = (x) => x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && x.en.trim() && x.hi.trim();
  const ID_RE = /^[A-Za-z0-9_-]{1,32}$/;

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['ask', 'shelves', 'cards'].includes(k)) e.push('unknown key: ' + k + ' (use ask, shelves, cards)'); });
    if (!isText(c.ask)) e.push('ask: needs {en, hi}');
    const sh = c.shelves;
    if (!Array.isArray(sh) || sh.length < 2 || sh.length > 3) { e.push('shelves: 2 or 3'); return { errors: e, m: null }; }
    const sids = new Set();
    sh.forEach((s, i) => {
      const w = 'shelves[' + i + ']';
      if (!s || typeof s !== 'object') { e.push(w + ': an object'); return; }
      Object.keys(s).forEach((k) => { if (!['id', 'label', 'note'].includes(k)) e.push(w + ': unknown key ' + k); });
      if (typeof s.id !== 'string' || !ID_RE.test(s.id)) e.push(w + ': id must be letters, digits, - or _');
      else if (sids.has(s.id)) e.push(w + ': duplicate id ' + s.id);
      else sids.add(s.id);
      if (!isText(s.label)) e.push(w + '.label: needs {en, hi}');
      if (s.note != null && !isText(s.note)) e.push(w + '.note: needs {en, hi} when given');
    });
    const cards = c.cards;
    if (!Array.isArray(cards) || cards.length < 3 || cards.length > 9) { e.push('cards: 3 to 9'); return { errors: e, m: null }; }
    const cids = new Set();
    const per = {};
    cards.forEach((cd, i) => {
      const w = 'cards[' + i + ']';
      if (!cd || typeof cd !== 'object') { e.push(w + ': an object'); return; }
      Object.keys(cd).forEach((k) => { if (!['id', 'word', 'shelf', 'note'].includes(k)) e.push(w + ': unknown key ' + k); });
      if (typeof cd.id !== 'string' || !ID_RE.test(cd.id)) e.push(w + ': id must be letters, digits, - or _');
      else if (cids.has(cd.id)) e.push(w + ': duplicate id ' + cd.id);
      else cids.add(cd.id);
      if (!isText(cd.word)) e.push(w + '.word: needs {en, hi}');
      if (!sids.has(cd.shelf)) e.push(w + ': shelf must name one of the shelves');
      else per[cd.shelf] = (per[cd.shelf] || 0) + 1;
      if (!isText(cd.note)) e.push(w + '.note: needs {en, hi} saying why it belongs there');
    });
    if (sids.size && Object.keys(per).length < sids.size) e.push('every shelf needs at least one card');
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { ask: c.ask, shelves: sh, cards } };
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

  const CSS = `
.sh-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; }
.sh-stage { width: 100%; flex: 1 1 0; height: 0; min-height: 0; display: block; }
.sh-tap { cursor: pointer; }
/* no pointer-events:none on the tap children: the handler resolves with closest([data-key]), and
   making the children transparent left the <g> with no painted area, so every tap fell through to the root svg. */
.sh-bad { animation: sh-bad .4s ease-in-out 1; transform-box: fill-box; transform-origin: center; }
@keyframes sh-bad { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }
@media (prefers-reduced-motion: reduce) { .sh-bad { animation: none; } }
`;

  NCA_T.register({
    id: 'shelves',
    meta: {
      colour: '#B45309',
      tier: 'easy',
      name: { en: 'Sorting shelves', hi: 'छँटाई की अलमारी' },
      about: { en: 'One slip at a time, and a rack of labelled shelves. Read the slip, tap the shelf it belongs on, and watch the shelves fill up with the right things.', hi: 'एक बार में एक पर्ची, और लेबल लगी अलमारी के खाने। पर्ची पढ़ो, जिस खाने में वह जाती है उसे छुओ, और देखो खाने सही चीज़ों से भरते जाते हैं।' },
      subjects: 'english 4-8 (sound, word families, kinds of word, tense forms)',
      config: "{ ask: {en,hi}, shelves: [{ id, label, note }], cards: [{ id, word, shelf, note }] }",
      targets: ['shelf:<id>', 'card'],
      events: ['placed:<cardId>', 'wrong', 'all-placed'],
      notes: 'The card in the tray is the only card in play, and every placed card is drawn on the shelf its config names, so a shelf can never show a card that does not belong to it.',
    },
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys(c) {
      const sh = ((c && Array.isArray(c.shelves)) ? c.shelves : []).filter((s) => s && typeof s.id === 'string').map((s) => s.id);
      const cd = ((c && Array.isArray(c.cards)) ? c.cards : []).filter((x) => x && typeof x.id === 'string').map((x) => x.id);
      return { targets: sh.map((id) => 'shelf:' + id).concat(['card']), events: cd.map((id) => 'placed:' + id).concat(['wrong', 'all-placed']) };
    },
    demo: {
      ask: T('Which sound does the letter s make in each word?', 'हर शब्द में अक्षर s कौन-सी आवाज़ बनाता है?'),
      shelves: [
        { id: 's', label: T('/s/', '/s/'), note: T('a hissing sound, like a snake', 'फुफकारने वाली आवाज़, साँप जैसी') },
        { id: 'z', label: T('/z/', '/z/'), note: T('a buzzing sound, like a bee', 'भिनभिनाती आवाज़, मधुमक्खी जैसी') },
      ],
      cards: [
        { id: 'sand', word: T('sand', 'sand'), shelf: 's', note: T('sand begins with the hissing /s/.', 'sand में /s/ की फुफकार है।') },
        { id: 'sea', word: T('sea', 'sea'), shelf: 's', note: T('sea begins with the hissing /s/.', 'sea में /s/ की फुफकार है।') },
        { id: 'nose', word: T('nose', 'nose'), shelf: 'z', note: T('the s in nose buzzes: /z/.', 'nose का s भिनभिनाता है: /z/।') },
        { id: 'keys', word: T('keys', 'keys'), shelf: 'z', note: T('the s in keys buzzes: /z/.', 'keys का s भिनभिनाता है: /z/।') },
      ],
    },
    mount(root, config, api) {
      const t = (x) => api.t(x);
      const m = analyse(config).m;
      const placed = {};             // shelf id -> [card ids]
      const queue = m.cards.map((c) => c.id);
      let bad = '';
      let note = '';
      let dead = false;
      let timer = 0;

      root.innerHTML = '<div class="sh-wrap"><svg class="sh-stage" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg></div>';
      const wrapEl = root.querySelector('.sh-wrap');
      const svg = root.querySelector('svg');
      const byId = {};
      m.cards.forEach((c) => { byId[c.id] = c; });
      const cur = () => (queue.length ? byId[queue[0]] : null);

      function draw() {
        if (dead) return;
        const W = 370, H = 421;   // fixed design window: the embed's phone stage, never the measured box
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        const askH = 44, trayH = 88, fbH = 30;
        const rackTop = askH + 6, rackBot = H - trayH - fbH - 6;
        const n = m.shelves.length;
        const slot = (rackBot - rackTop) / n;
        const shH = Math.min(slot, Math.round(W * 0.30));
        const gap = (slot - shH) / 2;
        const card = cur();

        let body = '<style>svg>rect,svg>text,svg>path,svg>circle{pointer-events:none}</style>';
        
        // the ask, on a strip at the top
        body += `<rect x="8" y="4" width="${W - 16}" height="${askH - 6}" rx="8" fill="#FEF3C7" stroke="#D9A63B" stroke-width="1.2"/>`;
        wrap(t(m.ask), 52).slice(0, 2).forEach((ln, i) => {
          body += `<text x="${W / 2}" y="${19 + i * 13}" font-size="10.5" font-weight="700" text-anchor="middle" fill="#7A4A0B">${esc(ln)}</text>`;
        });

        // the rack: one shelf per group, with its label plaque and the cards already placed
        m.shelves.forEach((s, i) => {
          const y = rackTop + i * slot + gap;
          const held = placed[s.id] || [];
          body += `<rect x="10" y="${y}" width="${W - 20}" height="${shH - 8}" rx="6" fill="#FFFDF7" stroke="#C9BFA8" stroke-width="1.4"/>`;
          body += `<rect x="10" y="${y + shH - 22}" width="${W - 20}" height="14" rx="3" fill="#B08A4F"/>`;
          body += `<g class="sh-tap" data-key="shelf:${s.id}" role="button" tabindex="0" aria-label="${esc(t(s.label))}">`;
          body += `<rect x="10" y="${y}" width="${W - 20}" height="${shH - 8}" rx="6" fill="transparent"/>`;
          const labT = String(t(s.label));
          const labW = Math.min(W - 120, Math.max(60, 18 + labT.length * 7.2));
          const labFs = labT.length > 16 ? 10.5 : 12;
          body += `<rect x="16" y="${y + 5}" width="${labW}" height="20" rx="4" fill="#7A4A0B"/>`;
          body += `<text x="22" y="${y + 19}" font-size="${labFs}" font-weight="800" fill="#FFF7ED">${esc(labT)}</text>`;
          if (s.note) body += `<text x="${W - 18}" y="${y + 19}" font-size="9" font-weight="700" text-anchor="end" fill="#8A6A38">${esc(t(s.note))}</text>`;
          // the slips this shelf will hold are chalked on it, so the shelf shows how much it can take
          const want = m.cards.filter((c) => c.shelf === s.id).length;
          for (let j = 0; j < want; j++) {
            const cw = Math.min(96, (W - 60) / Math.max(2, Math.min(want, 4)));
            const cx = 20 + j * (cw + 6);
            if (cx + cw > W - 14) break;
            if (j >= held.length) {
              body += `<rect x="${cx}" y="${y + shH - 44}" width="${cw}" height="20" rx="3" fill="none" stroke="#E0D6C2" stroke-width="1" stroke-dasharray="3 3"/>`;
            }
          }
          // the placed slips sit on the plank, each with its word
          held.forEach((cid, j) => {
            const cw = Math.min(96, (W - 60) / Math.max(2, Math.min(held.length, 4)));
            const cx = 20 + j * (cw + 6);
            if (cx + cw > W - 14) return;
            body += `<rect x="${cx}" y="${y + shH - 44}" width="${cw}" height="20" rx="3" fill="#FDE68A" stroke="#B08A4F" stroke-width="1"/>`;
            body += `<text x="${cx + cw / 2}" y="${y + shH - 30}" font-size="11" font-weight="700" text-anchor="middle" fill="#5B3A0B">${esc(t(byId[cid].word))}</text>`;
          });
          body += '</g>';
        });

        // the tray with the one card in play
        const ty = H - trayH - fbH;
        body += `<rect x="8" y="${ty}" width="${W - 16}" height="${trayH - 8}" rx="8" fill="#B08A4F" opacity=".2"/>`;
        if (card) {
          const wordT = String(t(card.word));
          const bw = Math.min(W - 40, Math.max(80, 26 + Math.min(wordT.length, 18) * 9.5));
          const wordLines = wrap(wordT, Math.max(8, Math.floor((bw - 16) / 8.2))).slice(0, 2);
          const wordFs = wordT.length > 14 ? 13 : 16;
          const bx = (W - bw) / 2, by = ty + 5, bh = trayH - 34;
          const cls = 'sh-tap' + (bad === 'card' ? ' sh-bad' : '');
          body += `<g class="${cls}" data-key="card" data-speak="1" role="button" tabindex="0" aria-label="${esc(t(card.word))}">`;
          body += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="6" fill="#FFFDF7" stroke="#8A6A38" stroke-width="1.6"/>`;
          wordLines.forEach((ln, i) => {
            const ly = by + bh / 2 + 6 + (i - (wordLines.length - 1) / 2) * (wordFs + 3);
            body += `<text x="${W / 2}" y="${ly.toFixed(1)}" font-size="${wordFs}" font-weight="800" text-anchor="middle" fill="#3B2A12">${esc(ln)}</text>`;
          });
          body += '</g>';
          body += `<text x="${W / 2}" y="${ty + trayH - 13}" font-size="9.5" font-weight="700" text-anchor="middle" fill="#7A5A2A">${esc(t(T('tap the shelf this belongs on', 'जिस खाने में यह जाता है उसे छुओ')))}</text>`;
        } else {
          body += `<text x="${W / 2}" y="${ty + trayH / 2}" font-size="13" font-weight="800" text-anchor="middle" fill="#0F766E">${esc(t(T('all sorted', 'सब छँट गया')))}</text>`;
        }

        if (note) {
          wrap(note, 54).slice(0, 2).forEach((ln, i) => {
            body += `<text x="${W / 2}" y="${H - 20 + i * 12}" font-size="10.5" font-weight="700" text-anchor="middle" fill="#0F766E">${esc(ln)}</text>`;
          });
        }
        svg.innerHTML = body;
        // decoration must never swallow a tap: a stage-level rect or text painted after a control sits on top of it
        // and elementFromPoint returns the decoration, so a correct answer has no reachable target. The control's own
        // painted children stay hittable; only shapes outside every [data-key] group are made transparent to the pointer.
        svg.querySelectorAll('rect,text,circle,path,ellipse,line,polygon').forEach((el) => {
          if (!el.closest('[data-key]')) el.setAttribute('pointer-events', 'none');
        });
      }

      function tap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const key = g.getAttribute('data-key');
        if (key === 'card') { const c = cur(); if (c) api.speak(t(c.word), api.lang()); return; }
        const card = cur();
        if (!card) return;
        const sid = key.slice('shelf:'.length);
        if (sid === card.shelf) {
          placed[sid] = (placed[sid] || []).concat([card.id]);
          queue.shift();
          bad = '';
          note = t(card.note);
          api.record(T('Sorted: ', 'छाँटा: ') + t(card.word) + ' → ' + sid);
          api.emit('placed:' + card.id);
          draw();
          if (!queue.length) { api.emit('all-placed'); api.celebrate(); }
        } else {
          bad = 'card';
          note = t(card.note);
          api.emit('wrong');
          api.nudge(key);
          draw();
          clearTimeout(timer);
          timer = setTimeout(() => { if (!dead) { bad = ''; draw(); } }, 500);
        }
      }

      svg.addEventListener('click', tap);
      svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } });
      const ro = new ResizeObserver(() => draw());
      ro.observe(wrapEl);
      draw();

      return {
        destroy() { dead = true; clearTimeout(timer); ro.disconnect(); svg.removeEventListener('click', tap); },
        state() { return { placed: Object.assign({}, placed), left: queue.slice() }; },
      };
    },
  });
})();
