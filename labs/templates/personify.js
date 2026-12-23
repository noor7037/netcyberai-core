// Template: Personify. A thing that is not a person is drawn plainly, and its sentence lies on the bench as separate
// word chips. One chip in each sentence is a thing only a person can do: tapping it makes the thing grow a face and
// writes the sentence's reason on the plate, so a child sees personification happen instead of being told its name.
// Config: { thing:{en,hi}, art:'tree'|'wind'|'river'|'flower',
//           rounds:[{ id, words:[{id, w:{en,hi}}] (3-7), answer:<word id>, why:{en,hi}, face:'talk'|'whisper'|'dance'|'laugh'|'smile' }] (2-4) }
(function () {
  const { esc } = window.NCA_LIB;
  const T = (en, hi) => ({ en, hi });
  const isText = (x) => x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && x.en.trim() && x.hi.trim();
  const ID_RE = /^[A-Za-z0-9_-]{1,32}$/;
  const ARTS = ['tree', 'wind', 'river', 'flower'];
  const FACES = ['talk', 'whisper', 'dance', 'laugh', 'smile'];

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['thing', 'art', 'rounds'].includes(k)) e.push('unknown key: ' + k + ' (use thing, art, rounds)'); });
    if (!isText(c.thing)) e.push('thing: needs {en, hi}');
    if (!ARTS.includes(c.art)) e.push("art: one of " + ARTS.join(', '));
    const rs = c.rounds;
    if (!Array.isArray(rs) || rs.length < 2 || rs.length > 4) { e.push('rounds: 2 to 4'); return { errors: e, m: null }; }
    const rids = new Set(), wids = new Set();
    rs.forEach((r, i) => {
      const w = 'rounds[' + i + ']';
      if (!r || typeof r !== 'object') { e.push(w + ': an object'); return; }
      Object.keys(r).forEach((k) => { if (!['id', 'words', 'answer', 'why', 'face'].includes(k)) e.push(w + ': unknown key ' + k); });
      if (typeof r.id !== 'string' || !ID_RE.test(r.id)) e.push(w + ': id must be letters, digits, - or _');
      else if (rids.has(r.id)) e.push(w + ': duplicate id ' + r.id);
      else rids.add(r.id);
      if (!isText(r.why)) e.push(w + '.why: needs {en, hi}');
      if (!FACES.includes(r.face)) e.push(w + '.face: one of ' + FACES.join(', '));
      const ws = r.words;
      if (!Array.isArray(ws) || ws.length < 3 || ws.length > 7) { e.push(w + '.words: 3 to 7'); return; }
      let hasAns = false;
      ws.forEach((x, j) => {
        const ww = w + '.words[' + j + ']';
        if (!x || typeof x !== 'object') { e.push(ww + ': an object'); return; }
        Object.keys(x).forEach((k) => { if (!['id', 'w'].includes(k)) e.push(ww + ': unknown key ' + k); });
        if (typeof x.id !== 'string' || !ID_RE.test(x.id)) e.push(ww + ': id must be letters, digits, - or _');
        else if (wids.has(x.id)) e.push(ww + ': duplicate id ' + x.id + ' (word ids must be unique across the lab)');
        else wids.add(x.id);
        if (!isText(x.w)) e.push(ww + '.w: needs {en, hi}');
        if (x.id === r.answer) hasAns = true;
      });
      if (!hasAns) e.push(w + ': answer is not one of the words');
    });
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { thing: c.thing, art: c.art, rounds: rs } };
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
.pf-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; }
.pf-stage { width: 100%; flex: 1 1 0; height: 0; min-height: 0; display: block; }
.pf-tap { cursor: pointer; }
.pf-bad { animation: pf-bad .4s ease-in-out 1; transform-box: fill-box; transform-origin: center; }
@keyframes pf-bad { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-5px); } 60% { transform: translateX(5px); } }
@media (prefers-reduced-motion: reduce) { .pf-bad { animation: none; } }
`;

  // The thing, drawn plainly. `face` is null until the child finds the human action.
  function art(kind, face) {
    let o = '';
    let cx = 96, cy = 128;
    if (kind === 'tree') {
      o += `<rect x="30" y="196" width="150" height="6" rx="3" fill="#EADFCB"/>`;
      o += `<rect x="84" y="118" width="24" height="80" rx="4" fill="#9A7346"/>`;
      o += `<ellipse cx="96" cy="104" rx="58" ry="42" fill="#4B7F52"/>`;
      o += `<ellipse cx="62" cy="118" rx="30" ry="22" fill="#3F6B46"/>`;
      o += `<ellipse cx="132" cy="116" rx="28" ry="20" fill="#5A8F60"/>`;
      cx = 96; cy = 150;
    } else if (kind === 'wind') {
      o += `<path d="M24 96 q40 -26 80 0 q34 22 70 2" stroke="#0E7490" stroke-width="5" fill="none" stroke-linecap="round"/>`;
      o += `<path d="M24 140 q46 -22 84 2 q32 20 68 0" stroke="#0891B2" stroke-width="5" fill="none" stroke-linecap="round"/>`;
      o += `<path d="M34 180 q40 -18 74 2 q28 16 58 0" stroke="#22D3EE" stroke-width="4" fill="none" stroke-linecap="round"/>`;
      cx = 96; cy = 140;
    } else if (kind === 'river') {
      o += `<path d="M16 84 q30 22 0 44 q-30 22 0 44 q30 22 0 44" stroke="#0EA5E9" stroke-width="4" fill="none"/>`;
      o += `<rect x="16" y="84" width="160" height="112" rx="10" fill="#BAE6FD"/>`;
      o += `<path d="M26 110 q34 12 68 0 q30 -10 60 2" stroke="#0284C7" stroke-width="3" fill="none"/>`;
      o += `<path d="M26 160 q34 12 68 0 q30 -10 60 2" stroke="#0284C7" stroke-width="3" fill="none"/>`;
      cx = 96; cy = 138;
    } else {
      o += `<rect x="30" y="196" width="150" height="6" rx="3" fill="#EADFCB"/>`;
      o += `<line x1="96" y1="196" x2="96" y2="120" stroke="#15803D" stroke-width="5"/>`;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        o += `<ellipse cx="${(96 + Math.cos(a) * 30).toFixed(1)}" cy="${(120 + Math.sin(a) * 30).toFixed(1)}" rx="16" ry="11" fill="#F472B6" transform="rotate(${(a * 180 / Math.PI).toFixed(0)} ${(96 + Math.cos(a) * 30).toFixed(1)} ${(120 + Math.sin(a) * 30).toFixed(1)})"/>`;
      }
      o += `<circle cx="96" cy="120" r="17" fill="#FDE68A"/>`;
      cx = 96; cy = 120;
    }
    if (face) {
      o += `<circle cx="${cx - 6}" cy="${cy - 4}" r="2.6" fill="#1C1B1A"/>`;
      o += `<circle cx="${cx + 6}" cy="${cy - 4}" r="2.6" fill="#1C1B1A"/>`;
      if (face === 'laugh' || face === 'smile') o += `<path d="M${cx - 8} ${cy + 4} q8 9 16 0" stroke="#1C1B1A" stroke-width="2" fill="none" stroke-linecap="round"/>`;
      else if (face === 'talk') o += `<ellipse cx="${cx}" cy="${cy + 6}" rx="4" ry="5" fill="#1C1B1A"/>`;
      else if (face === 'whisper') o += `<path d="M${cx - 6} ${cy + 6} q6 4 12 0" stroke="#1C1B1A" stroke-width="2" fill="none" stroke-linecap="round"/>`;
      else o += `<path d="M${cx - 8} ${cy + 6} q8 -6 16 0" stroke="#1C1B1A" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    }
    return o;
  }

  NCA_T.register({
    id: 'personify',
    meta: {
      colour: '#7C3AED',
      tier: 'medium',
      name: { en: 'Personify', hi: 'मानवीकरण' },
      about: { en: 'A tree, the wind or a river is drawn as itself. Its sentence lies on the bench in separate words: tap the word that only a person can do, and the thing grows a face. That is personification.', hi: 'पेड़, हवा या नदी जैसी है वैसी ही बनाई है। उसका वाक्य अलग-अलग शब्दों में रखा है: जो काम सिर्फ़ इंसान कर सकता है वह शब्द छुओ, और वह चीज़ चेहरा बना लेती है। यही मानवीकरण है।' },
      subjects: 'english 5-8 (personification, figures of speech)',
      config: "{ thing, art:'tree'|'wind'|'river'|'flower', rounds:[{id, words:[{id,w}], answer, why, face}] }",
      targets: ['word:<id>'],
      events: ['found:<roundId>', 'wrong', 'all-found'],
      notes: 'The face is drawn only after the human action is found, and the word chips come from config word for word, so the sentence on the bench and the sentence being taught are the same sentence.',
    },
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys(c) {
      const words = [];
      ((c && Array.isArray(c.rounds)) ? c.rounds : []).forEach((r) => { ((r && r.words) || []).forEach((x) => { if (x && typeof x.id === 'string') words.push(x.id); }); });
      const rounds = ((c && Array.isArray(c.rounds)) ? c.rounds : []).filter((r) => r && typeof r.id === 'string').map((r) => r.id);
      return { targets: words.map((id) => 'word:' + id), events: rounds.map((id) => 'found:' + id).concat(['wrong', 'all-found']) };
    },
    demo: {
      thing: T('the neem tree', 'नीम का पेड़'),
      art: 'tree',
      rounds: [
        { id: 'r1', words: [{ id: 'w1', w: T('Neem', 'नीम') }, { id: 'w2', w: T('Baba', 'बाबा') }, { id: 'w3', w: T('spoke', 'बोला') }, { id: 'w4', w: T('to Amber.', 'अंबर से।') }],
          answer: 'w3', face: 'talk',
          why: T('A tree cannot speak. Giving it speech makes it act like a person: that is personification.', 'पेड़ बोल नहीं सकता। उसे बोलने देना उसे इंसान की तरह बना देता है: यही मानवीकरण है।') },
        { id: 'r2', words: [{ id: 'w5', w: T('The leaves', 'पत्तियाँ') }, { id: 'w6', w: T('whispered', 'फुसफुसाईं') }, { id: 'w7', w: T('in the wind.', 'हवा में।') }],
          answer: 'w6', face: 'whisper',
          why: T('Leaves rustle; only a person whispers. The human action is the personification.', 'पत्तियाँ खड़खड़ाती हैं; फुसफुसाता सिर्फ़ इंसान है। यही इंसानी काम मानवीकरण है।') },
      ],
    },
    mount(root, config, api) {
      const t = (x) => api.t(x);
      const LANG = api.lang ? api.lang() : 'en';
      const DEV_D = '०१२३४५६७८९';
      const dnum = (n, lg) => String(n).split('').map((d) => (lg === 'hi' ? DEV_D[+d] : d)).join('');
      const m = analyse(config).m;
      const rounds = m.rounds;
      let ri = 0;
      let solved = false;
      let faceKind = null;   // the face stays once the thing has been personified
      let bad = '';
      let dead = false;
      let timer = 0;

      root.innerHTML = '<div class="pf-wrap"><svg class="pf-stage" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg></div>';
      const wrapEl = root.querySelector('.pf-wrap');
      const svg = root.querySelector('svg');

      function draw() {
        if (dead) return;
        const W = 370, H = 251;   // the phone embed stage at the floor: build to 370x251 and a larger box still works
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        const stripH = 38, plateH = 44;
        const r = rounds[ri];

        let body = '';
        // the strip: the one job of this lab
        body += `<rect x="6" y="4" width="${W - 12}" height="${stripH - 8}" rx="8" fill="#EDE9FE" stroke="#7C3AED" stroke-width="1.2"/>`;
        body += `<text x="14" y="19" font-size="13" font-weight="800" fill="#5B21B6">${esc(t(T('THE SENTENCE', 'वाक्य')))} · ${dnum(ri + 1, LANG)}/${dnum(rounds.length, LANG)}</text>`;
        body += `<text x="14" y="31" font-size="13" font-weight="700" fill="#4C1D95">${esc(t(T('tap the word only a person can do', 'वह शब्द छुओ जो सिर्फ़ इंसान कर सकता है')))}</text>`;

        // the sentence, one chip per word, laid out in rows above the plate
        const chips = r.words.map((x) => {
          const label = t(x.w);
          const w = Math.min(300, 18 + label.length * 7.4);
          return { id: x.id, label: label, w: w };
        });
        const rowH = 30;
        let rows = 1, probe = 8;
        chips.forEach((ch) => { if (probe + ch.w > W - 8) { rows++; probe = 8; } probe += ch.w + 6; });
        const chipsTop = H - plateH - 10 - rows * rowH + 4;

        // the thing, plain until the human action is found; it takes all the room above the chips
        const artH = 190;
        const scale = Math.min(1.7, Math.max(0.40, (chipsTop - stripH - 26) / artH));
        body += `<g transform="translate(6 ${stripH + 6}) scale(${scale.toFixed(3)})">` + art(m.art, faceKind) + '</g>';
        body += `<text x="14" y="${stripH + 14}" font-size="13.5" font-weight="800" fill="#4C1D95">${esc(t(m.thing))}</text>`;
        let cx = 8, cy = chipsTop;
        chips.forEach((ch) => {
          if (cx + ch.w > W - 8) { cx = 8; cy += rowH; }
          const key = 'word:' + ch.id;
          const isAns = ch.id === r.answer;
          const cls = 'pf-tap' + (bad === ch.id ? ' pf-bad' : '');
          body += `<g class="${cls}" data-key="${key}" role="button" tabindex="0" aria-label="${esc(ch.label)}">`;
          body += `<rect x="${cx}" y="${cy}" width="${ch.w}" height="28" rx="6" fill="${solved && isAns ? '#DDD6FE' : '#FFFDF7'}" stroke="${solved && isAns ? '#7C3AED' : '#C9BFA8'}" stroke-width="1.4"/>`;
          body += `<text x="${cx + ch.w / 2}" y="${cy + 19}" font-size="15" font-weight="800" text-anchor="middle" fill="#1C1B1A">${esc(ch.label)}</text>`;
          body += '</g>';
          cx += ch.w + 6;
        });

        // the plate
        body += `<rect x="6" y="${H - plateH + 2}" width="${W - 12}" height="${plateH - 6}" rx="8" fill="#FFFBEB" stroke="#D9A63B" stroke-width="1.2"/>`;
        if (solved) {
          wrap(t(r.why), 54).slice(0, 2).forEach((ln, i) => {
            body += `<text x="${W / 2}" y="${H - plateH + 20 + i * 14}" font-size="15" font-weight="700" text-anchor="middle" fill="#7A4A0B">${esc(ln)}</text>`;
          });
        } else {
          body += `<text x="${W / 2}" y="${H - plateH + 26}" font-size="15" font-weight="700" text-anchor="middle" fill="#7A4A0B">${esc(t(T('a thing doing a human thing', 'किसी चीज़ का इंसानी काम करना')))}</text>`;
        }
        svg.innerHTML = body;
      }

      function tap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const key = g.getAttribute('data-key');
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (solved) return;
        const r = rounds[ri];
        const id = key.slice('word:'.length);
        if (id === r.answer) {
          solved = true;
          faceKind = r.face;
          bad = '';
          plate = t(r.why);
          api.record(T('Found the human action: ', 'इंसानी काम मिला: '));
          api.emit('found:' + r.id);
          if (ri < rounds.length - 1) ri++;
          else { draw(); api.emit('all-found'); api.celebrate(); return; }
          solved = false;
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
        state() { return { round: ri, solved: solved }; },
      };
    },
  });
})();
