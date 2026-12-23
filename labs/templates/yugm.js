// NetCyberAI Labs: शब्द-युग्म. Two words written as one pair take the योजक चिह्न between them and
// nothing else: the pair reads tight, अच्छा-बुरा, not अच्छा- बुरा. The interaction is the placement,
// because the placement is the whole lesson. Config: { pairs: [{ id, a:{en,hi}, b:{en,hi} }] } (2-4)
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const W = 370, H = 421;

  NCA_T.register({
    id: 'yugm',
    meta: {
      colour: '#0F766E',
      tier: 'easy',
      name: { en: 'Word pairs', hi: 'शब्द-युग्म' },
      about: { en: 'Two words become one pair when the joining line goes between them and the pair is written tight.',
               hi: 'दो शब्द तब एक जोड़ा बनते हैं जब बीच में योजक चिह्न आता है और जोड़ा जुड़कर लिखा जाता है।' },
      subjects: 'hindi',
      config: '{ pairs: [{ id, a:{en,hi}, b:{en,hi} }] } (2-4)',
      targets: ['reset', 'slot:<id>', 'word:<id>'],
      events: ['joined:right', 'joined:wrong', 'done', 'reset'],
      notes: 'Tap the slot between the two words to put the joining line in. Tapping a word instead shows that the line belongs between them, not inside one.',
    },
    css: `
.yg-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.yg-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.yg-tap { cursor: pointer; }
.yg-tap text { pointer-events: none; }
@keyframes ygshake { 0%,100%{transform:translateX(0)} 25%{transform:translateX(-4px)} 75%{transform:translateX(4px)} }
.yg-shake { animation: ygshake .3s ease-in-out; }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (!Array.isArray(c.pairs) || c.pairs.length < 2 || c.pairs.length > 4) { e.push('pairs: 2 to 4'); return e; }
      const ids = new Set();
      c.pairs.forEach((p, i) => {
        const w = 'pair ' + (i + 1);
        if (!p || typeof p !== 'object') { e.push(w + ': must be an object'); return; }
        if (!p.id || !/^[A-Za-z0-9_-]{1,24}$/.test(p.id)) e.push(w + ': id: letters, digits, - and _ only');
        else if (ids.has(p.id)) e.push(w + ': duplicate id ' + p.id); else ids.add(p.id);
        if (!p.a || !p.a.en || !p.a.hi) e.push(w + ': a needs en and hi');
        else if (String(p.a.hi).length > 12) e.push(w + ': the first word is longer than a slot holds (12 characters)');
        if (!p.b || !p.b.en || !p.b.hi) e.push(w + ': b needs en and hi');
        else if (String(p.b.hi).length > 12) e.push(w + ': the second word is longer than a slot holds (12 characters)');
      });
      return e;
    },

    keys(config) {
      const ids = ((config || {}).pairs || []).map((p) => (p && p.id) || 'x');
      return {
        targets: ['reset', ...ids.map((id) => 'slot:' + id), ...ids.map((id) => 'word:' + id)],
        events: ['joined:right', 'joined:wrong', 'done', 'reset'],
      };
    },

    demo: {
      pairs: [
        { id: 'achha', a: { en: 'अच्छा', hi: 'अच्छा' }, b: { en: 'बुरा', hi: 'बुरा' } },
        { id: 'chhota', a: { en: 'छोटा', hi: 'छोटा' }, b: { en: 'बड़ा', hi: 'बड़ा' } },
        { id: 'amir', a: { en: 'अमीर', hi: 'अमीर' }, b: { en: 'गरीब', hi: 'गरीब' } },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const pairs = Array.isArray(c.pairs) ? c.pairs : [];
      const calm = reducedMotion();
      const T = (o) => esc(api.t(o));
      const joined = new Set();
      let said = null;
      let shake = null;

      function row(p, y, on) {
        const isIn = joined.has(p.id);
        const cls = 'yg-tap' + (shake === p.id ? ' yg-shake' : '');
        let s = '<g class="' + cls + '" data-key="slot:' + p.id + '" role="button" tabindex="0" aria-label="' + esc(api.t(p.a) + '-' + api.t(p.b)) + '">';
        s += '<rect x="14" y="' + y + '" width="342" height="70" rx="12" fill="' + (isIn ? '#E4F3EA' : '#FFFDF9') + '" stroke="' + (isIn ? '#0F766E' : '#CFC4AC') + '" stroke-width="' + (isIn ? 2.2 : 1.4) + '"/>';
        if (isIn) {
          // the pair as it must read: two words, one line, nothing between them but the joiner
          s += '<text x="185" y="' + (y + 42) + '" font-size="22" font-weight="800" text-anchor="middle" fill="#14342B">' + esc(p.a.hi + '-' + p.b.hi) + '</text>';
          s += '<path d="M300 ' + (y + 34) + ' l5 5 l9 -11" stroke="#0F766E" stroke-width="2.4" fill="none"/>';
        } else {
          s += '<text x="96" y="' + (y + 42) + '" font-size="20" font-weight="700" text-anchor="middle" fill="#2A2115">' + esc(p.a.hi) + '</text>';
          s += '<text x="274" y="' + (y + 42) + '" font-size="20" font-weight="700" text-anchor="middle" fill="#2A2115">' + esc(p.b.hi) + '</text>';
          s += '<rect x="170" y="' + (y + 22) + '" width="30" height="26" rx="6" fill="' + (on ? '#FBF1D3' : '#F1EBDD') + '" stroke="#B08A4F" stroke-width="1.6" stroke-dasharray="4 3"/>';
          s += '<text x="185" y="' + (y + 41) + '" font-size="17" font-weight="800" text-anchor="middle" fill="#8A7355">-</text>';
        }
        s += '</g>';
        // the two words are also their own tap targets, so a child who taps a word is told where the line goes
        if (!isIn) {
          s += '<g class="yg-tap" data-key="word:' + p.id + '" role="button" tabindex="0" aria-label="' + esc(api.t(p.a)) + '"><rect x="16" y="' + (y + 8) + '" width="160" height="54" fill="transparent"/></g>';
          s += '<g class="yg-tap" data-key="word:' + p.id + '" role="button" tabindex="0" aria-label="' + esc(api.t(p.b)) + '"><rect x="194" y="' + (y + 8) + '" width="160" height="54" fill="transparent"/></g>';
        }
        return s;
      }

      function render() {
        const done = joined.size >= pairs.length;
        const step = 86;
        const top = 92;
        let body = '';
        pairs.forEach((p, i) => { body += row(p, top + i * step, said && said.id === p.id); });
        const note = done
          ? { en: 'every pair is written tight, with the line between the words', hi: 'हर जोड़ा जुड़कर लिखा है, लकीर दोनों शब्दों के बीच है' }
          : (said && said.text) || { en: 'Tap the space between the two words to put the line in.', hi: 'दोनों शब्दों के बीच की जगह छुओ और लकीर रखो।' };
        const noteLines = wrapLines(api.t(note), 330, 15);
        root.innerHTML = '<div class="yg-wrap"><svg class="yg-stage" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">'
          + '<rect width="' + W + '" height="' + H + '" fill="#EFF6F3"/>'
          + '<rect x="0" y="0" width="' + W + '" height="26" fill="#D7E9E2"/>'
          + '<g transform="translate(5,0)">'
          + '<text x="12" y="19" font-size="15" font-weight="700" fill="#0B4A3F">' + T(done ? { en: 'all pairs joined', hi: 'सारे जोड़े जुड़ गए' } : { en: 'pairs joined ' + joined.size + ' of ' + pairs.length, hi: 'जोड़े ' + joined.size + ' / ' + pairs.length }) + '</text>'
          + '<g class="yg-tap" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से' })) + '">'
          + '<rect x="280" y="0" width="76" height="26" rx="8" fill="#FFFDF9" stroke="#B7CFC2" stroke-width="1.2"/>'
          + '<text x="318" y="19" font-size="15" font-weight="700" text-anchor="middle" fill="#0B4A3F">' + T({ en: 'again', hi: 'फिर से' }) + '</text></g>'
          + wrapLines(api.t({ en: 'the joining line goes between the two words', hi: 'योजक चिह्न दोनों शब्दों के बीच जाता है' }), 340, 15).slice(0, 2).map((ln, i) => '<text x="180" y="' + (50 + i * 18) + '" font-size="15" font-weight="700" text-anchor="middle" fill="#0B4A3F">' + esc(ln) + '</text>').join('')
          + body
          + '<rect x="14" y="' + (H - 52) + '" width="342" height="40" rx="10" fill="#FFFDF9" stroke="#B7CFC2" stroke-width="1.2"/>'
          + noteLines.map((ln, i) => '<text x="185" y="' + (H - 34 + i * 17) + '" font-size="15" font-weight="700" text-anchor="middle" fill="#1F4A3D">' + esc(ln) + '</text>').join('')
          + '</g></svg></div>';
      }

      function wrapLines(s, width, fs) {
        const out = [];
        let line = '';
        String(s).split(' ').forEach((w) => {
          const nx = line ? line + ' ' + w : w;
          if (nx.length * fs * 0.58 > width && line) { out.push(line); line = w; } else line = nx;
        });
        if (line) out.push(line);
        return out.slice(0, 2);
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reset') { joined.clear(); said = null; shake = null; render(); api.emit('reset'); return; }
        if (key.startsWith('word:')) {
          const id = key.slice(5);
          const p = pairs.find((x) => x.id === id);
          if (!p) return;
          shake = id; said = { id: id, text: { en: 'The line goes between the words, not inside one.', hi: 'लकीर शब्दों के बीच जाती है, किसी शब्द के अंदर नहीं।' } };
          render(); api.emit('joined:wrong');
          api.record(api.t({ en: 'Tapped a word instead of the space between', hi: 'जगह की जगह शब्द छुआ' }));
          if (!calm) shake = null;
          return;
        }
        if (key.startsWith('slot:')) {
          const id = key.slice(5);
          const p = pairs.find((x) => x.id === id);
          if (!p || joined.has(id)) return;
          joined.add(id); said = null; shake = null; render();
          api.emit('joined:right');
          api.record(api.t({ en: 'Joined a word pair with the योजक चिह्न', hi: 'शब्द-युग्म योजक चिह्न से जोड़ा' }));
          if (joined.size >= pairs.length) { api.celebrate(); api.emit('done'); }
        }
      });

      render();
      return { destroy() {}, state: () => ({ joined: Array.from(joined) }) };
    },
  });
})();
