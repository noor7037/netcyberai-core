// Template: Poem line. A poem is pinned on a card, one line to a row, and the child taps the words that belong
// together. In 'rhyme' mode the pairs are the end words that rhyme: tapping the two words of a pair draws the arc
// between them and writes the pair's letter in the margin, so the rhyme scheme is built rather than told. In 'start'
// mode the group is the words that begin with the same consonant sound, which is alliteration, and the shared letter
// is stamped beside them. The pattern is computed from the words the child taps, never typed.
// Config: { mode: 'rhyme'|'start', ask: {en,hi},
//           stanzas: [{ id, lines: [{ id, text }], groups: [{ id, words: [[lineIdx, wordIdx], ...], letter?: 'b',
//                       why: {en,hi} }] }] }
(function () {
  const { esc } = window.NCA_LIB;
  const T = (en, hi) => ({ en, hi });
  const isText = (x) => x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && x.en.trim() && x.hi.trim();
  const ID_RE = /^[A-Za-z0-9_-]{1,32}$/;
  const MODES = ['rhyme', 'start'];

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['mode', 'ask', 'stanzas'].includes(k)) e.push('unknown key: ' + k); });
    if (!MODES.includes(c.mode)) e.push("mode: 'rhyme' or 'start'");
    if (!isText(c.ask)) e.push('ask: needs {en, hi}');
    const st = c.stanzas;
    if (!Array.isArray(st) || st.length < 1 || st.length > 3) { e.push('stanzas: 1 to 3'); return { errors: e, m: null }; }
    st.forEach((s, si) => {
      const w = 'stanzas[' + si + ']';
      if (!s || typeof s !== 'object') { e.push(w + ': an object'); return; }
      Object.keys(s).forEach((k) => { if (!['id', 'lines', 'groups'].includes(k)) e.push(w + ': unknown key ' + k); });
      if (typeof s.id !== 'string' || !ID_RE.test(s.id)) e.push(w + ': id must be letters, digits, - or _');
      const lines = s.lines;
      if (!Array.isArray(lines) || lines.length < 2 || lines.length > 6) { e.push(w + ': lines 2 to 6'); return; }
      lines.forEach((l, li) => {
        if (!l || typeof l.id !== 'string' || !ID_RE.test(l.id)) e.push(w + '.lines[' + li + ']: needs an id');
        if (!isText(l.text)) e.push(w + '.lines[' + li + '].text: needs {en, hi}');
      });
      const gs = s.groups;
      if (!Array.isArray(gs) || gs.length < 1 || gs.length > 4) { e.push(w + ': groups 1 to 4'); return; }
      gs.forEach((g, gi) => {
        const gw = w + '.groups[' + gi + ']';
        if (!g || typeof g.id !== 'string' || !ID_RE.test(g.id)) e.push(gw + ': needs an id');
        if (!isText(g.why)) e.push(gw + '.why: needs {en, hi}');
        if (c.mode === 'start' && !/^[a-zA-Z]$/.test(String(g.letter || ''))) e.push(gw + '.letter: one letter for alliteration');
        if (!Array.isArray(g.words) || g.words.length < 2) { e.push(gw + ': needs at least two words'); return; }
        g.words.forEach((wp, wi) => {
          if (!Array.isArray(wp) || wp.length !== 2) { e.push(gw + '.words[' + wi + ']: [line, word]'); return; }
          const [li, wi2] = wp;
          if (!Number.isInteger(li) || !lines[li]) { e.push(gw + '.words[' + wi + ']: line ' + li + ' does not exist'); return; }
          const count = String((lines[li].text || {}).en || '').split(/\s+/).filter(Boolean).length;
          if (!Number.isInteger(wi2) || wi2 < 0 || wi2 >= count) e.push(gw + '.words[' + wi + ']: word ' + wi2 + ' is past the end of line ' + li + ' (' + count + ' words)');
        });
      });
    });
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { mode: c.mode, ask: c.ask, stanzas: st } };
  }

  const CSS = `
.pl-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; }
.pl-stage { width: 100%; flex: 1 1 0; height: 0; min-height: 0; display: block; }
.pl-tap { cursor: pointer; }
/* no pointer-events:none on the tap children: the handler resolves with closest([data-key]), and
   making the children transparent left the <g> with no painted area, so every tap fell through to the root svg. */
.pl-bad { animation: pl-bad .4s ease-in-out 1; transform-box: fill-box; transform-origin: center; }
@keyframes pl-bad { 0%,100% { transform: translateX(0); } 30% { transform: translateX(-4px); } 70% { transform: translateX(4px); } }
.pl-pop { animation: pl-pop .4s cubic-bezier(.3,1.4,.5,1) 1; transform-box: fill-box; transform-origin: center; }
@keyframes pl-pop { 0% { transform: scale(.8); opacity: .3; } 100% { transform: scale(1); opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .pl-bad, .pl-pop { animation: none; } }
`;

  NCA_T.register({
    id: 'poemline',
    meta: {
      colour: '#7C2D12',
      tier: 'medium',
      name: { en: 'Poem line', hi: 'कविता की पंक्ति' },
      about: { en: 'A poem on a card. Tap the words that belong together: in rhyme mode the two line-end words that rhyme, and the arc between them builds the rhyme scheme; in start mode the words that begin with the same sound, and the shared letter is stamped beside them.', hi: 'कार्ड पर कविता। जो शब्द साथ जाते हैं उन्हें छुओ: rhyme में पंक्ति के अंत के दो तुक वाले शब्द, और उनके बीच का चाप तुक की योजना बनाता है; start में एक ही आवाज़ से शुरू होने वाले शब्द, और वह अक्षर उनके पास ठप्पा बनकर आता है।' },
      subjects: 'english 4-8 (rhyme, rhyme scheme, alliteration)',
      config: "{ mode:'rhyme'|'start', ask, stanzas:[{ id, lines:[{id,text}], groups:[{ id, words:[[line,word]], letter?, why }] }] }",
      targets: ['word:<line>:<word>'],
      events: ['picked:<line>:<word>', '<stanza>:picked:<line>:<word>', 'found:<groupId>', '<stanza>:found:<groupId>', 'missed', 'done'],
      notes: 'Every word on the card is drawn from the stanza lines in config, and a group is only marked when the child has tapped exactly its own words, so an arc can never join words that do not rhyme.',
    },
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys(c) {
      const targets = [], events = [];
      ((c && Array.isArray(c.stanzas)) ? c.stanzas : []).forEach((s, si) => {
        const pre = (c.stanzas.length > 1 ? s.id + ':' : '');
        ((s && Array.isArray(s.lines)) ? s.lines : []).forEach((l, li) => {
          String((l.text || {}).en || '').split(/\s+/).filter(Boolean).forEach((w, wi) => targets.push(pre + 'word:' + li + ':' + wi));
        });
        ((s && Array.isArray(s.groups)) ? s.groups : []).forEach((g) => events.push(pre + 'found:' + g.id));
      });
      return { targets, events: events.concat(['picked:*'], events.map((e) => e.replace('found:', 'picked:')), ['missed', 'done']) };
    },
    demo: {
      mode: 'rhyme',
      ask: T('Tap the two line-end words that rhyme.', 'पंक्ति के अंत के दो तुक वाले शब्द छुओ।'),
      stanzas: [{
        id: 's1',
        lines: [{ id: 'l1', text: T('Mr Raven was perched upon a limb', 'Mr Raven एक डाल पर बैठा था') },
                { id: 'l2', text: T('And Reynard the Fox looked up at him', 'और लोमड़ी Reynard ने ऊपर उसकी ओर देखा') }],
        groups: [{ id: 'g1', words: [[0, 6], [1, 7]], why: T('limb and him end with the same sound.', 'limb और him का अंत एक जैसी आवाज़ से होता है।') }],
      }],
    },
    mount(root, config, api) {
      const t = (x) => api.t(x);
      const m = analyse(config).m;
      let si = 0;                        // which stanza is on the card
      let picked = [];                   // ["line:word", ...] tapped so far in this stanza
      let found = {};                    // groupId -> true, per stanza (reset on advance)
      let bad = '';
      let note = '';
      let dead = false;
      let timer = 0;

      root.innerHTML = '<div class="pl-wrap"><svg class="pl-stage" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg></div>';
      const wrapEl = root.querySelector('.pl-wrap');
      const svg = root.querySelector('svg');

      const cur = () => m.stanzas[si];
      const keyOf = (li, wi) => li + ':' + wi;
      const wcache = {};
      let meter = null;
      function wordW(wd, fs, weight) {
        const ck = fs + '|' + weight + '|' + wd;
        if (wcache[ck] != null) return wcache[ck];
        if (!meter) {
          meter = document.createElementNS('http://www.w3.org/2000/svg', 'text');
          meter.setAttribute('fill', '#000');
          meter.setAttribute('x', '-500');
          meter.setAttribute('y', '-500');
          svg.appendChild(meter);
        }
        meter.setAttribute('font-size', String(fs));
        meter.setAttribute('font-weight', String(weight));
        meter.textContent = wd;
        let w = 0;
        try { w = meter.getBBox().width; } catch (e) { w = 0; }
        if (!w) w = wd.length * fs * 0.6;
        wcache[ck] = w;
        return w;
      }

      function draw() {
        if (dead) return;
        const W = 370, H = 421;   // fixed design window: the embed's phone stage, never the measured box
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        const st = cur();
        const askH = 40, cardTop = askH + 8, cardBot = H - 34;
        const lines = st.lines;
        const n = lines.length;
        const rowH = Math.min(66, Math.max(26, Math.round((cardBot - cardTop - 26) / n)));
        const used = (n - 1) * rowH;
        const padTop = Math.max(0, Math.round(((cardBot - cardTop - 26) - used) / 2) - 6);
        const fs = 13.5;

        let body = '<style>svg>rect,svg>text,svg>path,svg>circle{pointer-events:none}</style>';
        body += `<rect x="8" y="4" width="${W - 16}" height="${askH - 6}" rx="8" fill="#FEF3C7" stroke="#D9A63B" stroke-width="1.2"/>`;
        wrapText(t(m.ask), 50).slice(0, 2).forEach((ln, i) => {
          body += `<text x="${W / 2}" y="${18 + i * 13}" font-size="10.5" font-weight="700" text-anchor="middle" fill="#7A4A0B">${esc(ln)}</text>`;
        });

        // the card the poem is pinned to
        body += `<rect x="10" y="${cardTop + 3}" width="${W - 20}" height="${cardBot - cardTop}" rx="6" fill="#E7DCC4"/>`;
        body += `<rect x="8" y="${cardTop}" width="${W - 20}" height="${cardBot - cardTop}" rx="6" fill="#FFFDF7" stroke="#D9CBB2" stroke-width="1"/>`;

        const foundLetters = {};
        Object.keys(found).forEach((gid, i) => { foundLetters[gid] = String.fromCharCode(65 + i); });

        const pre = (m.stanzas.length > 1 && st.id) ? st.id + ':' : '';
        lines.forEach((l, li) => {
          const words = String(l.text.en).split(/\s+/).filter(Boolean);
          const y = cardTop + 26 + padTop + li * rowH;
          const gloss = api.lang() === 'hi' && l.text.hi && l.text.hi !== l.text.en ? String(l.text.hi) : '';
          if (gloss) body += `<text x="18" y="${(y + 13).toFixed(1)}" font-size="10.5" font-weight="600" fill="#6B5B45">${esc(gloss.length > 46 ? gloss.slice(0, 45) + '…' : gloss)}</text>`;
          let x = 18;
          words.forEach((wd, wi) => {
            const key = keyOf(li, wi);
            const on = picked.indexOf(key) >= 0;
            const inFound = Object.keys(found).some((gid) => st.groups.find((g) => g.id === gid).words.some(([a, b]) => a === li && b === wi));
            const wpx = Math.max(4, wordW(wd, fs, inFound || on ? 800 : 600));
            const cls = 'pl-tap' + (bad === key ? ' pl-bad' : '');
            body += `<g class="${cls}" data-key="${pre}word:${li}:${wi}" role="button" tabindex="0" aria-label="${esc(wd)}">`;
            body += `<rect x="${(x - 3).toFixed(1)}" y="${y - 12}" width="${(wpx + 6).toFixed(1)}" height="17" rx="3" fill="${inFound ? '#DCFCE7' : on ? '#FDE68A' : 'transparent'}"/>`;
            body += `<text x="${x.toFixed(1)}" y="${y}" font-size="${fs}" font-weight="${inFound || on ? 800 : 600}" fill="#1C1B1A">${esc(wd)}</text>`;
            body += '</g>';
            x += wpx + 5;
          });
          // a dot under the last word of every line: the place the beat and the rhyme land
          const lastX = x - 5;
          body += `<circle cx="${(lastX - 4).toFixed(1)}" cy="${y + 6}" r="2" fill="#C9BFA8"/>`;
        });

        // the arcs, drawn only for the pairs the child has found
        Object.keys(found).forEach((gid) => {
          const g = st.groups.find((x) => x.id === gid);
          if (!g || g.words.length !== 2) return;
          const [a, b] = g.words;
          const ya = cardTop + 26 + padTop + a[0] * rowH + 8, yb = cardTop + 26 + padTop + b[0] * rowH + 8;
          const ax = 18 + lineEndX(a[0], a[1], lines, fs), bx = 18 + lineEndX(b[0], b[1], lines, fs);
          const midY = (ya + yb) / 2 + 14;
          body += `<path class="pl-pop" d="M${ax.toFixed(1)} ${ya.toFixed(1)} Q${((ax + bx) / 2).toFixed(1)} ${(midY + 18).toFixed(1)} ${bx.toFixed(1)} ${yb.toFixed(1)}" fill="none" stroke="#0F766E" stroke-width="1.8"/>`;
          body += `<text x="${((ax + bx) / 2).toFixed(1)}" y="${(midY + 30).toFixed(1)}" font-size="12" font-weight="800" text-anchor="middle" fill="#0F766E">${foundLetters[gid]}</text>`;
        });

        // alliteration: the shared letter, stamped beside the words the child found
        if (m.mode === 'start') {
          Object.keys(found).forEach((gid) => {
            const g = st.groups.find((x) => x.id === gid);
            body += `<text x="${W - 26}" y="${cardTop + 26}" font-size="16" font-weight="800" fill="#7C2D12">${esc(String(g.letter || ''))}</text>`;
          });
        }

        if (note) {
          wrapText(note, 54).slice(0, 2).forEach((ln, i) => {
            body += `<text x="${W / 2}" y="${H - 24 + i * 12}" font-size="10.5" font-weight="700" text-anchor="middle" fill="#0F766E">${esc(ln)}</text>`;
          });
        }
        body += `<text x="${W - 16}" y="${H - 6}" font-size="9.5" font-weight="700" text-anchor="end" fill="#8A6A38">${esc(t(T('stanza ', 'छंद ')) + (si + 1) + ' / ' + m.stanzas.length)}</text>`;
        svg.innerHTML = body;
      }

      function lineEndX(li, wi, lines, fs) {
        const words = String(lines[li].text.en).split(/\s+/).filter(Boolean);
        let x = 0;
        for (let k = 0; k < wi; k++) x += Math.max(14, words[k].length * fs * 0.56) + 5;
        return x + Math.max(14, words[wi].length * fs * 0.56) / 2;
      }

      function wrapText(text, max) {
        const out = [];
        String(text).split(/\s+/).filter(Boolean).forEach((w) => {
          if (!out.length) { out.push(w); return; }
          const last = out[out.length - 1];
          if ((last + ' ' + w).length <= max) out[out.length - 1] = last + ' ' + w;
          else out.push(w);
        });
        return out;
      }

      function tap(key) {
        const [li, wi] = key.split(':').map(Number);
        const st = cur();
        const mine = st.groups.find((g) => g.words.some(([a, b]) => a === li && b === wi));
        if (!mine) { bad = key; api.emit('missed'); api.nudge('word:' + key); draw(); clearTimeout(timer); timer = setTimeout(() => { if (!dead) { bad = ''; picked = []; draw(); } }, 500); return; }
        if (picked.indexOf(key) >= 0) picked = picked.filter((k) => k !== key);
        else picked = picked.concat([key]);
        // every tap says something: the step contract can then assert each word, not just a finished group
        { const pre0 = (m.stanzas.length > 1 && st.id) ? st.id + ':' : '';
          api.emit(pre0 + 'picked:' + key); }
        const want = mine.words.map(([a, b]) => keyOf(a, b)).sort().join('|');
        const have = picked.slice().sort().join('|');
        if (want === have) {
          found[mine.id] = true;
          note = t(mine.why);
          api.record(T('Found: ', 'मिला: ') + mine.words.map(([a, b]) => String(st.lines[a].text.en).split(/\s+/)[b]).join(' + '));
          const pre = (m.stanzas.length > 1 && st.id) ? st.id + ':' : '';
          api.emit(pre + 'found:' + mine.id);
          picked = [];
          draw();
          if (Object.keys(found).length === st.groups.length) {
            clearTimeout(timer);
            timer = setTimeout(() => {
              if (dead) return;
              if (si < m.stanzas.length - 1) { si++; found = {}; picked = []; note = ''; draw(); }
              else { api.emit('done'); api.celebrate(); }
            }, 1200);
          }
        } else {
          note = '';
          draw();
        }
      }

      function onTap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.getAttribute('data-key');
        // a stanza-prefixed key (s1:word:0:6) is what draw() emits when a lab has more than one
        // stanza, and keys() declares the same shape; tap only needs the line:word tail
        const at = k.indexOf('word:');
        if (at >= 0) tap(k.slice(at + 5));
      }

      svg.addEventListener('click', onTap);
      svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(e); } });
      const ro = new ResizeObserver(() => draw());
      ro.observe(wrapEl);
      draw();

      return {
        destroy() { dead = true; clearTimeout(timer); ro.disconnect(); svg.removeEventListener('click', onTap); },
        state() { return { stanza: si, found: Object.keys(found) }; },
      };
    },
  });
})();
