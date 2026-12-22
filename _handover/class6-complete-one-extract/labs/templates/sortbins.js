// NetCyberAI Labs: छाँटो. Slips of words lie on a shelf and two or three baskets wait below. The child picks a slip and
// taps the basket it belongs in; the slip leaves the shelf and is written into that basket, so each basket holds
// exactly the words the config gives it and the count under it is that list's length.
// Config: { bins: [{ id, label: {en,hi}, note?: {en,hi} }] (2-3), items: [{ id, text: {en,hi}, bin: <bin id> }] (4-8) }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const isT = (x) => !!x && typeof x === 'object' && typeof x.en === 'string' && x.en.trim() && typeof x.hi === 'string' && x.hi.trim();
  const wid = (s, fs) => String(s).length * fs * 0.62;

  NCA_T.register({
    id: 'sortbins',
    meta: {
      colour: '#8B3DFF',
      tier: 'easy',
      name: { en: 'Sort into baskets', hi: 'टोकरी में छाँटो' },
      about: { en: 'Word slips lie on a shelf. Pick one and tap the basket it belongs in; it leaves the shelf and is written into that basket, so you can check every word you put there.', hi: 'शब्दों की पर्चियाँ ताक़ पर रखी हैं। एक पर्ची चुनो और वह टोकरी छुओ जिसमें वह जाती है; पर्ची ताक़ से हटकर उसी टोकरी में लिख जाती है, ताकि तुम अपने रखे हर शब्द को जाँच सको।' },
      subjects: 'hindi 4-8 (छाँटना, दो पक्ष, वर्गीकरण)',
      config: '{ bins: [{ id, label: {en,hi} }] (2-3), items: [{ id, text: {en,hi}, bin: <bin id> }] (4-8) }',
      targets: ['reset', 'slip:<id>', 'bin:<id>'],
      events: ['picked:slip', 'sorted:right', 'sorted:wrong', 'done', 'reset'],
      notes: 'Each basket draws the slips the config puts in it and its count is that list length, so the picture and the answer are the same data.',
    },
    css: `
.sb-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.sb-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.sb-tap { cursor: pointer; }
.sb-tap text { pointer-events: none; }
.sb-shake { animation: sb-shake .34s ease-in-out 1; }
@keyframes sb-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
@media (prefers-reduced-motion: reduce) { .sb-shake { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const bins = c.bins;
      if (!Array.isArray(bins) || bins.length < 2 || bins.length > 3) { e.push('bins: 2 to 3'); return e; }
      const ids = new Set();
      bins.forEach((b, i) => {
        if (!b || typeof b !== 'object') { e.push('bin ' + (i + 1) + ': must be an object'); return; }
        if (!b.id || !/^[A-Za-z0-9_-]{1,24}$/.test(b.id)) e.push('bin ' + (i + 1) + ': id: letters, digits, - and _ only');
        else if (ids.has(b.id)) e.push('bin ' + (i + 1) + ': duplicate id ' + b.id); else ids.add(b.id);
        if (!isT(b.label)) e.push('bin ' + (i + 1) + ': label needs en and hi');
        else if (wid(b.label.hi, 11) > 92) e.push('bin ' + (i + 1) + ': the Hindi label is too long for its tag (about 14 letters)');
        else if (wid(b.label.en, 11) > 92) e.push('bin ' + (i + 1) + ': the English label is too long for its tag (about 14 letters)');
      });
      if (!Array.isArray(c.items) || c.items.length < 4 || c.items.length > 8) { e.push('items: 4 to 8'); return e; }
      const seen = new Set();
      const per = {};
      c.items.forEach((it, i) => {
        const w = 'item ' + (i + 1);
        if (!it || typeof it !== 'object') { e.push(w + ': must be an object'); return; }
        if (!it.id || !/^[A-Za-z0-9_-]{1,24}$/.test(it.id)) e.push(w + ': id: letters, digits, - and _ only');
        else if (seen.has(it.id)) e.push(w + ': duplicate id ' + it.id); else seen.add(it.id);
        if (!isT(it.text)) e.push(w + ': text needs en and hi');
        else if (wid(it.text.hi, 12) > 128) e.push(w + ': the slip is too narrow for this word (about 17 letters)');
        if (!ids.has(it.bin)) e.push(w + ': bin "' + it.bin + '" is not one of the bins');
        else per[it.bin] = (per[it.bin] || 0) + 1;
      });
      bins.forEach((b) => { if (!per[b.id]) e.push('bin ' + b.id + ': no item goes in it'); });
      return e;
    },

    keys(config) {
      const ids = ((config || {}).items || []).map((x) => (x && x.id) || 'x');
      const bids = ((config || {}).bins || []).map((x) => (x && x.id) || 'x');
      return { targets: ['reset', ...ids.map((id) => 'slip:' + id), ...bids.map((id) => 'bin:' + id)], events: ['picked:slip', 'sorted:right', 'sorted:wrong', 'done', 'reset'] };
    },

    demo: {
      bins: [{ id: 'do', label: { en: 'should do', hi: 'यह करना चाहिए' } }, { id: 'dont', label: { en: 'should not', hi: 'यह नहीं करना' } }],
      items: [
        { id: 's1', text: { en: 'help a friend', hi: 'मित्र की मदद करो' }, bin: 'do' },
        { id: 's2', text: { en: 'laugh at a mistake', hi: 'ग़लती पर हँसो' }, bin: 'dont' },
        { id: 's3', text: { en: 'share your tiffin', hi: 'टिफ़िन बाँटो' }, bin: 'do' },
        { id: 's4', text: { en: 'break a queue', hi: 'लाइन तोड़ो' }, bin: 'dont' },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const bins = Array.isArray(c.bins) ? c.bins : [];
      const items = Array.isArray(c.items) ? c.items : [];
      const placed = {};       // item id -> bin id
      let sel = null;
      let shake = null;
      let said = null;
      const calm = reducedMotion();
      const T = (o) => esc(api.t(o));

      // slips wrap across the shelf in rows
      function shelfRows() {
        const rows = []; let row = []; let x = 12;
        items.filter((it) => !placed[it.id]).forEach((it) => {
          // One width for every slip: with mixed widths the greedy pack made four rows for six slips and the last bin
        // fell below the stage. Two to a row at a fixed width keeps the shelf to three rows for six slips.
        const w = 162;
          if (x + w > 348) { rows.push(row); row = []; x = 12; }
          row.push({ it, x, w });
          x += w + 8;
        });
        if (row.length) rows.push(row);
        return rows;
      }

      function render() {
        const rows = shelfRows();
        // When the last slip leaves the shelf the shelf goes with it: an empty band under a label that names it is a
        // picture of something that is not there.
        const left0 = items.length - Object.keys(placed).length;
        const showShelf = rows.length > 0 || left0 > 0;
        const shelfTop = 50;
        const pitch = rows.length > 3 ? 40 : 46;
        const shelfH = showShelf ? Math.max(40, rows.length * pitch + 8) : 0;
        let slips = '';
        rows.forEach((row, ri) => {
          row.forEach((s) => {
            const y = shelfTop + 8 + ri * pitch;
            const on = sel === s.it.id;
            slips += '<g class="sb-tap" data-key="slip:' + s.it.id + '" role="button" tabindex="0" aria-label="' + esc(api.t(s.it.text)) + '">'
              + '<rect x="' + s.x + '" y="' + y + '" width="' + s.w.toFixed(0) + '" height="38" rx="4" fill="' + (on ? '#FBF1D3' : '#FFFDF9') + '" stroke="' + (on ? '#8B3DFF' : '#C9B48C') + '" stroke-width="' + (on ? 2.2 : 1.2) + '"/>'
              + '<circle cx="' + (s.x + 8) + '" cy="' + (y + 8) + '" r="2.2" fill="#B08A4F"/>'
              + '<text x="' + (s.x + s.w / 2) + '" y="' + (y + 26) + '" font-size="15" font-weight="700" text-anchor="middle" fill="#2A2115">' + esc(s.it.text.hi) + '</text></g>';
          });
        });

        const binTop = showShelf ? shelfTop + shelfH + 8 : 46;
        const gapB = 8;
        const binH = Math.max(48, (421 - binTop - 6 - (bins.length - 1) * gapB) / bins.length);
        let baskets = '';
        bins.forEach((b, bi) => {
          const y = binTop + bi * (binH + gapB);
          const inside = items.filter((it) => placed[it.id] === b.id);
          const cls = 'sb-tap' + (shake === b.id ? ' sb-shake' : '');
          baskets += '<g class="' + cls + '" data-key="bin:' + b.id + '" role="button" tabindex="0" aria-label="' + esc(api.t(b.label)) + '">'
            + '<path d="M12 ' + y + ' h336 l-16 ' + binH + ' h-304 z" fill="' + (sel ? '#F3ECFA' : '#FBF9F4') + '" stroke="#8B3DFF" stroke-width="1.6" opacity=".98"/>'
            + '<path d="M12 ' + y + ' h336" stroke="#B08A4F" stroke-width="2.4"/>'
            + '<rect x="20" y="' + (y + 7) + '" width="104" height="24" rx="6" fill="#8B3DFF"/>'
            + '<text x="72" y="' + (y + 24) + '" font-size="15" font-weight="700" text-anchor="middle" fill="#FFFFFF">' + esc(api.t(b.label)) + '</text>';
          // the words this basket holds, wrapped in two columns
          if (!inside.length) baskets += '<text x="180" y="' + (y + 46) + '" font-size="15" text-anchor="middle" fill="#8A8580">' + T({ en: 'empty for now', hi: 'अभी खाली' }) + '</text>';
          const words = inside.map((it) => api.t(it.text));
          // the slips sit in the middle of their basket, so a tall basket is not a label with a void under it
          // One column, not two: at 15px a slip's words run to 150px and a second column would sit on top of them.
          const wrows = Math.max(1, words.length);
          const y0 = y + Math.round(binH / 2) - Math.round(((wrows - 1) * 18) / 2) + 6;
          words.forEach((wd, wi) => {
            baskets += '<text x="34" y="' + (y0 + wi * 18) + '" font-size="15" font-weight="600" fill="#2A2115">' + esc(wd) + '</text>';
          });
          baskets += '<text x="' + 342 + '" y="' + (y + 24) + '" font-size="15" font-weight="700" text-anchor="end" fill="#6D28D9">' + inside.length + '</text>';
          baskets += '</g>';
        });

        const H = 421;
        const left = items.length - Object.keys(placed).length;
        root.innerHTML = '<div class="sb-wrap"><svg class="sb-stage" viewBox="0 0 370 ' + H + '" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">'
          + '<rect width="370" height="' + H + '" fill="#F6F1E6"/>'
          + '<rect x="0" y="0" width="370" height="26" fill="#E7DCC6"/>'
          + '<g transform="translate(5,0)">'
          + '<text x="12" y="19" font-size="15" font-weight="700" fill="#5B4A22">' + T(left === 0 ? { en: 'every slip sorted', hi: 'सारी पर्चियाँ छँट गईं' } : { en: 'slips left: ' + left, hi: 'पर्चियाँ बाकी: ' + left }) + '</text>'
          + '<g class="sb-tap" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से' })) + '">'
          + '<rect x="280" y="0" width="76" height="26" rx="8" fill="#FFFDF9" stroke="#C9B48C" stroke-width="1.2"/>'
          + '<text x="318" y="19" font-size="15" font-weight="700" text-anchor="middle" fill="#5B4A22">' + T({ en: 'again', hi: 'फिर से' }) + '</text></g>'
          + '<text x="180" y="42" font-size="15" font-weight="700" text-anchor="middle" fill="#5B4A22">' + T(left === 0 ? { en: 'each basket is one meaning of the word', hi: 'हर टोकरी शब्द का एक अर्थ है' } : (said || { en: 'pick a slip, then tap its basket', hi: 'पर्ची चुनो, फिर उसकी टोकरी छुओ' })) + '</text>'
          + (showShelf ? '<rect x="8" y="' + shelfTop + '" width="344" height="' + shelfH + '" rx="6" fill="#EADFC4" stroke="#C9A96A" stroke-width="1.2"/>' : '')
          + slips
          + baskets
          + '</g></svg></div>';
      }

      function tapSlip(id) {
        if (placed[id]) return;
        sel = sel === id ? null : id;
        render();
        if (sel) { api.emit('picked:slip'); api.record(api.t({ en: 'Picked a slip', hi: 'पर्ची चुनी' })); }
      }
      function tapBin(bin) {
        if (!sel) { api.toast(api.t({ en: 'Pick a slip first.', hi: 'पहले पर्ची चुनो।' })); return; }
        const it = items.find((x) => x.id === sel);
        if (!it) return;
        if (it.bin === bin) {
          placed[it.id] = bin;
          sel = null;
          said = null;
          render();
          api.emit('sorted:right');
          api.record(api.t({ en: 'Sorted one slip', hi: 'एक पर्ची छाँटी' }));
          if (Object.keys(placed).length === items.length) { api.celebrate(); api.emit('done'); }
        } else {
          shake = bin;
          render();
          api.emit('sorted:wrong');
          api.toast(api.t({ en: 'That slip says something else. Read it once more.', hi: 'यह पर्ची कुछ और कहती है। एक बार फिर पढ़ो।' }));
          setTimeout(() => { shake = null; render(); }, calm ? 0 : 420);
        }
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        // A placement here is two taps: pick a slip, then tap a bin. The gate allows only the current step's target, so
        // at a step naming slip:sea the bin tap was refused and nothing could ever be placed - every sortbins lab was
        // uncompletable in guided mode while working perfectly in explore. sort.js already lets the second tap through
        // when it names either the card or the group; this is the same fallback, and it only matters when the slip in
        // hand is the step's target. (18 Dec 2026)
        const partnerTap = key.indexOf('bin:') === 0 && sel != null && api.allowed('slip:' + sel);
        if (!api.allowed(key) && !partnerTap) { api.nudge(key); return; }
        if (key === 'reset') { Object.keys(placed).forEach((k) => delete placed[k]); sel = null; shake = null; said = null; render(); api.emit('reset'); return; }
        if (key.indexOf('slip:') === 0) tapSlip(key.slice(5));
        else if (key.indexOf('bin:') === 0) tapBin(key.slice(4));
      });
      root.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const b = e.target.closest && e.target.closest('[data-key]');
        if (!b) return;
        e.preventDefault();
        b.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });

      render();
      return { destroy() {}, state() { return { placed: Object.assign({}, placed) }; } };
    },
  });
})();
