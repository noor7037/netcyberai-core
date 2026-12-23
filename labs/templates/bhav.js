// NetCyberAI Labs: पंक्ति और मतलब. The poem hangs on the wall chart, one line to a strip. A paper slip asks what one
// line means; the child finds that line on the chart and taps it, and the line it was is shown lit with the meaning
// under it. The slip's words are the meaning from the config, so the question and the line cannot drift apart.
// Config: { lines: [{ id, text: {en,hi}, meaning: {en,hi} }] }  3 to 5 lines
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const isT = (x) => !!x && typeof x === 'object' && typeof x.en === 'string' && x.en.trim() && typeof x.hi === 'string' && x.hi.trim();
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  function order(n, seed) {
    let a = seed >>> 0;
    const rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const p = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    return p;
  }
  function wrap(text, maxW, fs) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    const out = []; let line = '';
    words.forEach((w) => {
      const next = line ? line + ' ' + w : w;
      if (next.length * fs * 0.62 > maxW && line) { out.push(line); line = w; } else line = next;
    });
    if (line) out.push(line);
    return out.slice(0, 4);
  }

  NCA_T.register({
    id: 'bhav',
    meta: {
      colour: '#0369A1',
      tier: 'easy',
      name: { en: 'Which line says it', hi: 'कौन-सी पंक्ति कहती है' },
      about: { en: 'The poem hangs on the wall chart. A slip says what one line means; find that line on the chart and tap it.', hi: 'कविता दीवार के चार्ट पर टँगी है। एक पर्ची बताती है कि किसी एक पंक्ति का मतलब क्या है; वह पंक्ति चार्ट पर ढूँढो और छुओ।' },
      subjects: 'hindi 4-8 (भावार्थ, पंक्तियों की समझ)',
      config: '{ lines: [{ id, text: {en,hi}, meaning: {en,hi} }] }  3 to 5 lines',
      targets: ['reset', 'line:<id>'],
      events: ['found:right', 'found:wrong', 'done', 'reset'],
      notes: 'The meaning asked for is the meaning of exactly one line, and that line is lit with its own words; the chart is shuffled by code and the ask order starts at a per-lab offset, so neither the chart order nor the ask sequence gives the answer away.',
    },
    css: `
.bv-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.bv-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.bv-tap { cursor: pointer; }
.bv-tap text { pointer-events: none; }
.bv-shake { animation: bv-shake .34s ease-in-out 1; }
@keyframes bv-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
@media (prefers-reduced-motion: reduce) { .bv-shake { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (!Array.isArray(c.lines) || c.lines.length < 3 || c.lines.length > 5) { e.push('lines: 3 to 5'); return e; }
      const ids = new Set();
      c.lines.forEach((l, i) => {
        const w = 'line ' + (i + 1);
        if (!l || typeof l !== 'object') { e.push(w + ': must be an object'); return; }
        if (!l.id || !/^[A-Za-z0-9_-]{1,24}$/.test(l.id)) e.push(w + ': id: letters, digits, - and _ only');
        else if (ids.has(l.id)) e.push(w + ': duplicate id ' + l.id); else ids.add(l.id);
        if (!isT(l.text)) e.push(w + ': text needs en and hi');
        else if (String(l.text.hi).length > 42) e.push(w + ': the line is too long for its strip (42 characters)');
        if (!isT(l.meaning)) e.push(w + ': meaning needs en and hi');
        else if (wrap(l.meaning.hi, 330, 15).length > 3) e.push(w + ': the meaning is too long for the slip (three lines at most at 15px)');
      });
      return e;
    },

    keys(config) {
      const ids = ((config || {}).lines || []).map((l) => (l && l.id) || 'x');
      return { targets: ['reset', ...ids.map((id) => 'line:' + id)], events: ['found:right', 'found:wrong', 'done', 'reset'] };
    },

    demo: {
      lines: [
        { id: 'l1', text: { en: 'सिंधु-तट के सुनहरे रेतीले', hi: 'सिंधु-तट के सुनहरे रेतीले' }, meaning: { en: 'the golden sands on the bank of the Indus', hi: 'सिंधु नदी के किनारे की सुनहरी रेत' } },
        { id: 'l2', text: { en: 'मेरे देश की धरती सोना उगले', hi: 'मेरे देश की धरती सोना उगले' }, meaning: { en: 'our land grows gold in its fields', hi: 'हमारे देश की धरती खेतों में सोना उगाती है' } },
        { id: 'l3', text: { en: 'जहाँ खेतों में अनाज लहराए', hi: 'जहाँ खेतों में अनाज लहराए' }, meaning: { en: 'where the grain waves in the fields', hi: 'जहाँ खेतों में अनाज हवा में लहराता है' } },
      ],
    },

    mount(root, config, api) {
      const lines = ((config || {}).lines) || [];
      // The chart is shuffled by code so a line never sits where its meaning is asked; the asking order itself is the
      // config's order, so a lab step can name the line it means.
      const showOrder = order(lines.length, hash(lines.map((l) => l.id).join('|')));
      // A stable per-lab start offset: the same lab always asks in the same order, but the order does not
      // begin at config line 0, so a child cannot learn "first ask is the first line" and tap down the chart.
      const askOff = lines.length > 1 ? 1 + hash('ask|' + lines.map((l) => l.id).join('|')) % (lines.length - 1) : 0;
      const askOrder = lines.map((_, i) => (i + askOff) % lines.length);
      let at = 0;
      let lit = null;
      let shake = null;
      let wrong = null;
      const calm = reducedMotion();
      const T = (o) => esc(api.t(o));

      function render() {
        const done = at >= lines.length;
        const line = done ? null : lines[askOrder[at]];
        const q = done ? [] : wrap(api.t(line.meaning), 330, 15);
        const H = 421;
        // The finished chart is the answer sheet: the meaning slip and the bottom bar step aside so every row has room
        // for its own line and the meaning that line gives, one pair per row, nothing left to ask.
        const stripTop = done ? 30 : 30 + 84 + 16;
        const rowH = ((done ? H - 10 : H - 56) - stripTop) / Math.max(1, lines.length);

        let strips = '';
        showOrder.forEach((li, i) => {
          const l = lines[li];
          const y = stripTop + i * rowH;
          const on = lit === l.id;
          const cellH = done ? rowH - 6 : 44;
          const cls = 'bv-tap' + (shake === l.id ? ' bv-shake' : '');
          const mlines = done ? wrap(api.t(l.meaning), 296, 15).slice(0, 3) : [];
          strips += '<g class="' + cls + '" data-key="line:' + l.id + '" role="button" tabindex="0" aria-label="' + esc(api.t(l.text)) + '">'
            + '<rect x="10" y="' + y + '" width="340" height="' + cellH + '" rx="5" fill="' + (on ? '#E3EEF9' : '#FFFDF9') + '" stroke="' + (on ? '#0369A1' : '#CFC4AC') + '" stroke-width="' + (on ? 2 : 1.2) + '"/>'
            + '<circle cx="22" cy="' + (y + (done ? 13 : 8)) + '" r="2.2" fill="' + (on ? '#0369A1' : '#B08A4F') + '"/>'
            + '<text x="34" y="' + (y + (done ? 18 : 27)) + '" font-size="15" font-weight="700" fill="#2A2115">' + esc(l.text.hi) + '</text>'
            + mlines.map((ln, k) => '<text x="34" y="' + (y + 35 + k * 17) + '" font-size="15" font-weight="600" fill="#3F3527">' + esc(ln) + '</text>').join('')
            + (on || done ? '<path d="M330 ' + (y + (done ? cellH / 2 : 21)) + ' l4 4 l7 -8" stroke="#0369A1" stroke-width="2" fill="none"/>' : '')
            + '</g>';
        });

        root.innerHTML = '<div class="bv-wrap"><svg class="bv-stage" viewBox="0 0 370 ' + H + '" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">'
          + '<rect width="370" height="' + H + '" fill="#EEF4F8"/>'
          + '<rect x="0" y="0" width="370" height="26" fill="#D7E6F1"/>'
          + '<g transform="translate(5,0)">'
          + '<text x="12" y="19" font-size="15" font-weight="700" fill="#0B4A6F">' + T(done ? { en: 'all the lines found', hi: 'सारी पंक्तियाँ मिल गईं' } : { en: 'meaning ' + (at + 1) + ' of ' + lines.length, hi: 'मतलब ' + (at + 1) + ' / ' + lines.length }) + '</text>'
          + '<g class="bv-tap" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से' })) + '">'
          + '<rect x="280" y="0" width="76" height="26" rx="8" fill="#FFFDF9" stroke="#B7C6D2" stroke-width="1.2"/>'
          + '<text x="318" y="19" font-size="15" font-weight="700" text-anchor="middle" fill="#0B4A6F">' + T({ en: 'again', hi: 'फिर से' }) + '</text></g>'
          // the meaning slip, pinned at the top, only while there is a meaning to ask for
          + (done ? '' : '<rect x="10" y="30" width="340" height="84" rx="5" fill="#FFFDF9" stroke="#B7C6D2" stroke-width="1.4"/>')
          + (done ? '' : '<circle cx="22" cy="42" r="3.2" fill="#0369A1"/>')
          + (done ? '' : '<text x="30" y="49" font-size="15" font-weight="700" fill="#0B4A6F">' + T({ en: 'this line means:', hi: 'इस पंक्ति का मतलब:' }) + '</text>')
          + (done ? '' : q.slice(0, 3).map((ln, i) => '<text x="18" y="' + (69 + i * 18) + '" font-size="15" font-weight="600" fill="#2A2115">' + esc(ln) + '</text>').join(''))
          // the wall chart
          + (done ? '' : '<text x="180" y="' + (stripTop - 5) + '" font-size="15" font-weight="700" text-anchor="middle" fill="#0B4A6F">' + T({ en: 'the lines, one by one', hi: 'पंक्तियाँ, एक के बाद एक' }) + '</text>')
          + strips
          + (done ? '' : '<rect x="10" y="' + (H - 50) + '" width="340" height="42" rx="6" fill="#FFFDF9" stroke="#B7C6D2" stroke-width="1.2"/>')
          + (done ? '' : '<text x="180" y="' + (H - 24) + '" font-size="15" font-weight="700" text-anchor="middle" fill="#0B4A6F">'
          + T(wrong || (lit ? { en: 'that is the line: tap the chart for the next meaning', hi: 'यही पंक्ति है: अगले मतलब के लिए चार्ट छुओ' } : { en: 'find the line on the chart and tap it', hi: 'चार्ट पर वह पंक्ति ढूँढो और छुओ' }))
          + '</text>')
          + '</g></svg></div>';
      }

      function tap(id) {
        const line = lines[askOrder[at]];
        if (!line) return;
        if (id === line.id) {
          at++;
          lit = id;
          wrong = null;
          render();
          api.emit('found:right');
          api.record(api.t({ en: 'Found the line for a meaning', hi: 'मतलब की पंक्ति मिली' }));
          if (at >= lines.length) { api.celebrate(); api.emit('done'); }
        } else {
          shake = id;
          wrong = { en: 'That line says something else. Read the slip again.', hi: 'वह पंक्ति कुछ और कहती है। पर्ची फिर पढ़ो।' };
          render();
          api.emit('found:wrong');
          api.toast(api.t(wrong));
          setTimeout(() => { shake = null; render(); }, calm ? 0 : 420);
        }
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reset') { at = 0; lit = null; shake = null; wrong = null; render(); api.emit('reset'); return; }
        if (key.indexOf('line:') === 0) tap(key.slice(5));
      });
      root.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const b = e.target.closest && e.target.closest('[data-key]');
        if (!b) return;
        e.preventDefault();
        b.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });

      render();
      return { destroy() {}, state() { return { at, lit }; } };
    },
  });
})();
