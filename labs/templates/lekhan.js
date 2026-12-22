// NetCyberAI Labs: लिखने का ढाँचा. A form of writing (a letter, a news report, a memoir) has parts that come in an
// order. In "order" mode the parts lie on the desk as slips and the child puts them into the page one by one; in
// "find" mode the page is filled and the child taps the part that does the job the question names. The page always
// shows the parts the config gives it, in the config's order.
// Config: { form: {en,hi}, mode: "order"|"find", parts: [{ id, label: {en,hi}, line: {en,hi} }] (4-6),
//           asks?: [{ id, q: {en,hi}, answer: <part id>, why: {en,hi} }] (find mode, 2-4) }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const isT = (x) => !!x && typeof x === 'object' && typeof x.en === 'string' && x.en.trim() && typeof x.hi === 'string' && x.hi.trim();
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  function order(n, seed) {
    let a = seed >>> 0;
    const rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const p = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    for (let k = 0; k < n; k++) if (p[k] === k) { const j = (k + 1) % n; [p[k], p[j]] = [p[j], p[k]]; }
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
    return out.slice(0, 2);
  }

  NCA_T.register({
    id: 'lekhan',
    meta: {
      colour: '#B45309',
      tier: 'medium',
      name: { en: 'The frame of a piece of writing', hi: 'लिखने का ढाँचा' },
      about: { en: 'A letter, a news report and a memoir each have parts that come in an order. Put the parts in place, or find the part that does the job the question names.', hi: 'पत्र, समाचार और संस्मरण के अपने-अपने अंग होते हैं और उनका एक क्रम होता है। अंगों को उनकी जगह रखो, या वह अंग ढूँढो जो सवाल में पूछा काम करता है।' },
      subjects: 'hindi 4-8 (पत्र, समाचार, संस्मरण, आत्मकथा की रचना)',
      config: '{ form: {en,hi}, mode: "order"|"find", parts: [{ id, label, line }] (4-6), asks: [{ id, q, answer, why }] }',
      targets: ['reset', 'part:<id>', 'slot:<id>'],
      events: ['placed:right', 'wrong-order', 'picked:right', 'picked:wrong', 'done', 'reset'],
      notes: 'The slips on the desk are the parts the page needs, shuffled by code; a part placed in the wrong place shakes and goes back, and the page only fills in the config order.',
    },
    css: `
.lk-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.lk-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.lk-tap { cursor: pointer; }
.lk-tap text { pointer-events: none; }
.lk-shake { animation: lk-shake .34s ease-in-out 1; }
@keyframes lk-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
@media (prefers-reduced-motion: reduce) { .lk-shake { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (!isT(c.form)) e.push('form: needs en and hi');
      if (c.mode !== 'order' && c.mode !== 'find') e.push('mode: "order" or "find"');
      const parts = c.parts;
      if (!Array.isArray(parts) || parts.length < 4 || parts.length > 6) { e.push('parts: 4 to 6'); return e; }
      const ids = new Set();
      parts.forEach((p, i) => {
        const w = 'part ' + (i + 1);
        if (!p || typeof p !== 'object') { e.push(w + ': must be an object'); return; }
        if (!p.id || !/^[A-Za-z0-9_-]{1,24}$/.test(p.id)) e.push(w + ': id: letters, digits, - and _ only');
        else if (ids.has(p.id)) e.push(w + ': duplicate id ' + p.id); else ids.add(p.id);
        if (!isT(p.label)) e.push(w + ': label needs en and hi');
        else if (String(p.label.hi).length > 18) e.push(w + ': the label is too long for the slot tag (18 characters)');
        if (!isT(p.line)) e.push(w + ': line needs en and hi');
        else if (wrap(p.line.hi, 268, 11).length > 2) e.push(w + ': the line is too long for the page (two lines at most)');
      });
      if (c.mode === 'find') {
        if (!Array.isArray(c.asks) || c.asks.length < 2 || c.asks.length > 4) e.push('asks: find mode needs 2 to 4 questions');
        (c.asks || []).forEach((a, i) => {
          const w = 'ask ' + (i + 1);
          if (!a || typeof a !== 'object') { e.push(w + ': must be an object'); return; }
          if (!a.id || !/^[A-Za-z0-9_-]{1,24}$/.test(a.id)) e.push(w + ': id: letters, digits, - and _ only');
          if (!isT(a.q)) e.push(w + ': q needs en and hi');
          else if (wrap(a.q.hi, 288, 11.5).length > 2) e.push(w + ': the question is too long for the slip (two lines)');
          if (!ids.has(a.answer)) e.push(w + ': answer must be a part id');
          if (!isT(a.why)) e.push(w + ': why needs en and hi');
        });
      }
      return e;
    },

    keys(config) {
      const c = config || {};
      const ids = (c.parts || []).map((p) => (p && p.id) || 'x');
      if (c.mode === 'find') return { targets: ['reset', ...ids.map((id) => 'slot:' + id)], events: ['picked:right', 'picked:wrong', 'done', 'reset'] };
      return { targets: ['reset', ...ids.map((id) => 'slot:' + id), ...ids.map((id) => 'part:' + id)], events: ['placed:right', 'wrong-order', 'done', 'reset'] };
    },

    demo: {
      form: { en: 'a thank-you letter', hi: 'धन्यवाद का पत्र' },
      mode: 'order',
      parts: [
        { id: 'date', label: { en: 'date', hi: 'तारीख़' }, line: { en: '12 August, Jaipur', hi: '12 अगस्त, जयपुर' } },
        { id: 'call', label: { en: 'greeting', hi: 'संबोधन' }, line: { en: 'Respected Mummy and Papa,', hi: 'आदरणीय मम्मी और पापा,' } },
        { id: 'body', label: { en: 'the main words', hi: 'मुख्य बात' }, line: { en: 'Thank you for teaching me to read.', hi: 'मुझे पढ़ना सिखाने के लिए धन्यवाद।' } },
        { id: 'close', label: { en: 'closing', hi: 'समापन' }, line: { en: 'Your child,', hi: 'आपका बच्चा,' } },
        { id: 'name', label: { en: 'signature', hi: 'हस्ताक्षर' }, line: { en: 'Asha', hi: 'आशा' } },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const parts = Array.isArray(c.parts) ? c.parts : [];
      const asks = Array.isArray(c.asks) ? c.asks : [];
      // A stable per-lab start offset for find mode, never 0: the same lab always asks in the same
      // order, but it does not begin at the first question in the config, so a child cannot learn
      // "the first ask is the first part" and tap down the page without reading.
      const askOff = asks.length > 1 ? 1 + hash('ask|' + asks.map((a) => a.answer).join('|')) % (asks.length - 1) : 0;
      const askOrder = asks.map((_, i) => asks[(i + askOff) % asks.length]);
      const find = c.mode === 'find';
      const perm = order(parts.length, hash(parts.map((p) => p.id).join('|')));
      const calm = reducedMotion();
      const T = (o) => esc(api.t(o));
      let filled = [];          // part ids in page order
      let at = 0;               // ask index (find mode)
      let shake = null;
      let said = null;

      function render() {
        const done = find ? at >= asks.length : filled.length >= parts.length;
        const ask = find && !done ? askOrder[at] : null;
        const askLines = ask ? wrap(api.t(ask.q), 330, 15).slice(0, 2) : [];
        const top = 88;
        const doneOrder = !find && filled.length >= parts.length;
        const rest = find ? [] : parts.filter((p) => !filled.includes(p.id));
        // The desk band is the picture of what is left to place. With nothing left it goes, and the page takes the room:
        // a band labelled "the slips still on the desk" over an empty desk is a picture of something that is not there.
        const deskRows = find || doneOrder ? 0 : Math.ceil(rest.length / 3);
        const deskH = find ? 58 : (doneOrder ? 0 : Math.max(46, deskRows * 34 + 26));
        const H = 421;
        const pageH = H - top - 10 - deskH;
        const slotH = (pageH - 8) / Math.max(1, parts.length);

        // the page: numbered slots, filled in order (order mode) or all filled (find mode)
        let page = '';
        parts.forEach((p, i) => {
          const y = top + 6 + i * slotH;
          const inPage = find || filled[i] === p.id;
          const shown = inPage ? p : null;
          const on = find && said === p.id;
          const cls = 'lk-tap' + (shake === p.id ? ' lk-shake' : '');
          page += '<g class="' + cls + '" data-key="' + (find ? 'slot:' + p.id : 'slot:' + p.id) + '" role="button" tabindex="0" aria-label="' + esc(api.t(p.label)) + '">'
            + '<rect x="10" y="' + y + '" width="340" height="' + (slotH - 6) + '" rx="5" fill="' + (shown ? (on ? '#E4F3EA' : '#FFFDF9') : '#F4F0E6') + '" stroke="' + (shown ? (on ? '#0F766E' : '#CFC4AC') : '#E0D8C6') + '" stroke-width="' + (on ? 2 : 1.2) + '"/>'
            + '<circle cx="26" cy="' + (y + 15) + '" r="10" fill="' + (shown ? '#B45309' : '#DED2B8') + '"/>'
            + '<text x="26" y="' + (y + 20) + '" font-size="14" font-weight="700" text-anchor="middle" fill="#FFFFFF">' + (i + 1) + '</text>';
          if (shown) {
            page += '<text x="44" y="' + (y + 16) + '" font-size="14" font-weight="800" fill="#7A4E00">' + esc(api.t(p.label)) + '</text>'
              + wrap(api.t(p.line), 296, 13).map((ln, j) => '<text x="44" y="' + (y + 32 + j * 16) + '" font-size="13" fill="#2A2115">' + esc(ln) + '</text>').join('');
          } else {
            page += '<text x="44" y="' + (y + 22) + '" font-size="13" fill="#9A938A">' + T({ en: 'this place is still empty', hi: 'यह जगह अभी खाली है' }) + '</text>';
          }
          page += '</g>';
        });

        // the desk: the slips not yet placed, in a fixed shuffled order
        let desk = '';
        if (!find) {
          let x = 12, row = 0;
          perm.forEach((pi) => {
            const p = parts[pi];
            if (filled.includes(p.id)) return;
            const w = Math.min(104, Math.max(96, String(api.t(p.label)).length * 7.2 + 22));
            if (x + w > 348) { row++; x = 12; }
            const y = top + pageH + 24 + row * 34;
            desk += '<g class="lk-tap" data-key="part:' + p.id + '" role="button" tabindex="0" aria-label="' + esc(api.t(p.label)) + '">'
              + '<rect x="' + x + '" y="' + y + '" width="' + w.toFixed(0) + '" height="28" rx="4" fill="#EADFC4" stroke="#B08A4F" stroke-width="1.2"/>'
              + '<text x="' + (x + w / 2).toFixed(0) + '" y="' + (y + 20) + '" font-size="14" font-weight="700" text-anchor="middle" fill="#4A3418">' + esc(api.t(p.label)) + '</text></g>';
            x += w + 8;
          });
        }

        const bandTop = top + pageH + 10;
        root.innerHTML = '<div class="lk-wrap"><svg class="lk-stage" viewBox="0 0 370 ' + H + '" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">'
          + '<rect width="370" height="' + H + '" fill="#F7EFE0"/>'
          + '<rect x="0" y="0" width="370" height="26" fill="#E7DCC6"/>'
          + '<g transform="translate(5,0)">'
          + '<text x="12" y="19" font-size="15" font-weight="700" fill="#7A4E00">' + T({ en: api.t(c.form) + (find ? ' · part ' + Math.min(at + 1, asks.length) + ' of ' + asks.length : ' · ' + filled.length + ' of ' + parts.length + ' in place'), hi: api.t(c.form) + (find ? ' · सवाल ' + Math.min(at + 1, asks.length) + ' / ' + asks.length : ' · ' + filled.length + ' / ' + parts.length + ' जगह पर') }) + '</text>'
          + '<g class="lk-tap" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से' })) + '">'
          + '<rect x="288" y="2" width="66" height="22" rx="7" fill="#FFFDF9" stroke="#D9CDB4" stroke-width="1.2"/>'
          + '<text x="318" y="19" font-size="15" font-weight="700" text-anchor="middle" fill="#7A4E00">' + T({ en: 'again', hi: 'फिर से' }) + '</text></g>'
          // the question slip
          + '<rect x="10" y="32" width="340" height="44" rx="5" fill="#FFFDF9" stroke="#D9CDB4" stroke-width="1.4"/>'
          + '<circle cx="21" cy="42" r="2.6" fill="#B45309"/>'
          + (find
            ? (done ? '<text x="180" y="60" font-size="15" font-weight="700" text-anchor="middle" fill="#7A4E00">' + T({ en: 'every part found', hi: 'हर अंग मिल गया' }) + '</text>'
              : askLines.map((ln, i) => '<text x="32" y="' + (48 + i * 20) + '" font-size="15" font-weight="700" fill="#2A2115">' + esc(ln) + '</text>').join(''))
            : '<text x="32" y="48" font-size="15" font-weight="700" fill="#2A2115">' + T(doneOrder ? { en: 'The parts are in the right order.', hi: api.t(c.form) + ' के अंग सही क्रम में हैं।' } : { en: 'Put the parts in the right order.', hi: api.t(c.form) + ' के अंग सही क्रम में रखो।' }) + '</text>'
              + '<text x="32" y="70" font-size="13" fill="#6B6560">' + T(doneOrder ? { en: 'That is the order this form runs in.', hi: 'इसी क्रम में यह ढाँचा चलता है।' } : { en: 'Tap a slip on the desk.', hi: 'मेज़ पर रखी पर्ची छुओ।' }) + '</text>')
          // the page
          + '<rect x="6" y="' + (top - 2) + '" width="348" height="' + (pageH + 4) + '" rx="6" fill="#FFFDF9" stroke="#C9B48C" stroke-width="1.6"/>'
          + page
          + (find ? '<rect x="10" y="' + bandTop + '" width="340" height="48" rx="6" fill="#FFFDF9" stroke="#D9CDB4" stroke-width="1.2"/>'
            + '<text x="180" y="' + (bandTop + 20) + '" font-size="14" font-weight="700" text-anchor="middle" fill="#4A3418">'
            + T(done ? { en: 'every part has its job on the page', hi: 'हर अंग का काम पन्ने पर है' } : (said && said.why ? said.why : { en: 'tap the part that does this job', hi: 'वह अंग छुओ जो यह काम करता है' })) + '</text>'
            + '<text x="180" y="' + (bandTop + 40) + '" font-size="13" text-anchor="middle" fill="#6B6560">' + T({ en: 'the page shows every part of the form', hi: 'पन्ने पर ढाँचे का हर अंग दिख रहा है' }) + '</text>'
            : (doneOrder ? '' : '<rect x="6" y="' + (bandTop - 2) + '" width="348" height="' + Math.min(deskH + 4, H - (bandTop - 2)) + '" rx="6" fill="#EADFC4" stroke="#C9A96A" stroke-width="1.2"/>'
              + '<text x="180" y="' + (bandTop + 14) + '" font-size="13" font-weight="700" text-anchor="middle" fill="#7A4E00">' + T({ en: 'the slips still on the desk', hi: 'मेज़ पर बची पर्चियाँ' }) + '</text>'
              + desk))
          + '</g></svg></div>';
      }

      function tapPart(id) {
        const want = parts[filled.length];
        if (!want) return;
        if (want.id === id) {
          filled.push(id);
          render();
          api.emit('placed:right');
          api.record(api.t({ en: 'Placed a part of the form', hi: 'ढाँचे का एक अंग रखा' }));
          if (filled.length === parts.length) { api.celebrate(); api.emit('done'); }
        } else {
          shake = id;
          render();
          api.emit('wrong-order');
          api.toast(api.t({ en: 'That part comes later in the form. What comes first?', hi: 'वह अंग बाद में आता है। सबसे पहले क्या आता है?' }));
          setTimeout(() => { shake = null; render(); }, calm ? 0 : 420);
        }
      }
      function tapSlot(id) {
        const ask = askOrder[at];
        if (!ask) return;
        if (ask.answer === id) {
          // Advance the ask NOW. Advancing it after a feedback delay meant a child who tapped the next
          // correct part quickly was judged against the ask they had just answered and told it was wrong.
          said = ask;
          at++;
          render();
          api.emit('picked:right');
          api.record(api.t({ en: 'Found the part asked for', hi: 'पूछा गया अंग मिला' }));
          if (at >= asks.length) { api.celebrate(); api.emit('done'); }
          setTimeout(() => { said = null; render(); }, calm ? 0 : 900);
        } else {
          shake = id;
          said = null;
          render();
          api.emit('picked:wrong');
          api.toast(api.t({ en: 'That part does a different job. Read the question again.', hi: 'वह अंग दूसरा काम करता है। सवाल फिर पढ़ो।' }));
          setTimeout(() => { shake = null; render(); }, calm ? 0 : 420);
        }
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reset') { filled = []; at = 0; shake = null; said = null; render(); api.emit('reset'); return; }
        if (key.indexOf('part:') === 0) tapPart(key.slice(5));
        else if (key.indexOf('slot:') === 0) tapSlot(key.slice(5));
      });
      root.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const b = e.target.closest && e.target.closest('[data-key]');
        if (!b) return;
        e.preventDefault();
        b.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });

      render();
      return { destroy() {}, state() { return { filled, at }; } };
    },
  });
})();
