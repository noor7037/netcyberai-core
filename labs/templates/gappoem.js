// Template: Poem gap. One line of a poem lies on a paper card with one word missing; three word slips wait under
// it. The child taps the slip that makes the line read as the poem reads, the word is written into the gap in ink,
// the plate gives the reason, and a key carries the child to the next line. The line stays whole on the card while
// the child reads it, so nothing is lost when the round moves on.
// Config: { ask:{en,hi}, rounds:[{ id, before:{en,hi}, blank:{en,hi}, after:{en,hi},
//           slips:[{en,hi},{en,hi},{en,hi}], answer:0|1|2, why:{en,hi} }] (2-6) }
(function () {
  const { esc } = window.NCA_LIB;
  const T = (en, hi) => ({ en, hi });
  const isText = (x) => x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && x.en.trim() && x.hi.trim();
  const ID_RE = /^[A-Za-z0-9_-]{1,32}$/;

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['ask', 'rounds'].includes(k)) e.push('unknown key: ' + k + ' (use ask, rounds)'); });
    if (!isText(c.ask)) e.push('ask: needs {en, hi}');
    const rs = c.rounds;
    if (!Array.isArray(rs) || rs.length < 2 || rs.length > 6) return { errors: e.concat(['rounds: 2 to 6']), m: null };
    const ids = new Set();
    rs.forEach((r, i) => {
      const w = 'rounds[' + i + ']';
      if (!r || typeof r !== 'object') { e.push(w + ': an object'); return; }
      Object.keys(r).forEach((k) => { if (!['id', 'before', 'blank', 'after', 'slips', 'answer', 'why'].includes(k)) e.push(w + ': unknown key ' + k); });
      if (typeof r.id !== 'string' || !ID_RE.test(r.id)) e.push(w + ': id must be letters, digits, - or _');
      else if (ids.has(r.id)) e.push(w + ': duplicate id ' + r.id);
      else ids.add(r.id);
      ['before', 'blank', 'after', 'why'].forEach((k) => { if (!isText(r[k])) e.push(w + '.' + k + ': needs {en, hi}'); });
      if (!Array.isArray(r.slips) || r.slips.length !== 3) e.push(w + '.slips: exactly 3');
      else r.slips.forEach((s, j) => { if (!isText(s)) e.push(w + '.slips[' + j + ']: needs {en, hi}'); });
      if (!Number.isInteger(r.answer) || r.answer < 0 || r.answer > 2) e.push(w + '.answer: 0, 1 or 2');
    });
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { ask: c.ask, rounds: rs } };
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

  const DEV = '०१२३४५६७८९';
  const num = (n, lang) => String(n).split('').map((d) => (lang === 'hi' ? DEV[+d] : d)).join('');

  const CSS = `
.gp-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; }
.gp-stage { width: 100%; flex: 1 1 0; height: 0; min-height: 0; display: block; }
.gp-tap { cursor: pointer; }
.gp-bad { animation: gp-bad .4s ease-in-out 1; transform-box: fill-box; transform-origin: center; }
@keyframes gp-bad { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-6px); } 60% { transform: translateX(6px); } }
@media (prefers-reduced-motion: reduce) { .gp-bad { animation: none; } }
`;

  NCA_T.register({
    id: 'gappoem',
    meta: {
      colour: '#7C2D12',
      tier: 'easy',
      name: { en: 'Poem gap', hi: 'कविता की खाली जगह' },
      about: { en: 'A poem line lies on a card with one word missing. Tap the word slip that makes the line read the way the poem reads, and the word is written into the gap.', hi: 'कार्ड पर कविता की एक पंक्ति है जिसमें एक शब्द खाली है। वह शब्द-पर्ची छुओ जिससे पंक्ति वैसी ही पढ़ी जाए जैसी कविता में है, और वह शब्द खाली जगह में लिख दिया जाता है।' },
      subjects: 'english',
      config: '{ ask:{en,hi}, rounds:[{ id, before, blank, after, slips:[3], answer, why }] }',
      targets: ['slip:0', 'slip:1', 'slip:2', 'next'],
      events: ['filled:<id>', 'next', 'wrong', 'done'],
      notes: 'The line is wrapped to the card, so a long line is drawn as several lines. The word goes into the gap on the card and stays there until the child taps the next key.',
    },
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys(c) {
      const ids = ((c && Array.isArray(c.rounds)) ? c.rounds : []).filter((r) => r && typeof r.id === 'string').map((r) => r.id);
      return { targets: ['slip:0', 'slip:1', 'slip:2', 'next'], events: ids.map((id) => 'filled:' + id).concat(['next', 'wrong', 'done']) };
    },
    demo: {
      ask: T('Which word makes the line read as the poem reads?', 'कौन सा शब्द पंक्ति को कविता जैसा बनाता है?'),
      rounds: [
        { id: 'r1', before: T('I fly high and I fly low, But one thing I surely', 'मैं ऊँचा उड़ता हूँ और नीचा उड़ता हूँ, पर एक बात मैं निश्चय ही'),
          blank: T('know', 'जानता हूँ'), after: T(',', ','),
          slips: [T('know', 'जानता हूँ'), T('new', 'नया'), T('no', 'नहीं')], answer: 0,
          why: T('know rhymes with low, so the two line ends sound alike.', 'know का तुक low से मिलता है, इसलिए दोनों पंक्तियों के अंत एक जैसे सुनाई देते हैं।') },
        { id: 'r2', before: T('Whenever I wish to rest, My little nest is the', 'जब भी मैं आराम करना चाहता हूँ, मेरा छोटा घोंसला है सबसे'),
          blank: T('best', 'अच्छा'), after: T('.', '.'),
          slips: [T('best', 'अच्छा'), T('beast', 'जानवर'), T('rest', 'आराम')], answer: 0,
          why: T('best rhymes with rest, and a nest to rest in is the best place.', 'best का तुक rest से मिलता है, और आराम करने का घोंसला सबसे अच्छी जगह है।') },
      ],
    },
    mount(root, config, api) {
      const t = (x) => api.t(x);
      const lang = api.lang ? api.lang() : 'en';
      const m = analyse(config).m;
      let i = 0;
      const filled = {};      // round id -> slip index given
      let bad = '';
      let plate = null;
      let dead = false;
      let timer = 0;

      root.innerHTML = '<div class="gp-wrap"><svg class="gp-stage" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg></div>';
      const svg = root.querySelector('svg');

      function draw() {
        if (dead) return;
        const W = 370, H = 251;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        const r = m.rounds[i];
        const got = filled[r.id];
        const solved = got !== undefined;

        let body = '';
        // ask strip, top
        body += `<rect x="4" y="2" width="${W - 8}" height="30" rx="6" fill="#FEF3C7" stroke="#B45309" stroke-width="1.2"/>`;
        wrap(t(m.ask), 44).slice(0, 1).forEach((ln) => {
          body += `<text x="10" y="21" font-size="15" font-weight="800" fill="#7C2D12">${esc(ln)}</text>`;
        });
        body += `<text x="${W - 8}" y="21" font-size="15" font-weight="800" text-anchor="end" fill="#7C2D12">${num(i + 1, lang)}/${num(m.rounds.length, lang)}</text>`;

        // the line, with the gap
        const cT = 36, cB = 128;
        body += `<rect x="8" y="${cT + 3}" width="${W - 16}" height="${cB - cT}" rx="8" fill="#D9CBB2"/>`;
        body += `<rect x="6" y="${cT}" width="${W - 16}" height="${cB - cT}" rx="8" fill="#FFFDF7" stroke="#C9BFA8" stroke-width="1.3"/>`;
        const beforeLines = wrap(t(r.before), 40).slice(0, 2);
        let y = cT + 22;
        beforeLines.forEach((ln) => {
          body += `<text x="16" y="${y}" font-size="15" font-weight="700" fill="#1C1B1A">${esc(ln)}</text>`;
          y += 20;
        });
        const gw = Math.max(64, Math.min(140, t(r.blank).length * 14 + 26));
        const gy = Math.min(y - 15, cB - 34);
        body += `<rect x="16" y="${gy}" width="${gw}" height="26" rx="4" fill="#FFFBEB" stroke="#B45309" stroke-width="1.6"/>`;
        if (solved) {
          body += `<text x="${16 + gw / 2}" y="${gy + 18}" font-size="15" font-weight="800" text-anchor="middle" fill="#7C2D12">${esc(t(r.slips[got]))}</text>`;
        } else {
          body += `<text x="${16 + gw / 2}" y="${gy + 18}" font-size="14" font-weight="700" text-anchor="middle" fill="#B45309">? ? ?</text>`;
        }
        const afterLines = wrap(t(r.after), 22);
        let ax = 16 + gw + 6, ay = gy + 18;
        afterLines.forEach((ln, k) => {
          if (k === 0 && ax + ln.length * 8.4 < W - 18) {
            body += `<text x="${ax}" y="${ay}" font-size="15" font-weight="700" fill="#1C1B1A">${esc(ln)}</text>`;
          } else {
            ay += 19;
            body += `<text x="16" y="${ay}" font-size="15" font-weight="700" fill="#1C1B1A">${esc(ln)}</text>`;
          }
        });

        // the three slips, under the line
        const sy = 134, sh = 46, sw = (W - 26) / 3;
        r.slips.forEach((s, j) => {
          const sx = 8 + j * (sw + 5);
          const on = solved && got === j;
          const cls = 'gp-tap' + (bad === 'slip:' + j ? ' gp-bad' : '');
          body += `<g class="${cls}" data-key="slip:${j}" role="button" tabindex="0" aria-label="${esc(t(s))}">`;
          body += `<rect x="${sx}" y="${sy + 2}" width="${sw}" height="${sh}" rx="6" fill="#D9CBB2"/>`;
          body += `<rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="6" fill="${on ? '#FEF3C7' : '#FFFDF7'}" stroke="${on ? '#B45309' : '#C9BFA8'}" stroke-width="${on ? 2 : 1.4}"/>`;
          const wl = wrap(t(s), 13).slice(0, 2);
          wl.forEach((ln, q) => {
            body += `<text x="${sx + sw / 2}" y="${sy + 24 + q * 16 - (wl.length - 1) * 8}" font-size="15" font-weight="800" text-anchor="middle" fill="${on ? '#7C2D12' : '#3F3A33'}">${esc(ln)}</text>`;
          });
          body += '</g>';
        });

        // the plate, and the next key inside it
        const py = 186;
        body += `<rect x="4" y="${py}" width="${W - 8}" height="62" rx="6" fill="#FFFBEB" stroke="#D9A63B" stroke-width="1.2"/>`;
        if (plate) {
          wrap(plate, 46).slice(0, 2).forEach((ln, q) => {
            body += `<text x="${W / 2}" y="${py + 18 + q * 16}" font-size="15" font-weight="700" text-anchor="middle" fill="#7A4A0B">${esc(ln)}</text>`;
          });
        } else {
          body += `<text x="${W / 2}" y="${py + 22}" font-size="14" font-weight="700" text-anchor="middle" fill="#7A4A0B">${esc(t(T('read the line, then tap the slip that fits', 'पंक्ति पढ़ो, फिर वह पर्ची छुओ जो फ़िट बैठे')))}</text>`;
        }
        if (solved && i < m.rounds.length - 1) {
          body += `<g class="gp-tap" data-key="next" role="button" tabindex="0" aria-label="${esc(t(T('Next line', 'अगली पंक्ति')))}">`;
          body += `<rect x="${W - 140}" y="${py + 34}" width="128" height="24" rx="6" fill="#7C2D12"/>`;
          body += `<text x="${W - 76}" y="${py + 51}" font-size="15" font-weight="800" text-anchor="middle" fill="#FFFDF7">${esc(t(T('Next line', 'अगली पंक्ति')))} &#8594;</text>`;
          body += '</g>';
        } else if (solved) {
          body += `<text x="${W / 2}" y="${py + 55}" font-size="15" font-weight="800" text-anchor="middle" fill="#0F766E">${esc(t(T('The poem reads whole again.', 'कविता फिर से पूरी पढ़ी जाती है।')))}</text>`;
        }
        svg.innerHTML = body;
      }

      function tap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const key = g.getAttribute('data-key');
        if (!api.allowed(key)) { api.nudge(key); return; }
        const r = m.rounds[i];
        if (!r) return;
        if (key === 'next') {
          if (filled[r.id] === undefined) return;
          plate = null;
          bad = '';
          i++;
          api.emit('next');
          draw();
          return;
        }
        if (filled[r.id] !== undefined) return;
        const j = +key.split(':')[1];
        if (j === r.answer) {
          filled[r.id] = j;
          bad = '';
          plate = t(r.why);
          api.record(t(T('Filled: ', 'भरा: ')) + t(r.slips[j]));
          api.emit('filled:' + r.id);
          draw();
          if (i === m.rounds.length - 1) { api.emit('done'); api.celebrate(); }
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
        state() { return { at: i, filled: Object.keys(filled) }; },
      };
    },
  });
})();
