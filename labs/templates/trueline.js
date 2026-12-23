// Template: True line. One statement is laid on a card in the middle of the stage, wrapped to the card, and two
// brass keys wait under it: this is said, or this is not said. The child reads the whole statement and taps a key;
// the card is stamped with the verdict and the plate gives the reason before the next statement arrives.
// A statement is never drawn as one long line, so a sentence that fills the card still fits the stage.
// Config: { ask:{en,hi}, labels?:{ yes:{en,hi}, no:{en,hi} },
//           statements:[{ id, text:{en,hi}, verdict:'yes'|'no', why:{en,hi} }] (3-8) }
(function () {
  const { esc } = window.NCA_LIB;
  const T = (en, hi) => ({ en, hi });
  const isText = (x) => x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && x.en.trim() && x.hi.trim();
  const ID_RE = /^[A-Za-z0-9_-]{1,32}$/;

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['ask', 'labels', 'statements'].includes(k)) e.push('unknown key: ' + k + ' (use ask, labels, statements)'); });
    if (!isText(c.ask)) e.push('ask: needs {en, hi}');
    if (c.labels != null) {
      if (typeof c.labels !== 'object') e.push('labels: needs {yes, no}');
      else {
        Object.keys(c.labels).forEach((k) => { if (!['yes', 'no'].includes(k)) e.push('labels: unknown key ' + k); });
        if (!isText(c.labels.yes)) e.push('labels.yes: needs {en, hi}');
        if (!isText(c.labels.no)) e.push('labels.no: needs {en, hi}');
      }
    }
    const ss = c.statements;
    if (!Array.isArray(ss) || ss.length < 3 || ss.length > 8) { e.push('statements: 3 to 8'); return { errors: e, m: null }; }
    const ids = new Set();
    ss.forEach((s, i) => {
      const w = 'statements[' + i + ']';
      if (!s || typeof s !== 'object') { e.push(w + ': an object'); return; }
      Object.keys(s).forEach((k) => { if (!['id', 'text', 'verdict', 'why'].includes(k)) e.push(w + ': unknown key ' + k); });
      if (typeof s.id !== 'string' || !ID_RE.test(s.id)) e.push(w + ': id must be letters, digits, - or _');
      else if (ids.has(s.id)) e.push(w + ': duplicate id ' + s.id);
      else ids.add(s.id);
      if (!isText(s.text)) e.push(w + '.text: needs {en, hi}');
      if (s.verdict !== 'yes' && s.verdict !== 'no') e.push(w + ": verdict must be 'yes' or 'no'");
      if (!isText(s.why)) e.push(w + '.why: needs {en, hi}');
    });
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { ask: c.ask, labels: c.labels, statements: ss } };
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
.tl-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; }
.tl-stage { width: 100%; flex: 1 1 0; height: 0; min-height: 0; display: block; }
.tl-tap { cursor: pointer; }
.tl-bad { animation: tl-bad .4s ease-in-out 1; transform-box: fill-box; transform-origin: center; }
@keyframes tl-bad { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-6px); } 60% { transform: translateX(6px); } }
@media (prefers-reduced-motion: reduce) { .tl-bad { animation: none; } }
`;

  NCA_T.register({
    id: 'trueline',
    meta: {
      colour: '#0F766E',
      tier: 'easy',
      name: { en: 'True line', hi: 'सच की पंक्ति' },
      about: { en: 'One statement at a time, on a card that wraps it. Tap the key that says whether the text you read really says this, and the card is stamped with the answer and the reason.', hi: 'एक बार में एक बात, कार्ड पर लपेटकर लिखी हुई। जो कुंजी बताती है कि जो तुमने पढ़ा उसमें यह बात सचमुच कही गई या नहीं, उसे छुओ, और कार्ड पर जवाब और उसकी वजह छप जाती है।' },
      subjects: 'english, social science (true or not true from a text)',
      config: "{ ask, labels?:{yes,no}, statements:[{id,text,verdict:'yes'|'no',why}] }",
      targets: ['verdict:yes', 'verdict:no'],
      events: ['judged:<id>', 'wrong', 'all-judged'],
      notes: 'The statement is wrapped to the card, so a long sentence is drawn as several lines and can never run off the stage.',
    },
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys(c) {
      const ids = ((c && Array.isArray(c.statements)) ? c.statements : []).filter((s) => s && typeof s.id === 'string').map((s) => s.id);
      return { targets: ['verdict:yes', 'verdict:no'], events: ids.map((id) => 'judged:' + id).concat(['wrong', 'all-judged']) };
    },
    demo: {
      ask: T('Did the talk really say this?', 'क्या बातचीत में यह सचमुच कहा गया?'),
      statements: [
        { id: 's1', text: T('His English teacher gave him the idea of planting trees.', 'पेड़ लगाने का विचार उनके अंग्रेज़ी शिक्षक ने दिया।'),
          verdict: 'yes', why: T('Rahul says exactly this about his teacher in Pune.', 'राहुल पुणे के अपने शिक्षक के बारे में यही कहता है।') },
        { id: 's2', text: T('The mother disliked the work Peepal Baba is doing.', 'माँ को पीपल बाबा का काम पसंद नहीं आया।'),
          verdict: 'no', why: T('She says it is wonderful work.', 'वे कहती हैं कि यह बहुत अच्छा काम है।') },
        { id: 's3', text: T('The boy was worried about what his teacher had told him.', 'लड़का परेशान था कि उसके शिक्षक ने उसे क्या बताया।'),
          verdict: 'no', why: T('He is pleased and wants to tell others too.', 'वह खुश है और चाहता है कि सबको भी बताएँ।') },
      ],
    },
    mount(root, config, api) {
      const t = (x) => api.t(x);
      const LANG = api.lang ? api.lang() : 'en';
      const DEV_D = '०१२३४५६७८९';
      const dnum = (n, lg) => String(n).split('').map((d) => (lg === 'hi' ? DEV_D[+d] : d)).join('');
      const m = analyse(config).m;
      const labels = m.labels || { yes: T('The text says this', 'पढ़े हुए में यह कहा गया'), no: T('The text does not say this', 'पढ़े हुए में यह नहीं कहा गया') };
      let i = 0;
      const done = {};        // statement id -> verdict given
      let bad = '';
      let plate = null;
      let dead = false;
      let timer = 0;

      root.innerHTML = '<div class="tl-wrap"><svg class="tl-stage" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg></div>';
      const wrapEl = root.querySelector('.tl-wrap');
      const svg = root.querySelector('svg');

      function draw() {
        if (dead) return;
        const W = 370, H = 251;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        const s = m.statements[i];

        let body = '';
        // ask strip
        body += `<rect x="4" y="2" width="${W - 8}" height="30" rx="6" fill="#CCFBF1" stroke="#0F766E" stroke-width="1.2"/>`;
        wrap(t(m.ask), 42).slice(0, 1).forEach((ln) => {
          body += `<text x="10" y="21" font-size="15" font-weight="800" fill="#115E59">${esc(ln)}</text>`;
        });
        body += `<text x="${W - 8}" y="21" font-size="15" font-weight="700" text-anchor="end" fill="#134E4A">${dnum(i + 1, LANG)}/${dnum(m.statements.length, LANG)}</text>`;

        // the statement card, wrapped
        const cT = 36, cB = 150;
        body += `<rect x="8" y="${cT + 3}" width="${W - 16}" height="${cB - cT}" rx="8" fill="#D9CBB2"/>`;
        body += `<rect x="6" y="${cT}" width="${W - 16}" height="${cB - cT}" rx="8" fill="#FFFDF7" stroke="#C9BFA8" stroke-width="1.3"/>`;
        const lines = wrap(t(s.text), 36).slice(0, 4);
        const lh = 19;
        const startY = cT + Math.max(24, (cB - cT - lines.length * lh) / 2 + 14);
        lines.forEach((ln, k) => {
          body += `<text x="${W / 2}" y="${startY + k * lh}" font-size="15" font-weight="700" text-anchor="middle" fill="#1C1B1A">${esc(ln)}</text>`;
        });
        if (done[s.id]) {
          body += `<text x="${W - 18}" y="${cB - 8}" font-size="15" font-weight="800" text-anchor="end" fill="${done[s.id] === s.verdict ? '#0F766E' : '#B91C1C'}">${esc(done[s.id] === 'yes' ? t(labels.yes) : t(labels.no))}</text>`;
        }

        // the two keys
        const ky = 156, kh = 42;
        [['verdict:yes', labels.yes, '#0F766E'], ['verdict:no', labels.no, '#B45309']].forEach((k, j) => {
          const kw = (W - 22) / 2, kx = 6 + j * (kw + 10);
          const cls = 'tl-tap' + (bad === k[0] ? ' tl-bad' : '');
          body += `<g class="${cls}" data-key="${k[0]}" role="button" tabindex="0" aria-label="${esc(t(k[1]))}">`;
          body += `<rect x="${kx}" y="${ky}" width="${kw}" height="${kh}" rx="7" fill="#FFFDF7" stroke="${k[2]}" stroke-width="2"/>`;
          wrap(t(k[1]), 20).slice(0, 2).forEach((ln, q) => {
            body += `<text x="${kx + kw / 2}" y="${ky + 19 + q * 15 - (wrap(t(k[1]), 20).length - 1) * 7}" font-size="15" font-weight="800" text-anchor="middle" fill="${k[2]}">${esc(ln)}</text>`;
          });
          body += '</g>';
        });

        // the plate
        const py = 204;
        body += `<rect x="4" y="${py}" width="${W - 8}" height="44" rx="6" fill="#FFFBEB" stroke="#D9A63B" stroke-width="1.2"/>`;
        if (plate) {
          wrap(plate, 50).slice(0, 2).forEach((ln, q) => {
            body += `<text x="${W / 2}" y="${py + 18 + q * 16}" font-size="15" font-weight="700" text-anchor="middle" fill="#7A4A0B">${esc(ln)}</text>`;
          });
        } else {
          body += `<text x="${W / 2}" y="${py + 26}" font-size="15" font-weight="700" text-anchor="middle" fill="#7A4A0B">${esc(t(T('read the whole card, then tap a key', 'पूरा कार्ड पढ़ो, फिर कुंजी छुओ')))}</text>`;
        }
        svg.innerHTML = body;
      }

      function tap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const key = g.getAttribute('data-key');
        if (!api.allowed(key)) { api.nudge(key); return; }
        const s = m.statements[i];
        if (!s || done[s.id]) return;
        const said = key === 'verdict:yes' ? 'yes' : 'no';
        if (said === s.verdict) {
          done[s.id] = said;
          bad = '';
          plate = t(s.why);
          api.record(T('Judged: ', 'तय किया: ') + t(s.text));
          api.emit('judged:' + s.id);
          if (i < m.statements.length - 1) i++;
          else { draw(); api.emit('all-judged'); api.celebrate(); return; }
          draw();
        } else {
          bad = key;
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
        state() { return { at: i, done: Object.keys(done) }; },
      };
    },
  });
})();
