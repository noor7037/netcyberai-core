// Template: A shop bill. The bill is drawn as a paper with one row per item: the item, its price, how many were bought,
// and an amount socket. One row is live at a time, marked by a brass ring; three dealt wood keys offer the amount for
// that row (price x quantity), and the right one fills the socket. When every row is filled the total row opens and
// three brass keys offer the total. Every amount and the total are computed from the prices and quantities, never read
// from a table, so the bill and the answer cannot drift apart.
// Config: { mode: 'bill', items: [{ name: {en,hi}, price: 60, qty: 3 }] }
(function () {
  const { esc } = window.NCA_LIB;

  const CSS = `
.bil { display: block; height: 100%; min-height: 0; }
.bil-svg { display: block; width: 100%; height: 100%; max-height: 100%; min-height: 0; touch-action: manipulation; }
.bil-svg text { font-family: var(--font-body, system-ui); }
.bil-tap { cursor: pointer; }
.bil-tap:focus-visible { outline: 3px solid #FF7A1A; outline-offset: 3px; border-radius: 10px; }
`;

  const rupee = (n) => '\u20b9' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  NCA_T.register({
    meta: {
      colour: '#15803D',
      tier: 'mid',
      name: { en: 'Work out the bill', hi: 'बिल निकालो' },
      about: { en: 'Fill each line of a shop bill with price times quantity, then add the lines to get the total.', hi: 'दुकान के बिल की हर पंक्ति में कीमत गुणा मात्रा भरो, फिर सब जोड़कर कुल निकालो।' },
      subjects: 'maths 3-8 (money, multiplication, addition)',
      config: "{ mode: 'bill', items: [{ name: { en: 'Rice' }, price: 60, qty: 3 }] }",
      targets: ['answer', 'answer:*', 'again'],
      events: ['placed', 'answered:right', 'answered:wrong'],
      notes: 'Line amounts are price x quantity and the total is their sum, both computed in the template from the config, so no amount can be a number the bill does not hold. Distractors are the price plus the quantity and the amount plus one more price.',
    },
    id: 'bill',
    css: CSS,

    validate(c) {
      const e = [];
      if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
      Object.keys(c).forEach((k) => { if (!['mode', 'items', 'per'].includes(k)) e.push('unknown key: ' + k); });
      if (c.mode != null && c.mode !== 'bill') e.push("mode: only 'bill' is supported");
      if (!Array.isArray(c.items) || c.items.length < 2 || c.items.length > 4) e.push('items: two to four rows');
      else c.items.forEach((it, i) => {
        if (!it || !it.name) e.push('items[' + i + '].name is missing');
        if (!it || !Number.isInteger(it.price) || it.price <= 0) e.push('items[' + i + '].price must be whole rupees above zero');
        if (!it || !Number.isInteger(it.qty) || it.qty <= 0 || it.qty > 20) e.push('items[' + i + '].qty must be 1 to 20');
      });
      return e;
    },

    keys() {
      return { targets: ['answer', 'answer:*', 'again'], events: ['placed', 'answered:right', 'answered:wrong'] };
    },

    demo: { mode: 'bill', items: [{ name: { en: 'Rice', hi: 'चावल' }, price: 60, qty: 3 }, { name: { en: 'Sugar', hi: 'चीनी' }, price: 45, qty: 2 }] },

    mount(root, config, api) {
      const t = (x) => api.t(x);
      const T = (en, hi) => t({ en, hi });
      const cfg = config || {};
      const per = cfg.per || null;
      const perEn = per ? (per.en || '') : '', perHi = per ? (per.hi || per.en || '') : '';
      const items = (cfg.items || []).map((it) => ({ name: it.name, price: it.price, qty: it.qty, amount: it.price * it.qty }));
      const total = items.reduce((s, it) => s + it.amount, 0);
      const S = { line: 0, filled: [], opts: null, right: 0, bad: -1, fb: null, fbKind: '', done: false, onTotal: false };
      let H = 430, geo = null, dead = false;
      const timers = [];
      const later = (fn, ms) => { const id = setTimeout(() => { if (!dead) fn(); }, ms); timers.push(id); return id; };

      root.innerHTML = `<div class="bil"><svg class="bil-svg" role="group" aria-label="${esc(T('Work out the bill', 'बिल निकालो'))}"></svg></div>`;
      const svg = root.querySelector('svg');
      function stageBox() { const st = (root.closest && root.closest('#stage')) || root; return [st.clientWidth || 0, st.clientHeight || 0]; }
      function sceneH() { const [w, h] = stageBox(); if (w > 40 && h > 40) return Math.max(370, Math.min(720, Math.round((370 * h) / w))); return 430; }
      const wrap = (text, maxW, fs) => { const b2 = Math.max(6, Math.floor(maxW / (fs * 0.56))); const out = []; let cur = ''; String(text).split(/\s+/).forEach((w) => { const nx = cur ? cur + ' ' + w : w; if (nx.length > b2 && cur) { out.push(cur); cur = w; } else cur = nx; }); if (cur) out.push(cur); return out; };
      const defs = (u) => `<defs>
        <linearGradient id="${u}-wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2D3A6"/><stop offset=".6" stop-color="#D8A468"/><stop offset="1" stop-color="#B8814A"/></linearGradient>
        <linearGradient id="${u}-br" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7DFA0"/><stop offset=".55" stop-color="#D9A441"/><stop offset="1" stop-color="#A9761F"/></linearGradient>
        <filter id="${u}-sh" x="-30%" y="-30%" width="170%" height="180%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#0F172A" flood-opacity=".2"/></filter>
      </defs>`;

      function deal(vals, right, key) {
        const arr = vals.slice();
        let seed = 101;
        const s2 = key + ':' + right;
        for (let i = 0; i < s2.length; i++) seed = (seed * 31 + s2.charCodeAt(i)) >>> 0;
        const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
        for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t2 = arr[i]; arr[i] = arr[j]; arr[j] = t2; }
        const at = (seed >>> 5) % arr.length;
        const cur2 = arr.indexOf(right);
        if (cur2 >= 0 && cur2 !== at) { const t2 = arr[at]; arr[at] = arr[cur2]; arr[cur2] = t2; }
        return arr;
      }

      // the amount for the live row, and two a child would reach by adding instead of multiplying
      function openLine() {
        S.bad = -1; S.fb = null; S.fbKind = '';
        if (S.line < items.length) {
          const it = items[S.line];
          const v = it.amount;
          S.right = v;
          S.opts = deal([v, it.price + it.qty, v + it.price], v, 'l' + S.line + it.price + it.qty);
          S.onTotal = false;
        } else {
          S.right = total;
          S.opts = deal([total, items.reduce((s, it) => s + it.price, 0), total + items[0].amount], total, 'tot' + total);
          S.onTotal = true;
        }
      }

      function draw() {
        if (dead) return;
        H = sceneH();
        const W = 370, plateTop = 4, plateH = 54, keyH = 46;
        geo = { W, H, plateTop, plateH, keyTop: H - keyH };
        const u = 'bil' + (draw.uid || (draw.uid = Math.random() * 1e6 | 0));
        const optBand = S.opts ? 54 : 0;
        const y0 = plateTop + plateH + 8, y1 = geo.keyTop - 8 - optBand;
        const bandH = Math.max(150, y1 - y0);
        const n = items.length;
        const headH = 26, totalH = 34;
        const rowH = Math.min(62, (bandH - headH - totalH - 10) / n);
        const paperTop = y0 + 4, paperH = headH + rowH * n + totalH + 16;
        const px0 = 14, px1 = W - 14;
        const colName = px0 + 12, colPrice = px0 + 184, colQty = px0 + 218, colAmt = px1 - 16;
        let body = `<rect x="${px0}" y="${paperTop.toFixed(1)}" width="${(px1 - px0).toFixed(1)}" height="${paperH.toFixed(1)}" rx="8" fill="#FFFDF7" stroke="#B9A98A" stroke-width="1.5"/>`;
        body += `<text x="${px0 + 12}" y="${(paperTop + 18).toFixed(1)}" font-size="11" font-weight="800" fill="#6B4A1E">${esc(T('item', 'चीज़'))}</text>
          <text x="${colPrice}" y="${(paperTop + 18).toFixed(1)}" font-size="11" font-weight="800" fill="#6B4A1E">${esc(T('price', 'कीमत'))}</text>
          <text x="${colQty}" y="${(paperTop + 18).toFixed(1)}" font-size="11" font-weight="800" fill="#6B4A1E">${esc(T('qty', 'मात्रा'))}</text>
          <text x="${colAmt}" y="${(paperTop + 18).toFixed(1)}" font-size="11" font-weight="800" text-anchor="end" fill="#6B4A1E">${esc(T('amount', 'रकम'))}</text>
          <line x1="${px0 + 10}" y1="${(paperTop + headH - 4).toFixed(1)}" x2="${px1 - 10}" y2="${(paperTop + headH - 4).toFixed(1)}" stroke="#D9CDB4" stroke-width="1.2"/>`;
        items.forEach((it, i) => {
          const y = paperTop + headH + i * rowH;
          const live = !S.done && i === S.line && !S.onTotal;
          const filled = S.filled[i] != null;
          body += `<g aria-label="${esc(T(it.name.en, it.name.hi))}">
            <rect x="${px0 + 6}" y="${(y + 2).toFixed(1)}" width="${px1 - px0 - 12}" height="${(rowH - 4).toFixed(1)}" rx="7" fill="${live ? '#FFF9EA' : '#FFFFFF'}" stroke="${live ? '#B8860B' : '#EDE4D2'}" stroke-width="${live ? 2.4 : 1}"/>
            ${wrap(T(it.name.en, it.name.hi), colPrice - colName - 10, 10.5).slice(0, 2).map((ln, q, arr) => `<text x="${colName}" y="${(y + rowH / 2 + (arr.length > 1 ? -1 : 4) + q * 13).toFixed(1)}" font-size="10.5" font-weight="800" fill="#3B2412">${esc(ln)}</text>`).join('')}
            <text x="${colPrice}" y="${(y + rowH / 2 + 4).toFixed(1)}" font-size="11.5" font-weight="700" fill="#4B3A22">${esc(rupee(it.price))}</text>
            <text x="${colQty}" y="${(y + rowH / 2 + 4).toFixed(1)}" font-size="11.5" font-weight="700" fill="#4B3A22">${it.qty}</text>
            <rect x="${(colAmt - 78)}" y="${(y + rowH / 2 - 15).toFixed(1)}" width="78" height="30" rx="6" fill="${filled ? '#E7F3F1' : '#FFFDF7'}" stroke="${filled ? '#0F766E' : live ? '#B8860B' : '#D9CDB4'}" stroke-width="${filled ? 1.6 : 1.2}"${filled ? '' : ' stroke-dasharray="5 4"'}/>
            <text x="${(colAmt - 8)}" y="${(y + rowH / 2 + 5).toFixed(1)}" font-size="12" font-weight="800" text-anchor="end" fill="${filled ? '#0F766E' : '#B9AC94'}">${filled ? esc(rupee(S.filled[i])) : '?'}</text>
          </g>`;
        });
        // the total row, which opens only when every line is filled
        const ty = paperTop + headH + rowH * n + 4;
        const totalLive = !S.done && S.onTotal;
        body += `<line x1="${px0 + 10}" y1="${ty.toFixed(1)}" x2="${px1 - 10}" y2="${ty.toFixed(1)}" stroke="#3B2412" stroke-width="1.8"/>
          <g aria-label="${esc(T('total', 'कुल'))}">
          <text x="${colName}" y="${(ty + 22).toFixed(1)}" font-size="12.5" font-weight="800" fill="#3B2412">${esc(T('total', 'कुल'))}</text>
          <rect x="${(colAmt - 90)}" y="${(ty + 6).toFixed(1)}" width="90" height="30" rx="6" fill="${S.done ? '#E7F3F1' : '#FFFDF7'}" stroke="${S.done ? '#0F766E' : totalLive ? '#B8860B' : '#D9CDB4'}" stroke-width="${S.done ? 1.8 : 1.2}"${S.done ? '' : ' stroke-dasharray="5 4"'}/>
          <text x="${(colAmt - 8)}" y="${(ty + 26).toFixed(1)}" font-size="13" font-weight="800" text-anchor="end" fill="${S.done ? '#0F766E' : '#B9AC94'}">${S.done ? esc(rupee(total)) : '?'}</text></g>`;
        let pl = '';
        if (S.opts) {
          const m = S.opts.length, pw = (W - 32) / m - 8, plY = geo.keyTop - 54;
          const brass = S.onTotal;
          S.opts.forEach((v, i) => {
            const x = 12 + i * (pw + 8);
            pl += `<g class="bil-tap" data-key="answer:${i}" role="button" tabindex="0" filter="url(#${u}-sh)">
              <rect x="${x.toFixed(1)}" y="${(plY + 4).toFixed(1)}" width="${pw.toFixed(1)}" height="44" rx="9" fill="url(#${u}-${brass ? 'br' : 'wd'})" stroke="${S.bad === i ? '#B3261E' : brass ? '#7A5A12' : '#8A5A2B'}" stroke-width="1.8"/>
              <text x="${(x + pw / 2).toFixed(1)}" y="${(plY + 32).toFixed(1)}" font-size="16" font-weight="800" text-anchor="middle" fill="${brass ? '#3A2A05' : '#3B2412'}">${esc(rupee(v))}</text></g>`;
          });
        }
        const hs = S.fb || (S.done
          ? { head: T('The bill comes to ' + rupee(total), 'बिल कुल ' + rupee(total) + ' हुआ'), sub: T(items.map((it) => it.price + ' x ' + it.qty + ' = ' + it.amount).join(', ') + '; total ' + total, items.map((it) => it.price + ' x ' + it.qty + ' = ' + it.amount).join(', ') + '; कुल ' + total) }
          : S.onTotal
            ? { head: T('Now add the three amounts', 'अब तीनों रकम जोड़ो'), sub: T('price times quantity on every line, then the total', 'हर पंक्ति में कीमत गुणा मात्रा, फिर कुल') }
            : { head: T('Line ' + (S.line + 1) + ' of ' + items.length + ': ' + items[S.line].name.en, 'पंक्ति ' + (S.line + 1) + '/' + items.length + ': ' + items[S.line].name.hi), sub: per ? T(rupee(items[S.line].price) + ' per ' + perEn + ', and ' + items[S.line].qty + ' ' + perEn + ' bought: price x quantity', 'प्रति ' + perHi + ' ' + rupee(items[S.line].price) + ', और ' + items[S.line].qty + ' ' + perHi + ' खरीदा: कीमत x मात्रा') : T(rupee(items[S.line].price) + ' for each, and ' + items[S.line].qty + ' bought: price x quantity', 'हर एक ' + rupee(items[S.line].price) + ', और ' + items[S.line].qty + ' खरीदे: कीमत x मात्रा') });
        const edge = S.done ? '#0F766E' : S.fbKind === 'bad' ? '#B3261E' : '#15803D';
        const face = S.done ? '#0F766E' : S.fbKind === 'bad' ? '#B3261E' : '#166534';
        const hl = wrap(hs.head, W - 34, 13);
        const sl = wrap(hs.sub, W - 30, 11);
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        svg.innerHTML = `${defs(u)}
          <rect x="6" y="${plateTop}" width="${W - 12}" height="${plateH}" rx="10" fill="#F4FBF5" stroke="${edge}" stroke-width="1.8"/>
          ${hl.slice(0, 2).map((ln, q) => `<text x="${W / 2}" y="${plateTop + (hl.length > 1 ? 19 : 24) + q * 15}" font-size="13.5" font-weight="800" text-anchor="middle" fill="${face}">${esc(ln)}</text>`).join('')}
          ${sl.slice(0, 2).map((ln, q) => `<text x="${W / 2}" y="${plateTop + (hl.length > 1 ? 47 : 41) + q * 12}" font-size="11" font-weight="700" text-anchor="middle" fill="#4B5A4F">${esc(ln)}</text>`).join('')}
          ${body}
          ${pl}
          <text x="16" y="${geo.keyTop + 28}" font-size="10" font-weight="800" fill="#6B6152">${esc(S.onTotal ? T('total', 'कुल') : T('price x quantity', 'कीमत x मात्रा'))}</text>
          <g class="bil-tap" data-key="again" role="button" tabindex="0">
            <rect x="${W - 112}" y="${geo.keyTop + 6}" width="100" height="34" rx="8" fill="url(#${u}-wd)" stroke="#8A5A2B" stroke-width="1.6"/>
            <text x="${W - 62}" y="${geo.keyTop + 29}" font-size="13" font-weight="800" text-anchor="middle" fill="#3B2412">${esc(T('again', 'फिर'))}</text>
          </g>`;
      }

      function answer(i) {
        if (!S.opts) return;
        // The gate reads the step's target, so a def that names a bare `answer` must be able to
        // answer any option, and a def that names `answer:<i>` must still refuse the others.
        // Asking allowed() for the pattern 'answer:*' matched neither, which refused every tap.
        // (18 Dec 2026)
        if (!api.allowed('answer:' + i) && !api.allowed('answer')) { api.nudge(); return; }
        const v = S.opts[i];
        if (v === S.right) {
          if (S.onTotal) {
            S.done = true; S.opts = null; S.fbKind = 'good'; S.fb = null;
            api.record(T('The total is ' + rupee(total), 'कुल ' + rupee(total) + ' हुआ'));
            api.emit('answered:right');
            api.celebrate();
            draw();
            return;
          }
          S.filled[S.line] = v;
          api.record(T('Line ' + (S.line + 1) + ' is ' + rupee(v), 'पंक्ति ' + (S.line + 1) + ': ' + rupee(v)));
          api.emit('placed');
          S.line += 1;
          openLine();
          draw();
          return;
        }
        S.bad = i; S.fbKind = 'bad';
        S.fb = { head: T('Not that amount', 'वह रकम नहीं'), sub: S.onTotal ? T('add the three amounts you filled in', 'अपनी भरी हुई तीनों रकम जोड़ो') : T('multiply the price by the quantity, not add them', 'कीमत को मात्रा से गुणा करो, जोड़ो नहीं') };
        draw(); api.emit('answered:wrong');
        later(() => { S.bad = -1; S.fb = null; S.fbKind = ''; draw(); }, 1600);
      }

      function again() {
        S.line = 0; S.filled = []; S.done = false; S.onTotal = false; S.bad = -1; S.fb = null; S.fbKind = '';
        openLine(); draw();
      }

      const keyOf = (ev) => { const el = ev.target && ev.target.closest ? ev.target.closest('[data-key]') : null; return el ? el.getAttribute('data-key') : null; };
      const tap = (k) => {
        if (dead) return;
        if (k === 'again') { if (!api.allowed('again')) { api.nudge(); return; } again(); return; }
        if (k.startsWith('answer:')) {
          const i = parseInt(k.slice(7), 10);
          // the row sockets are the live row and the total; the plaques are answer:0..2
          if (S.opts && i < S.opts.length) { answer(i); return; }
        }
      };
      const onDown = (ev) => { const k = keyOf(ev); if (!k) return; ev.preventDefault(); tap(k); };
      const onKey = (ev) => { if (ev.key !== 'Enter' && ev.key !== ' ' && ev.key !== 'Spacebar') return; const k = keyOf(ev); if (!k) return; ev.preventDefault(); tap(k); };
      svg.addEventListener('pointerdown', onDown);
      svg.addEventListener('keydown', onKey);
      let ro = null, lastW = 0, lastH = 0, timer = null;
      const reflow = () => { if (dead) return; const [w, h] = stageBox(); if (Math.abs(w - lastW) > 6 || Math.abs(h - lastH) > 6) { lastW = w; lastH = h; draw(); } };
      if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(reflow, 60); }); ro.observe(root); }
      const b0 = stageBox(); lastW = b0[0]; lastH = b0[1];
      openLine();
      draw();
      later(draw, 140);
      later(draw, 420);
      return { destroy() { dead = true; timers.forEach(clearTimeout); clearTimeout(timer); if (ro) ro.disconnect(); svg.removeEventListener('pointerdown', onDown); svg.removeEventListener('keydown', onKey); } };
    },
  });
})();
